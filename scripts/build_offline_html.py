# -*- coding: utf-8 -*-
"""
Lắp ráp một file TKB_Offline_<ten>.html DUY NHẤT, chạy OFFLINE hoàn toàn trong
trình duyệt (không cần cài đặt, không cần mạng), từ 4 mảnh:
  - engine.js      (bộ máy xếp lịch, KHÔNG sửa trừ khi thật sự cần thêm tính năng)
  - xlsexport.js   (bộ xuất Excel, KHÔNG sửa)
  - app.js         (giao diện + logic đọc/ghi bảng, có thể copy ra sửa riêng nếu cần)
  - <file-data>.json (dữ liệu CỦA TỪNG TRƯỜNG: lớp, giáo viên, phân công, quy tắc)

Dùng khi nào:
  - Lần đầu tạo công cụ cho một trường: chuẩn bị xong file JSON dữ liệu trường đó
    (xem templates/data_template.json và docs/) rồi chạy:
        python3 build_offline_html.py --data duong/dan/den/data_truongA.json \
            --out TKB_TruongA.html --title "Trường ABC"
  - Sau khi sửa engine.js/app.js/xlsexport.js (hiếm khi cần): chạy lại script này
    cho TỪNG file JSON trường đang dùng để cập nhật file HTML tương ứng.

Script này KHÔNG bao giờ tự ghi đè dữ liệu của trường khác - mỗi lần chạy chỉ đọc
đúng 1 file --data và ghi ra đúng 1 file --out do người dùng chỉ định.
"""
import argparse
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
PKG_ROOT = os.path.dirname(HERE)


def build(data_path, engine_path, xlsexport_path, app_path, out_path, title):
    with open(data_path, encoding="utf-8") as f:
        embedded_data = f.read()
    # kiểm tra JSON hợp lệ trước khi nhúng, báo lỗi rõ ràng nếu sai cú pháp
    try:
        json.loads(embedded_data)
    except json.JSONDecodeError as e:
        sys.exit(f"Lỗi: file dữ liệu '{data_path}' không phải JSON hợp lệ: {e}")

    with open(engine_path, encoding="utf-8") as f:
        engine_js = f.read()
    with open(xlsexport_path, encoding="utf-8") as f:
        xlsexport_js = f.read()
    with open(app_path, encoding="utf-8") as f:
        app_js = f.read()

    head = HEAD_TEMPLATE.replace("__TITLE__", title)
    parts = [head]
    parts.append("<script>\nconst EMBEDDED_DATA = %s;\n</script>\n" % embedded_data)
    parts.append("<script>\n%s\n</script>\n" % engine_js)
    parts.append("<script>\n%s\n</script>\n" % xlsexport_js)
    parts.append("<script>\n%s\n</script>\n" % app_js)
    parts.append("</body>\n</html>\n")

    with open(out_path, "w", encoding="utf-8") as f:
        f.write("".join(parts))

    print(f"Đã tạo '{out_path}' từ dữ liệu '{data_path}'. Mở trực tiếp file này bằng "
          f"trình duyệt (Chrome/Edge/Firefox) là dùng được ngay, không cần cài gì thêm.")


