# Player app (Expo)

The Yoorker player app in React Native, built from the iOS design canvas. It is UI only for now:
every screen works with sample data, and nothing talks to the API, books or charges.

## Run it on your phone

1. Install **Expo Go** from the App Store or Google Play (it must support Expo SDK 58).
2. From the repo root:

   ```bash
   pnpm --filter @yoorker/mobile start --tunnel
   ```

   `--tunnel` lets a phone reach a dev server running inside WSL. The first time, Expo offers to
   install its tunnel tool (`@expo/ngrok`).

3. Scan the QR code with the Camera app (iPhone, iPad) or from inside Expo Go (Android).

The app opens like the real thing: the launch screen, an animated splash, then sign-in. In
development builds (Expo Go included), an **All screens** button at the top right of sign-in, and
a row in Profile → Settings, open a list of every screen grouped by flow, with a Light / Dark /
Automatic switch. Store builds don't show it. The tabs (Home, Explore, Bookings, Profile) use the
system tab bar, with Liquid Glass on iOS 26.

The launch screen (pitch green with the ball, set in `app.json`) only appears in development and
store builds. Expo Go shows its own loader, then the animated splash.

## Layout

- `src/app/` routes: `index.tsx` is the splash, `screens.tsx` the list of every screen, `(tabs)/`
  holds the four tabs, and `[screen].tsx` opens any other screen by name
- `src/screens/` the screens, grouped by flow (start, setup, discover, find, venue, book, pay,
  manage, me, account, states)
- `src/ui.tsx`, `src/kit.tsx`, `src/search.tsx`, `src/tabbar.tsx`, `src/icons.tsx` shared parts:
  text, rows, sheets, the search bar, the tab bar and icons
- `src/theme.tsx` light and dark colours, type scale and the Figtree font
- `src/data/` sample venues, prices and slots (`index.ts`) and their photos (`images.ts`), plus
  `HERE`, the sample player location

## Checks

```bash
pnpm --filter @yoorker/mobile lint
pnpm --filter @yoorker/mobile typecheck
```
