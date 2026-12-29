/*!
 * test_pwa.js — saju.js / content.js 를 Python 원본 골든 픽스처와 대조하는 검증 스크립트
 *
 * 실행 방법
 *   1) Node:      node test_pwa.js
 *   2) QuickJS:   python3 run_tests.py   (quickjs 파이썬 패키지로 이 파일을 평가)
 *
 * 픽스처(fixtures/golden.json)는 tools/gen_golden.py 가 mini-apps/saju-app 의
 * Python 원본(saju.py, content.py)으로 생성한다. 같은 입력에 대해
 * 만세력 8글자·용신·오행·대운·세운·월운·궁합·15개 주제 문장·추가 질문 답변이
 * 100% 일치하는지 검사한다.
 */
(function (global) {
  "use strict";

  var RESULT = { checks: 0, passed: 0, failed: 0, approx: 0, failures: [], groups: {} };

  function loadAll() {
    var sajuSrc, contentSrc, goldenText;
    if (typeof require === "function" && typeof module !== "undefined" && typeof __dirname !== "undefined") {
      var fs = require("fs"), path = require("path");
      sajuSrc = fs.readFileSync(path.join(__dirname, "saju.js"), "utf8");
      contentSrc = fs.readFileSync(path.join(__dirname, "content.js"), "utf8");
      goldenText = fs.readFileSync(path.join(__dirname, "fixtures", "golden.json"), "utf8");
      (0, eval)(sajuSrc);
      (0, eval)(contentSrc);
    } else if (global.__SOURCES__) {
      sajuSrc = global.__SOURCES__.saju;
      contentSrc = global.__SOURCES__.content;
      goldenText = global.__SOURCES__.golden;
      (0, eval)(sajuSrc);
      (0, eval)(contentSrc);
    } else {
      throw new Error("saju.js / content.js / fixtures/golden.json 을 불러올 수 없습니다.");
    }
    return JSON.parse(goldenText);
  }

  // ── 깊은 비교 ──
  var failuresInGroup = 0;
  function shortStr(v) {
    var s;
    try { s = JSON.stringify(v); } catch (e) { s = String(v); }
    if (s === undefined) s = String(v);
    return s.length > 360 ? s.slice(0, 360) + "…" : s;
  }

  function compare(actual, expected, path, out) {
    if (out.length > 400) return;
    if (expected === null || expected === undefined) {
      if (actual !== expected && !(actual === null && expected === undefined)) {
        out.push({ path: path, expected: shortStr(expected), actual: shortStr(actual) });
      }
      return;
    }
    if (typeof expected === "number") {
      if (typeof actual !== "number" || actual !== expected) {
        if (typeof actual === "number" && isFinite(actual) && Math.abs(actual - expected) <= 1e-9 * Math.max(1, Math.abs(expected))) {
          RESULT.approx++;
          out.push({ path: path, expected: shortStr(expected), actual: shortStr(actual), approx: true });
        } else {
          out.push({ path: path, expected: shortStr(expected), actual: shortStr(actual) });
        }
      }
      return;
    }
    if (typeof expected === "string" || typeof expected === "boolean") {
      if (actual !== expected) out.push({ path: path, expected: shortStr(expected), actual: shortStr(actual) });
      return;
    }
    if (Array.isArray(expected)) {
      if (!Array.isArray(actual)) {
        out.push({ path: path, expected: "array(" + expected.length + ")", actual: shortStr(actual) });
        return;
      }
      if (actual.length !== expected.length) {
        out.push({ path: path + ".length", expected: String(expected.length), actual: String(actual.length) });
      }
      var n = Math.min(actual.length, expected.length);
      for (var i = 0; i < n; i++) compare(actual[i], expected[i], path + "[" + i + "]", out);
      return;
    }
    if (typeof expected === "object") {
      if (actual === null || typeof actual !== "object") {
        out.push({ path: path, expected: "object", actual: shortStr(actual) });
        return;
      }
      var keys = Object.keys(expected);
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        if (!(key in actual)) {
          out.push({ path: path + "." + key, expected: shortStr(expected[key]), actual: "<missing>" });
        } else {
          compare(actual[key], expected[key], path + "." + key, out);
        }
      }
      return;
    }
  }

  function group(name) {
    if (!RESULT.groups[name]) RESULT.groups[name] = { checks: 0, passed: 0, failed: 0 };
    return RESULT.groups[name];
  }

  function eq(label, actual, expected, grpName) {
    var g = group(grpName || label.split(":")[0]);
    RESULT.checks++; g.checks++;
    var out = [];
    compare(actual, expected, label, out);
    var hard = out.filter(function (x) { return !x.approx; });
    if (hard.length === 0) {
      RESULT.passed++; g.passed++;
    } else {
      RESULT.failed++; g.failed++;
      if (RESULT.failures.length < 60) {
        RESULT.failures.push({ label: label, diffCount: hard.length, sample: hard.slice(0, 6) });
      }
    }
  }

  function ok(label, cond, detail, grpName) {
    var g = group(grpName || "sanity");
    RESULT.checks++; g.checks++;
    if (cond) { RESULT.passed++; g.passed++; }
    else {
      RESULT.failed++; g.failed++;
      if (RESULT.failures.length < 60) RESULT.failures.push({ label: label, detail: detail || "expected truthy" });
    }
  }

  function run() {
    var golden = loadAll();
    var Saju = global.Saju, Content = global.SajuContent;
    var NOW_MS = golden.meta.now_ms;
    var cases = golden.pillar_cases.map(function (c) { return c.birth; });

    function ymd(iso) { var p = iso.split("-"); return { y: +p[0], m: +p[1], d: +p[2] }; }

    // ── 1) 음양력 ──
    (function () {
      var L = golden.lunar, g = "lunar";
      var i, y;
      for (y = 1900; y <= 2050; y++) {
        ok("lunar.leap_month." + y, Saju.lunar_leap_month(y) === L.leap_months[String(y)], "year " + y, g);
      }
      for (y = 1900; y <= 2050; y++) {
        var ny = Saju.lunar_to_solar(y, 1, 1, false);
        ok("lunar.new_year." + y, Saju.isoOf(ny) === L.new_years[String(y)], "got " + Saju.isoOf(ny) + " want " + L.new_years[String(y)], g);
      }
      for (i = 0; i < L.roundtrips.length; i++) {
        var rt = L.roundtrips[i];
        var got = Saju.solar_to_lunar(ymd(rt.solar));
        eq("lunar.roundtrip." + rt.solar, got, rt.lunar, g);
        if (got[3]) {
          var back = Saju.lunar_to_solar(got[0], got[1], got[2], got[3]);
          ok("lunar.roundtrip_back." + rt.solar, Saju.isoOf(back) === rt.back, Saju.isoOf(back) + " != " + rt.back, g);
        }
      }
      for (i = 0; i < L.lunar_to_solar.length; i++) {
        var l2s = L.lunar_to_solar[i];
        var res = Saju.lunar_to_solar(l2s.in[0], l2s.in[1], l2s.in[2], l2s.in[3]);
        ok("lunar.lunar_to_solar." + l2s.in.join("-"), Saju.isoOf(res) === l2s.out, Saju.isoOf(res) + " != " + l2s.out, g);
      }
      for (i = 0; i < L.month_len.length; i++) {
        var ml = L.month_len[i];
        ok("lunar.month_len." + ml.slice(0, 3).join("-"), Saju.lunar_month_len(ml[0], ml[1], ml[2]) === ml[3], "month_len mismatch", g);
      }
      // 잘못된 입력은 예외를 던져야 한다
      var threw = false;
      try { Saju.lunar_to_solar(2024, 6, 1, true); } catch (e) { threw = true; }
      ok("lunar.no_leap_throws", threw, "2024년 윤6월은 없어야 함", g);
      threw = false;
      try { Saju.lunar_to_solar(2024, 13, 1, false); } catch (e) { threw = true; }
      ok("lunar.bad_month_throws", threw, "13월은 예외", g);
    })();

    // ── 2) 절기 ──
    (function () {
      var g = "terms";
      for (var i = 0; i < golden.terms.length; i++) {
        var t = golden.terms[i];
        var got = Saju.fmtKST(Saju.term_datetime(t.year, t.deg), true);
        ok("terms." + t.year + "." + t.deg, got === t.dt, got + " != " + t.dt, g);
      }
    })();

    // ── 3) 원국·오행·십성·대운·세운·월운 ──
    (function () {
      var g = "pillars";
      for (var i = 0; i < golden.pillar_cases.length; i++) {
        var c = golden.pillar_cases[i];
        var pb = golden.pillar_cases[i].parsed;
        var gotPb = Saju.parse_birth(c.birth);
        eq("pillars.parse_birth." + i, {
          solar: Saju.isoOf(gotPb.solar), lunar: gotPb.lunar, lunar_leap: gotPb.lunar_leap,
          lunar_label: gotPb.lunar_label, cal: gotPb.cal, time_idx: gotPb.time_idx,
          hour_known: gotPb.hour_known, hour_label: gotPb.hour_label, hour_full: gotPb.hour_full,
          gender: gotPb.gender, name: gotPb.name
        }, pb, g);

        var solar = gotPb.solar;
        var pil = Saju.four_pillars(solar, gotPb.time_idx);
        eq("pillars.four_pillars." + i, {
          year: pil.year, month: pil.month, day: pil.day, hour: pil.hour,
          saju_year: pil.saju_year, month_term: pil.month_term, month_term_dt: pil.month_term_dt
        }, c.pillars, g);

        eq("pillars.strength." + i, Saju.strength_and_yongsin(pil), c.strength, g);
        eq("pillars.gods." + i, Saju.ten_god_counts(pil), c.gods, g);
        eq("pillars.visible." + i, Saju.element_counts_visible(pil), c.visible, g);
        eq("pillars.scores." + i, Saju.element_strength(pil), c.scores, g);

        var born = gotPb.time_idx >= 1
          ? Saju.kstMs(solar.y, solar.m, solar.d, 0, 0) + Saju.HOUR_REP_MIN[gotPb.time_idx] * 60000
          : Saju.kstMs(solar.y, solar.m, solar.d, 12, 0);
        var dw = Saju.daewoon(pil, born, gotPb.gender || "남성");
        eq("pillars.daewoon." + i, dw, c.daewoon, g);
        eq("pillars.seun2026." + i, Saju.seun_for_year(pil, 2026), c.seun[0], g);
        eq("pillars.seun2027." + i, Saju.seun_for_year(pil, 2027), c.seun[1], g);
        eq("pillars.monthly2027." + i, Saju.monthly_flow(pil, 2027), c.monthly_2027, g);
      }
    })();

    // ── 4) chart_view ──
    (function () {
      var g = "chart";
      for (var i = 0; i < golden.chart_cases.length; i++) {
        var c = golden.chart_cases[i];
        var chart = Saju.chart_view(c.birth, NOW_MS);
        eq("chart." + i, chart, c.chart, g);
        ok("chart.pillars4." + i, chart.pillars.length === 4, "pillars len", g);
        ok("chart.elements5." + i, chart.elements.length === 5, "elements len", g);
      }
    })();

    // ── 5) full_context 요약 ──
    (function () {
      var g = "context";
      for (var i = 0; i < golden.ctx_cases.length; i++) {
        var c = golden.ctx_cases[i];
        var ctx = Saju.full_context(c.birth, null, NOW_MS);
        var sum = {};
        ["name", "gender", "hour_known", "hour_label", "solar", "solar_label", "lunar_label",
          "cal", "month_term", "day_stem", "day_branch", "day_elem", "day_elem_ko", "day_yang",
          "month_branch", "month_elem", "age", "seun_year_now", "compare_year", "seed", "gods", "elem_visible",
          "top_gods", "god_present", "cur_daewoon", "seun_prev", "seun_now", "seun_next", "daewoon", "strength"].forEach(function (k) {
            sum[k] = ctx[k];
          });
        sum.now = { year: ctx.now.year, month: ctx.now.month, day: ctx.now.day };
        eq("context." + i, sum, c.ctx, g);
      }
    })();

    // ── 6) 궁합 ──
    (function () {
      var g = "compat";
      for (var i = 0; i < golden.compat.length; i++) {
        var c = golden.compat[i];
        var ctx = Saju.full_context(c.a, c.b, NOW_MS);
        eq("compat." + i, ctx.compat, c.compat, g);
      }
    })();

    // ── 7) 15개 주제 풀이 (제목·원국표·카드 문장 전부) ──
    (function () {
      var g = "readings";
      for (var i = 0; i < golden.readings.length; i++) {
        var c = golden.readings[i];
        var reading = Content.buildReading(c.request, NOW_MS);
        var got = {
          topic: reading.topic, title: reading.title, created_at: reading.created_at,
          meta: reading.meta, chart: reading.chart, sections: reading.sections,
          name: reading.name, birth_label: reading.birth_label, preview: reading.preview,
          inputs: reading.inputs
        };
        eq("reading." + c.request.topic + "#" + i, got, c.reading, g);
        ok("reading.followups_empty#" + i, Array.isArray(reading.followups) && reading.followups.length === 0, "followups should start []", g);
      }
    })();

    // ── 8) 추가 질문 답변 ──
    (function () {
      var g = "followups";
      for (var i = 0; i < golden.follows.length; i++) {
        var f = golden.follows[i];
        var birth = cases[f.birth_case];
        var partner = f.partner_case === null ? null : cases[f.partner_case];
        var ctx = Saju.full_context(birth, partner, NOW_MS);
        var prepared = Content.prepare(ctx);
        var a = Content.answer_follow(prepared, f.q);
        ok("followup." + i + "." + f.q.slice(0, 12), a === f.a, "len " + a.length + " vs " + f.a.length + "\n" + a.slice(0, 120) + " ||| " + f.a.slice(0, 120), g);
        ok("followup.no_placeholder." + i, a.indexOf("%s") === -1 && a.indexOf("{") === -1, "format placeholder leaked", g);
      }
      // answerFollowFor(저장된 풀이에 추가 질문)
      var reading = Content.buildReading({ topic: "종합사주", name: "김철호", birth: cases[0] }, NOW_MS);
      var fu = Content.answerFollowFor(reading, "돈 모으는 법", NOW_MS);
      ok("followup.viaReading", fu.q === "돈 모으는 법" && fu.a.length > 200 && fu.at === reading.created_at, "answerFollowFor failed", g);
    })();

    // ── 9) 주제·가격·파트너 플래그 ──
    (function () {
      var g = "topics";
      var tp = Content.topicsPayload();
      ok("topics.count", tp.length === 15, "got " + tp.length, g);
      var expectOrder = ["종합사주", "신년운세", "무료사주", "연인궁합", "결혼운", "연애운", "재회운", "재물운",
        "건강운", "취업·직장운", "이직운", "자녀운", "합격운", "이동·이사운", "인간관계운"];
      eq("topics.order", tp.map(function (t) { return t.key; }), expectOrder, g);
      ok("topics.price.종합사주", Content.price_of("종합사주") === 15000, "price", g);
      ok("topics.price.신년운세", Content.price_of("신년운세") === 15000, "price", g);
      ok("topics.price.무료사주", Content.price_of("무료사주") === 0, "price", g);
      ["연인궁합", "결혼운", "연애운", "재회운", "재물운", "건강운", "취업·직장운", "이직운", "자녀운", "합격운", "이동·이사운", "인간관계운"].forEach(function (k) {
        ok("topics.price." + k, Content.price_of(k) === 5000, "price", g);
      });
      ok("topics.tp.price.sum", tp.reduce(function (s, t) { return s + t.price; }, 0) === 15000 * 2 + 5000 * 12, "topicsPayload price sum", g);
      ok("topics.partner.연인궁합", Content.TOPICS["연인궁합"].partner === true, "partner", g);
      ok("topics.partner.재회운", Content.TOPICS["재회운"].partner === true, "partner", g);
      ok("topics.partner.종합사주", Content.TOPICS["종합사주"].partner === false, "partner", g);
    })();

    // ── 9-2) 2027년 정미년 중심 · 2026년 병오년 비교 ──
    (function () {
      var g = "year2027";
      var ctx = Saju.full_context(cases[0], null, NOW_MS);
      ok("y2027.focus", ctx.seun_year_now === 2027 && ctx.compare_year === 2026, "focus " + ctx.seun_year_now + " compare " + ctx.compare_year, g);
      ok("y2027.seun_now", ctx.seun_now.year === 2027 && ctx.seun_now.pillar === "丁未" && ctx.seun_now.ko === "정미", JSON.stringify(ctx.seun_now && ctx.seun_now.pillar), g);
      ok("y2027.seun_prev", ctx.seun_prev.year === 2026 && ctx.seun_prev.pillar === "丙午" && ctx.seun_prev.ko === "병오", JSON.stringify(ctx.seun_prev && ctx.seun_prev.pillar), g);
      ok("y2027.seun_next", ctx.seun_next.year === 2028, "next " + ctx.seun_next.year, g);
      var now2028 = Date.UTC(2028, 2, 10, 3, 0);
      var c28 = Saju.full_context(cases[0], null, now2028);
      ok("y2027.rule_2028", c28.seun_year_now === 2028 && c28.compare_year === 2027, "2028 focus " + c28.seun_year_now, g);
      var nowJan27 = Date.UTC(2027, 0, 20, 3, 0);
      ok("y2027.rule_jan2027", Saju.full_context(cases[0], null, nowJan27).seun_year_now === 2027, "jan 2027 still focus 2027", g);

      var birth = cases[0];
      var ny = Content.buildReading({ topic: "신년운세", name: "김철호", birth: birth }, NOW_MS);
      ok("y2027.ny_title", ny.title === "2027년 정미년 신년운세 (2026년 비교)", ny.title, g);
      var nyTitles = ny.sections.map(function (s) { return s.title; });
      ok("y2027.ny_total_title", nyTitles[0] === "2027년 정미년 신년 총운 (2026년 병오년 비교)", nyTitles[0], g);
      ok("y2027.ny_review_section", nyTitles.indexOf("2026년 병오년 돌아보기 — 2027년과의 비교") !== -1, nyTitles.join("|"), g);
      ok("y2027.ny_month_title", nyTitles.some(function (t) { return t === "2027년 1월~12월 월별 운세 (2026년 비교)"; }), nyTitles.join("|"), g);
      var nyAll = ny.sections.map(function (s) { return s.body; }).join("\n");
      ok("y2027.ny_compare_phrase", nyAll.indexOf("2026년 병오년의 흐름과 비교하면 2027년 정미년에는") !== -1, "compare phrase missing", g);
      ok("y2027.ny_no_2026_old_year", nyAll.indexOf("2026년 丙午(병오)년입니다") === -1, "old 2026 seun text present", g);

      var jh = Content.buildReading({ topic: "종합사주", name: "김철호", birth: birth }, NOW_MS);
      ok("y2027.jh_title", jh.title === "종합사주 풀이 · 2027년 운세 (2026년 비교)", jh.title, g);
      var jhFlow = jh.sections.filter(function (s) { return s.title.indexOf("올해의 흐름") !== -1; })[0];
      ok("y2027.jh_flow_title", !!jhFlow && jhFlow.title.indexOf("2027년 정미년") !== -1 && jhFlow.title.indexOf("2026년 병오년 비교") !== -1, jhFlow && jhFlow.title, g);
      ok("y2027.jh_flow_body", !!jhFlow && jhFlow.body.indexOf("2027년은 丁未(정미)년입니다") !== -1 && jhFlow.body.indexOf("2026년 병오년의 흐름과 비교하면 2027년 정미년에는") !== -1, "flow body", g);

      var fr = Content.buildReading({ topic: "무료사주", name: "김철호", birth: birth }, NOW_MS);
      var frFlow = fr.sections.filter(function (s) { return s.title.indexOf("올해의 운세 흐름") !== -1; })[0];
      ok("y2027.free_flow", !!frFlow && frFlow.title.indexOf("2027년 정미년") !== -1 && frFlow.body.indexOf("2027년 정미년") !== -1, frFlow && frFlow.title, g);

      var cv = Saju.chart_view(birth, NOW_MS);
      ok("y2027.chart_seun", cv.focus_year === 2027 && cv.compare_year === 2026 && cv.seun.length === 2 &&
        cv.seun[0].year === 2027 && cv.seun[0].role === "기준" && cv.seun[1].year === 2026 && cv.seun[1].role === "비교", JSON.stringify(cv.seun), g);
      ok("y2027.chart_pillars", cv.seun[0].pillar === "丁未(정미)" && cv.seun[1].pillar === "丙午(병오)", JSON.stringify(cv.seun), g);

      var desc = Content.topicsPayload()[1].desc;
      ok("y2027.topic_desc", desc.indexOf("2027년 운세") !== -1 && desc.indexOf("2026년 비교") !== -1, desc, g);
      var follow = Content.answerFollowFor(ny, "올해 이직해도 될까요?", NOW_MS);
      ok("y2027.follow_this_year", follow.a.indexOf("2027년") !== -1, follow.a.slice(0, 80), g);
    })();

    // ── 10) 오류 처리 ──
    (function () {
      var g = "errors";
      function throws(fn) { try { fn(); return false; } catch (e) { return true; } }
      ok("error.no_date", throws(function () { Saju.parse_birth({}); }), "빈 생년월일은 예외", g);
      ok("error.bad_date", throws(function () { Saju.parse_birth({ date: "2024-02-30", cal: "양력", gender: "남성" }); }), "2/30 은 예외", g);
      ok("error.bad_format", throws(function () { Saju.parse_birth({ date: "20240206", cal: "양력", gender: "남성" }); }), "형식 오류는 예외", g);
      ok("error.leap_missing", throws(function () { Saju.parse_birth({ date: "2024-06-01", cal: "음력 윤달", gender: "남성" }); }), "없는 윤달은 예외", g);
      ok("error.unknown_topic", throws(function () { Content.buildReading({ topic: "없는주제", birth: { date: "1990-01-01", cal: "양력", time_idx: 0, gender: "남성" } }, NOW_MS); }), "없는 주제", g);
      ok("error.missing_gender", throws(function () { Content.buildReading({ topic: "무료사주", birth: { date: "1990-01-01", cal: "양력", time_idx: 0, gender: "" } }, NOW_MS); }), "성별 누락", g);
      ok("error.missing_partner", throws(function () { Content.buildReading({ topic: "연인궁합", birth: { date: "1990-01-01", cal: "양력", time_idx: 0, gender: "남성" } }, NOW_MS); }), "상대 누락", g);
    })();

    // ── 11) 결정성(vary) 검증: 같은 입력은 항상 같은 문장 ──
    (function () {
      var g = "determinism";
      var req = { topic: "종합사주", name: "김철호", birth: cases[0] };
      var r1 = Content.buildReading(req, NOW_MS);
      var r2 = Content.buildReading(req, NOW_MS);
      ok("determinism.same_sections", JSON.stringify(r1.sections) === JSON.stringify(r2.sections), "sections differ", g);
      ok("determinism.section_count", r1.sections.length === 15, "got " + r1.sections.length, g);
      var reqExtra = { topic: "종합사주", name: "김철호", birth: cases[0], extra: "올해 이직해도 될까요?" };
      var rExtra = Content.buildReading(reqExtra, NOW_MS);
      ok("determinism.section_count_extra", rExtra.sections.length === 16, "got " + rExtra.sections.length, g);
      ok("determinism.extra_first", rExtra.sections[0].title === "먼저 여쭤보신 내용", "got " + rExtra.sections[0].title, g);
      var total = r1.sections.reduce(function (s, x) { return s + x.body.length; }, 0);
      ok("determinism.length", total > 5000, "total " + total, g);
      for (var i = 0; i < r1.sections.length; i++) {
        ok("determinism.title_nonempty." + i, r1.sections[i].title.trim().length > 0, "empty title", g);
        ok("determinism.body_nonempty." + i, r1.sections[i].body.trim().length > 0, "empty body", g);
        ok("determinism.no_placeholder." + i, r1.sections[i].body.indexOf("%s") === -1 && r1.sections[i].body.indexOf("{ratio}") === -1, "placeholder", g);
      }
    })();

    RESULT.ok = RESULT.failed === 0;
    return RESULT;
  }

  try {
    global.__TEST_RESULT__ = run();
  } catch (e) {
    RESULT.ok = false;
    RESULT.fatal = String(e && e.stack ? e.stack : e);
    global.__TEST_RESULT__ = RESULT;
  }

  if (typeof console !== "undefined" && console.log) {
    var R = global.__TEST_RESULT__;
    console.log("=== test_pwa ===");
    if (R.fatal) console.log("FATAL:", R.fatal);
    var names = Object.keys(R.groups || {});
    for (var i = 0; i < names.length; i++) {
      var gg = R.groups[names[i]];
      console.log("  " + names[i] + ": " + gg.passed + "/" + gg.checks + (gg.failed ? "  [FAILED " + gg.failed + "]" : ""));
    }
    console.log("  TOTAL: " + R.passed + "/" + R.checks + " passed, failed=" + R.failed + ", approx=" + R.approx);
    if (R.failures && R.failures.length) {
      console.log("  --- failures (first " + R.failures.length + ") ---");
      for (var f = 0; f < R.failures.length; f++) {
        console.log("  * " + JSON.stringify(R.failures[f]));
      }
    }
    console.log(R.ok ? "RESULT: OK" : "RESULT: FAIL");
  }
  if (typeof module !== "undefined" && module.exports) module.exports = global.__TEST_RESULT__;
  if (typeof process !== "undefined" && process.exit) process.exit(global.__TEST_RESULT__.ok ? 0 : 1);
})(typeof globalThis !== "undefined" ? globalThis : this);
