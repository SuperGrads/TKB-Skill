---
name: xep-thoi-khoa-bieu
description: Xếp thời khóa biểu (TKB) cho trường học Việt Nam ở bất kỳ cấp nào (Tiểu học, THCS, THPT) bằng một công cụ offline chạy trong trình duyệt, không cần cài đặt. Dùng khi người dùng nhờ xếp/lập/tạo thời khóa biểu, phân công giảng dạy theo tiết, hoặc hỏi về xếp lịch học cho một trường, một khối lớp.
---

# Xếp thời khóa biểu (TKB) đa cấp học

## Công cụ này dùng để làm gì

Đóng gói sẵn một bộ máy xếp lịch (ràng buộc + tìm kiếm cục bộ, chạy bằng
JavaScript thuần, không cần server/API) để sinh ra **một file HTML duy nhất**
cho một trường học cụ thể. File đó mở bằng trình duyệt là dùng được ngay,
không cần internet, không cần cài Python/thư viện gì — người dùng cuối (hiệu
trưởng, tổ trưởng chuyên môn...) có thể tự mở và chỉnh sửa dữ liệu ngay trên
giao diện, không cần biết lập trình.

Công cụ hỗ trợ đồng thời 3 cấp học (Tiểu học / THCS / THPT) trong cùng 1 file,
mỗi cấp có khung buổi-tiết và quy tắc xếp lịch **riêng**, cấu hình được toàn
bộ qua giao diện (số lớp, số giáo viên, số tiết/môn, vai trò GV, khung giờ...)
— không phải sửa code.

## Khi nào dùng skill này

Dùng khi người dùng:
- nhờ xếp/lập thời khóa biểu cho một trường, một khối, một cấp học;
- hỏi cách quản lý phân công giảng dạy theo tiết/buổi;
- đã có một file TKB offline từ skill này và muốn cập nhật/sửa dữ liệu.

Không dùng cho: lịch học cá nhân một học sinh/sinh viên (đây là công cụ xếp
lịch TOÀN TRƯỜNG, nhiều lớp nhiều giáo viên cùng lúc), hoặc lịch học đại học
theo tín chỉ (sinh viên tự chọn lớp tín chỉ) — xem phần "Giới hạn" bên dưới.

## Quy trình thực hiện (làm đúng thứ tự)

### Bước 1 — Hỏi thông tin cần thiết (nếu là trường mới, chưa có dữ liệu)

Hỏi gọn, không hỏi dồn dập một lúc quá nhiều câu. Tối thiểu cần biết cho MỖI
cấp học mà trường có:

1. Danh sách lớp (ví dụ: 1A, 1B, 2A...).
2. Danh sách giáo viên và các môn/lớp/số tiết mỗi người dạy mỗi tuần.
3. Giáo viên chủ nhiệm từng lớp (nếu cấp này có Sinh hoạt lớp cố định).
4. Vai trò đặc biệt nếu có: Ban giám hiệu, Tổ trưởng/phó chuyên môn, Tổng phụ
   trách Đội/Đoàn.
5. Số ngày học/tuần (5 hay 6), số tiết buổi sáng/chiều mỗi ngày.
6. Có Chào cờ đầu tuần không? Có Sinh hoạt lớp cố định cuối tuần không?
7. Có môn nào đặc thù không: môn chỉ dạy tối đa 1 tiết/ngày (vd Tiếng Anh),
   môn cần cách nhau tối thiểu N ngày (vd Thể dục), môn dùng phòng dùng chung
   có sức chứa giới hạn (vd phòng máy Tin học), giáo viên bận cố định ở nơi
   khác (điểm trường khác, hoặc dạy đội tuyển ngoài giờ).

Đọc đúng file hướng dẫn theo cấp học trước khi hỏi, để hỏi đúng trọng tâm:
- Tiểu học → `docs/huong-dan-tieu-hoc.md`
- THCS → `docs/huong-dan-thcs.md`
- THPT → `docs/huong-dan-thpt.md` (đặc biệt: tổ hợp môn tự chọn, chuyên đề học
  tập, đội tuyển học sinh giỏi — đều có hướng dẫn khai báo cụ thể)

Nếu người dùng đã có sẵn file Excel/dữ liệu phân công, đọc file đó để tự điền,
chỉ hỏi lại những gì còn thiếu hoặc không rõ.

### Bước 2 — Điền dữ liệu vào file JSON

Copy `templates/data_template.json` thành một file mới (vd `data_<ten-truong>.json`),
rồi điền dữ liệu thu thập được vào đúng cấu trúc. Xem `templates/data_template.json`
để biết đúng tên trường/khóa dữ liệu, và xem `examples/data_demo.json` (dữ liệu
mẫu — xem Bước 2b) để biết cách điền với số liệu thật trông như thế nào.

Nếu người dùng chỉ cần MỘT cấp học, vẫn giữ đủ 3 phần tử trong mảng `caps`
(để file HTML sinh ra vẫn có đủ 3 tab) nhưng để các cấp không dùng ở dạng rỗng
y như trong `data_template.json`.

**Mẹo:** không bắt buộc phải điền hết mọi thứ trước khi sinh file — có thể
sinh file HTML với dữ liệu điền một phần, rồi để người dùng cuối tự bổ sung
nốt ngay trên giao diện (mọi bảng trong file HTML đều sửa/thêm/xóa dòng được
trực tiếp).

### Bước 2b — Xem trước cách hoạt động (tùy chọn, hữu ích khi người dùng mới)

