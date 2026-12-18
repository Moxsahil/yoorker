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

The first screen lists every screen, grouped like the design canvas, with a Light / Dark /
Automatic switch and a choice between the two Profile designs.

## Layout

- `src/app/` one file per route; each renders a screen from `src/screens/`
- `src/screens/` the screens, grouped by area
- `src/ui/` shared parts: buttons, cards, headers, the glass tab bar
- `src/theme/` light and dark colours, and the Anek Latin font
- `src/data/` sample venues, courts, prices and slot rules
- `src/state/store.tsx` in-memory state (name, saved venues, current booking, theme)

## Checks

```bash
pnpm --filter @yoorker/mobile lint
pnpm --filter @yoorker/mobile typecheck
```
