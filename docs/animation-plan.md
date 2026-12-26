# Animation plan

The guiding rule is that motion explains state changes: where something came from and where it went. Decoration is kept to a minimum. Everything animates `transform` and `opacity` only, and nothing animates `filter` on a parent of fixed elements, because that would break `position: fixed`.

## 1. Headline morph (signature interaction)

Files: `components/headlines/HeadlineStage.tsx`, `HeadlineTicker.tsx`, `pages/home/HomePage.tsx`.

| State | What you see |
|---|---|
| At rest (scrollY = 0) | Up to 6 headline cards in a deck modelled on the JioHotstar "For You" hero: each card behind the front one is 6 % smaller, vertically centred, peeks out 14 px further right and is dimmed 16 %. It swaps on its own like a streaming-app hero carousel. The active pager dot is a progress bar that fills over 4.5 s (`AUTO_MS`); when it fills, the front card keeps its full size and slides straight out to the left on top (520 ms) while the card behind grows into the front slot (560 ms); the old card then re-enters at the back. Cards and ticker thumbnails share the artwork's own ~6:5 shape, so every photo fills its frame sharply with nothing important cut off and no zoom. While you drag, the card follows your finger; release past 50 px to swap, or it springs back. Arrow keys and dots jump directly; going backwards sweeps the new card in from the left. Auto-play pauses on hover, focus, touch, once scrolling starts, and in a background tab. |
| Scrolling (0 < p < 1) | A fixed overlay layer holds the cards. On every animation frame, `p = scrollY / distance` (eased). Each card's width, height, radius, x, y, rotation and scale are interpolated from its stack slot to its pill slot in the ticker under the header (pill geometry from `tickerGeometry()`, gap 6 px, padding 13 px). The controls fade out by p = 0.25 and the feed fades in with p. |
| Docked (p ≥ 1) | The overlay hides and the real sticky `HeadlineTicker` shows. It uses identical geometry, so the swap is invisible. Once docked, the ticker keeps the headlines moving as a seamless loop (the set repeats until it covers the column twice; fades at both edges) and pauses on hover or focus. The morph follows the scroll position exactly and never scrolls the page by itself, so the page stays where the user stops and scrolling back up reverses the morph. |

Implementation notes:

- The morph runs imperatively with `requestAnimationFrame` and direct style writes. React doesn't re-render while scrolling, which keeps it at 60 fps on mid-range phones.
- A spacer reserves exactly the scroll distance the morph consumes, so feed content never jumps or overlaps.
- Auto-play is driven by the CSS fill animation itself (`animationend` → next), so the progress bar and the swap can never drift apart, and pausing is just `animation-play-state: paused`.
- Swap animations use the CSS `translate`/`rotate` properties, which compose with the inline 3D `transform` the morph writes, so both can run at once.
- On short landscape screens (height < 500 px) the card becomes wide (up to 1.75:1) under the header and the pager moves beside it.
- Geometry is recomputed on resize and orientation change, and on desktop it is measured against the content column next to the rail.
- At most 10 headlines are fetched (the server enforces the limit), so the ticker always fits.

## 2. Page and component motion (Framer Motion)

| Where | Motion |
|---|---|
| Route change | `PageTransition`: 260 ms fade + 12 px rise. `transform: none` at the end, so fixed children stay fixed. |
| Lists (feed, ranking, mailbox, boards) | `Reveal` / `Stagger`: in-view fade-up, 35 ms stagger, capped at 8 items. |
| Bottom sheets | Spring slide-up. The scrim fades in. Close button, scrim tap or Esc dismisses them. |
| Dock | Hides on scroll-down and returns on scroll-up (spring). The active dot uses a shared `layoutId`. |
| Toggles (Respect, save, star, follow) | Pop scale (1 → 1.25 → 1) and an optimistic count change. |
| Stats | `AnimatedCounter` counts up when in view. |
| Ranking hero | Parallax: y 0 → 60 px and scale 1 → 0.92 over the first 300 px. |
| Profile stage | Blobs and figure parallax on scroll and pointer. Stats float. |
| Tickets and passes | `TiltCard`: pointer-driven 3D tilt (max 8°) with a glare highlight. |
| Login | Collage cards parallax with the pointer and float. A lazy React Three Fiber scene (torus, knot and glass sphere in brand colours) appears only on wide screens, with lighting built locally so no remote HDR is downloaded. |
| Buttons | 600 ms sheen sweep on hover, 0.97 press scale. |

## 3. 3D budget

The `three` / R3F chunk (about 330 KB gzipped) is lazy-loaded only on the login page, and only on screens at least 720 px wide that don't prefer reduced motion. Every other "3D" effect is CSS perspective (stack, tilt, rails), which costs nothing extra.

## 4. Reduced motion

`MotionConfig reducedMotion="user"` disables Framer transforms. CSS in `animations.css` collapses durations under `prefers-reduced-motion: reduce`. In addition:

- **Headline morph:** no interpolation. The stack switches to the docked ticker instantly at half the scroll distance, so content is never covered.
- **Auto-play, swap slides and marquee:** all off. Dots and arrows still change the front card instantly.
- **Tilt and parallax:** disabled.
- **3D scene:** not loaded.

## Smooth scrolling (Home)

The Home page uses Lenis (`hooks/useSmoothScroll.ts`) for streaming-app style scrolling. Wheel and trackpad input glides with easing (lerp 0.1), while touch keeps the phone's native momentum.

Lenis moves the real window scroll position, so the sticky header, the scroll-linked headline morph and scroll events behave as before. Sheets and dialogs scroll on their own (Lenis `prevent`), and Lenis stops while a sheet locks the page. It is off when the user asks for reduced motion.

Feed posts fade and rise in (18 px, scale 0.985 → 1, 500 ms). The animation starts a quarter-screen before a post enters the viewport, so content is already in place when it scrolls into view.
