// UI wiring - BAN v3: ho tro NHIEU CAP HOC (Tieu hoc / THCS / THPT), moi cap co khung
// buoi-tiet va quy tac rieng, so lop/so GV/so tiet/vai tro GV deu sua duoc tu giao dien
// (khong dong code). Tim kiem kieu LOC: AN hoan toan dong/o KHONG khop, chi hien dong/o
// khop tu khoa (khac voi ban v2 chi TO VANG).
const TKBEngine3 = window.TKBEngine3;
const DAY_NAMES = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7"];
const ROLE_LABELS = {
  BGH: "Ban giám hiệu",
  TTCM: "Tổ trưởng CM",
  TPCM: "Tổ phó CM",
  TPT_DOI: "Phụ trách Đội/Đoàn",
  UU_TIEN_NGHI: "Ưu tiên nghỉ nhiều (cá nhân)",
};

const CAPS = EMBEDDED_DATA.caps; // [{id,ten,classes,subjectName,teacherFull,raw,homeroom,roles,fixedBusyBuoi,grid,rules,roomCapacity}, ...]
let activeIdx = 0;
let gridObserver = null; // khai bao som o day (truoc moi loi goi applySearch()) de tranh loi TDZ
let lastResultByCap = {}; // id -> {instances, assign, SLOTS, NBUOI, homeroom, fixedBusyBuoi, roomCapacity, teacherFull, subjectName, gridInfo, rules}

function cap() {
  return CAPS[activeIdx];
}

function reindex(sel) {
  document.querySelectorAll(`${sel} tr`).forEach((tr, i) => {
    const idx = tr.querySelector(".idx");
    if (idx) idx.textContent = i + 1;
  });
}

// ===================== Bang 0: Danh sach lop =====================
function classRowsFromTable() {
  const arr = [];
  document.querySelectorAll("#classTable tr").forEach((tr) => {
    const v = tr.querySelector(".cl-lop").value.trim();
    if (v) arr.push(v);
  });
  return arr;
}
function addClassRow(lop) {
  const tbody = document.getElementById("classTable");
  const tr = document.createElement("tr");
  tr.innerHTML = `<td class="idx"></td><td><input class="cl-lop" value="${lop || ""}"></td><td class="row-actions"><button>Xóa</button></td>`;
  tr.querySelector("button").onclick = () => {
    tr.remove();
    reindex("#classTable");
  };
  tbody.appendChild(tr);
  reindex("#classTable");
}

// ===================== Bang 1: Phan cong chuyen mon =====================
function pcRowsFromTable() {
  const rows = [];
  document.querySelectorAll("#pcTable tr").forEach((tr) => {
    const gv = tr.querySelector(".c-gv").value.trim();
    const mon = tr.querySelector(".c-mon").value.trim();
    const lop = tr.querySelector(".c-lop").value.trim();
    const tiet = tr.querySelector(".c-tiet").value.trim();
    if (!gv && !mon && !lop) return;
    rows.push([gv, mon, lop, Number(tiet)]);
  });
  return rows;
}
function addRow(gv, mon, lop, tiet) {
  const tbody = document.getElementById("pcTable");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="idx"></td>
    <td><input class="c-gv" value="${gv || ""}"></td>
    <td><input class="c-mon" value="${mon || ""}"></td>
    <td><input class="c-lop" value="${lop || ""}"></td>
    <td><input class="c-tiet" type="number" value="${tiet ?? ""}"></td>
    <td class="row-actions"><button>Xóa</button></td>
  `;
  tr.querySelector(".row-actions button").onclick = () => {
    tr.remove();
    reindex("#pcTable");
  };
  tbody.appendChild(tr);
  reindex("#pcTable");
}

// ===================== Bang 2: GVCN =====================
function homeroomRowsFromTable() {
  const map = {};
  document.querySelectorAll("#gvcnTable tr").forEach((tr) => {
    const lop = tr.querySelector(".h-lop").value.trim();
    const gv = tr.querySelector(".h-gv").value.trim();
    if (lop && gv) map[lop] = gv;
  });
  return map;
}
function addGvcnRow(lop, gv) {
  const tbody = document.getElementById("gvcnTable");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="idx"></td>
    <td><input class="h-lop" value="${lop || ""}"></td>
    <td><input class="h-gv" value="${gv || ""}"></td>
    <td class="row-actions"><button>Xóa</button></td>
  `;
  tr.querySelector(".row-actions button").onclick = () => {
    tr.remove();
    reindex("#gvcnTable");
  };
  tbody.appendChild(tr);
  reindex("#gvcnTable");
}

// ===================== Bang 3: Vai tro =====================
function rolesRowsFromTable() {
  const map = {};
  document.querySelectorAll("#rolesTable tr").forEach((tr) => {
    const gv = tr.querySelector(".r-gv").value.trim();
    const vt = tr.querySelector(".r-vt").value.trim();
    if (!gv || !vt) return;
    map[gv] = vt.split(",").map((s) => s.trim().toUpperCase()).filter(Boolean);
  });
  return map;
}
function addRolesRow(gv, roles) {
  const tbody = document.getElementById("rolesTable");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="idx"></td>
    <td><input class="r-gv" value="${gv || ""}"></td>
    <td><input class="r-vt" value="${(roles || []).join(",")}"></td>
    <td class="row-actions"><button>Xóa</button></td>
  `;
  tr.querySelector(".row-actions button").onclick = () => {
    tr.remove();
    reindex("#rolesTable");
  };
  tbody.appendChild(tr);
  reindex("#rolesTable");
}

// ===================== Bang 4: Ban co dinh noi khac =====================
function fixedBusyRowsFromTable() {
  const map = {};
  document.querySelectorAll("#busyTable tr").forEach((tr) => {
    const gv = tr.querySelector(".b-gv").value.trim();
    const bs = tr.querySelector(".b-buoi").value.trim();
    if (!gv || !bs) return;
    const arr = bs.split(",").map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n >= 0);
    if (arr.length) map[gv] = arr;
  });
  return map;
}
function addBusyRow(gv, buoiArr) {
  const tbody = document.getElementById("busyTable");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="idx"></td>
    <td><input class="b-gv" value="${gv || ""}"></td>
    <td><input class="b-buoi" value="${(buoiArr || []).join(",")}"></td>
    <td class="row-actions"><button>Xóa</button></td>
  `;
  tr.querySelector(".row-actions button").onclick = () => {
    tr.remove();
    reindex("#busyTable");
  };
  tbody.appendChild(tr);
  reindex("#busyTable");
}

