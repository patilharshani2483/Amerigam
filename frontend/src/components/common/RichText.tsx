import { Fragment } from 'react';
import { Link } from 'react-router-dom';

// No regex look-behind (older Safari). The "@" check below keeps e-mail addresses from becoming links.
const TOKENS = /(@[a-z0-9._]{3,30}|https?:\/\/[^\s<]+)/gi;

/** Text with @username mentions linked to profiles and bare http(s) links made clickable. */
export function RichText({ text }: { text: string }) {
  const parts = text.split(TOKENS);
  return (
    <>
      {parts.map((p, i) => {
        if (!p) return null;
        const prev = parts[i - 1] ?? '';
        const glued = /[a-z0-9._]$/i.test(prev); // part of an e-mail address, not a mention
        if (p.startsWith('@') && !glued && /^@[a-z0-9._]{3,30}$/i.test(p)) {
          const username = p.slice(1).toLowerCase().replace(/\.+$/, '');
          return (
            <Link key={i} to={`/u/${username}`} className="mention" onClick={(e) => e.stopPropagation()}>
              {p}
            </Link>
          );
        }
        if (/^https?:\/\//i.test(p)) {
          return (
            <a key={i} href={p} target="_blank" rel="noopener noreferrer nofollow" className="mention" onClick={(e) => e.stopPropagation()}>
              {p.replace(/^https?:\/\/(www\.)?/i, '').slice(0, 48)}
            </a>
          );
        }
        return <Fragment key={i}>{p}</Fragment>;
      })}
    </>
  );
}
