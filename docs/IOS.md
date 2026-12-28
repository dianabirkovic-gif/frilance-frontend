# Vedy for iPhone (Capacitor)

The iPhone app wraps this same React frontend with [Capacitor](https://capacitorjs.com) and
talks to the same backend as the site. Plan: Claude Doc «План першої версії iOS-додатку»
(v1 = login, Огляд, clients, content plan with approvals, push).

Work lives on branch `claude/ios-app`; `main` and the launch branch are untouched.

## What is in place

- `capacitor.config.json` — app id `ua.com.vedy.app`, name «Vedy», web assets from `dist`.
  The app id becomes permanent once the app is created in App Store Connect.
- `.env.ios` + `npm run build:ios` — builds with `--mode ios`: absolute API address
  (`https://vedy.com.ua/api/v1`) and `VITE_NATIVE_APP=true`.
- `src/config/platform.ts` — `IS_NATIVE_APP`, read from the build mode so the site bundle
  carries nothing of Capacitor. Signed-out users in the app open on `/login`, never `/welcome`.
- `ios/` — the native Xcode project (Capacitor 9, Swift Package Manager, iOS 16+), bundle id
  `ua.com.vedy.app`, display name «Vedy», icon and splash from the chosen «Ріст» logo.
- `.github/workflows/ios-build.yml` — on every push to `claude/ios-app`, GitHub's macOS runner
  (free for public repositories) picks Xcode 26+, builds the web bundle, syncs it and builds the
  app unsigned for the simulator; the `.app` is kept as a run artifact for 14 days.

- Phone shell in the app: edge to edge (`viewport-fit=cover`, Capacitor `contentInset: never`; the
  existing `--safe-top` / `--safe-bottom` tokens take the notch and home bar), no zoom on a focused
  field (`maximum-scale=1`), no tap flash or page bounce (`.native-app` in `global.css`). Only the
  `ios*` build modes change the page; the site is untouched.
- Tab bar in the app: Огляд, Клієнти, [+], Контент-план, Ще — the content plan takes Фінанси's
  slot (`APP_TRAILING_TAB_ITEMS`); Фінанси stays under «Ще».
- Screenshots: `npm run build:ios-demo` builds the app with invented data (`src/demo/demoApi.ts`,
  `.env.ios-demo`) that answers the API in the page itself and walks through Огляд → Клієнти →
  Контент-план. The workflow photographs it in the iPhone simulator (artifact `Vedy-screenshots`).
  `src/demo/demoApi.test.tsx` renders the same screens through the real router so a broken demo
  fails the tests rather than producing blank pictures. The demo code is never in the site's or the
  real app's bundle (dynamic import behind `VITE_DEMO`).

After changing web code: `npm run build:ios && npx cap sync ios` (the Capacitor CLI needs Node 24+;
npm 11 keeps the lockfile format).

## Client sign-in (one app for the agency and its clients)

A client has no account: each person on the client's side has a private cabinet link
(`/portal/<token>`). In the app the sign-in screen offers «Ви клієнт агенції? Увійти за
посиланням» → `/client` (`ClientLinkPage`, app-only route): the client pastes the link (or the bare
token), the app checks it with `GET /portal/{token}` and keeps it on the phone
(`config/clientCabinets.ts`, localStorage `vedy.clientCabinets`, latest first). On launch a signed-out
app with a saved cabinet opens it (`RequireAuth`); the cabinet shows «Інший кабінет» / «Вийти»
(«Вийти» forgets that link on this phone). No server change. Later: Universal Links so tapping the
link in Telegram/Viber opens the app (needs `apple-app-site-association` on the site and the Team ID).

## TestFlight

`.github/workflows/ios-testflight.yml` signs and uploads a build when a push to `claude/ios-app`
has `[testflight]` in its commit message. It needs four repository secrets (the key as plain text, ASC_KEY_P8) (listed at the top of
the workflow) from the owner's Apple Developer account; nothing secret lives in the repository.
Before the first upload the owner creates the app in App Store Connect (My Apps → + → New App:
iOS, name «Vedy», bundle ID `ua.com.vedy.app` — the bundle ID appears there once the first signed
archive has registered it, or it can be added under Certificates, Identifiers & Profiles).
Build number = the workflow run number; version = `MARKETING_VERSION` (1.0).
Info.plist declares no non-exempt encryption (HTTPS only) and the camera / photo-library texts
the post editor's file picker needs. iPhone: portrait only.

## Still to do

1. Server: add `capacitor://localhost` to `CORS_ALLOWED_ORIGINS` (backend reads it as a
   comma list; the app's pages load from that origin). Without it the login request is
   refused by the browser engine. No backend code change is needed.
2. Build: Xcode 26+ (needs macOS Sequoia 15.6+), or a cloud Mac (GitHub Actions macOS
   runner on this public repo, or Codemagic). App Store uploads must use Xcode 26 / iOS 26 SDK
   since 28 Apr 2026.

## Later (not built)

- Push notifications (APNs; needs the Apple Developer account).
- Paid features: keep any purchase behind one place (today `LAUNCH_FREE`), because in the
  App Store a digital purchase must be offered through in-app purchase (guideline 3.1.1)
  and the app may not link out to web payment in Ukraine.