// ===================== Bang 5: Mon dung chung phong =====================
function sharedRoomRowsFromTable() {
  const subjects = [];
  const cap = {};
  document.querySelectorAll("#roomTable tr").forEach((tr) => {
    const mon = tr.querySelector(".ro-mon").value.trim();
    const sl = Number(tr.querySelector(".ro-sl").value);
    if (!mon) return;
    subjects.push(mon);
    cap[mon] = Number.isInteger(sl) && sl >= 1 ? sl : 1;
  });
  return { subjects, cap };
}
function addRoomRow(mon, soLuong) {
  const tbody = document.getElementById("roomTable");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="idx"></td>
    <td><input class="ro-mon" value="${mon || ""}"></td>
    <td><input class="ro-sl" type="number" value="${soLuong ?? 1}"></td>
    <td class="row-actions"><button>Xóa</button></td>
  `;
  tr.querySelector(".row-actions button").onclick = () => {
    tr.remove();
    reindex("#roomTable");
  };
  tbody.appendChild(tr);
  reindex("#roomTable");
}

// ===================== Bang 6: Buoi dac biet theo ngay (ngoai le so tiet) =====================
function ngoaiLeFromTable() {
  const map = {};
  document.querySelectorAll("#ngoaiLeTable tr").forEach((tr) => {
    const ngay = Number(tr.querySelector(".nl-ngay").value);
    const sang = tr.querySelector(".nl-sang").value.trim();
    const chieu = tr.querySelector(".nl-chieu").value.trim();
    if (!Number.isInteger(ngay)) return;
    const ov = {};
    if (sang !== "") ov.sang = Number(sang);
    if (chieu !== "") ov.chieu = Number(chieu);
    if (Object.keys(ov).length) map[ngay] = ov;
  });
  return map;
}
function dayOptionsHtml(selected) {
  const n = Number(document.getElementById("gSoNgay").value) || 5;
  let html = "";
  for (let d = 0; d < n; d++) html += `<option value="${d}" ${d === selected ? "selected" : ""}>${DAY_NAMES[d]}</option>`;
  return html;
}
function addNgoaiLeRow(ngay, sang, chieu) {
  const tbody = document.getElementById("ngoaiLeTable");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="idx"></td>
    <td><select class="nl-ngay">${dayOptionsHtml(ngay ?? 0)}</select></td>
    <td><input class="nl-sang" type="number" placeholder="mặc định" value="${sang ?? ""}"></td>
    <td><input class="nl-chieu" type="number" placeholder="mặc định" value="${chieu ?? ""}"></td>
    <td class="row-actions"><button>Xóa</button></td>
  `;
  tr.querySelector(".row-actions button").onclick = () => {
    tr.remove();
    reindex("#ngoaiLeTable");
  };
  tbody.appendChild(tr);
  reindex("#ngoaiLeTable");
}

// ===================== Bang 7: Mon tranh tiet cu the =====================
function avoidRowsFromTable() {
  const map = {};
  document.querySelectorAll("#avoidTable tr").forEach((tr) => {
    const mon = tr.querySelector(".av-mon").value.trim();
    const ngay = Number(tr.querySelector(".av-ngay").value);
    const ca = tr.querySelector(".av-ca").value;
    const tiet = Number(tr.querySelector(".av-tiet").value);
    if (!mon || !Number.isInteger(ngay) || !Number.isInteger(tiet)) return;
    (map[mon] = map[mon] || []).push({ day: ngay, ca, periodInCa: tiet });
  });
  return map;
}
function addAvoidRow(mon, day, ca, periodInCa) {
  const tbody = document.getElementById("avoidTable");
  const tr = document.createElement("tr");
  tr.innerHTML = `
    <td class="idx"></td>
    <td><input class="av-mon" value="${mon || ""}"></td>
    <td><select class="av-ngay">${dayOptionsHtml(day ?? 0)}</select></td>
    <td><select class="av-ca"><option value="S" ${ca === "S" ? "selected" : ""}>Sáng</option><option value="C" ${ca === "C" ? "selected" : ""}>Chiều</option></select></td>
    <td><input class="av-tiet" type="number" value="${periodInCa ?? 1}"></td>
    <td class="row-actions"><button>Xóa</button></td>
  `;
  tr.querySelector(".row-actions button").onclick = () => {
    tr.remove();
    reindex("#avoidTable");
  };
  tbody.appendChild(tr);
  reindex("#avoidTable");
}

function gvcnNoRestFromInput() {
  const v = document.getElementById("inGvcnNoRest").value.trim();
  if (!v) return [];
  return v.split(",").map((s) => Number(s.trim())).filter((n) => Number.isInteger(n) && n >= 0);
}
function listFromInput(id) {
  const v = document.getElementById(id).value.trim();
  if (!v) return [];
  return v.split(",").map((s) => s.trim()).filter(Boolean);
}
function gapSubjectsFromInput() {
  const v = document.getElementById("inGapSubjects").value.trim();
  const map = {};
  if (!v) return map;
  v.split(",").forEach((part) => {
    const m = part.split(":");
    if (m.length === 2 && m[0].trim() && Number.isInteger(Number(m[1]))) map[m[0].trim().toUpperCase()] = Number(m[1]);
  });
  return map;
}

