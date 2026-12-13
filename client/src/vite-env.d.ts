/// <reference types="vite/client" />

interface ImportMetaEnv {
  /** Base URL of the Express API, for example http://localhost:4000. Leave empty to use local demo data. */
  readonly VITE_API_URL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
