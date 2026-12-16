# Hướng dẫn dùng file HTML kết quả (công cụ offline)

File HTML do `scripts/build_offline_html.py` tạo ra là một trang web **độc
lập hoàn toàn** — toàn bộ dữ liệu, giao diện và thuật toán xếp lịch đều nằm
trong đúng 1 file đó. Mở file bằng trình duyệt (Chrome, Edge, Firefox, Cốc Cốc...)
là dùng được ngay:
- Không cần internet (mọi thứ chạy ngay trên máy, trong trình duyệt).
- Không cần cài Python/Node/thư viện gì.
- Không gửi dữ liệu trường đi đâu cả — mọi thứ xử lý tại chỗ trên máy người
  dùng.

Muốn thử trước khi làm cho trường thật, mở `examples/TKB_Offline_Demo.html` —
file này đã được build sẵn từ dữ liệu **mẫu hư cấu** (`examples/data_demo.json`,
không phải của trường thật nào) để xem giao diện/kết quả trông như thế nào.

## Cấu trúc trang (từ trên xuống)

1. **Ô tìm kiếm / lọc nhanh** — gõ tên GV, mã/tên môn, tên lớp, "tiết 3",
   "sáng"/"chiều", "thứ 2".."thứ 7". Chỉ dòng/ô khớp từ khóa mới hiển thị,
   phần còn lại bị ẩn (xóa ô tìm kiếm để hiện lại tất cả).
2. **3 nút chọn cấp học** (Tiểu học / THCS / THPT) — mỗi cấp có dữ liệu và kết
   quả xếp lịch RIÊNG, độc lập với cấp khác.
3. **Bảng 0 — Danh sách lớp**: thêm/bớt lớp tự do.
4. **Bảng 1 — Phân công chuyên môn**: mỗi dòng là 1 giáo viên dạy 1 môn cho
   1 nhóm lớp với số tiết/tuần nhất định. Sửa/thêm/xóa dòng trực tiếp.
5. **Bảng 2 — Giáo viên chủ nhiệm (GVCN)**: nếu cấp học bật Sinh hoạt lớp cố
   định, tiết đó luôn do đúng người ghi ở đây dạy.
6. **Bảng 3 — Vai trò đặc biệt**: BGH, Tổ trưởng/phó chuyên môn, Tổng phụ
   trách Đội...
7. **Bảng 4 — Giáo viên bận cố định ở nơi khác** (hoặc bận dạy đội tuyển ngoài
   giờ).
8. **Mục 5 (thu gọn, bấm để mở) — Khung giờ và quy tắc đặc thù**: số ngày
   học/tuần, số tiết sáng/chiều, ngày đặc biệt (Chào cờ, Sinh hoạt lớp), và
   các quy tắc riêng cho môn học (môn 1 tiết/ngày, môn cách ngày, môn dùng
   phòng chung, môn tránh khung giờ cụ thể).
9. **Nút "Xếp lịch"** — chạy thuật toán (thường 15-25 giây). Yêu cầu
   **"mỗi giáo viên phải có ≥2 buổi nghỉ/tuần" được xử lý gần như ràng buộc
   cứng**: nếu sau ~25 giây vẫn còn GV vi phạm, công cụ tự động thử thêm
   (tối đa khoảng 90 giây) để tìm phương án đạt yêu cầu này trước khi dừng.
   Trạng thái hiển thị rõ 3 mức: (a) đạt hết mọi ràng buộc mềm, (b) đã đạt
   yêu cầu bắt buộc (≥2 buổi nghỉ) nhưng còn vài điểm mềm khác chưa tối ưu,
   hoặc (c) — hiếm khi xảy ra, thường do dữ liệu quá chật (lớp dạy kín tất
   cả các tiết, không đủ GV khác thay) — chưa đạt được yêu cầu bắt buộc dù
   đã thử tối đa; khi đó nên bấm "Xếp lịch" lại, hoặc phân bổ bớt tiết của
   GV bị thiếu buổi nghỉ (thường là GVCN) sang GV khác rồi thử lại.
10. **Bảng kết quả** — xem theo lớp hoặc theo giáo viên, có thể tải Excel
    (.xls) cho 1 cấp hoặc tất cả các cấp đã xếp xong.

## Quy trình dùng cho một trường thật

1. Mở file HTML (ban đầu có thể trống hoặc có sẵn dữ liệu mẫu tùy cách AI
   tạo file cho bạn).
2. Vào từng cấp học trường bạn có, điền/sửa dữ liệu ở các Bảng 0-4 và mục 5
   cho đúng với trường (xem `docs/huong-dan-tieu-hoc.md`,
   `docs/huong-dan-thcs.md`, `docs/huong-dan-thpt.md` tùy cấp).
3. Bấm "Xếp lịch cho cấp đang chọn", chờ kết quả.
4. Nếu có cảnh báo vi phạm ràng buộc, đọc kỹ — thường là do phân công bị dồn
   quá tải (một giáo viên dạy quá nhiều tiết vào ít buổi, phòng dùng chung
   không đủ...), cần điều chỉnh số tiết/phân công rồi xếp lại.
5. Lặp lại cho các cấp học khác (nếu trường có nhiều cấp).
6. Tải Excel để in/lưu nếu cần.

Mỗi lần phân công thay đổi (đổi giáo viên, đổi số tiết...), chỉ cần sửa trực
tiếp trên bảng rồi bấm "Xếp lịch" lại — không cần tạo lại file hay nhờ AI làm
lại từ đầu.

## Tự tạo một file tương tự cho trường khác

Nếu bạn (hoặc một AI khác) muốn tạo một file HTML mới cho một trường khác,
xem `SKILL.md` — về cơ bản chỉ cần: điền một file JSON theo cấu trúc ở
`templates/data_template.json`, rồi chạy:

```bash
python3 scripts/build_offline_html.py --data <file_json_cua_truong> \
  --out <ten_file_html_mong_muon>.html --title "<Tên trường>"
```

File HTML sinh ra hoàn toàn độc lập — gửi cho ai thì người đó dùng được ngay,
không phụ thuộc vào các file khác trong bộ skill này.