// ===================== Doc TOAN BO cau hinh cap dang active tu DOM vao object =====================
function readActiveCapFromDOM() {
  const c = cap();
  c.classes = classRowsFromTable();
  c.raw = pcRowsFromTable();
  c.homeroom = homeroomRowsFromTable();
  c.roles = rolesRowsFromTable();
  c.fixedBusyBuoi = fixedBusyRowsFromTable();
  const room = sharedRoomRowsFromTable();
  c.rules.sharedRoomSubjects = room.subjects;
  c.roomCapacity = room.cap;
  c.grid.soNgay = Number(document.getElementById("gSoNgay").value) || 5;
  c.grid.tietSang = Number(document.getElementById("gTietSang").value) || 0;
  c.grid.tietChieu = Number(document.getElementById("gTietChieu").value) || 0;
  c.grid.ngoaiLe = ngoaiLeFromTable();
  c.rules.oneTietPerDaySubjects = listFromInput("inOneTiet").map((s) => s.toUpperCase());
  c.rules.minDaysApartSubjects = gapSubjectsFromInput();
  c.rules.afternoonOnlySubjects = listFromInput("inAfternoon").map((s) => s.toUpperCase());
  c.rules.avoidSlots = avoidRowsFromTable();
  c.rules.shlEnabled = document.getElementById("chkSHL").checked;
  c.rules.choCoDauTuan = document.getElementById("chkChaoCo").checked;
  c.rules.gvcnNoRestBuoi = gvcnNoRestFromInput();
  // subjectName/teacherFull: suy ra tu du lieu da nhap (de chu thich hien thi ro rang), giu
  // ten cu neu da co, map ma GV/mon con lai hien thi nguyen ma neu chua co ten rieng.
}

// ===================== Ve lai toan bo giao dien cua 1 cap len DOM (khi tao trang / doi tab) =====================
function renderActiveCapToDOM() {
  const c = cap();
  document.getElementById("classTable").innerHTML = "";
  (c.classes || []).forEach((cl) => addClassRow(cl));
  document.getElementById("pcTable").innerHTML = "";
  (c.raw || []).forEach((r) => addRow(r[0], r[1], r[2], r[3]));
  document.getElementById("gvcnTable").innerHTML = "";
  Object.entries(c.homeroom || {}).forEach(([lop, gv]) => addGvcnRow(lop, gv));
  document.getElementById("rolesTable").innerHTML = "";
  Object.entries(c.roles || {}).forEach(([gv, r]) => addRolesRow(gv, r));
  document.getElementById("busyTable").innerHTML = "";
  Object.entries(c.fixedBusyBuoi || {}).forEach(([gv, b]) => addBusyRow(gv, b));

  document.getElementById("gSoNgay").value = c.grid.soNgay || 5;
  document.getElementById("gTietSang").value = c.grid.tietSang ?? 4;
  document.getElementById("gTietChieu").value = c.grid.tietChieu ?? 0;
  document.getElementById("roomTable").innerHTML = "";
  (c.rules.sharedRoomSubjects || []).forEach((mon) => addRoomRow(mon, (c.roomCapacity || {})[mon] || 1));
  document.getElementById("ngoaiLeTable").innerHTML = "";
  Object.entries(c.grid.ngoaiLe || {}).forEach(([ngay, ov]) => addNgoaiLeRow(Number(ngay), ov.sang, ov.chieu));
  document.getElementById("inOneTiet").value = (c.rules.oneTietPerDaySubjects || []).join(",");
  document.getElementById("inGapSubjects").value = Object.entries(c.rules.minDaysApartSubjects || {}).map(([k, v]) => `${k}:${v}`).join(",");
  document.getElementById("inAfternoon").value = (c.rules.afternoonOnlySubjects || []).join(",");
  document.getElementById("avoidTable").innerHTML = "";
  Object.entries(c.rules.avoidSlots || {}).forEach(([mon, arr]) => arr.forEach((a) => addAvoidRow(mon, a.day, a.ca, a.periodInCa)));
  document.getElementById("chkSHL").checked = !!c.rules.shlEnabled;
  document.getElementById("chkChaoCo").checked = !!c.rules.choCoDauTuan;
  document.getElementById("inGvcnNoRest").value = (c.rules.gvcnNoRestBuoi || []).join(",");

  document.getElementById("capTitle").textContent = `Cấu hình: ${c.ten}`;
  renderTeacherLegend();
  renderSubjectLegend();
  initSelectors();
  const lr = lastResultByCap[c.id];
  document.getElementById("resultCard").style.display = lr ? "" : "none";
  document.getElementById("btnExport").disabled = !lr;
  if (lr) {
    document.getElementById("status").innerHTML = lr.statusHtml || "";
    document.getElementById("violBox").innerHTML = lr.violHtml || "";
    document.getElementById("selClass").value = (c.classes || [])[0] || "";
    if ((c.classes || []).length) renderClassGrid(c.classes[0]);
  } else {
    document.getElementById("gridHost").innerHTML = "";
  }
  applySearch();
}

function switchTab(idx) {
  readActiveCapFromDOM();
  activeIdx = idx;
  document.querySelectorAll(".tab-btn").forEach((b, i) => b.classList.toggle("active", i === idx));
  renderActiveCapToDOM();
}

// ===================== Chu thich =====================
function renderSubjectLegend() {
  const c = cap();
  const sb = document.querySelector("#subjLegend tbody");
  sb.innerHTML = "";
  for (const [k, v] of Object.entries(c.subjectName || {})) sb.insertAdjacentHTML("beforeend", `<tr><td>${k}</td><td>${v}</td></tr>`);
  const subjInRaw = new Set((c.raw || []).map((r) => r[1]));
  subjInRaw.forEach((k) => {
    if (!(c.subjectName || {})[k]) sb.insertAdjacentHTML("beforeend", `<tr><td>${k}</td><td><i>(chưa đặt tên môn)</i></td></tr>`);
  });
  if (c.rules.shlEnabled) sb.insertAdjacentHTML("beforeend", `<tr><td>SHL</td><td>Sinh hoạt lớp (cố định cuối tuần, luôn do GVCN dạy)</td></tr>`);
  if (c.rules.choCoDauTuan) sb.insertAdjacentHTML("beforeend", `<tr><td>CHAOCO</td><td>Chào cờ (cố định đầu tuần, toàn trường)</td></tr>`);
}
function renderTeacherLegend() {
  const c = cap();
  const roles = rolesRowsFromTable.length ? c.roles : c.roles; // giu nguyen tu state (da doc o readActiveCapFromDOM khi can)
  const tb = document.querySelector("#teacherLegend tbody");
  tb.innerHTML = "";
  const teacherSet = new Set(Object.keys(c.teacherFull || {}));
  (c.raw || []).forEach((r) => teacherSet.add(r[0]));
  Array.from(teacherSet)
    .sort()
    .forEach((k) => {
      const v = (c.teacherFull || {})[k] || k;
      const rs = (c.roles || {})[k] || [];
      const tag = rs.length ? " [" + rs.map((r) => ROLE_LABELS[r] || r).join(", ") + "]" : "";
      tb.insertAdjacentHTML("beforeend", `<tr><td>${k}</td><td>${v}${tag}</td></tr>`);
    });
}

