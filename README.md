# Xếp Thời Khóa Biểu (TKB) đa cấp học

Một **skill AI** (bộ hướng dẫn + script) giúp bất kỳ trợ lý AI nào (Claude,
ChatGPT, Gemini...) xếp thời khóa biểu cho trường học Việt Nam — Tiểu học,
THCS, THPT — và trả về **một file HTML chạy offline hoàn toàn**: mở bằng
trình duyệt là dùng được ngay, không cần cài đặt, không cần mạng, không cần
biết lập trình.

➡️ Xem demo trước khi dùng: tải `examples/TKB_Offline_Demo.html` về máy và mở
bằng trình duyệt (dữ liệu trong đó là **dữ liệu mẫu hư cấu**, không phải của
trường thật nào).

## Vì sao cần skill này

Xếp TKB thủ công cho một trường (nhiều lớp, nhiều giáo viên, nhiều ràng buộc:
không trùng giờ GV, giáo viên chủ nhiệm cần đủ buổi nghỉ, phòng máy tính dùng
chung có giới hạn...) tốn rất nhiều thời gian và dễ sai sót. Công cụ này dùng
thuật toán (ràng buộc + tìm kiếm cục bộ) để tự động xếp, đồng thời cho người
dùng tự chỉnh mọi thứ (lớp, giáo viên, số tiết, quy tắc...) ngay trên giao
diện, không cần sửa code mỗi khi phân công thay đổi.

## Dùng thế nào

### Cách 1 — Dùng với Claude (claude.ai hoặc Claude Code)
Thêm thư mục skill này vào, trợ lý sẽ tự nhận ra khi bạn nhờ "xếp thời khóa
biểu" và làm theo `SKILL.md`.

### Cách 2 — Dùng với ChatGPT / Gemini (hoặc AI khác có chạy được code Python)
1. Tạo một Project/Custom GPT/Gem mới, tải toàn bộ thư mục này lên làm
   "Knowledge"/kiến thức nền.
2. Gõ: *"Đọc file SKILL.md và làm theo hướng dẫn để xếp thời khóa biểu cho
   trường tôi."*
3. Trả lời các câu hỏi AI hỏi lại (số lớp, giáo viên, phân công...).
4. Nhận lại file HTML — mở bằng trình duyệt là dùng được.

### Cách 3 — Tự chạy, không cần AI
Nếu bạn biết dùng máy tính cơ bản:
1. Copy `templates/data_template.json`, điền dữ liệu trường bạn theo hướng dẫn
   trong `docs/` (chọn đúng file theo cấp học).
2. Chạy:
   ```bash
   python3 scripts/build_offline_html.py --data data_truong_ban.json \
     --out TKB_TruongBan.html --title "Tên trường"
   ```
3. Mở file `TKB_TruongBan.html` vừa tạo bằng trình duyệt.

Chỉ cần máy có cài Python (bản có sẵn trên hầu hết máy tính, hoặc tải miễn phí
tại python.org) — không cần cài thêm thư viện nào khác.

## Có gì bên trong

| Đường dẫn | Nội dung |
|---|---|
| `SKILL.md` | Hướng dẫn đầy đủ cho AI (hoặc người) thực hiện từng bước |
| `scripts/engine.js` | Bộ máy xếp lịch (lõi thuật toán) |
| `scripts/xlsexport.js` | Xuất kết quả ra Excel (.xls) |
| `scripts/build_offline_html.py` | Script lắp ráp file HTML cuối cùng |
| `templates/data_template.json` | Khung dữ liệu rỗng — điền cho trường mới |
| `templates/app.js` | Giao diện + logic bảng biểu |
| `docs/huong-dan-tieu-hoc.md` | Hướng dẫn chi tiết riêng cho Tiểu học |
| `docs/huong-dan-thcs.md` | Hướng dẫn chi tiết riêng cho THCS |
| `docs/huong-dan-thpt.md` | Hướng dẫn chi tiết riêng cho THPT (tổ hợp, chuyên đề, đội tuyển) |
| `docs/huong-dan-file-offline.md` | Cách dùng/đọc hiểu file HTML kết quả |
| `examples/data_demo.json` | Dữ liệu mẫu hư cấu (để xem/thử) |
| `examples/TKB_Offline_Demo.html` | File HTML đã build sẵn từ dữ liệu mẫu |

## Tính năng chính

- 3 cấp học trong cùng 1 file, mỗi cấp cấu hình khung buổi-tiết và quy tắc
  riêng (số ngày học/tuần, số tiết sáng/chiều, Chào cờ, Sinh hoạt lớp cố
  định...).
- Mọi dữ liệu (lớp, giáo viên, phân công, vai trò, quy tắc) sửa trực tiếp
  trên bảng, không cần sửa code.
- Ô tìm kiếm kiểu lọc: gõ tên GV/môn/lớp/tiết/buổi/thứ, chỉ hiện đúng phần
  khớp, ẩn phần còn lại.
- Xuất kết quả ra Excel (.xls) theo từng lớp và từng giáo viên.
- Thuật toán 2 pha: ràng buộc + quay lui (không trùng giờ GV, không vượt sức
  chứa phòng dùng chung...) rồi tìm kiếm cục bộ tối ưu (giáo viên chủ nhiệm đủ
  buổi nghỉ, ban giám hiệu, gom tiết cùng khối cùng buổi...).

## Giới hạn

- Mỗi cấp học được xếp **độc lập** — không tự kiểm tra trùng giờ giáo viên
  dạy nhiều cấp cùng lúc.
- Mô hình THPT hỗ trợ: "mỗi lớp = một tổ hợp môn cố định". Không hỗ trợ mô
  hình học sinh tự chọn tự do, xếp nhóm cắt ngang nhiều lớp (xem
  `docs/huong-dan-thpt.md`).
- Không phải bộ giải tối ưu tuyệt đối — với dữ liệu quá chật/mâu thuẫn có
  thể còn vài vi phạm nhẹ, công cụ sẽ liệt kê rõ để người dùng tự cân nhắc.

## Giấy phép

MIT — tự do dùng, sửa, chia sẻ cho mục đích giáo dục.
