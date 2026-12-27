import { useQuery } from '@tanstack/react-query';
import { motion } from 'framer-motion';
import { userApi } from '../../api/endpoints';
import type { Achievement, Profile } from '../../types';
import { Avatar } from '../common/Avatar';
import { RichText } from '../common/RichText';
import { SmartImage } from '../common/SmartImage';
import { VerifiedBadge } from '../common/VerifiedBadge';
import { Icon } from '../common/Icon';

/**
 * "About" laid out like an encyclopedia article: a lead paragraph, an infobox, titled sections and an
 * Honours list built from the achievements the person really earned on Amerigam.
 *
 * The About text is the person's own. It is read as:
 *   - first block without bullets  → lead paragraph
 *   - a line followed by "•"/"-" lines → a section with that title
 *   - "Key: Value" bullets in a section whose title mentions "fact" → rows of the infobox
 */
type Section = { title: string; items: string[]; paragraphs: string[] };

function parseAbout(text: string) {
  const blocks = text.replace(/\r\n/g, '\n').split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean);
  const lead: string[] = [];
  const sections: Section[] = [];
  const facts: [string, string][] = [];
  const bullet = /^\s*(?:[•\-–*]|\d+[.)])\s+/;
  for (const block of blocks) {
    const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
    const hasBullets = lines.some((l) => bullet.test(l));
    const titled = lines.length > 1 && !bullet.test(lines[0]) && lines[0].length <= 60 && !/[.!?]$/.test(lines[0]);
    if (!hasBullets && !titled) {
      if (sections.length) sections[sections.length - 1].paragraphs.push(block);
      else lead.push(block);
      continue;
    }
    const title = titled ? lines[0] : 'Details';
    const body = titled ? lines.slice(1) : lines;
    const items = body.filter((l) => bullet.test(l)).map((l) => l.replace(bullet, ''));
    const paragraphs = body.filter((l) => !bullet.test(l));
    if (/fact/i.test(title)) {
      for (const it of items) {
        const m = it.match(/^([^:]{2,24}):\s*(.+)$/);
        if (m) facts.push([m[1].trim(), m[2].trim()]);
        else paragraphs.push(it);
      }
      if (paragraphs.length) sections.push({ title, items: [], paragraphs });
    } else sections.push({ title, items, paragraphs });
  }
  return { lead, sections, facts };
}

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const fadeUp = {
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-40px' },
  transition: { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const },
};