function initSelectors() {
  const c = cap();
  const selClass = document.getElementById("selClass");
  selClass.innerHTML = "";
  (c.classes || []).forEach((cl) => selClass.insertAdjacentHTML("beforeend", `<option value="${cl}">Lớp ${cl}</option>`));
  const selTeacher = document.getElementById("selTeacher");
  selTeacher.innerHTML = `<option value="">— Chọn giáo viên —</option>`;
  const teacherSet = new Set(Object.keys(c.teacherFull || {}));
  (c.raw || []).forEach((r) => teacherSet.add(r[0]));
  Array.from(teacherSet)
    .sort((a, b) => ((c.teacherFull || {})[a] || a).localeCompare((c.teacherFull || {})[b] || b, "vi"))
    .forEach((t) => selTeacher.insertAdjacentHTML("beforeend", `<option value="${t}">${(c.teacherFull || {})[t] || t}</option>`));
  selClass.onchange = () => {
    selTeacher.value = "";
    renderClassGrid(selClass.value);
  };
  selTeacher.onchange = () => {
    selClass.value = "";
    renderTeacherGrid(selTeacher.value);
  };
}

// Vi tri (periodInCa) ngay SAU tiet thuc te CUOI CUNG cua (day,ca) do - day la vi tri hien
// thi "Sinh hoat lop" (tiet ao, khong nam trong SLOTS schedulable) khi no roi vao buoi nay.
function shlDisplayPos(SLOTS, day, ca) {
  let maxK = 0;
  SLOTS.forEach((s) => {
    if (s.day === day && s.ca === ca && s.periodInCa > maxK) maxK = s.periodInCa;
  });
  return maxK + 1;
}

// So tiet THUC (schedulable) cua 1 (ngay,buoi).
function realCountFor(SLOTS, day, ca) {
  let n = 0;
  SLOTS.forEach((s) => {
    if (s.day === day && s.ca === ca) n++;
  });
  return n;
}

// Ke hoach hien thi 1 o luoi tai vi tri hang k cua (ngay,buoi):
//  - "chaoco": o ao dau tuan (luon o HANG DAU TIEN cua sang Thu 2 khi bat "Chao co dau tuan")
//  - "shl"   : o ao Sinh hoat lop (luon o HANG CUOI CUNG cua chieu ngay cuoi tuan khi bat SHL)
//  - "real"  : o tiet THUC, tra ve periodInCa thuc de tra cuu byKey
//  - "none"  : khong co gi (ngay/buoi do khong hoc den hang nay)
// Chao co LAM LECH vi tri cac tiet thuc con lai xuong 1 hang (vi no chiem hang dau), khac SHL
// (chi them vao CUOI, khong lam lech cac tiet truoc do).
function cellPlanFor(SLOTS, day, ca, k, soNgay, choCoDauTuan, shlEnabled) {
  if (choCoDauTuan && day === 0 && ca === "S") {
    if (k === 1) return { kind: "chaoco" };
    const real = k - 1;
    if (real <= realCountFor(SLOTS, day, ca)) return { kind: "real", periodInCa: real };
    return { kind: "none" };
  }
  if (k <= realCountFor(SLOTS, day, ca)) return { kind: "real", periodInCa: k };
  if (shlEnabled && day === soNgay - 1 && ca === "C" && k === shlDisplayPos(SLOTS, day, ca)) return { kind: "shl" };
  return { kind: "none" };
}

// So hang hien thi can cho 1 (ngay,buoi), ke ca o ao Chao co/SHL neu co.
function displayCountFor(SLOTS, day, ca, soNgay, choCoDauTuan, shlEnabled) {
  let n = realCountFor(SLOTS, day, ca);
  if (choCoDauTuan && day === 0 && ca === "S") n += 1;
  if (shlEnabled && day === soNgay - 1 && ca === "C") n += 1;
  return n;
}

function gridHeaderHtml(lr) {
  const soNgay = lr.gridInfo.soNgay;
  return `<tr><th>Buổi \\ Thứ</th>${TKBEngine3.dayLabels(soNgay).map((d) => `<th>${d}</th>`).join("")}</tr>`;
}

function renderClassGrid(cls) {
  const c = cap();
  const lr = lastResultByCap[c.id];
  if (!lr || !cls) return;
  const { instances, assign, SLOTS, gridInfo, rules, homeroom } = lr;
  const soNgay = gridInfo.soNgay;
  const choCoDauTuan = !!lr.choCoDauTuan;
  const maxSang = Math.max(1, ...Array.from({ length: soNgay }, (_, d) => displayCountFor(SLOTS, d, "S", soNgay, choCoDauTuan, rules.shlEnabled)));
  const maxChieu = Math.max(1, ...Array.from({ length: soNgay }, (_, d) => displayCountFor(SLOTS, d, "C", soNgay, choCoDauTuan, rules.shlEnabled)));
  const byKey = {};
  instances.forEach((inst, i) => {
    if (inst.cls !== cls) return;
    const s = SLOTS[assign[i]];
    byKey[`${s.day}_${s.ca}_${s.periodInCa}`] = inst;
  });
  const shlT = homeroom[cls];
  let html = `<table class="grid"><thead>${gridHeaderHtml(lr)}</thead><tbody>`;
  function row(ca, maxN, label) {
    for (let k = 1; k <= maxN; k++) {
      html += `<tr><td><b>${label} ${k}</b></td>`;
      for (let d = 0; d < soNgay; d++) {
        const plan = cellPlanFor(SLOTS, d, ca, k, soNgay, choCoDauTuan, rules.shlEnabled);
        if (plan.kind === "none") {
          html += `<td style="color:#bbb;text-align:center;">&mdash;</td>`;
          continue;
        }
        if (plan.kind === "chaoco") {
          html += `<td class="fixed">Chào cờ<br>(Toàn trường)</td>`;
          continue;
        }
        if (plan.kind === "shl") {
          html += `<td class="fixed">Sinh hoạt lớp<br>(${c.teacherFull[shlT] || shlT || "?"})</td>`;
          continue;
        }
        const inst = byKey[`${d}_${ca}_${plan.periodInCa}`];
        const cls2 = ca === "S" ? "morning" : "afternoon";
        if (inst) {
          html += `<td class="${cls2}">${c.subjectName[inst.subj] || inst.subj}<br>(${c.teacherFull[inst.teacher] || inst.teacher})</td>`;
        } else {
          html += `<td class="${cls2}"></td>`;
        }
      }
      html += "</tr>";
    }
  }
  row("S", maxSang, "Sáng - Tiết");
  row("C", maxChieu, "Chiều - Tiết");
  html += "</tbody></table>";
  document.getElementById("gridHost").innerHTML = html;
}

