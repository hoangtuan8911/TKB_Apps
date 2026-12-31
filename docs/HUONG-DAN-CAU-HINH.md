# Hướng dẫn cấu hình tài khoản chung (phần anh tự làm)

Em không xem, không nhập mật khẩu hay khoá của anh. Các bước dưới anh tự làm trên trang của từng dịch vụ. Làm xong bước nào thì nhắn em để em bật nút tương ứng trên trang Đăng nhập.

Thứ tự: **Bước 1 → 2 → 3** (Apple làm sau cùng cũng được).

---

## Bước 1. Cài đặt đăng nhập trên Supabase (5 phút, nên làm trước)

Vào supabase.com → project **tkb_app_data** → **Authentication**.

1. **URL Configuration**
   - **Site URL**: `https://laihoangtuan.com/dang-nhap/`
   - **Redirect URLs** → Add URL, thêm 2 dòng:
     - `https://laihoangtuan.com/dang-nhap/**`
     - `https://app.laihoangtuan.com/**`
   - Bấm Save.
   - Lý do: link trong mail (xác nhận, quên mật khẩu) và đăng nhập Google/Apple quay về trang Đăng nhập ở Home. Thiếu bước này thì link quay về địa chỉ cũ.
2. **Sign In / Providers → Email**
   - Bật **Enable Email provider**, **Confirm email**.
   - **Allow new users to sign up**: để TẮT cho tới khi xong Bước 2 (có mail gửi thật), rồi mới bật.
3. (Nên bật) **Attack Protection → Leaked password protection**: chặn mật khẩu đã bị lộ trên mạng.

---

## Bước 2. Dịch vụ gửi mail Resend (miễn phí 3,000 mail/tháng, 100 mail/ngày)

Mail mặc định của Supabase chỉ gửi 2 mail/giờ và chỉ tới thành viên team, nên người khác không nhận được mail xác nhận hay quên mật khẩu.

1. Vào **resend.com**, tạo tài khoản.
2. **Domains → Add Domain** → nhập `laihoangtuan.com`. Resend hiện vài bản ghi DNS (MX, TXT).
3. Vào **Mắt Bão** → quản lý tên miền laihoangtuan.com → DNS. Thêm đúng các bản ghi Resend đưa (giữ nguyên Type, Name, Value). Không sửa 2 bản ghi GitHub Pages đang có.
4. Quay lại Resend bấm **Verify**. Có thể phải chờ vài phút tới vài giờ.
5. **API Keys → Create API Key** (quyền Sending access). Copy khoá (chỉ hiện 1 lần).
6. Supabase → **Authentication → Emails → SMTP Settings** → bật **Enable Custom SMTP**:
   - Sender email: `no-reply@laihoangtuan.com`
   - Sender name: `Nick Lại`
   - Host: `smtp.resend.com`, Port: `465`
   - Username: `resend`, Password: dán API key vừa copy
   - Save.
7. Supabase → Authentication → Sign In / Providers → Email → bật **Allow new users to sign up**.
8. Nhắn em "xong mail" → em mở tab Đăng ký trên trang Đăng nhập.

---

## Bước 3. Đăng nhập bằng Google (miễn phí)

1. Vào **console.cloud.google.com** → tạo project mới (vd `laihoangtuan-login`).
2. **Google Auth Platform → Branding**: tên app `Nick Lại`, email hỗ trợ là email của anh, Authorized domains: `laihoangtuan.com` và `supabase.co`.
3. **Audience**: chọn **External** → bấm **Publish app** (để ai cũng đăng nhập được, không chỉ người thử).
4. **Clients → Create client** → loại **Web application**:
   - Authorized JavaScript origins: `https://laihoangtuan.com`
   - Authorized redirect URIs: `https://inggulkounwcukvjorho.supabase.co/auth/v1/callback`
   - Create → copy **Client ID** và **Client secret**.
5. Supabase → **Authentication → Sign In / Providers → Google** → bật, dán Client ID và Client secret → Save.
6. Nhắn em "xong Google" → em hiện nút "Tiếp tục với Google".

Lưu ý: màn hình chọn tài khoản Google sẽ hiện chữ `inggulkounwcukvjorho.supabase.co`.

---

## Bước 4. Đăng nhập bằng Apple (Apple Developer Program 99 USD/năm)

1. Đăng ký **Apple Developer Program** ở developer.apple.com (99 USD/năm), chờ Apple duyệt.
2. **Certificates, Identifiers & Profiles → Identifiers**:
   - Tạo **App ID**, bật **Sign in with Apple**.
   - Tạo **Services ID** (vd `com.laihoangtuan.login`) → bật Sign in with Apple → Configure:
     - Primary App ID: App ID vừa tạo
     - Domains: `inggulkounwcukvjorho.supabase.co`
     - Return URLs: `https://inggulkounwcukvjorho.supabase.co/auth/v1/callback`
3. **Keys → +** → bật **Sign in with Apple** → tải file `.p8` (chỉ tải được 1 lần, cất kỹ). Ghi lại **Key ID** và **Team ID** (góc trên phải trang).
4. Supabase → **Authentication → Sign In / Providers → Apple** → bật:
   - Client IDs: Services ID ở bước 2
   - Secret Key: tạo từ file `.p8` bằng công cụ trong trang hướng dẫn Apple của Supabase (dán Team ID, Key ID, Services ID, nội dung .p8).
   - Save.
5. **Đặt lịch nhắc mỗi 6 tháng**: Apple bắt tạo lại Secret Key mỗi 6 tháng. Quên là nút Apple ngừng chạy.
6. Nhắn em "xong Apple" → em hiện nút "Tiếp tục với Apple".

---

## Sau khi xong

- Anh vào `https://laihoangtuan.com/dang-nhap/` thử: đăng ký 1 email phụ, nhận mail xác nhận, đăng nhập, quên mật khẩu, Google, Apple.
- Trang Admin: `https://app.laihoangtuan.com/admin/` (chỉ tài khoản của anh mở được).
