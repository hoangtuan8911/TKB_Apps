/**
 * TKB_Apps — lấy bản mới từ mạng, tránh HTML cũ trong cache GitHub Pages.
 *
 * file:// : fetch fail → bỏ qua, app vẫn chạy.
 */
(function () {
  var metaBuild = document.querySelector('meta[name="tkb-build"]');
  var metaRoot = document.querySelector('meta[name="tkb-root"]');
  var metaAt = document.querySelector('meta[name="tkb-built-at"]');
  var embedded = (metaBuild && metaBuild.getAttribute("content")) || "";
  var root = (metaRoot && metaRoot.getAttribute("content")) || "./";
  if (root.slice(-1) !== "/") root += "/";

  var qs = new URLSearchParams(location.search);
  var urlV = qs.get("v") || "";

  function pad(n) { return n < 10 ? "0" + n : String(n); }

  // Đổi builtAt cũ hoặc mới về dạng 25/12/2026 08:30
  function formatBuiltAt(raw) {
    if (!raw) return "";
    var m = String(raw).match(/^(\d{2})\/(\d{2})\/(\d{4}) (\d{2}):(\d{2})/);
    if (m) return m[1] + "/" + m[2] + "/" + m[3] + " " + m[4] + ":" + m[5];
    var d = new Date(raw);
    if (!isNaN(d.getTime()) && String(raw).indexOf("-") !== -1 && String(raw).indexOf(";") === -1) {
      return pad(d.getDate()) + "/" + pad(d.getMonth() + 1) + "/" + d.getFullYear() + " " + pad(d.getHours()) + ":" + pad(d.getMinutes());
    }
    var months = { Jan: "01", Feb: "02", Mar: "03", Apr: "04", May: "05", Jun: "06", Jul: "07", Aug: "08", Sep: "09", Oct: "10", Nov: "11", Dec: "12" };
    var old = String(raw).match(/^(\d{2})-([A-Za-z]{3})-(\d{4}); (\d{2}):(\d{2})/);
    if (old && months[old[2]]) return old[1] + "/" + months[old[2]] + "/" + old[3] + " " + old[4] + ":" + old[5];
    return String(raw);
  }

  function showBuiltAt(text) {
    var el = document.getElementById("buildInfo");
    if (!el || !text) return;
    el.textContent = "Cập nhật lúc " + text;
  }

  if (metaAt) showBuiltAt(formatBuiltAt(metaAt.getAttribute("content")));

  function applyVersion(sha) {
    if (!sha) return;
    qs.set("v", sha);
    var next = location.pathname + "?" + qs.toString() + location.hash;
    if (embedded === sha) {
      if (urlV !== sha) {
        try { history.replaceState(null, "", next); } catch (e) { /* ignore */ }
      }
      return;
    }
    if (urlV === sha) return;
    location.replace(next);
  }

  function fetchInfo() {
    return fetch(root + "build-info.json?_=" + Date.now(), { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("build-info " + res.status);
        return res.json();
      });
  }

  fetchInfo()
    .then(function (info) {
      if (info && info.builtAt) showBuiltAt(formatBuiltAt(info.builtAt));
      applyVersion(info && info.sha);
    })
    .catch(function () { /* offline / file:// */ });

  // Làm mới: bỏ cache HTML, tải lại trang. localStorage không bị xóa.
  window.tkbHardRefresh = function () {
    var bust = "_r=" + Date.now();
    fetch(location.pathname + "?" + bust, { cache: "reload" })
      .catch(function () { return null; })
      .then(function () { return fetchInfo().catch(function () { return null; }); })
      .then(function (info) {
        var url = new URL(location.href);
        url.searchParams.set("_r", String(Date.now()));
        if (info && info.sha) url.searchParams.set("v", info.sha);
        location.replace(url.pathname + "?" + url.searchParams.toString() + url.hash);
      });
  };
})();