function renderTeacherGrid(teacher) {
  const c = cap();
  const lr = lastResultByCap[c.id];
  if (!lr || !teacher) return;
  const { instances, assign, SLOTS, gridInfo, rules, homeroom, fixedBusyBuoi } = lr;
  const soNgay = gridInfo.soNgay;
  const choCoDauTuan = !!lr.choCoDauTuan;
  const maxSang = Math.max(1, ...Array.from({ length: soNgay }, (_, d) => displayCountFor(SLOTS, d, "S", soNgay, choCoDauTuan, rules.shlEnabled)));
  const maxChieu = Math.max(1, ...Array.from({ length: soNgay }, (_, d) => displayCountFor(SLOTS, d, "C", soNgay, choCoDauTuan, rules.shlEnabled)));
  const byKey = {};
  instances.forEach((inst, i) => {
    if (inst.teacher !== teacher) return;
    const s = SLOTS[assign[i]];
    byKey[`${s.day}_${s.ca}_${s.periodInCa}`] = inst;
  });
  const shlClasses = Object.keys(homeroom).filter((cl) => homeroom[cl] === teacher);
  const busyArr = (fixedBusyBuoi && fixedBusyBuoi[teacher]) || [];
  const busySet = new Set(busyArr);
  let html = `<table class="grid"><thead>${gridHeaderHtml(lr)}</thead><tbody>`;
  function row(ca, maxN, label) {
    for (let k = 1; k <= maxN; k++) {
      html += `<tr><td><b>${label} ${k}</b></td>`;
      for (let d = 0; d < soNgay; d++) {
        const plan = cellPlanFor(SLOTS, d, ca, k, soNgay, choCoDauTuan, rules.shlEnabled);
        const buoi = 2 * d + (ca === "S" ? 0 : 1);
        if (plan.kind === "none") {
          html += `<td style="color:#bbb;text-align:center;">&mdash;</td>`;
          continue;
        }
        if (plan.kind === "chaoco") {
          html += `<td class="fixed">Chào cờ</td>`;
          continue;
        }
        if (plan.kind === "shl") {
          html += shlClasses.length ? `<td class="fixed">Sinh hoạt lớp<br>(Lớp ${shlClasses.join(",")})</td>` : `<td style="color:#bbb;text-align:center;">&mdash;</td>`;
          continue;
        }
        if (busySet.has(buoi)) {
          html += `<td class="fixed">Bận cố định<br>nơi khác</td>`;
          continue;
        }
        const inst = byKey[`${d}_${ca}_${plan.periodInCa}`];
        const cls2 = ca === "S" ? "morning" : "afternoon";
        html += inst ? `<td class="${cls2}">${c.subjectName[inst.subj] || inst.subj}<br>(Lớp ${inst.cls})</td>` : `<td class="${cls2}"></td>`;
      }
      html += "</tr>";
    }
  }
  row("S", maxSang, "Sáng - Tiết");
  row("C", maxChieu, "Chiều - Tiết");
  html += "</tbody></table>";
  document.getElementById("gridHost").innerHTML = html;
}