`examples/TKB_Offline_Demo.html` là một file đã build sẵn với dữ liệu MẪU
(hoàn toàn hư cấu — không phải trường thật) để xem giao diện/kết quả trông
như thế nào trước khi làm cho trường thật. Xem `docs/huong-dan-file-offline.md`
để biết cách dùng file này và cách tự tạo một file tương tự cho trường khác.

### Bước 3 — Chạy script lắp ráp file HTML

```bash
python3 scripts/build_offline_html.py \
  --data data_<ten-truong>.json \
  --out TKB_<ten-truong>.html \
  --title "Tên trường hiển thị trên tiêu đề"
```

Không cần cài thư viện gì thêm (chỉ dùng thư viện chuẩn của Python). Nếu môi
trường đang chạy không có sẵn Python (một số nền tảng chat không chạy được
code), vẫn có thể giao `templates/data_template.json` đã điền + nói người
dùng tự chạy lệnh trên bằng Python ở máy họ (chỉ cần cài Python, không cần gì
khác).

### Bước 4 — Kiểm tra trước khi giao

Mở thử file `--out` vừa tạo (nếu có công cụ xem trình duyệt/HTML trong phiên
làm việc), bấm "Xếp lịch cho cấp đang chọn", chờ khoảng 15-25 giây (dữ liệu
khó có thể tự thử thêm tới ~90 giây vì "≥2 buổi nghỉ/GV" được xử lý gần như
ràng buộc cứng), kiểm tra không có lỗi và bảng kết quả hiện ra hợp lý. Nếu
trạng thái báo CHƯA đạt yêu cầu bắt buộc (≥2 buổi nghỉ) sau khi đã thử tối đa,
bấm "Xếp lịch" lại 1-2 lần; nếu vẫn không được, khả năng cao do (các) lớp của
GVCN đang dạy kín hết thời khóa biểu — cân nhắc đổi phân công hoặc báo người
dùng biết để họ quyết định. Nếu không mở được trình duyệt trong phiên làm
việc, giao file luôn cho người dùng và nói rõ cách họ tự kiểm tra (mở file,
bấm "Xếp lịch", xem phần "Kết quả" và mục cảnh báo ràng buộc nếu có).

### Bước 5 — Giao file

Gửi file HTML đã tạo cho người dùng. Nhắc ngắn gọn: mở trực tiếp bằng trình
duyệt, mọi chỉnh sửa (thêm lớp, đổi phân công, đổi khung giờ...) làm ngay
trên các bảng của trang, không cần quay lại AI trừ khi muốn thay đổi lớn về
cấu trúc hoặc nhờ giải thích thêm.

## Giới hạn cần biết (nói rõ với người dùng nếu liên quan)

- Mỗi cấp học được xếp lịch **độc lập** — nếu một giáo viên dạy ở nhiều cấp
  cùng lúc (vd vừa dạy Tiểu học vừa dạy THCS), công cụ KHÔNG tự phát hiện
  trùng giờ giữa 2 cấp đó. Cần tự kiểm tra thêm hoặc khai báo "bận cố định"
  ở cấp còn lại cho đúng buổi GV đó dạy ở cấp kia.
- Mô hình THPT hỗ trợ là "lớp = tổ hợp cố định" (mỗi lớp học cùng một bộ môn
  tự chọn/tổ hợp). Mô hình học sinh tự chọn tự do, xếp theo nhóm cắt ngang
  nhiều lớp (nhóm tổ hợp đồng bộ băng giờ) KHÔNG được hỗ trợ — xem
  `docs/huong-dan-thpt.md` để biết cách nhận diện trường hợp này.
  Nếu người dùng cần đúng mô hình này, nói rõ đây là một tính năng lớn chưa
  có, cần thiết kế thêm, không tự xây khi chưa được xác nhận.
  Hoạt động đội tuyển học sinh giỏi (các môn) dạy ngoài giờ chính khóa được
  hỗ trợ (xem docs), nhưng nếu trường muốn công cụ tự tránh trùng tiết chính
  khóa của TỪNG học sinh trong đội tuyển (không phải trùng giờ giáo viên) thì
  cũng là tính năng chưa có, cần xác nhận trước khi làm.
- Thuật toán là tìm kiếm cục bộ (simulated annealing), không phải bộ giải tối
  ưu đảm bảo 100% — với dữ liệu phức tạp/mâu thuẫn, có thể không tìm được
  phương án không vi phạm ràng buộc nào; khi đó trang sẽ liệt kê rõ các vi
  phạm còn lại để người dùng tự cân nhắc điều chỉnh phân công.

## Cấu trúc file trong skill này

```
SKILL.md                         <- file này
scripts/
  engine.js                      <- bộ máy xếp lịch (KHÔNG sửa trừ khi thêm tính năng mới)
  xlsexport.js                   <- xuất kết quả ra Excel (.xls) (KHÔNG sửa)
  build_offline_html.py          <- script lắp ráp file HTML cuối cùng
templates/
  app.js                         <- giao diện + logic đọc/ghi bảng (có thể copy ra sửa riêng nếu cần tùy biến giao diện)
  data_template.json             <- khung dữ liệu rỗng, điền vào đây cho trường mới
docs/
  huong-dan-tieu-hoc.md
  huong-dan-thcs.md
  huong-dan-thpt.md
  huong-dan-file-offline.md
examples/
  data_demo.json                 <- dữ liệu MẪU (hư cấu, không phải trường thật)
  TKB_Offline_Demo.html          <- file HTML đã build sẵn từ data_demo.json, để xem trước
```
