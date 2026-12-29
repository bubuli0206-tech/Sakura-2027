/*!
 * test_ui.js — 브라우저 없이 app.js UI 흐름을 검증하는 DOM 스모크 테스트
 *
 * QuickJS(파이썬 quickjs 패키지)에서 실행하는 경량 DOM 셰임 위에서
 * index.html + app.js 를 실제로 불러 다음 흐름을 확인한다.
 *   1) 초기 화면: 주제 15개, 기본 '비밀번호 입력' 모드(미리보기 바 숨김)
 *   2) 주제 선택 → 폼 → 비밀번호 없이/오답/다른 주제 비번은 차단, 입금 체크박스는 없음
 *   3) 정답 비밀번호 → 풀이 → 원국표·카드·기록 저장(localStorage), 가격 15,000/5,000원
 *   4) 추가 질문 → 답변 생성·기록 갱신
 *   5) 상담 기록 탭: 열람·삭제
 *   6) 낙관 5연속 탭 → 관리자 모달: 주제별 비밀번호 수정·🎲 랜덤 생성·📋 링크+비번 복사·해시 링크 검증
 *   7) ?preview=1 로 열기 → 테스트 모드 + 미리보기 바 표시
 *   8) 전체 복사(execCommand 폴백 / 복사 시트 폴백)
 *   9) app.js 가 참조하는 모든 id 가 index.html 에 존재, 2027년 운세 문구
 *
 * 실행: python3 run_ui_test.py   (Node 가 있으면 node test_ui.js)
 */
