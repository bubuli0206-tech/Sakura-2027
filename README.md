# 命 사주풀이 — PWA (Progressive Web App)

아이폰·안드로이드 겸용 **사주풀이 PWA**. 생년월일을 입력하면 만세력(음양력 변환·24절기)으로 사주 원국을 세우고, 외부 서버나 AI API 없이 **100% 기기 안의 JavaScript**로 15가지 주제의 상담 풀이와 추가 질문 답변을 만들어 냅니다. GitHub Pages 같은 정적 호스팅에 그대로 올려 쓸 수 있습니다.

- 먹색(`#15161f`) · 한지(`#f6f1e6`) · 금색(`#c9a24b`) · 붉은 낙관(`#b23a2f`, 命) 디자인
- `Noto Serif KR` · `Noto Sans KR` (Google Fonts)
- 15개 주제와 가격표, 입금 안내(신한은행 110-214-365329 (김철호)) · 계좌 복사 · 입금 확인 체크
- 사주 원국표(시주·일주·월주·년주) · 오행 균형 바 · 요약 칩(일간·강약·용신·희신·현재 대운·세운) · 한지 카드 풀이 · 추가 질문 · 전체 복사(클립보드 + 폴백)
- 상담 기록(`localStorage`, 최근 30건) — 다시 열람·삭제
- 홈 화면에 추가(아이폰 Safari `공유 → 홈 화면에 추가` / 안드로이드 Chrome `앱 설치`) 안내, 설치 후 오프라인에서도 동작

---

## 폴더 구조

```
projects/saju-pwa/
├── index.html                 화면 (PWA 메타·Google Fonts·매니페스트 링크)
├── styles.css                 먹·한지·금색 디자인 스타일
├── app.js                     UI 로직 (주제·입금 확인·결과 렌더·기록·복사·설치 안내·SW 등록)
├── saju.js                    만세력·사주 계산 엔진 (saju.py 포팅, 순수 JS)
├── content.js                 상담 문장 생성기 (content.py + content_data.py 포팅, 순수 JS)
├── manifest.webmanifest       PWA 매니페스트
├── sw.js                      Service Worker (오프라인 캐시, 상대 경로 ./ 기반)
├── icons/
│   ├── icon-192.png           앱 아이콘 192×192
│   ├── icon-512.png           앱 아이콘 512×512
│   ├── icon-maskable-512.png  마스커블 아이콘 512×512
│   ├── apple-touch-icon.png   iOS 홈 화면 아이콘 180×180
│   └── favicon.svg            파비콘
├── test_pwa.js                엔진 검증 스크립트 (Python 원본 골든 픽스처와 대조)
├── test_ui.js                 UI 스모크 테스트 (경량 DOM 셰임 위에서 app.js 흐름 검증)
├── run_tests.py               test_pwa.js 를 QuickJS 로 실행
├── run_ui_test.py             test_ui.js 를 QuickJS 로 실행
├── fixtures/golden.json       Python 원본 엔진으로 만든 골든 픽스처 (약 3.3MB)
├── tools/
│   ├── gen_golden.py          골든 픽스처 생성기 (mini-apps/saju-app 원본 사용)
│   └── make_icons.py          앱 아이콘 생성기 (Pillow)
├── .nojekyll                  GitHub Pages 에서 Jekyll 처리 생략
└── README.md
```

---

## 로컬에서 미리 보기

```bash
cd projects/saju-pwa
python3 -m http.server 8123
# 브라우저에서 http://localhost:8123/ 열기
```

> Service Worker·PWA 설치는 `http://localhost` 또는 `https://` 에서만 동작합니다. `file://` 로 열면 풀이 자체는 되지만 오프라인 캐시·홈 화면 추가는 되지 않습니다.

---

## GitHub Pages 배포

저장소는 아직 없으므로, GitHub 에 새 저장소(예: `saju-pwa`)를 만든 뒤 아래처럼 올리면 됩니다.

### 방법 1 — 새 저장소로 바로 push

```bash
cd projects/saju-pwa
git remote add origin https://github.com/<계정명>/saju-pwa.git
git branch -M main
git push -u origin main
```

### 방법 2 — GitHub 웹에서 업로드

1. 새 저장소 생성 → **Add file → Upload files** 로 이 폴더의 파일 전부 업로드(폴더 구조 유지: `icons/` 포함)
2. 저장소 **Settings → Pages**
3. **Build and deployment → Source: Deploy from a branch**
4. Branch: `main`, 폴더: `/ (root)` → **Save**
5. 1~2분 뒤 배포 주소 확인: `https://<계정명>.github.io/<저장소명>/`

모든 경로가 상대 경로(`./`)라서 `https://<계정명>.github.io/saju-app/` 같은 **서브패스에서도 그대로 동작**합니다. (`start_url: "./"`, `scope: "./"`, Service Worker 등록도 `./sw.js`, scope `./`)

### 수정 후 재배포

