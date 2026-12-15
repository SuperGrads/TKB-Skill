# Hướng dẫn điền dữ liệu — cấp Tiểu học

Áp dụng cho phần tử đầu tiên (`id: "TH"`) trong mảng `caps` của file dữ liệu
JSON. Tham khảo `examples/data_demo.json` (phần tử `caps[0]`) để xem ví dụ đầy
đủ với số liệu cụ thể — ví dụ đó mô phỏng một trường Tiểu học 14 lớp, 24 giáo
viên (dữ liệu hư cấu).

## Các khóa dữ liệu cần điền

### `classes`
Danh sách mã lớp, ví dụ: `["1A","1B","2A","2B","2C",...]`.

### `subjectName`
Từ điển mã môn → tên môn hiển thị. Tiểu học thường có:

| Mã | Tên môn |
|---|---|
| TV | Tiếng Việt |
| T | Toán |
| TVBS | Tiếng Việt (buổi 2 / bồi sung) |
| TBS | Toán (buổi 2 / bồi sung) |
| ANH | Tiếng Anh |
| TNXH | Tự nhiên & Xã hội (lớp 1-3) |
| KH | Khoa học (lớp 4-5) |
| LSDL | Lịch sử - Địa lý (lớp 4-5) |
| DD | Đạo đức |
| AN | Âm nhạc |
| MT | Mỹ thuật |
| GDTC | Thể dục |
| TIN | Tin học |
| CN | Công nghệ |
| HDTN | Hoạt động trải nghiệm |

Có thể thêm/bớt/đổi tên mã tùy trường — đây chỉ là gợi ý theo chương trình
GDPT 2018 bậc Tiểu học.

### `teacherFull`
Từ điển mã giáo viên (tự đặt, ngắn gọn không dấu, vd `GV01` hoặc tên viết tắt
như `ThanhTuan`) → tên đầy đủ hiển thị. Có thể ghi kèm chức vụ/lớp chủ nhiệm
trong ngoặc cho dễ nhận diện, ví dụ: `"Nguyễn Văn A (GVCN 1A)"`.

### `raw`
Danh sách phân công, mỗi dòng là `[mã_GV, mã_môn, "lớp1,lớp2,...", số_tiết_tuần]`.
Một giáo viên có thể xuất hiện nhiều dòng (dạy nhiều môn/nhóm lớp khác nhau).
**Không khai báo dòng cho SHL (Sinh hoạt lớp)** — nếu bật ở `rules.shlEnabled`,
hệ thống tự lấy đúng GVCN theo `homeroom`.

### `homeroom`
Từ điển lớp → mã GVCN. Đây là **nguồn duy nhất** xác định GVCN — tiết Sinh
hoạt lớp sẽ tự động gán đúng người ở đây, không cần khai báo lại ở `raw`.

### `roles`
Từ điển mã GV → danh sách vai trò. Vai trò hợp lệ:
- `BGH` — Ban giám hiệu: không bị xếp trùng đúng buổi GVCN lớp đang nghỉ (để
  BGH có thể dự giờ).
- `TTCM` / `TPCM` — Tổ trưởng/phó chuyên môn: ưu tiên (không bắt buộc) được
  nghỉ nhiều hơn mức tối thiểu 2 buổi/tuần nếu lịch cho phép.
- `TPT_DOI` — Tổng phụ trách Đội: ưu tiên nghỉ càng nhiều buổi càng tốt (ưu
  tiên mạnh hơn TTCM/TPCM).
- `UU_TIEN_NGHI` — một cá nhân cụ thể được ưu tiên nghỉ nhiều hơn 2 buổi
  (không gắn với chức vụ nào), ví dụ GV dạy ở nhiều điểm trường.

### `fixedBusyBuoi`
Từ điển mã GV → danh sách số buổi bận cố định ở nơi khác (không tính là
"nghỉ", không được xếp giờ dạy khác đè lên). Đánh số buổi: buổi 0 = sáng ngày
1 trong tuần, 1 = chiều ngày 1, 2 = sáng ngày 2, 3 = chiều ngày 2... (số buổi
tối đa = `soNgay * 2`, tính theo `grid.soNgay` bên dưới).