function runSchedule() {
  readActiveCapFromDOM();
  const c = cap();
  const statusEl = document.getElementById("status");
  const violBox = document.getElementById("violBox");
  statusEl.innerHTML = `Đang xếp lịch cho <b>${c.ten}</b> (tối ưu kỹ, thường 15-25 giây; nếu dữ liệu khó có thể thử thêm tới ~90 giây để đảm bảo mọi GV đều có ≥2 buổi nghỉ)...`;
  violBox.innerHTML = "";
  document.getElementById("btnRun").disabled = true;
  setTimeout(() => {
    const roles = c.roles || {};
    const bghTeachers = Object.keys(roles).filter((t) => roles[t].includes("BGH"));
    const doiStaffTeachers = Object.keys(roles).filter((t) => roles[t].includes("TPT_DOI"));
    const priorityRestTeachers = Object.keys(roles).filter((t) => roles[t].some((r) => ["TTCM", "TPCM", "UU_TIEN_NGHI"].includes(r)));

    const t0 = performance.now();
    const result = TKBEngine3.scheduleCap(c.raw, c.homeroom, c.classes, c.grid, { ...c.rules, roomCapacity: c.roomCapacity, fixedBusyBuoi: c.fixedBusyBuoi }, {
      timeBudgetMs: 25000,
      hardTimeBudgetMs: 90000,
      priorityRestTeachers,
      doiStaffTeachers,
      bghTeachers,
    });
    const ms = Math.round(performance.now() - t0);
    document.getElementById("btnRun").disabled = false;

    let lines = [];
    if (result.warnings.length) {
      lines.push('<span class="bad">CẢNH BÁO DỮ LIỆU:</span>');
      result.warnings.forEach((w) => lines.push("- " + w));
    }
    if (result.totalsProblems.length) {
      lines.push(`<span class="warn">Các lớp lệch ${result.totalsProblems[0].expect} tiết/tuần (kiểm tra lại số liệu):</span>`);
      result.totalsProblems.forEach((p) => lines.push(`- Lớp ${p.cls}: ${p.total} tiết (cần ${p.expect})`));
    }
    if (!c.classes || !c.classes.length) {
      lines.push('<span class="bad">Cấp học này chưa có lớp nào — hãy thêm lớp ở Bảng Danh sách lớp.</span>');
    }
    if (!result.best) {
      statusEl.innerHTML = lines
        .concat(['<span class="bad">KHÔNG tìm được phương án xếp lịch hợp lệ. Vui lòng kiểm tra lại các bảng cấu hình (có thể thiếu/dư tiết, hoặc mâu thuẫn về số lớp).</span>'])
        .join("<br>");
      lastResultByCap[c.id] = null;
      document.getElementById("resultCard").style.display = "none";
      document.getElementById("btnExport").disabled = true;
      return;
    }
    const ev = result.best.ev;
    const hardOk = ev.violations.length === 0;
    const restOk = result.restRequirementMet !== false; // GV nao cung >=2 buoi nghi
    const restViolations = ev.violations.filter((v) => /chỉ có \d+ buổi nghỉ/.test(v));
    const otherViolations = ev.violations.filter((v) => !/chỉ có \d+ buổi nghỉ/.test(v));
    lines.push(`Đã thử ${result.attempts} phương án trong ${ms}ms.`);
    lines.push(`Gom tiết cùng khối cùng buổi: ${ev.clusterOk}/${ev.clusterTotal}.`);
    if (hardOk) {
      lines.push('<span class="ok">Tất cả ràng buộc mềm (nghỉ ≥2 buổi, GVCN, BGH) đều đạt!</span>');
    } else if (restOk) {
      lines.push('<span class="ok">Yêu cầu bắt buộc "mọi GV ≥2 buổi nghỉ" ĐÃ ĐẠT.</span> Còn vài ràng buộc mềm khác chưa tối ưu - xem bên dưới.');
    } else {
      lines.push(
        '<span class="bad">CHƯA ĐẠT yêu cầu bắt buộc: vẫn còn GV có dưới 2 buổi nghỉ/tuần sau khi đã thử tối đa thời gian cho phép.</span> Hãy bấm "Xếp lịch" lại để thử lần nữa, hoặc cân nhắc phân bổ bớt tiết của (các) GV dưới đây sang GV khác (xem cảnh báo bên dưới).'
      );
    }
    const statusHtml = lines.join("<br>");
    let violHtml = "";
    if (restViolations.length) {
      violHtml +=
        '<div class="viol bad"><b>⚠ Vi phạm yêu cầu BẮT BUỘC (≥2 buổi nghỉ/GV):</b><ul>' +
        restViolations.map((v) => `<li>${v}</li>`).join("") +
        "</ul></div>";
    }
    if (otherViolations.length) {
      violHtml +=
        '<div class="viol"><b>Cảnh báo cần kiểm tra lại (ràng buộc mềm khác):</b><ul>' +
        otherViolations.map((v) => `<li>${v}</li>`).join("") +
        "</ul>Đây là kết quả tốt nhất tìm được trong thời gian cho phép.</div>";
    }
    statusEl.innerHTML = statusHtml;
    violBox.innerHTML = violHtml;

    lastResultByCap[c.id] = {
      instances: result.instances,
      assign: result.best.assign,
      SLOTS: result.SLOTS,
      NBUOI: result.NBUOI,
      gridInfo: result.gridInfo,
      rules: result.rules,
      homeroom: c.homeroom,
      fixedBusyBuoi: c.fixedBusyBuoi,
      roomCapacity: c.roomCapacity,
      teacherFull: c.teacherFull,
      subjectName: c.subjectName,
      choCoDauTuan: !!c.rules.choCoDauTuan,
      statusHtml,
      violHtml,
    };
    renderTeacherLegend();
    document.getElementById("resultCard").style.display = "";
    document.getElementById("btnExport").disabled = false;
    initSelectors();
    if (c.classes && c.classes.length) {
      document.getElementById("selClass").value = c.classes[0];
      renderClassGrid(c.classes[0]);
    }
    applySearch();
  }, 50);
}

function cellPlain(c, inst) {
  if (!inst) return "";
  return `${c.subjectName[inst.subj] || inst.subj} (${c.teacherFull[inst.teacher] || inst.teacher})`;
}

