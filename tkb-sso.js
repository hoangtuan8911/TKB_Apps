/**
 * TKB đăng nhập chung (spec tài khoản 0.4, Nick duyệt 31/12/2026).
 * Một phiên cho cả laihoangtuan.com và app.laihoangtuan.com: lưu trong cookie tên miền .laihoangtuan.com.
 * Cookie chỉ giữ access token, refresh token, hạn, id, email, tên hiển thị. Không giữ mật khẩu.
 * Gọi thẳng API Supabase bằng fetch, không dùng thư viện.
 * window.TKB_SSO: session, user, token, signIn, signUp, resetPassword, updatePassword, oauth, handleRedirect,
 *   logout, requireLogin, loginUrl, rest, rpc, profile, saveDisplayName, isAdmin, logVisit, localKey, errorText.
 */
(function (root) {
  "use strict";
  var SB_URL = "https://inggulkounwcukvjorho.supabase.co";
  var SB_KEY = "sb_publishable_mO7RqSGFy-reqqxpT9b2Pg_et44782l";
  var COOKIE = "tkb_sso";
  var VISITOR_KEY = "tkb_visitor";
  var MAIN_DOMAIN = "laihoangtuan.com";

  function host() { return (root.location && root.location.hostname) || ""; }
  function onMainDomain() { var h = host(); return h === MAIN_DOMAIN || h.slice(-(MAIN_DOMAIN.length + 1)) === "." + MAIN_DOMAIN; }
  function loginUrl(next) {
    var base = onMainDomain() ? "https://" + MAIN_DOMAIN + "/dang-nhap/" : root.location.origin + "/dang-nhap/";
    return base + (next ? "?next=" + encodeURIComponent(next) : "");
  }

  // ---- cookie ----
  function readCookie() {
    var parts = String(root.document.cookie || "").split(/;\s*/);
    for (var i = 0; i < parts.length; i++) {
      if (parts[i].indexOf(COOKIE + "=") === 0) {
        try {
          var s = JSON.parse(decodeURIComponent(parts[i].slice(COOKIE.length + 1)));
          return s && s.rt && s.uid ? s : null;
        } catch (e) { return null; }
      }
    }
    return null;
  }
  function cookieAttrs(maxAge) {
    var a = "; path=/; max-age=" + maxAge + "; samesite=lax";
    if (onMainDomain()) a += "; domain=." + MAIN_DOMAIN;
    if (root.location.protocol === "https:") a += "; secure";
    return a;
  }
  function writeCookie(s) {
    if (!s) { root.document.cookie = COOKIE + "=" + cookieAttrs(0); return; }
    root.document.cookie = COOKIE + "=" + encodeURIComponent(JSON.stringify(s)) + cookieAttrs(60 * 24 * 3600);
  }

  // Dữ liệu token từ API (hoặc từ #hash sau khi bấm link trong mail / đăng nhập Google, Apple) → phiên gọn.
  function fromTokenData(d, old) {
    var u = d.user || {};
    var meta = u.user_metadata || {};
    return {
      at: d.access_token,
      rt: d.refresh_token,
      exp: Date.now() + (Number(d.expires_in) || 3600) * 1000,
      uid: u.id || (old && old.uid) || jwtSub(d.access_token),
      email: u.email || (old && old.email) || "",
      name: (old && old.name) || meta.display_name || meta.full_name || meta.name || ""
    };
  }
  function jwtSub(at) {
    try {
      var p = String(at).split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
      while (p.length % 4) p += "=";
      return JSON.parse(decodeURIComponent(escape(root.atob(p)))).sub || "";
    } catch (e) { return ""; }
  }

  function session() { return readCookie(); }
  function user() { var s = readCookie(); return s ? { id: s.uid, email: s.email, name: s.name || s.email } : null; }

  // ---- API ----
  function errorText(data, status) {
    var code = (data && (data.error_code || data.code || data.error)) || "";
    var msg = String((data && (data.msg || data.message || data.error_description)) || "");
    var map = {
      invalid_credentials: "Sai email hoặc mật khẩu.",
      invalid_grant: "Sai email hoặc mật khẩu.",
      email_not_confirmed: "Email chưa xác nhận. Mở mail và bấm link xác nhận trước.",
      user_already_exists: "Email này đã có tài khoản. Anh/chị đăng nhập hoặc dùng Quên mật khẩu.",
      email_exists: "Email này đã có tài khoản. Anh/chị đăng nhập hoặc dùng Quên mật khẩu.",
      weak_password: "Mật khẩu yếu quá. Dùng ít nhất 8 ký tự, có chữ và số.",
      over_email_send_rate_limit: "Gửi mail nhiều quá. Đợi ít phút rồi thử lại.",
      over_request_rate_limit: "Thử nhiều lần quá. Đợi ít phút rồi thử lại.",
      signup_disabled: "Trang đang tạm khoá đăng ký.",
      email_address_invalid: "Email không hợp lệ.",
      same_password: "Mật khẩu mới phải khác mật khẩu cũ."
    };
    if (map[code]) return map[code];
    if (/invalid login credentials/i.test(msg)) return map.invalid_credentials;
    if (/email not confirmed/i.test(msg)) return map.email_not_confirmed;
    if (/already registered/i.test(msg)) return map.user_already_exists;
    if (status === 0) return "Không kết nối được mạng. Thử lại sau.";
    return "Có lỗi (" + (status || "?") + "). Thử lại sau.";
  }
  function call(path, method, body, bearer) {
    var headers = { apikey: SB_KEY, "Content-Type": "application/json" };
    if (bearer) headers.Authorization = "Bearer " + bearer;
    return root.fetch(SB_URL + path, { method: method, headers: headers, body: body ? JSON.stringify(body) : undefined })
      .then(function (res) {
        return res.text().then(function (t) {
          var data = null;
          try { data = t ? JSON.parse(t) : null; } catch (e) { data = null; }
          return { ok: res.ok, status: res.status, data: data };
        });
      }, function () { return { ok: false, status: 0, data: null }; });
  }

  var refreshing = null;
  // Access token còn hạn; hết hạn thì đổi bằng refresh token. Không có phiên → lỗi "login".
  function token() {
    var s = readCookie();
    if (!s) return Promise.reject(new Error("login"));
    if (Date.now() < s.exp - 60000) return Promise.resolve(s.at);
    if (!refreshing) {
      refreshing = call("/auth/v1/token?grant_type=refresh_token", "POST", { refresh_token: s.rt }).then(function (r) {
        refreshing = null;
        if (r.ok) { var n = fromTokenData(r.data, s); writeCookie(n); return n.at; }
        // Tab khác vừa đổi token: cookie đã có token mới thì dùng luôn.
        var again = readCookie();
        if (again && again.rt !== s.rt && Date.now() < again.exp - 60000) return again.at;
        if (r.status === 400 || r.status === 401 || r.status === 403) { writeCookie(null); throw new Error("login"); }
        throw new Error("net");
      });
    }
    return refreshing;
  }

  function signIn(email, password) {
    return call("/auth/v1/token?grant_type=password", "POST", { email: String(email).trim(), password: password }).then(function (r) {
      if (!r.ok) return { error: errorText(r.data, r.status) };
      writeCookie(fromTokenData(r.data));
      return profile().then(function () { return { error: null }; }, function () { return { error: null }; });
    });
  }
  function signUp(email, password, displayName) {
    var redirect = encodeURIComponent(loginUrl().split("?")[0]);
    return call("/auth/v1/signup?redirect_to=" + redirect, "POST", {
      email: String(email).trim(), password: password, data: { display_name: String(displayName || "").trim().slice(0, 60) }
    }).then(function (r) {
      if (!r.ok) return { error: errorText(r.data, r.status), needsConfirm: false };
      if (r.data && r.data.access_token) { writeCookie(fromTokenData(r.data)); return { error: null, needsConfirm: false }; }
      return { error: null, needsConfirm: true };
    });
  }
  function resetPassword(email) {
    var redirect = encodeURIComponent(loginUrl().split("?")[0] + "?mode=dat-lai");
    return call("/auth/v1/recover?redirect_to=" + redirect, "POST", { email: String(email).trim() }).then(function (r) {
      return { error: r.ok ? null : errorText(r.data, r.status) };
    });
  }
  function updatePassword(password) {
    return token().then(function (t) {
      return call("/auth/v1/user", "PUT", { password: password }, t).then(function (r) {
        return { error: r.ok ? null : errorText(r.data, r.status) };
      });
    });
  }
  // provider: "google" | "apple". Về lại trang đăng nhập, rồi trang đó chuyển tiếp tới next.
  function oauth(provider, next) {
    var back = loginUrl().split("?")[0] + (next ? "?next=" + encodeURIComponent(next) : "");
    root.location.href = SB_URL + "/auth/v1/authorize?provider=" + encodeURIComponent(provider) + "&redirect_to=" + encodeURIComponent(back);
  }
  // Sau link mail / Google / Apple: #access_token=...&refresh_token=...&type=... → lưu phiên, xoá #hash.
  function handleRedirect() {
    var h = String(root.location.hash || "").replace(/^#/, "");
    if (!h) return null;
    var p = {};
    h.split("&").forEach(function (kv) { var i = kv.indexOf("="); if (i > 0) p[decodeURIComponent(kv.slice(0, i))] = decodeURIComponent(kv.slice(i + 1).replace(/\+/g, " ")); });
    if (p.error || p.error_code) {
      clearHash();
      return { error: p.error_code === "otp_expired" ? "Link đã hết hạn. Gửi lại link mới." : "Đăng nhập không thành công. Thử lại." };
    }
    if (!p.access_token || !p.refresh_token) return null;
    writeCookie(fromTokenData({ access_token: p.access_token, refresh_token: p.refresh_token, expires_in: p.expires_in }));
    clearHash();
    return { error: null, type: p.type || "" };
  }
  function clearHash() {
    try { root.history.replaceState(null, "", root.location.pathname + root.location.search); } catch (e) { root.location.hash = ""; }
  }
  function logout() {
    var s = readCookie();
    writeCookie(null);
    if (!s) return Promise.resolve();
    return call("/auth/v1/logout", "POST", null, s.at).then(function () {}, function () {});
  }
  // Chưa đăng nhập thì sang trang đăng nhập, xong quay lại đúng trang này.
  function requireLogin() {
    if (readCookie()) return true;
    root.location.replace(loginUrl(root.location.href));
    return false;
  }

  // REST: path dạng "app_data?select=payload&app=eq.cho-thu". prefer: header Prefer.
  function rest(path, method, body, prefer) {
    return token().then(function (t) {
      var headers = { apikey: SB_KEY, Authorization: "Bearer " + t, "Content-Type": "application/json" };
      if (prefer) headers.Prefer = prefer;
      return root.fetch(SB_URL + "/rest/v1/" + path, { method: method || "GET", headers: headers, body: body ? JSON.stringify(body) : undefined });
    }).then(function (res) {
      if (res.status === 401) { writeCookie(null); throw new Error("login"); }
      if (!res.ok) throw new Error("http " + res.status);
      return res.text().then(function (t) { return t ? JSON.parse(t) : null; });
    });
  }
  function rpc(name, args) { return rest("rpc/" + name, "POST", args || {}); }

  // Tên hiển thị: đọc bảng profiles, giữ bản sao trong cookie để mọi trang hiện ngay.
  function profile() {
    return rest("profiles?select=display_name").then(function (rows) {
      var name = rows && rows[0] ? rows[0].display_name : "";
      var s = readCookie();
      if (s && name !== s.name) { s.name = name; writeCookie(s); }
      return { name: name };
    });
  }
  function saveDisplayName(name) {
    var n = String(name || "").trim().slice(0, 60);
    if (!n) return Promise.resolve({ error: "Tên hiển thị không được để trống." });
    var s = readCookie();
    if (!s) return Promise.reject(new Error("login"));
    return rest("profiles?user_id=eq." + s.uid, "PATCH", { display_name: n, updated_at: new Date().toISOString() }, "return=minimal").then(function () {
      var c = readCookie(); if (c) { c.name = n; writeCookie(c); }
      return { error: null };
    });
  }
  function isAdmin() { return readCookie() ? rpc("is_admin").then(function (v) { return v === true; }, function () { return false; }) : Promise.resolve(false); }

  // Đếm lượt: page là tên trang cố định (cv, apps, thu-chi...). Không ghi IP. Lỗi mạng thì bỏ qua.
  function visitorId() {
    try {
      var v = root.localStorage.getItem(VISITOR_KEY);
      if (!v || !/^[A-Za-z0-9-]{8,64}$/.test(v)) {
        v = root.crypto && root.crypto.randomUUID ? root.crypto.randomUUID() : String(Date.now()) + "-" + Math.random().toString(36).slice(2, 12);
        root.localStorage.setItem(VISITOR_KEY, v);
      }
      return v;
    } catch (e) { return ""; }
  }
  function logVisit(page) {
    var v = visitorId();
    if (!v) return Promise.resolve();
    var send = function (bearer) { return call("/rest/v1/rpc/log_visit", "POST", { p_page: page, p_visitor: v }, bearer); };
    return (readCookie() ? token().then(send, function () { return send(null); }) : send(null)).then(function () {}, function () {});
  }

  // Khoá lưu trên máy riêng cho từng tài khoản, để 2 người dùng chung máy không thấy dữ liệu của nhau.
  function localKey(base) { var s = readCookie(); return s ? base + "__" + s.uid : null; }
  // Dữ liệu cũ trên máy (khoá không đuôi, từ trước khi có tài khoản chung) chuyển sang khoá của tài khoản.
  // ownerEmail: email phiên cũ của app (nếu app có); khác email thì không nhận. Không có thì tài khoản đầu tiên trên máy nhận.
  // Mỗi khoá cũ chỉ giao cho 1 tài khoản. Khoá cũ giữ nguyên làm bản lưu. Trả { key, claimed }.
  function claimLocal(base, ownerEmail) {
    var s = readCookie();
    if (!s) return { key: null, claimed: false };
    var key = base + "__" + s.uid, flag = "tkb_claimed__" + base, claimed = false;
    try {
      var ls = root.localStorage, old = ls.getItem(base);
      var mine = ownerEmail ? String(ownerEmail).toLowerCase() === String(s.email || "").toLowerCase() : true;
      if (old !== null && ls.getItem(key) === null && !ls.getItem(flag) && mine) {
        ls.setItem(key, old);
        ls.setItem(flag, s.uid);
        claimed = true;
      }
    } catch (e) { /* máy không cho ghi thì bắt đầu trống */ }
    return { key: key, claimed: claimed };
  }

  // Kho của app trước đây chỉ lưu trên máy (Chờ thu, Theo dõi lương): giữ bản trên máy, đồng bộ lên bảng app_data.
  // saved(): gọi sau mỗi lần app ghi localStorage[key]. sync(onRemote): khi mở app / quay lại tab.
  // Bản trên máy chưa gửi thì gửi lên; không thì lấy bản trên máy chủ (gọi onRemote(payload)).
  // Dữ liệu cũ trên máy chỉ gửi lên khi tài khoản chưa có dữ liệu trên máy chủ, để không ghi đè bản ở máy khác.
  function cloudStore(app, base) {
    var info = claimLocal(base), key = info.key, dirtyKey = key + "_dirty", timer = null, ls = root.localStorage;
    function isDirty() { try { return ls.getItem(dirtyKey) === "1"; } catch (e) { return false; } }
    function setDirty(v) { try { if (v) ls.setItem(dirtyKey, "1"); else ls.removeItem(dirtyKey); } catch (e) { /* bỏ qua */ } }
    function read() { try { var r = ls.getItem(key); return r ? JSON.parse(r) : null; } catch (e) { return null; } }
    function push() {
      var p = read();
      if (p == null) { setDirty(false); return Promise.resolve(false); }
      return rest("app_data?on_conflict=user_id,app", "POST", { app: app, payload: p, updated_at: new Date().toISOString() },
        "resolution=merge-duplicates,return=minimal").then(function () { setDirty(false); return true; });
    }
    return {
      key: key,
      dirtyKey: dirtyKey,
      saved: function () {
        setDirty(true);
        if (timer) root.clearTimeout(timer);
        timer = root.setTimeout(function () { timer = null; push().catch(function () { /* lần mở sau gửi lại */ }); }, 800);
      },
      sync: function (onRemote) {
        return rest("app_data?select=payload&app=eq." + encodeURIComponent(app)).then(function (rows) {
          var row = rows && rows[0];
          if (info.claimed) { info.claimed = false; if (!row) { setDirty(true); return push(); } }
          if (isDirty()) return push();
          if (row) {
            var text = JSON.stringify(row.payload);
            var cur = null; try { cur = ls.getItem(key); } catch (e) { cur = null; }
            if (cur !== text) { try { ls.setItem(key, text); } catch (e) { /* bỏ qua */ } if (onRemote) onRemote(row.payload); }
          }
          return true;
        });
      },
      remove: function () {
        if (timer) { root.clearTimeout(timer); timer = null; }
        setDirty(false);
        try { ls.removeItem(key); } catch (e) { /* bỏ qua */ }
        return rest("app_data?app=eq." + encodeURIComponent(app), "DELETE", null, "return=minimal");
      }
    };
  }

  root.TKB_SSO = {
    SB_URL: SB_URL, SB_KEY: SB_KEY,
    session: session, user: user, token: token,
    signIn: signIn, signUp: signUp, resetPassword: resetPassword, updatePassword: updatePassword,
    oauth: oauth, handleRedirect: handleRedirect, logout: logout, requireLogin: requireLogin, loginUrl: loginUrl,
    rest: rest, rpc: rpc, profile: profile, saveDisplayName: saveDisplayName, isAdmin: isAdmin,
    logVisit: logVisit, localKey: localKey, claimLocal: claimLocal, cloudStore: cloudStore, errorText: errorText,
    _fromTokenData: fromTokenData, _readCookie: readCookie, _writeCookie: writeCookie
  };
})(typeof window !== "undefined" ? window : globalThis);
