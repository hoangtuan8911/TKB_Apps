# TKB_Apps

Hub các app dùng trên trình duyệt. Trang chủ là menu, mỗi app một nút. Hiện có năm app: **Các khoản chờ thu**, **Lưu mật khẩu**, **Theo dõi lương**, **Planner** và **Chi phí công tác**. App **Bảng lương** đã xoá ngày 26/12/2026 theo lời Nick (Theo dõi lương thay thế). Dữ liệu nằm trên máy. Menu và từng app đều có **Backup** và **Khôi phục** bằng file JSON.

## Đăng nhập (26/12/2026)

Chỉ khóa **trang chủ**: mở trang chủ mà máy chưa đăng nhập thì chỉ thấy ô Tài khoản, Mật khẩu, nút Đăng nhập (menu, Backup, Khôi phục ẩn). Đăng nhập đúng 1 lần thì máy nhớ (`localStorage` khóa `tkb_login_v1`, chỉ lưu tên và mã băm, không lưu mật khẩu), đi được mọi app; trang chủ có nút **Đăng xuất** và dòng "Đang đăng nhập: …". Mở app lẻ bằng link riêng mà chưa đăng nhập thì app vẫn chạy. Từ 31/12/2026 nút ⌂ luôn hiện và về trang CV https://laihoangtuan.com/ (không còn ẩn khi chưa đăng nhập).

Code ở `auth.js` (gốc repo, mọi trang nạp sau `cache-bust.js`): `window.TKB_AUTH` có `enabled`, `loggedIn`, `login(user, pw)` (PBKDF2-SHA256 bằng Web Crypto), `logout`, `user`; tự ẩn `#btnHome` khi chưa đăng nhập. Tài khoản là chuỗi `ACCOUNT` (`tkb1$tên$số vòng$salt$mã băm`). Để `""` thì không khóa gì. Tạo / đổi mật khẩu: Nick mở `tao-tai-khoan.html` (không có nút trên menu), trang tạo chuỗi ngay trên máy, gửi chuỗi (không gửi mật khẩu) để dán vào `ACCOUNT`. Đổi chuỗi thì mọi máy phải đăng nhập lại.

Đây không phải bảo mật thật: repo công khai nên ai cũng xem được code và chuỗi mã băm; dữ liệu vẫn nằm trong trình duyệt từng máy, đăng nhập không mã hóa thêm. Kho mật khẩu vẫn có mật khẩu chủ riêng.

## Cách mở

- Trên máy: mở file `index.html` bằng trình duyệt (double-click hoặc kéo vào Chrome/Safari).
- Trên GitHub Pages (khi Pages đang bật từ nhánh `main`, thư mục gốc):
  - Menu: https://hoangtuan8911.github.io/TKB_Apps/
  - App chờ thu: https://hoangtuan8911.github.io/TKB_Apps/cho-thu/
  - App lưu mật khẩu: https://hoangtuan8911.github.io/TKB_Apps/luu-mat-khau/
  - App theo dõi lương: https://hoangtuan8911.github.io/TKB_Apps/theo-doi-luong/
  - App Planner: https://hoangtuan8911.github.io/TKB_Apps/planner/
  - App Chi phí công tác: https://hoangtuan8911.github.io/TKB_Apps/chi-phi-cong-tac/

Không cần cài thư viện. Không có bước build.

Mọi trang có thanh trên cùng: nút ngôi nhà **⌂** về trang CV https://laihoangtuan.com/ (trang chủ ghi "⌂ Home"; trang CV có nút Apps để vào lại menu), tiêu đề trang, và nút **↻** tải lại bản mới từ mạng. Dữ liệu trong trình duyệt vẫn còn. Dòng **Cập nhật lúc** hiện ngày giờ của bản đang mở, dạng `25/12/2026 08:30`.

## App hiện có

### Menu (`index.html`)

Thanh trên cùng có nút ngôi nhà, tiêu đề **TKB_Apps**, và nút **↻**. Bên dưới là menu dạng widget (mẫu B anh chọn 31/12/2026): lưới 2 cột, **Theo dõi lương** ô lớn trên cùng (class `big`), rồi Planner, Chi phí công tác, Các khoản chờ thu, Lưu mật khẩu. Mỗi ô có icon emoji, tên và 1 dòng mô tả, nền chuyển màu từ `--app` sang `--app2` theo `id` ô (Chờ thu `#115e59`, Lưu mật khẩu `#3730a3`, Theo dõi lương `#1d4ed8`, Planner `#6d28d9`, Chi phí công tác `#15803d`). Thêm app mới thì thêm 1 thẻ `<a class="app-btn" id="btnTen">` có `<span class="ic">`, `<b>`, `<small>` và một dòng `#btnTen { --app: ...; --app2: ...; }`. Dưới menu là hai nút **Backup**, **Khôi phục** (nút trắng có viền), rồi dòng **Cập nhật lúc**. Trang chủ không có phím xem mã nguồn (bỏ Ctrl+Alt+T ngày 31/12/2026).

**Backup** trên menu tải file `TKB_Apps_backup_DDMMYYYY.json` (ngày trên máy, ví dụ `25122026`). File chứa dữ liệu mọi app đang có trong danh sách `APPS` ở cuối `index.html`. App chờ thu được ghi dạng đọc được như trước. App lưu mật khẩu chỉ được ghi khối đã mã hóa (salt, iv, ciphertext), không có mật khẩu chữ thường. App theo dõi lương được ghi các năm, các tháng đã nhập, tỷ giá USD và công thức thuế, dưới khóa `theo-doi-luong`. App chưa có dữ liệu thì vẫn được ghi chỗ trống.

**Khôi phục** trên menu chỉ nhận file sao lưu cả hub. Chọn file xong, app hỏi xác nhận rồi ghi đè dữ liệu các app có trong file. File cũ chỉ có chờ thu, hoặc chờ thu kèm kho mật khẩu, vẫn khôi phục được như trước. Nếu file có kho mật khẩu đã mã hóa, menu hỏi mật khẩu chủ; đúng thì ghi đè khóa kho, sai hoặc bỏ qua thì kho trên máy giữ nguyên. File của riêng một app, hoặc file sai, thì báo lỗi và giữ nguyên dữ liệu.

Định dạng hub vẫn là `{ app: "TKB_Apps", version: 1, apps: { ... } }`. Có khóa `theo-doi-luong` trong `apps`. File hub cũ không có khóa này vẫn dùng được; file cũ còn khóa `bang-luong` thì menu bỏ qua khóa đó. App chờ thu và kho mật khẩu không đổi cách đọc file của chính chúng.

### Các khoản chờ thu (`cho-thu/index.html`)

Theo dõi khoản tiền người khác còn nợ, trên một máy. Form thêm khoản bắt đầu bằng loại.

| Loại | Trường riêng bắt buộc |
|---|---|
| Claim | Loại con: job, OT, bảo hiểm, hoặc Khác. Chọn Khác thì nhập tên loại con. Người hoặc đơn vị phải trả. |
| Cho mượn | Người mượn |
| Chi trước | Nội dung chi. Người hoặc đơn vị phải trả. |
| Khác | Tên loại nhập tay. Người hoặc đơn vị phải trả. |