파일을 바꿔 push 한 뒤, `sw.js` 의 `CACHE_VERSION` 을 올려 주세요(예: `saju-pwa-v1.0.0` → `saju-pwa-v1.0.1`). 캐시 우선 전략이라 새 버전이 다음 실행 때 반영됩니다.

---

## 홈 화면에 추가 (앱처럼 사용)

### 아이폰 (Safari)

1. 사이트를 **Safari** 로 엽니다.
2. 하단 가운데 **공유** 버튼(□↑) 탭
3. 목록을 내려 **홈 화면에 추가** 탭 → **추가**
4. 홈 화면의 `사주풀이` 아이콘(붉은 낙관 命)으로 열면 주소창 없는 전체 화면 앱처럼 동작합니다.

> iOS 는 Chrome·네이버 앱 등 다른 브라우저에서는 '홈 화면에 추가'가 제한될 수 있어 Safari 를 권장합니다. 앱 안의 안내 카드에도 같은 내용이 표시됩니다.

### 안드로이드 (Chrome)

1. 사이트를 **Chrome** 으로 엽니다.
2. 오른쪽 위 **⋮ 메뉴** → **앱 설치**(또는 **홈 화면에 추가**)
3. 안내 카드의 **앱 설치** 버튼이 보이면 그 버튼을 눌러도 됩니다.

한 번 연 뒤에는 Service Worker 가 핵심 파일을 캐시하므로 **오프라인에서도** 열리고 풀이가 됩니다. (첫 방문 때 Google Fonts 를 못 불러오면 다음 오프라인 실행에서는 시스템 명조·고딕 글꼴로 대체됩니다.)

---

## 사용 방법

1. **사주 보기** 탭에서 15가지 주제 중 하나를 고릅니다.
   - 유료 주제는 입금 안내 박스가 나옵니다: **신한은행 110-214-365329 (김철호)**
   - **계좌 복사** 버튼으로 계좌번호를 복사할 수 있습니다.
   - 입금자명은 신청하시는 분 이름과 같게 하고, 입금 후 **입금을 완료했습니다** 에 체크해야 풀이 버튼이 진행됩니다.
2. 이름·생년월일(양력/음력 평달/음력 윤달)·태어난 시간(시진 12개, 모름 가능)·성별을 입력합니다. `연인궁합`·`재회운` 은 상대방 정보도 입력합니다.
3. **풀이 받아보기** → 원국표·오행 균형·요약 칩과 한지 카드 풀이가 나옵니다.
4. 결과 아래에서 **추가 질문**을 이어서 할 수 있고, **전체 복사**로 풀이를 텍스트로 복사할 수 있습니다.
5. **상담 기록** 탭에서 최근 30건을 다시 열람·삭제할 수 있습니다. (이 기기의 `localStorage` 에만 저장)

### 주제와 가격

| 주제 | 가격 |
|---|---:|
| 종합사주 | 25,000원 |
| 신년운세 | 25,000원 |
| 무료사주 | 무료 |
| 연인궁합 · 결혼운 · 연애운 · 재회운 · 재물운 · 건강운 · 취업·직장운 · 이직운 · 자녀운 · 합격운 · 이동·이사운 · 인간관계운 | 각 15,000원 |

### 관리자·테스트 모드

실제 서비스 기본값은 **실제 입금 확인** 모드(입금 체크 필수)입니다.

- 헤더의 낙관 **命** 을 **5번 연속 탭**(2.2초 안) 또는 주소 뒤에 **`?preview=1`** 을 붙여 열면 **미리보기(테스트) 토글**이 나타납니다.
- 토글에서 `테스트` 를 고르면 입금 체크 없이 풀이를 받아볼 수 있고, `실제` 로 되돌리면 다시 입금 체크가 필요합니다.
- `관리자 모드 숨기기` 를 누르면 토글이 사라지고 실제 모드로 돌아갑니다. (상태는 `localStorage`: `saju_pwa_preview_unlocked`, `saju_pwa_pay_mode`)

---

## 엔진 포팅 정보

`mini-apps/saju-app/` 의 Python 원본을 1:1 로 옮겼습니다.

| Python 원본 | JavaScript | 내용 |
|---|---|---|
| `saju.py` | `saju.js` | 1900~2050 KARI 음양력 테이블 · 12절입 태양황경(메우스 저정밀식) · 4기둥 8글자 · 지장간·오행 가중치 · 십성 · 일간 강약·용신·희신 · 대운·세운·월운 · 합/충/형/해/파 관계 · 궁합 점수 · `full_context` · `chart_view` |
| `content_data.py` + `content.py` | `content.js` | 오행 5종·일간 10종·십성 10종 문장 데이터 · 15개 주제 빌더 · 주제별 보강 문단 · 추가 질문 분류·답변 생성기 · `buildReading` (app.py `api_read` 의 DB 없는 순수 함수 버전) · `answerFollowFor` (app.py `api_follow` 의 순수 함수 버전) |

