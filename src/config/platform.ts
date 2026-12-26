/**
 * True in the iPhone app (Capacitor), false on the site. Read from the build mode
 * (`.env.ios`), not from `@capacitor/core`, so the site's bundle carries nothing of the app.
 */
export const IS_NATIVE_APP = import.meta.env.VITE_NATIVE_APP === "true";