Mọi khoản còn có: tên khoản, số tiền cần thu (số nguyên dương), ngày chi, ngày thông báo thu, ngày dự kiến thu, ghi chú (không bắt buộc).

Ngày dự kiến thu mặc định:
- Claim bảo hiểm và Chi trước: ngày thông báo thu + 7 ngày lịch.
- Claim job và Claim OT: ngày thông báo thu + 15 ngày lịch.
- Claim Khác, Cho mượn, Khác: tự chọn ngày.

Ngày dự kiến thu luôn sửa tay được. Sửa khác ngày app vừa tính, hoặc khác ngày đang lưu, thì phải nhập lý do. Đổi ngày thông báo thu hoặc đổi loại thì app tính lại, trừ khi đã sửa tay ngày đó.

- Số tiền hiện có dấu phẩy phần ngàn, ví dụ `1,500,000`.
- Khoản chưa thu và ngày dự kiến trước hôm nay: nhãn **Quá hạn**, dòng tô nổi. Ngày dự kiến bằng hôm nay thì chưa quá hạn.
- Sửa các trường của loại đang chọn. Đổi ngày dự kiến thì bắt buộc nhập lý do; mỗi lần dời ghi ngày cũ, ngày mới, lý do, thời điểm.
- Tick đã thu: hỏi **số thực thu**, mặc định bằng số cần thu. Thực thu từ 0 đến số cần thu. Thực thu khác số cần thu thì bắt buộc lý do. Có lựa chọn sẵn `thu thiếu`.
- Nếu lý do đúng chữ `thu thiếu` và thực thu nhỏ hơn số cần thu: hỏi có tạo khoản phụ không. Đồng ý thì tạo khoản mới, cùng người trả hoặc người mượn, tên gốc thêm ` (còn thiếu)`, số tiền bằng phần còn thiếu, chọn lại ngày dự kiến, ghi chú ghi mã khoản gốc.
- Bỏ tick đã thu: khoản về danh sách chờ hoặc quá hạn. Nếu đã sinh khoản phụ chưa thu thì hỏi xác nhận rồi xóa khoản phụ. Nếu khoản phụ đã thu thì không cho bỏ tick.
- Ba dòng tổng không có khung: **Đang chờ:**, **Quá hạn:**, **Đã thu trong tháng:**. Nhãn bên trái, số tiền bên phải, ba màu khác nhau.
- Nút **+ Thêm** khác màu. Lọc bằng combobox Chưa thu / Đang chờ / Quá hạn / Đã thu / Tất cả. Mở app mặc định là **Chưa thu** (đang chờ và quá hạn), khoản đã thu ẩn đi; chọn Đã thu hoặc Tất cả để xem lại (Claude sửa 25/12/2026). Tìm theo tên khoản hoặc tên người trả / người mượn, không phân biệt hoa thường.
- Xóa khoản: hỏi xác nhận.
- **Backup** tải file `cho-thu_backup_DDMMYYYY.json` chứa mọi khoản đang có trên máy này. Chưa có khoản thì file vẫn tải, danh sách trống.
- **Khôi phục** chỉ nhận file của app này, kể cả file do nút **Xuất** bản trước tải về (`cho-thu-backup.json`, `app` là `cho-thu`). Hỏi xác nhận rồi thay toàn bộ dữ liệu. Hủy thì dữ liệu giữ nguyên. File sao lưu cả hub hoặc file sai thì báo lỗi và giữ dữ liệu cũ. File của Lưu mật khẩu cũng bị từ chối ở đây.
- Khoản lưu từ bản cũ vẫn hiện. Mở sửa thì vào form mới, ô cũ điền sẵn, loại để trống cho đến khi chọn. Lưu lại thì phải đủ trường bắt buộc của loại đã chọn.
- Không có phím xem mã nguồn (bỏ ngày 26/12/2026 theo quy tắc mới của anh).
- Phiên bản: `APP_VERSION` (1.2.4), hiện dưới tên app kèm giờ cập nhật; chạm vào mở "Có gì mới" (`#newsOverlay`). Mỗi lần sửa: tăng số (nhỏ → số cuối, lớn → số giữa) và thêm 1 dòng vào Có gì mới.

### Lưu mật khẩu (`luu-mat-khau/index.html`)

Lưu mật khẩu trên một máy. Dữ liệu chỉ nằm trong `localStorage`, đã mã hóa. Không gửi lên mạng.

Lần đầu mở app: đặt **mật khẩu chủ** và **mật khẩu thứ hai**. Mỗi cái ít nhất 8 ký tự, hai cái phải khác nhau. App báo quên mật khẩu chủ thì không lấy lại được.

Mở lại app: nhập mật khẩu chủ. Sai thì không thấy mục nào. Đúng thì thấy danh sách, giá trị vẫn ẩn (`••••••`).

Mỗi mục có: tên, tên đăng nhập, loại Password hoặc Passcode, giá trị, ghi chú, số ngày đổi (mặc định 90). Xóa phải xác nhận.

Xem giá trị thật: bấm **Xem mật khẩu thật**, nhập mật khẩu thứ hai dùng chung cả kho. Sai thì không hiện. Đúng thì hiện, nút **Copy** dùng được. Giá trị ẩn lại khi rời mục hoặc sau 30 giây. Chưa nhập đúng mật khẩu thứ hai thì không copy được giá trị thật.

**Gợi ý**: loại Password dài 8 đến 64, mặc định 16, luôn có chữ hoa, chữ thường, số và ký tự đặc biệt. Loại Passcode chỉ chữ số, độ dài chọn được, mặc định 6.

Mục quá số ngày đổi bị tô nổi trên danh sách. Đổi giá trị thì tính lại từ ngày đổi.

**Backup** tải `luu-mat-khau_backup_DDMMYYYY.json`. File chỉ chứa khối mã hóa, không có mật khẩu chữ thường. **Khôi phục** hỏi mật khẩu chủ, rồi hỏi xác nhận, rồi ghi đè. File sai hoặc sai mật khẩu chủ thì dữ liệu giữ nguyên. Hủy khôi phục hoặc hủy xóa thì dữ liệu giữ nguyên. Có thể khôi phục từ màn tạo kho hoặc màn khóa, không cần mở kho trước.

Không có phím xem mã nguồn (bỏ ngày 26/12/2026). Không có nút Hướng dẫn.

Phiên bản: `APP_VERSION` (1.0.3), hiện dưới tên app kèm giờ cập nhật; chạm vào mở "Có gì mới" (`#newsOverlay`). Mỗi lần sửa: tăng số và thêm 1 dòng vào Có gì mới.

### Theo dõi lương (`theo-doi-luong/index.html`)