HEAD_TEMPLATE = """<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<title>Xếp TKB đa cấp học - __TITLE__ (Tiểu học / THCS / THPT)</title>
<style>
  :root{--navy:#1F4E78;--navy2:#2E6DA4;--bg:#F4F6F9;--card:#ffffff;--text:#222;--muted:#666;--good:#2e7d32;--bad:#c62828;--warn:#b26a00;}
  *{box-sizing:border-box;}
  body{font-family:"Segoe UI",Arial,sans-serif;background:var(--bg);color:var(--text);margin:0;padding:20px;}
  h1{font-size:20px;color:var(--navy);margin:0 0 4px;}
  .sub{color:var(--muted);font-size:13px;margin-bottom:16px;}
  .card{background:var(--card);border-radius:10px;padding:16px;margin-bottom:16px;box-shadow:0 1px 3px rgba(0,0,0,.08);}
  .card h2{font-size:15px;color:var(--navy);margin:0 0 10px;}
  .card .hint{font-size:12px;color:#777;margin:-4px 0 10px;}
  table{border-collapse:collapse;width:100%;font-size:13px;}
  th,td{border:1px solid #e0e0e0;padding:5px 7px;text-align:left;}
  th{background:var(--navy);color:#fff;font-weight:600;}
  td input, td select{width:100%;border:1px solid #ccc;border-radius:4px;padding:3px 5px;font-size:13px;}
  td input[type=number]{width:100%;}
  .row-actions button{background:#e53935;color:#fff;border:none;border-radius:4px;padding:3px 8px;cursor:pointer;font-size:12px;}
  .btnrow{display:flex;gap:10px;margin-top:10px;flex-wrap:wrap;align-items:center;}
  button.main{background:var(--navy);color:#fff;border:none;border-radius:6px;padding:9px 16px;font-size:14px;cursor:pointer;}
  button.main:hover{background:var(--navy2);}
  button.ghost{background:#fff;color:var(--navy);border:1px solid var(--navy);border-radius:6px;padding:9px 16px;font-size:14px;cursor:pointer;}
  button.ghost:disabled{opacity:.5;cursor:not-allowed;}
  button.small{background:#eef2f7;color:var(--navy);border:1px solid #cfd9e5;border-radius:5px;padding:5px 10px;font-size:12px;cursor:pointer;}
  #status{font-size:13px;white-space:pre-wrap;margin-top:10px;}
  .ok{color:var(--good);} .bad{color:var(--bad);} .warn{color:var(--warn);}
  select,input.num{padding:6px 10px;border-radius:5px;border:1px solid #ccc;font-size:13px;}
  .tabs{display:flex;gap:8px;margin-bottom:10px;}
  .grid td.fixed{background:#E2EFDA;} .grid td.morning{background:#DDEBF7;} .grid td.afternoon{background:#FFF2CC;}
  .grid td{font-size:12.5px; white-space:pre-line;}
  .viol{background:#fff3e0;border:1px solid #ffcc80;border-radius:8px;padding:10px;font-size:13px;color:#8a4b00;margin-bottom:8px;}
  .viol li{margin-bottom:3px;}
  .viol.bad{background:#ffebee;border:1px solid #ef5350;color:#b71c1c;}
  footer{font-size:12px;color:var(--muted);margin-top:30px;}
  details.cfg summary{cursor:pointer;color:var(--navy);font-weight:600;font-size:14px;padding:4px 0;}
  #searchBox{width:100%;padding:9px 12px;border:1px solid #ccc;border-radius:6px;font-size:14px;}
  #searchCount{font-size:12px;color:#777;margin-top:6px;}
  tr.flt-hidden{display:none;}
  .cap-tabs{display:flex;gap:8px;margin-bottom:16px;}
  .tab-btn{background:#fff;color:var(--navy);border:2px solid var(--navy);border-radius:8px;padding:10px 20px;font-size:14px;font-weight:600;cursor:pointer;}
  .tab-btn.active{background:var(--navy);color:#fff;}
  #capTitle{color:var(--navy);font-size:16px;margin:0 0 10px;}
  .grid-cfg-row{display:flex;gap:16px;flex-wrap:wrap;margin-bottom:12px;}
  .grid-cfg-row label{font-size:13px;}
  .grid-cfg-row input{width:70px;margin-left:6px;}
</style>
</head>
<body>

<h1>Xếp Thời Khóa Biểu đa cấp học <span style="font-size:12px;color:#999;font-weight:400;">— __TITLE__ (Tiểu học / THCS / THPT, lưới buổi-tiết tùy chỉnh, tìm kiếm kiểu lọc)</span></h1>
<div class="sub">Công cụ chạy OFFLINE hoàn toàn trong trình duyệt này (không cần mạng). Chọn CẤP HỌC ở các nút bên dưới — mỗi cấp có số lớp, số giáo viên, số buổi/tiết mỗi tuần, quy tắc riêng và được xếp lịch RIÊNG (độc lập với cấp khác). Mọi thay đổi (lớp, giáo viên, số tiết, vai trò, khung giờ...) đều sửa trực tiếp ở các bảng bên dưới - KHÔNG cần sửa code.</div>

<div class="cap-tabs">
  <button class="tab-btn active" data-idx="0">Tiểu học</button>
  <button class="tab-btn" data-idx="1">THCS</button>
  <button class="tab-btn" data-idx="2">THPT</button>
</div>

<div class="card">
  <h2>Tìm kiếm / lọc nhanh (chỉ trong cấp đang mở)</h2>
  <div class="hint">Gõ tên/mã giáo viên, tên/mã môn, tên lớp, "tiết 3", "sáng"/"chiều", hoặc "thứ 2".."thứ 7" — CHỈ những dòng/ô khớp từ khóa mới hiển thị, các dòng/ô khác sẽ bị ẩn bớt. Xóa ô tìm kiếm để hiện lại tất cả. Không phân biệt hoa/thường, có dấu hay không dấu.</div>
  <input type="text" id="searchBox" placeholder="Ví dụ: Văn Hùng, Tin học, 1A, tiết 3, chiều, thứ 5...">
  <div id="searchCount"></div>
</div>

<h2 id="capTitle" style="margin-top:0;"></h2>

<div class="card">
  <h2>0. Danh sách lớp</h2>
  <div class="hint">Thêm/bớt lớp tự do — số lớp của cấp học này sẽ tự thay đổi theo, không cần sửa code.</div>
  <table>
    <thead><tr><th style="width:36px">#</th><th>Mã lớp (vd 1A, 6A, 10A1...)</th><th style="width:60px"></th></tr></thead>
    <tbody id="classTable"></tbody>
  </table>
  <div class="btnrow"><button class="small" id="btnAddClassRow">+ Thêm lớp</button></div>
</div>

<div class="card">
  <h2>1. Bảng phân công chuyên môn (có thể sửa trực tiếp)</h2>
  <table>
    <thead><tr><th style="width:36px">#</th><th style="width:140px">Giáo viên (mã)</th><th style="width:90px">Môn</th><th>Lớp (cách nhau dấu phẩy)</th><th style="width:90px">Tổng tiết/tuần</th><th style="width:60px"></th></tr></thead>
    <tbody id="pcTable"></tbody>
  </table>
  <div class="btnrow">
    <button class="small" id="btnAddRow">+ Thêm dòng</button>
    <span style="font-size:12px;color:#777;align-self:center;">KHÔNG cần khai báo dòng "SHL" — nếu bật Sinh hoạt lớp cố định (mục 5), GVCN tự động dạy theo bảng 2.</span>
  </div>
</div>

<div class="card">
  <h2>2. Giáo viên chủ nhiệm (GVCN)</h2>
  <div class="hint">Nếu cấp học này có bật "Sinh hoạt lớp cố định" (mục 5), tiết đó LUÔN do đúng GVCN ghi ở đây dạy.</div>
  <table>
    <thead><tr><th style="width:36px">#</th><th>Lớp</th><th>Mã GVCN</th><th style="width:60px"></th></tr></thead>
    <tbody id="gvcnTable"></tbody>
  </table>
  <div class="btnrow"><button class="small" id="btnAddGvcnRow">+ Thêm dòng</button></div>
</div>

<div class="card">
  <h2>3. Vai trò đặc biệt của giáo viên</h2>
  <div class="hint">
    Mã vai trò: <b>BGH</b> = Ban giám hiệu (không bị xếp trùng buổi nghỉ của GVCN) · <b>TTCM</b> = Tổ trưởng chuyên môn ·
    <b>TPCM</b> = Tổ phó chuyên môn · <b>TPT_DOI</b> = Phụ trách Đội/Đoàn (ưu tiên gom tiết, nghỉ nhiều nhất có thể) ·
    <b>UU_TIEN_NGHI</b> = một cá nhân được ưu tiên nghỉ nhiều hơn 2 buổi. Một người có thể có nhiều vai trò, cách nhau dấu phẩy.
  </div>
  <table>
    <thead><tr><th style="width:36px">#</th><th>Mã GV</th><th>Vai trò (cách nhau dấu phẩy)</th><th style="width:60px"></th></tr></thead>
    <tbody id="rolesTable"></tbody>
  </table>
  <div class="btnrow"><button class="small" id="btnAddRolesRow">+ Thêm dòng</button></div>
</div>

<div class="card">
  <h2>4. Giáo viên bận cố định ở nơi khác</h2>
  <div class="hint">Không tính là nghỉ, không xếp trùng. Đánh số buổi: 0=buổi sáng ngày 1 trong tuần, 1=buổi chiều ngày 1, 2=sáng ngày 2, 3=chiều ngày 2... (xem thứ tự ngày ở mục 5). Cũng dùng mục này để khai báo giáo viên bận dạy đội tuyển/bồi dưỡng HSG ngoài giờ chính khóa.</div>
  <table>
    <thead><tr><th style="width:36px">#</th><th>Mã GV</th><th>Buổi bận (cách nhau dấu phẩy)</th><th style="width:60px"></th></tr></thead>
    <tbody id="busyTable"></tbody>
  </table>
  <div class="btnrow"><button class="small" id="btnAddBusyRow">+ Thêm dòng</button></div>
</div>

<details class="cfg">
<summary>5. Khung giờ (số buổi/tiết) và quy tắc đặc thù của cấp học này (bấm để mở)</summary>

<div class="card" style="margin-top:10px;">
  <h2>5a. Số ngày học / số tiết mỗi buổi (mặc định)</h2>
  <div class="grid-cfg-row">
    <label>Số ngày học/tuần: <input type="number" id="gSoNgay" min="5" max="6"></label>
    <label>Số tiết buổi sáng (mặc định mỗi ngày): <input type="number" id="gTietSang" min="0" max="8"></label>
    <label>Số tiết buổi chiều (mặc định mỗi ngày): <input type="number" id="gTietChieu" min="0" max="8"></label>
  </div>
  <div class="hint">Đặt số tiết chiều = 0 nếu cấp học chỉ học 1 buổi/ngày (không học chiều).</div>
  <h2 style="margin-top:14px;">5b. Buổi đặc biệt theo ngày (ít/nhiều tiết hơn mặc định)</h2>
  <div class="hint">Vd Thứ 2 dành 1 tiết đầu cho Chào cờ nên ít hơn các ngày khác 1 tiết sáng — để trống ô = dùng số mặc định ở 5a.</div>
  <table>
    <thead><tr><th style="width:36px">#</th><th>Ngày</th><th>Số tiết sáng</th><th>Số tiết chiều</th><th style="width:60px"></th></tr></thead>
    <tbody id="ngoaiLeTable"></tbody>
  </table>
  <div class="btnrow"><button class="small" id="btnAddNgoaiLeRow">+ Thêm dòng</button></div>
  <div class="btnrow" style="margin-top:10px;">
    <label><input type="checkbox" id="chkChaoCo"> Có tiết Chào cờ đầu tuần (tự động giảm 1 tiết sáng Thứ 2 ở bảng trên)</label>
  </div>
  <div class="btnrow">
    <label><input type="checkbox" id="chkSHL"> Có tiết Sinh hoạt lớp cố định cuối tuần (buổi chiều ngày cuối cùng trong tuần), luôn do GVCN dạy</label>
  </div>
</div>

<div class="card">
  <h2>5c. Quy tắc riêng cho môn học</h2>
  <div class="grid-cfg-row" style="flex-direction:column;align-items:flex-start;gap:10px;">
    <label style="width:100%;">Môn giới hạn 1 tiết/ngày/lớp (vd Tiếng Anh): <input type="text" id="inOneTiet" style="width:300px;" placeholder="ANH"></label>
    <label style="width:100%;">Môn cách nhau tối thiểu N ngày, dạng Mã:N (vd Thể dục cách 2 ngày): <input type="text" id="inGapSubjects" style="width:300px;" placeholder="GDTC:2"></label>
    <label style="width:100%;">Môn chỉ được xếp buổi chiều (vd các môn học thêm/bồi sung): <input type="text" id="inAfternoon" style="width:300px;" placeholder="TBS,TVBS"></label>
    <label style="width:100%;">GVCN không được nghỉ các buổi số (cách nhau dấu phẩy, xem đánh số ở mục 4): <input type="text" id="inGvcnNoRest" style="width:300px;" placeholder="0"></label>
  </div>
  <h3 style="font-size:13px;color:var(--navy);margin:14px 0 6px;">Môn dùng chung phòng có sức chứa giới hạn (vd phòng máy Tin học)</h3>
  <table>
    <thead><tr><th style="width:36px">#</th><th>Mã môn</th><th>Số phòng/chỗ</th><th style="width:60px"></th></tr></thead>
    <tbody id="roomTable"></tbody>
  </table>
  <div class="btnrow"><button class="small" id="btnAddRoomRow">+ Thêm dòng</button></div>
  <h3 style="font-size:13px;color:var(--navy);margin:14px 0 6px;">Môn tránh tiết cụ thể (nâng cao, ít dùng)</h3>
  <table>
    <thead><tr><th style="width:36px">#</th><th>Mã môn</th><th>Ngày</th><th>Buổi</th><th>Tiết thứ mấy trong buổi đó</th><th style="width:60px"></th></tr></thead>
    <tbody id="avoidTable"></tbody>
  </table>
  <div class="btnrow"><button class="small" id="btnAddAvoidRow">+ Thêm dòng</button></div>
</div>
</details>

<div class="card">
  <h2>6. Xếp lịch</h2>
  <div class="btnrow">
    <button class="main" id="btnRun">Xếp lịch cho cấp đang chọn (~15-20 giây)</button>
    <button class="ghost" id="btnExport" disabled>Tải Excel (.xls) — cấp đang chọn</button>
    <button class="ghost" id="btnExportAll">Tải Excel (.xls) — TẤT CẢ cấp đã xếp xong</button>
  </div>
  <div id="status"></div>
  <div id="violBox"></div>
</div>

<div class="card" id="resultCard" style="display:none;">
  <h2>7. Kết quả</h2>
  <div class="tabs">
    <label>Xem theo lớp: <select id="selClass"></select></label>
    <label>Xem theo GV: <select id="selTeacher"></select></label>
  </div>
  <div id="gridHost"></div>
</div>

<div class="card">
  <h2>Chú thích mã môn / mã giáo viên (cấp đang chọn)</h2>
  <div style="display:flex;gap:30px;flex-wrap:wrap;">
    <table id="subjLegend" style="width:auto;"><thead><tr><th>Mã</th><th>Môn</th></tr></thead><tbody></tbody></table>
    <table id="teacherLegend" style="width:auto;"><thead><tr><th>Mã</th><th>Giáo viên</th></tr></thead><tbody></tbody></table>
  </div>
</div>

<footer>Mỗi cấp học (Tiểu học/THCS/THPT) có khung buổi-tiết và quy tắc RIÊNG, được xếp lịch ĐỘC LẬP (không kiểm tra trùng giáo viên giữa các cấp — nếu một giáo viên dạy ở nhiều cấp, cần tự kiểm tra thêm). Thuật toán gồm 2 pha: (1) CSP + quay lui dựng một phương án không trùng giáo viên, đúng miền giá trị theo quy tắc mục 5c, không vượt sức chứa phòng dùng chung; (2) tìm kiếm cục bộ (simulated annealing) tối ưu dần số buổi nghỉ ≥2/tuần, GVCN, BGH, và gom tiết cùng khối cùng buổi, ưu tiên các vai trò ở mục 3. Xem docs/ trong bộ skill này để biết cách điền dữ liệu cho từng cấp học, kể cả tổ hợp môn tự chọn THPT và đội tuyển học sinh giỏi.</footer>

"""

if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", required=True, help="File JSON dữ liệu của trường (xem templates/data_template.json)")
    ap.add_argument("--engine", default=os.path.join(HERE, "engine.js"), help="Mặc định: scripts/engine.js")
    ap.add_argument("--xlsexport", default=os.path.join(HERE, "xlsexport.js"), help="Mặc định: scripts/xlsexport.js")
    ap.add_argument("--app", default=os.path.join(PKG_ROOT, "templates", "app.js"), help="Mặc định: templates/app.js")
    ap.add_argument("--out", required=True, help="Tên file HTML kết quả, vd TKB_TruongA.html")
    ap.add_argument("--title", default="Trường học", help="Tên trường hiển thị trên tiêu đề trang")
    args = ap.parse_args()

    build(args.data, args.engine, args.xlsexport, args.app, args.out, args.title)
