/// <reference types="vite/client" />

/** ISO timestamp (UTC) ghi lại lúc build, do vite.config.ts bơm vào. */
declare const __BUILD_TIME__: string;

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_ANON_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** tkb-sso.js (gốc TKB_Apps): đăng nhập chung cho mọi app. */
interface TkbSso {
  session(): { uid: string; email: string } | null;
  user(): { id: string; email: string; name: string } | null;
  token(): Promise<string>;
  logout(): Promise<void>;
  requireLogin(): boolean;
  loginUrl(next?: string): string;
  isAdmin(): Promise<boolean>;
  logVisit(page: string): Promise<void>;
}
interface Window {
  TKB_SSO?: TkbSso;
}