export function AboutWiki({ profile }: { profile: Profile }) {
  const ach = useQuery({ queryKey: ['profile', profile.username, 'achievements'], queryFn: () => userApi.achievements(profile.username) });
  const { lead, sections, facts } = parseAbout(profile.about ?? '');
  const earned: Achievement[] = (ach.data ?? []).filter((a) => a.earned).sort((a, b) => +new Date(b.earnedAt!) - +new Date(a.earnedAt!));
  const joined = new Date(profile.createdAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const kind = profile.isOrganization ? 'Organization' : 'Member';
  const toc = [...sections.map((s) => s.title), ...(earned.length ? ['Achievements'] : [])];

  return (
    <article className="wiki">
      {/* infobox: right column on wide screens, first on phones */}
      <motion.aside className="wiki__box" {...fadeUp}>
        <header className="wiki__box-head">
          <b>{profile.displayName}</b>
          {profile.verified && <VerifiedBadge size={16} org={profile.isOrganization} />}
        </header>
        <div className="wiki__box-media">
          {profile.heroUrl ? <SmartImage src={profile.heroUrl} alt={profile.displayName} /> : <Avatar src={profile.avatarUrl} name={profile.displayName} size={120} glow />}
        </div>
        {profile.bio && <p className="wiki__box-caption">{profile.bio}</p>}
        <table className="wiki__table">
          <tbody>
            {facts.map(([k, v]) => (
              <tr key={k}>
                <th scope="row">{k}</th>
                <td>{v}</td>
              </tr>
            ))}
            <tr className="wiki__table-group">
              <th colSpan={2}>On Amerigam</th>
            </tr>
            <tr>
              <th scope="row">Username</th>
              <td>@{profile.username}</td>
            </tr>
            <tr>
              <th scope="row">Account</th>
              <td>{profile.verified ? `Verified ${kind.toLowerCase()}` : kind}</td>
            </tr>
            <tr>
              <th scope="row">Joined</th>
              <td>{joined}</td>
            </tr>
            <tr>
              <th scope="row">Connections</th>
              <td>{profile.stats.followers.toLocaleString()}</td>
            </tr>
            <tr>
              <th scope="row">Respect</th>
              <td>{profile.stats.respect.toLocaleString()}</td>
            </tr>
            <tr>
              <th scope="row">AP points</th>
              <td>{profile.stats.points.toLocaleString()}</td>
            </tr>
            {profile.stats.rank != null && (
              <tr>
                <th scope="row">Ranking</th>
                <td>#{profile.stats.rank}</td>
              </tr>
            )}
            <tr>
              <th scope="row">Achievements</th>
              <td>{ach.data ? `${earned.length} of ${ach.data.length}` : '…'}</td>
            </tr>
          </tbody>
        </table>
      </motion.aside>

      <div className="wiki__body">
        <motion.h2 className="wiki__title" {...fadeUp}>
          {profile.displayName}
        </motion.h2>
        <p className="wiki__from">From Amerigam · @{profile.username}</p>

        {lead.length ? (
          lead.map((p, i) => (
            <motion.p key={i} className="wiki__lead prewrap" {...fadeUp}>
              <RichText text={p} />
            </motion.p>
          ))
        ) : (
          <p className="t-muted">{profile.isMe ? 'Add an About section from Edit profile: a short intro, then titled sections such as “Quick Facts” or “Career Highlights” with • bullet points.' : 'No about information yet.'}</p>
        )}

        {toc.length > 1 && (
          <motion.nav className="wiki__toc" aria-label="Contents" {...fadeUp}>
            <b>Contents</b>
            <ol>
              {toc.map((t) => (
                <li key={t}>
                  <a href={`#about-${slug(t)}`} onClick={(e) => { e.preventDefault(); document.getElementById(`about-${slug(t)}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }}>
                    {t}
                  </a>
                </li>
              ))}
            </ol>
          </motion.nav>
        )}

        {sections.map((s) => (
          <motion.section key={s.title} id={`about-${slug(s.title)}`} className="wiki__section" {...fadeUp}>
            <h3>{s.title}</h3>
            {s.paragraphs.map((p, i) => (
              <p key={i} className="prewrap">
                <RichText text={p} />
              </p>
            ))}
            {s.items.length > 0 && (
              <ul>
                {s.items.map((it, i) => {
                  const m = it.match(/^([^:]{2,28}):\s*(.+)$/);
                  return (
                    <motion.li key={i} initial={{ opacity: 0, x: -12 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ delay: i * 0.05, duration: 0.35 }}>
                      {m ? (
                        <>
                          <b>{m[1]}:</b> <RichText text={m[2]} />
                        </>
                      ) : (
                        <RichText text={it} />
                      )}
                    </motion.li>
                  );
                })}
              </ul>
            )}
          </motion.section>
        ))}

        {earned.length > 0 && (
          <motion.section id="about-achievements" className="wiki__section" {...fadeUp}>
            <h3>Achievements</h3>
            <p className="t-sm t-muted">Badges earned on Amerigam, newest first.</p>
            <ol className="wiki__honours">
              {earned.map((a, i) => (
                <motion.li key={a.id} initial={{ opacity: 0, y: 12, scale: 0.98 }} whileInView={{ opacity: 1, y: 0, scale: 1 }} viewport={{ once: true }} transition={{ delay: i * 0.06, duration: 0.4 }}>
                  <img src={a.iconUrl} alt="" width={44} height={44} />
                  <div className="grow">
                    <b>{a.name}</b>
                    <span className={a.rarity === 'RARE' ? 'wiki__rarity is-rare' : 'wiki__rarity'}>{a.rarity === 'RARE' ? 'Rare' : 'Easy'}</span>
                    <p>{a.description}</p>
                  </div>
                  <time className="t-xs t-muted">
                    <Icon name="medal" size={14} /> {new Date(a.earnedAt!).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </time>
                </motion.li>
              ))}
            </ol>
          </motion.section>
        )}
      </div>
    </article>
  );
}
