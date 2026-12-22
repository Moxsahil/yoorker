# Player app (Expo)

The Yoorker player app in React Native, built from the iOS design canvas. Sign-in, venues near
you, the venue page, picking a slot, holding it, and My bookings use the API. Paying in the app is
next (TURF-412); the Pay button says so and charges nothing. Explore's map, search, offers, split
payments and the account screens still use sample data.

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

## Use your own API

Copy `.env.example` to `.env` in `apps/mobile` and set:

- `EXPO_PUBLIC_API_URL`: the API the app calls. A phone can't reach `localhost` inside WSL, so
  start your local API (`pnpm --filter @yoorker/api dev`), then open a tunnel to it and use the
  `https://….trycloudflare.com` address it prints:

  ```bash
  cloudflared tunnel --url http://localhost:4000
  ```

  The address changes each time the tunnel starts; restart the dev server after changing `.env`.

- `EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID`: the Google OAuth web client ID, the same value as
  `GOOGLE_CLIENT_IDS` in the API. Google sign-in on Android also needs an Android OAuth client in
  the same Google Cloud project, with the package name `com.yoorker.app` and the SHA-1 that
  `npx eas-cli@latest credentials -p android` shows for the build's keystore.

Development builds also show **Test sign-in with a phone code** on the sign-in screen. It works
with an API that has phone codes on (the default outside production) and prints the code in the
API's log instead of texting it.

The app keeps its session token in the phone's secure storage and sends it as a Bearer header
(ADR-0008). Location is asked for after sign-in, used only while the app is open, and never sent
anywhere except the venues-near-me search.

## Layout

- `src/app/` routes: `index.tsx` is the splash, `screens.tsx` the list of every screen, `(tabs)/`
  holds the four tabs, and `[screen].tsx` opens any other screen by name
- `src/api/` the API client, the signed-in session and its secure storage, Google sign-in, and
  the queries each screen uses; `src/location.tsx` the player's location; `src/times.ts` merges
  each court's free times into one list
- `src/screens/` the screens, grouped by flow (start, setup, discover, find, venue, book, pay,
  manage, me, account, states)
- `src/ui.tsx`, `src/kit.tsx`, `src/search.tsx`, `src/tabbar.tsx`, `src/icons.tsx` shared parts:
  text, rows, sheets, the search bar, the tab bar and icons
- `src/theme.tsx` light and dark colours, type scale and the Figtree font
- `src/data/` sample venues, prices and slots (`index.ts`) and their photos (`images.ts`), plus
  `HERE`, the sample player location. Screens opened from the **All screens** list without real
  ids (a venue without a `slug`, a booking without an `id`) still show this sample data

## Checks

```bash
pnpm --filter @yoorker/mobile lint
pnpm --filter @yoorker/mobile typecheck
```
