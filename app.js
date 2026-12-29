/*!
 * app.js — 사주풀이 PWA 화면 로직
 *
 * - 100% 클라이언트에서 동작 (saju.js + content.js 로 만세력 계산·풀이 생성)
 * - 상담 기록은 localStorage 에만 저장 (서버 전송 없음)
 * - 입금 확인은 실제 모드가 기본. 헤더 낙관(命) 5연속 탭 또는 ?preview=1 로
 *   테스트(미리보기) 모드 토글을 열 수 있다.
 */
(function () {
  "use strict";

  var Saju = window.Saju, Content = window.SajuContent;
  if (!Saju || !Content) {
    document.body.innerHTML = '<div class="err" style="margin:24px">사주풀이 엔진을 불러오지 못했습니다. 네트워크를 확인한 뒤 다시 열어 주세요.</div>';
    return;
  }

  var ACCOUNT = { bank: "신한은행", number: "110-214-365329", holder: "김철호" };

  /* 14개 유료 주제별 입금 확인 비밀번호 (미니앱 `命 사주풀이`와 동일, 무료사주 제외) */
  var TOPIC_PASSWORDS = {
    "종합사주": "M8K429",
    "신년운세": "N7P318",
    "연인궁합": "L5W904",
    "결혼운": "R3H652",
    "연애운": "V9T147",
    "재회운": "C4J823",
    "재물운": "G6B591",
    "건강운": "H2D736",
    "취업·직장운": "K9F482",
    "이직운": "P3Q615",
    "자녀운": "T7N294",
    "합격운": "W5X830",
    "이동·이사운": "Y4Z168",
    "인간관계운": "E2A957"
  };
  var LS_READINGS = "saju_pwa_readings_v1";
  var LS_PAYMODE = "saju_pwa_pay_mode";
  var LS_UNLOCKED = "saju_pwa_preview_unlocked";
  var LS_INSTALL = "saju_pwa_install_dismissed";
  var MAX_HISTORY = 30;
  var MAX_FOLLOWUPS = Content.MAX_FOLLOWUPS || 30;

  var HOURS = Saju.HOUR_LABELS;
  var GAN = "甲乙丙丁戊己庚辛壬癸";
  var LOADING_MSGS = [
    "사주 원국을 짚어보고 있습니다…",
    "절기로 월건을 맞추고 있습니다…",
    "오행의 기운을 세고 있습니다…",
    "용신과 십성을 살피고 있습니다…",
    "세운과 대운을 겹쳐 보고 있습니다…",
    "상담 풀이를 정리하고 있습니다…"
  ];

  var state = {
    topics: [],
    topic: null,
    payMode: "real",
    unlocked: false,
    current: null,
    readings: [],
    loadingTimer: null,
    loadingMsgTimer: null,
    histPendingDelete: null,
    deferredPrompt: null,
    sealTaps: 0,
    sealTimer: null,
    adminModalOpen: false
  };

  /* ── 유틸 ── */
  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  }
  function won(n) {
    n = Number(n);
    if (n === 0) return "무료";
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "원";
  }
  function lsGet(k) { try { return window.localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { window.localStorage.setItem(k, v); return true; } catch (e) { return false; } }

  function priceOf(key) {
    for (var i = 0; i < state.topics.length; i++) { if (state.topics[i].key === key) return state.topics[i].price; }
    return 15000;
  }
  function topicInfo(key) {
    for (var i = 0; i < state.topics.length; i++) { if (state.topics[i].key === key) return state.topics[i]; }
    return { key: key, price: 15000, partner: false };
  }
  function paidTopicKeys() {
    var out = [];
    for (var i = 0; i < state.topics.length; i++) {
      if (!state.topics[i].free && state.topics[i].price > 0) out.push(state.topics[i].key);
    }
    return out;
  }
  function normPw(s) {
    return String(s == null ? "" : s).replace(/^\s+|\s+$/g, "").toUpperCase();
  }
  function passwordOf(key) {
    return Object.prototype.hasOwnProperty.call(TOPIC_PASSWORDS, key) ? TOPIC_PASSWORDS[key] : "";
  }

  var toastTimer = null;
  function showToast(msg) {
    var t = $("toast");
    t.textContent = msg;
    t.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () { t.hidden = true; }, 2300);
  }

  /* ── 탭 전환 ── */
  function showTab(which) {
    var view = which === "view";
    $("tabView").classList.toggle("on", view);
    $("tabHist").classList.toggle("on", !view);
    $("tabView").setAttribute("aria-selected", view ? "true" : "false");
    $("tabHist").setAttribute("aria-selected", view ? "false" : "true");
    $("paneView").classList.toggle("on", view);
    $("paneHist").classList.toggle("on", !view);
    if (!view) renderHistory();
    window.scrollTo(0, 0);
  }

  /* ── 단계 전환 ── */
  function showStep(id) {
    var ids = ["stepTopic", "stepForm", "stepLoading", "stepResult"];
    for (var i = 0; i < ids.length; i++) { $(ids[i]).hidden = ids[i] !== id; }
    window.scrollTo(0, 0);
  }

  /* ── 입금 확인 모드 / 관리자(미리보기) ── */
  function setPayMode(mode, save) {
    state.payMode = mode === "test" ? "test" : "real";
    var btns = $("payModeSeg").querySelectorAll("button");
    for (var i = 0; i < btns.length; i++) {
      btns[i].classList.toggle("on", btns[i].getAttribute("data-v") === state.payMode);
    }
    if (save) lsSet(LS_PAYMODE, state.payMode);
    refreshPayBox();
  }

  function applyAdminUi() {
    $("adminBadge").hidden = !state.unlocked;
    $("previewBar").hidden = !(state.unlocked && state.adminModalOpen);
  }

  function openAdminModal() {
    if (!state.unlocked) return;
    state.adminModalOpen = true;
    applyAdminUi();
  }

  function closeAdminModal() {
    state.adminModalOpen = false;
    applyAdminUi();
  }

  function unlockAdmin(switchToTest) {
    var was = state.unlocked;
    state.unlocked = true;
    lsSet(LS_UNLOCKED, "1");
    if (switchToTest && !was) setPayMode("test", true);
    state.adminModalOpen = true;
    applyAdminUi();
    refreshPayBox();
    if (!was) showToast("관리자(미리보기) 모드가 열렸습니다");
  }

  function lockAdmin() {
    state.unlocked = false;
    state.adminModalOpen = false;
    lsSet(LS_UNLOCKED, "0");
    setPayMode("real", true);
    applyAdminUi();
    showToast("관리자 모드를 숨겼습니다");
  }

  function refreshPayBox() {
    if (!state.topic) return;
    var price = priceOf(state.topic);
    var paid = price > 0;
    $("payBox").hidden = !paid;
    if (!paid) return;
    var test = state.payMode === "test";
    $("payAmount").textContent = won(price);
    var badge = $("payModeBadge");
    badge.textContent = test ? "미리보기 · 테스트" : "실제 입금 확인";
    badge.classList.toggle("test", test);
    $("testNote").hidden = !test;
    $("payPwWrap").hidden = test;
  }

  /* ── 관리자 모달: 14개 주제별 비밀번호 목록 ── */
  function renderAdminPwList() {
    var box = $("adminPwList");
    if (!box) return;
    box.innerHTML = "";
    var keys = paidTopicKeys();
    for (var i = 0; i < keys.length; i++) {
      var key = keys[i], pw = passwordOf(key);
      var row = document.createElement("div");
      row.className = "ampwrow";
      var nm = document.createElement("span");
      nm.className = "ampwname";
      nm.textContent = key;
      var cd = document.createElement("code");
      cd.className = "ampwcode";
      cd.textContent = pw;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "ampwcopy";
      btn.textContent = "복사";
      btn.setAttribute("data-pw", pw);
      btn.setAttribute("aria-label", key + " 비밀번호 복사");
      row.appendChild(nm);
      row.appendChild(cd);
      row.appendChild(btn);
      box.appendChild(row);
    }
  }

  /* ── 주제 목록 ── */
  function renderTopics() {
    var grid = $("topicGrid");
    grid.innerHTML = "";
    state.topics.forEach(function (t) {
      var b = document.createElement("button");
      b.type = "button";
      b.className = "topic" + (t.free ? " free" : "");
      b.innerHTML = esc(t.key) + ' <span class="price">' + esc(won(t.price)) + '</span><em>' + esc(t.desc) + '</em>';
      b.addEventListener("click", function () { chooseTopic(t.key); });
      grid.appendChild(b);
    });
  }

  function chooseTopic(key) {
    state.topic = key;
    var info = topicInfo(key);
    $("formTitle").textContent = key + " · 정보 입력";
    $("partnerBox").hidden = !info.partner;
    $("payChk").checked = false;
    if ($("payPw")) $("payPw").value = "";
    refreshPayBox();
    $("formErr").innerHTML = "";
    showStep("stepForm");
  }

  /* ── 시진 select, 성별 pill ── */
  function fillHours(sel) {
    sel.innerHTML = HOURS.map(function (h, i) { return '<option value="' + i + '">' + esc(h) + "</option>"; }).join("");
  }
  function bindPills(id) {
    var box = $(id);
    box.addEventListener("click", function (ev) {
      var p = ev.target.closest(".pill");
      if (!p) return;
      var all = box.querySelectorAll(".pill");
      for (var i = 0; i < all.length; i++) all[i].classList.remove("sel");
      p.classList.add("sel");
    });
  }
  function pickPill(id) {
    var s = $(id).querySelector(".pill.sel");
    return s ? s.getAttribute("data-v") : "";
  }

  /* ── 로딩 ── */
  function startLoading() {
    showStep("stepLoading");
    var i = 0, mi = 0;
    $("ganChar").textContent = GAN[0];
    $("loadingMsg").textContent = LOADING_MSGS[0];
    state.loadingTimer = window.setInterval(function () {
      i = (i + 1) % 10;
      $("ganChar").textContent = GAN[i];
    }, 420);
    state.loadingMsgTimer = window.setInterval(function () {
      mi = (mi + 1) % LOADING_MSGS.length;
      $("loadingMsg").textContent = LOADING_MSGS[mi];
    }, 1600);
  }
  function stopLoading() {
    window.clearInterval(state.loadingTimer);
    window.clearInterval(state.loadingMsgTimer);
  }

  function showFormErr(msg) {
    $("formErr").innerHTML = '<div class="err">' + esc(msg) + "</div>";
  }

  /* ── 풀이 요청 (전부 기기 안에서 계산) ── */
  function nextReadingId() {
    var id = Date.now();
    for (var guard = 0; guard < 1000; guard++) {
      var used = false;
      for (var i = 0; i < state.readings.length; i++) { if (state.readings[i].id === id) { used = true; break; } }
      if (!used) break;
      id++;
    }
    return id;
  }

  function doRead() {
    $("formErr").innerHTML = "";
    var topic = state.topic;
    if (!topic) { showStep("stepTopic"); return; }
    var info = topicInfo(topic);
    var date = $("bdate").value;
    var gender = pickPill("gender");
    if (!date) { showFormErr("생년월일을 입력해 주세요."); return; }
    if (!gender) { showFormErr("성별을 선택해 주세요."); return; }
    if (info.partner && !$("pdate").value) {
      showFormErr("상대방 생년월일을 입력해 주세요. 모르시면 다른 주제를 선택해 주세요.");
      return;
    }
    if (priceOf(topic) > 0 && state.payMode === "real") {
      if (!$("payChk").checked) {
        showFormErr('입금 완료 후 "입금을 완료했습니다"에 체크해 주세요.');
        return;
      }
      var entered = normPw($("payPw").value);
      if (!entered) {
        showFormErr("입금 확인 비밀번호를 입력해 주세요.");
        return;
      }
      if (entered !== normPw(passwordOf(topic))) {
        showFormErr("입금 확인 비밀번호가 올바르지 않습니다.");
        return;
      }
    }
    var payload = {
      topic: topic,
      name: $("name").value.trim(),
      birth: {
        date: date, cal: $("cal").value,
        time_idx: parseInt($("btime").value, 10) || 0, gender: gender
      },
      extra: $("extra").value.trim()
    };
    if (info.partner) {
      payload.partner = {
        date: $("pdate").value, cal: $("pcal").value,
        time_idx: parseInt($("ptime").value, 10) || 0, gender: pickPill("pgender"),
        name: $("pname").value.trim()
      };
    }

    var btn = $("goBtn");
    btn.disabled = true;
    startLoading();
    window.setTimeout(function () {
      var reading;
      try {
        reading = Content.buildReading(payload, Date.now());
        reading.id = nextReadingId();
        reading.followups = [];
      } catch (err) {
        stopLoading();
        btn.disabled = false;
        showStep("stepForm");
        showFormErr(err && err.message ? err.message : "사주를 계산하는 중 문제가 생겼습니다. 입력하신 생년월일을 다시 확인해 주세요.");
        return;
      }
      stopLoading();
      btn.disabled = false;
      state.readings.unshift(reading);
      if (state.readings.length > MAX_HISTORY) state.readings = state.readings.slice(0, MAX_HISTORY);
      persistReadings();
      $("histCount").textContent = String(state.readings.length);
      renderResult(reading, true);
      showStep("stepResult");
    }, 420);
  }

  /* ── 원국표 렌더 ── */
  function renderChart(chart) {
    if (!chart) return "";
    var cols = chart.pillars.map(function (p) {
      if (p.empty) {
        return '<div class="col empty"><div class="lab">' + esc(p.label) + '</div>' +
          '<div class="god">—</div><div class="hz">—</div><div class="ko">모름</div>' +
          '<div class="sep"></div><div class="hz">—</div><div class="ko">시간 미상</div><div class="god">—</div></div>';
      }
      return '<div class="col' + (p.is_day ? " day" : "") + '">' +
        '<div class="lab">' + esc(p.label) + '</div>' +
        '<div class="god">' + esc(p.stem_god) + '</div>' +
        '<div class="hz stem">' + esc(p.stem) + '</div>' +
        '<div class="ko">' + esc(p.stem_ko) + '</div>' +
        '<span class="eb ' + esc(p.stem_elem_key) + '">' + esc(p.stem_elem) + '</span>' +
        '<div class="sep"></div>' +
        '<div class="hz">' + esc(p.branch) + '</div>' +
        '<div class="ko">' + esc(p.branch_ko) + '</div>' +
        '<span class="eb ' + esc(p.branch_elem_key) + '">' + esc(p.branch_elem) + '</span>' +
        '<div class="god" style="margin-top:5px">' + esc(p.branch_god) + '</div>' +
        '</div>';
    }).join("");

    var bars = chart.elements.map(function (e) {
      return '<span class="' + esc(e.key) + '" style="width:' + e.pct + '%" title="' + esc(e.ko) + ' ' + e.pct + '%"></span>';
    }).join("");
    var legend = chart.elements.map(function (e) {
      return '<span class="lg"><span class="dot ' + esc(e.key) + '"></span>' + esc(e.ko) + ' <b>' + e.pct + '%</b> (' + esc(e.visible) + '글자)</span>';
    }).join("");

    var chips = [
      ["일간", chart.day.hanja + " " + chart.day.ko + " · " + chart.day.elem + "(" + chart.day.yinyang + ")"],
      ["강약", chart.strength + " " + chart.strength_pct + "%"],
      ["용신", chart.yongsin],
      ["희신", chart.huisun],
      ["현재 대운", chart.daewoon.pillar + " " + chart.daewoon.age],
      ["세운", chart.seun.map(function (s) { return s.year + " " + s.pillar; }).join(" / ")]
    ].map(function (c) {
      return '<span class="chip"><b>' + esc(c[0]) + '</b><span class="v">' + esc(c[1]) + "</span></span>";
    }).join("");

    return '<div class="paper">' +
      '<div class="chart-title">사주 원국표 <span>시주 · 일주 · 월주 · 년주</span></div>' +
      '<div class="palace">' + cols + '</div>' +
      '<div class="balance"><div class="bt">오행 균형 (천간·지지 지장간 가중치)</div>' +
      '<div class="bar">' + bars + '</div><div class="legend">' + legend + '</div></div>' +
      '<div class="chips">' + chips + '</div>' +
      "</div>";
  }

  /* ── 결과 렌더 ── */
  function renderResult(reading, justSaved) {
    state.current = reading;
    var meta = reading.meta || {};
    $("resultTitle").textContent = reading.title || (reading.topic + " 풀이");
    $("resultDate").textContent = reading.created_at || "";
    $("savedNote").innerHTML = justSaved
      ? "상담 기록에 <b>저장되었습니다</b> · 상담 기록 탭에서 다시 볼 수 있어요"
      : "상담 기록에 <b>저장된 풀이</b>입니다";

    var metaLine = esc(meta.name || "고객") + " 님 · " + esc(meta.birth_label || "") +
      (meta.hour_known ? " · " + esc(meta.hour_label) : " · 시간 모름") +
      (meta.age != null ? " · " + meta.age + "세" : "");
    if (meta.partner_label) {
      metaLine += "<br>상대: " + esc(meta.partner_name || "상대방") + " · " + esc(meta.partner_label) +
        (meta.compat_score ? " · 궁합 " + meta.compat_score + "점(" + esc(meta.compat_band || "") + ")" : "");
    }
    var metaCard = '<div class="paper" style="padding:13px 16px"><div style="font-size:13px;color:#5c5342;line-height:1.65">' + metaLine + "</div></div>";
    $("chartWrap").innerHTML = metaCard + renderChart(reading.chart);

    var secHtml = (reading.sections || []).map(function (s, i) {
      return '<div class="paper"><div class="sec-title"><span class="num">' + String(i + 1).padStart(2, "0") + '</span><span>' + esc(s.title) + "</span></div>" +
        '<div class="sec-body">' + esc(s.body) + "</div></div>";
    }).join("");
    $("sectionsWrap").innerHTML = secHtml;

    renderFollowups(reading.followups || []);
    $("follow").value = "";
    $("resultErr").innerHTML = "";
  }

  function renderFollowups(list) {
    var html = (list || []).map(function (f) {
      return '<div class="qa"><div class="q"><b>Q.</b>' + esc(f.q) +
        (f.at ? '<span class="qtime">' + esc(f.at) + "</span>" : "") + '</div>' +
        '<div class="paper"><div class="sec-body">' + esc(f.a) + "</div></div></div>";
    }).join("");
    $("followupsWrap").innerHTML = html;
  }

  function updateStoredReading(reading) {
    for (var i = 0; i < state.readings.length; i++) {
      if (state.readings[i].id === reading.id) { state.readings[i] = reading; break; }
    }
    persistReadings();
  }

  /* ── 추가 질문 (기기 안에서 즉시 생성) ── */
  function doFollow() {
    $("resultErr").innerHTML = "";
    var q = $("follow").value.trim();
    if (!q) { $("resultErr").innerHTML = '<div class="err">질문을 먼저 적어 주세요.</div>'; return; }
    if (!state.current || !state.current.id || !state.current.inputs) {
      $("resultErr").innerHTML = '<div class="err">풀이 기록을 찾을 수 없습니다.</div>';
      return;
    }
    var btn = $("followBtn");
    btn.disabled = true;
    btn.textContent = "풀이 중…";
    window.setTimeout(function () {
      try {
        var f = Content.answerFollowFor(state.current, q, Date.now());
        var list = (state.current.followups || []).concat([f]);
        if (list.length > MAX_FOLLOWUPS) list = list.slice(list.length - MAX_FOLLOWUPS);
        state.current.followups = list;
        updateStoredReading(state.current);
        renderFollowups(state.current.followups);
        $("follow").value = "";
        var el = $("followupsWrap").lastElementChild;
        if (el && el.scrollIntoView) el.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (err) {
        $("resultErr").innerHTML = '<div class="err">' +
          esc(err && err.message ? err.message : "답변을 만들지 못했습니다. 잠시 후 다시 시도해 주세요.") + "</div>";
      }
      btn.disabled = false;
      btn.textContent = "추가 질문하기";
    }, 80);
  }

  /* ── 복사 (클립보드 → execCommand → 선택 시트 순서로 폴백) ── */
  function execCopy(text) {
    var ok = false;
    var ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.left = "-9999px";
    ta.style.top = "0";
    document.body.appendChild(ta);
    try {
      ta.focus();
      ta.select();
      if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
      ok = !!(document.execCommand && document.execCommand("copy"));
    } catch (e) { ok = false; }
    try { document.body.removeChild(ta); } catch (e) {}
    return ok;
  }

  function openCopySheet(text, title) {
    var sheet = $("copySheet");
    $("copySheetTitle").textContent = title || "복사용 텍스트";
    var ta = $("copySheetText");
    ta.value = text;
    sheet.hidden = false;
    try {
      ta.focus();
      ta.select();
      if (ta.setSelectionRange) ta.setSelectionRange(0, text.length);
    } catch (e) {}
  }

  function copyText(text, okCb, sheetTitle) {
    var finished = false;
    function done(ok) {
      if (finished) return;
      finished = true;
      if (ok) { if (okCb) okCb(); return; }
      if (execCopy(text)) { if (okCb) okCb(); }
      else openCopySheet(text, sheetTitle);
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        navigator.clipboard.writeText(text).then(function () { done(true); }, function () { done(false); });
        window.setTimeout(function () { if (!finished) done(false); }, 900);
        return;
      } catch (e) { /* fall through */ }
    }
    done(false);
  }

  function buildPlainText() {
    var r = state.current;
    if (!r) return "";
    var lines = [];
    var m = r.meta || {};
    lines.push("★ " + (r.title || r.topic + " 풀이"));
    lines.push((m.name || "고객") + " 님 · " + (m.birth_label || "") + (m.hour_known ? " · " + m.hour_label : " · 시간 모름"));
    if (m.partner_label) {
      lines.push("상대: " + (m.partner_name || "상대방") + " · " + m.partner_label + (m.compat_score ? " · 궁합 " + m.compat_score + "점" : ""));
    }
    lines.push("");
    if (r.chart) {
      var c = r.chart;
      var cols = c.pillars.map(function (p) {
        return p.empty ? (p.label + ": 모름") : (p.label + " " + p.stem + p.branch + "(" + p.stem_elem + p.branch_elem + ")");
      }).join(" | ");
      lines.push("[사주 원국] " + cols);
      lines.push("[오행] " + c.elements.map(function (e) { return e.ko + " " + e.pct + "%"; }).join(", "));
      lines.push("[일간] " + c.day.hanja + " " + c.day.ko + " · 강약 " + c.strength + " · 용신 " + c.yongsin);
      lines.push("");
    }
    (r.sections || []).forEach(function (s) {
      lines.push("■ " + s.title);
      lines.push(s.body);
      lines.push("");
    });
    (r.followups || []).forEach(function (f) {
      lines.push("Q. " + f.q);
      lines.push(f.a);
      lines.push("");
    });
    return lines.join("\n");
  }

  /* ── 상담 기록 (localStorage) ── */
  function isReading(o) {
    return !!(o && typeof o === "object" && typeof o.topic === "string" && Array.isArray(o.sections));
  }

  function loadReadings() {
    state.readings = [];
    var raw = lsGet(LS_READINGS);
    if (raw) {
      try {
        var arr = JSON.parse(raw);
        if (Array.isArray(arr)) state.readings = arr.filter(isReading).slice(0, MAX_HISTORY);
      } catch (e) { state.readings = []; }
    }
    $("histCount").textContent = String(state.readings.length);
  }

  function persistReadings() {
    var list = state.readings.slice(0, MAX_HISTORY);
    if (!list.length) {
      try { window.localStorage.setItem(LS_READINGS, "[]"); return true; } catch (e) { return false; }
    }
    for (var n = list.length; n >= 1; n--) {
      try {
        window.localStorage.setItem(LS_READINGS, JSON.stringify(list.slice(0, n)));
        return true;
      } catch (e) { /* 용량 초과 시 오래된 기록부터 줄여 재시도 */ }
    }
    return false;
  }

  function renderHistory() {
    var box = $("histList");
    $("histCount").textContent = String(state.readings.length);
    if (!state.readings.length) {
      box.innerHTML = '<div class="empty-hist">아직 저장된 상담 기록이 없습니다.<br>첫 사주풀이를 받아 보세요.</div>' +
        '<div style="text-align:center"><button type="button" class="linkbtn" id="goFirstBtn">사주 보러 가기</button></div>';
      var go = $("goFirstBtn");
      if (go) go.addEventListener("click", function () { showTab("view"); showStep("stepTopic"); state.topic = null; });
      return;
    }
    box.innerHTML = "";
    state.readings.forEach(function (it) {
      var item = document.createElement("div");
      item.className = "hitem";
      var info = topicInfo(it.topic);
      var main = document.createElement("button");
      main.type = "button";
      main.className = "hmain";
      main.innerHTML = '<div class="htop"><span class="badge' + (info.free ? " free" : "") + '">' + esc(it.topic) + '</span>' +
        '<span class="htitle">' + esc(it.title || it.topic) + "</span></div>" +
        '<div class="hmeta">' + esc(it.name ? it.name + " 님 · " : "") + esc(it.birth_label || "") + " · " + esc(it.created_at || "") + "</div>" +
        '<div class="hprev">' + esc(it.preview || "") + "</div>";
      main.addEventListener("click", function () { openReading(it.id); });
      var del = document.createElement("button");
      del.type = "button";
      del.className = "hdel";
      del.textContent = "삭제";
      del.addEventListener("click", function (ev) {
        ev.stopPropagation();
        if (state.histPendingDelete === it.id) {
          state.histPendingDelete = null;
          deleteReading(it.id);
        } else {
          state.histPendingDelete = it.id;
          del.classList.add("confirm");
          del.textContent = "정말 삭제";
          window.setTimeout(function () {
            if (state.histPendingDelete === it.id) {
              state.histPendingDelete = null;
              del.classList.remove("confirm");
              del.textContent = "삭제";
            }
          }, 2600);
        }
      });
      item.appendChild(main);
      item.appendChild(del);
      box.appendChild(item);
    });
  }

  function openReading(id) {
    var found = null;
    for (var i = 0; i < state.readings.length; i++) { if (state.readings[i].id === id) { found = state.readings[i]; break; } }
    if (!found) { showToast("기록을 찾지 못했습니다"); renderHistory(); return; }
    showTab("view");
    $("chartWrap").innerHTML = "";
    $("sectionsWrap").innerHTML = "";
    $("followupsWrap").innerHTML = "";
    renderResult(found, false);
    showStep("stepResult");
  }

  function deleteReading(id) {
    state.readings = state.readings.filter(function (r) { return r.id !== id; });
    if (state.current && state.current.id === id) state.current = null;
    persistReadings();
    renderHistory();
    showToast("기록을 삭제했습니다");
  }

  /* ── 홈 화면 추가 안내 / 설치 프롬프트 ── */
  function isStandalone() {
    return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
      window.navigator.standalone === true;
  }
  function isIOS() {
    var ua = navigator.userAgent || "";
    return /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  }

  function setupInstallUi() {
    if (isStandalone()) return;
    if (lsGet(LS_INSTALL) === "1") return;
    var ios = isIOS();
    $("installTipText").innerHTML = ios
      ? "아이폰 Safari에서 아래 <b>공유</b> 버튼 → <b>홈 화면에 추가</b>를 누르면 주소창 없이 앱처럼 열립니다."
      : "Chrome 오른쪽 위 <b>⋮ 메뉴</b> → <b>앱 설치</b>(또는 홈 화면에 추가)를 누르면 앱처럼 설치됩니다.";
    $("footTip").textContent = ios
      ? "아이폰: 공유 → 홈 화면에 추가하면 오프라인에서도 열립니다."
      : "Chrome 메뉴 → 앱 설치로 추가하면 오프라인에서도 열립니다.";
    $("installCard").hidden = false;
    $("installBtn").hidden = !state.deferredPrompt;
  }

  function dismissInstallUi() {
    lsSet(LS_INSTALL, "1");
    $("installCard").hidden = true;
    $("footTip").textContent = "";
  }

  function bindInstall() {
    window.addEventListener("beforeinstallprompt", function (e) {
      e.preventDefault();
      state.deferredPrompt = e;
      setupInstallUi();
    });
    window.addEventListener("appinstalled", function () {
      state.deferredPrompt = null;
      $("installCard").hidden = true;
      $("footTip").textContent = "";
      showToast("홈 화면에 설치되었습니다");
    });
    $("installBtn").addEventListener("click", function () {
      var p = state.deferredPrompt;
      if (!p) return;
      state.deferredPrompt = null;
      $("installBtn").hidden = true;
      try {
        p.prompt();
        if (p.userChoice && p.userChoice.then) {
          p.userChoice.then(function (choice) {
            if (choice && choice.outcome === "accepted") { $("installCard").hidden = true; }
          });
        }
      } catch (e) {}
    });
    $("installClose").addEventListener("click", dismissInstallUi);
  }

  /* ── Service Worker ── */
  function registerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("./sw.js", { scope: "./" }).catch(function () {});
    });
  }

  /* ── 초기화 ── */
  function isPreviewUrl(search) {
    // URLSearchParams 없이도 "?preview=1" 을 읽는다 (구형 웹뷰 대비)
    var s = String(search || "");
    var q = s.indexOf("?");
    if (q !== -1) s = s.slice(q + 1);
    var parts = s.split("&");
    for (var i = 0; i < parts.length; i++) {
      var kv = parts[i].split("=");
      var k = kv[0] || "";
      try { k = decodeURIComponent(k); } catch (e) {}
      if (k === "preview") {
        var v = kv.length > 1 ? kv[1] : "";
        try { v = decodeURIComponent(v); } catch (e) {}
        if (v === "1" || v === "true" || v === "yes") return true;
      }
    }
    return false;
  }

  function init() {
    state.topics = Content.topicsPayload();
    var acct = ACCOUNT;
    $("acctText").textContent = acct.bank + " " + acct.number + " (" + acct.holder + ")";

    // 관리자(미리보기) 상태
    var urlPreview = isPreviewUrl(window.location.search);
    state.unlocked = urlPreview || lsGet(LS_UNLOCKED) === "1";
    var savedMode = lsGet(LS_PAYMODE);
    state.payMode = urlPreview ? "test" : (savedMode === "test" ? "test" : "real");
    if (urlPreview) lsSet(LS_UNLOCKED, "1");
    state.adminModalOpen = state.unlocked;

    renderTopics();
    renderAdminPwList();
    fillHours($("btime"));
    fillHours($("ptime"));
    bindPills("gender");
    bindPills("pgender");

    setPayMode(state.payMode, false);
    if (urlPreview) setPayMode("test", true);
    applyAdminUi();

    $("tabView").addEventListener("click", function () { showTab("view"); });
    $("tabHist").addEventListener("click", function () { showTab("hist"); });

    $("payModeSeg").addEventListener("click", function (ev) {
      var b = ev.target.closest("button[data-v]");
      if (b) setPayMode(b.getAttribute("data-v"), true);
    });
    $("adminCloseBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      closeAdminModal();
    });
    $("adminHideBtn").addEventListener("click", function (ev) {
      ev.stopPropagation();
      lockAdmin();
    });
    $("adminBadge").addEventListener("click", function () { openAdminModal(); });
    $("previewBar").addEventListener("click", function (ev) {
      if (ev.target === $("previewBar")) closeAdminModal();
    });
    $("adminPwList").addEventListener("click", function (ev) {
      var b = ev.target && ev.target.closest ? ev.target.closest("button") : null;
      if (!b) return;
      var pw = b.getAttribute("data-pw");
      if (!pw) return;
      copyText(pw, function () {
        b.textContent = "복사됨";
        window.setTimeout(function () { if (b.textContent === "복사됨") b.textContent = "복사"; }, 1400);
      }, "비밀번호 복사");
    });
    $("adminCopyAllBtn").addEventListener("click", function () {
      var btn = $("adminCopyAllBtn");
      var keys = paidTopicKeys();
      var lines = [];
      for (var i = 0; i < keys.length; i++) lines.push(keys[i] + " " + passwordOf(keys[i]));
      copyText(lines.join("\n"), function () {
        btn.textContent = "복사됨";
        window.setTimeout(function () { if (btn.textContent === "복사됨") btn.textContent = "전체 복사"; }, 1400);
      }, "주제별 비밀번호 전체");
    });

    // 헤더 낙관 5연속 탭 → 관리자(테스트) 모드 토글
    $("sealMark").addEventListener("click", function () {
      state.sealTaps++;
      window.clearTimeout(state.sealTimer);
      state.sealTimer = window.setTimeout(function () { state.sealTaps = 0; }, 2200);
      if (state.sealTaps >= 5) {
        state.sealTaps = 0;
        window.clearTimeout(state.sealTimer);
        unlockAdmin(true);
      }
    });

    $("goBtn").addEventListener("click", doRead);
    $("backTopicBtn").addEventListener("click", function () { showStep("stepTopic"); state.topic = null; });
    $("followBtn").addEventListener("click", doFollow);
    $("resetBtn").addEventListener("click", function () {
      state.current = null;
      state.topic = null;
      $("extra").value = "";
      $("follow").value = "";
      $("sectionsWrap").innerHTML = "";
      $("chartWrap").innerHTML = "";
      $("followupsWrap").innerHTML = "";
      showStep("stepTopic");
    });
    $("copyAllBtn").addEventListener("click", function () {
      var btn = $("copyAllBtn");
      copyText(buildPlainText(), function () {
        btn.textContent = "복사됨";
        window.setTimeout(function () { btn.textContent = "전체 복사"; }, 1500);
      }, "풀이 전체 복사");
    });
    $("copyAcctBtn").addEventListener("click", function () {
      var btn = $("copyAcctBtn");
      copyText(acct.bank.replace("은행", "") + " " + acct.number + " " + acct.holder, function () {
        btn.textContent = "복사됨";
        window.setTimeout(function () { btn.textContent = "계좌 복사"; }, 1500);
      }, "계좌번호 복사");
    });
    $("copySheetClose").addEventListener("click", function () { $("copySheet").hidden = true; });

    loadReadings();
    bindInstall();
    setupInstallUi();
    registerServiceWorker();
    showStep("stepTopic");
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
