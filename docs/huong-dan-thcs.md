# Hướng dẫn điền dữ liệu — cấp THCS

Áp dụng cho phần tử thứ 2 (`id: "THCS"`) trong mảng `caps`. Cấu trúc dữ liệu
giống hệt Tiểu học (xem `docs/huong-dan-tieu-hoc.md` để hiểu từng khóa) — file
này chỉ nêu những điểm khác biệt đặc thù của THCS. Xem ví dụ rút gọn (2 lớp
6A/6B) ở `examples/data_demo.json` (phần tử `caps[1]`).

## Điểm khác so với Tiểu học

- THCS thường học 1 buổi/ngày (buổi sáng) — đặt `grid.tietChieu: 0` nếu
  trường không tổ chức học 2 buổi/ngày.
- Thường không có Sinh hoạt lớp cố định kiểu "1 buổi riêng cuối tuần" như
  Tiểu học, mà Sinh hoạt lớp là 1 tiết nằm trong thời khóa biểu bình thường
  (ví dụ tiết cuối chiều thứ Sáu nếu học 2 buổi, hoặc tiết cuối sáng thứ Bảy
  nếu học 6 buổi/tuần). Nếu trường bạn tổ chức như vậy, khai báo Sinh hoạt lớp
  như MỘT MÔN bình thường ở `raw` (vd mã `SHL`, 1 tiết/tuần/lớp, GV = đúng
  GVCN của lớp đó) thay vì bật `rules.shlEnabled` (vốn dành cho kiểu "1 buổi
  rời + Sinh hoạt lớp virtual" của Tiểu học).
- Chào cờ đầu tuần dùng chung cơ chế `rules.choCoDauTuan` như Tiểu học.

## Các môn gợi ý theo chương trình GDPT 2018 bậc THCS

| Mã | Tên môn |
|---|---|
| TOAN | Toán |
| VAN | Ngữ văn |
| ANH | Tiếng Anh |
| KHTN | Khoa học tự nhiên (môn tích hợp Lý-Hóa-Sinh) |
| LS_DL | Lịch sử - Địa lý (môn tích hợp) |
| GDCD | Giáo dục công dân |
| TD | Thể dục |
| TIN | Tin học |
| CN | Công nghệ |
| AN | Âm nhạc |
| MT | Mỹ thuật |
| HDTN | Hoạt động trải nghiệm, hướng nghiệp |
| NN2 | Ngoại ngữ 2 (nếu trường có tổ chức) |

## Giáo viên dạy đội tuyển học sinh giỏi

Xem phần "Giáo viên dạy đội tuyển" trong `docs/huong-dan-thpt.md` — cách khai
báo giống nhau ở mọi cấp học (THCS cũng thường có đội tuyển HSG từ lớp 8-9).

## Vai trò, khung giờ, quy tắc môn học

Dùng chung cơ chế với Tiểu học (`roles`, `grid`, `rules` — xem tài liệu Tiểu
học để hiểu chi tiết từng khóa). Khác biệt thường gặp:
- `minDaysApartSubjects`: THCS cũng nên áp dụng cho Thể dục (`"TD": 2`) như
  Tiểu học.
- `sharedRoomSubjects`/`roomCapacity`: áp dụng cho Tin học nếu trường chỉ có 1
  phòng máy dùng chung nhiều lớp.
