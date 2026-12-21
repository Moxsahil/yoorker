# ADR-0008: Session tokens for the mobile app

- **Status:** Accepted
- **Date:** 2026-12-21
- **Amends:** ADR-0007 (sign-in starts a cookie session)

## Context

The website and dashboard keep a player signed in with the `yk_session` cookie: httpOnly,
`SameSite=Lax`, 30 days, and only a hash of the token in `user_session`. The Expo app talks to the
same API but is not a browser. React Native's cookie handling differs between iOS and Android,
some SSE and upload libraries don't send cookies at all, and the app needs to know whether it is
signed in when it starts without a network call.

## Decision

- The app signs in at its own routes: `POST /auth/app/google` and `POST /auth/app/otp/verify`.
  They take the same input as the website's routes and return `{ token, expiresAt, me }` with
  `Cache-Control: no-store`. They set no cookie.
- The token is the same kind of session as the cookie: a row in `user_session`, 30 days, only its
  SHA-256 hash stored, ended by `POST /auth/logout`. One user can be signed in on the website and
  in the app at once, and logging out of one leaves the other signed in.
- The app keeps the token in the phone's secure storage (Keychain on iOS, Keystore on Android)
  and sends it as `Authorization: Bearer <token>`.
- The auth guard reads the Bearer header first and the cookie otherwise. A wrong or malformed
  header is refused and never falls back to the cookie, so a request means one session only.
- The website keeps the cookie and never calls the app routes, so page scripts never see a
  token. CORS does not list `Authorization`, so other sites can't send one from a browser.
- The token is never logged: pino redacts the `Authorization` header and Sentry drops it.

## Consequences

- A Bearer token can't be sent by another site the way a cookie can, so the app needs no CSRF
  protection.
- A stolen phone with an unlocked app is signed in until the user logs out or the 30 days end.
  "Log out of all devices" (revoking every `user_session` row of a user) is left for later.
- On Android, Google's ID token names the web client ID as its audience, which is already in
  `GOOGLE_CLIENT_IDS`; the Android OAuth client (package name and SHA-1) still has to exist in
  the same Google Cloud project for the sign-in sheet to open. On iOS the audience is the iOS
  client ID, so it is added to `GOOGLE_CLIENT_IDS` before iOS sign-in goes live.
