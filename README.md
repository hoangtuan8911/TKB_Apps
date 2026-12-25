# TKB_Apps

Hub các app dùng trên trình duyệt. Trang chủ là menu, mỗi app một nút. Hiện có một app: **Các khoản chờ thu**.

## Cách mở

- Trên máy: mở file `index.html` bằng trình duyệt (double-click hoặc kéo vào Chrome/Safari).
- Trên GitHub Pages (khi Pages đang bật từ nhánh `main`, thư mục gốc):
  - Menu: https://hoangtuan8911.github.io/TKB_Apps/
  - App chờ thu: https://hoangtuan8911.github.io/TKB_Apps/cho-thu/

Không cần cài thư viện. Không có bước build.

Nút **↻** góc trên bên phải menu và app tải lại trang, lấy bản mới từ mạng. Dữ liệu khoản trong trình duyệt vẫn còn. Dòng **Cập nhật lúc** hiện ngày giờ của bản đang mở, dạng `25/12/2026 08:30`.

## App hiện có

### Menu (`index.html`)

Hiện tiêu đề **TKB_Apps**, nút **↻** góc trên bên phải, dòng **Cập nhật lúc**, và nút **Các khoản chờ thu**. Bấm nút app thì mở `cho-thu/`.

### Các khoản chờ thu (`cho-thu/index.html`)

Theo dõi khoản tiền người khác còn nợ, trên một máy.

- Thêm khoản: tên, người hoặc đơn vị phải trả, số tiền cần thu (số nguyên dương), ngày dự kiến thu, ghi chú (không bắt buộc).
- Số tiền hiện có dấu phẩy phần ngàn, ví dụ `1,500,000`.
- Khoản chưa thu và ngày dự kiến trước hôm nay: nhãn **Quá hạn**, dòng tô nổi. Ngày dự kiến bằng hôm nay thì chưa quá hạn.
- Sửa tên, người trả, số tiền, ghi chú. Đổi ngày dự kiến thì bắt buộc nhập lý do; mỗi lần dời ghi ngày cũ, ngày mới, lý do, thời điểm.
- Tick đã thu: hỏi **số thực thu**, mặc định bằng số cần thu. Thực thu từ 0 đến số cần thu. Thực thu khác số cần thu thì bắt buộc lý do. Có lựa chọn sẵn `thu thiếu`.
- Nếu lý do đúng chữ `thu thiếu` và thực thu nhỏ hơn số cần thu: hỏi có tạo khoản phụ không. Đồng ý thì tạo khoản mới, cùng người trả, tên gốc thêm ` (còn thiếu)`, số tiền bằng phần còn thiếu, chọn lại ngày dự kiến, ghi chú ghi mã khoản gốc.
- Bỏ tick đã thu: khoản về danh sách chờ hoặc quá hạn. Nếu đã sinh khoản phụ chưa thu thì hỏi xác nhận rồi xóa khoản phụ. Nếu khoản phụ đã thu thì không cho bỏ tick.
- Ba tổng: đang chờ (cộng số cần thu của khoản chưa thu), quá hạn (khoản chưa thu đã qua ngày), đã thu trong tháng (cộng số thực thu của khoản có ngày thu thuộc tháng hiện tại).
- Lọc Đang chờ / Quá hạn / Đã thu. Tìm theo tên khoản hoặc tên người trả, không phân biệt hoa thường.
- Xóa khoản: hỏi xác nhận.
- Xuất JSON tải file sao lưu. Nhập JSON hỏi xác nhận rồi thay toàn bộ dữ liệu. File sai thì giữ dữ liệu cũ.
- Nút **Về menu**. Nút **↻** góc trên bên phải tải lại bản mới. **Ctrl+Alt+T** mở popup xem mã nguồn.

## Cấu trúc file

```
TKB_Apps/
├── index.html              ← menu chính. Sửa nút app ở đây.
├── README.md               ← file này
├── cache-bust.js           ← Làm mới + lấy HTML mới từ mạng
├── build-info.json         ← SHA và giờ cập nhật, workflow ghi sau mỗi push main
├── cho-thu/
│   └── index.html          ← toàn bộ app Các khoản chờ thu (HTML + CSS + JS)
└── .github/workflows/
    └── update-build-info.yml
```

Muốn đổi giao diện hoặc luật của app chờ thu: sửa `cho-thu/index.html`. Muốn thêm app mới: tạo thư mục mới có `index.html`, rồi thêm một nút vào `index.html` ở gốc. Nhớ gắn `cache-bust.js`, nút ↻ góc trên bên phải, và dòng Cập nhật lúc giống hai trang hiện có.

## Chỗ lưu dữ liệu

App chờ thu lưu trên trình duyệt, `localStorage`, khóa `tkb_cho_thu_v1`. Tắt trình duyệt rồi mở lại trên cùng máy thì dữ liệu còn. Máy khác hoặc trình duyệt khác không thấy dữ liệu đó. Bấm ↻ không xóa khóa này.

Mỗi khoản gồm: `id`, `name`, `payer`, `amount` (số cần thu), `dueDate`, `note`, `collected`, `collectedDate`, `actualAmount`, `mismatchReason`, `parentId` (nếu là khoản phụ), `postponements` (lịch sử dời ngày).

Sao lưu: nút **Xuất** tải file JSON. **Nhập** đọc lại file đó.

## Lối viết code

- HTML, CSS, JavaScript tĩnh. Không framework, không bundler.
- Mỗi app một thư mục. File chính là `index.html` trong thư mục đó, CSS và JS nằm cùng file.
- Comment ngắn, tiếng Việt, chỉ chỗ dễ nhầm.
- Tên hàm và biến tiếng Anh, ngắn, đúng việc: `formatMoney`, `isOverdue`, `saveItems`.
- Chữ trên giao diện tiếng Việt.
- Logic tính (định dạng tiền, quá hạn, tổng, kiểm tra form) nằm trong hàm, rồi mới vẽ lại danh sách.
- Popup (form, xác nhận, xem code) nằm trong trang, không mở cửa sổ hệ thống.
- Không thêm thư viện nếu trình duyệt đã làm được.

## Logo

Repo hiện chưa có file logo TaKebong (`IMG_6718.png`). App không dùng icon thay thế.
