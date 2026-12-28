import type { CSSProperties, ReactNode } from 'react';

/**
 * Amerigam line-icon set, drawn to match the reference screens (1.6px strokes,
 * rounded caps and joins, soft corners). `*-fill` variants mark the active tab.
 * `respect` is the "Ꝓ" glyph used for AP / Respect counts.
 */
const PATHS: Record<string, ReactNode> = {
  home: <path d="M4.2 10.2 11 4.6a1.6 1.6 0 0 1 2 0l6.8 5.6c.5.4.7 1 .7 1.6V19a2 2 0 0 1-2 2h-3a.8.8 0 0 1-.8-.8v-3.9a1.3 1.3 0 0 0-1.3-1.3h-2.8a1.3 1.3 0 0 0-1.3 1.3v3.9a.8.8 0 0 1-.8.8h-3a2 2 0 0 1-2-2v-7.2c0-.6.3-1.2.7-1.6z" />,
  'home-fill': <path d="M4.2 10.2 11 4.6a1.6 1.6 0 0 1 2 0l6.8 5.6c.5.4.7 1 .7 1.6V19a2 2 0 0 1-2 2h-3a.8.8 0 0 1-.8-.8v-3.9a1.3 1.3 0 0 0-1.3-1.3h-2.8a1.3 1.3 0 0 0-1.3 1.3v3.9a.8.8 0 0 1-.8.8h-3a2 2 0 0 1-2-2v-7.2c0-.6.3-1.2.7-1.6z" fill="currentColor" />,
  explore: (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M15.4 8.6 13.5 13.5 8.6 15.4 10.5 10.5z" />
    </>
  ),
  'explore-fill': (
    <>
      <circle cx="12" cy="12" r="8.75" />
      <path d="M15.4 8.6 13.5 13.5 8.6 15.4 10.5 10.5z" fill="currentColor" />
    </>
  ),
  search: (
    <>
      <circle cx="11" cy="11" r="6.5" />
      <path d="m20 20-4.2-4.2" />
    </>
  ),
  trophy: (
    <>
      <path d="M7.5 4.5c0-.3.2-.5.5-.5h8c.3 0 .5.2.5.5v4.8a4.5 4.5 0 0 1-9 0z" />
      <path d="M7.5 6.3H5.7A1.7 1.7 0 0 0 4 8.1a3.5 3.5 0 0 0 3.9 3.3M16.5 6.3h1.8A1.7 1.7 0 0 1 20 8.1a3.5 3.5 0 0 1-3.9 3.3M12 13.8v3" />
      <path d="M9.8 16.8h4.4a2 2 0 0 1 2 2v1.7H7.8v-1.7a2 2 0 0 1 2-2z" />
    </>
  ),
  'trophy-fill': (
    <>
      <path d="M7.5 4.5c0-.3.2-.5.5-.5h8c.3 0 .5.2.5.5v4.8a4.5 4.5 0 0 1-9 0z" fill="currentColor" />
      <path d="M7.5 6.3H5.7A1.7 1.7 0 0 0 4 8.1a3.5 3.5 0 0 0 3.9 3.3M16.5 6.3h1.8A1.7 1.7 0 0 1 20 8.1a3.5 3.5 0 0 1-3.9 3.3M12 13.8v3" />
      <path d="M9.8 16.8h4.4a2 2 0 0 1 2 2v1.7H7.8v-1.7a2 2 0 0 1 2-2z" fill="currentColor" />
    </>
  ),
  mail: (
    <>
      <rect x="3.5" y="5.5" width="17" height="13" rx="2.5" />
      <path d="m4 7 8 6 8-6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="4" />
      <path d="M4.5 20c1.2-3.6 4-5.5 7.5-5.5s6.3 1.9 7.5 5.5" />
    </>
  ),
  'user-plus': (
    <>
      <circle cx="10" cy="8.5" r="4" />
      <path d="M2.5 20c1.2-3.6 4-5.5 7.5-5.5 2 0 3.7.6 5 1.8M19 14v6M16 17h6" />
    </>
  ),
  plus: <path d="M12 4v16M4 12h16" />,
  bell: (
    <>
      <path d="M6 16.5V11a6 6 0 1 1 12 0v5.5l1.5 1.5h-15z" />
      <path d="M10 20.5a2 2 0 0 0 4 0" />
    </>
  ),
  back: <path d="M15 4 7 12l8 8" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  'more-v': (
    <>
      <circle cx="12" cy="5" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
      <circle cx="12" cy="19" r="1.4" fill="currentColor" stroke="none" />
    </>
  ),
  'more-h': (
    <>
      <circle cx="5" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="19" cy="12" r="1.6" fill="currentColor" stroke="none" />
    </>
  ),
  bookmark: <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" />,
  'bookmark-fill': <path d="M6.5 3.5h11v17l-5.5-4-5.5 4z" fill="currentColor" />,
  'bookmark-heart': (
    <>
      <path d="M5 3.5h14v17l-7-4.5-7 4.5z" />
      <path d="M12 12.2s-3-1.8-3-3.6a1.6 1.6 0 0 1 3-.8 1.6 1.6 0 0 1 3 .8c0 1.8-3 3.6-3 3.6z" />
    </>
  ),
  flame: <path d="M12 21c-3.8 0-6.5-2.6-6.5-6.2 0-3.4 2.6-5.3 3.6-8.3.9 1.6 1.8 2.4 2.9 2.8C12.4 6.5 13.6 4.4 15.5 3c-.3 2.9.6 4.6 1.8 6.3 1 1.5 1.7 3 1.7 5.3 0 3.7-3.1 6.4-7 6.4z" />,
  cards: (
    <>
      <rect x="3.25" y="7.25" width="13.5" height="12.5" rx="4.75" />
      <path d="M8 4.25h7.75a5 5 0 0 1 5 5v8.5" />
    </>
  ),
  repost: (
    <>
      <path d="M17 4l3 3-3 3" />
      <path d="M4 11.5V10a3 3 0 0 1 3-3h13M7 20l-3-3 3-3" />
      <path d="M20 12.5V14a3 3 0 0 1-3 3H4" />
    </>
  ),
  send: <path d="M20.2 3.8 10.6 13.4M20.2 3.8c.4-.1.7.2.6.6l-5.6 15.3c-.2.6-1.1.7-1.4.1l-3.2-6.4-6.4-3.2c-.6-.3-.5-1.2.1-1.4z" />,
  share: (
    <>
      <circle cx="18" cy="5.5" r="2.5" />
      <circle cx="6" cy="12" r="2.5" />
      <circle cx="18" cy="18.5" r="2.5" />
      <path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1" />
    </>
  ),
  star: <path d="m12 3.5 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.8l6.1-.7z" />,
  'star-fill': <path d="m12 3.5 2.6 5.6 6.1.7-4.5 4.2 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.8l6.1-.7z" fill="currentColor" />,
  ranking: (
    <>
      <rect x="3.25" y="11.5" width="5" height="9" rx="1.6" />
      <rect x="9.5" y="4" width="5" height="16.5" rx="1.6" />
      <rect x="15.75" y="8.5" width="5" height="12" rx="1.6" />
    </>
  ),
  'ranking-fill': (
    <>
      <rect x="3.25" y="11.5" width="5" height="9" rx="1.6" fill="currentColor" />
      <rect x="9.5" y="4" width="5" height="16.5" rx="1.6" fill="currentColor" />
      <rect x="15.75" y="8.5" width="5" height="12" rx="1.6" fill="currentColor" />
    </>
  ),
  /* podium with a star above the winner's step (Ranking header) */
  podium: (
    <>
      <path d="M3.5 20.5v-5.5h5.5v5.5M9 20.5V10.5h6v10M15 20.5v-7.5h5.5v7.5M2.5 20.5h19" />
      <path d="m12 2.6.95 1.95 2.1.3-1.52 1.48.36 2.1L12 7.44l-1.89.99.36-2.1-1.52-1.48 2.1-.3z" />
    </>
  ),
  volume: (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" />
    </>
  ),
  'volume-off': (
    <>
      <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" />
      <path d="m16 9.5 5 5M21 9.5l-5 5" />
    </>
  ),
  ticket: (
    <>
      <path d="M5.5 4h13a2 2 0 0 1 2 2v2.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z" />
      <path d="M3.5 14h17M4.5 17.5h15M5.5 21h13" />
    </>
  ),
  respect: (
    <>
      <ellipse cx="12" cy="8.6" rx="7.5" ry="4.6" />
      <path d="M12 4v16M9 20h6" />
    </>
  ),
  'respect-fill': (
    <>
      <ellipse cx="12" cy="8.6" rx="7.5" ry="4.6" fill="currentColor" />
      <path d="M12 13.2V20M9 20h6" />
    </>
  ),
  gallery: (
    <>
      <rect x="3" y="6" width="14" height="14" rx="2.5" />
      <path d="M7 3.5h11.5A2.5 2.5 0 0 1 21 6v11" />
      <path d="m3.5 17 4-4 3 3 2-2 4 4" />
      <circle cx="12.5" cy="10" r="1.3" />
    </>
  ),
  medal: (
    <>
      <path d="M7.5 3h3l1.5 5 1.5-5h3l-2.5 7.5" />
      <path d="M10 10.5 7.5 3" />
      <circle cx="12" cy="15.5" r="5" />
      <path d="m12 13 .8 1.6 1.7.2-1.2 1.2.3 1.7-1.6-.8-1.6.8.3-1.7-1.2-1.2 1.7-.2z" />
    </>
  ),
  // open hands holding a heart: Respect on a comment (as in the Comments mockup)
  'hand-heart': (
    <>
      <path d="M12 9.6s-2.6-1.6-2.6-3.2a1.4 1.4 0 0 1 2.6-.7 1.4 1.4 0 0 1 2.6.7c0 1.6-2.6 3.2-2.6 3.2z" />
      <path d="M3 13.5l3.2-1.6a2.6 2.6 0 0 1 2.2-.1l3.4 1.4a1.3 1.3 0 0 1-.9 2.4l-2.6-.7" />
      <path d="M11.4 15.2l4.6-1.5 3.2-1.8a1.4 1.4 0 0 1 1.6 2.2l-5.4 4.1a3 3 0 0 1-2.4.6L7 17.6 3 19" />
    </>
  ),
  'hand-heart-fill': (
    <>
      <path d="M12 9.6s-2.6-1.6-2.6-3.2a1.4 1.4 0 0 1 2.6-.7 1.4 1.4 0 0 1 2.6.7c0 1.6-2.6 3.2-2.6 3.2z" fill="currentColor" />
      <path d="M3 13.5l3.2-1.6a2.6 2.6 0 0 1 2.2-.1l3.4 1.4a1.3 1.3 0 0 1-.9 2.4l-2.6-.7" />
      <path d="M11.4 15.2l4.6-1.5 3.2-1.8a1.4 1.4 0 0 1 1.6 2.2l-5.4 4.1a3 3 0 0 1-2.4.6L7 17.6 3 19" />
    </>
  ),
  'book-heart': (
    <>
      <path d="M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z" />
      <path d="M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3" />
      <path d="M12 13.5s-3.2-1.9-3.2-3.9a1.7 1.7 0 0 1 3.2-.9 1.7 1.7 0 0 1 3.2.9c0 2-3.2 3.9-3.2 3.9z" />
    </>
  ),
  planet: (
    <>
      <circle cx="12" cy="12" r="6" />
      <path d="M5.2 14.5C2.6 16.4 1.5 18.3 2.3 19.3c1.3 1.6 7-.6 12.6-5S23 5.6 21.7 4c-.8-1-3-.6-5.7.9" />
    </>
  ),
  info: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.5M12 7.6v.1" />
    </>
  ),
  trash: <path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v5.5M14 11v5.5" />,
  reply: <path d="M9.5 6 4 11.5 9.5 17M4.5 11.5H14a6 6 0 0 1 6 6V19" />,
  forward: <path d="M14.5 6 20 11.5 14.5 17M19.5 11.5H10a6 6 0 0 0-6 6V19" />,
  'chevron-up': <path d="m5 15 7-7 7 7" />,
  'chevron-down': <path d="m5 9 7 7 7-7" />,
  'chevron-right': <path d="m9 5 7 7-7 7" />,
  'chevron-left': <path d="m15 5-7 7 7 7" />,
  pause: <path d="M8 5v14M16 5v14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  'check-circle': (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="m8 12.3 2.8 2.8L16.2 9.6" />
    </>
  ),
  alert: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 7.5v5.5M12 16.4v.1" />
    </>
  ),
  image: (
    <>
      <rect x="3.5" y="4.5" width="17" height="15" rx="3" />
      <path d="m4 16 4.5-4.5 4 4 2.5-2.5L20 18" />
      <circle cx="15.5" cy="9" r="1.5" />
    </>
  ),
  gif: (
    <>
      <rect x="3" y="5" width="18" height="14" rx="3" />
      <path d="M9.5 10H8a1.5 1.5 0 0 0-1.5 1.5v1A1.5 1.5 0 0 0 8 14h1.5v-2M12.5 9.5v5M15.5 14.5v-5h2.5M15.5 12h2" />
    </>
  ),
  location: (
    <>
      <path d="M12 21s-6.5-6.2-6.5-11.3a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z" />
      <circle cx="12" cy="9.7" r="2.3" />
    </>
  ),
  play: <path d="M7 4.5v15l13-7.5z" fill="currentColor" />,
  eye: (
    <>
      <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
      <circle cx="12" cy="12" r="3" />
    </>
  ),
  'eye-off': (
    <>
      <path d="M10 5.8c.6-.2 1.3-.3 2-.3 6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.4 3.2M6.2 7.4A16.7 16.7 0 0 0 2.5 12S6 18.5 12 18.5c1.7 0 3.1-.5 4.4-1.2" />
      <path d="M3.5 3.5l17 17M9.9 9.9a3 3 0 0 0 4.2 4.2" />
    </>
  ),
  logout: <path d="M14 4.5h4a1.5 1.5 0 0 1 1.5 1.5v12a1.5 1.5 0 0 1-1.5 1.5h-4M9.5 16.5 5 12l4.5-4.5M5 12h10" />,
  settings: (
    <>
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.6 1.6 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.6 1.6 0 0 0-2.7 1.1V21a2 2 0 1 1-4 0v-.1a1.6 1.6 0 0 0-2.7-1.1l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.6 1.6 0 0 0-1.1-2.7H3a2 2 0 1 1 0-4h.1a1.6 1.6 0 0 0 1.1-2.7l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.6 1.6 0 0 0 1.8.3H9a1.6 1.6 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.6 1.6 0 0 0 1 1.5 1.6 1.6 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.6 1.6 0 0 0-.3 1.8V9a1.6 1.6 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.6 1.6 0 0 0-1.5 1z" />
    </>
  ),
  edit: <path d="M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4" />,
  camera: (
    <>
      <path d="M4 8h3.5L9 5.5h6L16.5 8H20a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" />
      <circle cx="12" cy="13" r="3.5" />
    </>
  ),
  lock: (
    <>
      <rect x="5" y="10.5" width="14" height="10" rx="2.5" />
      <path d="M8 10.5V7.5a4 4 0 0 1 8 0v3" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.5 2.7 3.5 5.5 3.5 8.5s-1 5.8-3.5 8.5c-2.5-2.7-3.5-5.5-3.5-8.5s1-5.8 3.5-8.5z" />
    </>
  ),
  receipt: <path d="M6 3.5h12v17l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4-2 1.4zM9 8h6M9 11.5h6M9 15h3.5" />,
  link: <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />,
  shield: <path d="M12 3.5 19.5 6v5.5c0 4.6-3.2 8-7.5 9-4.3-1-7.5-4.4-7.5-9V6z" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M3.5 10h17M8 3v4M16 3v4" />
    </>
  ),
  whatsapp: (
    <>
      <path d="M4 20.5l1.2-4.2A8.5 8.5 0 1 1 8 19.2z" />
      <path d="M9 8.5c0 3.4 3 6.5 6.4 6.5l1.1-1.6-1.8-.9-.9.9c-1.1-.4-2.4-1.7-2.8-2.8l.9-.9-.9-1.8z" />
    </>
  ),
  instagram: (
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.2" cy="6.8" r="1" fill="currentColor" stroke="none" />
    </>
  ),
  x: <path d="M4 4l16 16M20 4 4 20" />,
  facebook: <path d="M14.5 21v-7.5h2.6l.4-3h-3V8.6c0-.9.3-1.5 1.6-1.5h1.6V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.9 1.4-3.9 4V10.5H8.9v3h2.6V21" />,
  google: (
    <>
      <path d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" fill="#4285F4" stroke="none" />
      <path d="M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" fill="#34A853" stroke="none" />
      <path d="M6.4 14c-.2-.6-.3-1.3-.3-2s.1-1.4.3-2V7.4H3.1a10 10 0 0 0 0 9.2z" fill="#FBBC05" stroke="none" />
      <path d="M12 5.9c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.4L6.4 10c.8-2.4 3-4.1 5.6-4.1z" fill="#EA4335" stroke="none" />
    </>
  ),
};

export type IconName = keyof typeof PATHS;

interface IconProps {
  name: IconName | string;
  size?: number;
  stroke?: number;
  className?: string;
  style?: CSSProperties;
  title?: string;
}

export function Icon({ name, size = 24, stroke = 1.6, className, style, title }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      style={style}
      aria-hidden={title ? undefined : true}
      role={title ? 'img' : undefined}
    >
      {title && <title>{title}</title>}
      {PATHS[name] ?? PATHS.info}
    </svg>
  );
}
