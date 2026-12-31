import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { normalize } from "./migrate";
import type { AppData } from "./types";
import type { CategoryChoice, ReceiptRead } from "./receipt";

// Khoá gốc; main.tsx gọi setCloudUser để thêm đuôi tài khoản (đăng nhập chung TKB).
export const CLOUD_KEYS = ["tcgd_cloud_stamp", "tcgd_cloud_dirty"];
let STAMP_KEY = CLOUD_KEYS[0];
let DIRTY_KEY = CLOUD_KEYS[1];
export function setCloudUser(uid: string): void {
  STAMP_KEY = CLOUD_KEYS[0] + "__" + uid;
  DIRTY_KEY = CLOUD_KEYS[1] + "__" + uid;
}

/** Đăng nhập chung TKB (tkb-sso.js, nạp trong index.html). */
export function sso(): TkbSso | null {
  return typeof window !== "undefined" && window.TKB_SSO ? window.TKB_SSO : null;
}

export function cloudConfig(): { url: string; anonKey: string } | null {
  const url = import.meta.env.VITE_SUPABASE_URL;
  const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;
  if (typeof url !== "string" || typeof anonKey !== "string") return null;
  const trimmedUrl = url.trim();
  const trimmedKey = anonKey.trim();
  if (!trimmedUrl.startsWith("https://") || trimmedKey.length < 20) return null;
  return { url: trimmedUrl, anonKey: trimmedKey };
}

let client: SupabaseClient | null = null;

function db(): SupabaseClient | null {
  const config = cloudConfig();
  if (!config) return null;
  if (!client) {
    // Token lấy từ đăng nhập chung TKB, không dùng phần đăng nhập riêng của supabase-js nữa.
    client = createClient(config.url, config.anonKey, {
      accessToken: async () => {
        const auth = sso();
        if (!auth || !auth.session()) return null;
        try {
          return await auth.token();
        } catch {
          return null;
        }
      },
      global: {
        fetch: (input, init) => fetch(input, { ...init, signal: init?.signal ?? AbortSignal.timeout(8000) }),
      },
    });
  }
  return client;
}

export function readStamp(): string | null {
  try {
    return localStorage.getItem(STAMP_KEY);
  } catch {
    return null;
  }
}

export function writeStamp(value: string | null): void {
  try {
    if (!value) localStorage.removeItem(STAMP_KEY);
    else localStorage.setItem(STAMP_KEY, value);
  } catch {
    /* Máy không cho ghi thì lần sau sẽ hỏi lại. */
  }
}

export function readDirty(): boolean {
  try {
    return localStorage.getItem(DIRTY_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeDirty(value: boolean): void {
  try {
    if (value) localStorage.setItem(DIRTY_KEY, "1");
    else localStorage.removeItem(DIRTY_KEY);
  } catch {
    /* Bỏ qua. */
  }
}

export async function currentEmail(): Promise<string | null> {
  if (!db()) return null;
  return sso()?.user()?.email ?? null;
}

/** Đăng xuất chung (mọi trang), rồi về Home. */
export async function signOut(): Promise<void> {
  const auth = sso();
  writeStamp(null);
  writeDirty(false);
  if (auth) await auth.logout();
}

function userId(): string | null {
  return sso()?.user()?.id ?? null;
}

export interface RemoteBook {
  book: AppData;
  updatedAt: string;
}

export async function pullBook(): Promise<{ ok: true; remote: RemoteBook | null } | { ok: false; error: string }> {
  const supabase = db();
  if (!supabase) return { ok: false, error: "Chưa cấu hình Supabase." };
  const uid = userId();
  if (!uid) return { ok: false, error: "Chưa đăng nhập." };
  const { data, error } = await supabase.from("books").select("payload, updated_at").eq("user_id", uid).maybeSingle();
  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: true, remote: null };
  const book = normalize(data.payload);
  if (!book) return { ok: false, error: "Sổ trên mây không đọc được." };
  return { ok: true, remote: { book, updatedAt: String(data.updated_at) } };
}

export async function pushBook(book: AppData): Promise<{ ok: true; updatedAt: string } | { ok: false; error: string }> {
  const supabase = db();
  if (!supabase) return { ok: false, error: "Chưa cấu hình Supabase." };
  const uid = userId();
  if (!uid) return { ok: false, error: "Chưa đăng nhập." };
  const updatedAt = new Date().toISOString();
  const { error } = await supabase.from("books").upsert(
    { user_id: uid, payload: book, updated_at: updatedAt },
    { onConflict: "user_id" },
  );
  if (error) return { ok: false, error: error.message };
  return { ok: true, updatedAt };
}

/** Gửi ảnh biên lai cho hàm doc-anh trên Supabase (Gemini đọc). Cần đăng nhập Mây. */
export async function readReceiptImage(image: string, mime: string, categories: CategoryChoice[]): Promise<{ ok: true; read: ReceiptRead } | { ok: false; error: string }> {
  const supabase = db();
  if (!supabase) return { ok: false, error: "Chưa cấu hình Supabase." };
  if (!userId()) return { ok: false, error: "Cần đăng nhập trước khi đọc ảnh." };
  const { data, error } = await supabase.functions.invoke("doc-anh", { body: { image, mime, categories }, timeout: 45000 });
  if (error) {
    let message = "Không đọc được ảnh. Thử lại sau.";
    try {
      const body = await (error as { context?: Response }).context?.json();
      if (body?.error) message = body.error;
    } catch {
      // giữ câu báo mặc định
    }
    return { ok: false, error: message };
  }
  return { ok: true, read: data as ReceiptRead };
}
