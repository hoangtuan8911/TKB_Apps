// Test tkb-sso.js bằng node (không cần trình duyệt): node test/sso.test.mjs
import fs from "node:fs";
import vm from "node:vm";
import assert from "node:assert/strict";

const SRC = fs.readFileSync(new URL("../tkb-sso.js", import.meta.url), "utf8");
let pass = 0;
const tests = [];
const test = (name, fn) => tests.push([name, fn]);

function jwt(sub) {
  const b = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
  return b({ alg: "HS256" }) + "." + b({ sub }) + ".sig";
}

// Môi trường giả: cookie jar đơn giản, localStorage, fetch ghi lại lời gọi.
function env(href, responses = []) {
  const url = new URL(href);
  const jar = {};
  const calls = [];
  const document = {};
  Object.defineProperty(document, "cookie", {
    get: () => Object.entries(jar).map(([k, v]) => k + "=" + v.value).join("; "),
    set: (str) => {
      const [kv, ...attrs] = str.split(";").map((s) => s.trim());
      const i = kv.indexOf("=");
      const k = kv.slice(0, i), v = kv.slice(i + 1);
      const a = Object.fromEntries(attrs.map((x) => { const j = x.indexOf("="); return j < 0 ? [x.toLowerCase(), true] : [x.slice(0, j).toLowerCase(), x.slice(j + 1)]; }));
      if (a["max-age"] === "0") delete jar[k]; else jar[k] = { value: v, attrs: a };
    },
  });
  const store = {};
  const ctx = {
    document,
    location: { href, hostname: url.hostname, origin: url.origin, protocol: url.protocol, pathname: url.pathname, search: url.search, hash: url.hash,
      replace(u) { ctx.location.replaced = u; } },
    history: { replaceState(_s, _t, u) { ctx.location.hash = ""; ctx.location.cleaned = u; } },
    localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    crypto: { randomUUID: () => "11111111-2222-3333-4444-555555555555" },
    atob: (s) => Buffer.from(s, "base64").toString("binary"),
    setTimeout: (f) => { ctx._timers = (ctx._timers || []).concat(f); return 1; }, clearTimeout: () => {},
    escape, decodeURIComponent, encodeURIComponent, JSON, Date, Math, String, Number, Promise, Error, Object,
    fetch: async (u, opt) => {
      calls.push({ url: u, opt });
      const r = responses.shift() || { status: 200, body: null };
      return { ok: r.status >= 200 && r.status < 300, status: r.status, text: async () => (r.body == null ? "" : JSON.stringify(r.body)) };
    },
  };
  ctx.globalThis = ctx;
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return { S: ctx.TKB_SSO, jar, calls, ctx, store };
}

const TOK = (sub = "u-1", extra = {}) => ({ access_token: jwt(sub), refresh_token: "r-" + sub, expires_in: 3600, user: { id: sub, email: sub + "@x.vn", user_metadata: { display_name: "Tên " + sub } }, ...extra });

test("đăng nhập: cookie dùng chung tên miền .laihoangtuan.com, secure, không lưu mật khẩu", async () => {
  const { S, jar } = env("https://laihoangtuan.com/dang-nhap/", [{ status: 200, body: TOK() }, { status: 200, body: [{ display_name: "Nick" }] }]);
  const r = await S.signIn(" a@b.vn ", "matkhau123");
  assert.equal(r.error, null);
  const c = jar.tkb_sso;
  assert.equal(c.attrs.domain, ".laihoangtuan.com");
  assert.equal(c.attrs.secure, true);
  assert.ok(!decodeURIComponent(c.value).includes("matkhau123"));
  assert.equal(S.user().name, "Nick");
});

test("trang app.laihoangtuan.com đọc được phiên đăng nhập ở Home", async () => {
  const home = env("https://laihoangtuan.com/dang-nhap/", [{ status: 200, body: TOK("u-9") }, { status: 200, body: [] }]);
  await home.S.signIn("a@b.vn", "x");
  const app = env("https://app.laihoangtuan.com/planner/");
  app.jar.tkb_sso = home.jar.tkb_sso; // trình duyệt gửi cookie domain chung cho subdomain
  assert.equal(app.S.user().id, "u-9");
  assert.equal(await app.S.token(), home.S.session().at);
  assert.equal(app.S.localKey("tkb_cho_thu_v1"), "tkb_cho_thu_v1__u-9");
});

