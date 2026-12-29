/*!
 * saju.js — 사주명리 계산 엔진 (순수 JavaScript, 외부 의존성 없음)
 *
 * mini-apps/saju-app/saju.py 의 1:1 포팅:
 *   - 1900~2050 KARI 음양력 변환 테이블
 *   - 24절입 태양황경 계산(메우스 저정밀식)
 *   - 4기둥 8글자, 지장간·오행·일간 강약·용신·십성·대운·세운·월운·궁합
 *
 * 브라우저에서는 globalThis.Saju, Node 에서는 module.exports 로 노출된다.
 */
(function (global) {
  "use strict";

  /* ─────────────────────────── 상수 ─────────────────────────── */
  var STEMS = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  var STEM_KO = ["갑", "을", "병", "정", "무", "기", "경", "신", "임", "계"];
  var BRANCHES = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  var BRANCH_KO = ["자", "축", "인", "묘", "진", "사", "오", "미", "신", "유", "술", "해"];
  var BRANCH_ANIMAL = ["쥐", "소", "호랑이", "토끼", "용", "뱀", "말", "양", "원숭이", "닭", "개", "돼지"];
  var ELEMS = ["목", "화", "토", "금", "수"];
  var ELEM_HANJA = ["木", "火", "土", "金", "水"];
  var ELEM_KEYS = ["wood", "fire", "earth", "metal", "water"];

  var STEM_ELEM = [0, 0, 1, 1, 2, 2, 3, 3, 4, 4];
  var BRANCH_ELEM = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];

  // 지장간 (본기·중기·여기 순)
  var HIDDEN = {
    0: [9], 1: [5, 9, 7], 2: [0, 2, 4], 3: [1], 4: [4, 1, 9], 5: [2, 4, 6],
    6: [3, 5], 7: [5, 3, 1], 8: [6, 8, 4], 9: [7], 10: [4, 7, 3], 11: [8, 0]
  };

  var GOD_NAMES = ["비견", "겁재", "식신", "상관", "편재", "정재", "편관", "정관", "편인", "정인"];
  var GOD_GROUP = {
    "비견": "비겁", "겁재": "비겁", "식신": "식상", "상관": "식상",
    "편재": "재성", "정재": "재성", "편관": "관성", "정관": "관성",
    "편인": "인성", "정인": "인성"
  };

  // 시진: 0=모름, 1=자시 ... 12=해시
  var HOUR_LABELS = [
    "모름", "자시(23:30~01:29)", "축시(01:30~03:29)", "인시(03:30~05:29)",
    "묘시(05:30~07:29)", "진시(07:30~09:29)", "사시(09:30~11:29)",
    "오시(11:30~13:29)", "미시(13:30~15:29)", "신시(15:30~17:29)",
    "유시(17:30~19:29)", "술시(19:30~21:29)", "해시(21:30~23:29)"
  ];
  var HOUR_SHORT = ["모름", "자시", "축시", "인시", "묘시", "진시", "사시", "오시", "미시", "신시", "유시", "술시", "해시"];
  var HOUR_BRANCH = [null, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
  var HOUR_REP_MIN = [720, 30, 150, 270, 390, 510, 630, 750, 870, 990, 1110, 1230, 1350];

  /* ─────────────────────── 음양력 테이블 (1900~2050) ─────────────────────── */
  // LUNAR_CODES[i] : 1900+i 년의 (윤달 월 4bit) | (월별 30일 여부 13bit << 4)
  //   bit(4 + m-1) = 음력 m월이 30일이면 1 (m=1..12), bit(16) = 윤달이 30일이면 1
  var LUNAR_CODES = [48424,29984,59984,45733,25776,43440,109156,22176,46480,47778,29984,55894,45648,42160,38325,43728,22176,23378,47760,56615,55584,53840,53973,38240,11088,44500,27968,55952,60578,59680,27238,21104,42352,103781,44448,27968,95507,29840,110903,43312,21168,86454,38608,46752,121412,47680,46224,54450,43344,43703,21200,43728,109221,56096,55872,125459,54432,55640,43360,21856,22358,44368,27936,30036,59984,58528,25827,43440,44391,22176,46480,47909,29984,29264,45748,42160,39608,10960,22192,88726,55952,55584,55636,53840,58586,42336,11104,44758,27968,55952,60709,59680,53856,21219,42352,39784,46496,27968,30357,29840,26928,43380,21168,42416,43746,13984,56663,47680,46224,54581,43344,21200,86739,43728,47785,23840,55888,60069,54432,43344,43476,21856,43856,44386,27936,30294,59984,58528,25957,51632,21920,22227,46736,62763,29984,45648,110774,42160,19120,11189,22224,46736,55970,55584,59991,53840,42192,107733,11104,23376,93459];
  // 각 음력년의 1월 1일(설날)이 전년 설날로부터 며칠 뒤인지 (1900년 설날 = 1900-01-31)
  var LUNAR_STARTS_DELTA = [384,354,355,383,354,355,384,354,355,384,354,384,354,354,384,355,354,384,355,384,354,354,384,354,354,385,354,355,384,354,383,354,355,384,355,354,384,354,384,354,354,384,355,355,384,354,354,384,354,384,354,355,384,355,354,384,354,384,354,354,384,355,354,384,355,354,383,355,384,354,355,384,354,354,384,354,384,354,355,384,355,354,384,354,384,354,354,385,354,355,384,354,354,383,355,384,355,354,384,354,354,384,354,355,384,354,385,354,354,384,354,354,384,355,384,354,355,384,354,354,384,354,355,384,354,384,355,354,383,355,354,384,355,384,354,354,384,354,354,384,355,355,384,354,384,354,354,384,354,355,384,384];
  var LUNAR_YEAR_MIN = 1900;
  var LUNAR_YEAR_MAX = 2050;

  /* ─────────────────────────── 날짜 유틸 ─────────────────────────── */
  var KST_OFFSET_MS = 9 * 3600 * 1000;
  var MS_DAY = 86400000;
  // Python date.toordinal(): 0001-01-01 = 1, 1970-01-01 = 719163
  var ORD_EPOCH = 719163;

  function pymod(a, n) { return ((a % n) + n) % n; }

  function pad2(n) { return (n < 10 ? "0" : "") + n; }

  function daysInMonth(y, m) {
    return new Date(Date.UTC(y, m, 0)).getUTCDate();
  }

  function checkYMD(y, m, d) {
    if (!(m >= 1 && m <= 12)) return false;
    var dim = daysInMonth(y, m);
    return d >= 1 && d <= dim;
  }

  function ordOf(ymd) {
    return Math.floor(Date.UTC(ymd.y, ymd.m - 1, ymd.d) / MS_DAY) + ORD_EPOCH;
  }

  function fromOrd(o) {
    var t = new Date((o - ORD_EPOCH) * MS_DAY);
    return { y: t.getUTCFullYear(), m: t.getUTCMonth() + 1, d: t.getUTCDate() };
  }

  function isoOf(ymd) {
    return String(ymd.y).padStart(4, "0") + "-" + pad2(ymd.m) + "-" + pad2(ymd.d);
  }

  function normalizeYMD(v) {
    if (typeof v === "string") {
      var p = v.split("-");
      return { y: parseInt(p[0], 10), m: parseInt(p[1], 10), d: parseInt(p[2], 10) };
    }
    if (Array.isArray(v)) return { y: v[0], m: v[1], d: v[2] };
    return { y: v.y, m: v.m, d: v.d };
  }

  // KST 기준 datetime → epoch ms
  function kstMs(y, mo, d, h, mi) {
    return Date.UTC(y, mo - 1, d, h || 0, mi || 0, 0) - KST_OFFSET_MS;
  }

  function kstParts(ms) {
    var t = new Date(ms + KST_OFFSET_MS);
    return {
      year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate(),
      hour: t.getUTCHours(), minute: t.getUTCMinutes(), second: t.getUTCSeconds()
    };
  }

  function fmtKST(ms, withTime) {
    var p = kstParts(ms);
    var s = String(p.year).padStart(4, "0") + "-" + pad2(p.month) + "-" + pad2(p.day);
    if (withTime) s += " " + pad2(p.hour) + ":" + pad2(p.minute);
    return s;
  }

  // Python round(x, nd) 에 최대한 맞춘 반올림 (짝수 반올림 tie 처리)
  function pyRound(x, nd) {
    nd = nd || 0;
    if (!isFinite(x)) return x;
    var f = Math.pow(10, nd);
    var y = x * f;
    var fl = Math.floor(y);
    var diff = y - fl;
    var r;
    if (Math.abs(diff - 0.5) < 1e-9) r = (fl % 2 === 0) ? fl : fl + 1;
    else r = Math.round(y);
    return r / f;
  }

  /* ─────────────────────────── 음양력 변환 ─────────────────────────── */
  var _LUNAR_STARTS = (function () {
    var arr = [ordOf({ y: 1900, m: 1, d: 31 })];
    for (var i = 0; i < LUNAR_STARTS_DELTA.length; i++) {
      if (i >= LUNAR_YEAR_MAX - LUNAR_YEAR_MIN) break;
      arr.push(arr[arr.length - 1] + LUNAR_STARTS_DELTA[i]);
    }
    if (arr.length === LUNAR_YEAR_MAX - LUNAR_YEAR_MIN + 1) {
      arr.push(arr[arr.length - 1] + LUNAR_STARTS_DELTA[LUNAR_STARTS_DELTA.length - 1]);
    }
    return arr;
  })();

  var LUNAR_SOLAR_MIN = fromOrd(_LUNAR_STARTS[0]);
  var LUNAR_SOLAR_MAX = fromOrd(_LUNAR_STARTS[_LUNAR_STARTS.length - 1] - 1);

  function lunar_month_len(year, month, is_leap) {
    var code = LUNAR_CODES[year - LUNAR_YEAR_MIN];
    if (is_leap) return ((code >> 16) & 1) ? 30 : 29;
    return ((code >> (4 + month - 1)) & 1) ? 30 : 29;
  }

  function lunar_leap_month(year) {
    return LUNAR_CODES[year - LUNAR_YEAR_MIN] & 0xF;
  }

  /** 음력 → 양력 {y,m,d}. 범위 밖이거나 그 해에 없는 윤달·날짜면 Error. */
  function lunar_to_solar(year, month, day, is_leap) {
    is_leap = !!is_leap;
    if (!(LUNAR_YEAR_MIN <= year && year <= LUNAR_YEAR_MAX)) {
      throw new Error("음력은 1900~2050년만 지원합니다.");
    }
    var leap = lunar_leap_month(year);
    if (is_leap && leap !== month) {
      throw new Error(year + "년 음력 " + month + "월에는 윤달이 없습니다.");
    }
    if (!(1 <= month && month <= 12)) {
      throw new Error("음력 달이 올바르지 않습니다.");
    }
    var start = _LUNAR_STARTS[year - LUNAR_YEAR_MIN];
    var off = 0;
    for (var mm = 1; mm < month; mm++) {
      off += lunar_month_len(year, mm, false);
      if (leap === mm) off += lunar_month_len(year, mm, true);
    }
    if (is_leap) off += lunar_month_len(year, month, false);
    var ln = lunar_month_len(year, month, is_leap);
    if (!(1 <= day && day <= ln)) {
      throw new Error(year + "년 음력 " + month + "월은 " + ln + "일까지 있습니다.");
    }
    off += day - 1;
    if (off < 0 || start + off >= _LUNAR_STARTS[year + 1 - LUNAR_YEAR_MIN]) {
      throw new Error("음력 날짜가 올바르지 않습니다.");
    }
    return fromOrd(start + off);
  }

  /** 양력 {y,m,d} → [음력 연, 월, 일, 윤달 여부] */
  function solar_to_lunar(dt) {
    var o = ordOf(dt);
    if (o < _LUNAR_STARTS[0] || o >= _LUNAR_STARTS[_LUNAR_STARTS.length - 1]) {
      throw new Error("음력 변환은 1900년 1월 31일~2050년까지만 지원합니다.");
    }
    var y = LUNAR_YEAR_MAX;
    var lo = LUNAR_YEAR_MIN, hi = LUNAR_YEAR_MAX;
    while (lo <= hi) {
      var mid = Math.floor((lo + hi) / 2);
      if (_LUNAR_STARTS[mid - LUNAR_YEAR_MIN] <= o) { y = mid; lo = mid + 1; }
      else hi = mid - 1;
    }
    var off = o - _LUNAR_STARTS[y - LUNAR_YEAR_MIN];
    var leap = lunar_leap_month(y);
    for (var mm = 1; mm <= 12; mm++) {
      var ln = lunar_month_len(y, mm, false);
      if (off < ln) return [y, mm, off + 1, false];
      off -= ln;
      if (leap === mm) {
        ln = lunar_month_len(y, mm, true);
        if (off < ln) return [y, mm, off + 1, true];
        off -= ln;
      }
    }
    throw new Error("음력 변환에 실패했습니다.");
  }

  /* ─────────────────────────── 24절기(12절) ─────────────────────────── */
  // 절입(節入): 소한(285°)부터 15° 간격. 달(월건)은 이 절입 시각으로 바뀐다.
  // [절기 이름, 태양 황경, 그 절입부터 시작하는 월건 지지 index]
  var TERMS = [
    ["소한", 285, 1],   // 丑월
    ["입춘", 315, 2],   // 寅월 — 사주년도 여기서 바뀐다
    ["경칩", 345, 3],   // 卯월
    ["청명", 15, 4],    // 辰월
    ["입하", 45, 5],    // 巳월
    ["망종", 75, 6],    // 午월
    ["소서", 105, 7],   // 未월
    ["입추", 135, 8],   // 申월
    ["백로", 165, 9],   // 酉월
    ["한로", 195, 10],  // 戌월
    ["입동", 225, 11],  // 亥월
    ["대설", 255, 0]    // 子월
  ];

  function _sun_longitude(jd) {
    // 태양 겉보기 황경(도). 메우스 저정밀식(오차 ~0.01°).
    var t = (jd - 2451545.0) / 36525.0;
    var l0 = 280.46646 + 36000.76983 * t + 0.0003032 * t * t;
    var m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
    var mr = pymod(m, 360) * Math.PI / 180;
    var c = ((1.914602 - 0.004817 * t - 0.000014 * t * t) * Math.sin(mr)
         + (0.019993 - 0.000101 * t) * Math.sin(2 * mr)
         + 0.000289 * Math.sin(3 * mr));
    var omega = 125.04 - 1934.136 * t;
    return pymod(l0 + c - 0.00569 - 0.00478 * Math.sin(omega * Math.PI / 180), 360);
  }

  var _termCache = Object.create(null);

  /** year년에 태양 황경이 deg°가 되는 시각(KST epoch ms). */
  function term_datetime(year, deg) {
    var key = year + "|" + deg;
    if (_termCache[key] !== undefined) return _termCache[key];
    var base = kstMs(year, 1, 1, 0, 0);
    var jd = base / 1000 / 86400 + 2440587.5;
    var lon = _sun_longitude(jd);
    jd += pymod(deg - lon, 360) / 0.98564736;
    for (var i = 0; i < 5; i++) {
      var d = pymod(deg - _sun_longitude(jd) + 180, 360) - 180;
      jd += d / 0.98564736;
    }
    var ts = (jd - 2440587.5) * 86400.0;
    var ms = Math.round(ts * 1000);
    _termCache[key] = ms;
    return ms;
  }

  function _termsOfYear(year) {
    var out = [];
    for (var i = 0; i < TERMS.length; i++) {
      out.push({ ms: term_datetime(year, TERMS[i][1]), name: TERMS[i][0], branch: TERMS[i][2] });
    }
    return out;
  }

  function _termCandidates(year) {
    return _termsOfYear(year - 1).concat(_termsOfYear(year), _termsOfYear(year + 1));
  }

  /** dt 이전(또는 같은 시각)의 마지막 절입 → {ms, name, branch} */
  function term_before(dtMs) {
    var y = kstParts(dtMs).year;
    var cands = _termCandidates(y);
    var best = null;
    for (var i = 0; i < cands.length; i++) {
      var c = cands[i];
      if (c.ms <= dtMs) {
        if (best === null || c.ms > best.ms) best = c;
      }
    }
    return best;
  }

  /** dt 이후의 첫 절입 → {ms, name, branch} */
  function next_term_after(dtMs) {
    var y = kstParts(dtMs).year;
    var cands = _termCandidates(y).slice().sort(function (a, b) { return a.ms - b.ms; });
    for (var i = 0; i < cands.length; i++) {
      if (cands[i].ms > dtMs) return cands[i];
    }
    return null;
  }

  /** dt 이전의 마지막 절입(엄격히 <) → {ms, name, branch} */
  function prev_term_before(dtMs) {
    var y = kstParts(dtMs).year;
    var cands = _termCandidates(y).slice().sort(function (a, b) { return a.ms - b.ms; });
    var prev = null;
    for (var i = 0; i < cands.length; i++) {
      if (cands[i].ms < dtMs) prev = cands[i];
      else break;
    }
    return prev;
  }

  /* ─────────────────────────── 사주 원국 ─────────────────────────── */
  function ten_god(day_stem, other_stem) {
    var de = STEM_ELEM[day_stem], oe = STEM_ELEM[other_stem];
    var same = (day_stem % 2) === (other_stem % 2);
    if (de === oe) return same ? "비견" : "겁재";
    if ((de + 1) % 5 === oe) return same ? "식신" : "상관";
    if ((de + 2) % 5 === oe) return same ? "편재" : "정재";
    if ((oe + 2) % 5 === de) return same ? "편관" : "정관";
    return same ? "편인" : "정인";
  }

  function elem_of_stem(s) { return STEM_ELEM[s]; }
  function elem_of_branch(b) { return BRANCH_ELEM[b]; }
  function pillar_text(stem, branch) { return STEMS[stem] + BRANCHES[branch]; }
  function pillar_ko(stem, branch) { return STEM_KO[stem] + BRANCH_KO[branch]; }
  function sexagenary_index(stem, branch) { return pymod(6 * stem - 5 * branch, 60); }
  function index_to_pillar(idx) { idx = pymod(idx, 60); return [idx % 10, idx % 12]; }
  /** 율리우스일 기준 일주 index (0=甲子). 2000-01-01 = 戊午(54)로 검증됨. */
  function day_pillar_index(d) { return (ordOf(d) + 1721474) % 60; }
  /** 입춘 이후 사주년 기준 년주 index. 1984=甲子. */
  function year_pillar_index(year) { return pymod(year - 4, 60); }

  function _hour_branch_to_rep_dt(d, hour_idx) {
    if (hour_idx === null || hour_idx === undefined || hour_idx === 0) {
      return kstMs(d.y, d.m, d.d, 12, 0);
    }
    var mins = HOUR_REP_MIN[hour_idx];
    return kstMs(d.y, d.m, d.d, 0, 0) + mins * 60000;
  }

  /** 양력 solar_date({y,m,d} 또는 'YYYY-MM-DD')와 시진 index(0=모름, 1..12) → 원국 */
  function four_pillars(solar_date, hour_idx) {
    var d = normalizeYMD(solar_date);
    if (hour_idx === undefined) hour_idx = 0;
    var dt = _hour_branch_to_rep_dt(d, hour_idx);
    // 절입으로 달·년 정하기
    var t = term_before(dt);
    var termMs = t.ms, termName = t.name, monthBranch = t.branch;
    // 사주년: 입춘(2월 절입) 이후면 그 해, 이전이면 전 해
    var dp = kstParts(dt);
    var year = dp.year;
    var ichun = term_datetime(dp.year, 315);
    if (dt < ichun) year -= 1;
    var yIdx = year_pillar_index(year);
    var yStem = yIdx % 10, yBranch = yIdx % 12;
    // 월주: 오호둔법 — 甲己년 丙寅月起
    var k = pymod(monthBranch - 2, 12);
    var mStem = ((yStem % 5) * 2 + 2 + k) % 10;
    var mBranch = monthBranch;
    // 일주
    var dIdx = day_pillar_index(d);
    var dStem = dIdx % 10, dBranch = dIdx % 12;
    // 시주: 오서둔법 — 甲己日 甲子時
    var hb = (hour_idx !== null && hour_idx !== undefined && hour_idx >= 0 && hour_idx <= 12) ? HOUR_BRANCH[hour_idx] : null;
    var hStem = null, hBranch = null;
    if (hb !== null && hb !== undefined) {
      hStem = ((dStem % 5) * 2 + hb) % 10;
      hBranch = hb;
    }
    return {
      year: { stem: yStem, branch: yBranch },
      month: { stem: mStem, branch: mBranch },
      day: { stem: dStem, branch: dBranch },
      hour: (hb !== null && hb !== undefined) ? { stem: hStem, branch: hBranch } : null,
      saju_year: year,
      month_term: termName,
      month_term_dt: fmtKST(termMs, true),
      month_term_ms: termMs,
      dt: dt
    };
  }

  function _hidden_weights(branch) {
    var hs = HIDDEN[branch];
    if (hs.length === 1) return [[hs[0], 1.0]];
    if (hs.length === 2) return [[hs[0], 0.7], [hs[1], 0.3]];
    return [[hs[0], 0.6], [hs[1], 0.25], [hs[2], 0.15]];
  }

  var BRANCH_POS_W = { year: 1.2, month: 3.0, day: 2.0, hour: 1.0 };
  var STEM_POS_W = { year: 1.0, month: 1.2, day: 1.0, hour: 0.9 };
  var POSITIONS = ["year", "month", "day", "hour"];

  /** 오행별 기운 점수(천간·지지 지장간 가중치 포함) → [목,화,토,금,수] */
  function element_strength(pillars) {
    var scores = [0.0, 0.0, 0.0, 0.0, 0.0];
    for (var i = 0; i < POSITIONS.length; i++) {
      var pos = POSITIONS[i];
      var p = pillars[pos];
      if (!p) continue;
      if (p.stem !== null && p.stem !== undefined) {
        scores[STEM_ELEM[p.stem]] += STEM_POS_W[pos];
      }
      if (p.branch !== null && p.branch !== undefined) {
        var bw = BRANCH_POS_W[pos];
        var hw = _hidden_weights(p.branch);
        for (var j = 0; j < hw.length; j++) {
          scores[STEM_ELEM[hw[j][0]]] += bw * hw[j][1];
        }
      }
    }
    return scores;
  }

  /** 눈에 보이는 8글자(모르면 6글자) 기준 오행 개수 */
  function element_counts_visible(pillars) {
    var cnt = [0, 0, 0, 0, 0];
    for (var i = 0; i < POSITIONS.length; i++) {
      var p = pillars[POSITIONS[i]];
      if (!p) continue;
      if (p.stem !== null && p.stem !== undefined) cnt[STEM_ELEM[p.stem]] += 1;
      if (p.branch !== null && p.branch !== undefined) cnt[BRANCH_ELEM[p.branch]] += 1;
    }
    return cnt;
  }

  /** 일간 기준 특정 오행이 어떤 십성에 해당하는지 (양간 기준 이름, 음간은 반대) */
  function gods_of_element(day_stem, elem) {
    var de = STEM_ELEM[day_stem];
    var yang = day_stem % 2 === 0;
    if (elem === de) return yang ? ["비견", "겁재"] : ["겁재", "비견"];
    if (elem === (de + 1) % 5) return yang ? ["식신", "상관"] : ["상관", "식신"];
    if (elem === (de + 2) % 5) return yang ? ["편재", "정재"] : ["정재", "편재"];
    if (elem === (de + 3) % 5) return yang ? ["편관", "정관"] : ["정관", "편관"];
    return yang ? ["편인", "정인"] : ["정인", "편인"];
  }

  /** 천간 3개 + 지지 본기 기준 십성 세기 */
  function ten_god_counts(pillars) {
    var day_stem = pillars.day.stem;
    var counts = {};
    for (var g = 0; g < GOD_NAMES.length; g++) counts[GOD_NAMES[g]] = 0;
    var stemPos = ["year", "month", "hour"];
    for (var i = 0; i < stemPos.length; i++) {
      var p = pillars[stemPos[i]];
      if (p && p.stem !== null && p.stem !== undefined) {
        counts[ten_god(day_stem, p.stem)] += 1;
      }
    }
    for (var j = 0; j < POSITIONS.length; j++) {
      var q = pillars[POSITIONS[j]];
      if (q && q.branch !== null && q.branch !== undefined) {
        var main = HIDDEN[q.branch][0];
        counts[ten_god(day_stem, main)] += 1;
      }
    }
    return counts;
  }

  function strength_and_yongsin(pillars) {
    var day_stem = pillars.day.stem;
    var de = STEM_ELEM[day_stem];
    var scores = element_strength(pillars);
    var total = 0;
    for (var i = 0; i < 5; i++) total += scores[i];
    if (!total) total = 1.0;
    var pct = [];
    for (var i2 = 0; i2 < 5; i2++) pct.push(pyRound(scores[i2] * 100.0 / total, 1));
    var support_elems = [de, pymod(de - 1, 5)]; // 비겁 + 인성
    var support = scores[de] + scores[pymod(de - 1, 5)];
    var ratio = support / total;

    var label, band;
    if (ratio >= 0.54) { label = "신강"; band = "strong"; }
    else if (ratio <= 0.42) { label = "신약"; band = "weak"; }
    else if (ratio > 0.48) { label = "중화신강"; band = "mid_strong"; }
    else { label = "중화신약"; band = "mid_weak"; }

    var ys, need_desc, cands, weights, bestVal, e, v;
    if (band === "strong" || band === "mid_strong") {
      cands = [(de + 1) % 5, (de + 2) % 5, (de + 3) % 5];
      weights = {};
      weights[cands[0]] = 1.0; weights[cands[1]] = 0.92; weights[cands[2]] = 0.96;
      ys = cands[0]; bestVal = scores[cands[0]] * weights[cands[0]];
      for (var a = 1; a < cands.length; a++) {
        v = scores[cands[a]] * weights[cands[a]];
        if (v < bestVal) { bestVal = v; ys = cands[a]; }
      }
      need_desc = "일간의 힘이 넘치는 편이라, 그 기운을 쓰고 덜어내는 쪽이 필요합니다";
    } else if (band === "weak" || band === "mid_weak") {
      cands = [de, pymod(de - 1, 5)];
      ys = cands[0]; bestVal = scores[cands[0]];
      for (var b = 1; b < cands.length; b++) {
        if (scores[cands[b]] < bestVal) { bestVal = scores[cands[b]]; ys = cands[b]; }
      }
      need_desc = "일간을 받쳐 주는 기운이 부족한 편이라, 힘을 보태 주는 쪽이 필요합니다";
    } else {
      ys = 0; bestVal = scores[0];
      for (e = 1; e < 5; e++) { if (scores[e] < bestVal) { bestVal = scores[e]; ys = e; } }
      need_desc = "오행이 비교적 고른 편이라, 가장 약하게 비어 있는 기운을 채워 주는 것이 좋습니다";
    }

    var huisun = pymod(ys - 1, 5);
    var ys_god = gods_of_element(day_stem, ys)[0];
    var hui_god = gods_of_element(day_stem, huisun)[0];

    var strongest = 0, weakest = 0;
    for (e = 1; e < 5; e++) {
      if (scores[e] > scores[strongest]) strongest = e;
      if (scores[e] < scores[weakest]) weakest = e;
    }
    var lacking = [], excess = [];
    for (e = 0; e < 5; e++) {
      if (pct[e] < 12.0) lacking.push(e);
      if (pct[e] >= 30.0) excess.push(e);
    }

    return {
      scores: scores, pct: pct, ratio: pyRound(ratio, 3),
      label: label, band: band, need_desc: need_desc,
      yongsin: ys, huisun: huisun, yongsin_god: ys_god, huisun_god: hui_god,
      strongest: strongest, weakest: weakest,
      lacking: lacking, excess: excess
    };
  }

  /** 대운: 년간 음양과 성별로 순행/역행, 절입까지 일수÷3 = 대운수 */
  function daewoon(pillars, birthMs, gender) {
    var y_stem = pillars.year.stem;
    var yang_year = (y_stem % 2 === 0);
    var is_male = (gender === "남성");
    var forward = (yang_year && is_male) || ((!yang_year) && (!is_male));
    var t;
    if (forward) t = next_term_after(birthMs);
    else t = prev_term_before(birthMs);
    var days = Math.abs(t.ms - birthMs) / 1000 / 86400.0;
    var start_age = Math.trunc(pyRound(days / 3.0));
    start_age = Math.max(1, Math.min(10, start_age));
    var m_idx = sexagenary_index(pillars.month.stem, pillars.month.branch);
    var lst = [];
    for (var k = 1; k <= 8; k++) {
      var idx = forward ? (m_idx + k) % 60 : pymod(m_idx - k, 60);
      var sb = index_to_pillar(idx);
      var s = sb[0], b = sb[1];
      var sa = start_age + (k - 1) * 10;
      lst.push({
        k: k, stem: s, branch: b, pillar: pillar_text(s, b),
        ko: pillar_ko(s, b), start_age: sa, end_age: sa + 9,
        god_stem: ten_god(pillars.day.stem, s),
        god_branch: ten_god(pillars.day.stem, HIDDEN[b][0])
      });
    }
    return { forward: forward, start_age: start_age, list: lst,
             term_used: t.name, days: pyRound(days, 1) };
  }

  function current_daewoon(dw, age) {
    for (var i = 0; i < dw.list.length; i++) {
      var d = dw.list[i];
      if (d.start_age <= age && age <= d.end_age) return d;
    }
    if (age < dw.start_age) return null;
    return dw.list[dw.list.length - 1];
  }

  /** 세운: 해당 양력년도의 간지(입춘 기준 사주년) */
  function seun_for_year(pillars, year) {
    var idx = year_pillar_index(year);
    var s = idx % 10, b = idx % 12;
    var ds = pillars.day.stem;
    return {
      year: year, stem: s, branch: b,
      pillar: pillar_text(s, b), ko: pillar_ko(s, b),
      hanja: STEMS[s] + BRANCHES[b],
      god_stem: ten_god(ds, s), god_branch: ten_god(ds, HIDDEN[b][0]),
      elem_stem: STEM_ELEM[s], elem_branch: BRANCH_ELEM[b],
      animal: BRANCH_ANIMAL[b]
    };
  }

  /** year년 1~12월의 월건(각 달 15일 기준 절입)과 십성 흐름 */
  function monthly_flow(pillars, year) {
    var ds = pillars.day.stem;
    var out = [];
    for (var m = 1; m <= 12; m++) {
      var dt = kstMs(year, m, 15, 12, 0);
      var tb = term_before(dt);
      var name = tb.name, branch = tb.branch;
      var y_stem;
      if (dt < term_datetime(year, 315)) y_stem = year_pillar_index(year - 1) % 10;
      else y_stem = year_pillar_index(year) % 10;
      var k = pymod(branch - 2, 12);
      var stem = ((y_stem % 5) * 2 + 2 + k) % 10;
      out.push({
        month: m, stem: stem, branch: branch,
        pillar: pillar_text(stem, branch), ko: pillar_ko(stem, branch),
        term: name,
        god: ten_god(ds, stem), god_branch: ten_god(ds, HIDDEN[branch][0]),
        elem: BRANCH_ELEM[branch]
      });
    }
    return out;
  }

  /* ─────────────────────────── 관계(합·충) ─────────────────────────── */
  var YUKHAP = [[0, 1], [2, 11], [3, 10], [4, 9], [5, 8], [6, 7]];
  var SAMHAP = [
    { tri: [8, 0, 4], el: "수" },
    { tri: [11, 3, 7], el: "목" },
    { tri: [2, 6, 10], el: "화" },
    { tri: [5, 9, 1], el: "금" }
  ];
  var CHUNG = [[0, 6], [1, 7], [2, 8], [3, 9], [4, 10], [5, 11]];
  var HYEONG = [[2, 5], [5, 8], [2, 8], [1, 4], [4, 7], [1, 7], [0, 3]];
  var JAHYEONG = [4, 6, 9, 11];
  var HAE = [[0, 7], [1, 6], [2, 5], [3, 4], [8, 11], [9, 10]];
  var PA = [[0, 9], [1, 4], [2, 11], [3, 6], [5, 8], [7, 10]];

  function pairIn(list, a, b) {
    for (var i = 0; i < list.length; i++) {
      if ((list[i][0] === a && list[i][1] === b) || (list[i][0] === b && list[i][1] === a)) return true;
    }
    return false;
  }

  /** 두 지지의 관계 목록 */
  function branch_relations(a, b) {
    var rel = [];
    if (a === b) {
      if (JAHYEONG.indexOf(a) !== -1) {
        rel.push({ type: "형", name: "자형", score: -3,
          desc: "같은 지지가 겹쳐 자기 안에서 갈등이 생기기 쉬운 형(刑)입니다." });
      } else {
        rel.push({ type: "같음", name: "동일 지지", score: 1,
          desc: "같은 기운이 겹쳐 서로를 잘 알지만 고집이 부딪힐 수 있습니다." });
      }
      return rel;
    }
    if (pairIn(YUKHAP, a, b)) {
      rel.push({ type: "육합", name: "육합", score: 12,
        desc: "서로 끌어당기며 하나로 묶이는 육합으로, 정서적 유대가 강합니다." });
    }
    for (var i = 0; i < SAMHAP.length; i++) {
      var tri = SAMHAP[i].tri;
      if (tri.indexOf(a) !== -1 && tri.indexOf(b) !== -1) {
        rel.push({ type: "삼합", name: "삼합의 기운", score: 8,
          desc: "같은 삼합 무리에 속해 " + SAMHAP[i].el + " 기운으로 힘을 보태는 관계입니다." });
      }
    }
    if (pairIn(CHUNG, a, b)) {
      rel.push({ type: "충", name: "충", score: -11,
        desc: "정면으로 부딪히는 충으로, 강한 끌림과 잦은 마찰이 함께 옵니다." });
    }
    if (pairIn(HYEONG, a, b)) {
      rel.push({ type: "형", name: "형", score: -7,
        desc: "서로 예리하게 긁는 형으로, 사소한 말이 상처가 되기 쉽습니다." });
    }
    if (pairIn(HAE, a, b)) {
      rel.push({ type: "해", name: "해", score: -5,
        desc: "은근한 서운함이 쌓이는 해 관계입니다." });
    }
    if (pairIn(PA, a, b)) {
      rel.push({ type: "파", name: "파", score: -4,
        desc: "작은 일로 틀어지기 쉬운 파 관계입니다." });
    }
    if (!rel.length) {
      rel.push({ type: "무관", name: "특별한 합·충 없음", score: 0,
        desc: "직접적인 합이나 충이 없어 관계의 온도는 두 사람의 노력이 정합니다." });
    }
    return rel;
  }

  function has_batchim(w) {
    if (!w) return false;
    var ch = w.charAt(w.length - 1);
    var code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28) !== 0;
    return false;
  }

  /** 받침에 맞춰 조사를 붙인다. pair: '이가' | '을를' | '과와' | '으로로' */
  function josa(w, pair) {
    if (pair === "으로로") return w + (has_batchim(w) ? "으로" : "로");
    return w + (has_batchim(w) ? pair.charAt(0) : pair.charAt(pair.length - 1));
  }

  function sub_score(rels) {
    var s = 0;
    for (var i = 0; i < rels.length; i++) {
      if (rels[i].type !== "무관") s += rels[i].score;
    }
    return s;
  }

  /** 두 사람의 궁합 점수와 근거 */
  function compat_score(p1, p2, s1, s2) {
    var ds1 = p1.day.stem, ds2 = p2.day.stem;
    var e1 = STEM_ELEM[ds1], e2 = STEM_ELEM[ds2];
    var detail = {};
    var score = 55.0;
    var me = "본인의 " + ELEMS[e1] + " 기운";
    var you = "상대의 " + ELEMS[e2] + " 기운";
    var day_rel;
    if ((e1 + 1) % 5 === e2) {
      score += 9;
      day_rel = you + "이 " + me + "을 생해 주는 관계";
    } else if ((e2 + 1) % 5 === e1) {
      score += 7;
      day_rel = me + "이 " + you + "을 생해 주는 관계";
    } else if (e1 === e2) {
      score += 5;
      day_rel = "같은 " + ELEMS[e1] + " 기운끼리 만난 관계";
    } else if ((e1 + 2) % 5 === e2) {
      score += 2;
      day_rel = me + "이 " + you + "을 제어하려는 관계";
    } else {
      score += 3;
      day_rel = you + "이 " + me + "을 제어하려는 관계";
    }
    detail.day_relation = day_rel;
    detail.god_to_partner = ten_god(ds1, ds2);
    detail.god_to_me = ten_god(ds2, ds1);

    // 오행 보완
    var comp = 0;
    var notes = [];
    var pairs = [[0, s1, s2], [1, s2, s1]];
    for (var a = 0; a < pairs.length; a++) {
      var who = pairs[a][0] === 0 ? "본인" : "상대";
      var other = pairs[a][0] === 0 ? "상대" : "본인";
      var sa = pairs[a][1], sb = pairs[a][2];
      for (var li = 0; li < sa.lacking.length; li++) {
        var e = sa.lacking[li];
        if (sb.pct[e] >= 20) {
          comp += 7;
          // 원본(saju.py)은 조사 '이'를 항상 붙이고 받침에 따라 '가'를 앞에 덧붙인다 → 그대로 포팅
          notes.push(who + "의 부족한 " + ELEMS[e] + " 기운을 " + (has_batchim(other) ? other : other + "가") + "이 채워 줍니다");
        }
      }
    }
    if (!notes.length) {
      notes.push("두 사람의 오행이 비슷하게 겹쳐 서로의 빈 곳을 크게 채워 주지는 못합니다");
    }
    score += Math.min(comp, 14);
    detail.element = notes;

    // 일지(배우자궁) 관계
    var rels = branch_relations(p1.day.branch, p2.day.branch);
    for (var r = 0; r < rels.length; r++) score += rels[r].score;
    detail.day_branch = rels;

    // 월지 보조 관계
    var extra_rel = branch_relations(p1.month.branch, p2.month.branch);
    score += sub_score(extra_rel) * 0.5;
    detail.month_branch = extra_rel;

    // 강약 균형
    if ((s1.band === "weak" || s1.band === "mid_weak") && (s2.band === "strong" || s2.band === "mid_strong")) {
      score += 5;
      detail.balance = "상대의 강한 기운이 본인을 받쳐 주는 짝입니다";
    } else if ((s1.band === "strong" || s1.band === "mid_strong") && (s2.band === "weak" || s2.band === "mid_weak")) {
      score += 5;
      detail.balance = "본인의 강한 기운이 상대를 받쳐 주는 짝입니다";
    } else if (s1.band === s2.band) {
      score -= 3;
      detail.balance = "두 사람의 기운 세기가 비슷해 주도권 다툼이 생기기 쉬운 면이 있습니다";
    } else {
      detail.balance = "기운의 세기가 서로 비슷해 팽팽한 면이 있습니다";
    }

    score = Math.max(35, Math.min(96, Math.trunc(pyRound(score))));
    var band, summary;
    if (score >= 80) { band = "천생연분급"; summary = "타고난 기운이 서로를 잘 받쳐 주는 궁합입니다"; }
    else if (score >= 70) { band = "잘 맞는 궁합"; summary = "서로의 장단점을 자연스럽게 채워 주는 궁합입니다"; }
    else if (score >= 60) { band = "노력으로 채우는 궁합"; summary = "기본은 좋고, 말투와 생활 습관만 맞추면 오래 갑니다"; }
    else if (score >= 50) { band = "보완이 필요한 궁합"; summary = "끌림과 마찰이 함께 있어 서로를 이해하는 노력이 중요합니다"; }
    else { band = "많이 다른 궁합"; summary = "타고난 결이 달라 서로의 차이를 인정하는 게 우선입니다"; }
    return { score: score, band: band, summary: summary, detail: detail };
  }

  /* ─────────────────────────── 입력 → 전체 컨텍스트 ─────────────────────────── */
  /**
   * 입력 {date:'YYYY-MM-DD', cal:'양력'|'음력'|'음력 윤달', time_idx:0..12, gender, name}
   */
  function parse_birth(b) {
    if (!b || !b.date) throw new Error("생년월일을 입력해 주세요.");
    var parts = String(b.date).split("-");
    if (parts.length !== 3) throw new Error("생년월일 형식이 올바르지 않습니다.");
    var y = parseInt(parts[0], 10), m = parseInt(parts[1], 10), d = parseInt(parts[2], 10);
    if (!(y > 0) || !(m > 0) || !(d > 0) || isNaN(y) || isNaN(m) || isNaN(d)) {
      throw new Error("생년월일 형식이 올바르지 않습니다.");
    }
    if (!checkYMD(y, m, d)) {
      throw new Error("생년월일이 올바르지 않습니다. 날짜를 다시 확인해 주세요.");
    }
    var cal = b.cal || "양력";
    var solar, lunar, lunar_label, lunar_leap;
    if (cal === "양력") {
      solar = { y: y, m: m, d: d };
      var o = ordOf(solar);
      var inRange = o >= ordOf(LUNAR_SOLAR_MIN) && o <= ordOf(LUNAR_SOLAR_MAX);
      lunar = inRange ? solar_to_lunar(solar) : null;
      lunar_label = lunar ? ("음력 " + lunar[0] + "년 " + lunar[1] + "월 " + lunar[2] + "일" + (lunar[3] ? "(윤달)" : "")) : "";
      lunar_leap = !!(lunar && lunar[3]);
    } else {
      var is_leap = (cal === "음력 윤달");
      solar = lunar_to_solar(y, m, d, is_leap);
      lunar = [y, m, d, is_leap];
      lunar_label = "음력 " + y + "년 " + m + "월 " + d + "일" + (is_leap ? "(윤달)" : "(평달)");
      lunar_leap = is_leap;
    }
    if (!(1900 <= solar.y && solar.y <= 2100)) {
      throw new Error("1900~2050년 사이 생년월일만 지원합니다.");
    }
    var idx = 0;
    try { idx = parseInt(b.time_idx, 10); } catch (e0) { idx = 0; }
    if (isNaN(idx)) idx = 0;
    if (!(idx >= 0 && idx <= 12)) idx = 0;
    var gender = b.gender || "";
    if (gender !== "남성" && gender !== "여성") {
      if (gender === "남" || gender === "m" || gender === "M") gender = "남성";
      else if (gender) gender = "여성";
      else gender = "";
    }
    return {
      name: String(b.name || "").trim().slice(0, 20),
      solar: solar, lunar: lunar, lunar_leap: lunar_leap,
      lunar_label: lunar_label, cal: cal,
      time_idx: idx, hour_known: idx >= 1,
      hour_label: HOUR_SHORT[idx], hour_full: HOUR_LABELS[idx],
      gender: gender
    };
  }

  function _birth_dt_for_terms(solar, time_idx) {
    return _hour_branch_to_rep_dt(solar, time_idx >= 1 ? time_idx : 0);
  }

  function compute_chart(birth_input) {
    var pb = parse_birth(birth_input);
    var solar = pb.solar;
    var pil = four_pillars(solar, pb.time_idx);
    return {
      name: pb.name, gender: pb.gender, hour_known: pb.hour_known,
      hour_label: pb.hour_label, hour_full: pb.hour_full,
      solar: isoOf(solar),
      solar_label: solar.y + "년 " + solar.m + "월 " + solar.d + "일 (양력)",
      lunar_label: pb.lunar_label, cal: pb.cal,
      time_idx: pb.time_idx,
      saju_year: pil.saju_year, month_term: pil.month_term,
      pillars: pil
    };
  }

  function _nowParts(nowMs) {
    var p = kstParts(nowMs);
    return { year: p.year, month: p.month, day: p.day, hour: p.hour, minute: p.minute, second: p.second, ms: nowMs };
  }

  /** 화면·콘텐츠에 필요한 모든 계산을 담은 컨텍스트 */
  function full_context(birth_input, partner_input, nowMs) {
    if (nowMs === undefined || nowMs === null) nowMs = Date.now();
    else if (nowMs instanceof Date) nowMs = nowMs.getTime();
    else if (typeof nowMs === "string") nowMs = Date.parse(nowMs);
    var now = _nowParts(nowMs);
    var pb = parse_birth(birth_input);
    var solar = pb.solar;
    var solarOrd = ordOf(solar);
    var born = _birth_dt_for_terms(solar, pb.time_idx);
    var pil = four_pillars(solar, pb.time_idx);
    var sy = strength_and_yongsin(pil);
    var counts = ten_god_counts(pil);
    var vis = element_counts_visible(pil);
    var d_stem = pil.day.stem;

    var age = now.year - solar.y;
    if (now.month < solar.m || (now.month === solar.m && now.day < solar.d)) age -= 1;
    var dw = daewoon(pil, born, pb.gender || "남성");
    var cur_dw = current_daewoon(dw, age);

    // 세운 기준 연도 — 2027년 정미년(丁未)을 기준으로 풀이하고, 2026년 병오년(丙午)은 비교 기준으로 함께 본다.
    // 2026년 말부터 2027년까지는 2027년(정미)이 기준, 2028년 입춘 이후에는 그 해가 기준.
    var cur_seun_year = nowMs >= term_datetime(now.year, 315) ? now.year : now.year - 1;
    var seun_year_now = Math.max(cur_seun_year, 2027);
    var seun_now = seun_for_year(pil, seun_year_now);
    var seun_prev = seun_for_year(pil, seun_year_now - 1);
    var seun_next = seun_for_year(pil, seun_now.year + 1);

    var ctx = {
      name: pb.name, gender: pb.gender || "남성",
      hour_known: pb.hour_known, hour_label: pb.hour_label,
      solar: isoOf(solar), solar_label: solar.y + "년 " + solar.m + "월 " + solar.d + "일",
      lunar_label: pb.lunar_label, cal: pb.cal,
      month_term: pil.month_term,
      pillars: pil, day_stem: d_stem, day_branch: pil.day.branch,
      day_elem: STEM_ELEM[d_stem], day_elem_ko: ELEMS[STEM_ELEM[d_stem]],
      day_yang: d_stem % 2 === 0,
      month_branch: pil.month.branch, month_elem: BRANCH_ELEM[pil.month.branch],
      age: age, now: now,
      strength: sy,
      gods: counts, elem_visible: vis,
      daewoon: dw, cur_daewoon: cur_dw,
      seun_prev: seun_prev, seun_now: seun_now, seun_next: seun_next,
      seun_year_now: seun_now.year, compare_year: seun_prev.year,
      seed: pb.name + "|" + isoOf(solar) + "|" + pb.time_idx
    };

    // top_gods: (-count, GOD_NAMES index) 상위 3개
    var pairs = GOD_NAMES.map(function (g) { return [g, counts[g]]; });
    pairs.sort(function (a, b) {
      if (b[1] !== a[1]) return b[1] - a[1];
      return GOD_NAMES.indexOf(a[0]) - GOD_NAMES.indexOf(b[0]);
    });
    ctx.top_gods = pairs.slice(0, 3);
    ctx.god_present = GOD_NAMES.filter(function (g) { return counts[g] > 0; });

    if (partner_input && partner_input.date) {
      var ppb = parse_birth(partner_input);
      var psolar = ppb.solar;
      var pborn = _birth_dt_for_terms(psolar, ppb.time_idx);
      var ppil = four_pillars(psolar, ppb.time_idx);
      var psy = strength_and_yongsin(ppil);
      var page = now.year - psolar.y;
      if (now.month < psolar.m || (now.month === psolar.m && now.day < psolar.d)) page -= 1;
      var pdw = daewoon(ppil, pborn, ppb.gender || "여성");
      var pcur = current_daewoon(pdw, page);
      var pgender = ppb.gender || (ctx.gender === "남성" ? "여성" : "남성");
      var pc = {
        name: ppb.name, gender: pgender,
        hour_known: ppb.hour_known, hour_label: ppb.hour_label,
        solar: isoOf(psolar),
        solar_label: psolar.y + "년 " + psolar.m + "월 " + psolar.d + "일",
        lunar_label: ppb.lunar_label, month_term: ppil.month_term,
        pillars: ppil, day_stem: ppil.day.stem, day_branch: ppil.day.branch,
        day_elem: STEM_ELEM[ppil.day.stem],
        day_elem_ko: ELEMS[STEM_ELEM[ppil.day.stem]],
        day_yang: ppil.day.stem % 2 === 0,
        month_branch: ppil.month.branch,
        month_elem: BRANCH_ELEM[ppil.month.branch],
        age: page, strength: psy,
        seun_prev: seun_for_year(ppil, seun_year_now - 1),
        seun_now: seun_for_year(ppil, seun_year_now),
        seun_next: seun_for_year(ppil, seun_now.year + 1),
        daewoon: pdw, cur_daewoon: pcur,
        gods: ten_god_counts(ppil),
        elem_visible: element_counts_visible(ppil),
        seed: ppb.name + "|" + isoOf(psolar)
      };
      ctx.partner = pc;
      ctx.compat = compat_score(pil, ppil, sy, psy);
    }
    return ctx;
  }

  /* ─────────────────────────── 화면용 원국표 ─────────────────────────── */
  function chart_view(birth_input, nowMs) {
    if (nowMs === undefined || nowMs === null) nowMs = Date.now();
    else if (nowMs instanceof Date) nowMs = nowMs.getTime();
    else if (typeof nowMs === "string") nowMs = Date.parse(nowMs);
    var pb = parse_birth(birth_input);
    var pil = four_pillars(pb.solar, pb.time_idx);
    var sy = strength_and_yongsin(pil);
    var d_stem = pil.day.stem;
    var cols = [];
    var order = [["hour", "시주"], ["day", "일주"], ["month", "월주"], ["year", "년주"]];
    for (var i = 0; i < order.length; i++) {
      var pos = order[i][0], label = order[i][1];
      var p = pil[pos];
      if (!p) { cols.push({ label: label, empty: true }); continue; }
      var s = p.stem, b = p.branch;
      var se = STEM_ELEM[s], be = BRANCH_ELEM[b];
      cols.push({
        label: label, empty: false,
        stem: STEMS[s], stem_ko: STEM_KO[s], stem_elem: ELEMS[se], stem_elem_key: ELEM_KEYS[se],
        stem_god: ten_god(d_stem, s),
        branch: BRANCHES[b], branch_ko: BRANCH_KO[b], branch_elem: ELEMS[be], branch_elem_key: ELEM_KEYS[be],
        branch_god: ten_god(d_stem, HIDDEN[b][0]),
        is_day: pos === "day",
        is_day_branch: pos === "day"
      });
    }
    var scoreSum = 0;
    for (var st = 0; st < 5; st++) scoreSum += sy.scores[st];
    var elems = [];
    for (var e = 0; e < 5; e++) {
      elems.push({
        key: ELEM_KEYS[e], ko: ELEMS[e], hanja: ELEM_HANJA[e],
        pct: sy.pct[e], count: Math.trunc(pyRound(sy.scores[e] / scoreSum * 10)),
        visible: 0
      });
    }
    var vis = element_counts_visible(pil);
    for (var v = 0; v < 5; v++) elems[v].visible = vis[v];

    var dw = daewoon(pil, _birth_dt_for_terms(pb.solar, pb.time_idx), pb.gender || "남성");
    var np = kstParts(nowMs);
    var age = np.year - pb.solar.y;
    if (np.month < pb.solar.m || (np.month === pb.solar.m && np.day < pb.solar.d)) age -= 1;
    var cur = current_daewoon(dw, age);
    // 세운 기준 연도 (full_context 와 같은 규칙: 2027 정미년 기준, 2026 병오년 비교)
    var cur_seun_year = nowMs >= term_datetime(np.year, 315) ? np.year : np.year - 1;
    var seun_year = Math.max(cur_seun_year, 2027);
    var s_focus = seun_for_year(pil, seun_year);
    var s_prev = seun_for_year(pil, seun_year - 1);

    return {
      pillars: cols,
      elements: elems,
      day: {
        hanja: STEMS[d_stem], ko: STEM_KO[d_stem], elem: ELEMS[STEM_ELEM[d_stem]],
        elem_key: ELEM_KEYS[STEM_ELEM[d_stem]], yinyang: d_stem % 2 === 0 ? "양" : "음"
      },
      strength: sy.label,
      strength_pct: Math.trunc(pyRound(sy.ratio * 100)),
      yongsin: ELEMS[sy.yongsin] + "(" + ELEM_HANJA[sy.yongsin] + ") · " + sy.yongsin_god,
      yongsin_key: ELEM_KEYS[sy.yongsin],
      huisun: ELEMS[sy.huisun] + "(" + ELEM_HANJA[sy.huisun] + ") · " + sy.huisun_god,
      seun: [
        { year: s_focus.year, pillar: s_focus.pillar + "(" + s_focus.ko + ")", god: s_focus.god_stem + "·" + s_focus.god_branch, role: "기준" },
        { year: s_prev.year, pillar: s_prev.pillar + "(" + s_prev.ko + ")", god: s_prev.god_stem + "·" + s_prev.god_branch, role: "비교" }
      ],
      focus_year: s_focus.year, compare_year: s_prev.year,
      daewoon: cur
        ? { pillar: cur.pillar + "(" + cur.ko + ")", age: cur.start_age + "~" + cur.end_age + "세", start_age: dw.start_age }
        : { pillar: "대운 전", age: dw.start_age + "세부터", start_age: dw.start_age }
    };
  }

  var Saju = {
    STEMS: STEMS, STEM_KO: STEM_KO, BRANCHES: BRANCHES, BRANCH_KO: BRANCH_KO,
    BRANCH_ANIMAL: BRANCH_ANIMAL, ELEMS: ELEMS, ELEM_HANJA: ELEM_HANJA, ELEM_KEYS: ELEM_KEYS,
    STEM_ELEM: STEM_ELEM, BRANCH_ELEM: BRANCH_ELEM, HIDDEN: HIDDEN,
    GOD_NAMES: GOD_NAMES, GOD_GROUP: GOD_GROUP,
    HOUR_LABELS: HOUR_LABELS, HOUR_SHORT: HOUR_SHORT, HOUR_BRANCH: HOUR_BRANCH, HOUR_REP_MIN: HOUR_REP_MIN,
    TERMS: TERMS, LUNAR_CODES: LUNAR_CODES, LUNAR_STARTS_DELTA: LUNAR_STARTS_DELTA,
    LUNAR_YEAR_MIN: LUNAR_YEAR_MIN, LUNAR_YEAR_MAX: LUNAR_YEAR_MAX,
    LUNAR_SOLAR_MIN: LUNAR_SOLAR_MIN, LUNAR_SOLAR_MAX: LUNAR_SOLAR_MAX,
    kstMs: kstMs, kstParts: kstParts, fmtKST: fmtKST, ordOf: ordOf, fromOrd: fromOrd, isoOf: isoOf, pyRound: pyRound,
    lunar_month_len: lunar_month_len, lunar_leap_month: lunar_leap_month,
    lunar_to_solar: lunar_to_solar, solar_to_lunar: solar_to_lunar,
    term_datetime: term_datetime, term_before: term_before,
    next_term_after: next_term_after, prev_term_before: prev_term_before,
    ten_god: ten_god, elem_of_stem: elem_of_stem, elem_of_branch: elem_of_branch,
    pillar_text: pillar_text, pillar_ko: pillar_ko,
    sexagenary_index: sexagenary_index, index_to_pillar: index_to_pillar,
    day_pillar_index: day_pillar_index, year_pillar_index: year_pillar_index,
    four_pillars: four_pillars, element_strength: element_strength,
    element_counts_visible: element_counts_visible, gods_of_element: gods_of_element,
    ten_god_counts: ten_god_counts, strength_and_yongsin: strength_and_yongsin,
    daewoon: daewoon, current_daewoon: current_daewoon, seun_for_year: seun_for_year,
    monthly_flow: monthly_flow, branch_relations: branch_relations,
    has_batchim: has_batchim, josa: josa, sub_score: sub_score, compat_score: compat_score,
    parse_birth: parse_birth, compute_chart: compute_chart, full_context: full_context, chart_view: chart_view
  };

  if (typeof module !== "undefined" && module.exports) module.exports = Saju;
  global.Saju = Saju;
})(typeof globalThis !== "undefined" ? globalThis : this);