### `grid`
```json
{"soNgay": 5, "tietSang": 4, "tietChieu": 3, "ngoaiLe": {"0": {"sang": 3}, "4": {"chieu": 1}}}
```
- `soNgay`: số ngày học/tuần (thường 5, thứ 2 → thứ 6).
- `tietSang` / `tietChieu`: số tiết mặc định mỗi buổi sáng/chiều.
- `ngoaiLe`: ghi đè số tiết cho ngày cụ thể (đánh số ngày từ 0 = thứ Hai).
  Ví dụ mẫu ở trên: thứ Hai (`"0"`) sáng chỉ còn 3 tiết (vì dành 1 tiết đầu
  cho Chào cờ), thứ Sáu (`"4"`) chiều chỉ còn 1 tiết thật (phần còn lại của
  buổi chiều thứ Sáu là Sinh hoạt lớp).

### `rules`
```json
{
  "oneTietPerDaySubjects": ["ANH"],
  "minDaysApartSubjects": {"GDTC": 2},
  "afternoonOnlySubjects": ["TBS", "TVBS"],
  "sharedRoomSubjects": ["TIN"],
  "avoidSlots": {},
  "shlEnabled": true,
  "gvcnNoRestBuoi": [0],
  "choCoDauTuan": true
}
```
- `oneTietPerDaySubjects`: mã môn chỉ được xếp tối đa 1 tiết/ngày/lớp (thường
  là Tiếng Anh, để không dồn 2 tiết Anh văn cùng ngày).
- `minDaysApartSubjects`: môn → số ngày tối thiểu giữa 2 lần dạy cùng lớp
  (thường Thể dục, tránh học 2 buổi Thể dục liền kề).
- `afternoonOnlySubjects`: các môn chỉ được xếp vào buổi chiều (thường là môn
  bồi dưỡng/buổi 2).
- `sharedRoomSubjects` + `roomCapacity`: môn dùng phòng/chỗ có giới hạn, ví dụ
  `"roomCapacity": {"TIN": 1}` nghĩa là chỉ có 1 phòng máy, không được xếp 2
  tiết Tin học (dù khác giáo viên) trùng giờ.
- `shlEnabled`: bật Sinh hoạt lớp cố định (buổi chiều ngày học cuối cùng trong
  tuần), tự động do đúng GVCN dạy theo `homeroom`.
- `gvcnNoRestBuoi`: GVCN không được "nghỉ" (không có tiết dạy) vào các buổi số
  này — ví dụ `[0]` nghĩa là GVCN luôn phải có mặt sáng thứ Hai.
- `choCoDauTuan`: bật tiết Chào cờ đầu tuần (hiển thị ở tiết đầu sáng thứ Hai,
  không chiếm 1 tiết dạy thật — cần giảm tương ứng ở `grid.ngoaiLe["0"].sang`).

## Lưu ý quan trọng khi bật đồng thời Chào cờ + Sinh hoạt lớp

Đây là phần dễ nhầm nhất. Khi `choCoDauTuan: true`, nhớ đặt
`grid.ngoaiLe["0"].sang` = `tietSang mặc định - 1` (bớt đúng 1 tiết sáng thứ
Hai). Khi `shlEnabled: true`, buổi chiều ngày học cuối cùng trong tuần có thể
vẫn còn ĐÚNG 1 tiết thật dành riêng cho các môn `afternoonOnlySubjects` (không
phải 0 tiết) — xem ví dụ `ngoaiLe["4"].chieu: 1` ở trên. Nếu đặt sai thành 0,
công cụ sẽ báo lỗi tổng số tiết không khớp. Nếu không chắc, cứ để trống
`ngoaiLe` trước, chạy thử, rồi điều chỉnh theo thông báo lỗi/cảnh báo.
