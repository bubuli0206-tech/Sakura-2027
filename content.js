/*!
 * content.js — 사주풀이 상담 문장 생성기 (순수 JavaScript)
 *
 * mini-apps/saju-app/content.py + content_data.py 의 1:1 포팅.
 * 외부 AI/서버 호출 없이 원국·오행·십성·용신·세운·대운 데이터로 상담 문체의 풀이를 만든다.
 */
(function (global) {
  "use strict";

  var Saju = global.Saju;
  if (!Saju && typeof require === "function") {
    Saju = require("./saju.js");
    global.Saju = Saju;
  }
  if (!Saju) throw new Error("saju.js 를 먼저 불러와 주세요.");

  var ELEMS = Saju.ELEMS, ELEM_HANJA = Saju.ELEM_HANJA, STEMS = Saju.STEMS, STEM_KO = Saju.STEM_KO;
  var BRANCHES = Saju.BRANCHES, BRANCH_KO = Saju.BRANCH_KO, HIDDEN = Saju.HIDDEN, BRANCH_ANIMAL = Saju.BRANCH_ANIMAL;
  var GOD_NAMES = Saju.GOD_NAMES, GOD_GROUP = Saju.GOD_GROUP, STEM_ELEM = Saju.STEM_ELEM, BRANCH_ELEM = Saju.BRANCH_ELEM;
  var ten_god = Saju.ten_god, gods_of_element = Saju.gods_of_element, monthly_flow = Saju.monthly_flow;
  var seun_for_year = Saju.seun_for_year, branch_relations = Saju.branch_relations;

  var MAX_FOLLOWUPS = 30;
  var MAX_QUESTION = 600;

  /* ═══════════════════════════ 상담 문장 데이터 ═══════════════════════════ */

  // ── 오행 5종 ─────────────────────────────────────────────────────────
  var ELEM = {
    0: {
      key: "wood", ko: "목", hanja: "木", trait: "성장과 추진", season: "봄",
      field: "기획, 교육, 출판, 콘텐츠, 법률, 디자인처럼 씨앗을 키워내는 일",
      strength: "새로운 것을 시작하고 키워내는 힘",
      organ: "간·담·눈·근육·신경", direction: "동쪽", colors: "청색·초록색", numbers: "3·8",
      habit: "아침 산책과 스트레칭, 신맛 나는 식재료(레몬·매실·식초), 화분이나 나무가 있는 자리",
      exercise: "빠르게 걷기, 등산, 스트레칭처럼 몸을 길게 펴 주는 운동",
      over: "목이 과하면 고집과 조급함이 살아나 남의 속도를 기다리지 못하게 됩니다. 일을 벌일 때 마감과 중단 기준을 함께 정해 두는 게 약입니다.",
      under: "목이 부족하면 시작을 망설이고 계획이 머릿속에만 머뭅니다. 생각을 종이에 적어 눈에 보이게 두는 습관이 큰 도움이 됩니다."
    },
    1: {
      key: "fire", ko: "화", hanja: "火", trait: "표현과 열정", season: "여름",
      field: "마케팅, 영업, 방송, 강의, 요식업, 예술처럼 사람 앞에 서고 에너지를 나누는 일",
      strength: "감정을 드러내고 사람을 움직이는 표현력",
      organ: "심장·혈관·소장·눈", direction: "남쪽", colors: "붉은색·자주색", numbers: "2·7",
      habit: "햇볕 쬐기와 유산소 운동, 쓴맛 나는 식재료(커피·다크초콜릿·상추), 감사 일기",
      exercise: "조깅, 인터벌, 댄스처럼 심박을 올리는 유산소 운동",
      over: "화가 과하면 감정 기복과 조급한 승부욕이 올라와 말실수가 생깁니다. 흥분했을 때 바로 답하지 않는 습관이 약입니다.",
      under: "화가 부족하면 표현이 소극적이어서 사람들이 속을 알기 어려워합니다. 짧게라도 고마움과 관심을 말로 꺼내는 연습이 필요합니다."
    },
    2: {
      key: "earth", ko: "토", hanja: "土", trait: "안정과 중재", season: "환절기",
      field: "부동산, 건설, 인사·총무, 유통, 농업, 관리처럼 사람과 조직을 받치는 일",
      strength: "중간에서 조율하고 끝까지 버티는 안정감",
      organ: "비위·소화기·피부·근육", direction: "중앙·남서쪽", colors: "노란색·갈색", numbers: "5·10",
      habit: "제때 먹기와 규칙적인 취침, 단맛 나는 곡물(단호박·고구마·기장), 흙길 걷기",
      exercise: "흙길 걷기, 등산, 가벼운 근력 운동",
      over: "토가 과하면 고집과 걱정이 커져 변화를 거부하게 됩니다. 내려놓는 연습과 몸을 움직이는 일이 필요합니다.",
      under: "토가 부족하면 안정감이 약해져 중간에서 버티는 힘이 떨어집니다. 규칙적인 식사와 생활 리듬이 약이 됩니다."
    },
    3: {
      key: "metal", ko: "금", hanja: "金", trait: "결단과 규율", season: "가을",
      field: "금융, 기계, 의료, 법무, 회계, 정밀기술처럼 정확함과 결단이 필요한 일",
      strength: "옳고 그름을 가리고 끝을 보는 결단력",
      organ: "폐·대장·피부·코", direction: "서쪽", colors: "흰색·은색", numbers: "4·9",
      habit: "깊은 호흡과 정리 정돈, 매운맛 나는 식재료(무·마늘·생강), 공간을 비우는 습관",
      exercise: "호흡 운동, 수영, 가벼운 역기처럼 자세를 바로 세우는 운동",
      over: "금이 과하면 비판과 결벽이 세져 자신과 남을 몰아붙입니다. 덜어내는 연습과 따뜻한 농담 한 마디가 약이 됩니다.",
      under: "금이 부족하면 결단이 늦어지고 주변이 어질러집니다. 마감 시간을 정해 두는 습관이 도움이 됩니다."
    },
    4: {
      key: "water", ko: "수", hanja: "水", trait: "지혜와 유연", season: "겨울",
      field: "무역, 물류, 유통, IT, 회계, 컨설팅, 연구처럼 정보와 물자가 흐르는 일",
      strength: "흐름을 읽고 어디서든 적응하는 지혜",
      organ: "신장·방광·뼈·귀·생식기", direction: "북쪽", colors: "검은색·남색", numbers: "1·6",
      habit: "물 충분히 마시기, 수영·족욕, 짠맛 줄이기, 충분한 수면",
      exercise: "수영, 요가, 자전거처럼 관절에 부담이 적은 운동",
      over: "수가 과하면 생각이 산만하고 마음의 중심이 흔들립니다. 계획을 종이에 적어 흐름을 고정하는 게 좋습니다.",
      under: "수가 부족하면 융통성이 떨어져 고집이 세집니다. 물을 자주 마시고 시야를 넓히는 이동을 늘려보세요."
    }
  };

  // ── 일간 10종 ────────────────────────────────────────────────────────
  var DAY_STEM = {
    0: {
      name: "갑목", hanja: "甲木", image: "곧게 뻗은 큰 나무",
      core: "기둥처럼 곧게 서려는 사람입니다. 한번 세운 목표를 향해 위로 뻗어 나가는 추진력이 좋고, 남에게 기대기보다 스스로 길을 열어가려는 성향이 강합니다.",
      strength: "책임감과 기획력, 새로운 것을 시작하는 추진력, 원칙을 지키는 신뢰가 강점입니다.",
      weakness: "고집이 세고 한 번 꺾이면 자존심에 상처를 받기 쉬우며, 도움을 늦게 구하는 편입니다. 유연함이 평생의 숙제입니다.",
      love: "주도권을 잡고 상대를 지켜주려는 마음이 큽니다. 다만 자기 방식이 옳다고 밀어붙이면 상대가 지칠 수 있어요.",
      work: "조직을 이끄는 자리, 기획·개발·건설·교육처럼 뿌리를 내리고 키워내는 일과 잘 맞습니다.",
      money: "돈이 목표를 이루는 수단으로 보여 크게 벌고 크게 쓰려는 경향이 있습니다. 큰 지출은 계획서를 쓰듯 정리해야 남습니다.",
      health: "간·담·근육·신경 계통이 약해지기 쉬워, 스트레스를 뭉쳐 두면 어깨와 목이 먼저 굳습니다.",
      relation: "윗사람에게 인정받지만 동료에게는 거리감을 줄 수 있습니다. 아랫사람을 키워주는 태도가 귀인을 부릅니다.",
      keyword: "리더십·개척"
    },
    1: {
      name: "을목", hanja: "乙木", image: "담쟁이처럼 유연한 풀과 덩굴",
      core: "부드럽게 휘어지면서도 끝까지 살아남는 끈질김이 있습니다. 겉으로는 순해 보여도 속은 단단해서 조용히 자기 영역을 넓혀 갑니다.",
      strength: "적응력과 현실 감각, 사람 사이를 잇는 친화력과 섬세함이 무기입니다.",
      weakness: "거절을 잘 못 하고 주변 눈치를 보다 속으로 지치는 경우가 많습니다. 우유부단해 보일 때가 있습니다.",
      love: "상대에게 맞춰 주다가 쌓인 서운함을 한꺼번에 터뜨리는 패턴을 조심해야 합니다. 원하는 바를 작게라도 먼저 말하는 게 좋습니다.",
      work: "기획, 영업, 상담, 디자인, 서비스처럼 사람과 자료 사이를 매끄럽게 잇는 일이 맞습니다.",
      money: "새는 돈을 막는 데 강하지만 큰돈을 벌 기회가 와도 망설이는 편입니다. 작은 수입을 꾸준히 키우는 방식이 맞습니다.",
      health: "간과 목, 눈, 신경이 예민해 수면 부족이 바로 몸에 나타납니다.",
      relation: "누구에게나 두루 잘 보이지만 진짜 속마음을 털어놓는 사람은 적습니다. 몇 명의 깊은 인연을 아끼는 편이 낫습니다.",
      keyword: "유연·끈기"
    },
    2: {
      name: "병화", hanja: "丙火", image: "한낮의 태양",
      core: "밝고 시원시원하며 감정이 얼굴에 그대로 드러납니다. 사람들 사이에서 존재감이 크고 분위기를 밝히는 힘이 있습니다.",
      strength: "추진력과 표현력, 솔직함과 열정으로 주변을 끌어 모으는 힘이 강점입니다.",
      weakness: "감정 기복이 생기면 판단까지 흔들리며, 말이 앞서는 바람에 일이 커지기도 합니다. 마무리가 숙제입니다.",
      love: "좋아하면 숨기지 못하고 온 마음을 다 쏟습니다. 다만 상대가 그 열기를 버거워할 수 있어 속도 조절이 필요합니다.",
      work: "영업, 방송, 강의, 마케팅, 요식업처럼 사람 앞에 서고 에너지를 쓰는 일이 잘 맞습니다.",
      money: "벌 때는 화끈하지만 쓸 때도 화끈합니다. 통장을 자동으로 나누는 시스템이 없으면 남기기 어렵습니다.",
      health: "심장·혈관·눈·소장이 취약하고, 화를 참으면 가슴이 답답해집니다.",
      relation: "인기는 많지만 열정이 식은 사람에게는 급격히 차가워질 수 있습니다. 꾸준함이 관계의 힘입니다.",
      keyword: "열정·표현"
    },
    3: {
      name: "정화", hanja: "丁火", image: "촛불과 달빛",
      core: "조용하지만 속에 뜨거운 불을 품은 사람입니다. 섬세하고 직관이 좋아 사람의 기분을 잘 읽습니다.",
      strength: "집중력과 섬세함, 한 분야를 깊이 파고드는 힘, 따뜻한 배려가 강점입니다.",
      weakness: "생각이 많고 예민해서 혼자 상처받는 일이 잦고, 결정을 미루다 기회를 놓치기도 합니다.",
      love: "한 사람에게 깊게 빠지고 헌신하는 편이라, 상대가 시원하게 표현하지 않으면 크게 불안해합니다.",
      work: "연구, 디자인, 교육, 상담, 의료, 콘텐츠처럼 정교함과 감성이 필요한 일에 강합니다.",
      money: "계획을 세워 차곡차곡 모으는 데 강하지만, 기분이 가라앉으면 보상 소비로 새기 쉽습니다.",
      health: "심장과 시력, 수면이 민감합니다. 밤늦게까지 생각하는 습관이 몸을 갉아먹습니다.",
      relation: "좋아하는 사람에게는 다정하지만 싫은 사람에게 표를 잘 내지 않아 겉으로는 담백해 보입니다.",
      keyword: "섬세·집중"
    },
    4: {
      name: "무토", hanja: "戊土", image: "큰 산",
      core: "넓고 묵묵하게 자리를 지키는 사람입니다. 쉽게 흔들리지 않고 주변을 품는 안정감이 있습니다.",
      strength: "포용력, 꾸준함, 위기에서 버티는 힘, 신뢰감이 무기입니다.",
      weakness: "변화를 받아들이는 데 시간이 걸리고 일단 굳으면 고집이 됩니다. 속마음을 잘 표현하지 않아 답답해 보일 때가 있습니다.",
      love: "표현은 서툴어도 행동으로 책임지는 편입니다. 상대에게는 무뚝뚝함이 서운함으로 다가올 수 있습니다.",
      work: "부동산, 건설, 인사, 총무, 관리, 유통처럼 조직을 안정적으로 받치는 일이 어울립니다.",
      money: "큰돈을 굴리는 감각보다 지켜내는 데 강합니다. 부동산·축적형 자산이 맞습니다.",
      health: "비위와 소화기, 근육과 피부가 취약합니다. 스트레스를 먹어서 푸는 습관을 조심해야 합니다.",
      relation: "오래 가는 인연이 많지만 속내를 잘 드러내지 않아 가까운 사람도 어렵게 느낄 때가 있습니다.",
      keyword: "안정·포용"
    },
    5: {
      name: "기토", hanja: "己土", image: "기름진 논밭",
      core: "현실적이고 세심하며 사람을 실질적으로 챙기는 데 능합니다. 유연하게 상황에 맞추면서 속으로 계산이 빠릅니다.",
      strength: "생활력, 관리 능력, 눈치와 배려, 묵묵히 마무리하는 힘이 강점입니다.",
      weakness: "걱정이 많아 잔병치레가 생기고, 신경 쓸 일이 생기면 유난히 몸이 무거워집니다.",
      love: "상대를 부모처럼 챙기다가 서로 부담이 되는 경우가 있습니다. 자신도 돌봄을 받을 줄 알아야 합니다.",
      work: "회계, 관리, 교육, 간호, 서비스, 유통처럼 꼼꼼한 관리가 필요한 일이 맞습니다.",
      money: "모으는 힘이 좋고 알뜰하지만, 안전바람이 강해 기회를 놓치기도 합니다.",
      health: "소화기와 피부, 허리, 신장 계통을 살펴야 합니다. 짜게 먹는 습관을 줄이세요.",
      relation: "주변 사람들의 살림을 챙기다 정작 자기 편을 놓치는 경우가 있습니다.",
      keyword: "현실·배려"
    },
    6: {
      name: "경금", hanja: "庚金", image: "단단한 쇠와 칼",
      core: "결단력이 있고 옳고 그름이 분명한 사람입니다. 화끈하고 추진력이 있어 시작하면 끝을 봅니다.",
      strength: "결단력, 실행력, 의리, 승부욕이 강점입니다.",
      weakness: "직설적이어서 상처를 줄 수 있고, 한 번 마음이 닫히면 잘 돌아서지 않습니다.",
      love: "좋아하는 사람에게는 직진하고 지켜주지만, 표현이 딱딱해 서운함을 사기도 합니다.",
      work: "경찰·군인·법조계·금융·기계·의료·운송처럼 결단과 실행이 중요한 일이 잘 맞습니다.",
      money: "벌어들이는 힘이 좋지만 손이 큰 편이라 목돈은 묶어 두는 방식이 맞습니다.",
      health: "폐와 대장, 피부, 호흡기가 약해지기 쉽습니다. 담배와 건조함을 조심하세요.",
      relation: "의리를 지키는 사람에게는 끝까지 가지만, 한 번 실망한 사람은 잘라 냅니다.",
      keyword: "결단·실행"
    },
    7: {
      name: "신금", hanja: "辛金", image: "보석과 가위",
      core: "예리하고 미적 감각이 뛰어난 사람입니다. 겉은 차분하지만 속은 자존심과 완벽주의가 강합니다.",
      strength: "정교함, 심미안, 판단력, 디테일을 잡아내는 힘이 무기입니다.",
      weakness: "예민하고 비판적이라 스스로를 갉아먹으며, 기분에 따라 사람을 가리는 경향이 있습니다.",
      love: "상대의 작은 것도 오래 기억하고 잘 챙기지만, 서운한 것을 말보다 표정으로 드러냅니다.",
      work: "디자인, 금융, 의료, 법무, 뷰티, 정밀기술처럼 세밀함과 결단이 필요한 일이 맞습니다.",
      money: "질 좋은 것에 돈을 쓰는 편이라 지출이 미끄러지기 쉽습니다. 예산을 정해 두면 좋아요.",
      health: "폐, 기관지, 피부, 치아가 약한 편입니다. 건조한 환경과 스트레스 관리가 중요합니다.",
      relation: "인연은 좁고 진하지만, 한 번 마음에 안 들면 줄을 끊어 버리는 단호함이 있습니다.",
      keyword: "예리·정교"
    },
    8: {
      name: "임수", hanja: "壬水", image: "바다와 큰 강",
      core: "생각이 넓고 유연하며 어디서든 흘러 적응하는 사람입니다. 지혜롭고 임기응변이 좋습니다.",
      strength: "응용력, 통찰력, 큰 그림을 보는 힘, 사람을 품는 넓이가 강점입니다.",
      weakness: "방향을 잃으면 마음이 흔들리고 계획이 산만해져 끝맺음이 약해질 수 있습니다.",
      love: "감정이 깊지만 겉으로는 담백해 보여 상대가 마음을 알기 어려워합니다.",
      work: "무역, 물류, 유통, IT, 컨설팅, 언론, 유학처럼 물과 정보가 흐르는 일이 맞습니다.",
      money: "큰 돈을 다루는 감각이 있지만 흐름을 놓치면 새는 것도 큽니다. 저축 자동화가 답입니다.",
      health: "신장과 방광, 귀, 뼈, 생식기가 취약합니다. 수분 관리와 냉증을 조심하세요.",
      relation: "친구는 많지만 속을 다 보여주지 않아 속앓이를 합니다.",
      keyword: "지혜·유연"
    },
    9: {
      name: "계수", hanja: "癸水", image: "이슬과 빗물",
      core: "조용하고 감수성이 깊으며 직관이 뛰어난 사람입니다. 작은 것도 오래 기억하고 섬세하게 살핍니다.",
      strength: "직관력, 공감 능력, 연구심, 은근한 끈기가 강점입니다.",
      weakness: "생각이 많고 소심해 보일 수 있으며, 감정이 안으로만 쌓여 우울감으로 번지기 쉽습니다.",
      love: "상대에게 깊이 스며들어 헌신하지만, 서운함을 말하지 않고 삭히다 관계가 멀어지기도 합니다.",
      work: "연구, 교육, 상담, 의료, 예술, 기획, 데이터처럼 생각을 깊게 파는 일이 잘 맞습니다.",
      money: "알뜰하게 모으지만 큰 결정 앞에서 망설입니다. 작은 투자를 꾸준히 하는 방식이 좋습니다.",
      health: "신장, 방광, 생식기, 귀가 약하고 냉증과 부종이 오기 쉽습니다.",
      relation: "한 사람에게 깊게 기대는 경향이 있어 관계가 흔들리면 크게 흔들립니다.",
      keyword: "직관·감수"
    }
  };

  // ── 십성 10종 ────────────────────────────────────────────────────────
  var TEN_GOD = {
    "비견": {
      group: "비겁", keyword: "자립·주관",
      trait: "자기 주관이 뚜렷하고 자기 일은 스스로 해내려는 힘이 강합니다.",
      work: "동료와 어깨를 나란히 하는 자리, 독립·프리랜서, 자격증과 기술 기반 직종에서 강점을 보입니다.",
      money: "스스로 벌어 지키는 힘이 있지만 경쟁심과 고집으로 돈이 나가기도 합니다.",
      love: "친구 같은 연애를 좋아하고 평등한 관계를 원합니다.",
      care: "동업이나 공동명의는 규칙을 문서로 남겨야 다툼이 줄어듭니다."
    },
    "겁재": {
      group: "비겁", keyword: "경쟁·승부",
      trait: "승부욕과 배짱이 있어 밀어붙이는 힘이 좋지만, 욕심이 앞서기 쉽습니다.",
      work: "영업·사업·투기성 직종에서 힘을 내지만 동업은 신중해야 합니다.",
      money: "벌 때 크고 나갈 때도 큽니다. 남에게 빌려주는 돈은 잃는다고 생각하세요.",
      love: "사랑에 빠르고 열정적이지만 질투와 소유욕을 조절해야 합니다.",
      care: "보증과 동업, 큰 승부수는 한 번 더 확인하세요."
    },
    "식신": {
      group: "식상", keyword: "표현·재능",
      trait: "꾸준히 결과물을 내고 즐기는 기운입니다. 먹고 만들고 표현하는 데 소질이 있습니다.",
      work: "전문 기술, 예술, 요리, 교육, 콘텐츠처럼 결과물이 남는 일이 맞습니다.",
      money: "재능을 꾸준히 쌓으면 안정적인 수입 줄기가 생깁니다.",
      love: "다정하고 표현이 자연스러워 상대가 편안함을 느낍니다.",
      care: "편안함에 안주해 동력이 떨어지지 않게 마감을 두세요."
    },
    "상관": {
      group: "식상", keyword: "재치·도전",
      trait: "재치와 표현력이 뛰어나고 기존 규칙에 도전하는 기운입니다.",
      work: "기획, 마케팅, 언론, 강의, 창작처럼 개성으로 승부하는 일이 맞습니다.",
      money: "수입 기복이 크지만 인정받을 때 한 번에 크게 들어옵니다.",
      love: "매력이 있지만 말로 상처 주기 쉬워 부드러운 표현이 필요합니다.",
      care: "윗사람과의 말다툼, 계약서의 문구를 조심하세요."
    },
    "편재": {
      group: "재성", keyword: "큰 재물·활동",
      trait: "활동 반경이 넓고 큰돈을 굴리는 감각이 있습니다.",
      work: "영업, 무역, 사업, 투자, 유통처럼 사람과 돈이 오가는 일이 맞습니다.",
      money: "들어오는 문이 여러 개지만 지출도 커서 통장 분리가 중요합니다.",
      love: "인기가 많아 선택지가 많고 자유로움을 좋아합니다.",
      care: "투기와 과소비, 흩어진 돈의 관리가 숙제입니다."
    },
    "정재": {
      group: "재성", keyword: "안정된 재물",
      trait: "꼼꼼하고 성실하게 재물을 쌓는 기운입니다.",
      work: "회계, 금융, 관리, 공무, 전문직처럼 안정적으로 쌓는 일이 맞습니다.",
      money: "꾸준히 모으는 힘이 가장 좋은 십성입니다. 큰 벼락돈보다 월급·임대형이 맞습니다.",
      love: "현실적이고 책임감 있게 관계를 지키려 합니다.",
      care: "지나친 안전주의로 기회를 놓치지 않게 하세요."
    },
    "편관": {
      group: "관성", keyword: "압박·권한",
      trait: "책임과 압박을 견디며 권한을 쥐는 기운입니다. 추진력이 세고 카리스마가 있습니다.",
      work: "관리직, 군경, 경찰, 법조, 영업, 현장 책임자처럼 강한 자리가 맞습니다.",
      money: "성과급·직책수당처럼 압박이 큰 자리에서 돈이 따라옵니다.",
      love: "지켜주려는 힘이 강하지만 통제하려는 경향을 조심해야 합니다.",
      care: "과로와 사고, 스트레스성 질환을 경계하세요."
    },
    "정관": {
      group: "관성", keyword: "명예·질서",
      trait: "규칙과 명예를 중시하고 조직에서 인정받으려는 기운입니다.",
      work: "공무원, 대기업, 관리자, 전문직처럼 조직의 틀 안에서 승진하는 길이 맞습니다.",
      money: "안정된 직책과 연봉으로 재물이 따라오는 타입입니다.",
      love: "책임감 있는 배우자감, 혼인을 중시합니다.",
      care: "체면에 얽매여 기회를 놓치지 말고 자기 의견을 내세요."
    },
    "편인": {
      group: "인성", keyword: "직관·전문성",
      trait: "남과 다른 시각, 직관과 전문성이 뛰어난 기운입니다.",
      work: "연구, 의료·역술, 예술, IT, 특수기술처럼 남들이 쉽게 못 하는 분야가 맞습니다.",
      money: "수입이 일정하지 않은 대신 전문성이 쌓이면 단가가 올라갑니다.",
      love: "독특한 매력이 있지만 속을 잘 보여주지 않아 상대가 어려워합니다.",
      care: "생각만 많아지지 않게 행동으로 옮기는 연습이 필요합니다."
    },
    "정인": {
      group: "인성", keyword: "배움·포용",
      trait: "배움과 포용, 어머니 같은 기운으로 사람을 안정시키고 성장하게 합니다.",
      work: "교육, 상담, 의료, 연구, 공무처럼 배움과 자격이 바탕이 되는 일이 맞습니다.",
      money: "큰 재물보다 안정된 지원과 복지, 학업 투자에서 이익이 옵니다.",
      love: "다정하고 헌신적이지만 상대에게 과하게 의존하거나 기대기도 합니다.",
      care: "안일함과 의존 심리를 경계하고 스스로 결정하는 힘을 기르세요."
    }
  };

  var GOD_GROUP_TEXT = {
    "비겁": "나와 같은 기운을 나누고 경쟁하는 자리",
    "식상": "내 재능을 밖으로 꺼내 표현하는 자리",
    "재성": "현실의 돈과 성과를 다루는 자리",
    "관성": "책임과 명예, 규율을 지는 자리",
    "인성": "배움과 보살핌으로 나를 채우는 자리"
  };

  // 세운·월운에 쓰는 십성별 한 해/한 달 분위기
  var GOD_YEAR_TEXT = {
    "비견": "혼자 결정하고 혼자 책임지는 일이 늘어나는 해입니다. 동료·친구와의 재정 거래는 문서로 남기는 게 안전합니다.",
    "겁재": "경쟁과 지출이 함께 커지는 해입니다. 승부욕이 오르는 만큼 큰돈이 드는 도박성 결정은 피하는 편이 낫습니다.",
    "식신": "재능과 결과물이 드러나는 해입니다. 배운 것을 작품이나 성과로 꺼내면 인정과 수입이 따라옵니다.",
    "상관": "재치와 도전심이 살아나지만 말과 계약에서 마찰이 생기기 쉬운 해입니다. 윗사람에게는 표현을 부드럽게 다듬으세요.",
    "편재": "활동 무대와 인연이 넓어지는 해입니다. 돈이 드나드는 문이 여러 개 열리므로 통장과 지출을 나눠 관리하는 게 중요합니다.",
    "정재": "꾸준히 쌓는 일이 결실을 맺는 해입니다. 안정된 수입과 저축, 현실적인 계획이 잘 맞습니다.",
    "편관": "책임과 압박이 세지는 해이지만 그만큼 권한과 성과가 따라옵니다. 건강과 스트레스 관리를 함께 챙겨야 합니다.",
    "정관": "조직·자격·명예와 관련된 일이 정리되는 해입니다. 승진, 시험, 계약처럼 공적인 절차가 유리합니다.",
    "편인": "새로운 공부나 특수한 기술에 눈이 뜨이는 해입니다. 생각이 많아지는 만큼 실행 계획을 짧게 잡으세요.",
    "정인": "배움과 돌봄, 문서운이 살아나는 해입니다. 자격·학업·건강 회복처럼 나를 채우는 일에 좋습니다."
  };

  var GOD_GROUP_YEAR = {
    "비겁": "자립과 경쟁의 기운", "식상": "표현과 결과물의 기운", "재성": "재물과 현실 성과의 기운",
    "관성": "책임과 명예의 기운", "인성": "배움과 회복의 기운"
  };

  /* ── 세운 기준 연도 (2027년 정미년 중심 · 2026년 병오년 비교) ── */
  var YEAR_FOCUS = {
    year: 2027, pillar: "丁未", ko: "정미", label: "정미년", animal: "양",
    compare_year: 2026, compare_pillar: "丙午", compare_ko: "병오", compare_label: "병오년", compare_animal: "말",
    headline: "2027년 운세 (2026년 비교)"
  };
  var FOCUS_YEAR = YEAR_FOCUS.year;
  var COMPARE_YEAR = YEAR_FOCUS.compare_year;

  // 세운 기운이 이 사주에 어떻게 작용하는지에 대한 한 줄 평가
  var YEAR_FAVOR_TEXT = {
    "favor": "용신·희신인 %(ys)s·%(hs)s 기운이 받쳐 주어 막혀 있던 일이 풀리고 판단이 맑아지는 해",
    "heavy": "이미 두터운 %(strong)s 기운이 더해져 같은 방향으로 밀면 지칠 수 있는 해",
    "neutral": "용신과 직접 맞물리지는 않지만 새 흐름을 만들어 변화가 찾아오는 해"
  };

  // 2026년(병오) → 2027년(정미) 전환 비교 문장. 키는 (2026 평가|2027 평가).
  var YEAR_SHIFT_TEXT = {
    "favor|favor": "용신·희신 기운이 한 해 더 이어져, 지난해에 쌓아 올린 흐름을 그대로 이어받아 결실로 맺기 좋습니다.",
    "favor|heavy": "지난해 받은 %(ys)s·%(hs)s 기운 대신 %(strong)s 기운이 더해지니, 얻은 성과를 지키는 데 집중하고 속도를 반 걸음 늦추는 선택이 필요합니다.",
    "favor|neutral": "지난해 힘이 실렸던 자리에서 한 발 물러나, 새로 들어오는 %(fg)s 쪽으로 판을 다시 짜는 해가 됩니다.",
    "heavy|favor": "강했던 %(strong)s 기운 대신 용신·희신인 %(ys)s·%(hs)s 기운이 들어와, 지난해 무겁게 눌려 있던 자리가 한결 풀리고 숨통이 트입니다.",
    "heavy|heavy": "%(strong)s 기운이 두 해에 걸쳐 겹치니, 지난해의 피로를 이어받지 않도록 일을 덜어내고 몸을 먼저 챙겨야 합니다.",
    "heavy|neutral": "무거웠던 %(strong)s 기운이 한풀 꺾이고 %(fg)s이 들어와, 막혀 있던 자리에서 새 방향을 찾는 변화가 생깁니다.",
    "neutral|favor": "방향을 잡기 어려웠던 지난해와 달리 용신·희신인 %(ys)s·%(hs)s 기운이 들어와, 미뤄 둔 결정을 꺼내기에 좋습니다.",
    "neutral|heavy": "%(strong)s 기운이 더해지니, 새로 벌이기보다 지난해 해 온 일을 다듬고 속도를 조절하는 편이 안전합니다.",
    "neutral|neutral": "%(pg)s에서 %(fg)s으로 중심이 옮겨 가, 같은 흐름을 반복하기보다 새 국면을 여는 쪽으로 움직입니다."
  };

  // 2026년과 2027년의 십성 그룹이 같을 때 쓰는 전환 문장
  var SAME_GROUP_SHIFT_TEXT = "%(pg)s이 한 해 더 이어지지만 천간이 %(pgs)s에서 %(fgs_j)s, 지지가 %(pgb)s에서 %(fgb_j)s 바뀌어 같은 기운 안에서도 일이 풀리는 결이 달라집니다.";

  // 월별 흐름 비교 문장
  var MONTH_COMPARE_TEXT = "월별로 견주면 %(cy)d년 %(ck)s에는 %(pg)s에 기운이 열리고 %(pb)s에 주의가 필요했습니다. %(fy)d년 %(fk)s에는 %(fg)s이 기회의 달이고, %(fb)s에는 큰 지출과 무리한 확정을 피하세요.";

  var STRENGTH_TEXT = {
    "strong": "일간을 돕는 기운이 전체의 {ratio}%로 넉넉합니다. 자기 주관이 뚜렷하고 한번 마음먹으면 밀어붙이는 힘이 있어 주변에서 쉽게 흔들리지 않는 사람으로 봅니다. 다만 내 힘으로만 해결하려는 습관이 생기면 주변이 지치고, 일이 필요 이상으로 커질 수 있습니다.",
    "mid_strong": "일간을 돕는 기운이 {ratio}%로 약간 넉넉한 편입니다. 스스로 판단하고 결정하는 힘이 좋고, 맡은 일은 끝까지 해내는 편입니다. 강한 쪽이라기보다 균형이 잡힌 힘이니, 주변의 의견을 들어주는 여유만 더하면 훨씬 부드러워집니다.",
    "mid_weak": "일간을 돕는 기운이 {ratio}%로 약간 부족한 편입니다. 상황을 읽고 맞춰 가는 감각이 좋지만, 결정을 혼자 감당하려 하면 기력이 빨리 떨어집니다. 믿을 만한 동료와 환경의 도움을 받는 것이 약점이 아니라 전략입니다.",
    "weak": "일간을 돕는 기운이 {ratio}%로 적은 편입니다. 주변 상황과 사람의 영향을 많이 받는 대신 섬세하게 흐름을 읽는 능력이 있습니다. 무리한 확장보다 내 편을 만들어 주는 사람과 환경을 고르는 것이 운을 키우는 길입니다."
  };

  /* ═══════════════════════════ 주제 정의 ═══════════════════════════ */

  var PRICE_SPECIAL = { "종합사주": 15000, "신년운세": 15000, "무료사주": 0 };

  var TOPICS = {
    "종합사주": { desc: "타고난 사주 전체 풀이", partner: false, free: false,
      flow: "사주 원국과 일간 오행, 타고난 기질과 성격, 십성으로 보는 재능과 잠재력, 직업운과 적성, 재물운과 돈의 흐름, 인간관계와 귀인운, 연애운, 결혼운과 배우자운, 오행과 체질·건강운, 2027년 운세와 올해의 흐름(2026년 비교), 대운·세운과 인생의 전체 흐름, 용신 분석과 필요한 기운, 조심해야 할 시기와 선택, 개운법과 인생 방향, 종합 총평" },
    "신년운세": { desc: "2027년 운세 (2026년 비교)와 월별 운세", partner: false, free: false,
      flow: "2026년 병오년과의 비교, 2027년 정미년 신년 총운, 핵심 키워드, 직업운과 직장생활, 이직·사업운과 새로운 기회, 재물운, 연애운과 새로운 인연운, 결혼·가족운, 인간관계와 귀인운, 건강운, 이동·문서·시험운, 상반기와 하반기 흐름, 2027년 1월~12월 월별 운세, 기회가 들어오는 시기와 주의할 시기, 개운 방향, 종합 총평" },
    "연인궁합": { desc: "두 사람의 오행 궁합", partner: true, free: false,
      flow: "두 사람의 사주 원국과 오행 궁합, 타고난 성향 비교, 서로 끌리는 이유와 인연의 특징, 연애 성향과 애정 표현 궁합, 대화 방식과 감정적 궁합, 갈등이 생기는 원인, 서로 부족한 부분과 보완 관계, 재물관과 현실생활 궁합, 결혼생활과 부부 궁합, 가족관계와 생활방식 궁합, 이별수·위기 시기와 주의점, 대운·세운으로 보는 인연 흐름, 관계를 오래 유지하기 위한 조언, 궁합 총평" },
    "결혼운": { desc: "배우자운과 결혼 시기", partner: false, free: false,
      flow: "사주 원국과 배우자운의 기본 구조, 타고난 연애 성향과 결혼관, 배우자복과 결혼운, 잘 맞는 배우자 유형, 미래 배우자의 성격과 특징, 인연을 만나는 시기와 경로, 결혼운이 강해지는 시기, 결혼 후 부부생활과 관계 변화, 부부 갈등 요소와 주의점, 결혼 후 재물운과 생활운, 자녀운과 가족운, 행복한 결혼을 위한 종합 조언" },
    "연애운": { desc: "인연의 흐름과 만남의 시기", partner: false, free: false,
      flow: "타고난 연애 성향, 이성에게 보이는 매력과 이미지, 사랑에 빠지는 방식, 끌리는 사람과 잘 맞는 사람, 애정 표현과 감정 패턴, 반복되기 쉬운 연애 패턴과 이별 원인, 잘 맞는 이상적인 상대, 인연이 들어오는 방식과 만남의 경로, 현재 연애운과 새로운 인연운, 재회운과 과거 인연의 흐름, 대운·세운으로 보는 연애운 변화, 연애운이 강해지는 시기와 주의할 시기, 좋은 인연을 위한 조언, 종합 총평" },
    "재회운": { desc: "다시 이어질 가능성", partner: true, free: false,
      flow: "두 사람의 인연과 사주 구조, 이별의 원인 분석, 현재 상대방의 흐름, 현재 나의 재회운, 재회 가능성 분석, 연락운과 다시 이어질 가능성, 재회 시기 분석, 재회를 방해하는 요소, 새로운 인연과의 비교, 재회운 종합 조언" },
    "재물운": { desc: "돈의 흐름과 투자·문서운", partner: false, free: false,
      flow: "타고난 재물복과 돈의 그릇, 나에게 맞는 돈 버는 방식, 재물이 들어오는 경로와 기회운, 직업운과 수입 상승 가능성, 사업·독립·창업운, 부업운과 추가 수입, 돈을 모으는 힘과 소비 성향, 돈이 새는 지점과 주의사항, 투자운과 자산 형성 방향, 부동산운과 문서·계약운, 인맥·귀인을 통한 재물운, 대운·세운으로 보는 재물 흐름, 재물운이 상승하는 시기와 주의할 시기, 종합 총평" },
    "건강운": { desc: "체질과 생활 관리", partner: false, free: false,
      flow: "타고난 건강 기질, 오행으로 보는 체질 균형, 신체 컨디션의 취약 경향, 스트레스와 정신적 피로, 수면과 휴식, 식습관과 생활습관, 운동과 활동 방식, 시기별 건강운, 연령대별 건강 관리, 건강운 종합 조언" },
    "취업·직장운": { desc: "적성과 커리어 방향", partner: false, free: false,
      flow: "타고난 직업운과 사회운, 나에게 맞는 직업과 적성, 취업운 분석, 직장생활과 조직 적응, 승진운과 커리어 성장, 이직운과 변화운, 사업운과 독립운, 직업을 통한 재물운, 대운·세운으로 보는 커리어 흐름, 취업·직장운 종합 조언" },
    "이직운": { desc: "옮길 때인지, 남을 때인지", partner: false, free: false,
      flow: "현재 직장운과 커리어 흐름, 타고난 직업 성향과 업무 방식, 현재 이직운 분석, 현 직장을 유지할 경우의 흐름, 이직할 경우 예상되는 변화, 잘 맞는 직장과 조직 환경, 잘 맞는 직무와 커리어 방향, 이직하기 좋은 시기, 면접운과 합격운, 연봉과 재물운의 변화, 직장 인간관계와 귀인운, 퇴사·이직 과정에서 주의할 점, 대운·세운으로 보는 장기 커리어, 지금부터 준비할 행동, 종합 총평" },
    "자녀운": { desc: "자녀 인연과 관계", partner: false, free: false,
      flow: "사주로 보는 자녀운의 기본 구조, 자녀를 갖기 좋은 시기, 자녀와의 관계, 자녀의 성향과 기질, 자녀를 통해 들어오는 운, 대운·세운으로 보는 자녀운, 자녀운 종합 조언" },
    "합격운": { desc: "시험·면접의 흐름", partner: false, free: false,
      flow: "사주로 보는 학업운과 시험운, 합격운 분석, 시험 준비 흐름, 면접운과 발표운, 합격 가능성이 높아지는 시기, 대운·세운으로 보는 합격운, 합격운 종합 조언" },
    "이동·이사운": { desc: "이사, 이동, 해외운", partner: false, free: false,
      flow: "사주로 보는 이동운의 의미, 이사운 분석, 직장 이동운, 지역 변화와 운의 흐름, 해외 이동 가능성, 대운·세운으로 보는 이동운, 이동·이사운 종합 조언" },
    "인간관계운": { desc: "사람복과 귀인운", partner: false, free: false,
      flow: "타고난 인간관계 성향, 사람복과 귀인운, 직장과 사회생활 인간관계, 갈등이 생기는 원인, 좋은 인연을 만나는 시기, 대운·세운으로 보는 인간관계운, 인간관계운 종합 조언" },
    "무료사주": { desc: "핵심만 간단히 보는 맛보기 풀이", partner: false, free: true,
      flow: "사주 원국과 타고난 기질, 성격과 강점, 직업운과 사회운, 재물운, 연애운, 건강운, 2027년 운세 흐름(2026년 비교), 종합 총평" }
  };

  var TOPIC_ORDER = [
    "종합사주", "신년운세", "무료사주", "연인궁합", "결혼운", "연애운", "재회운", "재물운",
    "건강운", "취업·직장운", "이직운", "자녀운", "합격운", "이동·이사운", "인간관계운"
  ];

  function price_of(topic) {
    return Object.prototype.hasOwnProperty.call(PRICE_SPECIAL, topic) ? PRICE_SPECIAL[topic] : 5000;
  }

  /* ═══════════════════════════ 공통 도우미 ═══════════════════════════ */

  function has_batchim(w) {
    if (!w) return false;
    var ch = w.charAt(w.length - 1);
    var code = ch.charCodeAt(0);
    if (code >= 0xAC00 && code <= 0xD7A3) return ((code - 0xAC00) % 28) !== 0;
    if (ch >= "0" && ch <= "9") return "013678".indexOf(ch) !== -1;
    return false;
  }

  /** 받침에 맞는 조사 선택. pair 예: '은는', '이가', '을를', '과와', '아야', '으로로' */
  function J(word, pair) {
    if (pair === "으로로") return word + (has_batchim(word) ? "으로" : "로");
    return word + (has_batchim(word) ? pair.charAt(0) : pair.charAt(pair.length - 1));
  }

  /** 사주 seed와 key로 문장 변형을 결정적으로 고른다. */
  function vary(c, key, options) {
    var str = String(c.seed || "") + "|" + key;
    var s = 0;
    for (var i = 0; i < str.length; i++) s += str.codePointAt(i);
    return options[s % options.length];
  }

  function P() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var p = arguments[i];
      if (p === null || p === undefined) continue;
      p = String(p).trim();
      if (p) out.push(p);
    }
    return out.join("\n\n");
  }

  /** 문장들을 마침표 하나만 남기고 이어 붙인다. */
  function SENT() {
    var out = [];
    for (var i = 0; i < arguments.length; i++) {
      var p = arguments[i];
      if (p === null || p === undefined) continue;
      p = String(p).trim();
      if (!p) continue;
      var last = p.charAt(p.length - 1);
      if (last !== "." && last !== "!" && last !== "?") p += ".";
      out.push(p);
    }
    return out.join(" ");
  }

  function prepare(ctx, extra) {
    var c = {};
    for (var k in ctx) { if (Object.prototype.hasOwnProperty.call(ctx, k)) c[k] = ctx[k]; }
    c.extra = String(extra || "").trim();
    var name = c.name || "";
    c.call = name ? (name + " 님") : "고객님";
    c.name_or = name ? name : "고객님";
    var ds = c.day_stem;
    c.day_p = DAY_STEM[ds];
    c.elem_p = ELEM[c.day_elem];
    var sy = c.strength;
    c.ys = sy.yongsin;
    c.hs = sy.huisun;
    c.ys_ko = ELEMS[sy.yongsin];
    c.hs_ko = ELEMS[sy.huisun];
    c.ys_p = ELEM[sy.yongsin];
    c.hs_p = ELEM[sy.huisun];
    c.ys_god = sy.yongsin_god;
    c.hs_god = sy.huisun_god;
    c.ys_label = ELEMS[sy.yongsin] + "(" + ELEM_HANJA[sy.yongsin] + ") · " + sy.yongsin_god;
    c.hs_label = ELEMS[sy.huisun] + "(" + ELEM_HANJA[sy.huisun] + ") · " + sy.huisun_god;
    c.strong_ko = ELEMS[sy.strongest];
    c.weak_ko = ELEMS[sy.weakest];
    var p = c.pillars;
    c.pil_year = STEMS[p.year.stem] + BRANCHES[p.year.branch];
    c.pil_month = STEMS[p.month.stem] + BRANCHES[p.month.branch];
    c.pil_day = STEMS[p.day.stem] + BRANCHES[p.day.branch];
    c.pil_hour = p.hour ? (STEMS[p.hour.stem] + BRANCHES[p.hour.branch]) : "모름";
    c.pil_ko = (STEM_KO[p.year.stem] + BRANCH_KO[p.year.branch]) + "년 " +
      (STEM_KO[p.month.stem] + BRANCH_KO[p.month.branch]) + "월 " +
      (STEM_KO[p.day.stem] + BRANCH_KO[p.day.branch]) + "일";
    c.bmonth_ko = BRANCH_KO[c.month_branch] + "월";
    c.season = ELEM[c.month_elem].season;
    c.age_band = (c.age !== undefined ? c.age : 30) < 30 ? "20대" :
      (c.age < 40 ? "30대" : (c.age < 50 ? "40대" : (c.age < 60 ? "50대" : "60대 이상")));
    var fg = {};
    gods_of_element(ds, c.ys).forEach(function (g) { fg[g] = true; });
    gods_of_element(ds, c.hs).forEach(function (g) { fg[g] = true; });
    c.favor_gods = fg;
    var fe = {};
    fe[c.ys] = true; fe[c.hs] = true;
    c.favor_elems = fe;

    // 운세 기준 연도: 2027년(정미년) 중심, 2026년(병오년)은 비교 기준
    var cur_seun_year = c.seun_year_now || FOCUS_YEAR;
    if (cur_seun_year < FOCUS_YEAR) cur_seun_year = FOCUS_YEAR;
    var compare_year = cur_seun_year === FOCUS_YEAR ? cur_seun_year - 1 : (c.compare_year || cur_seun_year - 1);
    c.focus_year = cur_seun_year;
    c.compare_year = compare_year;
    c.seun_year_now = cur_seun_year;
    c.target_year = cur_seun_year;
    if (!(c.seun_now && c.seun_now.year === cur_seun_year)) c.seun_now = seun_for_year(p, cur_seun_year);
    c.seun_target = c.seun_now;
    if (!(c.seun_next && c.seun_next.year === cur_seun_year + 1)) c.seun_next = seun_for_year(p, cur_seun_year + 1);
    if (!(c.seun_prev && c.seun_prev.year === compare_year)) c.seun_prev = seun_for_year(p, compare_year);
    c.months_target = month_flow(c, cur_seun_year);
    c.months_now = c.months_target;
    c.months_prev = month_flow(c, compare_year);
    c.dw_now = c.cur_daewoon ? c.cur_daewoon : null;
    return c;
  }

  function month_flow(c, year) {
    var ms = monthly_flow(c.pillars, year);
    var sy = c.strength;
    var ys = sy.yongsin, hs = sy.huisun;
    var fav_gods = c.favor_gods;
    var strong = sy.strongest;
    var band_strong = (sy.band === "strong" || sy.band === "mid_strong");
    var out = [];
    for (var i = 0; i < ms.length; i++) {
      var m0 = ms[i];
      var sc = 0;
      if (m0.elem === ys) sc += 2;
      else if (m0.elem === hs) sc += 1;
      if (fav_gods[m0.god]) sc += 1;
      if (fav_gods[m0.god_branch]) sc += 1;
      if (band_strong && m0.elem === strong) sc -= 1;
      if ((!band_strong) && (m0.god === "편관" || m0.god === "상관" || m0.god === "겁재")) sc -= 1;
      var m = {};
      for (var kk in m0) { if (Object.prototype.hasOwnProperty.call(m0, kk)) m[kk] = m0[kk]; }
      m.score = sc;
      m.tag = sc >= 3 ? "기회" : (sc <= -1 ? "주의" : "무난");
      out.push(m);
    }
    return out;
  }

  function good_bad_months(ms) {
    var good = ms.filter(function (m) { return m.tag === "기회"; });
    var bad = ms.filter(function (m) { return m.tag === "주의"; });
    if (good.length < 2) {
      good = ms.slice().sort(function (a, b) {
        if (b.score !== a.score) return b.score - a.score;
        return a.month - b.month;
      }).slice(0, 2);
    }
    if (bad.length < 2) {
      bad = ms.slice().sort(function (a, b) {
        if (a.score !== b.score) return a.score - b.score;
        return a.month - b.month;
      }).slice(0, 2);
    }
    return [good, bad];
  }

  function mlist(ms) {
    return ms.slice().sort(function (a, b) { return a.month - b.month; })
      .map(function (m) { return m.month + "월(" + m.pillar + ")"; }).join(", ");
  }

  /* ═══════════════════════════ 공용 문단 ═══════════════════════════ */

  function p_chart(c) {
    var h;
    if (c.hour_known) h = " 태어난 시각은 " + c.hour_label + "로 보았습니다.";
    else h = " 태어난 시간을 모름으로 적어 주셔서 시주는 빼고 세 기둥으로 봤습니다.";
    return c.call + "의 사주는 " + c.pil_year + "년 " + c.pil_month + "월 " + c.pil_day + "일, " + c.month_term +
      " 기준으로 " + c.pil_ko + "입니다." + h + " " +
      "일간은 " + c.day_p.name + "(" + c.day_p.hanja + ")이고 " + c.day_p.image + " " + c.pil_day +
      " 일주이며, 월지는 " + c.bmonth_ko + "이라 " + ELEM[c.month_elem].ko + " 기운이 깔린 " + c.season + "에 태어났습니다.";
  }

  function p_strength(c) {
    var sy = c.strength;
    var core = STRENGTH_TEXT[sy.band].replace("{ratio}", String(Math.trunc(Saju.pyRound(sy.ratio * 100))));
    var extra;
    if (sy.lacking.length) {
      var lack = sy.lacking.map(function (e) { return ELEMS[e]; }).join(", ");
      extra = " 원국에서 " + lack + " 기운이 특히 얇게 잡히는데, 이 빈자리가 약점이자 성장 포인트입니다.";
    } else if (sy.excess.length) {
      var ex = sy.excess.map(function (e) { return ELEMS[e]; }).join(", ");
      extra = " " + ex + " 기운이 유독 두터워 강점으로도, 과하면 걸림돌로도 작용합니다.";
    } else {
      extra = " 오행이 비교적 고르게 퍼져 있어 어느 한쪽으로 치우치지 않은 편입니다.";
    }
    return core + extra;
  }

  function p_yongsin(c) {
    var sy = c.strength;
    return "이 사주에서 가장 필요한 기운(용신)은 " + ELEMS[sy.yongsin] + "(" + ELEM_HANJA[sy.yongsin] + ")이고, 그 " +
      ELEMS[sy.yongsin] + " 기운을 생해 주는 희신은 " + ELEMS[sy.huisun] + "(" + ELEM_HANJA[sy.huisun] + ")입니다. " +
      sy.need_desc + ". " + ELEMS[sy.yongsin] + " 기운이 들어올 때 판단이 맑아지고 일이 풀리며, " +
      ELEMS[sy.yongsin] + " 기운이 부족해질 때 피로와 막힘이 생깁니다. " +
      "일간 기준으로 보면 " + c.ys_god + " 기운이며, " + TEN_GOD[c.ys_god].trait;
  }

  function p_elements(c) {
    var sy = c.strength;
    var parts = [];
    for (var i = 0; i < 5; i++) {
      parts.push(ELEMS[i] + " " + Math.trunc(Saju.pyRound(sy.pct[i])) + "%");
    }
    var txt = "오행 비율은 " + parts.join(", ") + "입니다. ";
    txt += c.strong_ko + " 기운이 가장 두텁고 " + c.weak_ko + " 기운이 가장 얇습니다.";
    if (sy.excess.length) txt += " " + ELEM[sy.excess[0]].over;
    if (sy.lacking.length) txt += " " + ELEM[sy.lacking[0]].under;
    return txt;
  }

  /** 가장 많이 잡힌 십성 n개의 성향 문장 */
  function top_god_text(c, n) {
    n = n || 2;
    var out = [];
    for (var i = 0; i < c.top_gods.length && i < n; i++) {
      var god = c.top_gods[i][0], cnt = c.top_gods[i][1];
      if (cnt <= 0) continue;
      var g = TEN_GOD[god];
      out.push(god + "(" + g.keyword + ") 기운이 " + cnt + "개로 " + g.trait);
    }
    return out.join(" ");
  }

  /** 특정 십성 그룹에 해당하는 십성이 원국에 있는지 */
  function god_or_absent(c, group) {
    var have = [];
    for (var i = 0; i < GOD_NAMES.length; i++) {
      var g = GOD_NAMES[i];
      if (GOD_GROUP[g] === group && c.gods[g] > 0) have.push([g, c.gods[g]]);
    }
    return have;
  }

  function p_god_group(c, group, aspect) {
    aspect = aspect || "trait";
    var have = god_or_absent(c, group);
    if (!have.length) return null;
    have.sort(function (a, b) { return b[1] - a[1]; });
    return TEN_GOD[have[0][0]][aspect];
  }

  function p_seun(c, s, full) {
    if (full === undefined) full = true;
    var gb = TEN_GOD[s.god_branch];
    var grp = GOD_GROUP[s.god_stem];
    var head = s.year + "년은 " + s.pillar + "(" + s.ko + ")년입니다. 천간 " + STEMS[s.stem] + "은 일간 기준 " +
      s.god_stem + ", 지지 " + BRANCHES[s.branch] + "는 " + s.god_branch + "에 해당해 " + GOD_GROUP_YEAR[grp] + "이 들어옵니다.";
    if (!full) return head;
    var body = " " + GOD_YEAR_TEXT[s.god_stem] + " " + s.god_branch + " 기운도 함께 들어와 " + gb.trait;
    var joined;
    if (c.favor_elems[s.elem_stem] || c.favor_elems[s.elem_branch]) {
      joined = " 이 해에 들어오는 기운이 이 사주의 용신·희신인 " + c.ys_ko + "·" + c.hs_ko + "와 맞물려, 그동안 얇게 잡혔던 기운이 채워지는 쪽으로 작용합니다. " +
        "막혀 있던 일이 풀리고 판단이 맑아지는 흐름이라, 미뤄 둔 결정을 꺼내기에 좋습니다.";
    } else if ((s.elem_stem === c.strength.strongest) || (s.elem_branch === c.strength.strongest && (c.strength.band === "strong" || c.strength.band === "mid_strong"))) {
      joined = " 다만 이미 두터운 " + c.strong_ko + " 기운이 더해지는 해라, 같은 방향으로 밀어붙이다 지칠 수 있습니다. " +
        "속도를 반 걸음 늦추고 덜어내는 선택이 운을 지키는 길입니다.";
    } else {
      joined = " 용신인 " + c.ys_ko + " 기운과 직접 맞물리지는 않지만, " + s.ko + " 기운이 " + c.bmonth_ko + " 자리를 흔들어 새 흐름을 만듭니다. " +
        "변화가 와도 급하게 반응하지 말고 확인하며 움직이면 됩니다.";
    }
    return head + body + joined;
  }

  /* ─────────────────────── 2026년 비교 · 2027년 운세 기준 ─────────────────────── */
  function fmtNamed(tpl, fill) {
    return String(tpl).replace(/%\((\w+)\)[sd]/g, function (m, k) {
      return Object.prototype.hasOwnProperty.call(fill, k) ? String(fill[k]) : m;
    });
  }

  /** 세운 기운이 이 사주에 작용하는 방식: favor(용신·희신) / heavy(이미 강한 기운) / neutral */
  function _seun_favor(c, s) {
    if (c.favor_elems[s.elem_stem] || c.favor_elems[s.elem_branch]) return "favor";
    var st = c.strength;
    if (s.elem_stem === st.strongest || (s.elem_branch === st.strongest && (st.band === "strong" || st.band === "mid_strong"))) return "heavy";
    return "neutral";
  }

  function _compare_fill(c, s_prev, s_focus) {
    return {
      ys: c.ys_ko, hs: c.hs_ko, strong: c.strong_ko,
      pg: GOD_GROUP_YEAR[GOD_GROUP[s_prev.god_stem]],
      fg: GOD_GROUP_YEAR[GOD_GROUP[s_focus.god_stem]]
    };
  }

  /** 2026년(병오) 흐름과 비교해 2027년(정미)을 풀이하는 한 문장. */
  function year_compare_text(c) {
    var s_prev = c.seun_prev, s_focus = c.seun_target;
    var fp = _seun_favor(c, s_prev), ff = _seun_favor(c, s_focus);
    var fill = _compare_fill(c, s_prev, s_focus);
    var shift;
    if (fp === "neutral" && ff === "neutral" && GOD_GROUP[s_prev.god_stem] === GOD_GROUP[s_focus.god_stem]) {
      fill.pgs = s_prev.god_stem;
      fill.fgs_j = J(s_focus.god_stem, "으로로");
      fill.pgb = s_prev.god_branch;
      fill.fgb_j = J(s_focus.god_branch, "으로로");
      shift = fmtNamed(SAME_GROUP_SHIFT_TEXT, fill);
    } else {
      var key = fp + "|" + ff;
      var tpl = Object.prototype.hasOwnProperty.call(YEAR_SHIFT_TEXT, key) ? YEAR_SHIFT_TEXT[key] : YEAR_SHIFT_TEXT["neutral|neutral"];
      shift = fmtNamed(tpl, fill);
    }
    return s_prev.year + "년 " + s_prev.ko + "년의 흐름과 비교하면 " + s_focus.year + "년 " + s_focus.ko + "년에는 " + shift;
  }

  /** 2026년 병오년을 비교 기준으로 짚고 2027년 정미년을 본격적으로 풀이하는 문단. */
  function p_compare(c) {
    var s_prev = c.seun_prev, s_focus = c.seun_target;
    var fp = _seun_favor(c, s_prev);
    var fill = _compare_fill(c, s_prev, s_focus);
    var prev_line = s_prev.year + "년 " + s_prev.ko + "년(" + s_prev.pillar + ")은 천간 " + STEMS[s_prev.stem] + "가 일간 기준 " + s_prev.god_stem + ", 지지 " + BRANCHES[s_prev.branch] + "가 " + s_prev.god_branch + "에 해당해 " + GOD_GROUP_YEAR[GOD_GROUP[s_prev.god_stem]] + "이 들어온 해였습니다. " + fmtNamed(YEAR_FAVOR_TEXT[fp], fill) + "였습니다.";
    var focus_line = s_focus.year + "년 " + s_focus.ko + "년(" + s_focus.pillar + ")은 천간 " + STEMS[s_focus.stem] + "(" + s_focus.god_stem + ")·지지 " + BRANCHES[s_focus.branch] + "(" + s_focus.god_branch + ") 기운이 들어와 " + GOD_GROUP_YEAR[GOD_GROUP[s_focus.god_stem]] + " 쪽으로 삶의 무게가 옮겨 가는 해입니다. " + year_compare_text(c);
    return P(prev_line, focus_line);
  }

  /** 2026년 월별 흐름과 견주어 2027년 월별 흐름을 짚어 주는 문장. */
  function p_month_compare(c) {
    var gb1 = good_bad_months(c.months_prev);
    var gb2 = good_bad_months(c.months_target);
    return fmtNamed(MONTH_COMPARE_TEXT, {
      cy: c.seun_prev.year, ck: c.seun_prev.ko,
      pg: mlist(gb1[0].slice(0, 3)), pb: mlist(gb1[1].slice(0, 2)),
      fy: c.seun_target.year, fk: c.seun_target.ko,
      fg: mlist(gb2[0].slice(0, 3)), fb: mlist(gb2[1].slice(0, 2))
    });
  }

  function p_daewoon(c) {
    var dw = c.daewoon;
    var cur = c.dw_now;
    var seq = dw.list.slice(0, 6).map(function (d) {
      return d.pillar + "(" + d.start_age + "~" + d.end_age + "세)";
    }).join(" → ");
    var txt = "대운은 " + String(c.solar).slice(0, 4) + "년생 " + c.gender + " 기준으로 " + (dw.forward ? "순행" : "역행") +
      "으로 흘러 " + dw.start_age + "세부터 10년 단위로 바뀝니다. " +
      "첫 대운이 " + dw.start_age + "세에 들어오니 운의 문이 " +
      (dw.start_age <= 5 ? "일찍" : (dw.start_age <= 8 ? "늦지 않게" : "늦게")) +
      " 열리는 편이고, 대운 순서는 " + seq + "입니다.";
    if (cur) {
      txt += " 지금(" + c.age + "세)은 " + cur.pillar + " 대운(" + cur.start_age + "~" + cur.end_age +
        "세) 안에 있습니다. 천간 " + cur.god_stem + " 기운, 지지 " + cur.god_branch +
        " 기운이 10년의 바탕을 이루는 자리로, " + GOD_GROUP_YEAR[GOD_GROUP[cur.god_stem]] +
        "이 이 일간과 맞물려 지금의 선택을 이끌고 있습니다.";
      txt += " " + GOD_YEAR_TEXT[cur.god_stem];
    } else {
      txt += " 아직 첫 대운에 들어서기 전이라, 주변 환경과 부모·학교의 기운을 그대로 받는 시기입니다.";
    }
    return txt;
  }

  function p_extra_section(c) {
    if (!c.extra) return null;
    var ans = answer_follow(c, c.extra);
    return ["먼저 여쭤보신 내용", [ans.slice(0, 900) + (ans.length > 900 ? "…" : ""), "아래 풀이에서도 이 질문에 닿는 부분을 함께 짚어 두었습니다."]];
  }

  /* ═══════════════════════════ 종합사주 ═══════════════════════════ */

  var SPOUSE_DESC = {
    "편재": "배우자는 활동적이고 인기가 많으며, 자유로움을 좋아하는 사람일 가능성이 큽니다.",
    "정재": "배우자는 꼼꼼하고 현실적이며, 살림을 알뜰하게 챙기는 사람일 가능성이 큽니다.",
    "정관": "배우자는 책임감 있고 규칙을 지키며, 조직에서 인정받는 사람일 가능성이 큽니다.",
    "편관": "배우자는 추진력이 세고 카리스마가 있으며, 직장에서 성과를 내는 사람일 가능성이 큽니다.",
    "비견": "배우자는 친구처럼 편한 사이이자 서로를 존중하는 사람입니다.",
    "겁재": "배우자는 승부욕이 있고 활발한 사람입니다.",
    "식신": "배우자는 다정하고 생활을 즐길 줄 아는 사람입니다.",
    "상관": "배우자는 재치 있고 표현이 분명한 사람입니다.",
    "편인": "배우자는 독특한 취미와 전문성을 지닌 사람입니다.",
    "정인": "배우자는 다정하고 배려가 깊으며, 배움이나 교육과 인연이 있는 사람입니다."
  };

  function _spouse_god(c) {
    var group = c.gender === "남성" ? "재성" : "관성";
    var have = god_or_absent(c, group);
    if (have.length) {
      have.sort(function (a, b) { return b[1] - a[1]; });
      return have[0][0];
    }
    return null;
  }

  function _spouse_text(c) {
    var sp = _spouse_god(c);
    if (sp) {
      return "남성 사주에서 배우자운은 재성에, 여성 사주에서 배우자운은 관성에 담깁니다. 이 사주의 배우자 기운은 " +
        sp + "입니다. " + (Object.prototype.hasOwnProperty.call(SPOUSE_DESC, sp) ? SPOUSE_DESC[sp] : TEN_GOD[sp].love);
    }
    return "배우자 기운이 원국에 뚜렷하게 드러나 있지 않아 인연이 조금 늦게, 혹은 안정된 뒤에 들어오는 편입니다.";
  }

  function _next_daewoon_text(c) {
    var dw = c.daewoon, cur = c.dw_now;
    if (!cur) {
      var nxt0 = dw.list[0];
      return "첫 대운은 " + nxt0.pillar + "(" + nxt0.start_age + "~" + nxt0.end_age + "세)으로, " + nxt0.god_stem +
        " 기운이 들어와 " + GOD_YEAR_TEXT[nxt0.god_stem].split(".")[0] + ".";
    }
    var idx = null;
    for (var i = 0; i < dw.list.length; i++) {
      if (dw.list[i].k === cur.k) idx = i;
    }
    if (idx !== null && idx + 1 < dw.list.length) {
      var nxt = dw.list[idx + 1];
      return "다음 대운은 " + nxt.pillar + "(" + nxt.start_age + "~" + nxt.end_age + "세)입니다. 천간 " + nxt.god_stem +
        " 기운이 들어와 " + GOD_YEAR_TEXT[nxt.god_stem] + " 그때는 " + c.ys_ko + " 기운을 키우는 일에 몰두하기 좋습니다.";
    }
    return "대운의 흐름을 따라가며, 각 시기마다 필요한 기운을 채워 가는 것이 중요합니다.";
  }

  function _dominant_group(c) {
    var grp_counts = {};
    for (var i = 0; i < GOD_NAMES.length; i++) {
      var g = GOD_NAMES[i];
      var grp = GOD_GROUP[g];
      grp_counts[grp] = (grp_counts[grp] || 0) + c.gods[g];
    }
    var best = null, bestN = -1;
    for (var k in grp_counts) {
      if (Object.prototype.hasOwnProperty.call(grp_counts, k)) {
        if (grp_counts[k] > bestN) { bestN = grp_counts[k]; best = k; }
      }
    }
    return best;
  }

  function _group_present_note(c) {
    var groups = ["비겁", "식상", "재성", "관성", "인성"];
    var have = groups.filter(function (grp) { return god_or_absent(c, grp).length > 0; });
    var missing = groups.filter(function (grp) { return have.indexOf(grp) === -1; });
    if (missing.length) {
      return "반대로 " + missing.join(", ") + " 그룹은 원국에 뚜렷하지 않습니다. " + GOD_GROUP_TEXT[missing[0]] + "에 해당하는 경험을 스스로 만들어 가는 것이 숙제입니다.";
    }
    return "다섯 그룹이 모두 원국에 하나씩은 있어, 어떤 상황에서도 쓸 기운이 바닥나지 않는 사주입니다.";
  }

  function b_jonghap(c) {
    var dp = c.day_p, ep = c.elem_p;
    var ys = c.ys_ko, hs = c.hs_ko;
    var sy = c.strength;
    var s_now = c.seun_now, s_next = c.seun_next, s_prev = c.seun_prev;
    var ms_now = c.months_now;
    var gb = good_bad_months(ms_now);
    var good = gb[0], bad = gb[1];
    var S = [];

    S.push(["사주 원국과 타고난 기질", [
      p_chart(c),
      SENT(dp.name + " " + dp.hanja + " 일주는 " + dp.core,
        ep.trait + " 기운이 바탕에 깔려 " + ep.field + " 쪽에서 재능이 잘 드러납니다"),
      p_strength(c)
    ]]);
    S.push(["성격과 타고난 성향", [
      "타고난 장점은 이렇습니다. " + dp.strength + " 반대로 스스로 아쉬워하는 부분은 " + dp.weakness,
      "십성을 보면 " + (top_god_text(c, 2) || "여러 십성이 고루 섞여 있습니다.") +
        " 이런 기운이 합쳐져 " + vary(c, "trait", [
          "겉으로는 무난해 보여도 속으로 계산이 빠르고, 한 번 정한 기준은 좀처럼 바꾸지 않는 편입니다.",
          "사람에게 쉽게 마음을 열지 않지만 한 번 신뢰가 쌓이면 끝까지 곁을 지키는 편입니다.",
          "분위기를 읽는 눈치가 있어 어느 자리에 가도 크게 튀지 않으면서 제 역할을 해냅니다."
        ]),
      "스스로 다스려야 할 점은 " + dp.weakness + " " + ys + " 기운이 들어올 때 마음이 한결 편해지고, " + c.strong_ko +
        " 기운이 넘칠 때 고집이 세지니 한 번 더 돌아보는 습관이 필요합니다."
    ]]);
    S.push(["십성으로 보는 재능과 잠재력", [
      "원국에 " + c.top_gods.filter(function (p) { return p[1] > 0; }).map(function (p) { return p[0] + " " + p[1] + "개"; }).join(", ") +
        " 잡혀 있고, 십성 분포를 보면 " + _dominant_group(c) + " 그룹이 가장 두텁습니다.",
      "이 그룹은 " + GOD_GROUP_TEXT[_dominant_group(c)] + "입니다. 여기에 " + ys + " 기운이 뒤를 받쳐 주니, 타고난 잠재력을 다른 사람이 알아보게 하는 방식은 " +
        vary(c, "potential", [
          "자기 것으로 만들고 결과물로 꺼내 보이는 것입니다.",
          "배운 것을 오래 반복해 익혀 전문성으로 만드는 것입니다.",
          "사람과의 신뢰를 쌓아 기회를 기회로 만드는 것입니다."
        ]),
      _group_present_note(c)
    ]]);
    S.push(["직업운과 적성", [
      "타고난 적성은 " + dp.work + " 가장 잘 맞는 분야는 " + ep.field + "입니다.",
      "십성을 보면 " + (p_god_group(c, "관성", "work") || p_god_group(c, "식상", "work") || TEN_GOD[c.top_gods[0][0]].work) +
        " 다만 " + vary(c, "work", [
          "직장에 오래 머물러 안정적으로 쌓는 방식이든, 실력을 무기로 옮기는 방식이든 본인 리듬을 지키는 게 손실을 줄입니다.",
          "일이 과도하게 몰릴 때 책임을 혼자 다 지려 하면 번아웃이 오니, 일의 경계를 분명히 해 두는 게 좋습니다.",
          "윗사람의 지시를 그대로 따르기보다 이유를 알아야 움직이는 타입이라, 납득할 수 있는 환경을 고르는 게 중요합니다."
        ]),
      TEN_GOD[c.top_gods[0][0]].care
    ]]);
    S.push(["재물운과 돈의 흐름", [
      dp.money,
      "재성 기운은 " + (p_god_group(c, "재성", "money") || "원국에 재성이 뚜렷하게 드러나지 않아 돈은 직업과 전문성을 통해 흘러들어오는 구조입니다. 정해진 수입 루트를 굵게 만드는 편이 맞습니다."),
      "이 사주에서 돈이 모이는 지점은 " + ys + " 기운을 받을 때이고, 새는 지점은 " + c.strong_ko + " 기운이 넘칠 때입니다. " +
        vary(c, "money", [
          "수입의 일부를 자동으로 다른 통장에 묶어 두면 손이 먼저 나가는 걸 막을 수 있습니다.",
          "큰 지출은 하루를 두고 다시 보는 규칙만으로도 새는 돈이 눈에 띄게 줄어듭니다.",
          "사람을 통한 지출(대접, 선물, 보증)이 이 사주의 숨은 지출처입니다. 선을 정해 두세요."
        ])
    ]]);
    S.push(["인간관계와 귀인운", [
      dp.relation,
      "사람복은 있는 편이지만, 조심할 지점은 " + vary(c, "rel", [
        "말이 앞서 상대를 상처 입히는 순간",
        "서운함을 쌓아 두었다가 한꺼번에 터뜨리는 순간",
        "관계의 주도권을 쥐려는 순간"
      ]) + "입니다.",
      "귀인은 " + ys + "·" + hs + " 기운이 있는 사람, 즉 " + ELEM[sy.yongsin].trait +
        "의 결이 있고 성격이 차분하며 말수를 아끼는 사람에게서 옵니다. " +
        ((sy.band === "weak" || sy.band === "mid_weak") ? "그런 사람을 사귈 때 먼저 손을 내밀어 주세요." : "그런 사람의 조언을 들을 때 한 번 더 새겨 들으면 큰 손실을 막습니다.")
    ]]);
    S.push(["연애운", [
      dp.love,
      "일간이 " + dp.name + "인 사람은 그만큼 상대의 마음을 사로잡는 매력이 있습니다. 연애에서 반복되는 실수는 " +
        vary(c, "love", [
          "상대가 말하지 않은 것까지 알아주길 바라는 기대",
          "마음이 식기 전에 상대를 너무 빨리 재단해 버리는 습관",
          "괜찮다고 말해 놓고 속으로 점수를 빼는 태도"
        ]) + "입니다. 이 부분만 달라져도 인연의 질이 달라집니다.",
      "잘 맞는 인연은 " + ys + " 기운을 가진 사람에게서 옵니다."
    ]]);
    S.push(["결혼운과 배우자운", [
      "배우자궁에 해당하는 일지가 " + BRANCHES[c.day_branch] + "(" + ELEMS[BRANCH_ELEM[c.day_branch]] + ")입니다. " +
        vary(c, "marry", [
          "배우자는 나와 성격이 비슷한 사람보다 부족한 기운을 채워 주는 사람일 때 관계가 오래갑니다.",
          "혼인 후에는 삶의 리듬이 비슷한 사람과 잘 맞습니다. 사랑의 감정보다 생활 방식이 결혼의 성패를 좌우합니다.",
          "늦게 결혼할수록 상대를 보는 눈이 깊어지는 사주입니다. 조급한 결정은 서두르지 않는 게 좋습니다."
        ]),
      _spouse_text(c)
    ]]);
    S.push(["오행과 체질·건강운", [
      p_elements(c),
      "일간 " + dp.name + "에 해당하는 " + ep.ko + " 기운의 장기인 " + ep.organ + " 계통을 특히 살펴야 합니다." +
        (sy.weakest !== c.day_elem ? (" 원국에서 " + c.weak_ko + " 기운도 얇아 " + ELEM[sy.weakest].organ + " 계통이 함께 약해질 수 있습니다.") : ""),
      dp.health + " " + ep.habit + "이 체질 관리에 도움이 됩니다."
    ]]);
    S.push(["올해의 흐름 — " + s_now.year + "년 " + s_now.ko + "년 (" + s_prev.year + "년 " + s_prev.ko + "년 비교)", [
      p_seun(c, s_now),
      p_compare(c),
      "올해 안에서 기운이 열리는 달은 " + mlist(good) + "이고, 힘을 빼고 조심할 달은 " + mlist(bad) + "입니다. " +
        vary(c, "year_adv", [
          "중요한 결정은 기운이 열리는 달에 미루고, 조심할 달에는 새 계약이나 큰 지출을 피하세요.",
          "기회가 오는 달에는 먼저 움직이고, 주의할 달에는 확인 절차를 하나 더 두면 실수가 줄어듭니다.",
          "열리는 달의 흐름을 타고 주의할 달에 무리한 확장을 하면 애써 쌓은 것을 잃기 쉽습니다."
        ]),
      "이어서 " + p_seun(c, s_next, false) + " " + GOD_YEAR_TEXT[s_next.god_stem]
    ]]);
    S.push(["대운과 인생의 전체 흐름", [
      p_daewoon(c),
      _next_daewoon_text(c),
      "10년 단위로 운의 색이 바뀌므로, 대운이 바뀌는 해에는 이사·직업 변화 같은 큰 전환을 한 번에 몰아 하지 말고 한두 해에 나눠 진행하는 편이 안전합니다."
    ]]);
    S.push(["용신 분석과 필요한 기운", [
      p_yongsin(c),
      ys + " 기운을 현실에서 어떻게 쓰느냐가 개운의 핵심입니다. " + vary(c, "ys_use", [
        "그 기운에 해당하는 일을 직업이나 취미로 곁에 두고, 그 기운이 강한 사람을 가까이 두세요.",
        "그 기운이 들어오는 달과 계절에 중요한 일을 배치하면 같은 노력으로도 결과가 달라집니다.",
        "그 기운에 맞는 생활 습관을 매일 10분씩 몸에 익히는 것이 가장 값싼 개운법입니다."
      ])
    ]]);
    S.push(["조심해야 할 시기와 선택", [
      c.strong_ko + " 기운이 넘치거나 " + ys + " 기운이 약해지는 달에는 평소보다 신중해야 합니다. 특히 " + mlist(bad.slice(0, 2)) +
        "에는 큰돈이 드는 결정, 보증, 동업, 말로 승부하는 협상을 한 박자 미루는 게 좋습니다.",
      vary(c, "caution", [
        "이 시기에 무리한 확장을 하면 손실이 쌓입니다. 결정은 한 번 더 확인하고 문서로 남기세요.",
        "이 시기에는 감정이 앞서는 판단이 실수로 이어지기 쉽습니다. 잠을 충분히 자고 결정하세요.",
        "이 시기에는 사람 사이의 말다툼과 계약의 문구가 문제가 되기 쉽습니다. 말은 짧게, 계약은 길게 검토하세요."
      ])
    ]]);
    S.push(["개운법과 인생 방향", [
      c.call + "의 오행 " + ys + " 기운을 채우는 방법입니다: " + ELEM[sy.yongsin].direction + " 자리, " +
        ELEM[sy.yongsin].colors + " 계열, 숫자 " + ELEM[sy.yongsin].numbers + ". " + ELEM[sy.yongsin].habit + ".",
      "인생의 방향은 " + dp.keyword + " 기운을 살리고 " + c.ys_god + " 기운을 키우는 쪽입니다. 이 사람에게 운은 크게 벌이는 순간보다 " +
        vary(c, "life", [
          "꾸준히 준비하다가 기회가 오면 과감하게 잡는",
          "사람과 환경을 바르게 골라 그 안에서 실력을 쌓는",
          "한 분야를 깊게 파서 대체하기 어려운 사람이 되는"
        ]) + " 때 열립니다."
    ]]);
    S.push(["종합 총평", [
      c.call + "의 사주는 " + dp.name + " 일간에 강약은 " + sy.label + "이며, 용신은 " + ys + "입니다. 강점은 분명하지만 " +
        dp.weakness + " 그 차이를 메우는 선택이 앞으로의 운을 좌우합니다.",
      s_prev.year + "년 " + s_prev.ko + "년의 흐름과 비교해 " + s_now.year + "년 " + s_now.ko + "년에는 " + ys + " 기운이 열리는 달에 한 걸음씩 움직이세요."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 신년운세 ═══════════════════════════ */

  function _year_keyword(c, s) {
    var k1 = TEN_GOD[s.god_stem].keyword.split("·")[0];
    var k2 = TEN_GOD[s.god_branch].keyword.split("·")[0];
    if (k1 === k2) {
      k2 = GOD_GROUP[s.god_branch] && ({ "비겁": "자립", "식상": "표현", "재성": "수확", "관성": "책임", "인성": "배움" })[GOD_GROUP[s.god_branch]];
    }
    return [k1, k2];
  }

  function _year_sentence(c, s) {
    var g = GOD_GROUP[s.god_stem];
    var map = {
      "비겁": "스스로 결정하고 책임지는 일이 늘어나는 해",
      "식상": "재능을 꺼내 결과물로 보여 주는 해",
      "재성": "수입과 성과를 현실로 정리하는 해",
      "관성": "책임과 자리가 커지며 명예가 오르는 해",
      "인성": "배움과 회복, 문서운이 살아나는 해"
    };
    return map[g] || "흐름이 바뀌는 해";
  }

  function _month_block(ms) {
    var lines = [];
    var short = {
      "비견": "혼자 결정할 일이 늘고 동료와의 경쟁이 붙습니다. 재정 거래는 문서로 남기세요.",
      "겁재": "지출과 승부욕이 함께 커집니다. 큰 지출과 보증은 피하는 달입니다.",
      "식신": "재능과 결과물이 인정받아 수입으로 이어지기 쉬운 달입니다.",
      "상관": "아이디어는 좋지만 말에서 마찰이 생기기 쉽습니다. 윗사람과의 언행을 다듬으세요.",
      "편재": "활동 범위와 인연이 넓어지고 돈이 드나드는 일이 많아집니다.",
      "정재": "꾸준히 쌓는 일이 결실을 맺습니다. 저축과 계약에 유리한 달입니다.",
      "편관": "책임과 압박이 커지지만 그만큼 성과와 권한이 따라옵니다. 건강을 함께 챙기세요.",
      "정관": "공적인 절차, 시험, 승진, 계약이 잘 맞는 달입니다.",
      "편인": "새로운 공부나 기술에 눈뜨지만 생각이 많아지기 쉬운 달입니다.",
      "정인": "배움과 문서운이 살아나고 주변의 도움을 받기 좋은 달입니다."
    };
    for (var i = 0; i < ms.length; i++) {
      var m = ms[i];
      lines.push(m.month + "월 " + m.pillar + "(" + m.ko + ") · " + m.god + " · " + m.tag + " — " + short[m.god]);
    }
    return lines.join("\n");
  }

  function b_sinnyeon(c) {
    var s = c.seun_target;
    var s_prev = c.seun_prev;
    var yr = s.year;
    var sy = c.strength;
    var dp = c.day_p;
    var ms = c.months_target;
    var gb = good_bad_months(ms);
    var good = gb[0], bad = gb[1];
    var first_half = ms.filter(function (m) { return m.month <= 6; });
    var second_half = ms.filter(function (m) { return m.month >= 7; });
    var gb1 = first_half.length ? good_bad_months(first_half) : [good, bad];
    var gb2 = second_half.length ? good_bad_months(second_half) : [good, bad];
    var g1 = gb1[0], b1 = gb1[1], g2 = gb2[0], b2 = gb2[1];
    var S = [];

    S.push([yr + "년 " + s.ko + "년 신년 총운 (" + s_prev.year + "년 " + s_prev.ko + "년 비교)", [
      p_seun(c, s),
      "한 줄로 정리하면 " + yr + "년은 " + s.ko + " 기운이 들어와 " + GOD_GROUP_YEAR[GOD_GROUP[s.god_stem]] + " 쪽으로 삶의 무게가 옮겨 가는 해입니다. " +
        vary(c, "ny_open", [
          "2026년까지 미뤄 둔 일을 정리하고, 새로 시작할 일은 하나만 골라 집중하는 게 좋습니다.",
          "여러 일을 동시에 벌이기보다 중요한 한두 가지에 힘을 모으면 결과가 남습니다.",
          "변화가 먼저 오고 마음이 뒤따라오는 해라, 처음의 어색함을 견디면 흐름이 열립니다."
        ])
    ]]);
    S.push([s_prev.year + "년 " + s_prev.ko + "년 돌아보기 — " + yr + "년과의 비교", [
      p_compare(c),
      p_month_compare(c)
    ]]);
    var kw = _year_keyword(c, s);
    S.push([yr + "년의 핵심 키워드", [
      yr + "년의 키워드는 '" + kw[0] + "'" + (has_batchim(kw[0]) ? "과" : "와") + " '" + kw[1] + "'입니다. " +
        s.god_stem + " 기운이 천간에, " + s.god_branch + " 기운이 지지에 들어와 '" + kw[0] + "'와 '" + kw[1] + "' 두 축이 한 해의 뼈대를 이룹니다.",
      vary(c, "ny_kw", [
        "새로 시작하는 일은 '" + kw[0] + "'에 맞는지, 사람을 고를 때는 '" + kw[1] + "'" + (has_batchim(kw[1]) ? "을" : "를") + " 주는 사람인지 보면 판단이 빨라집니다.",
        "큰 결정 앞에서 '" + kw[0] + "'" + (has_batchim(kw[0]) ? "과" : "와") + " '" + kw[1] + "' 중 어느 쪽이 지금 내게 더 필요한지 따져 보는 것만으로 실수가 줄어듭니다.",
        "기회가 왔을 때 '" + kw[0] + "'의 기준으로 걸러내고 '" + kw[1] + "'의 태도로 밀고 나가면 됩니다."
      ]) + " 이 키워드를 기준으로 선택을 점검해 보세요."
    ]]);
    S.push(["직업운과 직장생활", [
      dp.work + " " + yr + "년 직장운은 " + s.god_stem + " 기운이 이끕니다.",
      (p_god_group(c, GOD_GROUP[s.god_stem], "work") || TEN_GOD[s.god_stem].work) + " " +
        vary(c, "ny_work", [
          "직장 안에서 존재감을 드러내되, 동료의 몫을 빼앗는 식으로 비치지 않게 조심하세요.",
          "새로운 업무를 맡게 되면 처음 석 달을 버티는 게 관건입니다. 기록을 남기며 익히세요.",
          "상사와의 소통에서 말투 하나가 평가를 가릅니다. 결과로 말하고 과정은 짧게 보고하세요."
        ])
    ]]);
    S.push(["이직·사업운과 새로운 기회", [
      yr + "년 이직운은 " + s.ko + " 기운이 들어오는 " + mlist(good.slice(0, 3)) + "에 변화가 생기기 쉽습니다. " +
        ((GOD_GROUP[s.god_stem] === "인성" || GOD_GROUP[s.god_stem] === "관성")
          ? "지금 다니는 곳에 머무는 것이 유리한 해라면 실력과 자격을 쌓으며 때를 기다리세요."
          : "새로운 자리가 눈에 들어오면 조건을 서류로 확인한 뒤 움직이세요."),
      "사업·독립은 " + s.god_stem + " 기운을 봐야 합니다. " + vary(c, "ny_biz", [
        "준비되지 않은 상태에서 서두르면 자금이 먼저 마릅니다. 최소 6개월치 생활비를 따로 두고 결정하세요.",
        "동업이나 공동 투자는 구두 약속을 남기지 말고 반드시 문서로 정리하세요.",
        "혼자 하기보다 믿을 수 있는 한 사람과 역할을 나누는 것이 성공 확률을 높입니다."
      ])
    ]]);
    S.push(["재물운", [
      yr + "년 재물운은 " + s.god_stem + " 기운으로 설명됩니다. " + GOD_YEAR_TEXT[s.god_stem],
      "수입이 들어오는 달은 " + mlist(good.slice(0, 3)) + "이고, 지출이 새기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다. " +
        "들어오는 달에 큰 지출을 겹치지 말고, 주의할 달에는 카드 사용 내역을 한 번씩 확인하세요.",
      yr + "년은 " + c.ys_ko + " 기운을 키우는 지출, 즉 배움·건강·도구에 대한 투자가 오히려 남는 돈이 됩니다."
    ]]);
    S.push(["연애운과 새로운 인연운", [
      yr + "년 연애운은 " + s.god_stem + "·" + s.god_branch + " 기운이 들어오며 움직입니다. " + vary(c, "ny_love", [
        "새 인연은 일터나 배움의 자리, 오랜 지인이 소개하는 경로로 들어오기 쉽습니다.",
        "인연은 갑작스러운 모임보다 익숙한 사람과의 재회 또는 오래 알던 사람에게서 생깁니다.",
        "새로운 사람보다 지금 곁에 있는 사람과의 관계가 다시 깊어지는 해입니다."
      ]),
      "이 사주에서 인연운이 열리는 달은 " + mlist(good.slice(0, 2)) + "이고, 감정 기복이 커지기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다.",
      dp.love
    ]]);
    S.push(["결혼·가족운", [
      yr + "년은 " + s.ko + " 기운이 들어와 " +
        ((GOD_GROUP[s.god_stem] === "관성" || GOD_GROUP[s.god_stem] === "재성")
          ? "혼인·약속·동거 같은 공적인 결정이 구체화되기 쉽고,"
          : "부모·형제와의 일이 수면 위로 올라오고,") + " 가족 안에서 역할과 책임이 다시 정리되는 해입니다.",
      vary(c, "ny_fam", [
        "형제·자매와의 재산 문제는 서운함을 말로 꺼내야 커지지 않습니다.",
        "부모님 건강이나 집안의 큰 결정에 관여할 일이 생기면, 한 사람이 다 떠안지 말고 역할을 나누세요.",
        "배우자·연인과의 생활 리듬을 다시 맞추는 대화가 필요한 해입니다."
      ]) + " 가족 안에서는 돈과 집안일의 분담을 문서가 아니어도 말로라도 정해 두면 다툼이 줄어듭니다."
    ]]);
    S.push(["인간관계와 귀인운", [
      yr + "년 사람복은 " + mlist(good.slice(0, 2)) + " 기운이 들어오는 달에 특히 열립니다. " + vary(c, "ny_rel", [
        "오래된 인연보다 새로 만나는 사람 중에 귀인이 있을 수 있으니 낯선 자리를 피하지 마세요.",
        "윗사람의 소개나 추천으로 중요한 인연이 들어오니, 평소 신뢰가 어느 사람이 있는지 돌아보세요.",
        "동료·친구와의 금전 거래는 이 해에 특히 조심해야 합니다."
      ]),
      dp.relation + " " + TEN_GOD[s.god_stem].care
    ]]);
    S.push(["건강운", [
      yr + "년 건강은 " + c.ys_ko + " 기운이 " +
        ((c.ys === s.elem_stem || c.ys === s.elem_branch) ? "들어와 회복을 돕는" : "얇아져 관리를 필요로 하는") + " 해입니다.",
      c.strong_ko + " 기운이 두터우니 몸에서는 " + ELEM[sy.strongest].organ + " 계통이 먼저 신호를 보냅니다. " + dp.health,
      vary(c, "ny_health", [
        "수면 시간을 정해 두고, 주말에 몸을 풀어 주는 시간을 일정처럼 넣으세요.",
        "검진이나 치과처럼 미뤄 둔 일을 이 해에 끝내 두면 다음 해가 편합니다.",
        "스트레스가 쌓이면 소화기와 어깨에 먼저 옵니다. 식사 시간을 일정하게 지키는 것부터 시작하세요."
      ])
    ]]);
    S.push(["이동·문서·시험운", [
      yr + "년 이동운은 " + s.ko + "년 기운을 받아 " + vary(c, "ny_move", [
        "이사·출장·이직처럼 자리를 옮기는 일이 자연스럽게 생기는 해입니다.",
        "먼 곳보다 가까운 곳에서 자리를 조금씩 옮기는 움직임이 유리합니다.",
        "계약서·증명서처럼 문서가 오가는 일이 늘어나니 보관과 기한을 꼼꼼히 챙기세요."
      ]),
      "시험·면접운은 " + c.ys_ko + " 기운을 타는 달(" + mlist(good.slice(0, 2)) + ")이 유리합니다. 면접에서는 " +
        ((sy.band === "weak" || sy.band === "mid_weak") ? "준비한 것을 그대로 담백하게 보여 주는 게" : "강점을 구체적인 사례로 보여 주는 게") + " 좋습니다."
    ]]);
    S.push(["상반기와 하반기 흐름", [
      "상반기(1~6월)는 " + mlist(g1.slice(0, 3)) + "에 기회가 몰리고 " + mlist(b1.slice(0, 2)) + "에 주의가 필요합니다.",
      "하반기(7~12월)는 " + mlist(g2.slice(0, 2)) + "에 흐름이 열리고 " + mlist(b2.slice(0, 2)) + "에 마찰이 생기기 쉽습니다. 상반기에 벌인 일을 하반기에 매듭짓는 그림이 이상적입니다.",
      vary(c, "ny_half", [
        "상반기에는 관계를 넓히고 하반기에는 수익과 성과로 정리하세요.",
        "상반기는 준비와 계획, 하반기는 실행과 결실의 흐름입니다.",
        "상반기에 결정한 일은 하반기에 빛을 보지 못할 수 있으니, 서두르지 말고 증거를 모으세요."
      ])
    ]]);
    S.push([yr + "년 1월~12월 월별 운세 (" + s_prev.year + "년 비교)", [_month_block(ms), p_month_compare(c)]]);
    S.push(["기회가 들어오는 시기와 주의할 시기", [
      "기회가 들어오는 달은 " + mlist(good.slice(0, 4)) + "입니다. 중요한 결정, 면접, 계약, 제안은 이 달들에 배치하는 게 유리합니다.",
      "주의할 달은 " + mlist(bad.slice(0, 4)) + "입니다. 이 달들에는 큰 지출, 보증, 말로 하는 약속, 감정적인 결정을 피하고 확인 절차를 하나 더 두세요."
    ]]);
    S.push([yr + "년 개운 방향 (" + s_prev.year + "년 비교)", [
      yr + "년은 " + c.ys_ko + " 기운을 채우는 쪽으로 생활을 기울이세요: " + ELEM[c.ys].direction + " 방향, " +
        ELEM[c.ys].colors + " 계열, 숫자 " + ELEM[c.ys].numbers + ", " + ELEM[c.ys].habit + ".",
      "그리고 " + c.strong_ko + " 기운을 덜어내야 할 때가 오면 " + c.strong_ko + " 기운이 과해지지 않도록 의식적으로 줄이세요. " +
        vary(c, "ny_gaewoon", [
          "사람을 만날 때도, 돈을 쓸 때도 '이것이 내게 필요한 기운인가'를 한 번 묻는 습관이 해 전체의 운을 바꿉니다.",
          "큰 결정 앞에서 용신의 기운이 드는 사람과 한 번 이야기해 보는 것만으로도 판단이 달라집니다.",
          yr + "년에 시작하는 습관 하나를 " + c.ys_ko + " 기운에 맞추면 1년 뒤 몸과 마음이 달라져 있습니다."
        ])
    ]]);
    S.push(["종합 총평", [
      yr + "년 " + s.ko + "년은 " + c.call + "의 사주에 " + s.ko + " 기운이 들어와 " + _year_sentence(c, s) + "입니다. " +
        "열리는 달에 한 걸음씩 움직이고, 조심할 달에 속도를 늦추면 " + s_prev.year + "년보다 나은 결실을 거둘 수 있습니다.",
      year_compare_text(c)
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 궁합 계열 공통 ═══════════════════════════ */

  function _partner(c) { return c.partner || null; }

  /** 상대 문장용 호칭 */
  function _pfamily(c, s) {
    var p = _partner(c);
    if (!p) return "";
    return p.name ? (p.name + " 님") : "상대방";
  }

  function p_partner_chart(c) {
    var p = _partner(c);
    var ch = "";
    if (p.hour_known) ch = " " + p.hour_label + "에 태어나";
    var pp = p.pillars;
    return _pfamily(c, p) + "의 사주는 " +
      (STEMS[pp.year.stem] + BRANCHES[pp.year.branch]) + "년 " +
      (STEMS[pp.month.stem] + BRANCHES[pp.month.branch]) + "월 " +
      (STEMS[pp.day.stem] + BRANCHES[pp.day.branch]) + "일" + ch + ", 일간은 " +
      DAY_STEM[p.day_stem].name + "(" + DAY_STEM[p.day_stem].hanja + ") " + DAY_STEM[p.day_stem].image +
      " 일주이고 월지는 " + (BRANCH_KO[p.month_branch] + "월") + "입니다.";
  }

  function p_compat_core(c) {
    var cp = c.compat;
    var d = cp.detail;
    var rel = d.day_branch[0];
    var p = _partner(c);
    return "궁합 점수는 100점 만점에 " + cp.score + "점으로 '" + cp.band + "'입니다. 일간의 관계는 " + d.day_relation +
      "이고, 상대를 보는 십성은 " + d.god_to_partner + ", 상대가 나를 보는 십성은 " + d.god_to_me + "입니다. " +
      "배우자궁에 해당하는 두 사람의 일지(" + J(BRANCHES[c.day_branch], "과와") + " " + BRANCHES[p.day_branch] + ")는 " +
      rel.name + " — " + rel.desc;
  }

  function p_compat_elements(c) {
    var cp = c.compat;
    return "오행 보완을 보면 " + cp.detail.element.map(function (n) { return n + "."; }).join(" ") + " " + cp.detail.balance + ".";
  }

  function p_compat_advice(c) {
    var cp = c.compat;
    var rel = cp.detail.day_branch[0];
    if (rel.type === "충" || rel.type === "형" || rel.type === "해" || rel.type === "파") {
      return "일지에 " + rel.name + "가 있어 끌림만큼 부딪힘이 잦습니다. 화가 났을 때 바로 말하지 말고 하루를 두고 이야기하는 규칙을 두면 " +
        rel.name + "가 오히려 관계를 단단하게 만듭니다.";
    }
    if (rel.type === "육합") {
      return "일지가 육합으로 묶여 정서적 유대가 강합니다. 다만 너무 붙어 있으면 서로의 공간을 잃기 쉬우니 각자의 시간을 존중하세요.";
    }
    if (rel.type === "삼합") {
      return "일지가 같은 삼합 무리에 속해 서로를 자연스럽게 이해합니다. 함께 목표를 두고 움직일 때 관계가 깊어집니다.";
    }
    return "일지에 특별한 합·충이 없어 관계의 온도는 두 사람이 만드는 대화와 생활 습관에 달려 있습니다. 작은 약속을 지키는 것이 오래가는 비결입니다.";
  }

  function p_partner_seun(c) {
    var p = _partner(c);
    var s1 = ("seun_target" in c) ? c.seun_target : c.seun_now;
    var s2 = (s1.year === c.seun_year_now) ? p.seun_now : p.seun_next;
    return s1.year + "년 기준으로 본인에게는 " + s1.pillar + "(" + s1.ko + ") 기운이, 상대에게는 " + s2.pillar + "(" + s2.ko + ") 기운이 들어옵니다. " +
      "본인은 " + GOD_GROUP[s1.god_stem] + " 기운의 해이고 상대는 " + GOD_GROUP[s2.god_stem] + " 기운의 해라, " +
      vary(c, "ps", [
        "두 사람의 속도가 다를 수 있는 해입니다. 먼저 상대의 상황을 물어보고 계획을 맞추세요.",
        "변화가 함께 오는 해라, 서로의 결정을 지지해 주면 관계가 한 단계 깊어집니다.",
        "각자 바쁜 해이니 만남의 횟수보다 만났을 때의 질을 높이는 게 좋습니다."
      ]);
  }

  /* ═══════════════════════════ 연인궁합 ═══════════════════════════ */

  function b_gunghap(c) {
    var p = _partner(c);
    var cp = c.compat;
    var d = cp.detail;
    var dp = c.day_p, pp = DAY_STEM[p.day_stem];
    var ep = c.elem_p, epp = ELEM[p.day_elem];
    var S = [];
    S.push(["두 사람의 사주 원국과 오행 궁합", [
      p_chart(c), p_partner_chart(c), p_compat_core(c), p_compat_elements(c)
    ]]);
    S.push(["타고난 성향 비교", [
      "본인은 " + dp.name + " 일간으로 " + dp.core + " 상대는 " + pp.name + " 일간으로 " + pp.core,
      "강점을 나란히 보면 본인은 " + dp.strength + " 상대는 " + pp.strength,
      "약점은 본인이 " + dp.weakness + " 상대는 " + pp.weakness + " 이 차이를 알면 서로에게 기대하는 바가 달라져 오해가 줄어듭니다."
    ]]);
    S.push(["서로 끌리는 이유와 인연의 특징", [
      "일간의 관계는 " + d.day_relation + "이고, 상대를 보는 십성은 " + d.god_to_partner + "입니다. 상대에게서 " +
        TEN_GOD[d.god_to_partner].keyword + " 기운을 느낀다는 뜻이지요. " + TEN_GOD[d.god_to_partner].trait,
      "반대로 상대는 본인에게 " + d.god_to_me + " 기운을 봅니다. " + TEN_GOD[d.god_to_me].trait,
      vary(c, "gunghap_pull", [
        " 처음에는 서로 다른 점이 신선하게 느껴지지만, 오래 볼수록 그 다름을 이해하는 노력이 관계의 질을 결정합니다.",
        " 처음의 끌림은 서로에게 없는 기운에 대한 본능적인 반응입니다. 시간이 지나도 그 매력이 유지되려면 대화가 필요합니다.",
        " 한쪽이 일방적으로 맞춰 주는 관계가 되지 않도록, 주고받는 비율을 두 사람이 함께 살펴야 합니다."
      ])
    ]]);
    S.push(["연애 성향과 애정 표현 궁합", [
      "본인은 " + dp.love + " 상대는 " + pp.love,
      "표현 방식을 보면 본인은 " + TEN_GOD[d.god_to_partner].love + " 상대는 " + TEN_GOD[d.god_to_me].love +
        " 같은 마음이라도 표현의 온도와 속도가 다릅니다. " + vary(c, "gunghap_love", [
          "상대가 표현하지 않는다고 마음이 식은 게 아니라는 걸 기억하세요. 반대로 본인의 표현이 과하다고 느낄 수도 있습니다.",
          "좋아하는 표현을 서로의 언어로 바꿔 주세요. 본인은 행동으로, 상대는 말로 확인하고 싶어 할 수 있습니다.",
          "서운한 것을 말하기 전에 '미안해하지 않아도 되는 방식'으로 말하자는 약속을 정해 두면 도움이 됩니다."
        ])
    ]]);
    S.push(["대화 방식과 감정적 궁합", [
      ELEMS[c.day_elem] + " 기운과 " + ELEMS[p.day_elem] + " 기운이 만나 대화의 리듬이 만들어집니다.",
      vary(c, "gunghap_talk", [
        "본인은 결론부터 말하는 편이고 상대는 과정을 설명하고 싶어 하는 편이라, 서로 말이 잘리기 쉽습니다. 끝까지 듣는 30초가 관계를 바꿉니다.",
        "감정이 상했을 때 본인은 말로 풀려 하고 상대는 시간을 두고 정리하려 합니다. 그 차이를 알면 서운함이 오래가지 않습니다.",
        "논리로 이기려는 순간 상대의 마음은 멀어집니다. 맞고 틀림보다 '그때 어땠어?'를 먼저 물어보세요."
      ])
    ]]);
    S.push(["갈등이 생기는 원인", [
      "두 사람의 일지 관계가 " + d.day_branch[0].name + "인 데다, 기운의 세기는 각각 " + c.strength.label + ", " +
        p.strength.label + "입니다. " + d.balance + ".",
      "갈등의 씨앗은 " + vary(c, "gunghap_conf", [
        "서로 바라는 방식이 다르다는 사실을 말하지 않은 채 상대가 알아주기를 바라는 데 있습니다.",
        "가까운 사이라는 이유로 예의를 빼는 순간입니다. 고맙다는 말 한마디를 아끼지 마세요.",
        "돈과 시간을 쓰는 방식의 차이입니다. 큰 지출은 미리 상의하는 규칙 하나면 충분합니다."
      ]) + " 이 부분을 미리 알고 있으면 같은 실수를 반복하지 않습니다."
    ]]);
    S.push(["서로 부족한 부분과 보완 관계", [
      "본인에게 얇은 기운은 " + (c.strength.lacking.map(function (e) { return ELEMS[e]; }).join(", ") || "없음(고른 편)") +
        "이고 상대에게 얇은 기운은 " + (p.strength.lacking.map(function (e) { return ELEMS[e]; }).join(", ") || "없음(고른 편)") +
        "입니다. " + d.element[0] + ".",
      "서로의 강점을 빌려 주는 관계가 되면 두 사람 모두 혼자일 때보다 좋아집니다. " + vary(c, "gunghap_fill", [
        "본인이 상대의 결정을 도와주고, 상대는 본인의 일상과 감정을 챙기는 식으로 역할을 나눠 보세요.",
        "부족한 기운은 서로에게서 배우면 됩니다. 상대의 방식이 답답해 보여도 한 번 따라 해 보세요.",
        "본인이 버거워할 때 상대에게 도움을 요청하는 것부터 시작하면 보완의 고리가 만들어집니다."
      ])
    ]]);
    S.push(["재물관과 현실생활 궁합", [
      dp.money + " 상대는 " + pp.money,
      "생활비를 누가 어디에 쓰는지, 저축 목표를 얼마로 둘지 처음부터 정해 두면 다툼이 크게 줄어듭니다. " + vary(c, "gunghap_money", [
        "공동 통장과 개인 통장을 분리하는 방식이 두 사람에게 잘 맞습니다.",
        "큰 지출은 일정 금액 이상이면 서로 확인하는 규칙을 정해 두세요.",
        "월말에 짧게라도 수입·지출을 함께 보는 시간을 가지면 오해가 줄어듭니다."
      ])
    ]]);
    S.push(["결혼생활과 부부 궁합", [
      "일지 관계가 " + d.day_branch[0].name + "이고 궁합 점수가 " + cp.score + "점인 만큼, 결혼 후에는 " +
        (cp.score < 70 ? "서로 다름을 조율하는 노력이 결혼의 질을 좌우합니다." : "기본 궁합이 좋아 함께 사는 생활이 안정적으로 자리 잡습니다."),
      p_compat_advice(c)
    ]]);
    S.push(["가족관계와 생활방식 궁합", [
      "결혼은 두 사람만의 문제가 아니라 두 가족의 생활 방식이 만나는 일입니다. " + vary(c, "gunghap_family", [
        "양가 부모님과의 거리 두기와 명절·생일 챙기는 방식을 미리 정해 두세요.",
        "집안일 분담과 휴일 보내는 방식이 다르면 서로의 기준을 먼저 들려주는 자리가 필요합니다.",
        "가족 문제는 한쪽이 대신 전달하기보다 두 사람이 함께 결정하는 방식이 안전합니다."
      ]),
      (c.strength.pct[c.strength.strongest] >= p.strength.pct[p.strength.strongest] ? c.strong_ko : ELEMS[p.strength.strongest]) +
        " 기운이 강한 쪽이 집안의 결정을 주도하는 경향이 있으니, 다른 한 사람의 의견도 반드시 한 번은 확인해 주세요."
    ]]);
    S.push(["이별수·위기 시기와 주의점", [
      "두 사람 사주에서 일지가 " + J(d.day_branch[0].name, "으로로") + " 만난 만큼 " +
        ((d.day_branch[0].type === "충" || d.day_branch[0].type === "형" || d.day_branch[0].type === "해" || d.day_branch[0].type === "파")
          ? "충·형의 작용이 있으면 시기마다 감정의 파고가 오기 쉬워, 그때의 말다툼이 관계를 해칠 수 있습니다."
          : "특별한 충이 없어 위기가 와도 대화로 풀릴 여지가 큽니다."),
      c.seun_now.year + "년에는 두 사람 모두 " + c.seun_now.ko + "·" + p.seun_now.ko + " 기운을 받아 " + vary(c, "gunghap_crisis", [
        "바쁨과 지침이 겹치며 감정이 예민해지기 쉽습니다. 큰 결정은 한 달을 두고 다시 보세요.",
        "주변의 간섭이나 직장 일이 관계에 영향을 줄 수 있습니다. 두 사람만의 시간을 의식적으로 두세요.",
        "서운함을 쌓아 두면 한꺼번에 터지기 쉬운 해입니다. 작은 불만이라도 그날 말로 꺼내세요."
      ])
    ]]);
    S.push(["대운·세운으로 보는 인연 흐름", [
      p_partner_seun(c),
      "본인의 현재 대운은 " + (c.dw_now ? c.dw_now.pillar : "대운 전") + ", 상대의 현재 대운은 " +
        (p.cur_daewoon ? p.cur_daewoon.pillar : "대운 전") + "입니다. " + vary(c, "gunghap_dw", [
          "두 사람이 같은 방향으로 성장하는 시기이면 결혼을 서두르지 않아도 관계가 자연스럽게 깊어집니다.",
          "한 사람이 전환기를 지나고 있으면 그 사람의 결정을 지지해 주는 것이 관계에 큰 힘이 됩니다.",
          "대운이 바뀌는 해에는 생활 리듬이 흔들리기 쉬우니, 큰 결정은 안정된 뒤에 하세요."
        ])
    ]]);
    S.push(["관계를 오래 유지하기 위한 조언", [
      "이 궁합에서 오래 가는 비결은 " + vary(c, "gunghap_tip", [
        "상대의 다름을 고칠 점이 아니라 배울 점으로 보는 태도",
        "화가 났을 때 결론을 미루고, 기분이 가라앉은 뒤에 이야기하는 규칙",
        "고마운 일을 말로 표현하고, 서운한 일은 그날 안에 짧게 전하는 습관"
      ]) + "입니다.",
      "본인은 " + c.ys_ko + " 기운을, 상대는 " + ELEMS[p.strength.yongsin] + " 기운을 서로에게 채워 줄 수 있습니다. " +
        "서로의 용신 기운이 되는 활동을 같이 해 보세요. 여행, 운동, 배움처럼 두 사람이 함께하는 일이 관계의 기운을 키웁니다."
    ]]);
    S.push(["궁합 총평", [
      c.call + " " + J(_pfamily(c, p), "과와") + "의 궁합은 " + cp.score + "점, '" + cp.band + "'입니다. " + cp.summary + ".",
      "타고난 기운은 " + d.day_relation + "이고, 지금 관계를 지탱하는 힘은 두 사람이 함께 만드는 대화와 신뢰입니다. 서로의 속도를 맞춰 가면 이 궁합의 점수보다 더 나은 관계가 됩니다."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 결혼운 ═══════════════════════════ */

  function b_marriage(c) {
    var dp = c.day_p;
    var sy = c.strength;
    var s_target = c.seun_target;
    var ms = c.months_target;
    var gb = good_bad_months(ms);
    var good = gb[0], bad = gb[1];
    var spouse = _spouse_god(c);
    var S = [];

    S.push(["사주 원국과 배우자운의 기본 구조", [
      p_chart(c),
      "배우자궁은 일지(" + BRANCHES[c.day_branch] + ")이고, " + c.gender + " 사주의 배우자 기운은 " +
        (c.gender === "남성" ? "재성" : "관성") + "에 담깁니다. " +
        (spouse ? (spouse + "입니다. " + (Object.prototype.hasOwnProperty.call(SPOUSE_DESC, spouse) ? SPOUSE_DESC[spouse] : ""))
          : "원국에 배우자 기운이 뚜렷하게 드러나지 않아 인연이 늦게, 혹은 안정된 뒤에 들어오는 편입니다."),
      "일지 " + BRANCHES[c.day_branch] + "의 기운은 " + ELEMS[BRANCH_ELEM[c.day_branch]] + "이고, 이 자리가 안정될 때 결혼 생활도 안정됩니다."
    ]]);
    S.push(["타고난 연애 성향과 결혼관", [
      dp.love,
      vary(c, "marriage_view", [
        "결혼을 사랑의 연장이라기보다 삶의 동반자를 고르는 일로 보는 편이라, 조건과 감정을 함께 따지게 됩니다.",
        "결혼은 설렘이 아니라 생활을 함께 꾸리는 일이라고 생각하는 편이라, 현실적인 부분을 꼼꼼히 보게 됩니다.",
        "사랑이 식는 게 두려워 결혼을 서두르거나, 반대로 실망이 두려워 미루는 양쪽으로 흔들릴 수 있습니다."
      ])
    ]]);
    S.push(["배우자복과 결혼운", [
      "배우자복은 " + ((BRANCH_ELEM[c.day_branch] === c.ys || BRANCH_ELEM[c.day_branch] === c.hs)
        ? ("좋은 편입니다. 일지가 " + ELEMS[BRANCH_ELEM[c.day_branch]] + " 기운이라 배우자가 생활을 챙겨 주고 가정을 안정시키는 역할을 맡기 쉽습니다.")
        : ("있지만 노력이 필요한 편입니다. 일지에 " + ELEMS[BRANCH_ELEM[c.day_branch]] + " 기운이 들어와 배우자와 생활 방식에서 차이를 조율하는 과정이 꼭 필요합니다.")),
      spouse ? ("배우자 기운은 " + spouse + "입니다. " + (Object.prototype.hasOwnProperty.call(SPOUSE_DESC, spouse) ? SPOUSE_DESC[spouse] : ""))
        : "배우자 기운이 약하게 잡혀 있어 결혼 적령기를 놓치지 않도록 인연의 자리를 넓히는 게 좋습니다."
    ]]);
    S.push(["잘 맞는 배우자 유형", [
      "이 사주에 잘 맞는 배우자는 " + c.ys_ko + " 기운을 가진 사람입니다. " +
        ((sy.band === "strong" || sy.band === "mid_strong") ? "성격이 차분하고 말수를 아끼며, 생활 리듬이 규칙적인 사람입니다." : "생활력이 있고 듬직하게 받쳐 주는 사람입니다."),
      "반대로 " + c.strong_ko + " 기운이 강한 사람은 끌리기 쉽지만 오래 가면 부딪힐 수 있습니다. 서로의 주도권을 인정하는 사람이라면 괜찮습니다."
    ]]);
    S.push(["미래 배우자의 성격과 특징", [
      "배우자 자리인 일지 " + BRANCHES[c.day_branch] + "의 기운을 보면 " + vary(c, "spouse_job", [
        "직업은 안정적인 분야에 있거나, 사람을 상대하는 일에서 능력을 발휘하는 사람일 가능성이 큽니다.",
        "성격은 겉으로 조용하지만 속이 단단하고, 집안일과 재정을 꼼꼼히 챙기는 편입니다.",
        "사교성이 있으면서도 자기 자리를 지키는 사람이라, 대인관계에서 덕을 봅니다."
      ]),
      vary(c, "spouse_age", [
        "나이 차는 크게 중요하지 않지만, 이 사주는 동갑이나 1~3살 차이에서 인연이 오기 쉽습니다.",
        "2~4살 위 또는 아래에서 인연이 오기 쉽고, 나이보다 생활 방식이 비슷한 사람이 잘 맞습니다.",
        "나이 차보다 중요한 건 생활 리듬입니다. 새벽형·저녁형처럼 수면 시간이 비슷한 사람을 고르세요."
      ])
    ]]);
    S.push(["인연을 만나는 시기와 경로", [
      s_target.year + "년에는 " + s_target.pillar + "(" + s_target.ko + ") 기운이 들어와 인연의 문이 열리기 쉽습니다.",
      "만남의 경로는 " + vary(c, "meet_route", [
        "직장·거래처처럼 일을 통해 알게 되는 사람, 또는 지인의 소개로 시작되는 경우가 많습니다.",
        "배움의 자리(모임·강의·자격증)나 오랜 지인이 주선하는 자리에서 인연을 만나기 쉽습니다.",
        "우연한 모임보다는 반복해서 마주치는 환경에서 인연이 싹트기 쉽습니다."
      ]),
      "인연운이 열리는 달은 " + mlist(good.slice(0, 3)) + "입니다."
    ]]);
    S.push(["결혼운이 강해지는 시기", [
      s_target.year + "년 안에서는 " + mlist(good.slice(0, 3)) + "에 결혼·약속·상견례 같은 공적인 자리를 잡기에 유리합니다.",
      "대운으로 보면 현재 " + (c.dw_now ? c.dw_now.pillar : "대운 전") + " 대운 안에 있고, " + vary(c, "marry_when", [
        "그 다음 대운이 바뀌는 무렵에 생활이 큰 틀에서 정리되니, 그 전후 2~3년 안에 결혼을 계획하면 좋습니다.",
        "대운이 바뀌는 해에는 주거·직업과 결혼을 한꺼번에 올리지 말고, 한 해 간격을 두고 진행하는 게 안전합니다.",
        "대운의 흐름이 안정된 올해와 내년에 중요한 결정을 모아 두는 것이 유리합니다."
      ]),
      "특히 " + mlist(bad.slice(0, 2)) + "에는 큰 결정을 피하고, " + mlist(good.slice(0, 2)) + "에 중요한 만남을 잡으세요."
    ]]);
    S.push(["결혼 후 부부생활과 관계 변화", [
      "결혼을 하면 " + vary(c, "after_marry", [
        "연애 때와 달리 생활의 구체적인 부분(돈, 집안일, 양가)이 관계의 중심이 됩니다. 이때 서로의 기준을 말로 정해 두는 게 중요합니다.",
        "부부 관계는 한쪽이 맞춰 주는 방식보다 역할을 나누고 서로 확인하는 방식이 오래갑니다.",
        "결혼 초반 3년이 생활 리듬을 맞추는 시기입니다. 이때의 규칙이 평생의 습관이 됩니다."
      ]),
      c.ys_ko + " 기운이 강한 편이라 결혼 후에도 일과 자기 계발을 포기하지 않는 것이 관계에 오히려 도움이 됩니다."
    ]]);
    S.push(["부부 갈등 요소와 주의점", [
      "갈등이 생기기 쉬운 지점은 " + vary(c, "conflict_point", [
        "서운한 것을 말하지 않고 쌓아 두는 데 있습니다. 작은 불만을 그날 짧게 말하는 습관이 약입니다.",
        "바쁠 때 배우자의 말을 흘려듣는 순간입니다. 일을 멈추고 1분만 들어주는 것만으로 다툼이 줄어듭니다.",
        "결정권을 누가 쥐느냐 다투는 순간입니다. 사안별로 역할을 정해 두면 갈등이 줄어듭니다."
      ]),
      "이 사주에서 " + c.strong_ko + " 기운이 넘치면 고집이 세질 수 있으니, 그 달에는 감정을 가라앉히고 이야기하세요."
    ]]);
    S.push(["결혼 후 재물운과 생활운", [
      dp.money + " 결혼 후에는 " +
        ((sy.band === "strong" || sy.band === "mid_strong")
          ? "배우자와의 수입·지출을 함께 관리할 때 저축이 더 빨리 늘어납니다. 공동 목표(주택, 교육비 등)를 숫자로 정해 두세요."
          : "배우자의 안정된 수입과 본인의 지출 계획이 함께 가면 가계가 한결 단단해집니다."),
      "결혼 후 " + c.ys_ko + " 기운이 들어오는 해(대운·세운)에는 재산 형성이 잘됩니다."
    ]]);
    S.push(["자녀운과 가족운", [
      "자녀운은 " + (p_god_group(c, "식상", "trait") || "원국에 식상이 드러나지 않아 자녀 인연이 늦거나 적을 수 있지만, 그만큼 자녀와의 정이 깊어집니다.") +
        " 자녀는 부모에게 " + vary(c, "child", ["기쁨과 새로운 동기", "책임감과 성장의 계기", "밝은 활기"]) + " 기운을 불어넣어 주는 존재가 됩니다.",
      "가족 전체로 보면 " + vary(c, "family", [
        "부모님과의 관계에서 받은 습관이 결혼 생활에 그대로 나타나기 쉽습니다. 좋은 습관은 이어가고 다른 부분은 새로 만들어 가세요.",
        "가족 행사와 명절의 역할 분담을 미리 정해 두면 갈등이 줄어듭니다.",
        "양가 부모님과의 거리와 챙김의 정도를 배우자와 먼저 합의해 두는 것이 좋습니다."
      ])
    ]]);
    S.push(["행복한 결혼을 위한 종합 조언", [
      dp.keyword + " 기운을 가진 사람은 관계에서도 주도권을 잡으려 하기 쉽습니다. 결혼의 성패는 상대를 고르는 눈보다, 고른 뒤에 함께 만들어 가는 노력에 달려 있습니다. " + vary(c, "marry_advice", [
        "배우자에게 먼저 양보하고 먼저 표현하는 연습이 행복한 가정을 만듭니다.",
        "돈과 시간을 함께 쓰는 규칙을 결혼 전에 정해 두면 갈등이 크게 줄어듭니다.",
        "사랑을 확인받으려 하기보다 상대의 좋은 점을 말로 표현하는 태도가 관계를 오래 가게 합니다."
      ]),
      c.seun_now.year + "년과 " + c.seun_next.year + "년의 열리는 달(" + mlist(good.slice(0, 2)) + ")에 중요한 결정을 모아 두세요."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 연애운 ═══════════════════════════ */

  function b_love(c) {
    var dp = c.day_p;
    var s_now = c.seun_now, s_next = c.seun_next;
    var ms = c.months_now;
    var gb = good_bad_months(ms);
    var good = gb[0], bad = gb[1];
    var S = [];
    S.push(["타고난 연애 성향", [
      dp.love,
      "일간이 " + dp.name + "인 사람은 사랑에 있어서 " + vary(c, "love_style", [
        "상대에게 맞춰 주는 편이지만, 한 번 마음이 식으면 돌아보지 않는 면이 있습니다.",
        "감정이 깊어질수록 표현이 서툴러지는 편이라, 속마음을 말보다 행동으로 보여 주려 합니다.",
        "끌리는 사람에게는 확실하게 대시하는 편이고, 마음이 없으면 선을 분명히 긋습니다."
      ])
    ]]);
    S.push(["이성에게 보이는 매력과 이미지", [
      c.day_elem_ko + " 기운이 주는 첫인상은 " + vary(c, "impression", [
        "차분하고 신뢰감 있는 사람으로 비칩니다. 시간이 지날수록 매력이 깊어지는 타입입니다.",
        "활기 있고 표현이 분명해 사람을 끌어당기는 힘이 있습니다.",
        "섬세하고 배려가 깊어 곁에 있으면 편안함을 주는 사람으로 보입니다."
      ]),
      "상대가 본인에게 끌리는 이유는 바로 이 장점입니다. " + dp.strength + " 이 장점을 살리면 인연의 폭이 넓어집니다."
    ]]);
    S.push(["사랑에 빠지는 방식", [
      vary(c, "fall", [
        "한 사람에게 마음을 주면 깊게 들어가는 편이라, 첫인상보다 함께 시간을 보내며 쌓이는 정에 약합니다.",
        "상대의 말투와 배려에 마음이 열리는 편이라, 조건보다 대화의 느낌이 중요합니다.",
        "사랑에 빠지면 생활의 중심이 상대에게 옮겨 갈 만큼 몰입하는 편입니다."
      ]),
      "그래서 " + vary(c, "fall2", [
        "마음이 열리기 전에는 무뚝뚝해 보일 수 있지만, 한 번 마음을 열면 끝까지 가려 합니다.",
        "상대가 마음을 확인해 주지 않으면 혼자 오해하다가 마음이 식을 수 있습니다.",
        "빠르게 불타오르기보다 서서히 익어 가는 사랑이 오래가므로, 조급해하지 않아도 됩니다."
      ])
    ]]);
    S.push(["끌리는 사람과 잘 맞는 사람", [
      "끌리는 사람은 " + vary(c, "attract", [
        "자신감 있고 분명하게 표현하는 사람",
        "조용하고 차분하게 받쳐 주는 사람",
        "재치 있고 유머가 있는 사람"
      ]) + " 타입입니다.",
      "하지만 오래가는 사람은 " + c.ys_ko + " 기운을 가진, 즉 " + ELEM[c.ys].trait + "의 결이 있는 사람입니다. " + vary(c, "fit", [
        "설렘이 적은 사람이 오히려 평생을 편안하게 해 줍니다.",
        "대화가 통하고 생활 리듬이 비슷한 사람을 고르세요.",
        "상대의 부족한 점을 채워 주려는 사람보다, 있는 그대로의 본인을 봐 주는 사람이 잘 맞습니다."
      ])
    ]]);
    S.push(["애정 표현과 감정 패턴", [
      dp.love,
      "감정이 좋을 때와 가라앉았을 때의 표현 차이가 크므로, 상대에게 본인의 기분 신호를 미리 알려 주는 게 좋습니다. " + vary(c, "express", [
        "좋을 때는 넉넉하고 배려가 많은데, 지치면 말수가 확 줄어드는 패턴이 있어요.",
        "마음이 커질수록 상대의 반응에 예민해지는 편이라, 상대가 바쁠 때 혼자 서운해하기 쉽습니다.",
        "표현은 서툴지만 한번 약속한 일은 지키려는 편이라, 그 진심이 오래 전해집니다."
      ])
    ]]);
    S.push(["반복되기 쉬운 연애 패턴과 이별 원인", [
      "이 사주에서 반복되기 쉬운 패턴은 " + vary(c, "pattern", [
        "서운함을 말하지 않고 참다가 결정적인 순간에 한꺼번에 터뜨리는 것입니다.",
        "상대가 바빠지면 마음이 식지 않았는지 혼자 불안해하다 먼저 선을 긋는 경우가 있습니다.",
        "좋아하는 사람에게 맞춰 주다가 지쳐서 갑자기 관계를 정리하는 패턴이 있습니다."
      ]),
      "이별의 원인을 보더라도 " + vary(c, "break", [
        "상대의 말과 행동을 본인 기준으로 해석해 버리는 데 있는 경우가 많습니다.",
        "표현의 부족보다, 상대가 바라는 방식으로 사랑을 보여 주지 못한 데 있습니다.",
        "서운한 것을 쌓아 두는 데 있습니다. 작은 것을 그때그때 말하면 이별까지 가지 않습니다."
      ]) + " 이 부분을 인식하는 것만으로도 다음 인연이 달라집니다."
    ]]);
    S.push(["잘 맞는 이상적인 상대", [
      "지금의 이 사주와 잘 맞는 상대는 " + c.ys_ko + " 기운을 가진 사람입니다.",
      vary(c, "ideal", [
        "말수가 적더라도 중요한 순간에 태도를 분명히 보여 주고, 본인의 말을 끝까지 들어주는 사람입니다.",
        "생활력이 있고 감정 기복이 크지 않아, 본인이 지칠 때 곁을 지켜 주는 사람입니다.",
        "서로의 공간을 존중하면서도 약속은 꼭 지키는 사람입니다."
      ])
    ]]);
    S.push(["인연이 들어오는 방식과 만남의 경로", [
      s_now.year + "년에는 " + s_now.pillar + "(" + s_now.ko + ") 기운이 연애운을 이끕니다.",
      "인연은 " + vary(c, "route", [
        "직장·거래처·모임에서 반복해서 마주치다 가까워지는 경로",
        "지인의 소개나 오랜 인연이 새로운 관계로 바뀌는 경로",
        "배움·취미·운동처럼 관심사를 함께하는 자리에서 자연스럽게 만나는 경로"
      ]) + "로 들어오기 쉽습니다."
    ]]);
    S.push(["현재 연애운과 새로운 인연운", [
      p_seun(c, s_now, false) + " " + GOD_YEAR_TEXT[s_now.god_stem],
      "새로운 인연운이 열리는 달은 " + mlist(good.slice(0, 3)) + "이고, 감정이 예민해지기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다.",
      "이 사주에서는 " + vary(c, "now_love", [
        "인연이 당장 눈에 보이지 않아도, 생활 반경을 넓히는 것만으로 만날 확률이 높아집니다.",
        "마음에 드는 사람이 생기면 신호를 분명히 보내세요. 이 사주는 조용히 기다리기보다 표현할 때 운이 열립니다.",
        "오래된 인연이 다시 떠오를 수 있는 해입니다. 과거를 정리한 뒤에 새 사람을 받아들이세요."
      ])
    ]]);
    S.push(["재회운과 과거 인연의 흐름", [
      "재회운은 " + s_now.ko + " 기운이 들어오는 해에 다시 흔들릴 수 있습니다.",
      "다만 재회는 감정보다 " + vary(c, "reunion", [
        "이별의 원인이 해소되었는지가 관건입니다. 같은 이유로 다시 헤어질 가능성을 먼저 점검하세요.",
        "상대의 마음보다 본인이 그 관계에서 어떻게 달라졌는지가 중요합니다.",
        "연락이 온다고 해서 바로 마음을 열기보다, 몇 번의 만남으로 상대의 태도를 확인하세요."
      ])
    ]]);
    S.push(["대운·세운으로 보는 연애운 변화", [
      "현재 대운은 " + (c.dw_now ? c.dw_now.pillar : "대운 전") + "이고(" +
        (c.dw_now ? (c.dw_now.god_stem + " 기운") : "대운 전 시기") + "), " +
        ("이 대운의 " + (c.dw_now ? c.dw_now.god_stem : c.ys_ko) + " 기운이 연애의 분위기를 만듭니다."),
      "이어서 " + p_seun(c, s_next, false) + " " + GOD_YEAR_TEXT[s_next.god_stem]
    ]]);
    S.push(["연애운이 강해지는 시기와 주의할 시기", [
      "연애운이 강해지는 달은 " + mlist(good.slice(0, 3)) + "이고, 관계가 틀어지기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다.",
      "좋은 시기에는 고백·만남·소개를 적극적으로 잡고, 주의할 시기에는 감정적인 말과 결정을 피하세요."
    ]]);
    S.push(["좋은 인연을 위한 조언", [
      "본인은 " + dp.keyword + " 기운이 강해 상대를 끌어당기는 힘이 있습니다. 그러려면 " + vary(c, "love_tip", [
        "상대의 좋은 점을 말로 표현하고, 서운한 점은 그날 짧게 전하는 습관을 들이세요.",
        "마음이 급할수록 상대의 리듬을 기다려 주는 여유가 인연을 오래 가게 합니다.",
        "자신의 생활을 충실히 하면서 곁에 사람을 두는 방식이 이 사주에 가장 잘 맞습니다."
      ]),
      "그리고 " + c.ys_ko + " 기운이 드는 사람을 가까이 두세요."
    ]]);
    S.push(["종합 총평", [
      c.call + "의 연애운은 " + dp.name + " 일간의 매력과 " + s_now.ko + " 기운이 만나 " +
        ((c.strength.band === "weak" || c.strength.band === "mid_weak") ? "천천히 깊어지는" : "표현이 분명한") + " 흐름을 탑니다.",
      s_now.year + "년에는 " + mlist(good.slice(0, 2)) + "에 인연의 문이 열리고, " + mlist(bad.slice(0, 2)) + "에 신중해야 합니다."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 재회운 ═══════════════════════════ */

  function b_jaehoe(c) {
    var p = _partner(c);
    var cp = c.compat;
    var d = cp.detail;
    var dp = c.day_p, pp = DAY_STEM[p.day_stem];
    var S = [];
    S.push(["두 사람의 인연과 사주 구조", [
      p_chart(c), p_partner_chart(c), p_compat_core(c), p_compat_elements(c)
    ]]);
    S.push(["이별의 원인 분석", [
      "두 사람의 일지 관계는 " + d.day_branch[0].name + "이고, 상대를 보는 십성은 " + d.god_to_partner + "입니다. " + TEN_GOD[d.god_to_partner].care,
      "이별의 원인을 짚어 보면 " + vary(c, "jh_cause", [
        "한쪽이 참고 있던 서운함이 쌓인 끝에 터졌을 가능성이 큽니다. 사소한 말투와 태도의 반복이 결정타가 되었을 수 있습니다.",
        "서로의 생활 리듬과 바람이 어긋나면서 감정보다 현실이 먼저 지친 경우로 보입니다.",
        "마음은 남아 있었지만 표현이 엇갈려 오해가 쌓였을 가능성이 큽니다. 말하지 않은 기대가 가장 큰 원인이었을 수 있습니다."
      ]),
      "본인 쪽 약점은 " + dp.weakness + " 상대 쪽에서는 " + pp.weakness
    ]]);
    S.push(["현재 상대방의 흐름", [
      p_partner_chart(c),
      c.seun_now.year + "년 상대에게는 " + p.seun_now.pillar + "(" + p.seun_now.ko + ") 기운이 들어옵니다. " + GOD_YEAR_TEXT[p.seun_now.god_stem],
      "상대의 현재 대운은 " + (p.cur_daewoon ? p.cur_daewoon.pillar : "대운 전") + "입니다. " +
        ((p.seun_now.god_stem === "식상" || p.seun_now.god_stem === "상관" || p.seun_now.god_stem === "편재")
          ? "상대의 마음이나 행동을 사실처럼 단정할 수는 없지만, 이 시기 상대는 새 환경과 관계에 관심이 옮겨 가기 쉬운 흐름입니다."
          : "이 시기 상대는 안정과 정리를 원하는 흐름이라, 감정보다 현실적인 이야기에 마음이 열리기 쉽습니다.")
    ]]);
    S.push(["현재 나의 재회운", [
      "본인에게 " + c.seun_now.year + "년 " + c.seun_now.pillar + "(" + c.seun_now.ko + ") 기운이 들어옵니다. " + GOD_YEAR_TEXT[c.seun_now.god_stem],
      "이 사주에서 재회를 바라는 마음은 " + c.ys_ko + " 기운이 " + dp.keyword + "의 기운을 그리워하는 쪽으로 나타납니다.",
      "다만 " + vary(c, "jh_me", [
        "재회를 서두르면 상대에게 부담이 되기 쉽습니다. 지금은 관계를 정리하고 본인 생활을 회복하는 시기입니다.",
        "본인 마음이 정리되지 않은 상태에서 연락하면 같은 갈등이 반복되기 쉽습니다.",
        "먼저 본인의 생활 리듬을 되찾고, 그다음에 관계를 재정비하는 순서가 좋습니다."
      ])
    ]]);
    S.push(["재회 가능성 분석", [
      "종합하면 재회 가능성은 " + (cp.score >= 65
        ? "중간보다는 조금 높은 편입니다. 일지 관계가 " + d.day_branch[0].name + "이고, 두 사람 사이에 아직 정서적 끈이 남아 있을 가능성이 있습니다."
        : (cp.score >= 50
          ? "중간 정도입니다. 끌림은 있지만 그만큼 부딪힘도 있어, 이별의 원인이 해소되지 않으면 같은 결말을 반복할 수 있습니다."
          : "낮은 편입니다. 기운의 결이 달라 상대도 이미 새로운 방향을 바라보고 있을 가능성이 큽니다.")),
      "재회가 이뤄지려면 " + vary(c, "jh_cond", [
        "이별의 원인이 된 문제가 실제로 달라졌음을 보여 주어야 합니다. 말보다 변화된 생활로 증명하세요.",
        "서두르지 않고 시간을 두며 상대의 속도를 기다리는 인내가 필요합니다.",
        "상대를 다시 붙잡으려 하기보다, 두 사람이 함께 바꿀 수 있는 약속을 먼저 제안하세요."
      ])
    ]]);
    S.push(["연락운과 다시 이어질 가능성", [
      "연락운은 " + c.ys_ko + " 기운이 드는 달에 열리기 쉽습니다.",
      c.seun_now.year + "년 안에서는 " + mlist(good_bad_months(c.months_now)[0].slice(0, 2)) + "에 연락이나 만남이 자연스럽게 이어질 수 있습니다.",
      "연락을 할 때는 " + vary(c, "jh_contact", [
        "용건을 짧게 적고 상대가 답할 시간을 주세요. 답이 없다고 재촉하지 마세요.",
        "감정의 이야기보다 안부와 근황으로 시작하는 게 부담을 줄입니다.",
        "호의를 담되 상대를 시험하는 말은 하지 마세요. 한 번의 연락에 담을 분량을 줄이세요."
      ])
    ]]);
    S.push(["재회 시기 분석", [
      c.seun_now.year + "년 안에서는 " + mlist(good_bad_months(c.months_now)[0].slice(0, 3)) + "이 시도하기에 유리하고, " +
        mlist(good_bad_months(c.months_now)[1].slice(0, 2)) + "에는 감정이 앞서 실수하기 쉽습니다.",
      "내년(" + c.seun_next.year + "년)은 " + c.seun_next.ko + " 기운이 들어와 " +
        ((c.seun_next.god_stem === "관성" || c.seun_next.god_stem === "인성" || c.seun_next.god_stem === "정재")
          ? "관계가 다시 정리되는 쪽으로 흐르기 쉽습니다."
          : "새로운 움직임이 생기기 쉽습니다.")
    ]]);
    S.push(["재회를 방해하는 요소", [
      "재회를 막는 가장 큰 요소는 " + vary(c, "jh_block", [
        "서로의 자존심입니다. 먼저 다가가는 쪽이 진다고 느끼면 관계는 시작도 못 합니다.",
        "주변 사람의 말과 과거의 상처를 계속 되새기는 것입니다. 두 사람만의 문제로 좁혀야 합니다.",
        "상대에 대한 기대가 과거 그대로라는 점입니다. 지금의 상대는 변해 있을 수 있습니다."
      ]),
      "이 사주에서 " + c.strong_ko + " 기운이 넘치는 달에는 충동적인 연락이나 감정적인 말을 삼가세요."
    ]]);
    S.push(["새로운 인연과의 비교", [
      "재회와 새 인연 중 어디에 마음이 움직이는지 살펴보세요. " + vary(c, "jh_compare", [
        "새 인연은 " + c.ys_ko + " 기운이 드는 사람, 즉 생활 리듬이 안정되고 표현이 분명한 사람에게서 올 가능성이 큽니다.",
        "새 인연은 지금의 생활 반경에서 조금 벗어난 곳, 배움이나 모임의 자리에서 만나기 쉽습니다.",
        "재회는 과거의 인연이지만, 새 인연은 " + c.ys_ko + " 기운을 새로 채워 줄 수 있습니다."
      ]),
      "어느 쪽을 택하든 " + vary(c, "jh_choose", [
        "결정 전에 본인이 이 관계에서 무엇을 바라는지 한 줄로 적어 보세요.",
        "과거의 좋았던 기억만으로 판단하지 말고, 이별까지 간 이유를 반드시 함께 떠올리세요.",
        "두 사람 모두에게 좋은 결과가 되도록, 상대의 선택도 존중하는 태도를 지키세요."
      ])
    ]]);
    S.push(["재회운 종합 조언", [
      c.call + " " + J(_pfamily(c, p), "과와") + "의 재회운은 궁합 " + cp.score + "점, 일지 " + d.day_branch[0].name +
        " 관계로 보아 " + cp.summary + ".",
      c.seun_now.year + "년에는 " + mlist(good_bad_months(c.months_now)[1].slice(0, 2)) + "에 남은 마음을 정리하고, 새 인연이든 재회든 " +
        c.ys_ko + " 기운이 드는 달(" + mlist(good_bad_months(c.months_now)[0].slice(0, 2)) + ")에 진지한 대화를 나누세요. " +
        "상대의 마음을 단정하지 말고, 본인이 바뀐 모습으로 다가가는 것이 가장 좋은 방법입니다."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 재물운 ═══════════════════════════ */

  function b_money(c) {
    var dp = c.day_p;
    var sy = c.strength;
    var s_now = c.seun_now, s_next = c.seun_next;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var S = [];
    var hasJae = c.gods["정재"] > 0 || c.gods["편재"] > 0;
    var jaeNames = [];
    ["편재", "정재"].forEach(function (g) { if (c.gods[g] > 0) jaeNames.push(g + " " + c.gods[g] + "개"); });

    S.push(["타고난 재물복과 돈의 그릇", [
      c.call + " 사주에서 재물의 그릇은 " +
        (hasJae ? "넉넉한 편입니다." : "뚜렷하게 드러나지는 않지만 직업과 전문성을 통해 흘러드는 구조입니다.") +
        " 재성 기운은 " + (hasJae ? (jaeNames.join(", ") + ".") : ""),
      dp.money,
      "재물이 들어오는 힘은 " + c.ys_ko + " 기운을 받을 때 커지고, " + c.strong_ko + " 기운이 넘칠 때 손실이 생기기 쉽습니다."
    ]]);
    S.push(["나에게 맞는 돈 버는 방식", [
      "본인에게 맞는 돈 버는 방식은 이렇습니다. " + dp.work,
      "재성 유형으로 보면 " + (c.gods["편재"] > c.gods["정재"]
        ? "편재가 강해 여러 경로로 들어오는 돈이 어울립니다. 한 가지에만 묶기보다 큰 흐름을 다루는 일이 좋습니다."
        : (c.gods["정재"] > 0
          ? "정재가 강해 안정된 월급·계약형 수입이 어울립니다. 꾸준히 쌓는 방식이 돈을 남깁니다."
          : "식상·인성 기운으로 재능과 전문성을 키워 단가를 올리는 방식이 어울립니다.")),
      vary(c, "money_way", [
        "수입의 일부를 자동으로 고정 저축에 넣어 두면 의지에 기대지 않아도 돈이 남습니다.",
        "돈을 벌 때 사람을 통해 들어오는 경로가 많으니, 신뢰가 곧 자산입니다.",
        "큰돈을 한 번에 노리기보다 작은 수입을 여러 개 만드는 편이 안전합니다."
      ])
    ]]);
    S.push(["재물이 들어오는 경로와 기회운", [
      s_now.year + "년에는 " + s_now.pillar + "(" + s_now.ko + ") 기운이 들어와 재물의 문이 " +
        ((GOD_GROUP[s_now.god_stem] === "재성" || GOD_GROUP[s_now.god_stem] === "식상") ? "열리기 쉽습니다." : "크게 열리지 않으니 준비의 해로 삼는 게 좋습니다."),
      "기회운이 오는 달은 " + mlist(good.slice(0, 3)) + "이고, " + mlist(bad.slice(0, 2)) + "에는 지출과 투자를 점검하세요.",
      "재물이 들어오는 경로는 직업·전문성, 사람·인맥, 그리고 " + c.ys_ko + " 기운에 해당하는 분야입니다."
    ]]);
    S.push(["직업운과 수입 상승 가능성", [
      dp.work,
      "수입이 오르는 시기는 " + c.ys_ko + " 기운이 들어오는 대운·세운에서 나타납니다. 지금은 " + (c.dw_now ? c.dw_now.pillar : "대운 전") + " 대운 안에 있습니다.",
      "소득을 올리려면 " + vary(c, "income_up", [
        "직급보다 성과가 보이는 자리로 옮기는 것이 유리합니다.",
        "실력을 증명할 수 있는 자격이나 포트폴리오를 하나 더 갖추는 것이 큰 도움이 됩니다.",
        "한 번에 큰 인상을 바라기보다, 책임과 권한을 넓혀 가는 과정에서 수입이 따라오게 하세요."
      ])
    ]]);
    S.push(["사업·독립·창업운", [
      dp.name + " 일간의 사업운은 " + ((sy.band === "strong" || sy.band === "mid_strong")
        ? "추진력이 있는 편이라 독립에 대한 열망이 생기는 사주입니다. 다만 " + c.ys_ko + " 기운이 약할 때는 자금 관리가 먼저입니다."
        : "혼자 벌이기보다 동업이나 파트너와 역할을 나누는 편이 성공 확률이 높습니다."),
      "창업·독립을 고민한다면 " + vary(c, "biz", [
        "최소 6개월 이상의 생활비와 자금 계획을 먼저 세우고 움직이세요.",
        "처음부터 큰 규모보다 작게 시작해 손익을 확인하며 키우는 편이 안전합니다.",
        "사업은 사람이 먼저입니다. 동업자는 말이 아니라 약속을 지키는지로 고르세요."
      ])
    ]]);
    S.push(["부업운과 추가 수입", [
      "부업운은 " + c.ys_ko + " 기운이 들어오는 달에 열리기 쉽습니다. 특히 " + mlist(good.slice(0, 2)) + "이 눈에 띄지 않는 수입을 만들어 주기 좋습니다.",
      dp.name + " 일간은 부업으로는 " + ELEM[c.ys].field + " 쪽이 잘 맞습니다.",
      "다만 " + vary(c, "side", [
        "본업의 체력과 시간을 해치지 않는 선에서 시작하세요. 주말 몇 시간으로 할 수 있는 것부터가 좋습니다.",
        "수입이 작다고 무시하지 말고, 6개월 이상 꾸준히 해 보세요. 초기에는 배움에 가깝습니다.",
        "사람을 통해 들어오는 부업은 신뢰가 쌓이면 큰 수입으로 이어집니다. 초기에는 나눠 주는 마음이 중요합니다."
      ])
    ]]);
    S.push(["돈을 모으는 힘과 소비 성향", [
      "돈을 모으는 힘은 " + (c.gods["정재"] > 0
        ? "좋은 편입니다. 정해진 수입 안에서 알뜰하게 쓰는 습관이 있습니다."
        : "평균보다 약한 편이라 저축을 자동화하는 게 가장 좋은 방법입니다."),
      "소비 성향은 " + vary(c, "spend", [
        "기분이 좋거나 나쁠 때 보상 소비가 나오는 편입니다. 소액 결제가 모여 새는 경우가 많습니다.",
        "사람을 챙기거나 같이 쓰는 데 돈을 아끼지 않아, 이 지출이 생각보다 큽니다.",
        "계획 없이 지르는 소비는 적지만, 큰 지출을 미루고 나중에 한꺼번에 나가는 경향이 있습니다."
      ]),
      c.ys_ko + " 기운을 받는 " + ELEM[c.ys].trait + " 계열의 지출은 오히려 남는 돈으로 돌아옵니다."
    ]]);
    S.push(["돈이 새는 지점과 주의사항", [
      "돈이 새는 지점은 " + vary(c, "leak", [
        "사람을 통한 지출, 즉 보증과 대출, 동업입니다. 가장 큰 손실로 이어질 수 있습니다.",
        "충동적인 큰 지출과 투기성 거래입니다. 이곳에서 손실이 생기기 쉽습니다.",
        "관리하지 않는 구독료·자동이체처럼 작은 돈이 새는 곳입니다."
      ]),
      c.strong_ko + " 기운이 넘치는 달(" + mlist(bad.slice(0, 2)) + ")에는 특히 큰 지출을 피하세요."
    ]]);
    S.push(["투자운과 자산 형성 방향", [
      "투자운은 한 번에 크게 벌기보다 꾸준히 쌓는 방식에 유리합니다. 지금의 " + c.ys_ko + " 기운과 잘 맞는 방식은 적립식·장기 보유입니다.",
      vary(c, "invest", [
        "수익률을 쫓기보다 원금을 지키는 규칙(분산, 비중 제한)을 먼저 정하세요.",
        "투자 결정은 기운이 열리는 달(" + mlist(good.slice(0, 1)) + ")에 서두르지 말고, 주의할 달에 결정을 내리세요.",
        "정보를 믿기보다 본인이 이해하는 상품에만 투자하세요. 남의 말로 결정하면 손실이 큽니다."
      ]),
      "자산 형성의 기본은 " + c.ys_ko + " 기운을 살리는 생활입니다: " + ELEM[c.ys].habit + "."
    ]]);
    S.push(["부동산운과 문서·계약운", [
      "부동산은 토(土) 기운의 분야라, 토 기운이 들어오는 해이거나 용신이 토인 해에 움직임이 잘 풀립니다. " +
        s_now.year + "년 " + s_now.ko + "와 " + s_next.year + "년 " + s_next.ko + " 중에서는 " +
        ((s_now.elem_stem === 2 || s_now.elem_branch === 2 || c.ys === 2) ? s_now.ko
          : ((s_next.elem_stem === 2 || s_next.elem_branch === 2 || c.ys === 2) ? s_next.ko : s_now.ko)) +
        " 쪽이 문서·계약에 더 유리합니다.",
      "계약·문서는 " + c.ys_ko + " 기운이 드는 시기인 " + mlist(good.slice(0, 2)) + "에 진행하고, " + mlist(bad.slice(0, 2)) + "에는 계약을 미루는 게 안전합니다.",
      vary(c, "estate", [
        "부동산은 큰 지출인 만큼 서류와 등기, 세금 조건을 전문가에게 한 번 더 확인하세요.",
        "이사·매매는 감정보다 숫자로 비교하세요. 시세와 대출 조건을 종이에 정리해 두면 흔들리지 않습니다.",
        "문서에 서명하기 전에 조건을 소리 내어 읽어 보는 습관이 손실을 막습니다."
      ])
    ]]);
    S.push(["인맥·귀인을 통한 재물운", [
      dp.relation + " 사람을 통해 돈이 들어오는 경로가 있습니다.",
      "귀인은 " + c.ys_ko + " 기운이 있는 사람, 즉 " + ELEM[c.ys].trait + "의 결을 가진 사람입니다. 그런 사람의 소개나 추천이 재물로 이어지기 쉽습니다.",
      "반대로 " + c.strong_ko + " 기운이 강한 사람과의 동업·보증은 신중하게 보세요."
    ]]);
    S.push(["대운·세운으로 보는 재물 흐름", [
      p_daewoon(c),
      p_seun(c, s_now),
      "이어서 " + p_seun(c, s_next, false) + " " + GOD_YEAR_TEXT[s_next.god_stem]
    ]]);
    S.push(["재물운이 상승하는 시기와 주의할 시기", [
      "재물운이 상승하는 달은 " + mlist(good.slice(0, 3)) + "이고, 주의할 달은 " + mlist(bad.slice(0, 3)) + "입니다.",
      "상승하는 달에는 계약·투자·제안을 잡고, 주의할 달에는 큰 지출과 보증을 피하세요.",
      "장기적으로는 " + c.ys_ko + " 기운이 들어오는 대운에서 자산이 한 단계 올라갑니다."
    ]]);
    S.push(["종합 총평", [
      c.call + "의 재물운은 " + dp.name + " 일간의 " + dp.keyword + " 성향과 " + c.ys_ko + " 기운이 만나 " +
        (c.gods["정재"] >= c.gods["편재"] ? "꾸준히 쌓을 때 크게 열리는 구조입니다." : "흐름을 읽고 움직일 때 수입이 커지는 구조입니다."),
      "지금은 " + c.ys_ko + " 기운을 키우며 " + mlist(good.slice(0, 2)) + "에 중요한 결정을 배치하세요."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 건강운 ═══════════════════════════ */

  function b_health(c) {
    var dp = c.day_p, ep = c.elem_p;
    var sy = c.strength;
    var s_now = c.seun_now;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var S = [];
    S.push(["타고난 건강 기질", [
      dp.name + " 일간은 " + (ep.ko + " " + ep.hanja) + " 체질의 바탕을 타고났습니다.",
      ep.trait + " 기운(" + ep.ko + ")의 사람은 몸에서 " + ep.organ + " 계통이 먼저 신호를 보냅니다. " + dp.health,
      vary(c, "health_base", [
        "평소에는 버티는 힘이 좋은 편이지만, 무리하면 회복이 느려지는 타입이라 쉬는 기술이 건강의 핵심입니다.",
        "급하게 몰아치기보다 일정한 리듬을 지킬 때 컨디션이 오래 유지되는 체질입니다.",
        "컨디션의 기복이 큰 편이라, 몸이 보내는 초기 신호를 무시하지 않는 게 중요합니다."
      ])
    ]]);
    S.push(["오행으로 보는 체질 균형", [
      p_elements(c),
      "원국에서 " + c.strong_ko + " 기운이 가장 두터워 " + ELEM[sy.strongest].organ + " 계통에 무리가 오기 쉽고, " +
        c.weak_ko + " 기운이 약해 " + ELEM[sy.weakest].organ + " 계통이 취약해질 수 있습니다."
    ]]);
    S.push(["신체 컨디션의 취약 경향", [
      "지금 체질에서 가장 먼저 살펴야 할 곳은 " + ep.organ + "입니다.",
      c.ys_ko + " 기운이 부족할 때 " + ELEM[sy.yongsin].organ + " 계통이 더 약해지므로, " + c.ys_ko + " 기운을 생활로 보충해 주는 게 좋습니다.",
      vary(c, "health_weak", [
        "증상이 반복되면 참지 말고 검진을 받아 보세요. 이 체질은 작은 신호를 키우면 회복이 길어집니다.",
        "몸의 이상은 갑자기 오기보다 몇 주에 걸쳐 서서히 쌓이는 편이라, 기록해 두면 원인을 찾기 쉽습니다.",
        "한 가지 증상이 반복될 때는 생활 습관을 먼저 점검해 보세요."
      ])
    ]]);
    S.push(["스트레스와 정신적 피로", [
      dp.name + " 기운의 사람은 스트레스가 " + vary(c, "stress", ["말로 풀지 못하고 몸의 긴장으로", "잠들기 전 되새김으로", "화로 치받쳐 두통과 어깨 긴장으로", "소화기 증상으로"]) + " 나타납니다.",
      "스트레스를 줄이는 방법은 " + c.ys_ko + " 기운을 쓰는 활동입니다. " + vary(c, "stress_relief", [
        "걷기와 스트레칭처럼 몸을 리드미컬하게 움직이는 활동이 잘 맞습니다.",
        "물가나 공원처럼 조용한 곳을 걷는 것만으로도 회복이 빠릅니다.",
        "좋아하는 취미에 몰입하는 시간을 일주일에 한두 번은 확보하세요."
      ])
    ]]);
    S.push(["수면과 휴식", [
      "잠은 몸이 회복되는 시간입니다. " + vary(c, "sleep", [
        "잠들기 한 시간 전에는 화면을 끄고 방을 어둡게 하세요. 생각이 많은 체질일수록 잠의 질이 건강을 좌우합니다.",
        "잠자리에 들기 전 오늘 한 일을 종이에 적어 두면 생각이 꼬리를 무는 것을 막을 수 있습니다.",
        "주말에 몰아 자기보다 평일 취침 시간을 일정하게 맞추는 게 회복에 더 좋습니다."
      ]),
      "낮잠은 20분을 넘기지 않게 하고, 밤늦은 카페인과 술은 수면의 질을 떨어뜨립니다."
    ]]);
    S.push(["식습관과 생활습관", [
      ep.ko + " 기운의 체질에는 " + J(ELEM[sy.yongsin].habit, "이가") + " 좋습니다.",
      "반대로 " + c.strong_ko + " 기운이 넘치는 음식과 습관은 줄이세요. " + vary(c, "diet", [
        "과식과 야식, 자극적인 음식을 멀리하고 식사 시간을 일정하게 지키는 것부터 시작하세요.",
        "짜고 기름진 음식, 늦은 밤 음식은 몸에 부담을 줍니다. 물을 충분히 마시세요.",
        "빠르게 먹는 습관을 고치고 천천히 씹어 먹는 것만으로 속이 편해집니다."
      ])
    ]]);
    S.push(["운동과 활동 방식", [
      "운동은 " + c.ys_ko + " 기운을 살리는 방향이 좋습니다. " + ELEM[c.ys].exercise + ".",
      vary(c, "exercise", [
        "한 번에 오래 하기보다 매일 30분 정도를 꾸준히 하는 편이 체질에 맞습니다.",
        "무리한 고강도 운동보다 걷기, 수영, 요가처럼 리듬이 있는 운동이 회복을 돕습니다.",
        "운동 후 스트레칭으로 몸을 풀어 주면 다음 날 피로가 덜 남습니다."
      ])
    ]]);
    S.push(["시기별 건강운", [
      s_now.year + "년에는 " + s_now.ko + " 기운이 들어와 " +
        ((c.ys === s_now.elem_stem || c.ys === s_now.elem_branch) ? "회복과 보충에 유리한 해입니다." : "컨디션 기복이 생기기 쉬운 해이니 무리하지 마세요."),
      "특히 " + mlist(bad.slice(0, 2)) + "에는 체력 관리에 신경 쓰고, " + mlist(good.slice(0, 2)) + "에는 컨디션이 좋으니 검진·운동 계획 같은 건강 관련 일정을 잡기 좋습니다."
    ]]);
    S.push(["연령대별 건강 관리", [
      c.age_band + "에는 " + vary(c, "age_health", [
        "체력의 정점을 관리하는 시기입니다. 수면과 식사 리듬을 잘 지키면 40대 이후가 훨씬 편합니다.",
        "만성 피로와 체중 관리가 중요해집니다. 정기 검진을 습관으로 만드세요.",
        "혈압·혈당·관절처럼 쌓여 온 것이 나타나기 시작하는 시기입니다. 무리한 운동은 삼가세요.",
        "근력과 균형 감각을 유지하는 운동이 중요합니다. 낙상과 냉증에 주의하세요."
      ])
    ]]);
    S.push(["건강운 종합 조언", [
      "이 사주의 건강은 " + c.ys_ko + " 기운을 채우는 생활로 지키는 것이 핵심입니다. " + ELEM[c.ys].habit + ".",
      "진단이나 질병을 단정하는 것이 아니라 체질의 경향을 말씀드린 것이니, 지속되는 증상은 반드시 의료진과 상담하세요. " + vary(c, "health_end", [
        "무리한 다이어트나 급격한 생활 변화보다 작은 습관을 오래 지키는 편이 이 몸에 잘 맞습니다.",
        "건강은 있으면 잊고 없으면 찾는 것이라, 정기적인 검진이 가장 값싼 보험입니다.",
        "좋아하는 활동을 건강하게 즐기는 일이 가장 좋은 관리법입니다."
      ])
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 취업·직장운 ═══════════════════════════ */

  function b_job(c) {
    var dp = c.day_p, ep = c.elem_p;
    var sy = c.strength;
    var s_now = c.seun_now, s_next = c.seun_next;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var S = [];
    S.push(["타고난 직업운과 사회운", [
      p_chart(c),
      dp.name + " 일간의 직업운은 " + c.ys_ko + " 기운이 이끕니다. " + dp.work,
      p_strength(c)
    ]]);
    S.push(["나에게 맞는 직업과 적성", [
      "가장 잘 맞는 분야는 " + ep.field + "입니다.",
      "십성으로 보면 " + (p_god_group(c, "관성", "work") || p_god_group(c, "식상", "work") || TEN_GOD[c.top_gods[0][0]].work),
      "이 적성을 살리려면 " + vary(c, "job_fit", [
        "직업 이름보다 하는 일의 성격(사람을 상대하는지, 자료를 다루는지, 현장에 있는지)을 기준으로 고르세요.",
        "좋아하는 일과 잘하는 일이 같을 때가 가장 잘 맞습니다. 반복해도 지루하지 않은 일을 골라 보세요.",
        "대기업이든 작은 회사든 본인 역할이 분명한 자리가 더 잘 맞습니다."
      ])
    ]]);
    S.push(["취업운 분석", [
      s_now.year + "년 취업운은 " + s_now.pillar + "(" + s_now.ko + ") 기운이 들어와 " +
        ((GOD_GROUP[s_now.god_stem] === "관성" || GOD_GROUP[s_now.god_stem] === "식상" || GOD_GROUP[s_now.god_stem] === "재성")
          ? "새 자리를 얻기에 힘이 실리는 해입니다."
          : "준비와 실력을 쌓으며 때를 기다리는 해입니다."),
      "서류·면접은 " + c.ys_ko + " 기운이 드는 달에 집중하는 게 유리합니다: " + mlist(good.slice(0, 3)),
      vary(c, "job_apply", [
        "지원하는 곳마다 하는 일과 요구하는 역량을 한 장으로 정리해 두면 면접에서 훨씬 자신감이 생깁니다.",
        "자격증 하나를 더하기보다 실제로 해 본 경험을 구체적인 숫자로 보여 주세요.",
        "첫 직장은 평생 자리가 아니라 첫 발판으로 생각하고, 배울 수 있는 곳을 우선하세요."
      ])
    ]]);
    S.push(["직장생활과 조직 적응", [
      vary(c, "org", [
        "조직에서 본인은 맡은 일을 묵묵히 해내는 사람으로 보입니다. 다만 의견을 내야 할 때 말하지 않으면 존재감이 옅어집니다.",
        "윗사람에게는 예의 바르게, 동료에게는 부드럽게. 이 사주는 사람을 통해 평가가 오르는 타입입니다.",
        "조직의 규칙을 따르되, 본인만의 성과를 기록으로 남기는 습관이 승진과 이직 모두에 유리합니다."
      ]),
      "환경을 고를 때는 " + c.ys_ko + " 기운이 드는 곳, " + ELEM[c.ys].trait + "의 결을 가진 분위기의 조직이 더 잘 맞습니다."
    ]]);
    S.push(["승진운과 커리어 성장", [
      "승진운은 " + c.ys_ko + " 기운이 들어오는 해에 강해집니다. 지금은 " + (c.dw_now ? c.dw_now.pillar : "대운 전") + " 대운 안에 있습니다.",
      s_now.year + "년은 " + ((GOD_GROUP[s_now.god_stem] === "관성" || GOD_GROUP[s_now.god_stem] === "식상")
        ? "성과가 인정받아 자리가 올라가기 쉬운 해입니다. " + dp.keyword + " 기운을 살려 맡은 일 이상의 결과를 보여 주세요."
        : "실력을 다지는 해입니다. 승진을 서두르기보다 한 가지 전문성을 깊게 쌓을 때 다음 해가 열립니다.")
    ]]);
    S.push(["이직운과 변화운", [
      s_now.year + "년은 " + s_now.pillar + "(" + s_now.ko + ") 기운이 들어와 " +
        ((GOD_GROUP[s_now.god_stem] === "관성" || GOD_GROUP[s_now.god_stem] === "재성" || GOD_GROUP[s_now.god_stem] === "식상")
          ? "옮기는 쪽에 힘이 실리는 해입니다. 조건이 맞으면 움직여 볼 만합니다."
          : "옮기기보다 자리를 단단히 하는 해입니다. 이직은 준비가 되었을 때 결정하세요."),
      "이직하기 좋은 달은 " + mlist(good.slice(0, 3)) + ", 신중해야 할 달은 " + mlist(bad.slice(0, 2)) + "입니다.",
      vary(c, "jump", [
        "이직은 연봉보다 다음 직장에서 맡을 역할과 성장 가능성을 먼저 보세요.",
        "퇴사는 다음 자리를 확정한 뒤에 하는 편이 안전합니다.",
        "이직할 때는 전 직장과의 관계를 좋게 남겨 두세요. 이 사주는 사람을 통해 다음 자리를 얻는 경우가 많습니다."
      ])
    ]]);
    S.push(["사업운과 독립운", [
      "독립·창업은 " + c.ys_ko + " 기운이 들어올 때 힘이 실립니다. " + ((sy.band === "strong" || sy.band === "mid_strong")
        ? "본인은 독립에 대한 열망이 있는 편이지만, 준비 없이 뛰어들면 자금이 먼저 마릅니다."
        : "혼자보다 믿을 수 있는 동료와 함께하는 독립이 성공 확률이 높습니다."),
      vary(c, "biz2", [
        "최소 6개월치 생활비와 사업 자금을 따로 마련한 뒤 움직이세요.",
        "처음에는 작게 시작해 손익을 확인하며 키우는 편이 안전합니다.",
        "동업은 말보다 계약서를 먼저 쓰는 사람과 해야 합니다."
      ])
    ]]);
    S.push(["직업을 통한 재물운", [
      dp.money,
      "직업을 통한 재물은 " + c.ys_ko + " 기운을 타는 달에 오르기 쉽습니다: " + mlist(good.slice(0, 3)),
      c.strong_ko + " 기운이 넘치는 달(" + mlist(bad.slice(0, 2)) + ")에는 큰 지출과 투자를 삼가세요."
    ]]);
    S.push(["대운·세운으로 보는 커리어 흐름", [
      p_daewoon(c),
      p_seun(c, s_now),
      "이어서 " + p_seun(c, s_next, false) + " " + GOD_YEAR_TEXT[s_next.god_stem]
    ]]);
    S.push(["취업·직장운 종합 조언", [
      c.call + "의 직업운은 " + dp.name + " 일간의 " + dp.keyword + " 기운과 " + c.ys_ko + " 기운을 살리는 방향으로 풀립니다. " + vary(c, "job_end", [
        "작은 성과라도 기록으로 남기고, 사람과의 신뢰를 쌓아 가면 기회가 찾아옵니다.",
        "한 분야를 깊게 파서 대체하기 어려운 사람이 되는 것이 가장 안전한 성장법입니다.",
        "지금 하는 일에서 배울 점을 다 배운 뒤에 옮기면 이직의 성공률이 높아집니다."
      ]),
      s_now.year + "년에는 " + mlist(good.slice(0, 2)) + "에 중요한 지원·면접·협상을 배치하세요."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 이직운 ═══════════════════════════ */

  function b_jump(c) {
    var dp = c.day_p, ep = c.elem_p;
    var sy = c.strength;
    var s_now = c.seun_now, s_next = c.seun_next;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var jump_good = (GOD_GROUP[s_now.god_stem] === "관성" || GOD_GROUP[s_now.god_stem] === "재성" || GOD_GROUP[s_now.god_stem] === "식상");
    var S = [];
    S.push(["현재 직장운과 커리어 흐름", [
      p_chart(c),
      "지금은 " + c.age + "세로 " + (c.dw_now ? c.dw_now.pillar : "대운 전") + " 대운 안에 있고, " + s_now.year + "년은 " + s_now.pillar + "(" + s_now.ko + ") 기운이 들어옵니다.",
      p_seun(c, s_now)
    ]]);
    S.push(["타고난 직업 성향과 업무 방식", [
      dp.core,
      "업무 방식은 " + vary(c, "work_style", [
        "맡은 일을 처음부터 끝까지 직접 챙기는 편이라, 일이 몰리면 혼자 다 떠안기 쉽습니다.",
        "큰 그림을 잡고 움직이는 데 강하지만, 세부 서류를 챙기는 일은 놓치기 쉬우니 체크리스트를 쓰세요.",
        "꼼꼼하고 정확하게 일하는 편이라 신뢰가 쌓이지만, 속도가 느려 보일 수 있습니다."
      ]),
      dp.work
    ]]);
    S.push(["현재 이직운 분석", [
      "결론부터 말하면 " + s_now.year + "년은 " + s_now.ko + " 기운이 들어와 " + (jump_good
        ? "이직에 힘이 실리는 해입니다. 기회가 보이면 조건을 정리해 두고 움직여 볼 만합니다."
        : "서두르기보다 준비하는 해가 맞습니다. 이직을 하더라도 다음 자리를 확실히 정한 뒤에 움직이세요."),
      "세운의 " + s_now.ko + " 기운이 " + vary(c, "jump_why", ["직장", "업무", "조직"]) + " 자리를 흔들어 지금 다니는 곳에 변화가 생길 수 있습니다.",
      "이직운이 강해지는 달은 " + mlist(good.slice(0, 3)) + ", 결정을 서두르면 실수하기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다."
    ]]);
    S.push(["현 직장을 유지할 경우의 흐름", [
      "남는다면 " + vary(c, "stay", [
        "올해는 맡은 일에서 성과를 내고 내년에 자리를 옮기는 순서가 안전합니다. 한 해의 경력이 다음 자리에서 조건이 됩니다.",
        "조직 안에서 역할을 조정해 볼 여지가 있습니다. 상사와 한 번 솔직하게 미래를 이야기해 보세요.",
        "지금은 실력을 다지고 자격을 보강하기에 좋은 시기입니다. 다음 해에 더 좋은 조건으로 움직일 수 있습니다."
      ]),
      "유지하더라도 " + vary(c, "stay2", [
        "배우는 것이 줄었다고 느껴지면 그때가 준비할 신호입니다.",
        "내가 원하는 일과 조직이 원하는 일이 어긋나면, 그 차이를 메울 계획을 세우세요.",
        "불만을 쌓아 두기보다 개선을 제안하는 쪽으로 에너지를 쓰세요."
      ])
    ]]);
    S.push(["이직할 경우 예상되는 변화", [
      "옮기면 " + vary(c, "move_change", [
        "처음 6개월은 적응에 체력이 많이 쓰입니다. 첫 달은 배움의 시간으로 여유를 두세요.",
        "연봉은 조금 늘어도 업무 강도가 달라질 수 있으니, 야근과 출퇴근 시간을 꼭 확인하세요.",
        "사람 관계가 새로 시작되는 만큼, 첫인상을 만드는 초반 석 달이 중요합니다."
      ]),
      s_next.ko + " 기운이 들어오는 " + s_next.year + "년에는 새 자리에서 능력을 인정받기 좋습니다."
    ]]);
    S.push(["잘 맞는 직장과 조직 환경", [
      "이 사주에 잘 맞는 조직은 " + vary(c, "org_fit", [
        "역할과 권한이 분명하고, 성과를 숫자로 확인할 수 있는 곳입니다.",
        "사람을 존중하면서 규칙이 있는 곳, 의사결정이 빠른 곳이 잘 맞습니다.",
        "안정적이면서도 배울 수 있는 곳, 상사가 솔직하게 피드백을 주는 곳이 좋습니다."
      ]),
      c.ys_ko + " 기운을 키워 주는 분야, 즉 " + ELEM[c.ys].field + " 쪽이 장기적으로 유리합니다."
    ]]);
    S.push(["잘 맞는 직무와 커리어 방향", [
      "잘 맞는 직무 분야는 " + ep.field + "입니다.",
      "십성으로 보면 " + (p_god_group(c, "관성", "work") || p_god_group(c, "식상", "work") || TEN_GOD[c.top_gods[0][0]].work),
      "장기적인 방향은 " + vary(c, "career_dir", [
        "한 분야의 전문가로 깊이 파고드는 쪽이 유리합니다. 직함보다 실력이 조건을 만듭니다.",
        "기획과 실행을 함께 맡는 자리로 넓혀 가면 강점이 살아납니다.",
        "사람을 상대하는 역할과 기술을 함께 가진 사람이 이 사주에 가장 잘 맞습니다."
      ])
    ]]);
    S.push(["이직하기 좋은 시기", [
      s_now.year + "년 안에서는 " + mlist(good.slice(0, 3)) + "이 지원·면접·협상에 유리하고, " + mlist(bad.slice(0, 2)) + "에는 결정을 미루는 게 좋습니다.",
      s_next.year + "년은 " + s_next.ko + " 기운이 들어와 " +
        ((GOD_GROUP[s_next.god_stem] === "관성" || GOD_GROUP[s_next.god_stem] === "인성")
          ? "이직 후 자리를 잡기에 좋은 해입니다."
          : "새로운 변화를 시도하기 좋은 해입니다.")
    ]]);
    S.push(["면접운과 합격운", [
      "면접운은 " + c.ys_ko + " 기운이 들어오는 달에 좋습니다: " + mlist(good.slice(0, 3)),
      "면접에서는 " + vary(c, "interview", [
        "경험을 구체적인 숫자와 결과로 말하면 신뢰가 쌓입니다. 준비한 세 가지 이야기를 반복 연습하세요.",
        "겸손하되 준비한 것을 분명히 보여 주세요. 본인의 강점을 한 문장으로 말할 수 있어야 합니다.",
        "질문의 의도를 한 번 되짚고 답하면 오해가 줄어듭니다. 모르는 것은 솔직하게 말하고 배우겠다고 하세요."
      ])
    ]]);
    S.push(["연봉과 재물운의 변화", [
      dp.money,
      "연봉 협상은 " + c.ys_ko + " 기운이 드는 달(" + mlist(good.slice(0, 2)) + ")에 하는 게 유리합니다. 이직으로 인한 재물 변화는 " + s_next.year + "년에 나타나기 쉽습니다.",
      mlist(bad.slice(0, 2)) + "에는 큰 지출이나 보증을 피하세요."
    ]]);
    S.push(["직장 인간관계와 귀인운", [
      dp.relation,
      "귀인은 " + c.ys_ko + " 기운이 있는 사람, 즉 " + ELEM[c.ys].trait + "의 결을 가진 사람입니다. 그런 사람의 추천이 이직의 문을 열기도 합니다.",
      c.strong_ko + " 기운이 강한 사람과의 경쟁은 승부보다 협력으로 풀어내세요."
    ]]);
    S.push(["퇴사·이직 과정에서 주의할 점", [
      vary(c, "quit_care", [
        "퇴사는 다음 자리를 확정한 뒤에 하는 게 안전합니다. 빈 기간이 길어지면 마음이 조급해집니다.",
        "퇴사 의사를 먼저 주변에 퍼뜨리지 말고, 문서와 절차를 정돈한 뒤에 밝히세요.",
        "회사의 비밀이나 거래처 자료를 새 직장에 가져가지 마세요. 법적 문제로 번질 수 있습니다."
      ]),
      c.strong_ko + " 기운이 넘치는 달(" + mlist(bad.slice(0, 1)) + ")에는 충동적인 사표를 내기 쉽습니다. 하루를 두고 결정하세요."
    ]]);
    S.push(["대운·세운으로 보는 장기 커리어", [
      p_daewoon(c),
      "장기적으로는 " + c.ys_ko + " 기운이 들어오는 대운에서 커리어의 틀이 잡힙니다."
    ]]);
    S.push(["지금부터 준비할 행동", [
      "지금부터 할 수 있는 준비는 이렇습니다. " + vary(c, "prep", [
        "포트폴리오를 한 장으로 정리하고, 최근 성과를 숫자로 적어 두세요.",
        "이직하고 싶은 분야의 공고를 3개 골라 요구 역량을 표로 정리해 보세요.",
        "아는 사람에게 내가 옮기려는 방향을 조용히 알려 두면 기회가 소개로 들어오기도 합니다."
      ]),
      "그리고 " + c.ys_ko + " 기운을 채우는 생활(" + ELEM[c.ys].habit + ")을 일상에 하나씩 들여 보세요."
    ]]);
    S.push(["종합 총평", [
      c.call + "의 이직운은 " + dp.name + " 일간에 " + c.ys_ko + " 기운, " + s_now.year + "년 " + s_now.ko + " 기운을 종합해 볼 때 " +
        (jump_good ? "옮길 준비가 된 해입니다. 조건이 맞으면 기회를 잡으세요." : "남아서 실력을 다지고, 다음 해에 옮기는 편이 유리합니다."),
      "시기는 " + mlist(good.slice(0, 2)) + "이 열쇠입니다."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 자녀운 ═══════════════════════════ */

  function b_child(c) {
    var dp = c.day_p;
    var sy = c.strength;
    var s_now = c.seun_now, s_next = c.seun_next;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var child_god = p_god_group(c, "식상", "trait");
    var S = [];
    S.push(["사주로 보는 자녀운의 기본 구조", [
      p_chart(c),
      "자녀운은 식상(食傷) 기운과 시주(時柱)로 봅니다. " +
        ((child_god ? ("이 사주의 식상 기운은 이렇습니다. " + child_god) : "원국에 식상이 뚜렷하게 드러나지 않아 자녀 인연이 늦거나 적은 편일 수 있지만, 그만큼 자녀와의 정이 깊어집니다.") +
          (c.hour_known ? (" 시주는 " + c.pil_hour + "입니다.") : " 시주는 시간을 모름으로 비워 두었습니다.")),
      vary(c, "child_base", [
        "자녀는 부모에게 새로운 동기와 책임감을 주는 존재로, 이 사주의 운을 부드럽게 하는 역할을 합니다.",
        "자녀와의 인연은 늦게 올수록 정이 깊게 쌓이는 편입니다.",
        "자녀는 부모의 삶에 기쁨과 배움을 함께 가져다주는 존재입니다."
      ])
    ]]);
    S.push(["자녀를 갖기 좋은 시기", [
      "자녀운은 " + c.ys_ko + " 기운이 들어오는 해에 열리기 쉽습니다. 지금은 " + (c.dw_now ? c.dw_now.pillar : "대운 전") + " 대운 안에 있습니다.",
      s_now.year + "년에는 " + s_now.pillar + "(" + s_now.ko + ") 기운이 들어와 " +
        ((GOD_GROUP[s_now.god_stem] === "식상" || GOD_GROUP[s_now.god_stem] === "인성")
          ? "자녀와 관련된 기쁜 일이 생기기 좋은 해입니다."
          : "자녀 계획을 서두르기보다 서로 건강을 챙기며 준비하기 좋은 해입니다."),
      "기운이 열리는 달은 " + mlist(good.slice(0, 3)) + "입니다."
    ]]);
    S.push(["자녀와의 관계", [
      vary(c, "child_rel", [
        "자녀와는 친구 같은 관계를 만들려는 편이라, 자녀가 고민을 솔직하게 털어놓기 쉽습니다. 다만 훈육할 때는 감정보다 기준을 분명히 해 주세요.",
        "자녀에게 기대하는 바가 커서 간섭으로 느껴질 수 있습니다. 아이의 속도대로 기다려 주는 인내가 필요합니다.",
        "자녀에게 모범을 보이려는 마음이 강해 스스로를 몰아붙일 수 있습니다. 아이는 부모의 행복한 모습에서 가장 큰 안정감을 얻습니다."
      ]),
      "자녀와의 관계는 부모가 먼저 다가가는 쪽이 편합니다. " + c.ys_ko + " 기운을 가진 부모에게는 아이가 자기 생각을 털어놓을 때 가장 큰 신뢰를 느낍니다."
    ]]);
    S.push(["자녀의 성향과 기질", [
      "이 사주에서 보이는 자녀의 기질은 " + ELEM[c.ys].trait + "의 결을 닮을 가능성이 있습니다.",
      vary(c, "child_trait", [
        "호기심이 많고 표현이 분명한 아이로, 칭찬해 주면 더 잘 자랍니다.",
        "조용하고 관찰이 많은 아이로, 자기만의 시간을 충분히 주면 재능이 드러납니다.",
        "의리가 있고 친구를 좋아하는 아이로, 관계 속에서 배움을 얻습니다."
      ]),
      "자녀의 진로는 아이의 재능(식상)을 기준으로 부모의 욕심과 구분해 지켜봐 주세요."
    ]]);
    S.push(["자녀를 통해 들어오는 운", [
      "자녀가 생기면 " + c.ys_ko + " 기운이 들어와 " + vary(c, "child_luck", [
        "집안 분위기가 밝아지고, 부모 본인의 생활 리듬도 정돈됩니다.",
        "재물과 건강을 다시 챙기게 되는 계기가 됩니다.",
        "사람을 대하는 태도가 부드러워지며 인간관계의 폭이 넓어집니다."
      ])
    ]]);
    S.push(["대운·세운으로 보는 자녀운", [
      p_daewoon(c),
      s_now.year + "년 " + s_now.ko + ", " + s_next.year + "년 " + s_next.ko + " 기운을 보면 " +
        ((s_now.elem_stem === c.ys || s_now.elem_stem === c.hs || s_next.elem_stem === c.ys || s_next.elem_stem === c.hs)
          ? "자녀와 관련된 일이 구체화되기 쉬운 시기입니다."
          : "자녀 계획은 서로의 건강과 형편을 살피며 천천히 준비하는 게 좋습니다."),
      "주의할 달은 " + mlist(bad.slice(0, 2)) + "이니 무리한 일정보다 건강 관리를 우선하세요."
    ]]);
    S.push(["자녀운 종합 조언", [
      c.call + "의 자녀운은 " + c.ys_ko + " 기운을 키우는 방향이 좋습니다. " + vary(c, "child_advice", [
        "부모가 먼저 편안하고 건강한 모습을 보여 주는 것이 아이에게 가장 좋은 운입니다.",
        "아이의 말을 끝까지 들어주는 습관이 아이의 자신감을 키웁니다.",
        "기대를 조금 내려놓고 아이의 속도를 신뢰해 주세요. 그 안에서 관계가 깊어집니다."
      ])
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 합격운 ═══════════════════════════ */

  function b_pass(c) {
    var dp = c.day_p;
    var sy = c.strength;
    var s_now = c.seun_now, s_next = c.seun_next;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var in_god = p_god_group(c, "인성", "trait");
    var S = [];
    S.push(["사주로 보는 학업운과 시험운", [
      p_chart(c),
      "학업운은 인성(印星)과 식상(食傷)으로 봅니다. " + (in_god ? ("이 사주는 " + in_god) : "원국에 인성이 드러나지 않아 스스로 반복해 익히는 방법이 효과적입니다."),
      dp.name + " 일간의 시험운은 " + c.ys_ko + " 기운이 들어오는 때에 강해집니다."
    ]]);
    S.push(["합격운 분석", [
      s_now.year + "년 합격운은 " + s_now.pillar + "(" + s_now.ko + ") 기운을 받아 " +
        ((GOD_GROUP[s_now.god_stem] === "인성" || GOD_GROUP[s_now.god_stem] === "관성" || GOD_GROUP[s_now.god_stem] === "식상")
          ? "시험에 힘이 실리는 해입니다. 준비한 만큼 결과로 이어질 가능성이 큽니다."
          : "실력을 다지는 해입니다. 준비가 충분하면 결과가 따라옵니다."),
      p_strength(c),
      "합격운은 " + c.ys_ko + " 기운이 드는 달에 가장 좋습니다: " + mlist(good.slice(0, 3))
    ]]);
    S.push(["시험 준비 흐름", [
      vary(c, "study", [
        "반복 학습보다 문제를 풀고 틀린 이유를 적는 방식이 이 사주에 잘 맞습니다.",
        "아침 시간에 중요한 과목을 배치하고, 밤에는 정리와 암기 위주로 하세요.",
        "목표를 작게 쪼개 매일 확인하는 표를 만들면 꾸준함이 편해집니다."
      ]),
      c.ys_ko + " 기운을 살리는 학습 환경이 도움이 됩니다: " + ELEM[c.ys].direction + " 방향의 자리, " + ELEM[c.ys].colors + " 계열의 물건.",
      "시험 전 주에는 " + vary(c, "pre_exam", [
        "새 교재를 펴지 말고 정리한 노트와 오답만 보세요.",
        "수면 시간을 줄이지 말고, 시험 시간에 맞춰 생활 리듬을 바꾸세요.",
        "시험 장소에 미리 가보고, 준비물을 전날 밤에 챙겨 두세요."
      ])
    ]]);
    S.push(["면접운과 발표운", [
      "면접·발표운은 " + c.ys_ko + " 기운에 달려 있습니다. " +
        ((sy.band === "weak" || sy.band === "mid_weak")
          ? "차분하고 논리적으로 말하는 것이 강점입니다. 또박또박 핵심부터 말하세요."
          : "자신감이 있어 면접관에게 좋은 인상을 줍니다. 다만 말이 너무 길어지지 않게 1분 안에 요약하세요."),
      "면접 직전에는 깊게 들이쉬고 천천히 내쉬는 호흡을 세 번 하면 떨림이 줄어듭니다. " + c.ys_ko + " 기운을 떠올리면 마음이 가라앉습니다."
    ]]);
    S.push(["합격 가능성이 높아지는 시기", [
      s_now.year + "년 안에서는 " + mlist(good.slice(0, 3)) + "이 가장 유리하고, " + mlist(bad.slice(0, 2)) + "에는 실수하기 쉬우니 컨디션과 준비물을 두 번 확인하세요.",
      s_next.year + "년은 " + s_next.ko + " 기운이 들어와 " +
        ((GOD_GROUP[s_next.god_stem] === "인성" || GOD_GROUP[s_next.god_stem] === "관성")
          ? "학업·시험과 관련된 좋은 소식이 기대되는 해입니다."
          : "새로운 배움을 시작하기 좋은 해입니다.")
    ]]);
    S.push(["대운·세운으로 보는 합격운", [
      p_daewoon(c),
      p_seun(c, s_now)
    ]]);
    S.push(["합격운 종합 조언", [
      c.call + "의 합격운은 " + c.ys_ko + " 기운을 키우며 꾸준히 반복하는 힘에서 나옵니다. " + vary(c, "pass_end", [
        "결과를 떠나 준비 과정에서 쌓은 실력은 분명히 남습니다. 자신을 믿고 마지막까지 리듬을 지키세요.",
        "불안할수록 정해진 시간에 앉아 공부하는 규칙이 약이 됩니다.",
        "시험 당일은 평소처럼 행동하는 사람이 이깁니다. 준비한 것을 믿으세요."
      ])
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 이동·이사운 ═══════════════════════════ */

  function b_move(c) {
    var dp = c.day_p;
    var sy = c.strength;
    var s_now = c.seun_now, s_next = c.seun_next;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var S = [];
    S.push(["사주로 보는 이동운의 의미", [
      p_chart(c),
      "이동운은 월지(환경)와 일지(거처), 그리고 세운의 충·이동 기운으로 봅니다. " +
        ((sy.band === "weak" || sy.band === "mid_weak")
          ? "이 사주는 월지가 " + c.bmonth_ko + "이라 " + ELEM[c.month_elem].trait + " 기운이 바탕입니다. 환경이 바뀔 때 운이 열리는 편입니다."
          : "이 사주는 월지가 " + c.bmonth_ko + "이라 " + ELEM[c.month_elem].trait + " 기운이 바탕입니다. 한곳에 뿌리를 내리며 키우는 쪽이 맞지만, 변화의 시기에는 움직이는 것이 유리합니다."),
      dp.keyword + " 기운이 있어 " + vary(c, "move_meaning", [
        "새로운 곳에 대한 호기심이 많은 편입니다.",
        "환경을 바꾸면 기운이 새로워지는 사람입니다.",
        "이동은 단순한 거리의 변화가 아니라 운의 방향을 바꾸는 계기가 됩니다."
      ])
    ]]);
    S.push(["이사운 분석", [
      s_now.year + "년 이사운은 " + s_now.pillar + "(" + s_now.ko + ") 기운이 들어와 " +
        (((GOD_GROUP[s_now.god_stem] === "재성" || GOD_GROUP[s_now.god_stem] === "식상" || GOD_GROUP[s_now.god_stem] === "관성") ||
          s_now.god_branch === "편재" || s_now.god_branch === "정재" || s_now.god_branch === "식신" || s_now.god_branch === "상관")
          ? "이사·이동에 힘이 실리는 해입니다."
          : "이사보다 거처를 정리하는 해가 맞습니다."),
      "이사하기 좋은 달은 " + mlist(good.slice(0, 3)) + ", 서두르면 손해 보기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다.",
      c.ys_ko + " 기운이 드는 곳, 즉 " + ELEM[c.ys].direction + " 방향과 " + ELEM[c.ys].colors + " 계열이 이 사주에 잘 맞습니다."
    ]]);
    S.push(["직장 이동운", [
      "직장 이동은 " + c.ys_ko + " 기운이 들어오는 달에 조건을 맞춰 움직이는 게 유리합니다: " + mlist(good.slice(0, 3)),
      vary(c, "job_move", [
        "먼 거리보다 통근이 가능한 범위에서 자리를 옮기는 편이 생활 만족도가 높습니다.",
        "출장이나 파견처럼 잠시 떠나는 이동이 오히려 커리어에 도움이 됩니다.",
        "이동을 결정할 때는 연봉보다 출퇴근 시간과 성장 가능성을 함께 보세요."
      ])
    ]]);
    S.push(["지역 변화와 운의 흐름", [
      "이 사주에서 운이 열리는 방향은 " + ELEM[c.ys].direction + "이고 기운이 보강되는 색은 " + ELEM[c.ys].colors + "입니다.",
      c.ys_ko + " 기운이 강한 곳(예: " + ELEM[c.ys].direction + " 방향의 " + ELEM[c.ys].season + " 분위기" + ")에서 생활하면 판단이 맑아지고 일이 풀리기 쉽습니다.",
      "반대로 " + c.strong_ko + " 기운이 강한 지역에서 오래 지내면 피로가 쌓일 수 있습니다."
    ]]);
    S.push(["해외 이동 가능성", [
      c.ys_ko + " 기운은 해외와도 인연이 닿기 쉬운 기운입니다. " + ((c.ys === 0 || c.ys === 4) ? "확장과 이동의 기운이라" : "변화와 적응의 기운이라"),
      vary(c, "abroad", [
        "해외 이동은 기운이 열리는 해에 인연이 닿기 쉽습니다. 어학과 비자 같은 실무 준비가 관건입니다.",
        "해외 체류는 길게보다 짧게 경험해 보는 방식이 이 사주에 잘 맞습니다.",
        "해외와 인연이 닿으려면 정보와 사람을 통해 기회를 잡게 됩니다. 관련 모임에 눈을 떼지 마세요."
      ]),
      c.ys_ko + " 기운이 부족해지면 낯선 환경에서 적응이 힘들 수 있으니, 몸과 마음의 컨디션을 먼저 챙기세요."
    ]]);
    S.push(["대운·세운으로 보는 이동운", [
      p_daewoon(c),
      p_seun(c, s_now),
      "이어서 " + p_seun(c, s_next, false)
    ]]);
    S.push(["이동·이사운 종합 조언", [
      c.call + "의 이동운은 " + c.ys_ko + " 기운을 키우는 방향으로 움직일 때 열립니다. " + vary(c, "move_advice", [
        "이사는 " + mlist(good.slice(0, 2)) + "에 계획하고 " + mlist(good.slice(0, 2)) + "에 실행하는 순서가 안전합니다.",
        "새 거처를 고를 때는 채광과 통풍, 주변 소음을 직접 확인하세요. 체질에 맞는 집이 운을 돕습니다.",
        "이동 후 첫 달은 생활 리듬을 새로 맞추는 시간으로 여유를 두세요."
      ])
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 인간관계운 ═══════════════════════════ */

  function b_relation(c) {
    var dp = c.day_p;
    var sy = c.strength;
    var s_now = c.seun_now, s_next = c.seun_next;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var S = [];
    S.push(["타고난 인간관계 성향", [
      p_chart(c),
      dp.relation,
      "인간관계의 기본 성향은 " + vary(c, "rel_style", [
        "처음에는 낯을 가리지만 한 번 친해지면 끝까지 곁을 지키는 편입니다.",
        "누구에게나 무난하게 잘 보이지만, 속마음을 털어놓는 사람은 몇 명 되지 않습니다.",
        "분위기를 읽는 눈치가 있어 갈등을 피하려다가 속으로 지치기 쉽습니다."
      ])
    ]]);
    S.push(["사람복과 귀인운", [
      dp.name + " 일간의 사람복은 " + ((sy.band === "weak" || sy.band === "mid_weak")
        ? "있는 편입니다. 어려울 때 손을 내미는 사람이 생기는 사주입니다."
        : "본인이 베풀수록 돌아오는 구조입니다."),
      "귀인은 " + c.ys_ko + " 기운이 있는 사람, 즉 " + ELEM[c.ys].trait + "의 결을 가진 사람입니다.",
      "십성으로 보면 " + (p_god_group(c, "인성", "trait") || p_god_group(c, "비겁", "trait") || "원국에 사람을 돕는 인성·비겁 기운이 옅어 스스로 관계를 만들어 가는 타입입니다.")
    ]]);
    S.push(["직장과 사회생활 인간관계", [
      vary(c, "work_rel", [
        "직장에서는 윗사람에게 인정받기 쉬운 편입니다. 다만 동료와의 경쟁심이 앞서면 신뢰를 잃기 쉬우니 경계하세요.",
        "동료와 두루 잘 지내는 편이지만, 일의 공을 나눌 때 서운함이 생길 수 있습니다. 기록을 남기는 습관이 도움이 됩니다.",
        "상사와의 관계에서 예의와 소통을 중요하게 여깁니다. 의견이 다르면 결론보다 이유로 설득하세요."
      ]),
      ELEM[c.ys].trait + " 분위기의 동료, 즉 " + ELEM[c.ys].trait + "의 결을 가진 사람과 가까이 지내면 직장 운이 올라갑니다."
    ]]);
    S.push(["갈등이 생기는 원인", [
      "이 사주에서 갈등이 생기는 원인은 " + vary(c, "rel_conflict", [
        "서운한 것을 말하지 않고 쌓아 두었다가 한꺼번에 터뜨리는 데 있습니다.",
        "옳고 그름을 분명히 가리려는 성향이 상대에게는 고집으로 비칠 수 있습니다.",
        "상대에게 기대하는 기준이 높아 실망이 되기 쉽습니다. 기대를 말로 하지 않으면 오해가 생깁니다."
      ]),
      c.strong_ko + " 기운이 넘치는 달(" + mlist(bad.slice(0, 2)) + ")에는 말다툼이 커지기 쉬우니 표현을 부드럽게 다듬으세요."
    ]]);
    S.push(["좋은 인연을 만나는 시기", [
      s_now.year + "년은 " + s_now.ko + " 기운이 들어와 " +
        ((GOD_GROUP[s_now.god_stem] === "인성" || GOD_GROUP[s_now.god_stem] === "비겁" || GOD_GROUP[s_now.god_stem] === "식상")
          ? "사람을 만나기에 좋은 시기입니다."
          : "새 사람을 사귀기보다 기존 관계를 정리하기 좋은 시기입니다."),
      "인연의 문이 열리는 달은 " + mlist(good.slice(0, 3)) + "입니다.",
      c.ys_ko + " 기운이 드는 사람을 가까이 두세요. " + ELEM[c.ys].trait + "의 결을 가진 사람이 이 사주의 귀인입니다."
    ]]);
    S.push(["대운·세운으로 보는 인간관계운", [
      p_daewoon(c),
      p_seun(c, s_now)
    ]]);
    S.push(["인간관계운 종합 조언", [
      c.call + "의 인간관계운은 " + c.ys_ko + " 기운을 나누는 데서 열립니다. " + vary(c, "rel_advice", [
        "먼저 연락하고 먼저 챙겨 주는 사람이 결국 사람복이 쌓입니다.",
        "관계의 선을 분명히 하되, 서운함은 그날 짧게 말로 꺼내세요.",
        "좋은 사람에게는 시간을 아끼지 말고, 소모적인 관계는 조용히 거리를 두세요."
      ])
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 무료사주 ═══════════════════════════ */

  function b_free(c) {
    var dp = c.day_p, ep = c.elem_p;
    var sy = c.strength;
    var s_now = c.seun_now;
    var gb = good_bad_months(c.months_now);
    var good = gb[0], bad = gb[1];
    var S = [];
    S.push(["사주 원국과 타고난 기질", [p_chart(c), dp.core]]);
    S.push(["성격과 강점", [dp.strength, dp.weakness]]);
    S.push(["직업운과 사회운", [
      dp.work,
      c.ys_ko + " 기운이 드는 분야가 잘 맞습니다: " + ELEM[c.ys].field
    ]]);
    S.push(["재물운", [
      dp.money,
      "돈은 " + c.ys_ko + " 기운이 들어오는 때에 잘 모입니다."
    ]]);
    S.push(["연애운", [dp.love]]);
    S.push(["건강운", [dp.health, ep.habit + "이 체질 관리에 도움이 됩니다."]]);
    S.push(["올해의 운세 흐름 — " + s_now.year + "년 " + s_now.ko + "년 (" + c.seun_prev.year + "년 비교)", [
      p_seun(c, s_now, false),
      year_compare_text(c),
      "기운이 열리는 달은 " + mlist(good.slice(0, 2)) + "이고, 조심할 달은 " + mlist(bad.slice(0, 2)) + "입니다."
    ]]);
    S.push(["종합 총평", [
      c.call + "의 사주는 " + dp.name + " 일간에 강약은 " + sy.label + "이며, 필요한 기운(용신)은 " + c.ys_ko + "입니다.",
      "전체적인 풀이와 15개 주제별 상담은 유료 사주풀이에서 이어집니다."
    ]]);
    var ex = p_extra_section(c);
    if (ex) S.splice(0, 0, ex);
    return S;
  }

  /* ═══════════════════════════ 추가 질문 답변 ═══════════════════════════ */

  var FOLLOW_CATS = [
    ["이직", ["이직", "퇴사", "옮기", "전직", "커리어", "직장 옮"]],
    ["재회", ["재회", "전남", "전여", "전 애인", "전 연인", "다시 만", "이별", "헤어"]],
    ["연애", ["연애", "사랑", "좋아하는 사람", "썸", "고백", "인연", "매력", "이성"]],
    ["결혼", ["결혼", "혼인", "배우자", "남편", "아내", "신랑", "신부", "상견례", "약혼"]],
    ["재물", ["돈", "재물", "재산", "투자", "주식", "부동산", "대출", "월급", "연봉", "수입", "저축", "보증", "빚", "코인", "적금", "지출"]],
    ["사업", ["사업", "창업", "독립", "장사", "부업", "프리랜서", "가게", "동업"]],
    ["건강", ["건강", "아프", "병", "수면", "불면", "스트레스", "다이어트", "운동", "체력", "우울", "피로", "지치", "피곤", "무기력", "번아웃"]],
    ["이동", ["이사", "이민", "유학", "해외", "이동", "전학", "거주", "집을", "집 옮"]],
    ["시험", ["시험", "합격", "공부", "자격증", "입시", "수능", "논문", "면접"]],
    ["자녀", ["자녀", "아이", "아들", "딸", "임신", "출산", "육아"]],
    ["인간관계", ["인간관계", "친구", "사람", "갈등", "귀인", "모임", "소개팅", "인복", "상사", "동료"]],
    ["직장", ["직장", "회사", "승진", "조직", "취업", "구직"]],
    ["성격", ["성격", "기질", "장점", "단점", "성향", "적성", "재능"]]
  ];

  function _pick_year(c, q) {
    var m = q.match(/20\d\d/);
    if (m) {
      var y = parseInt(m[0], 10);
      if (y >= 1990 && y <= 2100) return y;
    }
    if (q.indexOf("내년") !== -1) return c.seun_year_now + 1;
    if (q.indexOf("올해") !== -1 || q.indexOf("금년") !== -1) return c.seun_year_now;
    if (q.indexOf("작년") !== -1 || q.indexOf("지난해") !== -1) return c.seun_year_now - 1;
    return c.target_year;
  }

  function _seun_of(c, year) {
    if (year === c.seun_year_now) return c.seun_now;
    if (year === c.seun_year_now + 1) return c.seun_next;
    return seun_for_year(c.pillars, year);
  }

  function _timing_text(c, year) {
    var ms = month_flow(c, year);
    var gb = good_bad_months(ms);
    return year + "년 안에서는 " + mlist(gb[0].slice(0, 3)) + "에 기운이 열리고, " + mlist(gb[1].slice(0, 2)) + "에는 한 박자 늦추는 게 좋습니다";
  }

  /** 추가 질문에 사주 데이터를 근거로 답한다. c는 prepare()된 컨텍스트. */
  function answer_follow(c, q) {
    q = String(q || "").trim();
    if (!q) return "궁금하신 내용을 한 줄로 적어 주시면 사주 원국과 지금의 흐름에 맞춰 답해 드리겠습니다.";
    var cats = [];
    for (var ci = 0; ci < FOLLOW_CATS.length; ci++) {
      var cat0 = FOLLOW_CATS[ci][0], keys = FOLLOW_CATS[ci][1];
      for (var ki = 0; ki < keys.length; ki++) {
        if (q.indexOf(keys[ki]) !== -1) { cats.push(cat0); break; }
      }
    }
    var year = _pick_year(c, q);
    var s = _seun_of(c, year);
    var ms = month_flow(c, year);
    var gb = good_bad_months(ms);
    var good = gb[0], bad = gb[1];
    var dp = c.day_p;
    var sy = c.strength;
    var q_short = q.length <= 46 ? q : q.slice(0, 46) + "…";
    var paras = [];

    var open_line = vary(c, "follow_" + q.slice(0, 10), [
      "'" + q_short + "' — 먼저 여쭤보신 것부터 짚어 보겠습니다.",
      "'" + q_short + "'에 대해 사주 원국과 " + year + "년 흐름을 함께 놓고 말씀드리겠습니다.",
      "질문하신 '" + q_short + "', 사주에서 보이는 근거를 먼저 정리해 드리겠습니다."
    ]);

    // 1) 사주 근거
    var basis = c.call + "의 일간은 " + dp.name + "(" + dp.hanja + ")이고 강약은 " + sy.label + "이며, 필요한 기운(용신)은 " +
      c.ys_label + "입니다. " + year + "년은 " + s.pillar + "(" + s.ko + ")년으로 천간 " + s.god_stem + " 기운과 지지 " + s.god_branch + " 기운이 들어옵니다.";
    if (c.dw_now) {
      basis += " 지금은 " + c.dw_now.pillar + " 대운(" + c.dw_now.start_age + "~" + c.dw_now.end_age + "세) 안에 있습니다.";
    }
    if (year === c.focus_year && c.seun_prev && c.seun_target) {
      basis += " " + year_compare_text(c);
    }

    if (!cats.length) {
      var top = TEN_GOD[c.top_gods[0][0]];
      paras.push(open_line);
      paras.push(basis + " 질문에 바로 해당하는 키워드가 사주에 뚜렷하게 잡히지 않아, 지금 이 사주의 중심 기운을 기준으로 말씀드리면 — " + top.trait);
      paras.push(GOD_YEAR_TEXT[s.god_stem] + " 평소 선택의 기준을 '" + c.ys_ko + " 기운을 키우는가'에 두시면 방향이 흔들리지 않습니다. " + _timing_text(c, year) + ".");
      paras.push("더 구체적으로 답을 원하시면 이직·연애·돈·건강·이사·시험처럼 주제를 하나 붙여 다시 물어보세요.");
      return P.apply(null, paras);
    }

    var cat = cats[0];
    var lines = [];
    var i;

    if (cat === "이직") {
      var favorable = (GOD_GROUP[s.god_stem] === "관성" || GOD_GROUP[s.god_stem] === "재성" || GOD_GROUP[s.god_stem] === "식상");
      var verdict = favorable
        ? (year + "년은 옮기는 쪽에 힘이 실리는 해입니다. 조건이 맞고 다음 자리가 어느 정도 정해졌다면 움직여 볼 만합니다.")
        : (year + "년은 서두르기보다 준비하는 해가 맞습니다. 다음 자리를 확정한 뒤에 옮기거나, 남아서 실력을 쌓은 뒤 내년을 노리는 편이 안전합니다.");
      lines.push(verdict);
      lines.push("근거를 보면 " + s.ko + "(" + s.pillar + ") 기운이 일간 " + dp.name + "에 대해 " + GOD_GROUP[s.god_stem] + " 자리에 해당합니다. " + GOD_YEAR_TEXT[s.god_stem]);
      lines.push("지금은 " + (c.dw_now ? c.dw_now.pillar : "첫 대운 전") + " 대운 안이라 " + c.ys_ko + " 기운을 키우는 쪽으로 움직일 때 " +
        (favorable ? "옮길 때는 연봉보다 역할과 성장 가능성을 먼저 보세요." : "퇴사는 다음 자리를 확정한 뒤에 하세요."));
      lines.push("시기는 " + ("지원·면접은 " + mlist(good.slice(0, 3)) + "에 배치하고, " + mlist(bad.slice(0, 2)) + "에는 결정을 미루세요") + "입니다. " +
        (favorable ? "기운이 열리는 달에 조건 협상까지 끝내 두는 게 좋습니다." : "주의할 달에 충동적인 사표를 내지 않도록 조심하세요."));
    } else if (cat === "직장") {
      lines.push(year + "년 직장운은 " + s.ko + " 기운이 이끕니다. " + GOD_YEAR_TEXT[s.god_stem]);
      lines.push("승진·평가에서는 조직에서는 " + ((GOD_GROUP[s.god_stem] === "관성" || GOD_GROUP[s.god_stem] === "식상") ? "성과를 숫자로 보여 주는 사람이 인정받기 쉽습니다." : "신뢰가 쌓이는 사람이 인정받기 쉽습니다."));
      lines.push("귀인운은 " + c.ys_ko + " 기운이 드는 사람, 즉 " + ELEM[c.ys].trait + "의 결을 가진 쪽 사람에게서 옵니다.");
      lines.push(_timing_text(c, year) + ".");
    } else if (cat === "재회") {
      if (c.partner) {
        var cp = c.compat;
        var d = cp.detail;
        lines.push("두 사람의 궁합 점수는 " + cp.score + "점('" + cp.band + "')이고, 일지 관계는 " + d.day_branch[0].name + "입니다. " + d.day_branch[0].desc);
        lines.push("재회 가능성은 " + (cp.score >= 65
          ? "중간보다 조금 높은 편입니다. 다만 이별의 원인이 해소되지 않으면 같은 결말을 반복할 수 있습니다."
          : (cp.score >= 50
            ? "중간 정도입니다. 끌림만큼 부딪힘도 있어 달라진 모습을 보여 주는 게 관건입니다."
            : "낮은 편입니다. 상대는 이미 새로운 방향을 보고 있을 가능성이 큽니다.")));
      } else {
        lines.push("상대방 생년월일을 함께 넣어 '재회운'으로 풀이하면 두 사람의 일지 관계까지 자세히 볼 수 있습니다. 지금은 본인 사주만으로 말씀드리면 —");
      }
      lines.push("본인에게 " + year + "년 " + s.ko + " 기운이 들어와 " + GOD_YEAR_TEXT[s.god_stem]);
      lines.push("연락운은 " + mlist(good.slice(0, 3)) + "에 열립니다. 감정의 이야기보다 짧은 안부로 시작하고, 상대의 속도를 기다리세요.");
      lines.push(mlist(bad.slice(0, 2)) + "에는 충동적인 연락이나 감정적인 말을 삼가세요. 상대의 마음을 단정하지 말고, 본인이 달라진 모습으로 다가가는 게 가장 좋은 방법입니다.");
    } else if (cat === "연애") {
      lines.push(year + "년 연애운은 " + s.ko + " 기운이 들어와 " +
        ((GOD_GROUP[s.god_stem] === "식상" || GOD_GROUP[s.god_stem] === "재성" || GOD_GROUP[s.god_stem] === "관성")
          ? "새 인연이 들어오기 좋은 해입니다."
          : "기존 인연을 정리하고 마음을 가다듬기 좋은 해입니다."));
      lines.push(dp.love);
      lines.push("인연운이 열리는 달은 " + mlist(good.slice(0, 3)) + "이고, 감정이 예민해지기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다.");
      lines.push("잘 맞는 상대는 " + c.ys_ko + " 기운을 가진, " + ELEM[c.ys].trait + "의 결이 있는 사람입니다.");
    } else if (cat === "결혼") {
      var spouse = _spouse_god(c);
      lines.push(year + "년 결혼운은 " + s.ko + " 기운을 타고 " +
        ((GOD_GROUP[s.god_stem] === "관성" || GOD_GROUP[s.god_stem] === "재성" || GOD_GROUP[s.god_stem] === "인성")
          ? "약속·상견례·혼인 같은 공적인 결정을 잡기에 유리한 해입니다."
          : "서두르기보다 상대를 더 알아가기에 좋은 해입니다."));
      lines.push("배우자궁은 일지 " + BRANCHES[c.day_branch] + "이고, " + c.gender + " 사주의 배우자 기운은 " +
        (c.gender === "남성" ? "재성" : "관성") + "입니다. " +
        (spouse ? TEN_GOD[spouse].trait : "원국에 배우자 기운이 뚜렷하지 않아 인연이 조금 늦게 들어오는 편입니다."));
      lines.push("잘 맞는 배우자는 " + c.ys_ko + " 기운을 가진 사람이고, 중요한 결정은 " + mlist(good.slice(0, 2)) + "에 잡는 게 좋습니다.");
    } else if (cat === "재물") {
      lines.push(year + "년 재물운은 " + s.ko + " 기운으로 설명됩니다. " + GOD_YEAR_TEXT[s.god_stem]);
      lines.push("이 사주는 " + dp.money);
      lines.push("돈이 들어오는 달은 " + mlist(good.slice(0, 3)) + "이고, 지출이 새기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다. 수입이 생기면 자동 이체로 먼저 떼어 두세요.");
      lines.push(c.ys_ko + " 기운을 키우는 지출(배움·건강·도구)은 오히려 남는 돈이 됩니다. 반대로 " + c.strong_ko + " 기운이 넘치는 달에는 큰 투자·보증을 피하세요.");
    } else if (cat === "사업") {
      lines.push(year + "년은 " + s.ko + " 기운이 들어와 창업·독립에는 " +
        ((GOD_GROUP[s.god_stem] === "재성" || GOD_GROUP[s.god_stem] === "식상")
          ? "기회가 보이는 해입니다. 다만 준비되지 않은 상태에서 뛰어들면 자금이 먼저 마릅니다."
          : "신중해야 하는 해입니다. 준비와 검증의 시간으로 쓰세요."));
      lines.push(dp.work);
      lines.push("최소 6개월치 생활비와 사업 자금을 따로 마련하고, 동업은 말보다 계약서를 먼저 쓰는 사람과 하세요.");
      lines.push("시기는 " + mlist(good.slice(0, 3)) + "이 좋고, " + mlist(bad.slice(0, 2)) + "에는 큰 계약이나 투자를 미루세요.");
    } else if (cat === "건강") {
      lines.push(year + "년 건강은 " + c.ys_ko + " 기운이 " +
        ((c.ys === s.elem_stem || c.ys === s.elem_branch) ? "들어와 회복을 돕는" : "얇아져 관리를 필요로 하는") + " 해입니다. " + dp.health);
      lines.push("체질상 취약한 곳은 " + c.elem_p.organ + "이고, " + c.strong_ko + " 기운이 넘치면 " + ELEM[sy.strongest].organ + " 계통에 무리가 오기 쉽습니다.");
      lines.push("관리법은 " + ELEM[c.ys].habit + ".");
      lines.push("컨디션이 떨어지기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "이고, 회복에 좋은 달은 " + mlist(good.slice(0, 2)) + "입니다. 증상이 이어지면 반드시 의료진과 상담하세요.");
    } else if (cat === "이동") {
      lines.push(year + "년 이동운은 " + s.ko + " 기운이 들어와 " +
        ((GOD_GROUP[s.god_stem] === "재성" || GOD_GROUP[s.god_stem] === "식상" || GOD_GROUP[s.god_stem] === "관성") ? "이사·이동에 힘이 실리는 해입니다." : "거처를 정리하기 좋은 해입니다."));
      lines.push("이 사주에 운이 열리는 방향은 " + ELEM[c.ys].direction + ", 보강되는 색은 " + ELEM[c.ys].colors + "입니다.");
      lines.push("이사하기 좋은 달은 " + mlist(good.slice(0, 3)) + "이고, 서두르면 손해 보기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다.");
      lines.push("새 거처는 채광과 통풍, 주변 소음을 직접 확인하고 정하세요. 체질에 맞는 집이 운을 돕습니다.");
    } else if (cat === "시험") {
      lines.push(year + "년 합격운은 " + s.ko + " 기운을 받아 " +
        ((GOD_GROUP[s.god_stem] === "인성" || GOD_GROUP[s.god_stem] === "관성" || GOD_GROUP[s.god_stem] === "식상")
          ? "시험에 힘이 실리는 해입니다."
          : "실력을 다지는 해입니다. 준비가 충분하면 결과가 따라옵니다."));
      lines.push("이 사주는 " + (p_god_group(c, "인성", "trait") || "스스로 반복해 익히는 학습법이 잘 맞습니다."));
      lines.push("집중이 잘 되는 달은 " + mlist(good.slice(0, 3)) + "이고, 실수하기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다. 시험 일정은 가능하면 앞쪽에 배치하세요.");
      lines.push("면접·발표에서는 " + ((sy.band === "weak" || sy.band === "mid_weak") ? "차분하게 핵심부터 말하는 것이 강점입니다." : "자신감을 살리되 1분 안에 요약하세요."));
    } else if (cat === "자녀") {
      lines.push(year + "년 자녀운은 " + s.ko + " 기운이 들어와 " +
        ((GOD_GROUP[s.god_stem] === "식상" || GOD_GROUP[s.god_stem] === "인성")
          ? "자녀와 관련된 기쁜 일이 생기기 좋은 해입니다."
          : "자녀 계획을 서로 건강을 챙기며 준비하기 좋은 해입니다."));
      lines.push("자녀운은 식상과 시주로 보는데, 이 사주의 식상 기운은 이렇습니다. " + (p_god_group(c, "식상", "trait") || "식상이 뚜렷하지 않아 인연이 늦게 오는 편이지만 그만큼 정이 깊습니다."));
      lines.push("기운이 열리는 달은 " + mlist(good.slice(0, 3)) + "입니다.");
    } else if (cat === "인간관계") {
      lines.push(year + "년은 " + s.ko + " 기운이 들어와 " +
        ((GOD_GROUP[s.god_stem] === "인성" || GOD_GROUP[s.god_stem] === "비겁" || GOD_GROUP[s.god_stem] === "식상")
          ? "사람을 만나기에 좋은 시기입니다."
          : "새 사람을 사귀기보다 기존 관계를 정리하기 좋은 시기입니다."));
      lines.push(dp.relation + " 귀인은 " + c.ys_ko + " 기운이 있는 사람, 즉 " + ELEM[c.ys].trait + "의 결을 가진 사람입니다.");
      lines.push("인연이 열리는 달은 " + mlist(good.slice(0, 3)) + "이고, 말다툼이 커지기 쉬운 달은 " + mlist(bad.slice(0, 2)) + "입니다.");
      lines.push("서운함을 쌓아 두지 말고 그날 짧게 말로 꺼내는 습관이 사람복을 키웁니다.");
    } else if (cat === "성격") {
      lines.push(dp.name + " 일간의 타고난 성향은 이렇습니다. " + dp.core);
      lines.push("강점은 " + dp.strength + " 약점은 " + dp.weakness);
      lines.push("십성으로 보면 " + (top_god_text(c, 2) ? (top_god_text(c, 2) + ".") : "여러 기운이 고루 섞여 있습니다."));
      lines.push(c.ys_ko + " 기운을 키우면 장점이 살고 약점이 줄어듭니다. " + ELEM[c.ys].habit);
    }

    paras.push(open_line);
    paras.push(basis);
    for (i = 0; i < lines.length; i++) paras.push(lines[i]);

    // 질문에 '언제/시기'가 있으면 시기 문단 보강
    var timingKeys = ["언제", "시기", "몇 월", "몇월", "몇 년", "몇년", "달"];
    for (i = 0; i < timingKeys.length; i++) {
      if (q.indexOf(timingKeys[i]) !== -1) {
        paras.push(year + "년 월별로 보면, " + mlist(good.slice(0, 3)) + "에 가장 힘이 실리고 " + mlist(bad.slice(0, 2)) +
          "에 조심하는 게 좋습니다. 큰 결정은 열리는 달에, 확인과 점검은 주의할 달에 배치하세요.");
        break;
      }
    }

    // 마무리 조언 한 줄
    paras.push(vary(c, "follow_end_" + cat, [
      "정리하면, 사주는 타고난 흐름을 알려 줄 뿐 결정은 본인의 몫입니다. 위에 짚은 시기와 근거를 기준으로 움직이시면 실수를 줄일 수 있습니다.",
      "사주에서 보이는 근거는 여기까지입니다. 판단의 기준을 " + c.ys_ko + " 기운을 키우는 쪽에 두시면 방향이 흔들리지 않습니다.",
      "다른 궁금한 점이 있으면 이어서 물어보세요. 같은 사주 원국을 놓고 맥락에 맞춰 답해 드리겠습니다."
    ]));
    return P.apply(null, paras);
  }

  /* ═══════════════════════════ 결과 조립 ═══════════════════════════ */

  var TOPIC_BUILDERS = {
    "종합사주": b_jonghap,
    "신년운세": b_sinnyeon,
    "연인궁합": b_gunghap,
    "결혼운": b_marriage,
    "연애운": b_love,
    "재회운": b_jaehoe,
    "재물운": b_money,
    "건강운": b_health,
    "취업·직장운": b_job,
    "이직운": b_jump,
    "자녀운": b_child,
    "합격운": b_pass,
    "이동·이사운": b_move,
    "인간관계운": b_relation,
    "무료사주": b_free
  };

  /* ═══════════════════════════ 주제별 깊이 보강 문단 ═══════════════════════════ */

  function _dw_god(c) {
    return c.dw_now ? c.dw_now : null;
  }

  function _best_month_detail(c, ms) {
    ms = ms || c.months_now;
    var gb = good_bad_months(ms);
    return [gb[0][0], gb[1][0]];
  }

  function _tx_trait(c) {
    var g = c.top_gods[0][0];
    return "십성이 강하게 잡힌 만큼 그 기운이 과해질 때 약점이 드러납니다. " + TEN_GOD[g].care + " " + c.strong_ko + " 기운을 의식적으로 덜어내는 태도가 성격의 균형을 잡아 줍니다.";
  }

  function _tx_job(c) {
    var d = _dw_god(c);
    if (!d) return "첫 대운 전이라 아직 타고난 기운이 환경을 통해 드러나는 시기입니다. 주변 어른과 스승의 조언을 곁에 두세요.";
    return "지금 대운(" + d.pillar + ")의 " + d.god_stem + " 기운은 직업에서 이렇게 작용합니다. " + TEN_GOD[d.god_stem].work;
  }

  function _tx_money(c) {
    var have = god_or_absent(c, "재성");
    if (have.length) {
      var g = have[0][0];
      return "재물에서 특히 조심할 점은 " + TEN_GOD[g].care + " 돈이 들어오는 달(" + mlist(good_bad_months(c.months_now)[0].slice(0, 2)) +
        ")에는 지출을 먼저 정해 두고, " + c.ys_ko + " 기운을 키우는 지출(배움·건강·도구)에 비중을 두세요.";
    }
    return "원국에 재성이 뚜렷하지 않아 돈은 전문성과 직업을 통해 들어오는 구조입니다. " + c.ys_ko + " 기운을 키우는 지출(배움·건강·도구)이 오히려 남는 돈으로 돌아옵니다.";
  }

  function _tx_rel(c) {
    return "관계에서는 " + c.ys_ko + " 기운이 있는 사람과 오래 가는 인연이 됩니다. " + c.seun_now.year + "년에는 " +
      mlist(good_bad_months(c.months_now)[0].slice(0, 2)) + "에 인연이 열리고 " +
      mlist(good_bad_months(c.months_now)[1].slice(0, 2)) + "에 말다툼이 생기기 쉽습니다.";
  }

  function _tx_love(c) {
    return c.seun_now.year + "년 인연운이 열리는 달은 " + mlist(good_bad_months(c.months_now)[0].slice(0, 2)) + "이고, 감정이 예민해지기 쉬운 달은 " +
      mlist(good_bad_months(c.months_now)[1].slice(0, 2)) + "입니다.";
  }

  function _tx_marry(c) {
    return c.seun_now.year + "년 결혼·약속·상견례 같은 자리는 " + mlist(good_bad_months(c.months_now)[0].slice(0, 2)) + "에 잡는 게 좋고, " +
      mlist(good_bad_months(c.months_now)[1].slice(0, 2)) + "에는 큰 결정을 미루세요.";
  }

  function _tx_health(c) {
    var w = c.strength.weakest;
    return "부족한 " + ELEMS[w] + " 기운은 몸에서 " + ELEM[w].organ + " 계통으로 나타납니다. " + ELEM[w].habit + "이 이 계통을 도와줍니다.";
  }

  function _tx_yongsin(c) {
    return "용신이 " + c.ys_ko + "인 사람은 " + c.ys_ko + " 기운을 가진 사람과 함께 일할 때 일이 잘 풀립니다. " + ELEM[c.ys].trait + " 분야의 사람을 가까이 두세요.";
  }

  function _tx_daymood(c) {
    return "한 달의 흐름도 같은 원리입니다. 기운이 열리는 달에 새 일을 시작하고, 조심할 달에 정리와 점검을 하면 훨씬 수월합니다.";
  }

  function _tx_year_apply(c) {
    var bm = _best_month_detail(c);
    var g = bm[0], b = bm[1];
    var s = c.seun_now;
    return s.year + "년 " + s.ko + "년은 천간 " + s.god_stem + "·지지 " + s.god_branch + " 기운이 함께 들어옵니다. " + year_compare_text(c) +
      " 가장 기운이 열리는 달은 " + g.month + "월(" + g.pillar + ")이고 조심할 달은 " + b.month + "월(" + b.pillar + ")입니다.";
  }

  /** 이미 2026년 비교 문단이 있는 섹션에 붙이는 월별 요약. */
  function _tx_year_month(c) {
    var bm = _best_month_detail(c);
    var g = bm[0], b = bm[1];
    var s = c.seun_now;
    return s.year + "년 " + s.ko + "년 안에서 가장 기운이 열리는 달은 " + g.month + "월(" + g.pillar + ")이고 조심할 달은 " + b.month + "월(" + b.pillar + ")입니다.";
  }

  function _tx_sinnyeon_money(c) {
    var ms = c.months_target;
    var bm = _best_month_detail(c, ms);
    var g = bm[0], b = bm[1];
    return "특히 " + g.month + "월(" + g.pillar + ", " + g.god + ")이 재물운이 가장 좋은 달이고, " +
      b.month + "월(" + b.pillar + ", " + b.god + ")은 지출이 새기 쉬우니 점검을 두 번 하세요.";
  }

  function _tx_sinnyeon_half(c) {
    var ms = c.months_target;
    var gb = good_bad_months(ms);
    var good = gb[0];
    var lines = [];
    for (var i = 0; i < good.length && i < 4; i++) {
      var m = good[i];
      lines.push(m.month + "월(" + m.pillar + "·" + m.god + ")은 " + m.god + " 기운으로 " + TEN_GOD[m.god].keyword + "의 달");
    }
    return lines.join(" ") + " 이 달들에 중요한 일정을 배치하세요.";
  }

  function _tx_sinnyeon_love(c) {
    var dp = c.day_p;
    return "연애에서 상대에게 보이는 매력은 " + dp.strength + " " + c.seun_target.year + "년은 " + c.seun_target.ko + " 기운이 들어와 " +
      ((c.seun_target.god_stem === "식신" || c.seun_target.god_stem === "상관") ? "표현할 때 인연이 열리는 해입니다." : "조용히 관계가 깊어지는 해입니다.");
  }

  function _tx_gunghap_future(c) {
    var cp = c.compat;
    return "두 사람의 궁합을 점수 이상으로 받아들이는 태도가 중요합니다. 궁합 점수 " + cp.score + "점은 타고난 기운의 출발점입니다. 이후의 관계는 두 사람이 함께 만드는 대화와 생활 리듬에 달려 있습니다.";
  }

  function _mg(c, ms) {
    return good_bad_months(ms || c.months_now);
  }

  function _tx_chart(c) {
    var me = c.month_elem;
    var pct = Math.trunc(Saju.pyRound(c.strength.pct[me]));
    return "월지 " + c.bmonth_ko + "의 " + ELEMS[me] + " 기운은 " + pct + "%로 원국에서 " + (pct >= 25 ? "두터운 편" : "보통인 편") +
      " 사회적 환경과 사람을 대하는 기본 바탕이 됩니다. " +
      (pct >= 30 ? ELEM[me].over : (pct < 12 ? ELEM[me].under : "이 기운이 들어오는 해와 달에 일이 풀리기 쉽습니다."));
  }

  function _tx_gods(c) {
    var tops = c.top_gods.filter(function (p) { return p[1] > 0; }).slice(0, 3).map(function (p) { return p[0]; });
    return "십성 활용법 — " + tops.map(function (g) { return g + ": " + TEN_GOD[g].care; }).join(" ");
  }

  function _tx_job2(c) {
    var s = c.seun_now;
    return s.year + "년(" + s.ko + ") 직업운은 " + s.god_stem + " 기운이 이끕니다. " + GOD_YEAR_TEXT[s.god_stem];
  }

  function _tx_money2(c) {
    var s = c.seun_now;
    return s.year + "년 재물 흐름은 " + s.god_stem + " 기운으로 설명됩니다. " + GOD_YEAR_TEXT[s.god_stem];
  }

  function _tx_rel2(c) {
    var have = god_or_absent(c, "비겁");
    if (have.length) {
      return "동료·친구 기운이 " + have[0][0] + " 있으니, 경쟁보다 협력으로 풀 때 사람복이 커집니다. " + TEN_GOD[have[0][0]].care;
    }
    return "원국에 비겁이 드러나지 않아 사람에게 쉽게 기대지 않는 편입니다. 먼저 도움을 요청하는 연습이 관계를 넓혀 줍니다.";
  }

  function _tx_love2(c) {
    return "연애에서 가장 잘 맞는 상대는 " + c.ys_ko + " 기운을 가진, " + ELEM[c.ys].trait + "의 결이 있는 사람입니다. " +
      ELEM[c.ys].habit + "을 함께 즐길 수 있는 사람이면 더 좋습니다.";
  }

  function _tx_marry2(c) {
    return "결혼 후에는 부부의 자산과 생활 리듬을 " + c.ys_ko + " 기운이 드는 방향으로 맞춰 보세요. " + ELEM[c.ys].direction +
      " 방향의 집, " + ELEM[c.ys].colors + " 계열의 인테리어가 도움이 됩니다.";
  }

  function _tx_health2(c) {
    return c.seun_now.year + "년 " + c.seun_now.ko + " 기운이 들어오는 만큼 " + ELEM[c.seun_now.elem_stem].organ + " 계통을 특히 살피세요. " +
      vary(c, "tx_health2", [
        "무리한 일정이 겹치는 달에는 수면을 먼저 챙기세요.",
        "식사 시간을 일정하게 지키는 것만으로 컨디션이 달라집니다.",
        "검진이나 치과처럼 미뤄 둔 일을 " + c.seun_now.year + "년 안에 끝내 두면 마음이 가볍습니다."
      ]);
  }

  function _tx_caution(c) {
    var sy = c.strength;
    var ex = sy.excess.length ? sy.excess[0] : sy.strongest;
    return "특히 " + ELEMS[ex] + " 기운이 과해지는 달에는 판단이 급해지기 쉽습니다. " + ELEM[ex].over;
  }

  function _tx_gaewoon(c) {
    return "용신 " + c.ys_ko + " 기운에 해당하는 십성은 " + c.ys_god + "입니다. " + TEN_GOD[c.ys_god].care;
  }

  function _tx_end(c) {
    var s = c.seun_next;
    var s_now = c.seun_now;
    return "다음 해 " + s.year + "년 " + s.pillar + "(" + s.ko + ") 기운은 " + GOD_YEAR_TEXT[s.god_stem].split(".")[0] + "입니다. " +
      s_now.year + "년 " + s_now.ko + "년의 흐름을 이어받아, " + mlist(good_bad_months(c.months_now)[0].slice(0, 2)) + "에 중요한 결정을 배치하면 좋습니다.";
  }

  function _tx_ny_summary(c) {
    var ms = c.months_target;
    var gb = good_bad_months(ms);
    var good = gb[0], bad = gb[1];
    return "월별로는 " + mlist(good.slice(0, 3)) + "에 기운이 열리고 " + mlist(bad.slice(0, 2)) + "에 주의가 필요합니다. 상반기와 하반기의 흐름을 나눠 보면 " +
      (good[0].month <= 6 ? "상반기에 기회가 집중되고 하반기에 정리하는 그림입니다." : "하반기에 기회가 몰리는 해입니다.");
  }

  function _tx_ny_keyword(c) {
    var s = c.seun_target;
    var t1 = TEN_GOD[s.god_stem].trait.replace(/\.+$/, "");
    var t2 = TEN_GOD[s.god_branch].trait.replace(/\.+$/, "");
    return "천간 " + STEMS[s.stem] + " 기운은 " + t1 + ". 지지 " + BRANCHES[s.branch] + " 기운은 " + t2 + ". " + TEN_GOD[s.god_stem].care;
  }

  function _tx_ny_work(c) {
    var ms = c.months_target;
    var gb = good_bad_months(ms);
    return "직장에서 힘이 실리는 달은 " + mlist(gb[0].slice(0, 3)) + "이고, " + mlist(gb[1].slice(0, 2)) + "에는 업무 분장이나 보고 과정에서 실수가 생기기 쉬우니 확인을 두 번 하세요.";
  }

  function _tx_ny_love(c) {
    var gb = good_bad_months(c.months_target);
    return "인연운은 " + mlist(gb[0].slice(0, 2)) + "에 열리고 " + mlist(gb[1].slice(0, 2)) + "에 감정 기복이 커지기 쉽습니다. 좋은 달에는 모임과 소개를 적극적으로 받아들이세요.";
  }

  function _tx_ny_marry(c) {
    var gb = good_bad_months(c.months_target);
    return "가족 행사나 약속을 잡기 좋은 달은 " + mlist(gb[0].slice(0, 2)) + "이고, " + mlist(gb[1].slice(0, 2)) + "에는 감정적인 대화를 피하세요.";
  }

  function _tx_ny_rel(c) {
    var gb = good_bad_months(c.months_target);
    return "새 인연은 " + mlist(gb[0].slice(0, 2)) + "에 들어오기 쉽고, " + mlist(gb[1].slice(0, 2)) + "에는 말다툼이 커지지 않도록 조심하세요.";
  }

  function _tx_ny_health(c) {
    var gb = good_bad_months(c.months_target);
    return "컨디션이 좋은 달은 " + mlist(gb[0].slice(0, 2)) + "이고, 체력이 떨어지기 쉬운 달은 " + mlist(gb[1].slice(0, 2)) + "입니다.";
  }

  function _tx_ny_move(c) {
    var gb = good_bad_months(c.months_target);
    return "이사·계약·시험 일정은 " + mlist(gb[0].slice(0, 2)) + "에, " + mlist(gb[1].slice(0, 2)) + "에는 한 번 더 확인하는 게 좋습니다.";
  }

  function _tx_ny_gaewoon(c) {
    return "용신 " + c.ys_ko + " 기운에 해당하는 십성은 " + c.ys_god + "입니다. " + TEN_GOD[c.ys_god].care;
  }

  function _tx_ny_end(c) {
    var ms = c.months_target;
    var gb = good_bad_months(ms);
    return "이 해의 핵심은 " + c.ys_ko + " 기운을 살리는 것입니다. " + mlist(gb[0].slice(0, 2)) + "에 중요한 결정을 모으고 " + mlist(gb[1].slice(0, 2)) + "에는 속도를 늦추세요.";
  }

  var EXTRA_MAP = {
    "종합사주": [["사주 원국과 타고난 기질", _tx_chart], ["성격과 타고난 성향", _tx_trait], ["성격과 타고난 성향", _tx_gaewoon],
      ["십성으로 보는 재능과 잠재력", _tx_gods], ["직업운과 적성", _tx_job], ["직업운과 적성", _tx_job2],
      ["재물운과 돈의 흐름", _tx_money], ["재물운과 돈의 흐름", _tx_money2],
      ["인간관계와 귀인운", _tx_rel], ["인간관계와 귀인운", _tx_rel2],
      ["연애운", _tx_love], ["연애운", _tx_love2],
      ["결혼운과 배우자운", _tx_marry], ["결혼운과 배우자운", _tx_marry2],
      ["오행과 체질·건강운", _tx_health], ["오행과 체질·건강운", _tx_health2],
      ["올해의 흐름", _tx_year_month], ["조심해야 할 시기와 선택", _tx_caution],
      ["용신 분석과 필요한 기운", _tx_yongsin], ["개운법과 인생 방향", _tx_gaewoon],
      ["종합 총평", _tx_end]],
    "신년운세": [["신년 총운", _tx_ny_summary], ["핵심 키워드", _tx_ny_keyword],
      ["직업운과 직장생활", _tx_ny_work], ["이직·사업운과 새로운 기회", _tx_ny_work],
      ["재물운", _tx_sinnyeon_money], ["연애운과 새로운 인연운", _tx_ny_love],
      ["결혼·가족운", _tx_ny_marry], ["인간관계와 귀인운", _tx_ny_rel], ["건강운", _tx_ny_health],
      ["이동·문서·시험운", _tx_ny_move], ["기회가 들어오는 시기와 주의할 시기", _tx_sinnyeon_half],
      ["개운 방향", _tx_ny_gaewoon], ["종합 총평", _tx_ny_end]],
    "연인궁합": [["궁합 총평", _tx_gunghap_future], ["이별수·위기 시기와 주의점", _tx_year_apply],
      ["서로 부족한 부분과 보완 관계", _tx_yongsin]],
    "결혼운": [["결혼운이 강해지는 시기", _tx_marry], ["결혼운이 강해지는 시기", _tx_year_apply],
      ["인연을 만나는 시기와 경로", _tx_love], ["부부 갈등 요소와 주의점", _tx_caution]],
    "연애운": [["현재 연애운과 새로운 인연운", _tx_love], ["대운·세운으로 보는 연애운 변화", _tx_year_apply],
      ["잘 맞는 이상적인 상대", _tx_love2]],
    "재회운": [["연락운과 다시 이어질 가능성", _tx_love], ["재회 시기 분석", _tx_year_apply]],
    "재물운": [["재물운이 상승하는 시기와 주의할 시기", _tx_money], ["직업운과 수입 상승 가능성", _tx_job],
      ["대운·세운으로 보는 재물 흐름", _tx_year_apply], ["투자운과 자산 형성 방향", _tx_caution]],
    "건강운": [["신체 컨디션의 취약 경향", _tx_health], ["시기별 건강운", _tx_year_apply],
      ["스트레스와 정신적 피로", _tx_health2]],
    "취업·직장운": [["직장생활과 조직 적응", _tx_job], ["이직운과 변화운", _tx_year_apply]],
    "이직운": [["현재 이직운 분석", _tx_year_apply], ["면접운과 합격운", _tx_love]],
    "자녀운": [["대운·세운으로 보는 자녀운", _tx_year_apply]],
    "합격운": [["합격 가능성이 높아지는 시기", _tx_year_apply], ["면접운과 발표운", _tx_daymood]],
    "이동·이사운": [["이사운 분석", _tx_year_apply], ["해외 이동 가능성", _tx_yongsin]],
    "인간관계운": [["좋은 인연을 만나는 시기", _tx_rel], ["사람복과 귀인운", _tx_yongsin],
      ["대운·세운으로 보는 인간관계운", _tx_year_apply]],
    "무료사주": [["올해의 운세 흐름", _tx_year_month]]
  };

  function build_sections(topic, ctx, extra) {
    var c = prepare(ctx, extra || "");
    var builder = TOPIC_BUILDERS[topic];
    if (!builder) throw new Error("알 수 없는 주제입니다: " + topic);
    var S = builder(c);
    var extras = EXTRA_MAP[topic] || [];
    var sections = [];
    for (var i = 0; i < S.length; i++) {
      var title = S[i][0];
      var paras = S[i][1].slice();
      for (var j = 0; j < extras.length; j++) {
        var key = extras[j][0], fn = extras[j][1];
        if (title.indexOf(key) !== -1) {
          var add = "";
          try { add = fn(c); } catch (e) { add = ""; }
          if (add) paras.push(add);
        }
      }
      sections.push({ title: title, body: P.apply(null, paras) });
    }
    return sections;
  }

  function build_title(topic, ctx) {
    if (topic === "신년운세") {
      var c = prepare(ctx);
      var s = c.seun_target;
      return s.year + "년 " + s.ko + "년 신년운세 (" + c.seun_prev.year + "년 비교)";
    }
    if (topic === "종합사주") {
      var c2 = prepare(ctx);
      return "종합사주 풀이 · " + c2.focus_year + "년 운세 (" + c2.compare_year + "년 비교)";
    }
    return topic + " 풀이";
  }

  /* ═══════════════════════════ 요청 → 풀이(앱 없이도 쓸 수 있는 상위 API) ═══════════════════════════ */

  function _fmtNow(nowMs) {
    return Saju.fmtKST(nowMs, true);
  }

  /**
   * app.py api_read 의 순수 함수 버전.
   * data: {topic, name, birth:{date,cal,time_idx,gender}, partner:{...}, extra}
   * 반환: 읽기 객체(저장 전) — id 없음
   */
  function buildReading(data, nowMs) {
    data = data || {};
    if (nowMs === undefined || nowMs === null) nowMs = Date.now();
    var topic = String(data.topic || "").trim();
    if (!Object.prototype.hasOwnProperty.call(TOPICS, topic)) {
      throw new Error("보고 싶은 운세 주제를 골라 주세요.");
    }
    var metaTopic = TOPICS[topic];
    var name = String(data.name || "").trim().slice(0, 20);
    var birth = data.birth || {};
    if (!birth.date) throw new Error("생년월일을 입력해 주세요.");
    if (!birth.gender) throw new Error("성별을 선택해 주세요.");
    var birthIn = {
      date: birth.date, cal: birth.cal || "양력",
      time_idx: birth.time_idx || 0, gender: birth.gender, name: name
    };
    var partnerIn = null;
    if (metaTopic.partner) {
      var p = data.partner || {};
      if (!p.date) throw new Error("상대방 생년월일을 입력해 주세요. 모르시면 다른 주제를 선택해 주세요.");
      partnerIn = {
        date: p.date, cal: p.cal || "양력", time_idx: p.time_idx || 0,
        gender: p.gender || "", name: String(p.name || "").trim().slice(0, 20)
      };
    }
    var extra = String(data.extra || "").trim().slice(0, MAX_QUESTION);

    var ctx = Saju.full_context(birthIn, partnerIn, nowMs);
    var chart = Saju.chart_view(birthIn, nowMs);
    var sections = build_sections(topic, ctx, extra);
    var title = build_title(topic, ctx);

    var created = _fmtNow(nowMs);
    var metaOut = {
      name: name, gender: birth.gender,
      birth_label: ctx.solar_label + " " + birthIn.cal,
      lunar_label: ctx.lunar_label,
      hour_label: ctx.hour_label,
      hour_known: !!ctx.hour_known,
      month_term: ctx.month_term,
      age: ctx.age,
      topic: topic
    };
    if (partnerIn) {
      var pc = ctx.partner;
      metaOut.partner_label = pc.solar_label + " " + (partnerIn.cal || "양력");
      metaOut.partner_name = partnerIn.name || "";
      metaOut.partner_gender = pc.gender || "";
      metaOut.compat_score = ctx.compat.score;
      metaOut.compat_band = ctx.compat.band;
    }
    var preview = (sections.length > 1 ? sections[1].body : sections[0].body).slice(0, 90);
    preview = preview.replace(/\n/g, " ").trim();

    return {
      topic: topic, title: title, created_at: created,
      meta: metaOut, chart: chart, sections: sections, followups: [],
      name: name, birth_label: metaOut.birth_label, preview: preview,
      inputs: { birth: birthIn, partner: partnerIn, extra: extra }
    };
  }

  /** 저장된 풀이(reading.inputs)를 기준으로 추가 질문에 답한다. app.py api_follow 의 순수 함수 버전. */
  function answerFollowFor(reading, question, nowMs) {
    if (nowMs === undefined || nowMs === null) nowMs = Date.now();
    var q = String(question || "").trim().slice(0, MAX_QUESTION);
    if (!q) throw new Error("질문을 먼저 적어 주세요.");
    if (!reading || !reading.inputs) throw new Error("풀이 기록을 찾을 수 없습니다.");
    var inputs = reading.inputs;
    var ctx = Saju.full_context(inputs.birth, inputs.partner || null, nowMs);
    var c = prepare(ctx);
    var answer = answer_follow(c, q);
    return { q: q, a: answer, at: _fmtNow(nowMs) };
  }

  /** 주제 목록(화면용) */
  function topicsPayload() {
    return TOPIC_ORDER.map(function (k) {
      var t = TOPICS[k];
      return {
        key: k, desc: t.desc, price: price_of(k),
        free: !!t.free, partner: !!t.partner, flow: t.flow
      };
    });
  }

  var SajuContent = {
    MAX_FOLLOWUPS: MAX_FOLLOWUPS, MAX_QUESTION: MAX_QUESTION,
    PRICE_SPECIAL: PRICE_SPECIAL, TOPICS: TOPICS, TOPIC_ORDER: TOPIC_ORDER, TOPIC_BUILDERS: TOPIC_BUILDERS,
    price_of: price_of, priceOf: price_of, topicsPayload: topicsPayload,
    ELEM: ELEM, DAY_STEM: DAY_STEM, TEN_GOD: TEN_GOD, GOD_GROUP_TEXT: GOD_GROUP_TEXT,
    GOD_YEAR_TEXT: GOD_YEAR_TEXT, GOD_GROUP_YEAR: GOD_GROUP_YEAR, STRENGTH_TEXT: STRENGTH_TEXT,
    has_batchim: has_batchim, J: J, vary: vary, P: P, SENT: SENT, prepare: prepare,
    month_flow: month_flow, good_bad_months: good_bad_months, mlist: mlist,
    answer_follow: answer_follow, build_sections: build_sections, build_title: build_title,
    buildReading: buildReading, answerFollowFor: answerFollowFor,
    _spouse_god: _spouse_god, _dominant_group: _dominant_group
  };

  if (typeof module !== "undefined" && module.exports) module.exports = SajuContent;
  global.SajuContent = SajuContent;
})(typeof globalThis !== "undefined" ? globalThis : this);