test("sai mật khẩu: báo tiếng Việt, không tạo phiên", async () => {
  const { S } = env("https://laihoangtuan.com/dang-nhap/", [{ status: 400, body: { error_code: "invalid_credentials", msg: "Invalid login credentials" } }]);
  const r = await S.signIn("a@b.vn", "sai");
  assert.equal(r.error, "Sai email hoặc mật khẩu.");
  assert.equal(S.session(), null);
});

test("token hết hạn thì tự đổi bằng refresh token và ghi lại cookie", async () => {
  const { S, calls } = env("https://app.laihoangtuan.com/", [{ status: 200, body: TOK("u-1", { access_token: "moi", refresh_token: "r-moi" }) }]);
  S._writeCookie({ at: "cu", rt: "r-cu", exp: Date.now() - 1000, uid: "u-1", email: "e", name: "N" });
  assert.equal(await S.token(), "moi");
  assert.match(calls[0].url, /grant_type=refresh_token/);
  assert.equal(S.session().rt, "r-moi");
  assert.equal(S.session().name, "N");
});

test("refresh token hỏng thì xoá phiên, báo cần đăng nhập", async () => {
  const { S } = env("https://app.laihoangtuan.com/", [{ status: 400, body: { error_code: "refresh_token_not_found" } }]);
  S._writeCookie({ at: "cu", rt: "r-cu", exp: 0, uid: "u-1", email: "e" });
  await assert.rejects(S.token(), /login/);
  assert.equal(S.session(), null);
});

test("chưa đăng nhập mở app thì chuyển sang trang đăng nhập ở Home, kèm địa chỉ quay lại", () => {
  const { S, ctx } = env("https://app.laihoangtuan.com/planner/");
  assert.equal(S.requireLogin(), false);
  assert.equal(ctx.location.replaced, "https://laihoangtuan.com/dang-nhap/?next=" + encodeURIComponent("https://app.laihoangtuan.com/planner/"));
});

test("đăng ký: gửi tên hiển thị, link xác nhận quay về trang đăng nhập", async () => {
  const { S, calls } = env("https://laihoangtuan.com/dang-nhap/", [{ status: 200, body: { id: "u-2" } }]);
  const r = await S.signUp("moi@x.vn", "matkhau123", "  Bé Vy  ");
  assert.deepEqual({ ...r }, { error: null, needsConfirm: true });
  assert.match(calls[0].url, /signup\?redirect_to=https%3A%2F%2Flaihoangtuan\.com%2Fdang-nhap%2F$/);
  assert.equal(JSON.parse(calls[0].opt.body).data.display_name, "Bé Vy");
});

test("quên mật khẩu: link mail về trang đăng nhập chế độ đặt lại", async () => {
  const { S, calls } = env("https://laihoangtuan.com/dang-nhap/", [{ status: 200, body: {} }]);
  assert.equal((await S.resetPassword("a@b.vn")).error, null);
  assert.match(decodeURIComponent(calls[0].url), /recover\?redirect_to=https:\/\/laihoangtuan\.com\/dang-nhap\/\?mode=dat-lai/);
});

test("về từ link mail / Google: đọc #access_token, lưu phiên, xoá #hash", () => {
  const { S, ctx } = env("https://laihoangtuan.com/dang-nhap/#access_token=" + jwt("u-7") + "&refresh_token=r7&expires_in=3600&type=recovery");
  const r = S.handleRedirect();
  assert.equal(r.type, "recovery");
  assert.equal(S.user().id, "u-7");
  assert.equal(ctx.location.cleaned, "/dang-nhap/");
});

test("link mail hết hạn: báo rõ", () => {
  const { S } = env("https://laihoangtuan.com/dang-nhap/#error=access_denied&error_code=otp_expired");
  assert.match(S.handleRedirect().error, /hết hạn/);
});

