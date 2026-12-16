// Thuat toan xep TKB - BAN v3: TONG QUAT HOA cho nhieu cap hoc (Tieu hoc/THCS/THPT),
// moi cap co the co so ngay hoc/tuan, so tiet buoi sang/chieu, va cac "quy tac dac thu"
// (mon 1 tiet/ngay, mon cach ngay toi thieu, mon chi day buoi chieu, mon dung chung phong,
// sinh hoat lop co dinh, chao co dau tuan...) KHAC NHAU, khai bao qua du lieu (grid/rules),
// khong con hardcode nhu engine.js (ban v1/v2 - VAN GIU NGUYEN, KHONG dong vao file do).
// Chay duoc ca trong Node (test) va trinh duyet (file HTML offline).
(function (global) {
  // ============================================================================
  // 1) LUOI BUOI/TIET theo tung cap: moi ngay co 2 "ca" (sang/chieu). So tiet moi ca
  // mac dinh lay tu grid.tietSang/grid.tietChieu, co the "ngoai le" rieng tung ngay qua
  // grid.ngoaiLe = { [dayIdx]: {sang?: n, chieu?: n} } (vd Thu 2 giam 1 tiet sang vi Chao
  // co; Thu 6 chieu chi con 1 tiet neu KHONG dung co che "SHL rieng" o duoi).
  // "buoi" = chi so lien tuc 0..(soNgay*2-1): buoi 2*d = ca sang ngay d, 2*d+1 = ca chieu.
  // ============================================================================
  function buildGrid(grid) {
    const soNgay = grid.soNgay || 5;
    const tietSang = grid.tietSang != null ? grid.tietSang : 4;
    const tietChieu = grid.tietChieu != null ? grid.tietChieu : 3;
    const ngoaiLe = grid.ngoaiLe || {};
    const SLOTS = [];
    for (let d = 0; d < soNgay; d++) {
      const ov = ngoaiLe[d] || {};
      const nSang = ov.sang != null ? ov.sang : tietSang;
      const nChieu = ov.chieu != null ? ov.chieu : tietChieu;
      for (let k = 1; k <= nSang; k++) SLOTS.push({ day: d, ca: "S", periodInCa: k, buoi: 2 * d });
      for (let k = 1; k <= nChieu; k++) SLOTS.push({ day: d, ca: "C", periodInCa: k, buoi: 2 * d + 1 });
    }
    const ALL_IDX = SLOTS.map((_, i) => i);
    return { SLOTS, ALL_IDX, NBUOI: soNgay * 2, soNgay };
  }

  const DAY_NAMES_7 = ["Thứ 2", "Thứ 3", "Thứ 4", "Thứ 5", "Thứ 6", "Thứ 7", "Chủ nhật"];
  function dayLabels(soNgay) {
    return DAY_NAMES_7.slice(0, soNgay);
  }
  function buoiLabel(soNgay, buoi) {
    const d = Math.floor(buoi / 2);
    const ca = buoi % 2 === 0 ? "sáng" : "chiều";
    return `${dayLabels(soNgay)[d] || "Ngày " + (d + 1)} ${ca}`;
  }

  // ============================================================================
  // 2) PHONG DUNG CHUNG (vd Tin hoc): tong quat hoa thanh rules.sharedRoomSubjects (Set
  // ma mon) + roomCapacity {mon: suc chua}, thay vi hardcode "TIN".
  // ============================================================================
  function resourceKeysOf(inst, sharedRoomSubjects) {
    const keys = [inst.teacher];
    if (sharedRoomSubjects.has(inst.subj)) keys.push("__ROOM_" + inst.subj);
    return keys;
  }
  function isRoomKey(key) {
    return key.startsWith("__ROOM_");
  }
  function capacityOf(key, roomCapacity) {
    if (!isRoomKey(key)) return 1;
    return (roomCapacity && roomCapacity[key.slice(7)]) || 1;
  }
  function isSlotBlocked(key, slot, usedByTeacher, roomCapacity) {
    const u = usedByTeacher[key];
    if (!u) return false;
    if (isRoomKey(key)) return (u.get(slot) || 0) >= capacityOf(key, roomCapacity);
    return u.has(slot);
  }
  function addOccupancy(key, slot, usedByTeacher) {
    if (isRoomKey(key)) {
      const m = (usedByTeacher[key] = usedByTeacher[key] || new Map());
      m.set(slot, (m.get(slot) || 0) + 1);
    } else {
      (usedByTeacher[key] = usedByTeacher[key] || new Set()).add(slot);
    }
  }
  function removeOccupancy(key, slot, usedByTeacher) {
    const u = usedByTeacher[key];
    if (!u) return;
    if (isRoomKey(key)) {
      const c = (u.get(slot) || 1) - 1;
      if (c <= 0) u.delete(slot);
      else u.set(slot, c);
    } else {
      u.delete(slot);
    }
  }

  function expandInstances(raw) {
    const instances = [];
    const warnings = [];
    for (const row of raw) {
      const [teacher, subj, clsStr, totalRaw] = row;
      if (!teacher || !subj || !clsStr) continue;
      if (subj === "SHL") continue;
      const classes = String(clsStr).split(",").map((s) => s.trim()).filter(Boolean);
      const total = Number(totalRaw);
      if (!classes.length || !isFinite(total)) continue;
      const per = total / classes.length;
      if (Math.abs(per - Math.round(per)) > 1e-6) {
        warnings.push(`Dòng GV=${teacher} Môn=${subj} Lớp=${clsStr}: Tổng tiết ${total} KHÔNG chia hết cho ${classes.length} lớp — đã bỏ qua dòng này.`);
        continue;
      }
      const n = Math.round(per);
      for (const c of classes) for (let k = 0; k < n; k++) instances.push({ teacher, subj, cls: c });
    }
    return { instances, warnings };
  }

  // Tong so tiet chuan moi lop/tuan: lay tu grid thuc te (tong tiet schedulable) TRU di so
  // tiet "co dinh ben ngoai" (SHL) - tinh dong theo grid thay vi hardcode "32" nhu truoc.
  function expectedPeriodsPerClass(gridInfo) {
    return gridInfo.SLOTS.length;
  }
  function validateTotals(raw, classesList, gridInfo) {
    const per = {};
    for (const row of raw) {
      const [teacher, subj, clsStr, totalRaw] = row;
      if (subj === "SHL" || !teacher || !subj || !clsStr) continue;
      const classes = String(clsStr).split(",").map((s) => s.trim()).filter(Boolean);
      const total = Number(totalRaw);
      if (!classes.length || !isFinite(total)) continue;
      const each = total / classes.length;
      for (const c of classes) per[c] = (per[c] || 0) + each;
    }
    const expect = expectedPeriodsPerClass(gridInfo);
    const problems = [];
    for (const c of classesList) {
      const t = per[c] || 0;
      if (Math.abs(t - expect) > 1e-6) problems.push({ cls: c, total: t, expect });
    }
    return problems;
  }

  // rules = {
  //   oneTietPerDaySubjects: [mon,...],
  //   minDaysApartSubjects: {mon: soNgayCach},
  //   afternoonOnlySubjects: Set(mon),
  //   sharedRoomSubjects: Set(mon),
  //   avoidSlots: {mon: [{day,ca,periodInCa},...]},
  //   fixedBusyBuoi: {teacher: Set(buoi)},
  //   shlBuoiIndex: so hoac null,
  //   gvcnNoRestBuoi: [buoi,...] (GVCN khong duoc nghi cac buoi nay),
  // }
  function domainFor(inst, rules, SLOTS, ALL_IDX) {
    const isAfternoonOnly = rules.afternoonOnlySubjects.has(inst.subj);
    let allowed = isAfternoonOnly ? ALL_IDX.filter((i) => SLOTS[i].ca === "C") : ALL_IDX.slice();
    // Buoi danh rieng cho Sinh hoat lop (vd chieu ngay cuoi tuan) co the con lai 1 tiet THUC
    // (xem buildGrid/ngoaiLe) - tiet nay CHI danh cho mon "chi day buoi chieu" (BS), moi mon
    // khac KHONG duoc xep vao do (de nhuong cho GVCN chuyen sang Sinh hoat lop ngay sau do).
    if (!isAfternoonOnly && rules.shlBuoiIndex != null) {
      allowed = allowed.filter((i) => SLOTS[i].buoi !== rules.shlBuoiIndex);
    }
    const avoid = rules.avoidSlots && rules.avoidSlots[inst.subj];
    if (avoid && avoid.length) {
      allowed = allowed.filter((i) => !avoid.some((a) => a.day === SLOTS[i].day && a.ca === SLOTS[i].ca && a.periodInCa === SLOTS[i].periodInCa));
    }
    const busy = rules.fixedBusyBuoi && rules.fixedBusyBuoi[inst.teacher];
    if (busy && busy.size) allowed = allowed.filter((i) => !busy.has(SLOTS[i].buoi));
    return allowed;
  }

  function rand(n) {
    return (Math.random() * n) | 0;
  }
  function shuffle(arr) {
    for (let k = arr.length - 1; k > 0; k--) {
      const j = rand(k + 1);
      const tmp = arr[k];
      arr[k] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function solveClassCSP(instances, idxs, usedByTeacher, domains, stepBudget, roomCapacity, rules, SLOTS) {
    const liveDomain = {};
    const teacherBuoiHint = {};
    for (const i of idxs) {
      const inst = instances[i];
      const used = usedByTeacher[inst.teacher];
      const base = domains[i];
      let filtered = used ? base.filter((s) => !used.has(s)) : base.slice();
      if (rules.sharedRoomSubjects.has(inst.subj)) {
        const roomKey = "__ROOM_" + inst.subj;
        filtered = filtered.filter((s) => !isSlotBlocked(roomKey, s, usedByTeacher, roomCapacity));
      }
      liveDomain[i] = new Set(filtered);
      if (used && !teacherBuoiHint[inst.teacher]) {
        teacherBuoiHint[inst.teacher] = new Set(Array.from(used).map((s) => SLOTS[s].buoi));
      }
    }
    // Nhom theo tung mon can "1 tiet/ngay" va tung mon can "cach ngay toi thieu" (co the
    // NHIEU mon khac nhau cung luc, khong chi rieng 1 mon nhu ban cu).
    const oneTietGroups = {};
    for (const subj of rules.oneTietPerDaySubjects) oneTietGroups[subj] = idxs.filter((i) => instances[i].subj === subj);
    const gapGroups = {};
    for (const subj in rules.minDaysApartSubjects) {
      gapGroups[subj] = { idxs: idxs.filter((i) => instances[i].subj === subj), minGap: rules.minDaysApartSubjects[subj] };
    }
    const localAssign = {};
    let steps = 0;
    const localTeacherBuoiCount = {};
    function orderCandidates(i, cands) {
      const inst = instances[i];
      const hint = teacherBuoiHint[inst.teacher];
      const local = localTeacherBuoiCount[inst.teacher];
      if ((!hint || hint.size === 0) && (!local || local.size === 0)) return shuffle(cands);
      const preferred = [];
      const other = [];
      for (const s of cands) {
        const b = SLOTS[s].buoi;
        if ((hint && hint.has(b)) || (local && local.has(b))) preferred.push(s);
        else other.push(s);
      }
      shuffle(preferred);
      shuffle(other);
      return preferred.concat(other);
    }
    function doPlace(i, s) {
      localAssign[i] = s;
      const inst = instances[i];
      const b = SLOTS[s].buoi;
      const m = (localTeacherBuoiCount[inst.teacher] = localTeacherBuoiCount[inst.teacher] || new Map());
      m.set(b, (m.get(b) || 0) + 1);
      const removals = [];
      function tryRemove(j, slot) {
        if (localAssign[j] === undefined && liveDomain[j].has(slot)) {
          liveDomain[j].delete(slot);
          removals.push([j, slot]);
        }
      }
      for (const j of idxs) if (j !== i) tryRemove(j, s);
      const d = SLOTS[s].day;
      if (oneTietGroups[inst.subj]) {
        for (const j of oneTietGroups[inst.subj]) {
          if (j !== i && localAssign[j] === undefined) {
            for (const slot of Array.from(liveDomain[j])) if (SLOTS[slot].day === d) tryRemove(j, slot);
          }
        }
      }
      if (gapGroups[inst.subj]) {
        const { idxs: grp, minGap } = gapGroups[inst.subj];
        for (const j of grp) {
          if (j !== i && localAssign[j] === undefined) {
            for (const slot of Array.from(liveDomain[j])) if (Math.abs(SLOTS[slot].day - d) < minGap) tryRemove(j, slot);
          }
        }
      }
      let fail = false;
      for (const [j] of removals) if (localAssign[j] === undefined && liveDomain[j].size === 0) fail = true;
      return { removals, fail };
    }
    function undo(i, removals) {
      for (const [j, slot] of removals) liveDomain[j].add(slot);
      const s = localAssign[i];
      if (s !== undefined) {
        const inst = instances[i];
        const b = SLOTS[s].buoi;
        const m = localTeacherBuoiCount[inst.teacher];
        if (m) {
          const c = (m.get(b) || 1) - 1;
          if (c <= 0) m.delete(b);
          else m.set(b, c);
        }
      }
      delete localAssign[i];
    }
    function pickVar(remaining) {
      let best = -1,
        bestSize = Infinity;
      for (const i of remaining) {
        const sz = liveDomain[i].size;
        if (sz < bestSize) {
          bestSize = sz;
          best = i;
          if (sz <= 1) break;
        }
      }
      return best;
    }
    function rec(remaining) {
      steps++;
      if (steps > stepBudget) return false;
      if (remaining.length === 0) return true;
      const i = pickVar(remaining);
      if (liveDomain[i].size === 0) return false;
      const cands = orderCandidates(i, Array.from(liveDomain[i]));
      const rest = remaining.filter((x) => x !== i);
      for (const s of cands) {
        const { removals, fail } = doPlace(i, s);
        if (!fail) {
          if (rec(rest)) return true;
        }
        undo(i, removals);
      }
      return false;
    }
    const ok = rec(idxs.slice());
    return { assign: ok ? localAssign : null, steps };
  }

  const RETRIES_PER_CLASS = 40;
  function attemptOnce(instances, domains, maxSteps, roomCapacity, rules, SLOTS) {
    const N = instances.length;
    const byClass = {};
    instances.forEach((inst, i) => {
      (byClass[inst.cls] = byClass[inst.cls] || []).push(i);
    });
    const classList = shuffle(Object.keys(byClass));
    const assign = new Array(N).fill(-1);
    const usedByTeacher = {};
    const stepState = { left: maxSteps };
    function recClass(pos) {
      if (pos === classList.length) return true;
      const cls = classList[pos];
      const idxs = byClass[cls];
      for (let attempt = 0; attempt < RETRIES_PER_CLASS; attempt++) {
        if (stepState.left <= 0) return false;
        const perCallBudget = Math.min(stepState.left, 4000);
        const { assign: localAssign, steps } = solveClassCSP(instances, idxs, usedByTeacher, domains, perCallBudget, roomCapacity, rules, SLOTS);
        stepState.left -= steps;
        if (!localAssign) continue;
        const added = [];
        for (const i of idxs) {
          const s = localAssign[i];
          assign[i] = s;
          for (const k of resourceKeysOf(instances[i], rules.sharedRoomSubjects)) {
            addOccupancy(k, s, usedByTeacher);
            added.push([k, s]);
          }
        }
        if (recClass(pos + 1)) return true;
        for (const [t, s] of added) removeOccupancy(t, s, usedByTeacher);
        for (const i of idxs) assign[i] = -1;
      }
      return false;
    }
    const ok = recClass(0);
    return ok ? assign : null;
  }

  function evaluate(instances, assign, homeroom, clusterGroups, rules, bghTeachers, roomCapacity, SLOTS, NBUOI) {
    bghTeachers = bghTeachers || new Set();
    roomCapacity = roomCapacity || {};
    const fixedBusyBuoi = rules.fixedBusyBuoi || {};
    const teacherBuoiCount = {};
    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i];
      const buoi = SLOTS[assign[i]].buoi;
      (teacherBuoiCount[inst.teacher] = teacherBuoiCount[inst.teacher] || new Set()).add(buoi);
    }
    const violations = [];
    for (const roomSubj of rules.sharedRoomSubjects) {
      const cap = roomCapacity[roomSubj] || 1;
      const bySlot = {};
      for (let i = 0; i < instances.length; i++) {
        if (instances[i].subj !== roomSubj) continue;
        const s = assign[i];
        (bySlot[s] = bySlot[s] || []).push(i);
      }
      for (const s in bySlot) {
        if (bySlot[s].length > cap) {
          const names = bySlot[s].map((i) => `lớp ${instances[i].cls} (${instances[i].teacher})`).join(", ");
          violations.push(`Vượt sức chứa phòng ${roomSubj} (tối đa ${cap}): ${names} cùng slot`);
        }
      }
    }
    const allTeachers = Object.keys(teacherBuoiCount);
    const gvcnSet = new Set(Object.values(homeroom));
    const offBuoiMap = {};
    for (const t of allTeachers) {
      const used = teacherBuoiCount[t];
      let offBuoi = [];
      const busySet = fixedBusyBuoi[t] || new Set();
      const isGVCN = gvcnSet.has(t);
      for (let b = 0; b < NBUOI; b++) {
        if (used.has(b) || busySet.has(b)) continue;
        if (isGVCN && rules.shlBuoiIndex != null && b === rules.shlBuoiIndex) continue;
        offBuoi.push(b);
      }
      offBuoiMap[t] = new Set(offBuoi);
      if (offBuoi.length < 2) violations.push(`GV ${t}: chỉ có ${offBuoi.length} buổi nghỉ (cần ≥2)`);
      if (isGVCN) {
        for (const b of rules.gvcnNoRestBuoi || []) {
          if (offBuoi.includes(b)) violations.push(`GVCN ${t}: đang nghỉ ${buoiLabel(rules.soNgay, b)} (không được phép)`);
        }
      }
    }
    for (let i = 0; i < instances.length; i++) {
      const inst = instances[i];
      if (!bghTeachers.has(inst.teacher)) continue;
      const gv = homeroom[inst.cls];
      if (!gv) continue;
      const off = offBuoiMap[gv] || new Set();
      const buoi = SLOTS[assign[i]].buoi;
      if (off.has(buoi)) violations.push(`${inst.teacher} (BGH) dạy lớp ${inst.cls} đúng vào buổi nghỉ của GVCN ${gv}`);
    }
    let clusterOk = 0,
      clusterTotal = 0;
    for (const group of clusterGroups) {
      for (let a = 0; a < group.length; a++)
        for (let b = a + 1; b < group.length; b++) {
          clusterTotal++;
          if (SLOTS[assign[group[a]]].buoi === SLOTS[assign[group[b]]].buoi) clusterOk++;
        }
    }
    return { violations, clusterOk, clusterTotal, teacherBuoiCount, offBuoiMap };
  }

  function priorityRestBonus(offBuoiMap, priorityTeachers, doiTeachers) {
    let bonus = 0;
    for (const t in offBuoiMap) {
      const extra = Math.max(0, offBuoiMap[t].size - 2);
      if (doiTeachers.has(t)) bonus += extra * 6;
      else if (priorityTeachers.has(t)) bonus += extra * 2;
    }
    return bonus;
  }

  function buildTeacherSlotOwner(instances, assign) {
    const m = {};
    for (let i = 0; i < instances.length; i++) {
      const t = instances[i].teacher;
      (m[t] = m[t] || new Map()).set(assign[i], i);
    }
    return m;
  }
  function roomCapacityOkAt(instances, assign, idx, roomCapacity, sharedRoomSubjects) {
    const subj = instances[idx].subj;
    if (!sharedRoomSubjects.has(subj)) return true;
    const cap = (roomCapacity && roomCapacity[subj]) || 1;
    const slot = assign[idx];
    let c = 0;
    for (let i = 0; i < instances.length; i++) if (instances[i].subj === subj && assign[i] === slot) c++;
    return c <= cap;
  }

  function classInstancesValid(instances, idxs, assign, domainSets, rules, SLOTS) {
    for (const i of idxs) if (!domainSets[i].has(assign[i])) return false;
    for (const subj of rules.oneTietPerDaySubjects) {
      const days = new Set();
      for (const i of idxs) {
        if (instances[i].subj !== subj) continue;
        const d = SLOTS[assign[i]].day;
        if (days.has(d)) return false;
        days.add(d);
      }
    }
    for (const subj in rules.minDaysApartSubjects) {
      const minGap = rules.minDaysApartSubjects[subj];
      const days = [];
      for (const i of idxs) if (instances[i].subj === subj) days.push(SLOTS[assign[i]].day);
      for (let a = 0; a < days.length; a++) for (let b = a + 1; b < days.length; b++) if (Math.abs(days[a] - days[b]) < minGap) return false;
    }
    return true;
  }

  function localSearchImprove(instances, assign, homeroom, clusterGroups, domains, timeBudgetMs, priorityTeachers, doiTeachers, rules, bghTeachers, roomCapacity, SLOTS, NBUOI) {
    priorityTeachers = priorityTeachers || new Set();
    doiTeachers = doiTeachers || new Set();
    const domainSets = domains.map((d) => new Set(d));
    const byClass = {};
    instances.forEach((inst, i) => (byClass[inst.cls] = byClass[inst.cls] || []).push(i));
    const classKeys = Object.keys(byClass);
    const teacherOwner = buildTeacherSlotOwner(instances, assign);
    // GV -> danh sach lop ma GV do co day (dung de "huong" buoc nhay cua tim kiem ve
    // dung GV dang vi pham "≥2 buoi nghi", thay vi chi doi may man tu lay ngau nhien).
    const teacherClasses = {};
    instances.forEach((inst, i) => {
      (teacherClasses[inst.teacher] = teacherClasses[inst.teacher] || new Set()).add(inst.cls);
    });
    for (const t in teacherClasses) teacherClasses[t] = Array.from(teacherClasses[t]);
    function scoreOf(a) {
      const ev = evaluate(instances, a, homeroom, clusterGroups, rules, bghTeachers, roomCapacity, SLOTS, NBUOI);
      const bonus = priorityRestBonus(ev.offBuoiMap, priorityTeachers, doiTeachers);
      // Vi pham "it hon 2 buoi nghi" la YEU CAU BAT BUOC (hard requirement): phat nang
      // hon nhieu lan so voi cac vi pham khac (vuot phong, GVCN...) de thuat toan luon
      // uu tien giai quyet no truoc.
      let restViol = 0,
        otherViol = 0;
      for (const v of ev.violations) {
        if (/chỉ có \d+ buổi nghỉ/.test(v)) restViol++;
        else otherViol++;
      }
      return { score: restViol * 100000 + otherViol * 1000 - ev.clusterOk - bonus, ev, restViol };
    }
    let cur = scoreOf(assign);
    let best = { assign: assign.slice(), ev: cur.ev, score: cur.score };
    const start = Date.now();
    let iter = 0;
    const T0 = 6,
      Tend = 0.015;
    const ANNEAL_ITERS = 60000;
    while (Date.now() - start < timeBudgetMs) {
      iter++;
      if ((iter & 1023) === 0 && Date.now() - start >= timeBudgetMs) break;
      const T = T0 * Math.pow(Tend / T0, Math.min(1, iter / ANNEAL_ITERS));
      // GV dang vi pham "≥2 buoi nghi" o trang thai hien tai (tinh lai moi vong, re
      // nen khong dang ke so voi chi phi mo phong annealing).
      let violTeacher = null;
      if (cur.restViol > 0 && Math.random() < 0.65) {
        const violList = [];
        for (const t in cur.ev.offBuoiMap) if (cur.ev.offBuoiMap[t].size < 2) violList.push(t);
        if (violList.length) violTeacher = violList[rand(violList.length)];
      }
      let cls;
      if (violTeacher && teacherClasses[violTeacher] && teacherClasses[violTeacher].length) {
        const cands = teacherClasses[violTeacher];
        cls = cands[rand(cands.length)];
      } else {
        cls = classKeys[rand(classKeys.length)];
      }
      const idxs = byClass[cls];
      if (idxs.length < 2) continue;
      let a;
      if (violTeacher) {
        const teacherIdxs = idxs.filter((i) => instances[i].teacher === violTeacher);
        a = teacherIdxs.length ? teacherIdxs[rand(teacherIdxs.length)] : idxs[rand(idxs.length)];
      } else {
        a = idxs[rand(idxs.length)];
      }
      let b = idxs[rand(idxs.length)];
      if (a === b) continue;
      const oldA = assign[a],
        oldB = assign[b];
      assign[a] = oldB;
      assign[b] = oldA;
      if (!classInstancesValid(instances, idxs, assign, domainSets, rules, SLOTS)) {
        assign[a] = oldA;
        assign[b] = oldB;
        continue;
      }
      const teacherA = instances[a].teacher,
        teacherB = instances[b].teacher;
      let conflict = false;
      if (teacherA !== teacherB) {
        const mA = teacherOwner[teacherA];
        const mB = teacherOwner[teacherB];
        if ((mA && mA.has(oldB)) || (mB && mB.has(oldA))) conflict = true;
      }
      if (!conflict && !roomCapacityOkAt(instances, assign, a, roomCapacity, rules.sharedRoomSubjects)) conflict = true;
      if (!conflict && !roomCapacityOkAt(instances, assign, b, roomCapacity, rules.sharedRoomSubjects)) conflict = true;
      if (conflict) {
        assign[a] = oldA;
        assign[b] = oldB;
        continue;
      }
      const next = scoreOf(assign);
      const delta = next.score - cur.score;
      let accept = delta <= 0;
      if (!accept) accept = Math.random() < Math.exp(-delta / Math.max(T, 1e-6));
      if (!accept) {
        assign[a] = oldA;
        assign[b] = oldB;
        continue;
      }
      if (teacherA !== teacherB) {
        teacherOwner[teacherA].delete(oldA);
        teacherOwner[teacherA].set(oldB, a);
        teacherOwner[teacherB].delete(oldB);
        teacherOwner[teacherB].set(oldA, b);
      } else {
        teacherOwner[teacherA].set(oldA, b);
        teacherOwner[teacherA].set(oldB, a);
      }
      cur = next;
      if (cur.score < best.score) {
        best = { assign: assign.slice(), ev: cur.ev, score: cur.score };
        if (best.ev.violations.length === 0 && best.ev.clusterOk === best.ev.clusterTotal) break;
      }
    }
    return best;
  }

  function buildClusterGroups(instances) {
    const firstIdx = {};
    instances.forEach((inst, i) => {
      const k3 = `${inst.teacher}|${inst.subj}|${inst.cls}`;
      if (!(k3 in firstIdx)) firstIdx[k3] = i;
    });
    const map = {};
    instances.forEach((inst) => {
      const grade = inst.cls[0];
      const key = `${inst.teacher}|${inst.subj}|${grade}`;
      map[key] = map[key] || new Set();
      map[key].add(inst.cls);
    });
    const result = [];
    for (const key in map) {
      const classes = Array.from(map[key]);
      if (classes.length > 1) {
        const [teacher, subj] = key.split("|");
        const idxs = classes.map((c) => firstIdx[`${teacher}|${subj}|${c}`]).filter((x) => x !== undefined);
        if (idxs.length > 1) result.push(idxs);
      }
    }
    return result;
  }

  // scheduleCap: xep lich cho MOT cap hoc (goi rieng tung cap - khong xep dong thoi
  // nhieu cap, vi moi cap co khung buoi/tiet rieng va thuc te cac truong cung xep TKB
  // tung cap mot). grid/rules xem mo ta o tren.
  function scheduleCap(raw, homeroom, classesList, grid, rules, opts) {
    opts = opts || {};
    const timeBudgetMs = opts.timeBudgetMs || 20000;
    // "≥2 buổi nghỉ/GV" la yeu cau BAT BUOC (khong phai toi uu mem): neu sau timeBudgetMs
    // van con GV vi pham, tiep tuc thu them (restart + anneal co huong) toi da den
    // hardTimeBudgetMs truoc khi chiu thua va tra ve ket qua tot nhat tim duoc.
    const hardTimeBudgetMs = Math.max(timeBudgetMs, opts.hardTimeBudgetMs || Math.max(timeBudgetMs * 3, 60000));
    const maxStepsPerAttempt = opts.maxStepsPerAttempt || 300000;
    const priorityTeachers = new Set(opts.priorityRestTeachers || []);
    const doiTeachers = new Set(opts.doiStaffTeachers || []);
    const bghTeachers = new Set(opts.bghTeachers || []);

    const gridInfo = buildGrid(grid);
    const { SLOTS, ALL_IDX, NBUOI } = gridInfo;
    const fullRules = {
      oneTietPerDaySubjects: rules.oneTietPerDaySubjects || [],
      minDaysApartSubjects: rules.minDaysApartSubjects || {},
      afternoonOnlySubjects: new Set(rules.afternoonOnlySubjects || []),
      sharedRoomSubjects: new Set(rules.sharedRoomSubjects || []),
      avoidSlots: rules.avoidSlots || {},
      fixedBusyBuoi: {},
      shlEnabled: !!rules.shlEnabled,
      shlBuoiIndex: rules.shlEnabled ? gridInfo.soNgay * 2 - 1 : null,
      gvcnNoRestBuoi: rules.gvcnNoRestBuoi || [],
      soNgay: gridInfo.soNgay,
    };
    for (const t in rules.fixedBusyBuoi || {}) fullRules.fixedBusyBuoi[t] = new Set(rules.fixedBusyBuoi[t]);
    const roomCapacity = rules.roomCapacity || {};

    const totalsProblems = validateTotals(raw, classesList, gridInfo);
    const { instances, warnings } = expandInstances(raw);
    const domains = instances.map((inst) => domainFor(inst, fullRules, SLOTS, ALL_IDX));
    const clusterGroups = buildClusterGroups(instances);

    const start = Date.now();
    let attempts = 0;
    let baseAssign = null;
    while (!baseAssign && Date.now() - start < hardTimeBudgetMs) {
      attempts++;
      baseAssign = attemptOnce(instances, domains, maxStepsPerAttempt, roomCapacity, fullRules, SLOTS);
    }
    if (!baseAssign) {
      return { instances, best: null, attempts, warnings, totalsProblems, clusterGroups, SLOTS, NBUOI, gridInfo, rules: fullRules };
    }
    function restAndOtherViol(ev) {
      let restViol = 0,
        otherViol = 0;
      for (const v of ev.violations) {
        if (/chỉ có \d+ buổi nghỉ/.test(v)) restViol++;
        else otherViol++;
      }
      return { restViol, otherViol };
    }
    function scoreOf(ev) {
      const { restViol, otherViol } = restAndOtherViol(ev);
      return restViol * 100000 + otherViol * 1000 - ev.clusterOk - priorityRestBonus(ev.offBuoiMap, priorityTeachers, doiTeachers);
    }
    let best = { assign: baseAssign, ev: evaluate(instances, baseAssign, homeroom, clusterGroups, fullRules, bghTeachers, roomCapacity, SLOTS, NBUOI) };
    let bestScore = scoreOf(best.ev);
    function isPerfect(ev) {
      return ev.violations.length === 0 && ev.clusterOk === ev.clusterTotal;
    }
    function restOk(ev) {
      return restAndOtherViol(ev).restViol === 0;
    }
    const RESTART_SLICE_MS = 6000;
    // Lan 1: chay trong timeBudgetMs "mem" (nhanh, du cho hau het truong hop).
    // Neu het timeBudgetMs ma VAN con GV thieu buoi nghi (yeu cau bat buoc), tiep tuc
    // thu them (restart tu phuong an moi + anneal co huong ve dung GV vi pham) cho den
    // hardTimeBudgetMs, thay vi tra ve ket qua vi pham ngay.
    while (!isPerfect(best.ev) && Date.now() - start < hardTimeBudgetMs) {
      const budgetNow = restOk(best.ev) ? timeBudgetMs : hardTimeBudgetMs;
      const remain = budgetNow - (Date.now() - start);
      if (remain < 200) {
        if (restOk(best.ev)) break; // het ngan sach "mem" va da dat yeu cau bat buoc -> dung, con lai la toi uu mem
        if (Date.now() - start >= hardTimeBudgetMs) break;
        continue;
      }
      const slice = Math.min(remain, RESTART_SLICE_MS);
      attempts++;
      const improved = localSearchImprove(
        instances,
        baseAssign.slice(),
        homeroom,
        clusterGroups,
        domains,
        slice,
        priorityTeachers,
        doiTeachers,
        fullRules,
        bghTeachers,
        roomCapacity,
        SLOTS,
        NBUOI
      );
      const score = scoreOf(improved.ev);
      if (score < bestScore) {
        bestScore = score;
        best = { assign: improved.assign, ev: improved.ev };
      }
      if (isPerfect(best.ev)) break;
      if (Date.now() - start < hardTimeBudgetMs - 200) {
        const alt = attemptOnce(instances, domains, maxStepsPerAttempt, roomCapacity, fullRules, SLOTS);
        if (alt) baseAssign = alt;
      }
    }
    return {
      instances,
      best,
      attempts,
      warnings,
      totalsProblems,
      clusterGroups,
      SLOTS,
      NBUOI,
      gridInfo,
      rules: fullRules,
      restRequirementMet: restOk(best.ev),
    };
  }

  global.TKBEngine3 = {
    buildGrid,
    dayLabels,
    buoiLabel,
    expandInstances,
    validateTotals,
    domainFor,
    attemptOnce,
    evaluate,
    buildClusterGroups,
    localSearchImprove,
    priorityRestBonus,
    scheduleCap,
  };
})(typeof window !== "undefined" ? window : globalThis);