- 앱은 **네트워크 요청을 전혀 하지 않습니다**(`fetch`·`XMLHttpRequest` 없음). 풀이 계산과 추가 질문 답변은 모두 브라우저 안에서 즉시 생성됩니다.
- 기록은 `localStorage` 키 `saju_pwa_readings_v1` 에 최근 30건까지 저장하며, 저장된 풀이에는 다시 계산할 수 있도록 입력값(`inputs`)도 함께 들어 있습니다. 그래서 오프라인에서 기록을 다시 열고 추가 질문을 해도 답변이 나옵니다.
- 날짜·절기는 KST(UTC+9) 기준, Python `round`(짝수 반올림)까지 맞춰 포팅했습니다.

---

## 테스트

Node 가 없어도 파이썬의 **quickjs** 패키지로 두 스크립트를 실행할 수 있습니다.

```bash
cd projects/saju-pwa
python3 run_tests.py       # 엔진: Python 원본 골든 픽스처와 전수 대조
python3 run_ui_test.py     # UI: 경량 DOM 셰임 위에서 app.js 흐름 검증
# Node 가 있다면: node test_pwa.js / node test_ui.js
```

### `test_pwa.js` 가 검증하는 것 (Python 원본과 100% 일치)

- **음양력**: 1900~2050 년 윤달 월(151개), 매년 설날(151개), 53일 간격 표본 약 1,000개의 양력↔음력 왕복, 윤달 변환, 월 길이
- **24절기**: 11개 연도 × 12절입 시각(`YYYY-MM-DD HH:MM`)
- **원국·오행·용신**: 19개 케이스(1982-02-06 김철호, 입춘 전후 경계, 2000-01-01, 2024-02-10 설날, 2026-12-29, 음력·윤달, 1900·2050 경계 등)에 대해
  - 4기둥 8글자·사주년·월건·절입 시각
  - 오행 점수·비율(pct·ratio)·강약·용신·희신·부족/과다 오행·십성 개수·보이는 글자 수
  - 대운(순행/역행·대운수·8개 대운 간지·십성), 세운(2026·2027), 월운(2027)
  - `chart_view`(원국표 셀·오행 바·요약 칩·현재 대운·세운)
  - `full_context` 요약(나이·대운·세운·seed·top_gods 등)
- **궁합**: 5쌍(대표 커플 양방향, 동갑, 서로 다른 케이스) — 점수·등급·문장·십성
- **15개 주제 풀이**: 319개 요청(19개 케이스 × 15개 주제 + 대표 커플 양방향 15개 주제 + 추가 질문 4건)의
  메타·원국표·섹션 제목/본문·미리보기 문자열을 **글자 단위로 전부 비교**
- **추가 질문**: 25개 질문 × 4개 컨텍스트 = 100건의 답변 전체 문자열 비교
- **오류 처리**: 잘못된 날짜·없는 윤달·상대방 누락·성별 누락 등 한국어 예외 메시지
- 주제 순서·가격(25,000/25,000/0/15,000)·파트너 주제 플래그·문장 결정성

### 최근 실행 결과

```
=== test_pwa ===
  lunar: 1410/1410
  terms: 132/132
  pillars: 190/190
  chart: 57/57
  context: 19/19
  compat: 5/5
  readings: 638/638
  followups: 201/201
  topics: 20/20
  errors: 7/7
  determinism: 50/50
  TOTAL: 2729/2729 passed, failed=0, approx=0
RESULT: OK

=== test_ui ===
  ui: 102/102
  TOTAL: 102/102 passed, failed=0
RESULT: OK
```

- `approx=0` — 실수(float) 값까지 반올림 오차 없이 정확히 일치
- `test_ui.js` 는 브라우저 없이 `index.html` + `app.js` 를 경량 DOM 셰임에서 실행해 초기 화면(주제 15개·가격·계좌), 실제 입금 확인 게이트, 풀이 생성·원국표·카드, 추가 질문, 기록 저장/열람/삭제, 낙관 5탭 관리자 모드, `?preview=1`, 복사 폴백, iOS/Android 설치 안내, 한국어 오류 표시, id 정적 검사(HTML 에 없는 id 참조 0건)를 확인합니다.

### 픽스처·아이콘 다시 만들기

```bash
python3 tools/gen_golden.py > fixtures/golden.json   # ../../mini-apps/saju-app 원본 사용
python3 tools/make_icons.py                          # icons/*.png 재생성 (Pillow 필요)
```

---

## 개인정보·보관

- 입력한 생년월일·이름·상담 기록은 **브라우저의 `localStorage` 에만** 저장되며 어디로도 전송되지 않습니다.
- 상담 기록 탭의 **삭제**(두 번 탭)로 개별 삭제할 수 있고, 브라우저 사이트 데이터를 지우면 전부 삭제됩니다.
- 입금 확인은 앱 화면의 체크박스로만 확인합니다(자동 입금 조회 없음). 실제 운영 시에는 입금 내역과 체크 여부를 대조해 주세요.

## 면책

본 풀이는 사주명리학에 근거한 참고용 해석이며, 의료·법률·투자 판단을 대신하지 않습니다.
