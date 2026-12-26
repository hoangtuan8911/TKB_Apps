/**
 * TKB_Apps — đăng nhập trang chủ (Nick duyệt 26/12/2026).
 * Chỉ khóa trang chủ: chưa đăng nhập thì trang chủ đòi đăng nhập, các app lẻ vẫn chạy nhưng ẩn nút ⌂.
 * Đây không phải bảo mật thật: repo công khai, dữ liệu vẫn nằm trong trình duyệt trên máy.
 * ACCOUNT = chuỗi tạo ở tao-tai-khoan.html (tkb1$tên$số vòng$salt$mã băm, PBKDF2-SHA256). Để "" thì không khóa.
 */
(function () {
  var ACCOUNT = "tkb1$nicklai$600000$d8Ik4n9Qea9+MHdlQ18czw==$ucGNKc1tqMJGZxc5OGCbEGS+/+FSMfQBvJAwKS15gJE="; // Nick tạo 26/12/2026 bằng tao-tai-khoan.html
  var KEY = "tkb_login_v1"; // máy đã đăng nhập: { user, hash } của ACCOUNT hiện tại

  function account() {
    var p = ACCOUNT.split("$");
    if (p.length !== 5 || p[0] !== "tkb1") return null;
    return { user: p[1], iter: Number(p[2]), salt: p[3], hash: p[4] };
  }
  function enabled() { return !!account(); }
  function loggedIn() {
    var a = account();
    if (!a) return true;
    try {
      var s = JSON.parse(localStorage.getItem(KEY) || "null");
      return !!s && s.user === a.user && s.hash === a.hash;
    } catch (e) { return false; }
  }
  function b64ToBytes(s) {
    var bin = atob(s), out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }
  function bytesToB64(bytes) {
    var s = "";
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s);
  }
  // Trả Promise<boolean>; đúng thì nhớ đăng nhập trên máy này.
  function login(user, password) {
    var a = account();
    if (!a) return Promise.resolve(true);
    return crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]).then(function (key) {
      return crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: b64ToBytes(a.salt), iterations: a.iter }, key, 256);
    }).then(function (bits) {
      var ok = String(user).trim() === a.user && bytesToB64(new Uint8Array(bits)) === a.hash;
      if (ok) localStorage.setItem(KEY, JSON.stringify({ user: a.user, hash: a.hash }));
      return ok;
    });
  }
  function logout() { localStorage.removeItem(KEY); }

  window.TKB_AUTH = {
    enabled: enabled,
    loggedIn: loggedIn,
    login: login,
    logout: logout,
    user: function () { var a = account(); return a ? a.user : ""; }
  };

  // Chưa đăng nhập: ẩn nút ⌂ (về trang chủ) ở mọi trang.
  function hideHome() {
    var home = document.getElementById("btnHome");
    if (home && !loggedIn()) home.style.display = "none";
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", hideHome);
  else hideHome();
})();