function buildExportSheets() {
  const c = cap();
  const lr = lastResultByCap[c.id];
  if (!lr) return [];
  const { instances, assign, SLOTS, gridInfo, rules, homeroom, fixedBusyBuoi } = lr;
  const soNgay = gridInfo.soNgay;
  const choCoDauTuan = !!lr.choCoDauTuan;
  const dayLabels = TKBEngine3.dayLabels(soNgay);
  const maxSang = Math.max(1, ...Array.from({ length: soNgay }, (_, d) => displayCountFor(SLOTS, d, "S", soNgay, choCoDauTuan, rules.shlEnabled)));
  const maxChieu = Math.max(1, ...Array.from({ length: soNgay }, (_, d) => displayCountFor(SLOTS, d, "C", soNgay, choCoDauTuan, rules.shlEnabled)));
  const sheets = [];
  const colWidths = [60, ...dayLabels.map(() => 150)];

  for (const cls of c.classes || []) {
    const byKey = {};
    instances.forEach((inst, i) => {
      if (inst.cls !== cls) return;
      const s = SLOTS[assign[i]];
      byKey[`${s.day}_${s.ca}_${s.periodInCa}`] = inst;
    });
    const shlT = homeroom[cls];
    const rows = [];
    rows.push([{ v: `THỜI KHÓA BIỂU LỚP ${cls} (${c.ten}) - GVCN: ${c.teacherFull[shlT] || shlT || ""}`, bold: true }]);
    rows.push([{ v: "Buổi", bold: true }, ...dayLabels.map((d) => ({ v: d, bold: true }))]);
    function addBlock(ca, maxN, label) {
      for (let k = 1; k <= maxN; k++) {
        const r = [{ v: `${label} ${k}`, bold: true }];
        for (let d = 0; d < soNgay; d++) {
          const plan = cellPlanFor(SLOTS, d, ca, k, soNgay, choCoDauTuan, rules.shlEnabled);
          if (plan.kind === "chaoco") r.push({ v: "Chào cờ (toàn trường)", wrap: true });
          else if (plan.kind === "shl") r.push({ v: `Sinh hoạt lớp (${c.teacherFull[shlT] || shlT || ""})`, wrap: true });
          else if (plan.kind === "none") r.push("-");
          else r.push({ v: cellPlain(c, byKey[`${d}_${ca}_${plan.periodInCa}`]), wrap: true });
        }
        rows.push(r);
      }
    }
    addBlock("S", maxSang, "Sáng-Tiết");
    addBlock("C", maxChieu, "Chiều-Tiết");
    sheets.push({ name: `${c.id} Lớp ${cls}`.slice(0, 31), rows, colWidths });
  }

  const teacherSet = new Set(Object.keys(c.teacherFull || {}));
  (c.raw || []).forEach((r) => teacherSet.add(r[0]));
  for (const teacher of teacherSet) {
    const byKey = {};
    instances.forEach((inst, i) => {
      if (inst.teacher !== teacher) return;
      const s = SLOTS[assign[i]];
      byKey[`${s.day}_${s.ca}_${s.periodInCa}`] = inst;
    });
    const shlClasses = Object.keys(homeroom).filter((cl) => homeroom[cl] === teacher);
    const busyArr = (fixedBusyBuoi && fixedBusyBuoi[teacher]) || [];
    const busySet = new Set(busyArr);
    const rows = [];
    rows.push([{ v: `LỊCH DẠY - ${c.teacherFull[teacher] || teacher} (${c.ten})`, bold: true }]);
    rows.push([{ v: "Buổi", bold: true }, ...dayLabels.map((d) => ({ v: d, bold: true }))]);
    function addBlock(ca, maxN, label) {
      for (let k = 1; k <= maxN; k++) {
        const r = [{ v: `${label} ${k}`, bold: true }];
        for (let d = 0; d < soNgay; d++) {
          const plan = cellPlanFor(SLOTS, d, ca, k, soNgay, choCoDauTuan, rules.shlEnabled);
          const buoi = 2 * d + (ca === "S" ? 0 : 1);
          if (plan.kind === "chaoco") {
            r.push("Chào cờ");
          } else if (plan.kind === "shl") {
            r.push(shlClasses.length ? { v: `Sinh hoạt lớp (Lớp ${shlClasses.join(",")})`, wrap: true } : "-");
          } else if (plan.kind === "none") {
            r.push("-");
          } else if (busySet.has(buoi)) {
            r.push({ v: "Bận cố định nơi khác", wrap: true });
          } else {
            const inst = byKey[`${d}_${ca}_${plan.periodInCa}`];
            r.push({ v: inst ? `${c.subjectName[inst.subj] || inst.subj} (Lớp ${inst.cls})` : "", wrap: true });
          }
        }
        rows.push(r);
      }
    }
    addBlock("S", maxSang, "Sáng-Tiết");
    addBlock("C", maxChieu, "Chiều-Tiết");
    sheets.push({ name: `${c.id} GV ${(c.teacherFull[teacher] || teacher)}`.slice(0, 31), rows, colWidths });
  }
  return sheets;
}

document.getElementById("btnAddClassRow").onclick = () => addClassRow("");
document.getElementById("btnAddRow").onclick = () => addRow("", "", "", "");
document.getElementById("btnAddGvcnRow").onclick = () => addGvcnRow("", "");
document.getElementById("btnAddRolesRow").onclick = () => addRolesRow("", []);
document.getElementById("btnAddBusyRow").onclick = () => addBusyRow("", []);
document.getElementById("btnAddRoomRow").onclick = () => addRoomRow("", 1);
document.getElementById("btnAddNgoaiLeRow").onclick = () => addNgoaiLeRow(0, "", "");
document.getElementById("btnAddAvoidRow").onclick = () => addAvoidRow("", 0, "S", 1);
document.getElementById("btnRun").onclick = runSchedule;
document.getElementById("btnExport").onclick = () => {
  const sheets = buildExportSheets();
  if (!sheets.length) return;
  XlsExport.downloadWorkbook(sheets, `TKB_${cap().id}.xls`);
};
document.getElementById("btnExportAll").onclick = () => {
  readActiveCapFromDOM();
  let allSheets = [];
  CAPS.forEach((c, i) => {
    const savedActive = activeIdx;
    activeIdx = i;
    if (lastResultByCap[c.id]) allSheets = allSheets.concat(buildExportSheets());
    activeIdx = savedActive;
  });
  if (!allSheets.length) {
    alert("Chưa có cấp học nào được xếp lịch xong. Hãy bấm 'Xếp lịch' ở từng cấp trước.");
    return;
  }
  XlsExport.downloadWorkbook(allSheets, "TKB_TatCaCap.xls");
};
document.querySelectorAll(".tab-btn").forEach((btn, i) => {
  btn.onclick = () => switchTab(i);
});
document.getElementById("chkChaoCo").onchange = (e) => {
  // Tien ich: tu dong giam 1 tiet sang Thu 2 khi bat "Chao co dau tuan", khoi phuc khi tat.
  const sangT2 = document.querySelector('#ngoaiLeTable tr td select.nl-ngay');
  const tietSang = Number(document.getElementById("gTietSang").value) || 0;
  // tim dong ngoaiLe cho ngay 0 (Thu 2), neu chua co thi tao moi
  let row0 = null;
  document.querySelectorAll("#ngoaiLeTable tr").forEach((tr) => {
    if (Number(tr.querySelector(".nl-ngay").value) === 0) row0 = tr;
  });
  if (e.target.checked) {
    if (!row0) {
      addNgoaiLeRow(0, Math.max(0, tietSang - 1), "");
    } else {
      row0.querySelector(".nl-sang").value = Math.max(0, tietSang - 1);
    }
  } else if (row0) {
    row0.querySelector(".nl-sang").value = "";
  }
};