Ban đầu copy từ app Bảng lương (Claude làm 25/12/2026; Bảng lương đã xoá 26/12/2026), đổi cách nhập cho dễ dùng trên điện thoại. Dữ liệu khóa `tkb_theo_doi_luong_v1`, `app` là `theo-doi-luong`. **Xuất Excel** tải `theo-doi-luong_<năm>.xlsx`, tên sheet = năm lương + 1. **Backup** tải `theo-doi-luong_backup_DDMMYYYY.json`, **Khôi phục** chỉ nhận file của app này. Sau thuế = trước thuế − thuế − BHXH − BHYT − BHTN − điều chỉnh bảo hiểm − công đoàn − điều chỉnh công đoàn − ba dòng khấu trừ khác. Màu xanh dương, có logo TaKebong (`theo-doi-luong/logo.png`) trên thanh trên cùng và làm icon, có nút **Hướng dẫn**.

Cửa sổ nhập và các phần khác:

- Mọi ô là ô nhập mở sẵn. Gõ là tự lưu, tự chèn dấu phẩy phần nghìn. Phím Enter / **Tiếp** sang ô dưới.
- Phiếu tháng hiện đủ các dòng theo thứ tự của bảng. Người phụ thuộc, Giảm trừ gia cảnh, Lương, và dòng có số ở tháng này hoặc tháng trước có ô nhập sẵn (`isRowShown`, `COMMON_KEYS`). Dòng khác thu thành vạch mảnh `.thin-row`, chạm vào thì mở ô nhập.
- Thanh nút trên cùng cửa sổ: **±** đổi dấu (bàn phím số iPhone không có dấu trừ), **000**, **↓ Các tháng sau** (chép số ô đang chọn sang mọi tháng sau, `applyLaterMonths`), **Tiếp**, **Chép tháng trước** (chép `FILL_FORWARD` vào ô trống, `copyPrevMonth`). Thanh này chặn `pointerdown` để bàn phím không đóng.
- Bỏ nút Áp dụng / Bỏ qua tháng sau trên từng ô. Nút **Xong** đóng cửa sổ.
- Tháng đã có Lương: chạm số tháng mở **chế độ xem** (`viewHtml`): tổng trước thuế, thuế TNCN, thực nhận ở trên cùng, rồi các dòng có số theo nhóm; nút **Sửa** về phiếu nhập. Chạm thẳng một ô trong bảng thì vào phiếu nhập luôn.

**Cài đặt thuế** (nút ⚙ Cài đặt, Claude thêm 25/12/2026): lưu trong `taxRules` của dữ liệu app, đi cùng Backup.

- `taxRules.monthly`: công thức tháng (tạm tính), mỗi bộ `{ from: "YYYY-MM", self, dep, bhxh, bhyt, bhtn, brackets }`. Tháng dùng bộ có `from` gần nhất không sau tháng đó (`monthRule`). `brackets` là `[{ upTo, rate }]`, bậc cuối `upTo: null`.
- `taxRules.yearly`: công thức năm (quyết toán), mỗi bộ `{ year, self, dep, auto, brackets }`, áp cả năm 1/1–31/12 từ `year` đến bộ sau (`yearRule`). `auto: true` thì biểu năm = biểu tháng của tháng 12 × 12 (`yearBrackets`).
- `dependents`: người phụ thuộc khai trong Cài đặt, tối đa 3, mỗi người `{ name, from: "YYYY-MM", to: "YYYY-MM" | null }` (`null` = vẫn còn). Có khai thì quyết toán năm dùng `depMonths(year)` = tổng số tháng của từng người trong năm, kể cả tháng phiếu chưa nhập; không khai thì cộng `nguoiPhuThuoc` các tháng như cũ (`yearTotals().nptYear`). Ô `nguoiPhuThuoc` trong phiếu tháng vẫn chỉ dùng cho thuế tạm tính tháng. Cột năm của dòng Người phụ thuộc trong bảng, Excel, PDF lấy `nptYear`. Nằm trong dữ liệu app nên đi theo Backup.
- Mặc định từ 01/2026: biểu 5 bậc (Điều 9 Luật Thuế TNCN 109/2025/QH15, phần tiền lương áp dụng từ kỳ tính thuế 2026), giảm trừ 15,500,000 / 6,200,000 (Nghị quyết 110/2025/UBTVQH15), BH 8 / 1.5 / 1%.
- `calcMonth(v, rule)` tính một tháng; giảm trừ bản thân chỉ tính tháng có Lương. `yearTotals(year, yearData)`: thuế năm trên tổng thu nhập cả năm, giảm trừ bản thân năm = mức năm × số tháng có Lương, người phụ thuộc = tổng số theo tháng × mức năm, bảo hiểm = tổng bảo hiểm các tháng. Refund = tổng thuế tạm tính 12 tháng − thuế năm. `progressiveTax` tính lũy tiến từng phần.
- Bỏ dòng nhập Giảm trừ gia cảnh. Khóa `giamTruGiaCanh` vẫn có trong mỗi tháng (luôn trống ở dữ liệu mới) để file sao lưu cũ vẫn khôi phục được; số cũ trong khóa này không còn được dùng. Mở app hoặc đổi công thức: tháng đã xác nhận mà số tính ra nay khác số thực nhận đã lưu thì bỏ xác nhận (`recheckConfirmed`).
- Xuất Excel: công thức bảo hiểm, người phụ thuộc, thuế mỗi cột tháng lấy theo công thức tháng đó; cột năm theo công thức năm; dòng 34 là Giảm trừ bản thân.

**Nhập từ PDF**: chọn một hoặc nhiều file phiếu lương PDF. Nhiều file (`nextPdf`, `showBatchPreview`): đọc lần lượt, dùng mật khẩu đã lưu hoặc vừa gõ, file mở không được thì hỏi riêng (Hủy là bỏ qua file đó); một bảng chung mỗi tháng một dòng (thực nhận phiếu, app tính, xanh khớp / đỏ lệch, "sẽ thay" nếu tháng đã có Lương); hai file cùng tháng lấy file chọn sau; **Điền tất cả** điền mọi tháng (`applyPdfResult`). File có mật khẩu thì app hỏi mật khẩu; ô "Nhớ mật khẩu trên máy này" (mặc định bật) lưu mật khẩu dạng chữ thường vào `localStorage` khóa riêng `tkb_theo_doi_luong_pdf_pw`, không nằm trong dữ liệu app nên không vào Backup app hay Backup hub. Mật khẩu đã lưu sai thì hỏi lại. Xóa bằng nút **Quên mật khẩu đã lưu** trong Cài đặt (Nick chọn lưu sau khi nghe rủi ro, 25/12/2026). App đọc chữ ngay trên máy bằng pdf.js 3.11.174 bản legacy, để sẵn trong `theo-doi-luong/pdfjs/` (Apache-2.0, chỉ tải khi bấm nút). Ghép chữ theo dòng: nửa trái là nhãn, nửa phải là số (`readPdfLines`). `parsePayslip` lấy tháng/năm từ `Payroll cycle`, `Number of dependents`, rồi các dòng từ mục `I/TAXABLE PAYMENTS` đến `Paid to Employee Account`; tên, mã nhân viên, ngân hàng không đọc vào. Nhãn → dòng app nằm ở `PDF_MAP`; nhãn có số mà không có trong `PDF_MAP` thì liệt kê là "chưa khớp", không điền. `PDF_CHECKS` so Total Taxable, BHXH/BHYT/BHTN, thuế, Paid to Employee Account với số app tính; lệch tô đỏ. Ô trống hoặc 0 trên phiếu → để trống. Bấm **Điền vào app** thì thay số các dòng có trên phiếu của tháng đó, lấy `Paid to Employee Account` làm số thực nhận (`actual`); khớp số app tính thì tháng tự xác nhận (xanh lá), lệch thì tháng đỏ. Tháng chưa có Lương: chạm số tháng hiện lựa chọn **Nhập từ PDF** / **Nhập tay**; phiếu khác tháng đã chọn thì xem trước có cảnh báo. PDF là ảnh scan (không có chữ) thì không đọc được.

