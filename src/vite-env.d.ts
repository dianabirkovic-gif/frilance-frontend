/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_API_BASE_URL: string;
  /** "true" only in the iPhone app build (`.env.ios`). */
  readonly VITE_NATIVE_APP?: string;
  /** "true" only in the screenshot build (`.env.ios-demo`): invented data, no server. */
  readonly VITE_DEMO?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
