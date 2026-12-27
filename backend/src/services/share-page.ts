import type { Request, Response, NextFunction } from 'express';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { prisma } from '../config/db';
import { env } from '../config/env';
import { logger } from '../config/logger';

/**
 * Link previews for shared posts (WhatsApp, Telegram, X, Facebook, iMessage…).
 * Those apps fetch the shared URL without running JavaScript, so `/post/:id` is answered here with the
 * normal app page (index.html) plus Open Graph tags for that post: author, text and photo. People who
 * open the link still get the full app, which then routes to the post as usual.
 */

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plural = (n: number, w: string) => (n ? `${n} ${w}${n === 1 ? "" : "s"}` : "");
const clip = (s: string, n: number) => (s.length > n ? `${s.slice(0, n - 1).trimEnd()}…` : s);

let template: string | null = null;

/** The built app page: from disk when bundled with the server, otherwise from the site itself. */
async function appPage(origin: string): Promise<string | null> {
  if (template) return template;
  const candidates = [
    resolve(__dirname, '../../../frontend/dist/index.html'),
    resolve(__dirname, '../../frontend/dist/index.html'),
    resolve(process.cwd(), 'frontend/dist/index.html'),
    resolve(process.cwd(), '../frontend/dist/index.html'),
  ];
  for (const file of candidates) {
    try {
      template = await readFile(file, 'utf8');
      return template;
    } catch {
      /* try the next place */
    }
  }
  try {
    const res = await fetch(`${origin}/index.html`, { signal: AbortSignal.timeout(4000) });
    if (res.ok) {
      const html = await res.text();
      if (html.includes('<div id="root"')) template = html;
      return template;
    }
  } catch (err) {
    logger.warn({ err }, 'share page: could not load index.html');
  }
  return null;
}

const absolute = (origin: string, url: string) => (/^https?:\/\//i.test(url) ? url : `${origin}${url.startsWith('/') ? '' : '/'}${url}`);
// Most link-preview crawlers can't show SVG images.
const previewable = (url: string | null | undefined) => !!url && !/\.svg(\?|$)/i.test(url);

export async function sharePostPage(req: Request, res: Response, next: NextFunction) {
  try {
    const origin = (env.APP_URL || `${req.protocol}://${req.get('host')}`).replace(/\/$/, '');
    const id = String(req.params.id);
    const [post, page] = await Promise.all([
      prisma.post.findUnique({
        where: { id },
        select: {
          content: true,
          imageUrl: true,
          createdAt: true,
          author: { select: { displayName: true, username: true, avatarUrl: true } },
          _count: { select: { comments: true, respects: true, reactions: true } },
        },
      }),
      appPage(origin),
    ]);

    const url = `${origin}/post/${encodeURIComponent(id)}`;
    const title = post ? `${post.author.displayName} (@${post.author.username}) on Amerigam` : 'Amerigam';
    const text = post?.content.replace(/\s+/g, ' ').trim() || (post ? 'Shared a photo on Amerigam' : 'This post is no longer available.');
    const stats = post
      ? [plural(post._count.reactions, "reaction"), plural(post._count.comments, "comment")].filter(Boolean).join(' · ')
      : '';
    const description = clip(stats ? `${text} — ${stats}` : text, 300);
    const image = post && previewable(post.imageUrl) ? post.imageUrl : post && previewable(post.author.avatarUrl) ? post.author.avatarUrl : null;

    const tags = [
      `<title>${esc(title)}</title>`,
      `<meta name="description" content="${esc(description)}" />`,
      `<link rel="canonical" href="${esc(url)}" />`,
      `<meta property="og:site_name" content="Amerigam" />`,
      `<meta property="og:type" content="article" />`,
      `<meta property="og:url" content="${esc(url)}" />`,
      `<meta property="og:title" content="${esc(title)}" />`,
      `<meta property="og:description" content="${esc(description)}" />`,
      ...(image
        ? [
            `<meta property="og:image" content="${esc(absolute(origin, image))}" />`,
            `<meta property="og:image:alt" content="${esc(`Post by ${post!.author.displayName}`)}" />`,
            `<meta name="twitter:card" content="summary_large_image" />`,
            `<meta name="twitter:image" content="${esc(absolute(origin, image))}" />`,
          ]
        : [`<meta name="twitter:card" content="summary" />`]),
      `<meta name="twitter:title" content="${esc(title)}" />`,
      `<meta name="twitter:description" content="${esc(description)}" />`,
      ...(post ? [`<meta property="article:published_time" content="${post.createdAt.toISOString()}" />`] : []),
    ].join('\n    ');

    let html: string;
    if (page) {
      html = page
        .replace(/<title>[\s\S]*?<\/title>\s*/i, '')
        .replace(/<meta\s+name="description"[^>]*>\s*/i, '')
        .replace(/<\/head>/i, `    ${tags}\n  </head>`);
    } else {
      // no built app next to the server (e.g. local API only): still give crawlers the preview
      html = `<!doctype html><html lang="en"><head><meta charset="UTF-8" />\n    ${tags}\n  </head><body><p><a href="${esc(url)}">${esc(title)}</a></p><p>${esc(description)}</p></body></html>`;
    }
    res
      .status(post ? 200 : 404)
      .set('Cache-Control', 'public, max-age=300, s-maxage=300')
      .type('html')
      .send(html);
  } catch (err) {
    next(err);
  }
}