renderActiveCapToDOM();

// ===================== Tim kiem TONG HOP kieu LOC (an het, chi hien muc khop) =====================
// Khac ban v2 (chi to vang): ban v3 AN HOAN TOAN dong/cot/o KHONG khop tu khoa, chi con lai
// nhung dong/o thuc su khop - de nguoi dung tim nhanh trong du lieu lon (nhieu cap/nhieu lop).
function stripDiacritics(s) {
  return (s || "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}

function clearFilter() {
  document.querySelectorAll(".flt-hidden").forEach((el) => el.classList.remove("flt-hidden"));
  document.querySelectorAll(".flt-cell-hidden").forEach((el) => {
    el.classList.remove("flt-cell-hidden");
    if (el.dataset.origHtml !== undefined) {
      el.innerHTML = el.dataset.origHtml;
      delete el.dataset.origHtml;
    }
  });
}

function applySearch() {
  const box = document.getElementById("searchBox");
  const countEl = document.getElementById("searchCount");
  if (!box) return;
  // Loc trong gridHost se TU NO lam thay doi noi dung gridHost (xoa/khoi phuc innerHTML cua
  // o), nen phai TAM NGAT MutationObserver trong luc nay - neu khong, moi thay doi do se lai
  // kich hoat observer goi applySearch() lan nua -> vong lap vo han, treo trang.
  if (gridObserver) gridObserver.disconnect();
  try {
    applySearchInner(box, countEl);
  } finally {
    if (gridObserver) gridObserver.observe(document.getElementById("gridHost"), { childList: true, subtree: true });
  }
}
function applySearchInner(box, countEl) {
  const raw = box.value.trim();
  clearFilter();
  if (!raw) {
    countEl.textContent = "";
    return;
  }
  const q = stripDiacritics(raw);
  const c = cap();
  let matchCount = 0;

  // 1) Cac bang cau hinh (bao gom ca bang lop, phan cong, GVCN, vai tro, ban co dinh, phong
  // dung chung): AN CA DONG neu khong khop. Voi o ma GV/mon, doi chieu them ten day du.
  ["#classTable", "#pcTable", "#gvcnTable", "#rolesTable", "#busyTable", "#roomTable"].forEach((sel) => {
    document.querySelectorAll(`${sel} tr`).forEach((tr) => {
      const parts = [];
      tr.querySelectorAll("input, select").forEach((inp) => {
        const v = inp.value;
        if (!v) return;
        parts.push(v);
        if (inp.classList.contains("c-gv") || inp.classList.contains("h-gv") || inp.classList.contains("r-gv") || inp.classList.contains("b-gv")) {
          if (c.teacherFull[v]) parts.push(c.teacherFull[v]);
        }
        if (inp.classList.contains("c-mon") || inp.classList.contains("ro-mon")) {
          if (c.subjectName[v]) parts.push(c.subjectName[v]);
        }
      });
      const text = stripDiacritics(parts.join(" "));
      if (text && text.includes(q)) {
        matchCount++;
      } else {
        tr.classList.add("flt-hidden");
      }
    });
  });

  // 2) Bang ket qua lich (neu da xep): AN NOI DUNG cac O khong khop (giu khung bang), chi
  // CON LAI noi dung o thuc su khop voi tu khoa. Ho tro tu khoa dac biet:
  //    - so 1..N hoac "tiet N" -> giu lai hang Tiet N (ca sang/chieu neu trung so)
  //    - "sang"/"chieu" -> giu lai toan bo khoi sang / chieu
  //    - "thu 2".."thu 7" -> giu lai cot ngay do
  //    - con lai: so sanh truc tiep voi noi dung tung o
  const gridTable = document.querySelector("#gridHost table");
  if (gridTable) {
    const periodMatch = raw.match(/^\s*(?:ti[eế]t)?\s*(\d+)\s*$/i);
    const wantPeriod = periodMatch ? Number(periodMatch[1]) : null;
    const wantMorning = /\bsang\b/.test(q);
    const wantAfternoon = /\bchieu\b/.test(q);
    const dayMatch = q.match(/\bthu\s*([2-7])\b/);
    const wantDayIdx = dayMatch ? Number(dayMatch[1]) - 2 : null;

    gridTable.querySelectorAll("tbody tr").forEach((tr) => {
      const rowLabel = tr.querySelector("td")?.textContent || "";
      const rowIsAfternoon = /chiều/i.test(rowLabel);
      const rowPeriodMatch = rowLabel.match(/(\d+)\s*$/);
      const rowPeriod = rowPeriodMatch ? Number(rowPeriodMatch[1]) : null;
      tr.querySelectorAll("td").forEach((td, colIdx) => {
        if (colIdx === 0) return;
        const dayIdx = colIdx - 1;
        let hit = false;
        const cellText = stripDiacritics(td.textContent);
        if (q.length >= 2 && cellText && cellText.includes(q)) hit = true;
        if (wantPeriod !== null && rowPeriod === wantPeriod) hit = true;
        if (wantDayIdx !== null && dayIdx === wantDayIdx) hit = true;
        if (wantMorning && !rowIsAfternoon) hit = true;
        if (wantAfternoon && rowIsAfternoon) hit = true;
        if (hit && cellText) {
          matchCount++;
        } else {
          if (td.dataset.origHtml === undefined) td.dataset.origHtml = td.innerHTML;
          td.classList.add("flt-cell-hidden");
          td.innerHTML = "";
        }
      });
    });
  }

  countEl.textContent = matchCount ? `Tìm thấy ${matchCount} kết quả khớp "${raw}" (các mục khác đã được ẩn bớt).` : `Không tìm thấy kết quả nào khớp "${raw}".`;
}

document.getElementById("searchBox").addEventListener("input", applySearch);
document.addEventListener("input", (e) => {
  if (e.target.id !== "searchBox" && e.target.closest("#classTable, #pcTable, #gvcnTable, #rolesTable, #busyTable, #roomTable, #ngoaiLeTable, #avoidTable")) applySearch();
});
gridObserver = new MutationObserver(() => applySearch());
gridObserver.observe(document.getElementById("gridHost"), { childList: true, subtree: true });
