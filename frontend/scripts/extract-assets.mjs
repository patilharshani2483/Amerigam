#!/usr/bin/env node
/**
 * Extracts the imagery used by the app out of the supplied Amerigam reference
 * screens (reference/screens/*.png, 402×874 each) into frontend/public/assets.
 *
 * Every asset the app references is listed here with the screen it comes from
 * and its crop box (left, top, width, height in screenshot pixels). The table is
 * mirrored in docs/asset-mapping.md.
 *
 * Existing files are NOT overwritten (pass --force to re-extract), so a
 * high-resolution original dropped in under the same name always wins.
 *
 * Usage:  node frontend/scripts/extract-assets.mjs [--force]
 */
import sharp from 'sharp';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = resolve(here, '..', '..');
const screens = join(root, 'reference', 'screens');
const out = join(root, 'frontend', 'public', 'assets');
const force = process.argv.includes('--force');
const SCALE = 3; // upsample so crops stay crisp-ish on retina; originals should replace these

/** [output path (relative to public/assets), source screen, left, top, width, height, round?] */
export const ASSETS = [
  // ── Login collage (Log in Page) ─────────────────────────────────────────
  ['images/login/login-racing-cars.jpg', 'Log in Page.png', 0, 0, 157, 83],
  ['images/login/login-f1-poster.jpg', 'Log in Page.png', 127, 20, 181, 238],
  ['images/login/login-discipline.jpg', 'Log in Page.png', 0, 177, 156, 180],
  ['images/login/login-statue.jpg', 'Log in Page.png', 312, 76, 42, 80],
  ['images/login/login-focus.jpg', 'Log in Page.png', 317, 254, 85, 85],

  // ── Headlines (Home Page with Headline / -1 / -2) ───────────────────────
  ['images/headlines/headline-goal.jpg', 'Home Page with Headline.png', 16, 230, 324, 292],
  ['images/headlines/headline-responsibility.jpg', 'Home Page with Headline-1.png', 16, 240, 326, 268],
  ['images/headlines/headline-finish-it.jpg', 'Home Page with Headline-2.png', 16, 242, 326, 268],

  // ── Post / discovery imagery ────────────────────────────────────────────
  ['images/posts/post-no-legacy.jpg', 'Share Preview.png', 34, 304, 336, 246],
  ['images/posts/post-moonwalk-spotlight.jpg', 'Search Home.png', 15, 266, 174, 378],
  ['images/posts/post-striker-portrait.jpg', 'Search Home.png', 213, 138, 174, 306],
  ['images/posts/post-red-dunk.jpg', 'Profile With photoes.png', 67, 312, 122, 168],
  ['images/posts/post-street-court.jpg', 'Profile With photoes.png', 67, 652, 122, 170],
  ['images/posts/post-coastal-car.jpg', 'Profile With photoes.png', 212, 652, 122, 170],
  ['images/posts/post-anime-cat.jpg', 'Search all.png', 15, 455, 174, 104],
  ['images/posts/post-anime-car.jpg', 'Search all.png', 15, 575, 174, 175],
  ['images/posts/post-red-jacket.jpg', 'Search all.png', 213, 454, 174, 246],
  ['images/posts/post-desert-road.jpg', 'Search Home.png', 15, 824, 174, 48],
  ['images/posts/post-forest-flags.jpg', 'Search Home.png', 213, 786, 174, 86],

  // ── Avatars ─────────────────────────────────────────────────────────────
  ['images/avatars/maxverstappen.jpg', 'Search all.png', 17, 141, 54, 54, true],
  ['images/avatars/michaeljackson.jpg', 'Search all.png', 17, 208, 52, 52, true],
  ['images/avatars/f1events.jpg', 'Search all.png', 212, 298, 44, 44, true],
  ['images/avatars/cristiano.jpg', 'Search all.png', 38, 785, 46, 46, true],
  ['images/avatars/taylorswift.jpg', 'Search all.png', 236, 794, 46, 46, true],
  ['images/avatars/aarav.mehta.jpg', 'Comments.png', 14, 124, 54, 54, true],
  ['images/avatars/kabir.mk14.jpg', 'Comments.png', 14, 225, 54, 54, true],
  ['images/avatars/devpatel.jpg', 'Comments.png', 14, 312, 54, 54, true],
  ['images/avatars/rohan.dance.jpg', 'Comments.png', 14, 397, 54, 54, true],
  ['images/avatars/fifaevents.jpg', 'Mail 3.png', 19, 96, 56, 56, true],

  // ── Competition posters (Competition Home 3×4 grid) ─────────────────────
  ['images/competitions/world-cup-we-are.jpg', 'Competition Home.png', 14, 111, 112, 166],
  ['images/competitions/japanese-grand-prix.jpg', 'Competition Home.png', 144, 111, 112, 166],
  ['images/competitions/world-cup-final-ny.jpg', 'Competition Home.png', 275, 111, 112, 166],
  ['images/competitions/world-cup-sunrise.jpg', 'Competition Home.png', 14, 305, 112, 166],
  ['images/competitions/valorant-champions.jpg', 'Competition Home.png', 144, 305, 112, 166],
  ['images/competitions/champions-league.jpg', 'Competition Home.png', 275, 305, 112, 166],
  ['images/competitions/cathedral-counter-strike.jpg', 'Competition Home.png', 14, 499, 112, 166],
  ['images/competitions/azerbaijan-grand-prix.jpg', 'Competition Home.png', 144, 499, 112, 166],
  ['images/competitions/fifa-world-cup-2026.jpg', 'Competition Home.png', 275, 499, 112, 166],
  ['images/competitions/nba-finals.jpg', 'Competition Home.png', 14, 693, 112, 166],
  ['images/competitions/t20-world-cup.jpg', 'Competition Home.png', 144, 693, 112, 166],
  ['images/competitions/champions-cup.jpg', 'Competition Home.png', 275, 693, 112, 166],

  // ── Competition location gallery (Competion In) ─────────────────────────
  ['images/competitions/gallery/monaco-car.jpg', 'Competion In.png', 15, 695, 173, 172],
  ['images/competitions/gallery/monaco-hairpin.jpg', 'Competion In.png', 212, 695, 77, 76],
  ['images/competitions/gallery/monaco-stands.jpg', 'Competion In.png', 312, 695, 77, 76],
  ['images/competitions/gallery/monaco-tunnel.jpg', 'Competion In.png', 212, 798, 77, 70],
  ['images/competitions/gallery/monaco-straight.jpg', 'Competion In.png', 312, 798, 77, 70],

  // ── Prediction team marks (Prediction 1) ────────────────────────────────
  ['images/predictions/team-new-york.png', 'Prediction 1.png', 64, 160, 76, 78],
  ['images/predictions/team-kansas-city.png', 'Prediction 1.png', 262, 154, 74, 84],

  // ── Ranking hero (Ranking Page) ─────────────────────────────────────────
  ['graphics/ranking-hero.jpg', 'Ranking Page.png', 13, 118, 376, 294],

  // ── Profile stage figures (Profile 1 / Profile 9 / Without Photos) ──────
  ['images/profile/hero-maxverstappen.jpg', 'Profile 1.png', 70, 168, 262, 534],
  ['images/profile/hero-illustrated.jpg', 'Profile 9.png', 110, 188, 182, 512],
  ['images/profile/empty-gallery-figure.jpg', 'Profile Without Photos.png', 40, 372, 334, 340],

  // ── Community tiles (Community) ─────────────────────────────────────────
  ['images/communities/community-01.jpg', 'Community.png', 55, 310, 130, 130],
  ['images/communities/community-02.jpg', 'Community.png', 205, 310, 130, 130],
  ['images/communities/community-03.jpg', 'Community.png', 55, 462, 130, 130],
  ['images/communities/community-04.jpg', 'Community.png', 205, 462, 130, 130],
  ['images/communities/community-05.jpg', 'Community.png', 55, 613, 130, 130],
  ['images/communities/community-06.jpg', 'Community.png', 207, 615, 130, 130],
  ['images/communities/community-07.jpg', 'Community.png', 55, 765, 130, 105],
  ['images/communities/community-08.jpg', 'Community.png', 209, 765, 130, 105],

  // ── Achievement badges (Profile Achivement Page 1) ──────────────────────
  ['icons/achievements/rare-helmet.png', 'Profile Achivement Page 1.png', 86, 353, 40, 40],
  ['icons/achievements/rare-car.png', 'Profile Achivement Page 1.png', 144, 353, 40, 40],
  ['icons/achievements/rare-wheel.png', 'Profile Achivement Page 1.png', 202, 353, 40, 40],
  ['icons/achievements/rare-circuit.png', 'Profile Achivement Page 1.png', 260, 353, 40, 40],
  ['icons/achievements/easy-trophy.png', 'Profile Achivement Page 1.png', 84, 482, 40, 40],
  ['icons/achievements/easy-stopwatch.png', 'Profile Achivement Page 1.png', 142, 482, 40, 40],
  ['icons/achievements/easy-suit.png', 'Profile Achivement Page 1.png', 200, 482, 40, 40],
  ['icons/achievements/easy-shield.png', 'Profile Achivement Page 1.png', 258, 482, 40, 40],

  // ── Mail attachment artwork (Mail 3 / Mail 4 / Mailbox Home) ────────────
  ['graphics/mail/team-sheet.jpg', 'Mail 3.png', 46, 506, 292, 152],
  ['graphics/mail/participant-banner.jpg', 'Mail 3.png', 34, 346, 322, 120],
];

async function run() {
  let made = 0;
  let skipped = 0;
  for (const [rel, screen, left, top, width, height, round] of ASSETS) {
    const dest = join(out, rel);
    if (existsSync(dest) && !force) {
      skipped++;
      continue;
    }
    mkdirSync(dirname(dest), { recursive: true });
    let img = sharp(join(screens, screen))
      .extract({ left, top, width, height })
      .resize(width * SCALE, height * SCALE, { kernel: 'lanczos3' })
      .sharpen({ sigma: 0.6 });
    if (round) {
      const s = Math.min(width, height) * SCALE;
      const mask = Buffer.from(`<svg width="${s}" height="${s}"><circle cx="${s / 2}" cy="${s / 2}" r="${s / 2}"/></svg>`);
      img = img.resize(s, s).composite([{ input: mask, blend: 'dest-in' }]).flatten({ background: '#242628' });
    }
    if (rel.endsWith('.png')) await img.png().toFile(dest);
    else await img.jpeg({ quality: 90, mozjpeg: true }).toFile(dest);
    made++;
  }
  console.log(`Amerigam assets: ${made} extracted, ${skipped} already present (kept).`);
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
