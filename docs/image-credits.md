# Image credits

Every photo and graphic in `frontend/public/assets/images` comes from the supplied design ZIP ("Amerigam Final.zip"). Each one was cropped from the reference screens and upscaled 2× (see `docs/asset-mapping.md`). On 2026-12-25 the served copies were re-rendered from `reference/asset-originals/images`: images under 1000px wide were resampled 2x with Lanczos plus light sharpening, so they stay crisp on high-DPI phones. No new imagery was added, and the untouched originals stay in `reference/asset-originals/images`.

On 2026-12-23 the content photos were briefly swapped for Unsplash photos. On 2026-12-24 the client asked to use only their own images, so the originals were restored from `reference/asset-originals/images`.

The demo images show real public figures and third-party brands (F1, FIFA, Nike, Red Bull and Disney/Pixar's Lightning McQueen). They are fine for a demo but must be replaced or licensed before a public launch.

## Update 2026-12-25: stock media from Mixkit

At the project owner's request, the 3 headline images and 11 feed-post photos were replaced (and on 2026-12-25 later re-picked for stronger, colour-graded frames) with stills and clips from **Mixkit** (https://mixkit.co). They are free under the Mixkit License, which allows commercial use and needs no attribution. All six headlines (the maximum allowed live at once) also autoplay a muted 720p clip on the front card (`frontend/public/assets/videos/`).

| File | Mixkit item |
|---|---|
| headlines/headline-goal.jpg + videos/headline-goal.mp4 | 43494 – soccer player shooting a penalty (night) |
| headlines/headline-responsibility.jpg + videos/headline-responsibility.mp4 | 40948 – boxer training in the ring |
| headlines/headline-finish-it.jpg + videos/headline-finish-it.mp4 | 32813 – athletes running on a track |
| headlines/headline-ride.jpg + videos/headline-ride.mp4 | 43107 – motocross biker in the desert |
| headlines/headline-drop.jpg + videos/headline-drop.mp4 | 4026 – DJ playing on a festival stage |
| headlines/headline-game-on.jpg + videos/headline-game-on.mp4 | 51612 – gamer at a PC (esports) |
| posts/post-world-cup-fever.jpg | 9585 – crowd cheering behind the goal net |
| posts/post-game-night.jpg | 51619 – gamer in a hoodie, red light |
| posts/post-no-legacy.jpg | 63 – red sports car tail light |
| posts/post-moonwalk-spotlight.jpg | 48509 – concert crowd, arms raised |
| posts/post-striker-portrait.jpg | 32799 – man running on a track |
| posts/post-red-jacket.jpg | 478 – woman singing on stage |
| posts/post-red-dunk.jpg | 36833 – surfer riding a wave at sunset |
| posts/post-street-court.jpg | 1529 – skater at a skate park |
| posts/post-coastal-car.jpg | 35540 – white sports car at sunset |
| posts/post-anime-car.jpg | 35577 – blue sports car under tunnel lights |
| posts/post-desert-road.jpg | 50433 – face under neon lights |
| posts/post-forest-flags.jpg | 28374 – bright fireworks in the night sky |
| posts/post-anime-cat.jpg | 44560 – woman posing with a car, red neon |

The client's original artwork for these files is still in `reference/asset-originals/images/` and can be restored by copying it back (and clearing `mediaUrl` on the headlines).