test("Google/Apple: chuyển tới Supabase authorize với redirect về trang đăng nhập", () => {
  const { S, ctx } = env("https://laihoangtuan.com/dang-nhap/");
  S.oauth("apple", "https://app.laihoangtuan.com/thu-chi/");
  assert.match(ctx.location.href, /\/auth\/v1\/authorize\?provider=apple&redirect_to=/);
  assert.ok(decodeURIComponent(ctx.location.href).includes("https://laihoangtuan.com/dang-nhap/?next="));
});

test("đăng xuất: xoá cookie ở cả tên miền", async () => {
  const { S } = env("https://app.laihoangtuan.com/", [{ status: 204, body: null }]);
  S._writeCookie({ at: "a", rt: "r", exp: Date.now() + 1e6, uid: "u", email: "e" });
  await S.logout();
  assert.equal(S.session(), null);
});

test("đếm lượt: gửi trang + mã máy ngẫu nhiên, giữ mã máy cho lần sau", async () => {
  const { S, calls, store } = env("https://laihoangtuan.com/", [{ status: 204, body: null }, { status: 204, body: null }]);
  await S.logVisit("cv");
  await S.logVisit("cv");
  const b = JSON.parse(calls[0].opt.body);
  assert.deepEqual(b, { p_page: "cv", p_visitor: "11111111-2222-3333-4444-555555555555" });
  assert.equal(store.tkb_visitor, "11111111-2222-3333-4444-555555555555");
  assert.equal(calls[0].opt.headers.Authorization, undefined);
});

test("đổi tên hiển thị: trống thì báo lỗi; có tên thì ghi bảng profiles và cookie", async () => {
  const { S, calls } = env("https://laihoangtuan.com/tai-khoan/", [{ status: 204, body: null }]);
  S._writeCookie({ at: "a", rt: "r", exp: Date.now() + 1e6, uid: "u-1", email: "e", name: "Cũ" });
  assert.match((await S.saveDisplayName("   ")).error, /trống/);
  assert.equal((await S.saveDisplayName("Nick Lại")).error, null);
  assert.match(calls[0].url, /profiles\?user_id=eq\.u-1$/);
  assert.equal(calls[0].opt.method, "PATCH");
  assert.equal(S.user().name, "Nick Lại");
});

test("máy khác tên miền (chạy thử trên máy): cookie không gắn domain", async () => {
  const { S, jar } = env("http://localhost:8000/dang-nhap/", [{ status: 200, body: TOK() }, { status: 200, body: [] }]);
  await S.signIn("a@b.vn", "x");
  assert.equal(jar.tkb_sso.attrs.domain, undefined);
  assert.equal(jar.tkb_sso.attrs.secure, undefined);
  assert.equal(S.loginUrl(), "http://localhost:8000/dang-nhap/");
});

test("dữ liệu cũ trên máy: tài khoản đúng email phiên cũ nhận, tài khoản khác không nhận", () => {
  const { S, store } = env("https://app.laihoangtuan.com/planner/");
  store["tkb_planner_v1"] = '{"tasks":[1]}';
  S._writeCookie({ at: "a", rt: "r", exp: Date.now() + 1e6, uid: "u-b", email: "b@x.vn" });
  assert.deepEqual({ ...S.claimLocal("tkb_planner_v1", "nick@x.vn") }, { key: "tkb_planner_v1__u-b", claimed: false });
  assert.equal(store["tkb_planner_v1__u-b"], undefined);
  S._writeCookie({ at: "a", rt: "r", exp: Date.now() + 1e6, uid: "u-n", email: "Nick@x.vn" });
  assert.equal(S.claimLocal("tkb_planner_v1", "nick@x.vn").claimed, true);
  assert.equal(store["tkb_planner_v1__u-n"], '{"tasks":[1]}');
  assert.equal(store["tkb_planner_v1"], '{"tasks":[1]}');
});