Nút **Chia sẻ** gửi link `theo-doi-luong/` (không kèm dữ liệu, bỏ `?v=`): có `navigator.share` thì mở bảng chia sẻ hệ thống, không có thì copy link.

Không có phím xem mã nguồn (bỏ ở 1.12.2 theo quy tắc mới của anh).

**Giao diện trên cùng**: header có nút ⌂, logo, tên app, dòng nhỏ `v<APP_VERSION> · cập nhật <giờ>` (giờ lấy từ dòng `buildInfo` do GitHub Actions ghi), nút **☰** và ↻. Nút ☰ mở menu thả xuống (`appMenu`) gồm Hướng dẫn, Cài đặt, Chia sẻ, Tạo năm sau, Xuất Excel, Xuất PDF, Backup, Khôi phục; chọn mục hoặc chạm ra ngoài thì đóng. Nút **Nhập từ PDF** nằm ngay sau ô tháng 12 trong hàng tháng (`#monthStrip` dùng `display: contents` nên nút nằm cùng hàng).

**Phiên bản** (`APP_VERSION` trong `index.html`): sửa nhỏ tăng số cuối, tính năng lớn tăng số giữa (Nick chốt 25/12/2026, đếm lại từ bản đầu).

- 1.0.0 (dc2b2a6): app mới, phiếu nhập dễ dùng trên điện thoại
- 1.0.1 (a926afe): dòng trống thu thành vạch mảnh
- 1.1.0 (759e0fb): Nhập từ PDF
- 1.2.0 (3fae320): Cài đặt thuế TNCN
- 1.2.1 (8c4140c): thẻ công thức năm hiện đủ bậc
- 1.3.0 (b2d7826): chế độ xem tháng, nút Sửa
- 1.4.0 (71080b5): nhớ mật khẩu PDF trên máy
- 1.5.0 (5278921): Nhập từ PDF / Nhập tay, điền PDF tự xác nhận
- 1.6.0 (6f2b4f4): nút Chia sẻ
- 1.7.0 (eb52f7b): nhập nhiều file PDF
- 1.7.1 (b622cce): ô Tỷ giá chèn dấu phẩy khi gõ
- 1.8.0 (3bf4d06): menu ☰, header cao hơn có phiên bản và giờ cập nhật, Nhập từ PDF sau tháng 12
- 1.8.1 (c557724): ẩn bảng chi tiết các tháng ở trang chính (`.table-wrap` có class `hidden`, bảng vẫn vẽ trong DOM); xem/sửa qua ô tháng. Mất cách chạm tên dòng để nhập cả 12 tháng (`openRowEdit` còn trong code, không còn chỗ bấm)
- 1.9.0 (a8d081b): Xuất PDF qua hộp in (không chạy khi mở từ màn hình chính)
- 1.10.0 (059ddcd): Xuất PDF tạo file PDF chữ thật bằng jsPDF + font TKB Sans, lưu qua bảng Chia sẻ; số tháng không bị cắt; USD trên thẻ dạng $ làm tròn lên
- 1.10.1 (79af634): Nhập từ PDF: nhãn bị xuống dòng ở dấu gạch nối (vd "Gross Non- Taxable OT Payment") giờ khớp dòng OT không chịu thuế (`normLabel` bỏ khoảng trắng quanh dấu gạch)
- 1.10.2 (eed0b57): bỏ chữ nhắc app Bảng lương trong Hướng dẫn (Bảng lương đã xoá)
- 1.11.0: nạp `auth.js`: chưa đăng nhập thì ẩn nút ⌂
- 1.12.0: Cài đặt có mục Người phụ thuộc (tối đa 3, tháng bắt đầu, đến tháng không bắt buộc); quyết toán năm tính số tháng NPT theo mục này
- 1.12.1: đổi chỗ nút ↻ và ☰ (☰ ngoài cùng bên phải); mục Người phụ thuộc trong Cài đặt mặc định chỉ xem, nút Sửa/Xong (`depEditing`); thêm mục "Có gì mới" trong menu (`#newsOverlay`, cập nhật mỗi lần tăng version)
- 1.12.2: bỏ phím Ctrl+Alt+T và popup xem mã nguồn
- 1.12.3: Nhập từ PDF: nhãn "Service allowance" → Phụ cấp công việc (chịu thuế); nhiều nhãn cùng 1 dòng thì cộng dồn. Gross Bonus (13th Salary) và Deduction (quỹ phòng chống thiên tai) anh chọn tự điền tay, app vẫn báo "chưa khớp" cho 2 nhãn này.
- 1.13.0: Nhập từ PDF: khoản chưa khớp có ô chọn dòng (`pickOptions`), chỉ dòng cùng nhóm theo mục I–IV trên phiếu (`parsePayslip` ghi `group`), không đọc được mục thì hiện mọi nhóm. Lựa chọn nhớ trong `store.slipMap` ("nhãn|nhóm" → key, đi theo Backup), chọn "Không điền" + tick Nhớ thì bỏ nhớ. Số chọn cộng vào số phiếu của dòng đó (`pdfValues`). Nhập nhiều file thì chỉ dùng lựa chọn đã nhớ.
- Đã chốt với anh (25/12): số USD ở bảng Tổng năm trong app giữ 2 số lẻ; chỉ file PDF ghi $ và làm tròn lên. Không hỏi lại.

