# Asset mapping

## What was supplied

`Amerigam Final.zip` contained **36 PNG screenshots** (402×874; Line 5 and Line 6 are 317×2) and nothing else: no source images, logo files, icon set, fonts or palette file. The screenshots are kept unchanged in `reference/screens/`.

## How imagery was produced

> **Update:** at the client's request, the blurry screenshot crops for content photos were replaced with high-resolution Unsplash photos. See [image-credits.md](image-credits.md). The crop table below documents the original crops, which are kept in `reference/asset-originals/`.


Every photo, poster, avatar and badge in the app was cropped out of the screenshots by `frontend/scripts/extract-assets.mjs`, so no outside stock imagery was substituted. Each crop was then upscaled 4× with an ESRGAN super-resolution model, run locally with TensorFlow.js (`frontend/scripts/upscale-assets.mjs`). This sharpens edges and text far better than resampling. These crops are still **screenshot-quality**.

**Replacing them with originals:** drop the high-resolution file into `frontend/public/assets/` under the same name. The script never overwrites existing files, unless you run `npm run assets:extract -- --force`.

## Missing assets (please supply originals)

| Missing | What the app does meanwhile |
|---|---|
| High-resolution originals of every photo, poster, avatar and headline image | Uses the screenshot crops below. |
| Amerigam logo | The mockups show the **Pinterest** logo (another company's trademark). The client supplied the Amerigam swirl mark on 2026-12-25 (source: `reference/asset-originals/logos/amerigam-mark-source.png`). It was traced to a vector, `logos/amerigam-logo.svg` (ivory on transparent), and `/app-icon.svg` (browser-tab icon on the brand dark). |
| Icon set | The icons were redrawn as inline SVG to match the mockups (`frontend/src/components/common/Icon.tsx`). |
| Achievement badge artwork | Cropped from the Achievement screens (8 badges). |
| Fonts | The mockups' type was matched with **Lexend** (display) and **Inter** (body), bundled locally through @fontsource, so no runtime Google Fonts request is made. |
| Headline videos / "Watch Now" media | Headlines accept a `mediaUrl`. The seed has none, so the viewer shows the image. |
| Unseen avatars, posters and team logos | Avatars fall back to initials. Prediction team logos fall back to monogram discs. |
| "Original Amerigam Project Brief PDF" | The supplied ZIP contained only PNG screens, no PDF. The build follows the two written briefs and the screens. Send the PDF if it holds requirements that are not in those. |

## Rights and likeness

The mockups use photos and names of real public figures (athletes, artists) and third-party brands: F1, FIFA, Nike, Oracle, Red Bull, MLB team logos, game titles, and a well-known animated film still on the login collage. These are used here **only to reproduce the supplied design for a private demo.** Before a public launch:

- replace them with licensed or member-generated content;
- remove the demo profiles named after real people from `backend/prisma/seed.ts`.

## Crop table

| Asset (under `frontend/public/assets/`) | Source screen | Crop (x, y, w, h) |
|---|---|---|
| `images/login/login-racing-cars.jpg` | Log in Page.png | 0, 0, 157, 83 |
| `images/login/login-f1-poster.jpg` | Log in Page.png | 127, 20, 181, 238 |
| `images/login/login-discipline.jpg` | Log in Page.png | 0, 177, 156, 180 |
| `images/login/login-statue.jpg` | Log in Page.png | 312, 76, 42, 80 |
| `images/login/login-focus.jpg` | Log in Page.png | 317, 254, 85, 85 |
| `images/headlines/headline-goal.jpg` | Home Page with Headline.png | 16, 230, 324, 292 |
| `images/headlines/headline-responsibility.jpg` | Home Page with Headline-1.png | 16, 240, 326, 268 |
| `images/headlines/headline-finish-it.jpg` | Home Page with Headline-2.png | 16, 242, 326, 268 |
| `images/posts/post-no-legacy.jpg` | Share Preview.png | 34, 304, 336, 246 |
| `images/posts/post-moonwalk-spotlight.jpg` | Search Home.png | 15, 266, 174, 378 |
| `images/posts/post-striker-portrait.jpg` | Search Home.png | 213, 138, 174, 306 |
| `images/posts/post-red-dunk.jpg` | Profile With photoes.png | 67, 312, 122, 168 |
| `images/posts/post-street-court.jpg` | Profile With photoes.png | 67, 652, 122, 170 |
| `images/posts/post-coastal-car.jpg` | Profile With photoes.png | 212, 652, 122, 170 |
| `images/posts/post-anime-cat.jpg` | Search all.png | 15, 455, 174, 104 |
| `images/posts/post-anime-car.jpg` | Search all.png | 15, 575, 174, 175 |
| `images/posts/post-red-jacket.jpg` | Search all.png | 213, 454, 174, 246 |
| `images/posts/post-desert-road.jpg` | Search Home.png | 15, 824, 174, 48 |
| `images/posts/post-forest-flags.jpg` | Search Home.png | 213, 786, 174, 86 |
| `images/avatars/maxverstappen.jpg` | Search all.png | 17, 141, 54, 54 (circle) |
| `images/avatars/michaeljackson.jpg` | Search all.png | 17, 208, 52, 52 (circle) |
| `images/avatars/f1events.jpg` | Search all.png | 212, 298, 44, 44 (circle) |
| `images/avatars/cristiano.jpg` | Search all.png | 38, 785, 46, 46 (circle) |
| `images/avatars/taylorswift.jpg` | Search all.png | 236, 794, 46, 46 (circle) |
| `images/avatars/aarav.mehta.jpg` | Comments.png | 14, 124, 54, 54 (circle) |
| `images/avatars/kabir.mk14.jpg` | Comments.png | 14, 225, 54, 54 (circle) |
| `images/avatars/devpatel.jpg` | Comments.png | 14, 312, 54, 54 (circle) |
| `images/avatars/rohan.dance.jpg` | Comments.png | 14, 397, 54, 54 (circle) |
| `images/avatars/fifaevents.jpg` | Mail 3.png | 19, 96, 56, 56 (circle) |
| `images/competitions/world-cup-we-are.jpg` | Competition Home.png | 14, 111, 112, 166 |
| `images/competitions/japanese-grand-prix.jpg` | Competition Home.png | 144, 111, 112, 166 |
| `images/competitions/world-cup-final-ny.jpg` | Competition Home.png | 275, 111, 112, 166 |
| `images/competitions/world-cup-sunrise.jpg` | Competition Home.png | 14, 305, 112, 166 |
| `images/competitions/valorant-champions.jpg` | Competition Home.png | 144, 305, 112, 166 |
| `images/competitions/champions-league.jpg` | Competition Home.png | 275, 305, 112, 166 |
| `images/competitions/cathedral-counter-strike.jpg` | Competition Home.png | 14, 499, 112, 166 |
| `images/competitions/azerbaijan-grand-prix.jpg` | Competition Home.png | 144, 499, 112, 166 |
| `images/competitions/fifa-world-cup-2026.jpg` | Competition Home.png | 275, 499, 112, 166 |
| `images/competitions/nba-finals.jpg` | Competition Home.png | 14, 693, 112, 166 |
| `images/competitions/t20-world-cup.jpg` | Competition Home.png | 144, 693, 112, 166 |
| `images/competitions/champions-cup.jpg` | Competition Home.png | 275, 693, 112, 166 |
| `images/competitions/gallery/monaco-car.jpg` | Competion In.png | 15, 695, 173, 172 |
| `images/competitions/gallery/monaco-hairpin.jpg` | Competion In.png | 212, 695, 77, 76 |
| `images/competitions/gallery/monaco-stands.jpg` | Competion In.png | 312, 695, 77, 76 |
| `images/competitions/gallery/monaco-tunnel.jpg` | Competion In.png | 212, 798, 77, 70 |
| `images/competitions/gallery/monaco-straight.jpg` | Competion In.png | 312, 798, 77, 70 |
| `images/predictions/team-new-york.png` | Prediction 1.png | 64, 160, 76, 78 |
| `images/predictions/team-kansas-city.png` | Prediction 1.png | 262, 154, 74, 84 |
| `graphics/ranking-hero.jpg` | Ranking Page.png | 13, 118, 376, 294 |
| `images/profile/hero-maxverstappen.jpg` | Profile 1.png | 70, 168, 262, 534 |
| `images/profile/hero-illustrated.jpg` | Profile 9.png | 110, 188, 182, 512 |
| `images/profile/empty-gallery-figure.jpg` | Profile Without Photos.png | 40, 372, 334, 340 |
| `images/communities/community-01.jpg` | Community.png | 55, 310, 130, 130 |
| `images/communities/community-02.jpg` | Community.png | 205, 310, 130, 130 |
| `images/communities/community-03.jpg` | Community.png | 55, 462, 130, 130 |
| `images/communities/community-04.jpg` | Community.png | 205, 462, 130, 130 |
| `images/communities/community-05.jpg` | Community.png | 55, 613, 130, 130 |
| `images/communities/community-06.jpg` | Community.png | 207, 615, 130, 130 |
| `images/communities/community-07.jpg` | Community.png | 55, 765, 130, 105 |
| `images/communities/community-08.jpg` | Community.png | 209, 765, 130, 105 |
| `icons/achievements/rare-helmet.png` | Profile Achivement Page 1.png | 86, 353, 40, 40 |
| `icons/achievements/rare-car.png` | Profile Achivement Page 1.png | 144, 353, 40, 40 |
| `icons/achievements/rare-wheel.png` | Profile Achivement Page 1.png | 202, 353, 40, 40 |
| `icons/achievements/rare-circuit.png` | Profile Achivement Page 1.png | 260, 353, 40, 40 |
| `icons/achievements/easy-trophy.png` | Profile Achivement Page 1.png | 84, 482, 40, 40 |
| `icons/achievements/easy-stopwatch.png` | Profile Achivement Page 1.png | 142, 482, 40, 40 |
| `icons/achievements/easy-suit.png` | Profile Achivement Page 1.png | 200, 482, 40, 40 |
| `icons/achievements/easy-shield.png` | Profile Achivement Page 1.png | 258, 482, 40, 40 |
| `graphics/mail/team-sheet.jpg` | Mail 3.png | 46, 506, 292, 152 |
| `graphics/mail/participant-banner.jpg` | Mail 3.png | 34, 346, 322, 120 |

Supplied files used as-is: `dividers/line-5.png` and `dividers/line-6.png` (copied from `Line 5.png` and `Line 6.png`).

Generated (not from the screenshots): `logos/amerigam-wordmark.svg`. The logo files `logos/amerigam-logo.svg` and `/app-icon.svg` are traced from the client's logo.
