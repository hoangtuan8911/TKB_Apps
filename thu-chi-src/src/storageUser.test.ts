import { beforeEach, describe, expect, it, vi } from "vitest";

// localStorage giả cho node.
function fakeStorage() {
  const map = new Map<string, string>();
  return {
    getItem: (k: string) => (map.has(k) ? map.get(k)! : null),
    setItem: (k: string, v: string) => void map.set(k, String(v)),
    removeItem: (k: string) => void map.delete(k),
    map,
  };
}

describe("sổ riêng từng tài khoản (đăng nhập chung)", () => {
  let store: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    store = fakeStorage();
    (globalThis as unknown as { localStorage: unknown }).localStorage = store;
  });

  async function fresh() {
    vi.resetModules();
    return await import("./storage");
  }

  it("tài khoản đầu tiên trên máy nhận sổ cũ, sổ cũ vẫn giữ làm bản lưu", async () => {
    store.setItem("tcgd_v2", '{"cu":1}');
    store.setItem("tcgd_v2_rev", "7");
    store.setItem("tcgd_cloud_stamp", "2026-12-30");
    const s = await fresh();
    s.setStorageUser("u-nick", ["tcgd_cloud_stamp", "tcgd_cloud_dirty"]);
    expect(s.STORAGE_KEY).toBe("tcgd_v2__u-nick");
    expect(store.getItem("tcgd_v2__u-nick")).toBe('{"cu":1}');
    expect(store.getItem("tcgd_v2_rev__u-nick")).toBe("7");
    expect(store.getItem("tcgd_cloud_stamp__u-nick")).toBe("2026-12-30");
    expect(store.getItem("tcgd_v2")).toBe('{"cu":1}');
    expect(store.getItem(s.CLAIM_KEY)).toBe("u-nick");
  });

  it("tài khoản thứ hai trên cùng máy bắt đầu trống, không thấy sổ của người trước", async () => {
    store.setItem("tcgd_v2", '{"cu":1}');
    const a = await fresh();
    a.setStorageUser("u-a");
    const b = await fresh();
    b.setStorageUser("u-b");
    expect(b.STORAGE_KEY).toBe("tcgd_v2__u-b");
    expect(store.getItem("tcgd_v2__u-b")).toBeNull();
  });

  it("máy chưa có sổ cũ: không đánh dấu ai nhận", async () => {
    const s = await fresh();
    s.setStorageUser("u-x");
    expect(store.getItem(s.CLAIM_KEY)).toBeNull();
  });
});