**Xuất PDF** (`exportPdf`, `loadJsPdf`, `buildPrintRows`, `buildPdfDoc`, `savePdfFile`): tạo file PDF chữ thật ngay trên máy bằng jsPDF 4.2.1 (MIT), để sẵn trong `theo-doi-luong/jspdf/` cùng font **TKB Sans** (bản cắt gọn chỉ Latin + tiếng Việt của Liberation Sans 2.1.5, đổi tên theo yêu cầu OFL; `OFL.txt`, `README.txt`). Chỉ tải khi bấm nút, thêm khoảng 520 KB (jsPDF 420 KB + 2 font ~50 KB). Không dùng hộp in nữa (1.9.0 dùng `window.print()`, không chạy khi mở app từ biểu tượng màn hình chính iPhone). File `Theo_doi_luong_<năm>.pdf` mở bảng Chia sẻ (`navigator.share` với file) để lưu vào Tệp; Safari đòi người dùng vừa chạm, nếu báo `NotAllowedError` thì app hỏi "File PDF đã sẵn sàng", bấm Đồng ý là mở lại bảng Chia sẻ; máy không có chia sẻ file thì tải xuống. A4 ngang 1 trang (lề 8mm): dải header (logo, "Bảng theo dõi lương năm …", ngày giờ xuất, tỷ giá, phiên bản); 6 thẻ tóm tắt (trước thuế, thuế cả năm, sau thuế, refund (âm thì đỏ, ghi "phải nộp thêm"), trung bình tháng trước thuế, trung bình tháng sau thuế; hai thẻ trung bình kèm USD dạng `$1,742`, làm tròn lên số nguyên theo ý Nick), lấy cùng `yearTotals` với cột "Tổng cả năm" và khung Tổng năm của app; bảng 12 tháng + Tổng + Tổng cả năm (Nick bỏ cột Refund / TB tháng / USD). Dòng nào cả năm không có số thì bỏ. Màu theo sheet 2028 trong file Excel lương của Nick: tiêu đề `#5b9bd5` chữ trắng; chịu thuế `#d9e1f2`, không chịu thuế `#92d050`, giảm trừ / khấu trừ cá nhân `#fff2cc`, khấu trừ khác `#e2efda`, tô xen kẽ; thuế đỏ, sau thuế xanh lá, số âm đỏ, tháng lệch thực nhận tô đỏ ở tiêu đề. Cột: nhóm 18mm, tên dòng 34mm, Tổng / Tổng cả năm 21mm, 12 tháng chia phần còn lại. Cỡ chữ tự co theo chiều cao dòng (tối đa 7.5pt) và theo số dài nhất của cột tháng / cột tổng nên số không bị cắt (đã thử số 14 chữ số, đủ 38 dòng vẫn 1 trang); tên dòng dài thu nhỏ tới 80% rồi mới cắt "…".

> Bàn giao cho Cursor: thư mục `theo-doi-luong/` do Claude viết. Trong `index.html`, `emptyBangLuong(appId)` và `validBangLuong(data, appId)` (giữ tên cũ) dựng / kiểm tra dữ liệu Theo dõi lương, `appId` bắt buộc. Thư mục `bang-luong/` đã xoá 26/12/2026 theo lời Nick; lấy lại từ lịch sử git nếu cần.

### Planner (`planner/index.html`) — 1.4.7, 31/12/2026

Việc cần làm theo ngày, xem theo tuần (Thứ 2 → CN), dùng chung trên iPhone và máy tính. Nick chọn mẫu B: máy tính và iPhone cùng là danh sách dọc theo ngày (rộng tối đa 720px). Thanh trên màu tím `#6d28d9`, có nút **?** (Hướng dẫn), **↻**, **⌂**, dòng phiên bản bấm ra **Có gì mới**. Không logo (Nick để sau).

