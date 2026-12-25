# Responsive plan

The mockups are 402 px wide, so the layout is mobile-first. Larger screens are not a scaled-up phone. Each breakpoint re-flows the layout to use the extra room, and every page sits in a centered content column (`--content-w`).

| Breakpoint | Layout |
|---|---|
| < 375 px (small phones, checked at 320 and 360) | Page padding 14 px. Compact Watch Now button. Profile stats rail shrinks to its 36 px column. Narrower post avatar column and side-image column. The form trio wraps to 2 + 1. Prediction logos 64 px. Tighter profile rails. |
| 375–599 px (reference size) | Pixel-matched to the mockups: glass bottom dock, 3-column poster wall, 2-column galleries, boards and community tiles. |
| ≥ 600 px | 4-column poster wall, 3-column gallery, mosaic, boards and community tiles. Search results in 2 columns. Taller login collage. |
| ≥ 768 px | Page padding 24 px. Wider competition detail header (180 px poster). Wider forms. Larger passes and ticket strips. |
| ≥ 1024 px (desktop) | The **left navigation rail** replaces the dock: brand, primary links with badges, Explore group, New post, and your card with your CAP balance. Content column 720 px. Fixed elements (comment composer, mail actions, toasts, FAB, Next buttons, pinned ranking row) re-center on the column. Sheets become centered dialogs. Login becomes a two-column layout with the 3D scene confined to the collage side. |
| ≥ 1440 px | Rail 280 px, content 760 px, 5-column poster wall. |

## Other adaptations

- **Touch devices** (`hover: none`): content that hover would reveal (poster captions, ticker labels, community names) is always shown.
- **Landscape phones:** two-column login. The profile stage fits the viewport height. On Home the headline card turns wide and the pager sits beside it.
- **Overflow guards:** grid lists that hold names (search results, prediction pickers) use `minmax(0, 1fr)` tracks so long names truncate with an ellipsis instead of widening the page. The feed clips the few pixels its tilted reveal animation would otherwise overhang.
- **Safe areas:** the dock, FAB and fixed bars respect `env(safe-area-inset-bottom)`.
- **Print:** tickets and passes print without the app chrome.

## Verification

Every route was rendered in headless Chrome at 402×874 (mobile) and 1440×900 (desktop) with the seeded demo data. Each run checked for console errors, uncaught exceptions and failed requests, and none were found.

A second pass rendered all routes at 320×640, 360×740, 375×667, 390×844, 430×932 and 740×360 (landscape). On each page it checked that nothing extended past the viewport horizontally. All routes pass.
