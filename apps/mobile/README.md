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

Expo Go always shows its own icon and loader. The Yoorker app icon and the launch screen (pitch
green with the cricket ball, set in `app.json`) only appear in a development build or a store
build, which the next section makes.

## Development build (Yoorker's own icon and launch screen)

A development build is the Yoorker app installed on your phone, with its own icon, that loads your
code from the dev server like Expo Go does. Razorpay's payment SDK (TURF-412) needs one too.
Builds run in the cloud on EAS, so no Mac is needed. `eas.json` holds the build profiles; the app
id is `com.yoorker.app` on both platforms.

One-time setup, from `apps/mobile`:

```bash
npx eas-cli@latest login
npx eas-cli@latest init
```

`npx` runs the EAS tool without a global install, which on Linux would need root.

`eas init` links the app to your Expo account and adds the project id to `app.json`; commit that
change.

**Android** (free; installs as an APK):

```bash
npx eas-cli@latest build --profile development --platform android
```

When it finishes, open the link it prints on the phone and install the APK.

**iPhone** (needs the Apple Developer Program):

```bash
npx eas-cli@latest device:create
npx eas-cli@latest build --profile development --platform ios
```

`eas device:create` registers your iPhone; install the build from the link it prints. On iOS 16 or
later, turn on Settings → Privacy & Security → Developer Mode once.

Then start the dev server for the development build instead of Expo Go, and open the app:

```bash
pnpm --filter @yoorker/mobile start:dev --tunnel
```

`start` keeps serving Expo Go. A new build is only needed when native code or `app.json` changes
(icons, splash, new native packages); screen and code changes load from the dev server.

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