- **Đăng nhập:** email + mật khẩu tài khoản Supabase của app Thu Chi (khác đăng nhập trang chủ). Phiên ở `localStorage` khóa `tkb_planner_session` (access/refresh token), tự làm mới token. Đăng xuất xoá phiên và dữ liệu trên máy; còn việc chưa gửi thì chặn đăng xuất.
- **Dữ liệu:** Supabase project `tkb_app_data` (chung với Thu Chi), bảng `public.planner_tasks` (`id` uuid do máy tạo, `user_id` mặc định `auth.uid()`, `title`, `due` date hoặc null, `due_time` giờ hoặc null (chỉ có khi có `due`), `priority` 1 Cao / 2 Vừa / 3 Thấp, `note`, `subtasks` jsonb `[{id,title,done}]` tối đa 20, `done`, `done_at`, `deleted`, `created_at`, `updated_at`). RLS: mỗi tài khoản chỉ select/insert/update dòng của mình; không cấp delete, xoá = `deleted: true` để máy kia cũng biết. `anon` không có quyền. Trong code chỉ có khoá publishable (được công khai); không bao giờ đưa khoá secret / service_role vào repo.
- **Đồng bộ:** gọi thẳng API Supabase bằng `fetch` (không thư viện). Mỗi thay đổi lưu ngay vào `localStorage` khóa `tkb_planner_v1` (`{ tasks, pending }`, `pending` là id chờ gửi), rồi `sync()`: tải hết dòng về → `PL.mergeTasks` (mỗi việc giữ bản có `updated_at` mới nhất) → upsert các việc trong hàng chờ (`Prefer: resolution=merge-duplicates`). Đồng bộ khi mở app, quay lại tab, có mạng lại, và 0,6 giây sau mỗi lần sửa. Lỗi mạng thì dòng đỏ "Chưa đồng bộ (n)".
- **Màn hình:** thanh **tiến độ hôm nay** (`PL.todayProgress`) → ô **thêm nhanh** (việc hôm nay, Vừa, không giờ) → khung **Quá hạn** (đỏ; việc chưa xong có hạn trước hôm nay, hoặc hạn hôm nay có giờ đã qua; ghi "trễ N ngày" / "trễ X giờ Y phút"; nút **Chuyển hết sang hôm nay** dời về hôm nay và bỏ giờ, có hỏi) → 7 ngày (hôm nay viền tím) hoặc **lịch tháng** (nút Tuần/Tháng; ô ghi số việc chưa xong, đỏ khi có việc trễ; bấm ô → việc ngày đó hiện bên dưới) → khung **Không có hạn**. Trong ngày: chưa xong trước; có giờ (sớm → muộn) trước không giờ; rồi Cao → Thấp; rồi giờ tạo. Chạm ô vuông = tick xong; chạm tên = sửa (giờ, việc con, nút Xoá có hỏi). App vẽ lại mỗi phút để việc qua giờ tự lên Quá hạn. Giờ tải về dạng `10:00:00` được `PL.normTask` đổi thành `10:00`.
- **Code:** hàm thuần ở `<script id="logic">` (đối tượng `PL`: `weekStart`, `weekDays`, `isOverdue`, `sortTasks`, `groupWeek`, `validateTask`, `mergeTasks`, ...). Test: `node planner/test/logic.test.mjs` (20 test, không cần cài gì).
- **Cuối tuần, ngày lễ (1.2.0):** Thứ 7 nền xanh nhạt, CN nền đỏ nhạt (`PL.weekendOf`), ngày lễ nền cam + biểu tượng + tên (`PL.holidaysOn`). Lễ dương lịch ở `SOLAR_HOL`, lễ âm lịch ở `LUNAR_HOL` (bỏ qua tháng nhuận), Giao thừa = ngày cuối tháng Chạp. Âm lịch: `PL.solarToLunar` (thuật toán Hồ Ngọc Đức, múi giờ +7; đã đối chiếu từng ngày 2026–2030 với bản Python). `off: true` = ngày nghỉ cố định theo Điều 112 Bộ luật Lao động 2019 (1/1, mùng 1–3 Tết, Giỗ Tổ 10/3 âm, 30/4, 1/5, 2/9), hiện nhãn "Nghỉ"; nghỉ thêm / nghỉ bù do Nhà nước công bố từng năm nên không có. Nick bỏ dòng báo trước ngày lễ.
- **Ngày âm, ngày nghỉ (1.3.0):** ô tháng có chữ âm nhỏ (`PL.lunarLabel`: ngày 1 dương hoặc mùng 1 âm ghi cả tháng, tháng nhuận thêm "n"), xem tuần ghi "· d/m âm". Nút **Âm lịch** trên thanh trên cùng bật/tắt, mỗi máy nhớ riêng (`localStorage` khóa `tkb_planner_lunar`, "0" = tắt). Nút **🏖️ Ngày nghỉ** cuối trang: Nick tự thêm ngày nghỉ công ty (tên, từ – đến, tối đa 60 ngày), lưu bảng Supabase `public.planner_days_off` (`id`, `user_id`, `name`, `start_date`, `end_date`, `deleted`, `created_at`, `updated_at`; RLS và quyền như `planner_tasks`), đồng bộ cùng `sync()` (`syncTable` dùng chung cho 2 bảng). Ngày trong khoảng: nền đỏ nhạt, nhãn "🏖️ tên · Nghỉ". `localStorage` `tkb_planner_v1` thêm `offs`, `pendingOffs`. Giao diện và đồng bộ ở script thứ hai.
- **Bỏ ngày trùng, nghỉ bù (1.3.1):** thêm khoảng ngày nghỉ (từ ≠ đến) thì `PL.splitDayOff` bỏ ngày đã nghỉ sẵn (ngày nghỉ đã nhập, lễ nghỉ, ngày bù, Thứ 7, CN), phần còn lại tách thành từng đoạn liền nhau, mỗi đoạn 1 dòng cùng tên; báo "Đã bỏ N ngày trùng: …"; cả khoảng trùng thì báo lỗi, không thêm. Thêm 1 ngày (từ = đến) thì luôn thêm. `PL.holidaysOn` tự tính nghỉ bù: lễ nghỉ (`off`) rơi vào T7/CN → ngày đi làm kế tiếp (không T7/CN, không lễ nghỉ) có mục `bu: true` "Nghỉ bù lễ …"; nhiều lễ dồn cuối tuần thì bù nối tiếp; ngày nghỉ Nick tự thêm không làm dời ngày bù (Nick chọn). Lễ gốc ở `baseHolidays`.
- **Nhớ chế độ xem (1.3.2):** chế độ Tuần/Tháng lưu ở `localStorage` khóa `tkb_planner_view` ("week" | "month"), mỗi máy nhớ riêng (Nick chọn); mở app vẫn về hôm nay.
- **Bố cục 1.4.0 (Nick chọn trộn mẫu A + B):** thanh trên chỉ còn ⌂, tên + dòng phiên bản (`v1.4.0 · ngày giờ cập nhật`, chạm mở Có gì mới), ?, ↻. Hàng ◀ nhãn ▶ Hôm nay; khung tiến độ chứa ô thêm nhanh. Thanh dưới cố định (`.tabbar`, trong `#mainView`): Tuần, Tháng, ＋ Thêm việc, Ngày nghỉ, Khác (`#moreOverlay`: bật/tắt ngày âm `#btnLunar`, Sự kiện, Có gì mới, tài khoản + Đăng xuất). `#buildInfo` vẫn giữ (workflow ghi giờ vào đó) nhưng ẩn bằng CSS. Ô tháng cao cố định 56px: số ngày, hàng icon (lễ + sự kiện), số việc góc trái dưới, ngày âm góc phải dưới.
- **Sự kiện (1.4.0):** bảng Supabase `public.planner_events` (`id`, `user_id`, `name`, `kind` birthday|anniv|other, `cal` solar|lunar, `month`, `day`, `year` null được, `yearly`, `note`, `deleted`, `created_at`, `updated_at`; RLS và quyền như `planner_tasks`; ràng buộc: 1 lần phải có năm, âm tối đa ngày 30). `PL.validateEvent`, `PL.eventsOn` (âm bỏ tháng nhuận, ngày 30 thiếu thì hiện 29; dương 29/2 năm thường hiện 28/2; năm gốc → "N tuổi"/"N năm", trước năm gốc không hiện). Đồng bộ trong `sync()` (bảng thứ 3), `localStorage` thêm `events`, `pendingEvents`.
- **Ngày đặc biệt (1.4.1, Nick chọn cách 2):** nút thanh dưới `#btnDaysOff` = "🎉 Ngày đặc biệt", mở `#offOverlay`: 1 danh sách chung ngày nghỉ + sự kiện (sắp tới trước theo `PL.nextEventDate`, đã qua xếp sau) và 1 form `#offForm` có ô Loại (`#fldSpKind`: off / birthday / anniv / other); chọn Ngày nghỉ hiện `#offFields`, loại khác hiện `#evFields`. Ngày mặc định = ngày đang chọn ở lịch tháng (xem tuần: hôm nay nếu trong tuần, không thì Thứ 2). Đổi Từ ngày thì Đến ngày theo (trừ khi Đến ngày đã chỉnh riêng và vẫn sau Từ ngày). Bỏ mục Sự kiện trong ☰ Khác.
- **Các sự kiện (1.4.2):** khung thêm Ngày đặc biệt không còn danh sách. ☰ Khác → 📋 Các sự kiện (`#listOverlay`, `#spList`): `PL.listSpecial(offs, events, hôm nay, 365)` — lọc Ngày nghỉ (lễ nghỉ có sẵn + nghỉ bù + ngày nghỉ Nick thêm) / Sự kiện (sự kiện Nick thêm + lễ không nghỉ có sẵn), xếp theo ngày, mục "Có sẵn" chỉ xem; nhóm "Đã qua" cho ngày nghỉ đã qua và sự kiện 1 lần đã qua. Chạm sự kiện để sửa (sửa xong quay về danh sách), ✕ để xoá. `html, body { touch-action: manipulation }` chặn bấm đúp phóng to.
- **Biểu tượng (1.4.3):** cột `icon` (text ≤16, mặc định '') thêm vào `planner_days_off` và `planner_events`. `PL.ICON_GROUPS` (40 emoji, 4 nhóm), `PL.defaultIcon(kind)` (🏖️ / 🎂 / 💍 / ⭐); icon trống = theo loại. Form Ngày đặc biệt có `#btnIcon` + `#iconGrid`; chưa chọn thì icon theo loại, đã chọn thì giữ khi đổi loại. Ô tháng có icon ngày nghỉ Nick thêm.
- **Đêm giao thừa (1.4.4–1.4.5):** cả 2 Tết ghi "Đêm giao thừa" (Nick chốt). 31/12 dương: 🥂, chỉ là sự kiện. Ngày cuối tháng Chạp: 🎆, `off: true` (Nick: Tết luôn nghỉ giao thừa + mùng 1–3), nên có nghỉ bù khi rơi T7/CN và bị bỏ khi thêm khoảng ngày nghỉ.
- **Sửa ngày nghỉ (1.4.6):** trong Các sự kiện, dòng ngày nghỉ Nick thêm có `data-offedit` → `fillOffEdit(o)` (tên, từ/đến, icon; khoá loại sự kiện). Lưu sửa: `splitDayOff` với các ngày nghỉ khác (bỏ chính nó), đoạn đầu ghi vào bản cũ, đoạn sau thành bản mới cùng tên/icon; sửa xong quay về danh sách.
- **Chạm nhãn (1.4.7):** nhãn ngày nghỉ/sự kiện của Nick ở khung ngày (xem tuần và tháng) có `data-tagoff` / `data-tagev`, chạm → mở khung sửa (`editFromTag`, lưu/huỷ thì đóng khung). Khung sửa có nút Xoá `#btnSpDelete`. Nhãn lễ có sẵn không chạm được.
- **Ngoài phạm vi (tới 1.1.0):** nhắc giờ, thói quen, mục tiêu, việc lặp lại, thống kê, kéo thả, nhãn, xuất file, Backup hub (dữ liệu nằm trên Supabase nên Planner không có trong `APPS`).

