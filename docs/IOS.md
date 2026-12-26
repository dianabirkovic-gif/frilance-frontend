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

## Still to do for the first build

1. Add Capacitor packages (needs Node 24+ for the CLI):
   `npm i @capacitor/core@^9 @capacitor/ios@^9 && npm i -D @capacitor/cli@^9`
2. `npm run build:ios && npx cap add ios && npx cap sync ios` → creates `ios/` (commit it).
3. Server: add `capacitor://localhost` to `CORS_ALLOWED_ORIGINS` (backend reads it as a
   comma list; the app's pages load from that origin). Without it the login request is
   refused by the browser engine. No backend code change is needed.
4. Build: Xcode 26+ (needs macOS Sequoia 15.6+), or a cloud Mac (GitHub Actions macOS
   runner on this public repo, or Codemagic). App Store uploads must use Xcode 26 / iOS 26 SDK
   since 28 Apr 2026.

## Later (not built)

- Push notifications (APNs; needs the Apple Developer account).
- Paid features: keep any purchase behind one place (today `LAUNCH_FREE`), because in the
  App Store a digital purchase must be offered through in-app purchase (guideline 3.1.1)
  and the app may not link out to web payment in Ukraine.