(function (global) {
  "use strict";

  var RESULT = { checks: 0, passed: 0, failed: 0, failures: [], groups: {} };

  function group(name) {
    if (!RESULT.groups[name]) RESULT.groups[name] = { checks: 0, passed: 0, failed: 0 };
    return RESULT.groups[name];
  }
  function ok(label, cond, detail, gname) {
    var g = group(gname || "ui");
    RESULT.checks++; g.checks++;
    if (cond) { RESULT.passed++; g.passed++; }
    else {
      RESULT.failed++; g.failed++;
      if (RESULT.failures.length < 50) RESULT.failures.push({ label: label, detail: detail || "" });
    }
  }
  function eq(label, actual, expected, gname) {
    ok(label, actual === expected, "expected " + JSON.stringify(expected) + ", got " + JSON.stringify(actual), gname);
  }

  function loadSources() {
    if (typeof require === "function" && typeof module !== "undefined" && typeof __dirname !== "undefined") {
      var fs = require("fs"), path = require("path");
      return {
        html: fs.readFileSync(path.join(__dirname, "index.html"), "utf8"),
        app: fs.readFileSync(path.join(__dirname, "app.js"), "utf8"),
        saju: fs.readFileSync(path.join(__dirname, "saju.js"), "utf8"),
        content: fs.readFileSync(path.join(__dirname, "content.js"), "utf8")
      };
    }
    if (global.__SOURCES__) return global.__SOURCES__;
    throw new Error("sources missing");
  }

  /* ─────────────── 경량 DOM 셰임 ─────────────── */
  function makeClassList(el) {
    function list() { return String(el.className || "").split(/\s+/).filter(Boolean); }
    return {
      contains: function (c) { return list().indexOf(c) !== -1; },
      add: function (c) { var s = list(); if (s.indexOf(c) === -1) s.push(c); el.className = s.join(" "); },
      remove: function (c) { el.className = list().filter(function (x) { return x !== c; }).join(" "); },
      toggle: function (c, force) {
        var want = (force === undefined) ? !this.contains(c) : !!force;
        if (want) this.add(c); else this.remove(c);
        return want;
      }
    };
  }

  function matches(el, sel) {
    if (!el || !el.tagName) return false;
    if (sel.charAt(0) === ".") {
      var parts = sel.slice(1).split(".");
      for (var i = 0; i < parts.length; i++) {
        if (!el.classList.contains(parts[i])) return false;
      }
      return true;
    }
    var m = /^([a-zA-Z]+)\[([a-zA-Z0-9_-]+)\]$/.exec(sel);
    if (m) {
      return el.tagName === m[1].toUpperCase() && el.attributes[m[2]] !== undefined && el.attributes[m[2]] !== null;
    }
    return el.tagName === sel.toUpperCase();
  }

  function makeEl(id, tag) {
    var el = {
      id: id || "",
      tagName: String(tag || "div").toUpperCase(),
      parentNode: null,
      children: [],
      attributes: {},
      dataset: {},
      style: {},
      _innerHTML: "",
      _textContent: "",
      hidden: false,
      disabled: false,
      value: "",
      checked: false,
      className: "",
      _listeners: {},
      scrollIntoView: function () {},
      focus: function () {},
      select: function () {},
      setSelectionRange: function () {},
      addEventListener: function (type, fn) {
        (this._listeners[type] = this._listeners[type] || []).push(fn);
      },
      setAttribute: function (k, v) {
        this.attributes[k] = String(v);
        if (k === "class") this.className = String(v);
        if (k.indexOf("data-") === 0) this.dataset[k.slice(5)] = String(v);
      },
      getAttribute: function (k) {
        if (k === "class") return this.className;
        if (this.attributes[k] !== undefined) return this.attributes[k];
        if (k.indexOf("data-") === 0 && this.dataset[k.slice(5)] !== undefined) return this.dataset[k.slice(5)];
        return null;
      },
      appendChild: function (c) { c.parentNode = this; this.children.push(c); return c; },
      removeChild: function (c) {
        var i = this.children.indexOf(c);
        if (i !== -1) this.children.splice(i, 1);
        return c;
      },
      querySelectorAll: function (sel) {
        var out = [];
        (function walk(node) {
          for (var i = 0; i < node.children.length; i++) {
            var c = node.children[i];
            if (matches(c, sel)) out.push(c);
            walk(c);
          }
        })(this);
        return out;
      },
      querySelector: function (sel) {
        var all = this.querySelectorAll(sel);
        return all.length ? all[0] : null;
      },
      closest: function (sel) {
        var n = this;
        while (n) {
          if (matches(n, sel)) return n;
          n = n.parentNode;
        }
        return null;
      },
      dispatch: function (type, extra, thisArg) {
        var ev = {
          type: type, target: this, currentTarget: thisArg || this,
          stopPropagation: function () { this._stopped = true; },
          preventDefault: function () {}
        };
        if (extra) for (var k in extra) ev[k] = extra[k];
        var list = (thisArg || this)._listeners[type] || [];
        for (var i = 0; i < list.length; i++) list[i].call(thisArg || this, ev);
      }
    };
    Object.defineProperty(el, "innerHTML", {
      get: function () { return this._innerHTML; },
      set: function (v) { this._innerHTML = String(v); if (v === "") this.children = []; }
    });
    Object.defineProperty(el, "textContent", {
      get: function () { return this._textContent || String(this._innerHTML).replace(/<[^>]*>/g, ""); },
      set: function (v) { this._textContent = String(v); }
    });
    Object.defineProperty(el, "lastElementChild", {
      get: function () { return this.children.length ? this.children[this.children.length - 1] : null; }
    });
    el.classList = makeClassList(el);
    return el;
  }

  function addPills(box, values) {
    if (!box) return;
    for (var i = 0; i < values.length; i++) {
      var p = makeEl("", "button");
      p.className = "pill";
      p.setAttribute("data-v", values[i]);
      p.parentNode = box;
      box.children.push(p);
    }
  }
  function addSeg(box, values) {
    if (!box) return;
    for (var i = 0; i < values.length; i++) {
      var b = makeEl("", "button");
      b.className = i === 0 ? "on" : "";
      b.setAttribute("data-v", values[i]);
      b.parentNode = box;
      box.children.push(b);
    }
  }

  function createEnvironment(src, options) {
    options = options || {};
    var elements = {};
    var idRe = /<([a-zA-Z][a-zA-Z0-9]*)[^>]*\bid="([^"]+)"/g;
    var m;
    while ((m = idRe.exec(src.html))) {
      var id = m[2];
      elements[id] = makeEl(id, m[1]);
    }
    // index.html 안에 정적으로 들어 있는 pill/seg 버튼들
    addPills(elements.gender, ["남성", "여성"]);
    addPills(elements.pgender, ["남성", "여성"]);
    addSeg(elements.payModeSeg, ["test", "real"]);
    // 초기 hidden 속성이 있는 요소들
    ["previewBar", "stepForm", "stepLoading", "stepResult", "partnerBox", "payBox", "payPwWrap", "testNote",
      "installCard", "installBtn", "adminBadge", "toast", "copySheet"].forEach(function (k) {
      if (elements[k]) elements[k].hidden = true;
    });

    var storage = options.storage || {};
    var timers = [];
    var timerSeq = 0;
    var clock = 0;
    var intervals = [];
    var clipboardText = null;
    var execCopyOk = options.execCopyOk !== false;
    var clipboardAvailable = !!options.clipboard;

    function flush(advance) {
      var target = clock + (advance || 0);
      for (;;) {
        var pick = -1;
        for (var i = 0; i < timers.length; i++) {
          var t = timers[i];
          if (t.cancelled || t.due > target) continue;
          if (pick === -1 || t.due < timers[pick].due) pick = i;
        }
        if (pick === -1) break;
        var cur = timers[pick];
        cur.cancelled = true;
        clock = cur.due;
        cur.fn();
      }
      clock = target;
    }

    var document = {
      readyState: "complete",
      body: makeEl("body", "body"),
      getElementById: function (id) { return elements[id] || null; },
      createElement: function (tag) { return makeEl("", tag); },
      addEventListener: function () {},
      execCommand: function (cmd) {
        if (cmd === "copy" && execCopyOk) {
          // 임시 textarea 는 body 에 붙였다 떨어지므로 값만 캡처할 수 없음 → 호출자가 text 로 검사
          return true;
        }
        return false;
      }
    };
    // execCopy 가 만든 textarea 의 value 를 캡처하기 위해 appendChild 훅
    var lastCopied = null;
    document.body.appendChild = function (c) {
      if (c && c.tagName === "TEXTAREA") lastCopied = c.value;
      return c;
    };
    document.body.removeChild = function (c) { return c; };

    var localStorage = {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(storage, k) ? storage[k] : null; },
      setItem: function (k, v) { storage[k] = String(v); },
      removeItem: function (k) { delete storage[k]; }
    };

    var win = global;
    win.window = win;
    win.document = document;
    win.localStorage = localStorage;
    win.location = { search: options.search || "", href: "https://example.github.io/saju-app/" + (options.search || "") };
    win.navigator = {
      userAgent: options.userAgent || "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0 Mobile Safari/537.36",
      platform: "Linux armv8l",
      maxTouchPoints: 5,
      standalone: undefined,
      serviceWorker: undefined,
      clipboard: clipboardAvailable ? {
        writeText: function (t) {
          clipboardText = t;
          return { then: function (res, rej) { if (res) res(); return { catch: function () {} }; } };
        }
      } : undefined
    };
    win.matchMedia = function () { return { matches: !!options.standalone }; };
    win.scrollTo = function () {};
    win.addEventListener = function () {};
    win.setTimeout = function (fn, ms) {
      var id = ++timerSeq;
      timers.push({ id: id, fn: fn, due: clock + (ms || 0), cancelled: false });
      return id;
    };
    win.clearTimeout = function (id) {
      for (var i = 0; i < timers.length; i++) if (timers[i].id === id) timers[i].cancelled = true;
    };
    win.setInterval = function (fn, ms) {
      var id = ++timerSeq;
      intervals.push({ id: id, fn: fn, cancelled: false });
      return id;
    };
    win.clearInterval = function (id) {
      for (var i = 0; i < intervals.length; i++) if (intervals[i].id === id) intervals[i].cancelled = true;
    };
    try { win.URLSearchParams = URLSearchParams; } catch (e) {}

    // 엔진 로드
    (0, eval)(src.saju);
    (0, eval)(src.content);
    // app.js 로드 → readyState complete 이므로 즉시 init()
    (0, eval)(src.app);

    return {
      elements: elements, storage: storage, flush: flush,
      document: document,
      getLastCopied: function () { return lastCopied; },
      getClipboardText: function () { return clipboardText; },
      $: function (id) { return elements[id]; }
    };
  }

  function run() {
    var src = loadSources();
    var g = "ui";

    // ── 0) 정적 검사: app.js 가 참조하는 id 가 index.html 에 모두 있는가 ──
    (function () {
      var ids = {};
      var re = /<[^>]*\bid="([^"]+)"/g, m;
      while ((m = re.exec(src.html))) ids[m[1]] = true;
      // app.js 안의 innerHTML 문자열로 동적으로 만드는 id(예: goFirstBtn)도 허용
      var dynRe = /\bid=\\?"([A-Za-z0-9_]+)\\?"/g;
      while ((m = dynRe.exec(src.app))) ids[m[1]] = true;
      var refRe = /\$\("([^"]+)"\)/g;
      var missing = [], seen = {};
      while ((m = refRe.exec(src.app))) {
        seen[m[1]] = true;
        if (!ids[m[1]]) missing.push(m[1]);
      }
      ok("static.all_ids_exist", missing.length === 0, "index.html 에 없는 id: " + missing.join(", "), g);
      ok("static.id_count", Object.keys(seen).length > 20, "ids referenced: " + Object.keys(seen).length, g);
      // index.html 필수 메타/링크
      ["apple-mobile-web-app-capable", "apple-mobile-web-app-status-bar-style", "apple-touch-icon",
        "manifest", "Noto+Serif+KR", "Noto+Sans+KR", "theme-color", "viewport-fit=cover"].forEach(function (k) {
        ok("static.html_has_" + k, src.html.indexOf(k) !== -1, k + " missing in index.html", g);
      });
      ok("static.html_no_absolute_asset", !/src="\/(?!\/)/.test(src.html) && !/href="\/(?!\/)/.test(src.html),
        "루트 절대경로(/...) 자산이 있으면 GitHub Pages 서브패스에서 깨진다", g);
      ok("static.no_external_api", src.app.indexOf("fetch(") === -1 && src.app.indexOf("XMLHttpRequest") === -1,
        "app.js 가 외부 API 를 호출하면 안 된다", g);
    })();

    // ── 1) 초기 화면 + 기본 실제 모드 ──
    var storage = {};
    var env = createEnvironment(src, { storage: storage });
    var e = env.$;
    ok("init.topicGrid_15", e("topicGrid").children.length === 15, "topics: " + e("topicGrid").children.length, g);
    ok("init.topicGrid_first_free_full", /무료사주/.test(e("topicGrid").children[2].innerHTML) && / free/.test(e("topicGrid").children[2].className), "무료사주 카드 위치/클래스", g);
    eq("init.previewBar_hidden", e("previewBar").hidden, true, g);
    eq("init.adminBadge_hidden", e("adminBadge").hidden, true, g);
    eq("init.histCount_0", e("histCount").textContent, "0", g);
    eq("init.acctText", e("acctText").textContent, "신한은행 110-214-365329 (김철호)", g);
    eq("init.stepTopic_visible", e("stepTopic").hidden, false, g);
    ok("init.hours_13", /<option value="12">/.test(e("btime").innerHTML) && /모름/.test(e("btime").innerHTML), "시진 옵션", g);
    ok("init.installCard_shown", e("installCard").hidden === false, "홈 화면 추가 안내가 보여야 함", g);
    ok("init.installTip_android", /앱 설치/.test(e("installTipText").innerHTML), e("installTipText").innerHTML, g);
    ok("init.footTip", e("footTip").textContent.length > 0, "footer tip", g);

    // ── 2) 무료사주 선택: 상대방 박스·입금 박스 숨김 ──
    e("topicGrid").children[2].dispatch("click");
    eq("free.formTopic", e("formTitle").textContent, "무료사주 · 정보 입력", g);
    eq("free.partnerBox_hidden", e("partnerBox").hidden, true, g);
    eq("free.payBox_hidden", e("payBox").hidden, true, g);
    eq("free.stepForm_visible", e("stepForm").hidden, false, g);

    // ── 3) 종합사주 선택: 입금 박스 표시, 실제 모드 ──
    e("backTopicBtn").dispatch("click");
    e("topicGrid").children[0].dispatch("click"); // 종합사주
    eq("paid.formTopic", e("formTitle").textContent, "종합사주 · 정보 입력", g);
    eq("paid.payBox_visible", e("payBox").hidden, false, g);
    eq("paid.payAmount", e("payAmount").textContent, "15,000원", g);
    eq("paid.badge_real", e("payModeBadge").textContent, "비밀번호 입력", g);
    eq("paid.testNote_hidden", e("testNote").hidden, true, g);
    eq("paid.pwField_visible", e("payPwWrap").hidden, false, g);
    ok("paid.pwPlaceholder", /id="payPw"[^>]*placeholder="안내받으신 비밀번호 입력"/.test(src.html), "#payPw placeholder", g);
    ok("paid.no_paychk_html", src.html.indexOf("payChk") === -1 && src.html.indexOf("입금을 완료") === -1 && src.app.indexOf("payChk") === -1, "payChk · 입금을 완료 문구가 남아 있으면 안 된다", g);
    ok("paid.pwInPayBox", src.html.indexOf("id=\"payBox\"") < src.html.indexOf("id=\"payPw\"") && src.html.indexOf("id=\"payPw\"") < src.html.indexOf("id=\"name\""), "비밀번호 필드는 입금 박스 안", g);
    ok("paid.acct_kept", src.html.indexOf("신한은행 110-214-365329 (김철호)") !== -1, "계좌 안내", g);

    // 입력값
    e("name").value = "김철호";
    e("bdate").value = "1982-02-06";
    e("cal").value = "양력";
    e("btime").value = "0";
    var pills = e("gender").children;
    pills[0].dispatch("click", { target: pills[0] }, e("gender"));
    ok("gender.pill_selected", pills[0].classList.contains("sel"), "남성 선택", g);

    // 비밀번호 없이 제출 → 차단
    e("goBtn").dispatch("click");
    ok("gate.msg_shown", /비밀번호를 입력해 주세요\./.test(e("formErr").innerHTML), e("formErr").innerHTML, g);
    eq("gate.no_result_yet", e("stepResult").hidden, true, g);
    eq("gate.no_history", storage["saju_pwa_readings_v1"] == null, true, g);

    // 오답 → 차단
    e("payPw").value = "X9X9X9";
    e("goBtn").dispatch("click");
    ok("pw.wrong_blocked", /비밀번호가 올바르지 않습니다\./.test(e("formErr").innerHTML), e("formErr").innerHTML, g);
    eq("pw.wrong_no_result", e("stepResult").hidden, true, g);
    eq("pw.wrong_no_history", storage["saju_pwa_readings_v1"] == null, true, g);

    // 다른 주제(신년운세) 비밀번호 → 차단
    e("payPw").value = "N7P318";
    e("goBtn").dispatch("click");
    ok("pw.other_topic_blocked", /비밀번호가 올바르지 않습니다\./.test(e("formErr").innerHTML), e("formErr").innerHTML, g);
    eq("pw.other_topic_no_result", e("stepResult").hidden, true, g);

    // 정답(소문자·앞뒤 공백)만으로 통과 — 입금 체크 없음
    e("payPw").value = "  m8k429 ";
    e("goBtn").dispatch("click");
    eq("read.loading_shown", e("stepLoading").hidden, false, g);
    env.flush(500);
    eq("read.stepResult_visible", e("stepResult").hidden, false, g);
    eq("read.title", e("resultTitle").textContent, "종합사주 풀이 · 2027년 운세 (2026년 비교)", g);
    ok("read.has_2027_compare", /2027년 정미년/.test(e("sectionsWrap").innerHTML) && /2026년 병오년의 흐름과 비교하면 2027년 정미년에는/.test(e("sectionsWrap").innerHTML), "2027년 정미년 중심 · 2026년 병오년 비교", g);
    ok("read.chart_has_원국표", /사주 원국표/.test(e("chartWrap").innerHTML), "chart card", g);
    ok("read.chart_has_8글자", /壬/.test(e("chartWrap").innerHTML) && /庚/.test(e("chartWrap").innerHTML) && /申/.test(e("chartWrap").innerHTML), "壬戌·壬寅·庚申", g);
    ok("read.chart_has_chips", /일간/.test(e("chartWrap").innerHTML) && /강약/.test(e("chartWrap").innerHTML) && /용신/.test(e("chartWrap").innerHTML) && /세운/.test(e("chartWrap").innerHTML) && /현재 대운/.test(e("chartWrap").innerHTML), "chips", g);
    ok("read.chart_has_balance", /오행 균형/.test(e("chartWrap").innerHTML) && /bar/.test(e("chartWrap").innerHTML), "balance bar", g);
    ok("read.sections_15", (e("sectionsWrap").innerHTML.match(/class="paper"/g) || []).length === 15, "sections paper count", g);
    ok("read.sections_text", /종합 총평/.test(e("sectionsWrap").innerHTML) && e("sectionsWrap").innerHTML.length > 5000, "sections text", g);
    eq("read.histCount_1", e("histCount").textContent, "1", g);
    eq("read.savedNote", /저장되었습니다/.test(e("savedNote").innerHTML), true, g);
    ok("read.storage_saved", storage["saju_pwa_readings_v1"] && JSON.parse(storage["saju_pwa_readings_v1"]).length === 1, "localStorage", g);
    var saved = JSON.parse(storage["saju_pwa_readings_v1"])[0];
    eq("read.stored_topic", saved.topic, "종합사주", g);
    eq("read.stored_name", saved.name, "김철호", g);
    ok("read.stored_inputs", !!saved.inputs && saved.inputs.birth.date === "1982-02-06" && saved.inputs.birth.time_idx === 0, "inputs saved for followups", g);
    ok("read.stored_followups_empty", Array.isArray(saved.followups) && saved.followups.length === 0, "followups", g);

    // ── 4) 추가 질문 ──
    e("follow").value = "돈 모으는 법";
    e("followBtn").dispatch("click");
    env.flush(200);
    ok("follow.rendered", /Q\./.test(e("followupsWrap").innerHTML) && /돈 모으는 법/.test(e("followupsWrap").innerHTML) && e("followupsWrap").innerHTML.length > 400, "follow answer", g);
    eq("follow.input_cleared", e("follow").value, "", g);
    eq("follow.btn_restored", e("followBtn").textContent, "추가 질문하기", g);
    saved = JSON.parse(storage["saju_pwa_readings_v1"])[0];
    eq("follow.stored_1", saved.followups.length, 1, g);
    ok("follow.stored_answer", saved.followups[0].a.length > 200, "answer stored", g);
    // 빈 질문
    e("follow").value = "   ";
    e("followBtn").dispatch("click");
    ok("follow.empty_blocked", /질문을 먼저/.test(e("resultErr").innerHTML), e("resultErr").innerHTML, g);

    // ── 5) 전체 복사 (execCommand 폴백) ──
    e("copyAllBtn").dispatch("click");
    ok("copy.captured", !!env.getLastCopied() && /★ 종합사주 풀이 · 2027년 운세/.test(env.getLastCopied()) && /사주 원국/.test(env.getLastCopied()), "plain text copy: " + String(env.getLastCopied()).slice(0, 60), g);
    eq("copy.btn_label", e("copyAllBtn").textContent, "복사됨", g);
    env.flush(2000);
    eq("copy.btn_label_reset", e("copyAllBtn").textContent, "전체 복사", g);

    // ── 6) 상담 기록 탭: 목록·열람·삭제 ──
    e("tabHist").dispatch("click");
    eq("hist.pane_on", e("paneHist").classList.contains("on"), true, g);
    eq("hist.item_count", e("histList").children.length, 1, g);
    var hitem = e("histList").children[0];
    ok("hist.item_has_title", /종합사주 풀이 · 2027년 운세/.test(hitem.children[0].innerHTML) && /김철호/.test(hitem.children[0].innerHTML), "history item", g);
    // 열람
    hitem.children[0].dispatch("click");
    eq("hist.open_stepResult", e("stepResult").hidden, false, g);
    eq("hist.open_title", e("resultTitle").textContent, "종합사주 풀이 · 2027년 운세 (2026년 비교)", g);
    ok("hist.open_saved_note", /저장된 풀이/.test(e("savedNote").innerHTML), e("savedNote").innerHTML, g);
    ok("hist.open_followup", /돈 모으는 법/.test(e("followupsWrap").innerHTML), "followup shown on reopen", g);
    // 삭제: 첫 탭은 확인, 두 번째 탭에서 삭제
    e("tabHist").dispatch("click");
    hitem = e("histList").children[0];
    var hdel = hitem.children[1];
    hdel.dispatch("click");
    eq("hist.delete_first_tap_confirm", hdel.textContent, "정말 삭제", g);
    eq("hist.delete_still_there", e("histList").children.length, 1, g);
    hdel.dispatch("click");
    eq("hist.delete_count_0", e("histCount").textContent, "0", g);
    ok("hist.delete_empty_msg", /아직 저장된 상담 기록이 없습니다/.test(e("histList").innerHTML), "empty msg", g);
    eq("hist.delete_storage_empty", JSON.parse(storage["saju_pwa_readings_v1"]).length, 0, g);

    // ── 7) 낙관 5연속 탭 → 관리자 모달(테스트 모드 + 비밀번호 목록) ──
    e("tabView").dispatch("click");
    for (var t = 0; t < 4; t++) e("sealMark").dispatch("click");
    eq("admin.4taps_still_hidden", e("previewBar").hidden, true, g);
    e("sealMark").dispatch("click");
    eq("admin.5taps_revealed", e("previewBar").hidden, false, g);
    eq("admin.badge_visible", e("adminBadge").hidden, false, g);
    eq("admin.mode_test_saved", storage["saju_pwa_pay_mode"], "test", g);

    // 관리자 모달: 14개 주제별 비밀번호 입력·🎲·📋 링크+비번 복사
    var pwList = e("adminPwList");
    eq("admin.pw_rows_14", pwList.children.length, 14, g);
    var EXPECT_PW = [
      ["종합사주", "M8K429"], ["신년운세", "N7P318"], ["연인궁합", "L5W904"], ["결혼운", "R3H652"],
      ["연애운", "V9T147"], ["재회운", "C4J823"], ["재물운", "G6B591"], ["건강운", "H2D736"],
      ["취업·직장운", "K9F482"], ["이직운", "P3Q615"], ["자녀운", "T7N294"], ["합격운", "W5X830"],
      ["이동·이사운", "Y4Z168"], ["인간관계운", "E2A957"]
    ];
    var rowsOk = true, rowDetail = "";
    for (var r = 0; r < EXPECT_PW.length; r++) {
      var prow = pwList.children[r];
      var pnm = prow.children[0].textContent, pin = prow.children[1], pdice = prow.children[2], plink = prow.children[3];
      if (pnm !== EXPECT_PW[r][0] || pin.value !== EXPECT_PW[r][1] || !pin.classList.contains("ampwin") ||
          pdice.textContent !== "🎲" || plink.textContent !== "📋 링크+비번 복사") {
        rowsOk = false; rowDetail = pnm + ":" + pin.value + ":" + pdice.textContent + ":" + plink.textContent; break;
      }
    }
    ok("admin.pw_list_matches", rowsOk, rowDetail, g);
    ok("admin.pw_free_excluded", pwList.innerHTML.indexOf("무료사주") === -1, "무료사주는 목록에 없어야 함", g);

    // 해시: sha256("sakura2027:주제:비번") — 링크에는 평문 비번이 아니라 해시만
    ok("hash.known_vector", !!(global.SajuAuth && global.SajuAuth.hashPassword("종합사주", "M8K429") ===
      "a465ede0e2ef8f49c190b5f38c9449c2eb412f92f23e486984895e044c6a0e9d"), "sha256 vector", g);

    var row0 = pwList.children[0];
    var linkBtn0 = row0.children[3];
    pwList.dispatch("click", { target: linkBtn0 }, pwList);
    var share0 = String(env.getLastCopied() || "");
    var link0 = (share0.match(/링크: (\S+)/) || [])[1] || "";
    var expectHash0 = global.SajuAuth.hashPassword("종합사주", "M8K429");
    ok("admin.link_has_topic_hash", link0 === "https://example.github.io/saju-app/?t=" + encodeURIComponent("종합사주") + "&h=" + expectHash0, link0, g);
    ok("admin.link_no_plain_pw", link0.indexOf("M8K429") === -1 && /h=[0-9a-f]{64}$/.test(link0), "link must carry only hash: " + link0, g);
    ok("admin.share_text_has_pw", /^\[종합사주\] 사주풀이 2027/.test(share0) && /비밀번호: M8K429/.test(share0), share0, g);
    eq("admin.link_copy_label", linkBtn0.textContent, "복사됨", g);
    env.flush(1500);
    eq("admin.link_copy_label_reset", linkBtn0.textContent, "📋 링크+비번 복사", g);

    // 전체 링크+비번 복사 → 14개 주제 블록
    e("adminCopyAllBtn").dispatch("click");
    var copiedAll = String(env.getLastCopied() || "");
    ok("admin.copy_all_14_blocks", (copiedAll.match(/링크: /g) || []).length === 14 &&
      /\[종합사주\] 사주풀이 2027/.test(copiedAll) && /비밀번호: M8K429/.test(copiedAll) &&
      /\[인간관계운\]/.test(copiedAll) && /비밀번호: E2A957/.test(copiedAll), copiedAll.slice(0, 90), g);
    eq("admin.copy_all_label", e("adminCopyAllBtn").textContent, "복사됨", g);
    env.flush(1500);
    eq("admin.copy_all_label_reset", e("adminCopyAllBtn").textContent, "전체 링크+비번 복사", g);

    // 🎲 랜덤 새 비번 (4~6자리) — 신년운세 행
    var row1 = pwList.children[1];
    var dice1 = row1.children[2];
    pwList.dispatch("click", { target: dice1 }, pwList);
    var newPw1 = row1.children[1].value;
    ok("admin.dice_new_pw", /^[A-Z0-9]{4,6}$/.test(newPw1) && newPw1 !== "N7P318", "random pw: " + newPw1, g);
    var savedPw1 = JSON.parse(storage["saju_pwa_topic_pw_v1"] || "{}");
    eq("admin.dice_saved", savedPw1["신년운세"], newPw1, g);
    ok("admin.dice_toast", e("toast").textContent.indexOf("신년운세 새 비밀번호: " + newPw1) !== -1, e("toast").textContent, g);

    // 직접 입력 — 종합사주 비번을 new123 으로 변경 (input 이벤트 → 대문자 저장)
    var inp0 = row0.children[1];
    inp0.value = "new123";
    pwList.dispatch("input", { target: inp0 }, pwList);
    eq("admin.edit_saved", JSON.parse(storage["saju_pwa_topic_pw_v1"] || "{}")["종합사주"], "NEW123", g);

    // 모달 닫기 → 관리자 상태 유지(배지 보임), 배지 탭으로 다시 열기
    e("adminCloseBtn").dispatch("click");
    eq("admin.close_hides_modal", e("previewBar").hidden, true, g);
    eq("admin.close_keeps_badge", e("adminBadge").hidden, false, g);
    eq("admin.close_keeps_test_mode", storage["saju_pwa_pay_mode"], "test", g);
    e("adminBadge").dispatch("click");
    eq("admin.badge_reopens", e("previewBar").hidden, false, g);

    // 모달 안 테스트 모드 토글: 실제 ↔ 테스트
    var segBtns = e("payModeSeg").children;
    e("payModeSeg").dispatch("click", { target: segBtns[1] }, e("payModeSeg"));
    eq("admin.seg_real_saved", storage["saju_pwa_pay_mode"], "real", g);
    eq("admin.seg_real_label", segBtns[1].classList.contains("on"), true, g);

    // 실제 모드: 바꾼 새 비번만 통과, 기존 기본 비번은 차단
    e("topicGrid").children[0].dispatch("click"); // 종합사주
    eq("paid.real_badge", e("payModeBadge").textContent, "비밀번호 입력", g);
    e("name").value = "김철호"; e("bdate").value = "1982-02-06"; e("cal").value = "양력"; e("btime").value = "0";
    pills = e("gender").children; pills[0].dispatch("click", { target: pills[0] }, e("gender"));
    e("payPw").value = "M8K429";
    e("goBtn").dispatch("click");
    ok("pw.old_default_rejected", /비밀번호가 올바르지 않습니다/.test(e("formErr").innerHTML) && e("stepResult").hidden === true, e("formErr").innerHTML, g);
    e("payPw").value = "new123";
    e("goBtn").dispatch("click");
    env.flush(500);
    eq("pw.new_password_opens", e("stepResult").hidden, false, g);
    eq("pw.new_password_title", e("resultTitle").textContent, "종합사주 풀이 · 2027년 운세 (2026년 비교)", g);

    e("payModeSeg").dispatch("click", { target: segBtns[0] }, e("payModeSeg"));
    eq("admin.seg_test_saved", storage["saju_pwa_pay_mode"], "test", g);
    eq("admin.seg_test_label", segBtns[0].classList.contains("on"), true, g);
    e("adminCloseBtn").dispatch("click");
    eq("admin.closed_for_test", e("previewBar").hidden, true, g);

    // 테스트 모드: 비밀번호 없이 풀이 통과 (음력 윤달 + 상대방 궁합), 연인궁합은 5,000원
    e("topicGrid").children[3].dispatch("click"); // 연인궁합 (idx 3)
    eq("admin.topic_price_5000", e("payAmount").textContent, "5,000원", g);
    eq("admin.partner_visible", e("partnerBox").hidden, false, g);
    eq("admin.badge_test", e("payModeBadge").textContent, "미리보기 · 테스트", g);
    eq("admin.testNote_visible", e("testNote").hidden, false, g);
    eq("admin.testmode_pw_hidden", e("payPwWrap").hidden, true, g);
    e("bdate").value = "1982-02-06"; e("cal").value = "양력"; e("btime").value = "0";
    pills = e("gender").children; pills[0].dispatch("click", { target: pills[0] }, e("gender"));
    e("pdate").value = "1985-09-14"; e("pcal").value = "양력"; e("ptime").value = "10";
    var ppills = e("pgender").children; ppills[1].dispatch("click", { target: ppills[1] }, e("pgender"));
    e("goBtn").dispatch("click");
    env.flush(500);
    eq("admin.testmode_no_paychk_stepResult", e("stepResult").hidden, false, g);
    eq("admin.compat_title", e("resultTitle").textContent, "연인궁합 풀이", g);
    ok("admin.compat_meta", /궁합 \d+점/.test(e("chartWrap").innerHTML), "compat meta line", g);
    ok("admin.compat_sections", /궁합 총평/.test(e("sectionsWrap").innerHTML), "궁합 총평", g);

    // 관리자 모드 끄기 (모달 열어 adminHideBtn)
    e("adminBadge").dispatch("click");
    eq("admin.reopen_for_hide", e("previewBar").hidden, false, g);
    e("adminHideBtn").dispatch("click");
    eq("admin.hide_bar", e("previewBar").hidden, true, g);
    eq("admin.hide_badge", e("adminBadge").hidden, true, g);
    eq("admin.hide_mode_real", storage["saju_pwa_pay_mode"], "real", g);

    // ── 8) ?preview=1 로 열기 → 관리자 모달 + 테스트 모드 ──
    var env2 = createEnvironment(src, { storage: {}, search: "?preview=1" });
    eq("preview.url_bar_visible", env2.$("previewBar").hidden, false, g);
    eq("preview.url_pw_rows", env2.$("adminPwList").children.length, 14, g);
    eq("preview.url_mode_test", env2.$("payModeBadge").hidden, false, g); // payBox hidden until topic chosen
    env2.$("adminCloseBtn").dispatch("click");
    eq("preview.url_modal_closed", env2.$("previewBar").hidden, true, g);
    env2.$("topicGrid").children[0].dispatch("click");
    eq("preview.url_badge_test", env2.$("payModeBadge").textContent, "미리보기 · 테스트", g);
    eq("preview.url_pw_hidden", env2.$("payPwWrap").hidden, true, g);

    // ── 8-2) 공유 링크(?t=주제&h=해시)를 받은 상대방 기기: 새 비번만 열린다 ──
    var linkHash = global.SajuAuth.hashPassword("종합사주", "NEW123");
    var shareSearch = "?t=" + encodeURIComponent("종합사주") + "&h=" + linkHash;
    ok("link.url_no_plain_pw", shareSearch.indexOf("NEW123") === -1, shareSearch, g);
    var shareStorage = {};
    var env4 = createEnvironment(src, { storage: shareStorage, search: shareSearch });
    eq("link.auto_form", env4.$("stepForm").hidden, false, g);
    eq("link.auto_topic", env4.$("formTitle").textContent, "종합사주 · 정보 입력", g);
    eq("link.paybox_visible", env4.$("payBox").hidden, false, g);
    eq("link.pw_visible", env4.$("payPwWrap").hidden, false, g);
    eq("link.badge_real", env4.$("payModeBadge").textContent, "비밀번호 입력", g);
    ok("link.hash_saved", JSON.parse(shareStorage["saju_pwa_link_hash_v1"] || "{}")["종합사주"] === linkHash, "link hash saved", g);
    env4.$("name").value = "상대"; env4.$("bdate").value = "1990-05-05"; env4.$("cal").value = "양력"; env4.$("btime").value = "0";
    var g4 = env4.$("gender").children; g4[1].dispatch("click", { target: g4[1] }, env4.$("gender"));
    // 기존 기본 비번·오답은 차단
    env4.$("payPw").value = "M8K429";
    env4.$("goBtn").dispatch("click");
    ok("link.old_default_blocked", /비밀번호가 올바르지 않습니다/.test(env4.$("formErr").innerHTML) && env4.$("stepResult").hidden === true, env4.$("formErr").innerHTML, g);
    env4.$("payPw").value = "WRONG1";
    env4.$("goBtn").dispatch("click");
    ok("link.wrong_blocked", /비밀번호가 올바르지 않습니다/.test(env4.$("formErr").innerHTML) && env4.$("stepResult").hidden === true, env4.$("formErr").innerHTML, g);
    // 철호 님이 알려 준 새 비번 → 해시 일치 → 즉시 풀이
    env4.$("payPw").value = "new123";
    env4.$("goBtn").dispatch("click");
    env4.flush(500);
    eq("link.new_pw_opens", env4.$("stepResult").hidden, false, g);
    eq("link.new_pw_title", env4.$("resultTitle").textContent, "종합사주 풀이 · 2027년 운세 (2026년 비교)", g);
    ok("link.saved_reading", JSON.parse(shareStorage["saju_pwa_readings_v1"] || "[]").length === 1, "recipient reading saved", g);
    // 같은 기기에서 링크 없는 기본 주소로 다시 열어도 저장된 해시로 새 비번이 계속 동작
    var env4b = createEnvironment(src, { storage: shareStorage, search: "" });
    env4b.$("topicGrid").children[0].dispatch("click");
    env4b.$("bdate").value = "1990-05-05"; env4b.$("btime").value = "0";
    var g4b = env4b.$("gender").children; g4b[1].dispatch("click", { target: g4b[1] }, env4b.$("gender"));
    env4b.$("payPw").value = "NEW123";
    env4b.$("goBtn").dispatch("click");
    env4b.flush(500);
    eq("link.reopen_without_query_ok", env4b.$("stepResult").hidden, false, g);

    // ── 9) 복사 시트 폴백 (execCommand 실패 + clipboard 없음) ──
    var env3 = createEnvironment(src, { storage: {}, execCopyOk: false });
    env3.$("topicGrid").children[2].dispatch("click"); // 무료사주
    env3.$("name").value = "테스터";
    env3.$("bdate").value = "1990-01-01";
    env3.$("btime").value = "0";
    var g3 = env3.$("gender").children; g3[1].dispatch("click", { target: g3[1] }, env3.$("gender"));
    env3.$("goBtn").dispatch("click");
    env3.flush(500);
    ok("fallback3.free_topic_result", env3.$("stepResult").hidden === false && env3.$("resultTitle").textContent === "무료사주 풀이", "무료사주 결과", g);
    eq("fallback3.free_paybox_hidden", env3.$("payBox").hidden, true, g);
    eq("fallback3.free_no_password_needed", env3.$("payPw").value, "", g);
    env3.$("copyAllBtn").dispatch("click");
    eq("copy_sheet.opened", env3.$("copySheet").hidden, false, g);
    ok("copy_sheet.text", /★ 무료사주 풀이/.test(env3.$("copySheetText").value) && /테스터/.test(env3.$("copySheetText").value), "sheet text", g);
    env3.$("copySheetClose").dispatch("click");
    eq("copy_sheet.closed", env3.$("copySheet").hidden, true, g);

    // ── 10) iOS 안내 문구 + standalone 이면 설치 안내 숨김 ──
    var envIos = createEnvironment(src, { storage: {}, userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1" });
    ok("ios.tip_mentions_share", /공유/.test(envIos.$("installTipText").innerHTML) && /홈 화면에 추가/.test(envIos.$("installTipText").innerHTML), envIos.$("installTipText").innerHTML, g);
    var envStandalone = createEnvironment(src, { storage: {}, standalone: true });
    eq("standalone.install_hidden", envStandalone.$("installCard").hidden, true, g);

    // ── 11) 기록 남은 상태에서 앱 재시작 → 기록 복원 ──
    var storage4 = {};
    var envA = createEnvironment(src, { storage: storage4 });
    envA.$("topicGrid").children[2].dispatch("click");
    envA.$("bdate").value = "2000-01-01"; envA.$("btime").value = "0";
    var gA = envA.$("gender").children; gA[0].dispatch("click", { target: gA[0] }, envA.$("gender"));
    envA.$("goBtn").dispatch("click"); envA.flush(500);
    eq("persist.first_saved", envA.$("histCount").textContent, "1", g);
    var envB = createEnvironment(src, { storage: storage4 });
    eq("persist.reload_count", envB.$("histCount").textContent, "1", g);
    envB.$("tabHist").dispatch("click");
    eq("persist.reload_item", envB.$("histList").children.length, 1, g);
    ok("persist.reload_title", /무료사주 풀이/.test(envB.$("histList").children[0].children[0].innerHTML), "restored item", g);

    // ── 12) 연인궁합: 상대방 생년월일 누락 검증 ──
    var envC = createEnvironment(src, { storage: {}, search: "?preview=1" });
    envC.$("topicGrid").children[3].dispatch("click");
    envC.$("bdate").value = "1990-01-01"; envC.$("btime").value = "0";
    var gC = envC.$("gender").children; gC[0].dispatch("click", { target: gC[0] }, envC.$("gender"));
    envC.$("goBtn").dispatch("click");
    ok("validate.partner_required", /상대방 생년월일을 입력/.test(envC.$("formErr").innerHTML), envC.$("formErr").innerHTML, g);

    // ── 13) 음력 윤달 입력 오류 → 한국어 오류 표시 ──
    envC.$("pdate").value = "1985-09-14"; envC.$("ptime").value = "0";
    var pC = envC.$("pgender").children; pC[1].dispatch("click", { target: pC[1] }, envC.$("pgender"));
    envC.$("cal").value = "음력 윤달";
    envC.$("bdate").value = "2024-06-01";
    envC.$("goBtn").dispatch("click");
    envC.flush(500);
    ok("validate.lunar_error_korean", /윤달이 없습니다/.test(envC.$("formErr").innerHTML) && envC.$("stepForm").hidden === false, envC.$("formErr").innerHTML, g);
    eq("validate.lunar_error_no_loading", envC.$("stepLoading").hidden, true, g);

    RESULT.ok = RESULT.failed === 0;
    return RESULT;
  }

  try {
    global.__UI_TEST_RESULT__ = run();
  } catch (err) {
    RESULT.ok = false;
    RESULT.fatal = String(err && err.stack ? err.stack : err);
    global.__UI_TEST_RESULT__ = RESULT;
  }

  if (typeof console !== "undefined" && console.log) {
    var R = global.__UI_TEST_RESULT__;
    console.log("=== test_ui ===");
    if (R.fatal) console.log("FATAL:", R.fatal);
    var names = Object.keys(R.groups || {});
    for (var i = 0; i < names.length; i++) {
      var gg = R.groups[names[i]];
      console.log("  " + names[i] + ": " + gg.passed + "/" + gg.checks + (gg.failed ? "  [FAILED " + gg.failed + "]" : ""));
    }
    console.log("  TOTAL: " + R.passed + "/" + R.checks + " passed, failed=" + R.failed);
    if (R.failures && R.failures.length) {
      console.log("  --- failures ---");
      for (var f = 0; f < R.failures.length; f++) console.log("  * " + JSON.stringify(R.failures[f]));
    }
    console.log(R.ok ? "RESULT: OK" : "RESULT: FAIL");
  }
  if (typeof module !== "undefined" && module.exports) module.exports = global.__UI_TEST_RESULT__;
  if (typeof process !== "undefined" && process.exit) process.exit(global.__UI_TEST_RESULT__.ok ? 0 : 1);
})(typeof globalThis !== "undefined" ? globalThis : this);
