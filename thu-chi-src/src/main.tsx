import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CLOUD_KEYS, setCloudUser, sso } from "./cloud";
import { setStorageUser } from "./storage";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Không tìm thấy #root");

// Đăng nhập chung TKB: chưa đăng nhập thì sang trang đăng nhập ở Home, xong quay lại đây.
// Mỗi tài khoản một sổ riêng trên máy, nên phải biết tài khoản trước khi mở App (App đọc sổ ngay khi nạp).
const auth = sso();
const user = auth && auth.requireLogin() ? auth.user() : null;
if (!auth) {
  root.textContent = "Không tải được phần đăng nhập. Bấm tải lại trang.";
} else if (user) {
  setStorageUser(user.id, CLOUD_KEYS);
  setCloudUser(user.id);
  void auth.logVisit("thu-chi");
  void import("./App").then(({ App }) => {
    createRoot(root).render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  });
}

if (import.meta.env.PROD && "serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => undefined);
  });
}
