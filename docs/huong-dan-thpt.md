# Hướng dẫn điền dữ liệu — cấp THPT

Áp dụng cho phần tử thứ 3 (`id: "THPT"`) trong mảng `caps`. Cấu trúc dữ liệu
giống Tiểu học/THCS (xem `docs/huong-dan-tieu-hoc.md` để hiểu từng khóa cơ
bản) — file này tập trung vào các điểm **đặc thù chương trình THPT 2018**:
tổ hợp môn lựa chọn, chuyên đề học tập, môn tự chọn, và đội tuyển học sinh
giỏi. Xem ví dụ minh họa ở `examples/data_demo.json` (phần tử `caps[2]`, lớp
10A1/10A2 với 2 tổ hợp khác nhau).

## Trước tiên: xác định đúng mô hình trường đang áp dụng

Đây là bước quan trọng nhất — quyết định công cụ này có dùng được ngay hay
không.

### Mô hình 1 — "Lớp = tổ hợp cố định" (phổ biến, ĐƯỢC HỖ TRỢ)
Mỗi lớp (10A1, 10A2...) học CÙNG MỘT bộ tổ hợp môn lựa chọn cố định suốt năm
(vd 10A1 học tổ hợp KHTN: Lý-Hóa-Sinh; 10A2 học tổ hợp KHXH: Sử-Địa-GDKTPL).
**Dùng được ngay, không cần sửa gì** — xem hướng dẫn khai báo bên dưới.

### Mô hình 2 — Học sinh tự chọn tự do, xếp nhóm cắt ngang nhiều lớp (CHƯA HỖ TRỢ)
Học sinh các lớp khác nhau có thể cùng học chung 1 nhóm môn tự chọn (vd học
sinh lớp 10A1 và 10A2 học chung nhóm "Vật lí nâng cao"), đòi hỏi các nhóm
cùng mảng tổ hợp phải được xếp **trùng giờ với nhau** để học sinh di chuyển
phòng. Công cụ này **không hỗ trợ** mô hình này, vì đơn vị xếp lịch là "lớp"
cố định, không có khái niệm "nhóm tổ hợp đồng bộ băng giờ" hay dữ liệu đăng
ký của học sinh.

➡️ Nếu không chắc trường mình theo mô hình nào: hỏi "mỗi lớp 10A1/10A2... có
phải luôn học đúng 1 bộ môn lựa chọn cố định suốt năm không, hay học sinh
được đăng ký lẫn giữa các lớp?". Nếu câu trả lời là mô hình 2, **không tự xây
thêm tính năng này** — đây là một thay đổi kiến trúc lớn (cần thêm dữ liệu
đăng ký học sinh, ràng buộc đồng bộ thời gian giữa các nhóm), cần được người
dùng xác nhận trước khi bắt tay vào làm, giống như bất kỳ thay đổi lớn nào
khác.

## Khai báo cho mô hình 1 (lớp = tổ hợp cố định)

### Môn học bắt buộc (chung mọi lớp)
Khai báo bình thường ở `raw`, áp dụng cho tất cả lớp:
Ngữ văn, Toán, Ngoại ngữ 1, Lịch sử, GDTC, GDQP và An ninh, Hoạt động trải
nghiệm - hướng nghiệp, Nội dung giáo dục địa phương.

### Môn lựa chọn theo tổ hợp (khác nhau giữa các lớp)
Mỗi lớp học 4 môn trong số: Địa lí, GD kinh tế & pháp luật, Vật lí, Hóa học,
Sinh học, Công nghệ, Tin học, Âm nhạc, Mĩ thuật. Khai báo ở `raw` với danh
sách lớp CHỈ GỒM các lớp học tổ hợp đó — ví dụ 10A1 học Lý/Hóa/Sinh thì 3 dòng
`raw` cho 3 môn này chỉ ghi `"10A1"` ở cột lớp, KHÔNG ghi `"10A1,10A2"`.

### Chuyên đề học tập
3 cụm chuyên đề/năm, đi kèm các môn lựa chọn đã chọn, dùng để nâng cao kiến
thức. Khai báo như MỘT MÃ MÔN RIÊNG gắn với đúng lớp và giáo viên phụ trách
môn lựa chọn tương ứng, ví dụ mã `CD_LY` (Chuyên đề học tập Lí) cho lớp học tổ
hợp có môn Lí. Số tiết/tuần tùy phân phối chương trình nhà trường áp dụng.

### Môn tự chọn
Tiếng dân tộc thiểu số, Ngoại ngữ 2 — khai báo như môn bình thường ở `raw`,
chỉ gắn với các lớp/nhóm học sinh thực tế có đăng ký (nếu chỉ một phần học
sinh trong lớp học, và trường đã có nhóm cố định cho việc này, có thể coi
nhóm đó như MỘT LỚP riêng, xem phần "Đội tuyển" bên dưới về cách khai báo "lớp
ảo").

## Giáo viên dạy đội tuyển học sinh giỏi (áp dụng mọi cấp, không riêng THPT)

Có 2 ràng buộc cần phân biệt:

1. **Giáo viên không bị xếp trùng giờ** — LUÔN được tự động đáp ứng, dù khai
   báo kiểu nào (xem bên dưới), vì công cụ coi mọi "lớp" (kể cả lớp ảo) là
   như nhau khi kiểm tra trùng giờ của 1 giáo viên.
2. **Học sinh đội tuyển không bị trùng tiết chính khóa của lớp các em** —
   KHÔNG được tự động đáp ứng, vì công cụ không biết học sinh trong "lớp ảo
   đội tuyển" vốn thuộc lớp thật nào.

Cách khai báo tùy tình huống:

- **Đội tuyển học ngoài giờ chính khóa** (trái buổi, cuối tuần, buổi tối) —
  cách phổ biến nhất: khai báo buổi đó vào `fixedBusyBuoi` của giáo viên phụ
  trách (không cần đưa qua bộ xếp lịch chính khóa). Công cụ chỉ cần biết "GV
  này bận giờ đó" để không xếp giờ dạy chính khóa khác đè lên.
- **Đội tuyển xen trong khung giờ chính khóa**, đã biết trước khung giờ các
  lớp nguồn đang rảnh: tạo một "lớp ảo" trong `classes` (vd `DT_TOAN10`), khai
  báo môn đội tuyển ở `raw` gắn với lớp ảo đó, rồi dùng `rules.avoidSlots` để
  ấn định MÔN đó chỉ được xếp đúng khung giờ đã biết là rảnh, tránh mọi khung
  giờ khác.
- **Không biết trước khung giờ rảnh chung**: nên xếp lịch chính khóa cho các
  lớp thật trước, xem kết quả, rồi chọn thủ công khung giờ trống trùng nhau
  của các lớp nguồn để ghi tay vào TKB (không đưa đội tuyển qua bộ xếp lịch tự
  động nữa).

## Khung giờ THPT thường gặp

THPT thường học 6 ngày/tuần (`grid.soNgay: 6`), 1 buổi/ngày (`tietChieu: 0`),
5 tiết/buổi sáng — nhưng tùy trường có thể khác, chỉnh trực tiếp ở `grid`.
