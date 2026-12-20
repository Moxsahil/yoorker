# Yoorker logo

The app icon is a y whose tail curls round a cricket ball. In the wordmark, the two o's are a
cricket ball and a football. The wordmark is Figtree ExtraBold, outlined, so no font is needed.

## Files

| File                         | Use                                                       |
| ---------------------------- | --------------------------------------------------------- |
| `yoorker-wordmark.svg`       | On white and light grounds                                |
| `yoorker-wordmark-white.svg` | On pitch green, dark grounds and photos with a dark shade |
| `yoorker-wordmark-mono.svg`  | One-colour print and stamps                               |
| `yoorker-lockup.svg`         | App icon with the wordmark: store banners, slides         |
| `yoorker-mark.svg`           | The y and ball alone, on white or transparent             |
| `yoorker-mark-white.svg`     | The y and ball alone, on green or dark grounds            |
| `yoorker-icon.svg`           | Square icon master; app stores and the phone round it     |
| `yoorker-icon-rounded.svg`   | Rounded icon for documents and slides                     |

## Store and social images

| File                                      | Use                                                   |
| ----------------------------------------- | ----------------------------------------------------- |
| `store/play-icon-512.png`                 | Google Play listing icon (512 px, square)             |
| `store/play-feature-graphic-1024x500.png` | Google Play feature graphic                           |
| `social/avatar-1080.png`                  | Profile picture, safe for a round crop                |
| `social/avatar-400.png`                   | Smaller profile picture, where a site asks for 400 px |
| `social/post-1080.png`                    | Square post with the white wordmark on pitch stripes  |

The App Store takes its icon from the app build, so it has no file here.

## Where it lives in the code

- Website: `apps/web/components/brand.tsx` (`Mark`, `Wordmark`, and `wordmarkImage` for link
  previews), `apps/web/app/icon.svg`, `apps/web/app/apple-icon.png`,
  `apps/web/app/opengraph-image.png`.
- Dashboard: `apps/dashboard/src/components/yoorker/logo.tsx` (`YoorkerMark`,
  `YoorkerWordmark`), `apps/dashboard/public/favicon.svg`, the boot splash in
  `apps/dashboard/index.html`.
- App: `apps/mobile/src/brand.tsx` (`Wordmark`, `CricketBall`), the icons in
  `apps/mobile/assets/images` and the iOS layered icon in `apps/mobile/assets/app.icon`.

## Colours

| Name        | Hex       | Use                                                     |
| ----------- | --------- | ------------------------------------------------------- |
| Pitch green | `#0a6b45` | Icon background; the cricket ball on light grounds      |
| Volt        | `#c8f25a` | The cricket ball on green or dark grounds, never white  |
| Ink         | `#121412` | Letters and football on light grounds                   |
| White       | `#ffffff` | Letters, the y and the football on green or dark ground |

## Rules

- Keep at least one ball's height of clear space around the wordmark.
- The wordmark needs about 100 px of width on screen (25 mm in print). Smaller than that, use the
  icon.
- Don't recolour the balls, stretch or rotate the logo, add effects, or set the name in another
  font.
- The volt ball is for green and dark grounds only; on white it disappears.