### Chi phí công tác (`chi-phi-cong-tac/index.html`) — 1.0.0, 31/12/2026

Ghi chi phí chuyến công tác nhiều người, chia tiền, ai trả ai. Làm lại từ trang "Chi phí công tác" cũ trên Claude (trang cũ giữ nguyên làm bản lưu). Nick chọn bố cục 2 (tổng kết trên cùng, thanh dưới có nút ＋), màu xanh lá `#15803d`, không logo, chỉ nhập số đầy đủ (không gõ tắt 60/60k), có gợi ý tên khoản.

- **Đăng nhập, đồng bộ:** như Planner (tài khoản Thu Chi, fetch thẳng API Supabase, không thư viện). Phiên ở `localStorage` khóa `tkb_ctac_session`; dữ liệu máy ở `tkb_ctac_v1` (`{ books, items, pendBooks, pendItems }`); bảng đang chọn ở `tkb_ctac_cur` (mỗi máy nhớ riêng). Đồng bộ khi mở app, quay lại tab, có mạng lại, 0,6 giây sau mỗi lần sửa; gửi bảng trước rồi mới gửi khoản.
- **Dữ liệu:** Supabase `tkb_app_data`, bảng `public.trip_books` (`id`, `user_id` mặc định `auth.uid()`, `name`, `people` jsonb `[{name,color}]` 1–20 người, `default_payer`, `deleted`, `created_at`, `updated_at`) và `public.trip_items` (`id`, `user_id`, `book_id`, `kind` expense|transfer, `date`, `title`, `amount` numeric(15,2) > 0, `payer`, `split` jsonb mảng tên, `from_person`, `to_person`, `ord`, `deleted`, `created_at`, `updated_at`). RLS và quyền như `planner_tasks` (select/insert/update của mình, không delete, xoá mềm). Không có trong `APPS` của Backup hub.
- **Màn hình:** chọn bảng + ＋ Bảng → khung xanh tổng kết (tổng chi, số ngày, số khoản, mỗi người đã chi và Trả/Nhận, dòng đỏ "A trả B") → danh sách theo ngày (mới nhất trên), chạm khoản để sửa/xoá, ▲▼ đổi thứ tự trong ngày. Thanh dưới: 📋 Khoản chi (lên đầu trang), ⚖️ Tổng kết (bảng phải chịu / đã chi / chênh lệch, đã chuyển khoản, còn phải thanh toán), ＋ Thêm khoản, 💸 Chuyển tiền (ẩn khi bảng 1 người), ☰ Khác (đổi tên bảng, thêm người, màu từng người, xuất PDF, Có gì mới, xoá bảng, đăng xuất).
- **Ô số tiền:** `CT.formatInput` chèn phẩy phần nghìn khi gõ, giữ 1 dấu chấm, tối đa 2 số lẻ; `CT.caretPos` giữ con trỏ. Hiển thị `CT.money` làm tròn tới đồng.
- **Gợi ý tên khoản:** `CT.suggest` lấy tên các khoản đã nhập (mọi bảng), khớp đầu từ không phân biệt dấu, hay dùng trước, tối đa 6.
- **PDF:** vẽ từng trang A4 bằng canvas rồi ghép file PDF trong trình duyệt (cách của trang cũ, không reportlab vì là app web), tải bằng `<a download>`.
- **Code:** hàm thuần ở `<script id="logic">` (đối tượng `CT`: `calc`, `settle`, `groupByDay`, `moveItem`, `suggest`, `validate*`, `merge`...). Test: `node chi-phi-cong-tac/test/logic.test.mjs` (16 test, không cần cài gì).
- **Dữ liệu cũ:** 31/12/2026 đã chép 2 bảng ("Công tác Nick & Robert" 31 khoản, tổng 1,744,000; "Công tác Hà Nội" chưa có khoản) vào tài khoản của Nick; tên người chi viết thường đã sửa đúng tên.

## Thu Chi Gia Đình (thu-chi-src → thu-chi)

- Chuyển từ repo riêng `ThuChiGiaDinh` vào đây ngày 31/12/2026 (Nick chọn). Địa chỉ mới: https://app.laihoangtuan.com/thu-chi/ . Repo cũ giữ để tham khảo; trang cũ chỉ đổi sang tự chuyển sau khi Nick thử bản mới thấy đủ dữ liệu.
- Sửa code ở `thu-chi-src/` (đọc `thu-chi-src/README.md`: định dạng tiền kiểu Việt 168.000, đánh số phiên bản ở `src/releases.ts` + `package.json`). Đẩy lên main → workflow `.github/workflows/build-thu-chi.yml` chạy `npm test`, `npm run build`, chép `dist/` vào `thu-chi/` và tự commit. Không sửa tay `thu-chi/`.
- Dữ liệu: lưu trên máy (localStorage theo địa chỉ) và đồng bộ bảng Supabase `books` khi đăng nhập Mây. Đổi địa chỉ nên máy nào cũng phải đăng nhập Mây lại để tải sổ về.
- Thu Chi có Sao lưu/Khôi phục riêng, không nằm trong Backup của trang chủ.

## Cấu trúc file

```
TKB_Apps/
├── index.html              ← menu chính. Sửa nút app ở đây.
├── README.md               ← file này
├── cache-bust.js           ← Làm mới + lấy HTML mới từ mạng
├── auth.js                 ← đăng nhập trang chủ (chuỗi ACCOUNT)
├── tao-tai-khoan.html      ← trang tạo chuỗi tài khoản (không có trên menu)
├── build-info.json         ← SHA và giờ cập nhật, workflow ghi sau mỗi push main
├── cho-thu/
│   └── index.html          ← toàn bộ app Các khoản chờ thu (HTML + CSS + JS)
├── luu-mat-khau/
│   └── index.html          ← toàn bộ app Lưu mật khẩu (HTML + CSS + JS)
├── planner/
│   ├── index.html          ← app Planner (HTML + CSS + JS, đồng bộ Supabase)
│   └── test/logic.test.mjs ← test hàm thuần (node)
├── chi-phi-cong-tac/
│   ├── index.html          ← app Chi phí công tác (HTML + CSS + JS, đồng bộ Supabase)
│   └── test/logic.test.mjs ← test hàm thuần (node)
├── thu-chi-src/            ← code Thu Chi Gia Đình (React/Vite/TS), chuyển từ repo ThuChiGiaDinh 31/12/2026
├── thu-chi/                ← bản build của thu-chi-src (workflow build-thu-chi tự ghi, KHÔNG sửa tay)
├── theo-doi-luong/
│   ├── index.html          ← app Theo dõi lương (HTML + CSS + JS)
│   ├── logo.png            ← logo TaKebong 192×192
│   ├── pdfjs/              ← pdf.js legacy (pdf.min.js, pdf.worker.min.js, LICENSE) cho Nhập từ PDF
│   └── jspdf/              ← jsPDF (MIT) + font TKB Sans (OFL) cho Xuất PDF
└── .github/workflows/
    └── update-build-info.yml
```