test("dữ liệu cũ không rõ chủ: chỉ tài khoản đầu tiên trên máy nhận", () => {
  const { S, store } = env("https://app.laihoangtuan.com/cho-thu/");
  store["tkb_cho_thu_v1"] = '{"items":[1]}';
  S._writeCookie({ at: "a", rt: "r", exp: Date.now() + 1e6, uid: "u-1", email: "a@x.vn" });
  assert.equal(S.claimLocal("tkb_cho_thu_v1").claimed, true);
  S._writeCookie({ at: "a", rt: "r", exp: Date.now() + 1e6, uid: "u-2", email: "b@x.vn" });
  assert.equal(S.claimLocal("tkb_cho_thu_v1").claimed, false);
  assert.equal(store["tkb_cho_thu_v1__u-2"], undefined);
});

const LOGGED = (S) => S._writeCookie({ at: "a", rt: "r", exp: Date.now() + 1e6, uid: "u-1", email: "a@x.vn" });

test("app lưu máy: dữ liệu cũ trên máy, máy chủ trống → gửi lên", async () => {
  const { S, store, calls } = env("https://app.laihoangtuan.com/cho-thu/", [{ status: 200, body: [] }, { status: 201, body: null }]);
  store["tkb_cho_thu_v1"] = '{"items":[1]}';
  LOGGED(S);
  const c = S.cloudStore("cho-thu", "tkb_cho_thu_v1");
  await c.sync(() => assert.fail("không được thay bằng bản máy chủ"));
  assert.equal(calls[1].opt.method, "POST");
  assert.deepEqual(JSON.parse(calls[1].opt.body).payload, { items: [1] });
  assert.equal(store[c.dirtyKey], undefined);
});

test("app lưu máy: máy chủ đã có dữ liệu → không ghi đè, lấy bản máy chủ", async () => {
  const { S, store, calls } = env("https://app.laihoangtuan.com/cho-thu/", [{ status: 200, body: [{ payload: { items: [9] } }] }]);
  store["tkb_cho_thu_v1"] = '{"items":[1]}';
  LOGGED(S);
  const c = S.cloudStore("cho-thu", "tkb_cho_thu_v1");
  let got = null;
  await c.sync((p) => { got = p; });
  assert.deepEqual(got, { items: [9] });
  assert.equal(calls.length, 1);
  assert.equal(store["tkb_cho_thu_v1"], '{"items":[1]}');
});

test("app lưu máy: sửa trên máy → gửi lên; mở lại lúc chưa gửi được thì gửi tiếp", async () => {
  const { S, store, calls, ctx } = env("https://app.laihoangtuan.com/cho-thu/", [{ status: 500, body: null }, { status: 200, body: [{ payload: { items: [] } }] }, { status: 201, body: null }]);
  LOGGED(S);
  const c = S.cloudStore("cho-thu", "tkb_cho_thu_v1");
  store[c.key] = '{"items":[2]}';
  c.saved();
  ctx._timers.pop()();
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(store[c.dirtyKey], "1");
  await c.sync(() => assert.fail("bản trên máy chưa gửi thì không thay"));
  assert.deepEqual(JSON.parse(calls[2].opt.body).payload, { items: [2] });
  assert.equal(store[c.dirtyKey], undefined);
});

test("xoá dữ liệu của tôi: xoá dòng trên máy chủ và bản trên máy", async () => {
  const { S, store, calls } = env("https://app.laihoangtuan.com/theo-doi-luong/", [{ status: 204, body: null }]);
  LOGGED(S);
  const c = S.cloudStore("theo-doi-luong", "tkb_theo_doi_luong_v1");
  store[c.key] = '{"years":{}}';
  await c.remove();
  assert.equal(calls[0].opt.method, "DELETE");
  assert.match(calls[0].url, /app_data\?app=eq\.theo-doi-luong$/);
  assert.equal(store[c.key], undefined);
});

for (const [name, fn] of tests) {
  try { await fn(); pass++; console.log("✓ " + name); }
  catch (e) { console.log("✗ " + name + "\n   " + e.message); }
}
console.log(`\n${pass}/${tests.length} đạt`);
if (pass !== tests.length) process.exit(1);
