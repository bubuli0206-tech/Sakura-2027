#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Python 원본 엔진(mini-apps/saju-app)으로 PWA 포팅 검증용 골든 픽스처를 만든다.

    python3 tools/gen_golden.py > fixtures/golden.json

프로젝트 루트 기준으로 ../../mini-apps/saju-app 을 sys.path 에 넣는다.
"""
import json
import os
import sys
from datetime import date, datetime, timedelta, timezone

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, ".."))
SRC = os.path.abspath(os.path.join(ROOT, "..", "..", "mini-apps", "saju-app"))
sys.path.insert(0, SRC)

import saju  # noqa: E402
import content  # noqa: E402

KST = timezone(timedelta(hours=9))
NOW = datetime(2026, 12, 29, 16, 42, 17, tzinfo=KST)
NOW_MS = int(NOW.timestamp() * 1000)


class _FrozenDT(datetime):
    @classmethod
    def now(cls, tz=None):
        return NOW


# chart_view 는 내부적으로 datetime.now(KST) 를 쓴다 → 고정 시각으로 맞춘다.
saju.datetime = _FrozenDT


CASES = [
    {"name": "김철호", "date": "1982-02-06", "cal": "양력", "time_idx": 0, "gender": "남성"},
    {"name": "김철호", "date": "1982-02-06", "cal": "양력", "time_idx": 6, "gender": "남성"},
    {"name": "박지영", "date": "1985-09-14", "cal": "양력", "time_idx": 10, "gender": "여성"},
    {"name": "", "date": "2001-12-31", "cal": "양력", "time_idx": 1, "gender": "여성"},
    {"name": "김", "date": "1955-06-15", "cal": "양력", "time_idx": 12, "gender": "남성"},
    {"name": "이", "date": "1990-01-01", "cal": "양력", "time_idx": 5, "gender": "여성"},
    {"name": "박", "date": "1978-08-20", "cal": "음력", "time_idx": 8, "gender": "남성"},
    {"name": "윤달", "date": "2025-06-01", "cal": "음력 윤달", "time_idx": 0, "gender": "여성"},
    {"name": "어린이", "date": "2020-04-10", "cal": "음력 윤달", "time_idx": 3, "gender": "여성"},
    {"name": "경계전", "date": "2024-02-03", "cal": "양력", "time_idx": 0, "gender": "남성"},
    {"name": "경계후", "date": "2024-02-05", "cal": "양력", "time_idx": 0, "gender": "남성"},
    {"name": "설날", "date": "2024-02-10", "cal": "양력", "time_idx": 0, "gender": "남성"},
    {"name": "기준", "date": "2000-01-01", "cal": "양력", "time_idx": 0, "gender": "남성"},
    {"name": "오늘", "date": "2026-12-29", "cal": "양력", "time_idx": 6, "gender": "남성"},
    {"name": "최소", "date": "1900-02-01", "cal": "양력", "time_idx": 0, "gender": "남성"},
    {"name": "최대", "date": "2050-12-20", "cal": "양력", "time_idx": 0, "gender": "여성"},
    {"name": "미래", "date": "2030-01-01", "cal": "양력", "time_idx": 0, "gender": "남성"},
    {"name": "갑자", "date": "1984-02-04", "cal": "양력", "time_idx": 11, "gender": "여성"},
    {"name": "설첫날", "date": "1900-01-01", "cal": "음력", "time_idx": 0, "gender": "남성"},
]


def pillars_json(p):
    out = {
        "year": p["year"], "month": p["month"], "day": p["day"], "hour": p["hour"],
        "saju_year": p["saju_year"], "month_term": p["month_term"],
        "month_term_dt": p["month_term_dt"],
    }
    return out


def birth_payload(b):
    return {"date": b["date"], "cal": b["cal"], "time_idx": b["time_idx"], "gender": b["gender"], "name": b["name"]}


def ctx_summary(ctx):
    keys = ["name", "gender", "hour_known", "hour_label", "solar", "solar_label", "lunar_label",
            "cal", "month_term", "day_stem", "day_branch", "day_elem", "day_elem_ko", "day_yang",
            "month_branch", "month_elem", "age", "seun_year_now", "compare_year", "seed", "gods", "elem_visible", "top_gods",
            "god_present"]
    out = {}
    for k in keys:
        v = ctx[k]
        if k == "top_gods":
            v = [list(x) for x in v]
        out[k] = v
    out["cur_daewoon"] = ctx["cur_daewoon"]
    out["seun_prev"] = ctx["seun_prev"]
    out["seun_now"] = ctx["seun_now"]
    out["seun_next"] = ctx["seun_next"]
    out["daewoon"] = ctx["daewoon"]
    out["strength"] = ctx["strength"]
    out["now"] = {"year": ctx["now"].year, "month": ctx["now"].month, "day": ctx["now"].day}
    if ctx.get("partner"):
        p = ctx["partner"]
        out["partner"] = {
            k: p[k] for k in ("name", "gender", "hour_known", "hour_label", "solar", "solar_label",
                              "lunar_label", "month_term", "day_stem", "day_branch", "day_elem",
                              "day_elem_ko", "day_yang", "month_branch", "month_elem", "age", "seed")
        }
        out["partner"]["cur_daewoon"] = p["cur_daewoon"]
        out["partner"]["seun_now"] = p["seun_now"]
        out["partner"]["seun_next"] = p["seun_next"]
        out["partner"]["strength"] = p["strength"]
        out["compat"] = ctx["compat"]
    return out


def build_reading_payload(data, now):
    """app.py api_read 의 DB 를 뺀 순수 버전."""
    topic = data["topic"].strip()
    meta = content.TOPICS[topic]
    name = (data.get("name") or "").strip()[:20]
    birth = data["birth"]
    birth = {"date": birth.get("date"), "cal": birth.get("cal") or "양력",
             "time_idx": birth.get("time_idx", 0), "gender": birth.get("gender"), "name": name}
    partner = None
    if meta["partner"]:
        p = data.get("partner") or {}
        partner = {"date": p.get("date"), "cal": p.get("cal") or "양력",
                   "time_idx": p.get("time_idx", 0), "gender": p.get("gender") or "",
                   "name": (p.get("name") or "").strip()[:20]}
    extra = (data.get("extra") or "").strip()[:600]
    ctx = saju.full_context(birth, partner, now=now)
    chart = saju.chart_view(birth)
    sections = content.build_sections(topic, ctx, extra)
    title = content.build_title(topic, ctx)
    created = now.strftime("%Y-%m-%d %H:%M")
    meta_out = {
        "name": name, "gender": birth["gender"],
        "birth_label": "%s %s" % (ctx["solar_label"], birth["cal"]),
        "lunar_label": ctx["lunar_label"],
        "hour_label": ctx["hour_label"], "hour_known": bool(ctx["hour_known"]),
        "month_term": ctx["month_term"], "age": ctx["age"], "topic": topic,
    }
    if partner:
        p = ctx["partner"]
        meta_out["partner_label"] = "%s %s" % (p["solar_label"], partner["cal"])
        meta_out["partner_name"] = partner["name"] or ""
        meta_out["partner_gender"] = p["gender"] or ""
        meta_out["compat_score"] = ctx["compat"]["score"]
        meta_out["compat_band"] = ctx["compat"]["band"]
    preview = sections[1]["body"][:90] if len(sections) > 1 else sections[0]["body"][:90]
    preview = preview.replace("\n", " ").strip()
    return {
        "topic": topic, "title": title, "created_at": created, "meta": meta_out,
        "chart": chart, "sections": sections, "name": name,
        "birth_label": meta_out["birth_label"], "preview": preview,
        "inputs": {"birth": birth, "partner": partner, "extra": extra},
    }


def main():
    out = {"meta": {"now": NOW.isoformat(), "now_ms": NOW_MS}}

    # ── 1) 음양력 ──
    lunar = {"leap_months": {}, "new_years": {}, "roundtrips": [], "lunar_to_solar": [], "month_len": []}
    for y in range(saju.LUNAR_YEAR_MIN, saju.LUNAR_YEAR_MAX + 1):
        lunar["leap_months"][str(y)] = saju.lunar_leap_month(y)
        lunar["new_years"][str(y)] = saju.lunar_to_solar(y, 1, 1, False).isoformat()
    d = date(1900, 2, 1)
    end = date(2050, 12, 20)
    while d <= end:
        lp = saju.solar_to_lunar(d)
        lunar["roundtrips"].append({"solar": d.isoformat(), "lunar": list(lp),
                                    "back": saju.lunar_to_solar(lp[0], lp[1], lp[2], lp[3]).isoformat()})
        d += timedelta(days=53)
    for y in (1900, 1982, 2020, 2023, 2025, 2026, 2050):
        lm = saju.lunar_leap_month(y)
        if lm:
            for dd in (1, 15, saju.lunar_month_len(y, lm, True)):
                lunar["lunar_to_solar"].append({"in": [y, lm, dd, True],
                                                 "out": saju.lunar_to_solar(y, lm, dd, True).isoformat()})
        for mm in (1, 6, 12):
            lunar["month_len"].append([y, mm, False, saju.lunar_month_len(y, mm, False)])
    out["lunar"] = lunar

    # ── 2) 절기 ──
    terms = []
    for y in (1900, 1950, 1982, 1984, 2000, 2024, 2025, 2026, 2027, 2030, 2050):
        for name, deg, br in saju.TERMS:
            terms.append({"year": y, "deg": deg, "dt": saju.term_datetime(y, deg).strftime("%Y-%m-%d %H:%M")})
    out["terms"] = terms

    # ── 3) 원국·오행·십성·대운·세운 ──
    pillars_cases, chart_cases, ctx_cases = [], [], []
    for b in CASES:
        pb = saju.parse_birth(b)
        pil = saju.four_pillars(pb["solar"], pb["time_idx"])
        born = saju._birth_dt_for_terms(pb["solar"], pb["time_idx"])
        sy = saju.strength_and_yongsin(pil)
        dw = saju.daewoon(pil, born, pb["gender"] or "남성")
        pillars_cases.append({
            "birth": birth_payload(b),
            "parsed": {"solar": pb["solar"].isoformat(), "lunar": list(pb["lunar"]) if pb["lunar"] else None,
                       "lunar_leap": pb["lunar_leap"], "lunar_label": pb["lunar_label"], "cal": pb["cal"],
                       "time_idx": pb["time_idx"], "hour_known": pb["hour_known"],
                       "hour_label": pb["hour_label"], "hour_full": pb["hour_full"], "gender": pb["gender"],
                       "name": pb["name"]},
            "pillars": pillars_json(pil),
            "strength": sy,
            "gods": saju.ten_god_counts(pil),
            "visible": saju.element_counts_visible(pil),
            "scores": saju.element_strength(pil),
            "daewoon": dw,
            "seun": [saju.seun_for_year(pil, 2026), saju.seun_for_year(pil, 2027)],
            "monthly_2027": saju.monthly_flow(pil, 2027),
        })
        chart_cases.append({"birth": birth_payload(b), "chart": saju.chart_view(b)})
        ctx_cases.append({"birth": birth_payload(b), "ctx": ctx_summary(saju.full_context(b, None, now=NOW))})

    out["pillar_cases"] = pillars_cases
    out["chart_cases"] = chart_cases
    out["ctx_cases"] = ctx_cases

    # ── 4) 궁합 ──
    pairs = [
        (CASES[0], CASES[2]),
        (CASES[2], CASES[0]),
        ({"name": "A", "date": "1990-03-03", "cal": "양력", "time_idx": 4, "gender": "여성"},
         {"name": "B", "date": "1988-07-07", "cal": "양력", "time_idx": 1, "gender": "남성"}),
        (CASES[3], CASES[3]),
        (CASES[7], CASES[8]),
    ]
    compat = []
    for a, b in pairs:
        pa = birth_payload(a)
        pb_ = birth_payload(b)
        compat.append({"a": pa, "b": pb_, "compat": saju.full_context(pa, pb_, now=NOW)["compat"]})
    out["compat"] = compat

    # ── 5) 주제별 풀이 (모든 15개 주제 × 모든 테스트 케이스 + 추가 질문 포함) ──
    topics = list(content.TOPICS.keys())
    readings = []
    for idx in range(len(CASES)):
        me = birth_payload(CASES[idx])
        other = birth_payload(CASES[(idx + 2) % len(CASES)])
        for topic in topics:
            req = {"topic": topic, "name": me["name"], "birth": me}
            if content.TOPICS[topic]["partner"]:
                req["partner"] = other
            readings.append({"request": req, "reading": build_reading_payload(req, NOW)})
    # 대표 커플(김철호·박지영) 양방향 15개 주제
    for idx, partner_of in ((0, 2), (2, 0)):
        me = birth_payload(CASES[idx])
        other = birth_payload(CASES[partner_of])
        for topic in topics:
            req = {"topic": topic, "name": me["name"], "birth": me}
            if content.TOPICS[topic]["partner"]:
                req["partner"] = other
            readings.append({"request": req, "reading": build_reading_payload(req, NOW)})
    # 추가 질문을 넣은 풀이
    for topic, extra in (("종합사주", "올해 이직해도 될까요?"), ("신년운세", "2027년 사업"),
                         ("재물운", "돈 모으는 법"), ("연애운", "결혼 시기")):
        req = {"topic": topic, "name": "김철호", "birth": birth_payload(CASES[0]), "extra": extra}
        readings.append({"request": req, "reading": build_reading_payload(req, NOW)})
    out["readings"] = readings

    # ── 6) 추가 질문 답변 ──
    QUESTIONS = [
        "올해 이직해도 될까요?", "재회 가능성 있을까요?", "돈 모으는 법", "건강 조심할 점",
        "결혼 시기", "이사 좋은 때", "시험 합격운", "2027년 사업", "자녀 계획",
        "인간관계 갈등", "성격이 어떤가요", "그냥 궁금한 게 있어요",
        "내년 연애운 언제 좋아?", "작년 재물운", "2030년 합격", "퇴사 타이밍",
        "월급 협상 시기", "창업해도 될까", "불면증이 심해요", "집 옮기면 좋을 달",
        "아이 성향", "상사와의 관계", "적성 찾기", "2028년 결혼", "이사 시기 몇월",
    ]
    follows = []
    for idx, partner_idx in ((0, None), (2, None), (0, 2), (2, 0)):
        me = birth_payload(CASES[idx])
        other = birth_payload(CASES[partner_idx]) if partner_idx is not None else None
        ctx = saju.full_context(me, other, now=NOW)
        prepared = content.prepare(ctx)
        for q in QUESTIONS:
            follows.append({"birth_case": idx, "partner_case": partner_idx, "q": q,
                            "a": content.answer_follow(prepared, q)})
    out["follows"] = follows

    print(json.dumps(out, ensure_ascii=False, separators=(",", ":")))


if __name__ == "__main__":
    main()