Muốn đổi giao diện hoặc luật của app chờ thu: sửa `cho-thu/index.html`. Muốn đổi kho mật khẩu: sửa `luu-mat-khau/index.html`. Muốn đổi theo dõi lương: sửa `theo-doi-luong/index.html`. Muốn thêm app mới: tạo thư mục mới có `index.html`, thêm một nút vào `#appList` trong `index.html` ở gốc, thêm một dòng vào mảng `APPS` cùng file nếu app lưu `localStorage`, và thêm file HTML đó vào `stamp_html` trong `.github/workflows/update-build-info.yml`. Nhớ gắn `cache-bust.js`, thanh trên cùng có nút ngôi nhà và nút ↻, và dòng Cập nhật lúc giống các trang hiện có.

## Chỗ lưu dữ liệu

App chờ thu lưu trên trình duyệt, `localStorage`, khóa `tkb_cho_thu_v1`. Tắt trình duyệt rồi mở lại trên cùng máy thì dữ liệu còn. Máy khác hoặc trình duyệt khác không thấy dữ liệu đó. Bấm ↻ không xóa khóa này. Bản mới không xóa khoản cũ.

Mỗi khoản gồm: `id`, `name`, `type`, `claimSub`, `claimSubOther`, `otherType`, `payer`, `borrower`, `expense`, `amount` (số cần thu), `spendDate`, `notifyDate`, `dueDate`, `note`, `collected`, `collectedDate`, `actualAmount`, `mismatchReason`, `parentId` (nếu là khoản phụ), `postponements` (lịch sử dời ngày). Khoản bản cũ có thể chưa có các trường loại.

App lưu mật khẩu dùng khóa `tkb_luu_mat_khau_v1`. Giá trị trong khóa này là JSON `{ app, version, kdf, hash, iterations, salt, iv, ciphertext }`. Không lưu mật khẩu chủ, mật khẩu thứ hai, hay giá trị mục ở dạng đọc được.

App theo dõi lương dùng khóa `tkb_theo_doi_luong_v1`. JSON `{ app, version, currentYear, usdRate, years, taxRules }`. `usdRate` là tỷ giá USD, mặc định 26000. Mật khẩu PDF (nếu nhớ) ở khóa riêng `tkb_theo_doi_luong_pdf_pw`. Khóa cũ `tkb_bang_luong_v1` có thể còn trong trình duyệt nếu từng dùng Bảng lương; không app nào đọc nó nữa. Mỗi năm có 12 tháng; mỗi tháng có các ô nhập, số thực nhận, và cờ đã xác nhận. Ô trống lưu `null`.

Sao lưu từng app: trong từng app, nút **Backup** tải JSON, nút **Khôi phục** đọc lại file đó. Sao lưu cả hub: trên menu, **Backup** đọc mọi khóa trong `APPS` và ghi vào một file; **Khôi phục** ghi đè từng khóa có trong file, riêng kho mật khẩu thì hỏi mật khẩu chủ. Khôi phục luôn thay hết, không gộp với dữ liệu đang có. File từng app và file cả hub không dùng lẫn chỗ. File chờ thu chỉ khôi phục trong app chờ thu. File bảng lương chỉ khôi phục trong app bảng lương.

Trong `theo-doi-luong/index.html`: `calcMonth`, `yearTotals`, `progressiveTax` tính bảo hiểm, thuế, thực nhận theo công thức trong Cài đặt. `exportExcel` ghi file `.xlsx` không dùng thư viện. `backupApp` / `importJsonFile` sao lưu JSON của app này.

## Cách mã hóa kho mật khẩu

Trình duyệt làm hết bằng Web Crypto, không dùng thư viện ngoài, không dịch bit, không cộng một số cố định.

1. Từ mật khẩu chủ và `salt` ngẫu nhiên, `PBKDF2` với `SHA-256` (210000 vòng) tạo khóa `AES-GCM` 256 bit.
2. Nội dung kho (danh sách mục, muối và bản kiểm tra của mật khẩu thứ hai) được `AES-GCM` mã hóa với `iv` ngẫu nhiên. Kết quả là `ciphertext`.
3. Mật khẩu thứ hai cũng qua `PBKDF2`. App mã hóa một chuỗi kiểm tra cố định; lúc xem giá trị thật thì giải mã chuỗi đó. Sai mật khẩu thì giải mã thất bại, không hiện gì.
4. Mở kho: lấy blob trong `localStorage` hoặc file backup, dẫn xuất lại khóa từ mật khẩu chủ, giải mã. Sai mật khẩu thì AES-GCM báo lỗi, danh sách không hiện.
5. Backup của app và phần kho trong file hub chỉ chép blob đã mã hóa. Không giải mã rồi ghi lại chữ thường.

Trong `luu-mat-khau/index.html`: `deriveKey`, `encryptText`, `decryptText`, `persistVault`, `openWithMaster`, `checkSecond`. Backup gọi `storedBlob` rồi tải file. Khôi phục: `importVaultFile` kiểm tra blob, `confirmRestorePassword` thử mở bằng mật khẩu chủ, rồi hỏi xác nhận mới `localStorage.setItem`.

Code sao lưu chờ thu nằm cùng file HTML với giao diện. Trong `cho-thu/index.html`: `exportJson` đặt tên `cho-thu_backup_` cộng ngày, `validBackup` nhận file có `app` là `cho-thu` và mảng `items`, `importJsonFile` hỏi xác nhận rồi gọi `saveItems`. Trong `index.html`: mảng `APPS` giữ `id`, `storageKey`, dữ liệu trống, và hàm kiểm tra; `backupHub` đọc từng khóa; `restoreHubFile` từ chối file có `app` khác `TKB_Apps`, kiểm tra hết rồi mới hỏi xác nhận; kho mật khẩu chỉ ghi sau khi `unlockVaultBlob` mở được bằng mật khẩu chủ.

## Lối viết code

- HTML, CSS, JavaScript tĩnh. Không framework, không bundler.
- Mỗi app một thư mục. File chính là `index.html` trong thư mục đó, CSS và JS nằm cùng file.
- Comment ngắn, tiếng Việt, chỉ chỗ dễ nhầm.
- Tên hàm và biến tiếng Anh, ngắn, đúng việc: `formatMoney`, `isOverdue`, `saveItems`.
- Chữ trên giao diện tiếng Việt.
- Logic tính (định dạng tiền, quá hạn, tổng, kiểm tra form, cộng ngày) nằm trong hàm, rồi mới vẽ lại danh sách.
- Popup (form, xác nhận, xem code) nằm trong trang, không mở cửa sổ hệ thống.
- Không thêm thư viện nếu trình duyệt đã làm được.

## Logo

Logo TaKebong có ở `theo-doi-luong/logo.png` (192×192), hiện chỉ app Theo dõi lương dùng. Ba app còn lại chưa có logo.
