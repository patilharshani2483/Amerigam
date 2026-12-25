// Redraws the 8 achievement badges as vector art (crisp at any size) in the Amerigam palette.
// Same concepts and filenames as the badges cropped from the Achievement mockups, so nothing
// else changes. Writes <name>.svg (source) and <name>.png (320×320) to public/assets/icons/achievements.
// Usage: node scripts/draw-badges.mjs
import sharp from 'sharp';
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '../public/assets/icons/achievements');

// Palette only (see docs): no extra hues, no gradients.
const BG = '#242628';
const DARK = '#151718';
const IVORY = '#F4F1ED';
const RED = '#C9313B';
const WHITE = '#FFFFFF';
const GREY = '#A5A5A5';

const svg = (body) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 160" width="160" height="160">` +
  `<rect width="160" height="160" rx="34" fill="${BG}"/>` +
  // soft floor shadow that grounds every badge the same way
  `<ellipse cx="80" cy="140" rx="44" ry="6" fill="${DARK}" opacity="0.7"/>` +
  body +
  `</svg>`;

const hex = (cx, cy, r) =>
  Array.from({ length: 6 }, (_, i) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`;
  }).join(' ');

const gear = (cx, cy, r, teeth, color) => {
  let s = '';
  for (let i = 0; i < teeth; i++) {
    const a = (360 / teeth) * i;
    s += `<rect x="${cx - 4}" y="${cy - r - 6}" width="8" height="10" rx="2" fill="${color}" transform="rotate(${a} ${cx} ${cy})"/>`;
  }
  return s + `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`;
};

const badges = {
  // Emblem: winged hexagon shield with a gear core.
  'easy-shield': svg(`
    <path d="M30 70 L10 58 L18 82 L30 86 Z M130 70 L150 58 L142 82 L130 86 Z" fill="${GREY}"/>
    <polygon points="${hex(80, 76, 56)}" fill="${DARK}" stroke="${GREY}" stroke-width="6" stroke-linejoin="round"/>
    <polygon points="${hex(80, 76, 42)}" fill="none" stroke="${IVORY}" stroke-width="3" stroke-linejoin="round" opacity="0.85"/>
    ${gear(80, 76, 17, 8, RED)}
    <circle cx="80" cy="76" r="7" fill="${DARK}"/>
    <circle cx="80" cy="76" r="3" fill="${IVORY}"/>`),

  // Stopwatch with a sweep arc and the hand past the first quarter.
  'easy-stopwatch': svg(`
    <rect x="70" y="18" width="20" height="10" rx="3" fill="${IVORY}"/>
    <rect x="76" y="26" width="8" height="10" fill="${GREY}"/>
    <rect x="112" y="34" width="12" height="8" rx="3" fill="${GREY}" transform="rotate(42 118 38)"/>
    <circle cx="80" cy="84" r="50" fill="${DARK}" stroke="${GREY}" stroke-width="7"/>
    ${Array.from({ length: 12 }, (_, i) => `<line x1="80" y1="${i % 3 === 0 ? 41 : 43}" x2="80" y2="${i % 3 === 0 ? 51 : 48}" stroke="${IVORY}" stroke-width="${i % 3 === 0 ? 4 : 2}" stroke-linecap="round" opacity="${i % 3 === 0 ? 1 : 0.55}" transform="rotate(${i * 30} 80 84)"/>`).join('')}
    <path d="M80 44 A40 40 0 0 1 117.6 70.3" fill="none" stroke="${RED}" stroke-width="6" stroke-linecap="round"/>
    <line x1="80" y1="84" x2="106" y2="62" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>
    <line x1="80" y1="84" x2="70" y2="96" stroke="${IVORY}" stroke-width="3" stroke-linecap="round"/>
    <circle cx="80" cy="84" r="6" fill="${IVORY}"/>`),

  // Race tyre (front view) under a diamond crest.
  'easy-suit': svg(`
    <rect x="46" y="44" width="68" height="94" rx="26" fill="${DARK}" stroke="${GREY}" stroke-width="6"/>
    ${[60, 76, 92, 108, 124].map((y) => `<path d="M56 ${y} L80 ${y - 10} L104 ${y}" fill="none" stroke="${GREY}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" opacity="0.8"/>`).join('')}
    <line x1="80" y1="50" x2="80" y2="132" stroke="${DARK}" stroke-width="4"/>
    <polygon points="80,14 98,34 80,52 62,34" fill="${RED}" stroke="${IVORY}" stroke-width="3" stroke-linejoin="round"/>
    <polygon points="80,22 90,34 80,44 70,34" fill="${IVORY}" opacity="0.35"/>`),

  // Trophy cup with a red band on a stepped plinth.
  'easy-trophy': svg(`
    <path d="M52 40 C30 40 28 74 58 80" fill="none" stroke="${GREY}" stroke-width="7" stroke-linecap="round"/>
    <path d="M108 40 C130 40 132 74 102 80" fill="none" stroke="${GREY}" stroke-width="7" stroke-linecap="round"/>
    <path d="M48 30 H112 V56 C112 80 98 94 80 94 C62 94 48 80 48 56 Z" fill="${IVORY}"/>
    <rect x="48" y="46" width="64" height="10" fill="${RED}"/>
    <path d="M58 34 V56 C58 70 64 80 72 85" fill="none" stroke="${WHITE}" stroke-width="4" stroke-linecap="round" opacity="0.8"/>
    <rect x="73" y="94" width="14" height="16" fill="${GREY}"/>
    <rect x="58" y="108" width="44" height="10" rx="3" fill="${IVORY}"/>
    <rect x="48" y="118" width="64" height="14" rx="4" fill="${RED}"/>`),

  // Single-seater, nose-on, wearing #10.
  'rare-car': svg(`
    <rect x="26" y="34" width="22" height="30" rx="6" fill="${DARK}" stroke="${GREY}" stroke-width="3"/>
    <rect x="112" y="34" width="22" height="30" rx="6" fill="${DARK}" stroke="${GREY}" stroke-width="3"/>
    <rect x="22" y="98" width="26" height="34" rx="7" fill="${DARK}" stroke="${GREY}" stroke-width="3"/>
    <rect x="112" y="98" width="26" height="34" rx="7" fill="${DARK}" stroke="${GREY}" stroke-width="3"/>
    <rect x="34" y="22" width="92" height="12" rx="4" fill="${RED}"/>
    <path d="M66 30 H94 L102 112 H58 Z" fill="${IVORY}"/>
    <path d="M48 112 H112 L118 126 H42 Z" fill="${RED}"/>
    <rect x="30" y="122" width="100" height="10" rx="3" fill="${RED}"/>
    <path d="M70 58 H90 L92 70 H68 Z" fill="${DARK}"/>
    <text x="80" y="100" text-anchor="middle" font-family="Arial Black, Arial, sans-serif" font-weight="900" font-size="26" fill="${DARK}">10</text>`),

  // Circuit map in a ring with the start marker.
  'rare-circuit': svg(`
    <circle cx="80" cy="78" r="56" fill="${DARK}" stroke="${RED}" stroke-width="6"/>
    <circle cx="80" cy="78" r="46" fill="none" stroke="${GREY}" stroke-width="1.5" opacity="0.5"/>
    <path d="M52 104 L48 78 C46 64 56 56 64 62 L72 70 C78 74 84 70 82 62 L78 50 C76 42 86 38 92 44 L110 62 C116 68 114 76 106 78 L96 80 C90 82 90 90 96 94 L104 100 C110 106 104 114 96 112 L60 110 C56 110 53 108 52 104 Z"
      fill="none" stroke="${IVORY}" stroke-width="6" stroke-linejoin="round"/>
    <line x1="44" y1="88" x2="56" y2="86" stroke="${RED}" stroke-width="5" stroke-linecap="round"/>
    <circle cx="92" cy="44" r="5" fill="${RED}"/>`),

  // Race helmet, side-on, with a red livery stripe and dark visor.
  'rare-helmet': svg(`
    <path d="M38 98 C34 56 58 26 92 26 C122 26 138 52 136 86 L134 112 C134 120 128 126 120 126 H56 C46 126 40 118 38 108 Z" fill="${IVORY}"/>
    <path d="M44 74 C56 44 84 34 112 40 L118 52 C92 46 66 54 50 82 Z" fill="${RED}"/>
    <path d="M74 70 H134 C138 70 140 74 138 78 L132 96 C131 99 128 100 125 100 H80 C74 100 70 96 70 90 V74 C70 72 72 70 74 70 Z" fill="${DARK}"/>
    <path d="M84 76 H120" stroke="${WHITE}" stroke-width="3" stroke-linecap="round" opacity="0.45"/>
    <path d="M52 126 H120 L116 134 H58 Z" fill="${GREY}"/>
    <circle cx="60" cy="98" r="5" fill="${GREY}"/>`),

  // Racing steering wheel with red grips and a central hub.
  'rare-wheel': svg(`
    <path fill-rule="evenodd" fill="${DARK}" stroke="${GREY}" stroke-width="4"
      d="M14 70 C14 50 28 40 46 40 H114 C132 40 146 50 146 70 V92 C146 112 134 124 116 124 H44 C26 124 14 112 14 92 Z
         M40 58 C36 58 34 62 36 66 L42 76 H118 L124 66 C126 62 124 58 120 58 Z"/>
    <path d="M14 70 C14 52 24 42 38 40 L40 124 C24 122 14 110 14 92 Z" fill="${RED}"/>
    <path d="M146 70 C146 52 136 42 122 40 L120 124 C136 122 146 110 146 92 Z" fill="${RED}"/>
    <rect x="54" y="80" width="52" height="34" rx="8" fill="${IVORY}"/>
    <rect x="62" y="86" width="36" height="14" rx="3" fill="${DARK}"/>
    <rect x="66" y="90" width="8" height="6" rx="1" fill="${RED}"/><rect x="78" y="90" width="16" height="6" rx="1" fill="${GREY}"/>
    <circle cx="62" cy="107" r="3.5" fill="${RED}"/><circle cx="98" cy="107" r="3.5" fill="${RED}"/>
    <circle cx="80" cy="107" r="3.5" fill="${DARK}"/>
    <path d="M68 34 L72 24 L80 31 L88 24 L92 34 Z" fill="${IVORY}"/>`),
};

for (const [name, s] of Object.entries(badges)) {
  writeFileSync(join(OUT, `${name}.svg`), s);
  await sharp(Buffer.from(s), { density: 288 }).resize(320, 320).png({ compressionLevel: 9 }).toFile(join(OUT, `${name}.png`));
  console.log('drew', name);
}
