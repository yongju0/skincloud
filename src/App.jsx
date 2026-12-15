import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { PRODUCTS_DB } from "./products";

/* 광고 슬롯 스위치: false면 [AD] 박스와 그 여백이 화면에 전혀 나타나지 않아요 */
const SHOW_AD_BANNER = false;

/* =========================================================
   SkinCloud(스킨클라우드) · 1분 피부 진단 → 전성분 매칭 MVP (설계서 v1 확정본)
   단일 파일: 설문 10문항 · 7점 척도 가중치 · 10단계 유수분 스펙트럼 · 전성분 매칭
   ========================================================= */

const DISCLAIMER =
  "본 결과는 의학적 진단이 아닌 전성분 데이터 매칭을 위한 단순 참고용 정보입니다";

/* 비제휴 고지 (화면 하단 전용, 스토리 이미지에는 넣지 않음) */
const BRAND_NOTICE =
  "본 서비스는 기재된 각 브랜드와 공식 제휴·협찬 관계가 없으며, 제품명과 상표는 각 권리자에게 있습니다.";

/* 공식 채널 */
const INSTAGRAM_URL = "https://www.instagram.com/skincloud.kr/";
const CONTACT_EMAIL = "skincloud.kr@gmail.com";

/* ---------- 1. 설문 10문항 (축: O 유분, H 수분, S 민감도, E 생활환경) ----------
   texts: 같은 지표를 다른 일상 상황으로 묻는 진술문 A·B·C. 축·가중치·방향은 문항 단위로 공통 */
const QUESTIONS = [
  {
    id: "O1", axis: "O", w: 1.5, dir: 1,
    texts: [
      "세안 후 2~3시간만 지나도 이마와 코에 기름기가 번들거린다.",
      "아침에 세안해도 점심 전이면 이마와 코가 번들거린다.",
      "오전 중에 티슈로 이마와 코를 누르면 기름이 묻어난다.",
    ],
  },
  {
    id: "H1", axis: "H", w: 1.5, dir: -1,
    texts: [
      "세안 후 아무것도 바르지 않으면 10분 안에 얼굴이 팽팽하게 당긴다.",
      "세수하고 스킨케어가 조금만 늦어져도 얼굴이 금세 당긴다.",
      "샤워 후 바로 로션을 바르지 않으면 얼굴이 뻣뻣하게 조여 온다.",
    ],
  },
  {
    id: "S1", axis: "S", w: 1.5, dir: 1,
    texts: [
      "새 화장품을 바르면 따갑거나 얼굴이 붉어지는 경우가 종종 있다.",
      "화장품을 바꾸면 피부가 따끔거리거나 빨개지곤 한다.",
      "처음 쓰는 제품을 바르고 얼굴이 화끈거린 적이 여러 번 있다.",
    ],
  },
  {
    id: "E1", axis: "E", w: 1.2, dir: 1,
    texts: [
      "하루 중 야외에서 햇빛을 직접 쬐는 시간이 1~2시간 이상 된다.",
      "이동이나 산책으로 햇빛 아래 있는 시간이 하루 1시간을 넘는다.",
      "평소 낮에 1시간 넘게 야외 활동을 한다.",
    ],
  },
  {
    id: "H2", axis: "H", w: 1.2, dir: -1,
    texts: [
      "겉에는 기름기가 도는데, 피부 안쪽은 건조하고 푸석한 느낌이 든다.",
      "얼굴이 번들거리는 날에도 속은 당기는 느낌이 든다.",
      "피부 겉은 미끈한데 속은 바싹 마른 느낌이 자주 든다.",
    ],
  },
  {
    id: "S2", axis: "S", w: 1.2, dir: 1,
    texts: [
      "환절기나 바람 부는 날에는 평소 쓰던 제품도 피부에 잘 안 받는다.",
      "계절이 바뀌면 잘 쓰던 제품도 갑자기 자극적으로 느껴진다.",
      "찬바람이 부는 날이면 늘 쓰던 로션도 따갑게 느껴진다.",
    ],
  },
  {
    id: "O2", axis: "O", w: 1.0, dir: 1,
    texts: [
      "오후가 되면 볼이나 턱까지 유분기가 올라와 손으로 만지면 미끈거린다.",
      "저녁 무렵이면 볼과 턱까지 기름기가 돌아 얼굴 전체가 번들거린다.",
      "오후에 볼이나 턱을 만지면 손에 유분이 묻어난다.",
    ],
  },
  {
    id: "H3", axis: "H", w: 1.0, dir: 1,
    texts: [
      "로션이나 크림을 한 번만 발라도 저녁까지 건조함 없이 촉촉하다.",
      "아침에 크림을 바르면 덧바르지 않아도 하루 종일 촉촉하다.",
      "보습제를 한 번 바르면 저녁까지 얼굴이 당기지 않는다.",
    ],
  },
  {
    id: "S3", axis: "S", w: 1.0, dir: -1,
    texts: [
      "성분이 강한 각질 제거제나 기능성 제품을 써도 별다른 자극이 없다.",
      "각질 제거 제품을 쓴 다음 날에도 피부가 편안하다.",
      "기능성 성분이 진한 제품을 발라도 피부가 따갑지 않다.",
    ],
  },
  {
    id: "E2", axis: "E", w: 1.0, dir: 1,
    texts: [
      "하루 수면 시간이 6시간 미만인 날이 많다.",
      "잠이 부족한 채로 하루를 시작하는 날이 많다.",
      "늦게 잠들어 6시간도 못 자고 일어나는 날이 잦다.",
    ],
  },
];

/* 문항마다 진술문 하나를 무작위로 선택: { 문항 id: texts 인덱스 } */
function drawVariants() {
  return Object.fromEntries(QUESTIONS.map((q) => [q.id, Math.floor(Math.random() * q.texts.length)]));
}

/* 문항 내용·가중치는 고정, 노출 순서만 매번 섞음 (Fisher–Yates) */
function shuffledOrder() {
  const order = QUESTIONS.map((_, i) => i);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  return order;
}

/* 왼쪽 '그렇다'(+3) → 가운데 중립(0) → 오른쪽 '그렇지 않다'(-3) */
const SCALE = [
  { v: 3, size: 44, tone: "agree" },
  { v: 2, size: 36, tone: "agree" },
  { v: 1, size: 30, tone: "agree" },
  { v: 0, size: 24, tone: "neutral" },
  { v: -1, size: 30, tone: "disagree" },
  { v: -2, size: 36, tone: "disagree" },
  { v: -3, size: 44, tone: "disagree" },
];

const AXES = [
  { key: "O", label: "유분 지수", short: "유분", color: "#38BDF8" },
  { key: "H", label: "수분 지수", short: "수분", color: "#7DD3FC" },
  { key: "S", label: "민감 지수", short: "민감", color: "#A5B4FC" },
  { key: "E", label: "생활환경 지수", short: "환경", color: "#93C5FD" },
];

/* ---------- 2. 10단계 유수분 스펙트럼 (Level 1 극지성 ~ Level 10 극건성, Level 5 = 유수분 균형) ---------- */
const STAGES = [
  null,
  { no: 1, name: "극지성", range: "유분 80% 이상 · 수분 50% 이상", desc: "피지(얼굴 기름) 분비가 매우 활발한 구간이에요. 가벼운 제형(바르는 느낌)과 피지·유분 밸런스(기름기 조절) 성분 비중이 높은 제품이 매칭돼요." },
  { no: 2, name: "지성", range: "유분 60~79% · 수분 50% 이상", desc: "유분이 많은 편이지만 수분도 충분한 구간이에요. 산뜻한 보습과 유분 밸런스(기름기 조절) 성분을 함께 매칭해요." },
  { no: 3, name: "수분 부족 지성", range: "유분 75% 이상 · 수분 50% 미만", desc: "기름기는 많은데 속 수분(피부 안쪽 촉촉함)은 부족한 구간이에요. 유분은 가볍게, 수분 공급 성분이 앞순위인 제품이 매칭돼요." },
  { no: 4, name: "약지성 수부지", range: "유분 50~74% · 수분 50% 미만", desc: "수부지(수분 부족 지성) 구간이에요. 기름기는 조금 있는 편이고 수분 부족이 더 두드러지는 구간이에요. 수분 공급과 보호막(장벽) 케어 성분 비중을 함께 봐요." },
  { no: 5, name: "중성 (유수분 균형)", range: "유분 60% 미만 · 수분 70% 이상", desc: "기름기와 건조함이 모두 적은 유수분 균형(기름기와 촉촉함이 알맞은 상태) 구간이에요. 기본 보습과 데일리 케어 성분 위주로 매칭해요." },
  { no: 6, name: "수분 부족 중성", range: "유분 60% 미만 · 수분 50~69%", desc: "전반적으로 안정적이지만 계절이나 실내 환경에 따라 건조해질 수 있는 구간이에요. 보습 성분 비중을 조금 높여 매칭해요." },
  { no: 7, name: "약건성 수부지", range: "유분 35~49% · 수분 50% 미만", desc: "기름기는 적은 편이고 속 수분(피부 안쪽 촉촉함)도 부족한 구간이에요. 수분 공급 성분과 가벼운 보습막(수분 증발을 막는 막) 성분을 함께 매칭해요." },
  { no: 8, name: "속건조 건성", range: "유분 20~34% · 수분 50% 미만", desc: "기름기가 적고 피부 안쪽 건조함이 느껴지는 구간이에요. 보습막(수분 증발을 막는 막) 성분과 장벽(피부 보호막) 케어 성분이 앞순위인 제품이 매칭돼요." },
  { no: 9, name: "건성", range: "유분 20% 미만 · 수분 25~49%", desc: "유분과 수분이 모두 낮은 건성 구간이에요. 오일·버터 같은 보습막(수분 증발을 막는 막) 성분과 장벽(피부 보호막) 케어 성분 비중이 높은 제품이 매칭돼요." },
  { no: 10, name: "극건성", range: "유분 20% 미만 · 수분 25% 미만", desc: "유분과 수분 지수가 모두 가장 낮은 구간이에요. 리치한(진하고 꾸덕한) 보습막 성분과 장벽(피부 보호막) 케어 성분 비중이 높은 제품이 매칭돼요." },
];

/* 단계별 주의 포인트(1줄)와 루틴이 필요한 이유(1줄 요약) */
const STAGE_GUIDE = {
  1: { caution: "세안을 너무 자주 하거나 세게 문지르면 오히려 피지가 더 올라올 수 있어요.", need: "피지는 가볍게 덜어내고 수분만 산뜻하게 채우는" },
  2: { caution: "무거운 크림을 겹겹이 바르면 번들거림이 심해지기 쉬워요.", need: "기름기는 가볍게 조절하고 수분은 충분히 지키는" },
  3: { caution: "기름기만 닦아내면 속건조(피부 안쪽 건조함)가 더 심해질 수 있어요.", need: "유분은 줄이고 속수분(피부 안쪽 촉촉함)만 채우는" },
  4: { caution: "산뜻한 제품만 찾다 보면 수분이 모자라 당김이 생기기 쉬워요.", need: "가볍게 수분을 채우고 피부 보호막(장벽)을 챙기는" },
  5: { caution: "계절이 바뀔 때는 보습 단계를 조금씩 조절해야 지금의 균형이 유지돼요.", need: "지금의 유수분 균형(기름기와 촉촉함의 균형)을 그대로 지키는" },
  6: { caution: "건조한 계절에는 금방 당길 수 있으니 수분 보충을 꼭 챙겨 주세요.", need: "부족해지기 쉬운 수분을 한 겹 더 채우는" },
  7: { caution: "세안 후 보습이 늦어지면 금세 당기고 각질이 일어나기 쉬워요.", need: "수분을 채우고 가벼운 보습막(수분 증발을 막는 막)으로 지켜 주는" },
  8: { caution: "뜨거운 물 세안이나 잦은 각질 제거는 건조함을 키울 수 있어요.", need: "속까지 수분을 채우고 보습막으로 단단히 잠그는" },
  9: { caution: "가벼운 제품만 쓰면 보습막이 부족해 피부가 쉽게 거칠어져요.", need: "오일·크림으로 보습막을 채우고 피부 보호막(장벽)을 지키는" },
  10: { caution: "세정력이 강한 클렌저는 피하고, 보습막을 충분히 덮어 주세요.", need: "진한 보습막과 피부 보호막(장벽) 케어를 가장 먼저 챙기는" },
};

/* 스펙트럼 색 (위 스카이 블루 → 가운데 민트 → 아래 웜 샌드) */
const LEVEL_COLORS = [null, "#0EA5E9", "#06B0E0", "#0CBAD0", "#14C2B8", "#1FC79E", "#5CC68A", "#9AC273", "#C9B862", "#E0A955", "#E8994A"];

/* 유분(O)·수분(H) 지수로 10단계 판정. 50% 경계는 축 판정(high, 동점 규칙 포함)을 그대로 따름 */
function stageOf(axes) {
  const o = axes.O.pct;
  const h = axes.H.pct;
  if (axes.H.high) {
    if (axes.O.high && o >= 80) return 1;
    if (axes.O.high && o >= 60) return 2;
    return h >= 70 ? 5 : 6;
  }
  if (axes.O.high) return o >= 75 ? 3 : 4;
  if (o >= 35) return 7;
  if (o >= 20) return 8;
  return h >= 25 ? 9 : 10;
}

/* 서브 배지: 민감도·생활환경 지수가 높을 때만 표시 */
const CARE_TAGS = {
  S: { name: "민감 케어 필요", desc: "새 제품이나 계절 변화에 피부 컨디션이 쉽게 달라지는 편이라, 성분 수가 적고 순한 사용감의 제품과 보호막(장벽) 케어 성분을 우선 확인해요." },
  E: { name: "자외선·생활 케어 필요", desc: "햇빛 노출, 수면 시간 같은 생활환경 부담이 큰 편이라 자외선 차단과 데일리 환경 케어 성분을 함께 확인해요." },
};
const CARE_STABLE = "새 제품과 생활환경 변화에 대한 반응도 안정적인 편이에요.";

function careTagsOf(axes) {
  const tags = [];
  if (axes.S.high) tags.push(CARE_TAGS.S);
  if (axes.E.high) tags.push(CARE_TAGS.E);
  return tags;
}

/* 유형별 핵심 성분 키워드 (공유 카드용) */
const TYPE_KEYWORDS = {
  "HH-LL": ["나이아신아마이드", "녹차", "히알루론산"],
  "HH-LH": ["나이아신아마이드", "토코페롤", "녹차"],
  "HH-HL": ["병풀", "판테놀", "녹차"],
  "HH-HH": ["병풀", "나이아신아마이드", "징크옥사이드"],
  "HL-LL": ["히알루론산", "베타인", "징크PCA"],
  "HL-LH": ["히알루론산", "나이아신아마이드", "토코페롤"],
  "HL-HL": ["판테놀", "세라마이드", "히알루론산"],
  "HL-HH": ["세라마이드", "병풀", "징크옥사이드"],
  "LH-LL": ["글리세린", "히알루론산", "스쿠알란"],
  "LH-LH": ["징크옥사이드", "토코페롤", "히알루론산"],
  "LH-HL": ["병풀", "판테놀", "알란토인"],
  "LH-HH": ["병풀", "세라마이드", "징크옥사이드"],
  "LL-LL": ["시어버터", "스쿠알란", "세라마이드"],
  "LL-LH": ["시어버터", "토코페롤", "징크옥사이드"],
  "LL-HL": ["세라마이드", "판테놀", "스쿠알란"],
  "LL-HH": ["세라마이드", "시어버터", "병풀"],
};

/* ---------- 3. 성분 기능 태그 (화장품법 허용 표현) ---------- */
const TAGS = {
  MOIST: "수분 공급에 도움",
  SEBUM: "피지·유분 밸런스에 도움",
  RICH: "유분 보충(보습막)에 도움",
  BARRIER: "피부 보호막(장벽) 케어에 활용",
  GENTLE: "순한 사용감·피부 컨디션 케어",
  DAILY: "자외선·생활환경 대비 데일리 케어",
};

/* 성분 → 기능 태그 (실제 DB 한글 표준 성분명 기준, 정제수·용제·방부·점증 성분은 제외) */
const TAG_GROUPS = {
  MOIST: [
    "글리세린", "부틸렌글라이콜", "소듐하이알루로네이트", "하이알루로닉애씨드", "가수분해하이알루로닉애씨드",
    "소듐하이알루로네이트크로스폴리머", "소듐아세틸레이티드하이알루로네이트", "가수분해소듐하이알루로네이트",
    "하이드록시프로필트라이모늄하이알루로네이트", "베타인", "트레할로오스", "판테놀", "글리세레스-26", "메틸글루세스-20",
    "하이드록시에틸우레아", "아이리쉬모스추출물", "사탕수수추출물", "해수", "자작나무수액", "알로에베라잎수",
    "알로에베라잎추출물", "자일리틸글루코사이드", "무수자일리톨", "자일리톨", "글리세릴글루코사이드", "아세틸글루코사민",
    "다이글리세린", "폴리글리세린-3", "에리스리톨", "소르비톨", "만니톨", "소듐락테이트", "베타-글루칸", "다시마추출물",
    "미역추출물", "사카라이드아이소머레이트", "오이추출물", "프럭토올리고사카라이드", "아르기닌", "판토락톤",
    "다마스크장미꽃수", "수레국화꽃수", "코랄리나오피시날리스추출물", "알진", "풀루란",
    "하이드롤라이즈드하이알루로닉애씨드", "하이드롤라이즈드소듐하이알루로네이트", "포타슘하이알루로네이트", "안하이드로자일리톨",
    "알지닌", "프룩토올리고사카라이드",
  ],
  SEBUM: [
    "나이아신아마이드", "징크피씨에이", "살리실릭애씨드", "베타인살리실레이트", "글루코노락톤", "글라이콜릭애씨드",
    "락틱애씨드", "위치하젤수", "위치하젤추출물", "하마멜리스버지니아나잎추출물", "티트리잎추출물", "티트리꽃/잎/줄기추출물",
    "티트리잎수", "티트리잎오일", "약모밀추출물", "약모밀꽃/잎/줄기수", "녹차추출물", "차나무잎추출물", "카올린",
    "버드나무껍질추출물", "버드나무껍질수", "실리카", "메틸메타크릴레이트크로스폴리머", "폴리메틸실세스퀴옥세인",
    "녹두가루", "녹두추출물", "청귤추출물", "흰버드나무껍질수", "버지니아풍년화추출물",
  ],
  RICH: [
    "스쿠알란", "시어버터", "부티로스퍼멈파키이열매버터", "카프릴릭/카프릭트라이글리세라이드", "세틸에틸헥사노에이트",
    "올리브오일", "아보카도오일", "해바라기씨오일", "마카다미아씨오일", "마카다미아테르니폴리아씨오일", "호호바씨오일",
    "호호바에스터", "메도우폼씨오일", "하이드로제네이티드폴리(C6-14올레핀)", "하이드로제네이티드폴리데센", "페트롤라툼",
    "비즈왁스", "세테아릴알코올", "세틸알코올", "베헤닐알코올", "동백나무씨오일", "차씨오일", "살구씨오일", "포도씨오일",
    "다이카프릴릴카보네이트", "펜타에리스리틸테트라아이소스테아레이트", "하이드로제네이티드폴리아이소부텐",
    "미리스틸미리스테이트", "옥틸도데칸올", "노니씨오일", "하이드로제네이티드쌀겨오일", "코코넛오일", "콩오일",
    "헤이즐넛오일", "달맞이꽃오일", "뷰틸아보카데이트", "퀸즈랜드넛오일",
  ],
  BARRIER: [
    "세라마이드엔피", "세라마이드에이피", "세라마이드이오피", "콜레스테롤", "스핑고리피드", "포스포리피드",
    "하이드로제네이티드레시틴", "팔미타마이드엠이에이", "하이드록시프로필비스팔미타마이드엠이에이",
    "미리스토일/팔미토일옥소스테아라마이드/아라카마이드엠이에이", "스테아릭애씨드", "팔미틱애씨드", "스쿠알란",
    "시어버터", "부티로스퍼멈파키이열매버터", "페트롤라툼", "판테놀",
  ],
  GENTLE: [
    "병풀추출물", "병풀잎수", "병풀잎추출물", "마데카소사이드", "알란토인", "쑥추출물", "황해쑥잎수",
    "다이포타슘글리시리제이트", "감초뿌리추출물", "캐모마일꽃추출물", "로마캐모마일꽃추출물", "쇠비름추출물",
    "약모밀추출물", "약모밀꽃/잎/줄기수", "판테놀", "베타-글루칸", "알로에베라잎수", "알로에베라잎추출물",
    "접시꽃추출물", "녹두추출물", "연잎추출물", "감국꽃추출물", "달맞이꽃추출물", "달맞이꽃꽃추출물", "비사볼롤", "귀리커널추출물",
    "스페인감초뿌리추출물", "연꽃잎추출물",
  ],
  DAILY: [
    "나이아신아마이드", "토코페롤", "토코페릴아세테이트", "아스코빌글루코사이드", "아스코빅애씨드", "에틸아스코빌에터",
    "징크옥사이드", "티타늄디옥사이드", "에칠헥실메톡시신나메이트", "다이에틸아미노하이드록시벤조일헥실벤조에이트",
    "에칠헥실트리아존", "메틸렌비스-벤조트리아졸릴테트라메틸부틸페놀", "다이에틸헥실부타미도트라이아존", "옥토크릴렌",
    "호모살레이트", "에칠헥실살리실레이트", "부틸메톡시다이벤조일메탄", "녹차추출물", "차나무잎추출물",
    "비타민나무열매추출물", "아세로라추출물", "블루베리추출물", "에르고티오네인", "글루타치온", "알부틴", "알파-알부틴",
    "트라넥사믹애씨드", "청귤추출물", "아데노신",
    "디에칠아미노하이드록시벤조일헥실벤조에이트", "메칠렌비스-벤조트리아졸릴테트라메칠부틸페놀", "디에칠헥실부타미도트리아존",
  ],
};

const ING_TAGS = {};
for (const [tag, list] of Object.entries(TAG_GROUPS)) {
  for (const ing of list) {
    if (!ING_TAGS[ing]) ING_TAGS[ing] = [];
    if (!ING_TAGS[ing].includes(tag)) ING_TAGS[ing].push(tag);
  }
}

/* ---------- 성분 쉬운 설명 (태그를 누르면 표시) · 효능을 단정하지 않는 일상 표현 ---------- */
const ING_INFO = {
  글리세린: "수분을 끌어당겨 피부를 촉촉하게 붙잡아 주는 가장 기본적인 보습 성분",
  부틸렌글라이콜: "다른 성분이 잘 스며들게 돕고 촉촉함을 더해 주는 보습 성분",
  베타인: "사탕무에서 얻은 성분으로, 자극 적게 수분을 채워 주는 보습 성분",
  판테놀: "비타민 B5 계열. 피부 보호막(장벽)을 지키고 속건조(안쪽 건조함) 관리를 돕는 보습 성분",
  소듐하이알루로네이트: "히알루론산 계열. 물을 많이 머금어 피부를 촉촉하게 채워 주는 수분 성분",
  하이알루로닉애씨드: "히알루론산. 물을 많이 머금어 피부를 촉촉하게 채워 주는 수분 성분",
  하이드롤라이즈드하이알루로닉애씨드: "잘게 쪼갠 히알루론산. 피부 표면에 가볍게 촉촉함을 더해 줘요",
  소듐아세틸레이티드하이알루로네이트: "히알루론산 계열. 피부에 수분을 오래 붙잡아 두도록 돕는 성분",
  소듐하이알루로네이트크로스폴리머: "그물처럼 엮은 히알루론산. 피부 위에 촉촉한 막을 남겨 줘요",
  하이드롤라이즈드소듐하이알루로네이트: "잘게 쪼갠 히알루론산 계열. 가볍게 수분을 더해 주는 성분",
  하이드록시프로필트라이모늄하이알루로네이트: "히알루론산 계열. 피부 표면에 촉촉함을 붙잡아 주는 성분",
  포타슘하이알루로네이트: "히알루론산 계열. 피부에 수분을 채워 주는 성분",
  알란토인: "거칠고 예민해진 피부를 편안하게 달래 주는 진정 성분",
  "카프릴릭/카프릭트라이글리세라이드": "코코넛 등에서 얻은 가벼운 오일. 수분이 날아가지 않게 얇게 덮어 줘요",
  스쿠알란: "피부 속 기름과 닮은 가벼운 오일. 끈적임 적게 촉촉함을 지켜 줘요",
  나이아신아마이드: "비타민 B3. 번들거림(피지)과 칙칙해 보이는 피부톤 관리에 함께 쓰이는 성분",
  세테아릴알코올: "크림을 부드럽게 만들고 보습막을 더하는 성분. 피부를 건조하게 하는 술 성분(에탄올)과는 달라요",
  베헤닐알코올: "크림을 부드럽게 만드는 보습 성분. 피부를 건조하게 하는 술 성분(에탄올)과는 달라요",
  자작나무수액: "자작나무에서 받은 물. 정제수 대신 넣어 산뜻하게 수분을 채워 줘요",
  알지닌: "아미노산의 한 종류. 피부 수분을 지키는 데 도움을 주는 보습 성분",
  아이리쉬모스추출물: "해조류에서 얻은 성분. 피부에 촉촉함을 더해 주는 보습 성분",
  사탕수수추출물: "사탕수수에서 얻은 식물 성분. 피부를 촉촉하게 가꿔 주는 보습 성분",
  해수: "정제한 바닷물 원료. 미네랄과 함께 수분을 더해 줘요",
  "글리세레스-26": "글리세린 계열. 끈적임 적게 촉촉함을 더해 주는 보습 성분",
  글루코노락톤: "순한 각질 관리 성분(PHA). 피부결을 부드럽게 정돈해 줘요",
  하이드로제네이티드레시틴: "콩 등에서 얻은 성분. 피부 보호막(장벽)과 닮아 촉촉함을 지켜 줘요",
  펜타에리스리틸테트라아이소스테아레이트: "피부를 부드럽게 감싸 수분이 날아가지 않게 돕는 보습 성분",
  퀸즈랜드넛오일: "마카다미아 오일. 건조한 피부에 영양감 있는 보습막을 만들어 줘요",
  "하이드로제네이티드폴리(C6-14올레핀)": "가볍게 발리며 수분 증발을 막아 주는 보습 성분",
  글리세릴글루코사이드: "식물 유래 당 성분. 피부에 수분을 채워 주는 보습 성분",
  세틸에틸헥사노에이트: "가볍게 발리는 오일 성분. 부드러운 사용감과 보습막을 더해 줘요",
  "약모밀꽃/잎/줄기수": "어성초에서 얻은 성분. 예민하고 번들거리는 피부를 산뜻하게 달래 줘요",
  달맞이꽃꽃추출물: "달맞이꽃에서 얻은 성분. 예민해진 피부를 편안하게 가꿔 줘요",
  흰버드나무껍질수: "버드나무 껍질에서 얻은 성분. 피지와 묵은 각질 관리에 쓰여요",
  소듐락테이트: "피부 속 보습 성분과 닮은 성분. 수분을 붙잡아 촉촉함을 더해 줘요",
  글라이콜릭애씨드: "AHA 각질 관리 성분. 묵은 각질을 정리해 피부결을 매끈하게 해요 (예민하면 조금씩 사용)",
  베타인살리실레이트: "BHA 계열 각질 관리 성분. 모공 속 피지와 각질 관리에 쓰여요",
  자일리틸글루코사이드: "식물 유래 당 성분. 피부 수분을 지키는 데 도움을 줘요",
  안하이드로자일리톨: "자일리톨 계열 당 성분. 피부에 수분을 채워 주는 보습 성분",
  스페인감초뿌리추출물: "감초 뿌리에서 얻은 성분. 예민해진 피부를 편안하게 달래 줘요",
  다이포타슘글리시리제이트: "감초에서 얻은 성분. 붉고 예민해진 피부를 편안하게 달래 줘요",
  토코페릴아세테이트: "비타민 E 계열. 햇빛·생활환경으로 지친 피부를 지켜 주는 항산화 성분",
  아데노신: "피부 탄력 관리에 쓰이는 성분",
  트라넥사믹애씨드: "칙칙해 보이는 피부톤과 잡티 관리에 쓰이는 성분",
  비타민나무열매추출물: "비타민이 풍부한 열매에서 얻은 성분. 생기 없어 보이는 피부를 가꿔 줘요",
  아세틸글루코사민: "피부 보습과 맑은 피부결 관리에 쓰이는 성분",
  징크피씨에이: "아연 성분(징크PCA). 번들거림(피지) 관리에 쓰이는 성분",
  트레할로오스: "식물 유래 당 성분. 건조한 환경에서도 수분을 지켜 줘요",
  풀루란: "발효로 얻은 성분. 피부 위에 얇은 막을 만들어 촉촉함을 더해 줘요",
  다시마추출물: "다시마에서 얻은 성분. 미네랄과 함께 촉촉함을 더해 줘요",
  버지니아풍년화추출물: "위치하젤. 번들거림을 줄이고 피부를 산뜻하게 정돈해 줘요",
  팔미틱애씨드: "피부 보호막(장벽)을 이루는 지방산. 보호막을 채우는 데 도움을 줘요",
  스테아릭애씨드: "피부 보호막(장벽)을 이루는 지방산. 촉촉함을 지키는 데 도움을 줘요",
  하이드록시프로필비스팔미타마이드엠이에이: "세라마이드처럼 피부 보호막(장벽)을 채우도록 돕는 성분",
  쇠비름추출물: "쇠비름에서 얻은 성분. 예민해진 피부를 편안하게 가꿔 줘요",
  연꽃잎추출물: "연꽃잎에서 얻은 성분. 피부를 편안하게 가꿔 줘요",
  다이카프릴릴카보네이트: "가볍게 퍼지는 오일 성분. 끈적임 없이 보습막을 더해 줘요",
  호호바에스터: "호호바에서 얻은 성분. 가볍게 발리며 보습막을 더해 줘요",
  시어버터: "시어나무 열매에서 얻은 버터. 건조한 피부에 진한 보습막을 만들어 줘요",
  하이드로제네이티드쌀겨오일: "쌀겨에서 얻은 오일. 피부를 부드럽게 감싸 수분을 지켜 줘요",
  프룩토올리고사카라이드: "식물 유래 당 성분. 세안 후 피부에 촉촉함을 더해 줘요",
  폴리메틸실세스퀴옥세인: "고운 파우더 성분. 번들거림을 줄이고 보송한 마무리를 도와요",
  디에칠아미노하이드록시벤조일헥실벤조에이트: "자외선(UVA)을 걸러 주는 자외선 차단 성분",
  에칠헥실트리아존: "자외선(UVB)을 걸러 주는 자외선 차단 성분",
  "메칠렌비스-벤조트리아졸릴테트라메칠부틸페놀": "자외선(UVA·UVB)을 넓게 걸러 주는 자외선 차단 성분",
  디에칠헥실부타미도트리아존: "자외선(UVB)을 걸러 주는 자외선 차단 성분",
  징크옥사이드: "자외선을 반사해 막아 주는 자외선 차단 성분",
  /* 결과 화면 키워드 */
  녹차: "녹차에서 얻은 성분. 번들거리는 피부를 산뜻하게, 생활환경에 지친 피부를 지켜 줘요",
  히알루론산: "물을 많이 머금는 수분 성분. 피부를 촉촉하게 채워 줘요",
  토코페롤: "비타민 E. 햇빛·생활환경으로 지친 피부를 지켜 주는 항산화 성분",
  병풀: "시카(병풀) 성분. 예민해진 피부를 편안하게 달래 줘요",
  병풀추출물: "시카(병풀) 성분. 예민해진 피부를 편안하게 달래 줘요",
  징크PCA: "아연 성분. 번들거림(피지) 관리에 쓰이는 성분",
  세라마이드: "피부 보호막(장벽)의 주성분. 수분이 빠져나가지 않게 지켜 줘요",
};

/* 설명이 없는 성분은 기능 태그로 쉬운 문장을 만듦 */
const TAG_EASY = {
  MOIST: "피부에 수분을 채워 주는 보습 성분",
  SEBUM: "번들거림(피지) 관리에 쓰이는 성분",
  RICH: "수분이 날아가지 않게 덮어 주는 보습막 성분",
  BARRIER: "피부 보호막(장벽)을 지키는 데 도움을 주는 성분",
  GENTLE: "예민해진 피부를 편안하게 달래 주는 성분",
  DAILY: "햇빛·생활환경으로부터 피부를 지켜 주는 성분",
};
const ingInfo = (name) => ING_INFO[name] || TAG_EASY[ING_TAGS[name]?.[0]] || "피부 컨디션 관리에 쓰이는 성분";

/* 결과 화면 케어 포인트에 쉬운 표현 병기 */
const easyFocus = (text) => text.replace("피지·유분 밸런스", "피지·유분 밸런스(기름기 조절)");

/* ---------- 4. 제품 DB + 카테고리 보조 정보 ---------- */
const CATEGORY_LABEL = {
  toner: "토너·패드",
  ampoule: "앰플·세럼",
  lotion: "로션·에멀전",
  cream: "크림",
  sunscreen: "선케어",
  cleanser: "클렌저",
};
const TEXTURE_LABEL = { watery: "산뜻·워터리", light: "가벼운 제형", rich: "리치 제형" };
const TEXTURE_VALUE = { watery: 0, light: 0.5, rich: 1 };

/* care 카테고리는 이름으로 선케어 / 클렌저를 구분 */
function kindOf(p) {
  if (p.category !== "care") return p.category;
  return /선크림|선 플러스|SPF/i.test(p.name) ? "sunscreen" : "cleanser";
}

/* 전성분 표기 확인이 끝난 제품(verified: true)만 추천에 사용 */
const PRODUCTS = PRODUCTS_DB.filter((p) => p.verified === true).map((p) => ({ ...p, kind: kindOf(p) }));

/* =========================================================
   계산 로직
   ========================================================= */

/* 축 % = Σ w(x+3) / Σ 6w × 100,  x = dir × 응답값 */
function scoreAxes(answers) {
  const result = {};
  for (const { key } of AXES) {
    const qs = QUESTIONS.filter((q) => q.axis === key);
    let num = 0;
    let den = 0;
    for (const q of qs) {
      const x = q.dir * (answers[q.id] ?? 0);
      num += q.w * (x + 3);
      den += 6 * q.w;
    }
    const pct = (num / den) * 100;
    let high = pct >= 50;
    if (Math.abs(pct - 50) < 1e-9) {
      /* 정확히 50%: 그 축에서 가중치가 가장 큰 문항의 응답 방향, 중립이면 높음 */
      const top = qs.reduce((a, b) => (b.w > a.w ? b : a));
      const x = top.dir * (answers[top.id] ?? 0);
      high = x >= 0;
    }
    result[key] = { pct, display: Math.round(pct), high };
  }
  return result;
}

function typeKeyOf(axes) {
  const hl = (k) => (axes[k].high ? "H" : "L");
  return `${hl("O")}${hl("H")}-${hl("S")}${hl("E")}`;
}

function describeType(key, axes) {
  const stage = STAGES[stageOf(axes)];
  const care = careTagsOf(axes);
  const need = needVector(axes);
  const focus = Object.keys(need)
    .sort((x, y) => need[y] - need[x])
    .slice(0, 2)
    .map((t) => TAGS[t]);
  const code = String(stage.no);
  return {
    key,
    stage,
    code,
    care,
    typeName: `Level ${code} · ${stage.name}`,
    focus,
    keywords: TYPE_KEYWORDS[key],
    desc: `${stage.desc} ${care.length ? care.map((c) => c.desc).join(" ") : CARE_STABLE}`,
  };
}

const posWeight = (i) => (i < 5 ? 1.0 : i < 10 ? 0.6 : 0.3);

function coverage(product) {
  const sum = Object.fromEntries(Object.keys(TAGS).map((t) => [t, 0]));
  const hits = [];
  product.ingredients.forEach((ing, i) => {
    const tags = ING_TAGS[ing];
    if (!tags) return;
    tags.forEach((t) => {
      sum[t] += posWeight(i);
    });
    hits.push({ ing, tags });
  });
  const cov = Object.fromEntries(Object.entries(sum).map(([t, v]) => [t, Math.min(1, v / 1.5)]));
  return { cov, hits };
}

function needVector(axes) {
  const o = axes.O.pct / 100;
  const h = axes.H.pct / 100;
  const s = axes.S.pct / 100;
  const e = axes.E.pct / 100;
  return {
    MOIST: 0.4 + 0.6 * (1 - h),
    SEBUM: o,
    RICH: 0.7 * (1 - o) + 0.3 * (1 - h),
    BARRIER: 0.5 * (1 - h) + 0.5 * s,
    GENTLE: s,
    DAILY: e,
  };
}

/* 제형 적합도: 유분이 높을수록 산뜻한 제형, 건조할수록 리치한 제형 */
function textureFit(product, axes) {
  const o = axes.O.pct / 100;
  const h = axes.H.pct / 100;
  const want = Math.min(1, Math.max(0, 0.75 * (1 - o) + 0.25 * (1 - h)));
  const tex = TEXTURE_VALUE[product.texture] ?? 0.5;
  return 1 - Math.abs(tex - want);
}

const EXFOLIANT_INGS = ["살리실릭애씨드", "베타인살리실레이트", "글라이콜릭애씨드", "락틱애씨드", "글루코노락톤"];

/* 단계별 강조 태그(tilt)를 반영한 일치도 계산. 표시 일치도 = 해당 루틴 단계 기준 */
function scoreProduct(p, axes, tilt = {}) {
  const base = needVector(axes);
  const need = Object.fromEntries(Object.keys(TAGS).map((t) => [t, base[t] + (tilt[t] || 0)]));
  const needSum = Object.values(need).reduce((a, b) => a + b, 0);
  const sensitive = axes.S.pct >= 50;
  const { cov, hits } = coverage(p);
  const raw = Object.keys(TAGS).reduce((a, t) => a + need[t] * cov[t], 0) / needSum;
  const fit = textureFit(p, axes);
  const fragranceFree = p.fragranceFree !== false && !p.ingredients.includes("향료");
  const bonus = sensitive && fragranceFree ? 5 : 0;
  /* 민감 지수가 높으면 각질 관리 산(acid) 성분이 앞쪽에 있는 제품은 순위를 조금 낮춤 (표시 라벨 없음) */
  const strongExfoliant = p.ingredients.slice(0, 10).some((i) => EXFOLIANT_INGS.includes(i));
  const gentlePenalty = sensitive && strongExfoliant ? 6 : 0;
  /* 성분 매칭 75% + 제형 적합도 25%, 앞부분 8~12개 성분 기준이라 상단 보정 */
  const score = Math.max(30, Math.min(99, Math.round(100 * (0.75 * Math.min(1, raw * 1.25) + 0.25 * fit) + bonus - gentlePenalty)));
  /* 근거 성분: 필요도가 높은 태그부터 태그마다 대표 성분 1개씩, 그다음 나머지 */
  const tagOrder = Object.keys(TAGS).sort((a, b) => need[b] - need[a]);
  const first = [];
  const rest = [];
  const usedIng = new Set();
  for (const t of tagOrder) {
    const h = hits.find((x) => x.tags.includes(t) && !usedIng.has(x.ing));
    if (h) {
      first.push({ ing: h.ing, tag: t });
      usedIng.add(h.ing);
    }
  }
  for (const h of hits) {
    if (usedIng.has(h.ing)) continue;
    const tag = h.tags.reduce((a, b) => (need[b] > need[a] ? b : a));
    rest.push({ ing: h.ing, tag });
  }
  return { ...p, score, bonus, fragranceFree, matchedCount: hits.length, reasons: [...first, ...rest] };
}

function bandOf(score) {
  if (score >= 80) return { label: "최적 매칭", cls: "best" };
  if (score >= 65) return { label: "균형 매칭", cls: "balance" };
  return { label: "핵심 케어 매칭", cls: "core" };
}

/* ---------- 아침 / 저녁 루틴 설계 (Level 1~4 · Level 5~10) ---------- */
const light = (p) => p.texture !== "rich";
const ROUTINES = {
  oily: {
    am: [
      { id: "o-am-1", label: "피지·수분 토너", kinds: ["toner"], filter: light, tilt: { SEBUM: 0.3, MOIST: 0.2 } },
      { id: "o-am-2", label: "산뜻 수분 세럼", kinds: ["ampoule"], filter: light, tilt: { MOIST: 0.3 } },
      { id: "o-am-3", label: "가벼운 수분크림/선케어", kinds: ["cream", "sunscreen"], filter: light, tilt: { DAILY: 0.3, MOIST: 0.2 } },
    ],
    pm: [
      { id: "o-pm-1", label: "약산성 클렌저", kinds: ["cleanser"], tilt: { GENTLE: 0.3, SEBUM: 0.2 } },
      { id: "o-pm-2", label: "진정 토너", kinds: ["toner"], filter: light, tilt: { GENTLE: 0.4 } },
      { id: "o-pm-3", label: "집중 진정 앰플", kinds: ["ampoule"], tilt: { GENTLE: 0.5, BARRIER: 0.1 } },
      { id: "o-pm-4", label: "산뜻 로션", kinds: ["lotion"], filter: light, tilt: { MOIST: 0.3 } },
      { id: "o-pm-5", label: "수분 보습크림", kinds: ["cream"], tilt: { MOIST: 0.3, BARRIER: 0.2 } },
    ],
  },
  dry: {
    am: [
      { id: "d-am-1", label: "보습 토너", kinds: ["toner"], tilt: { MOIST: 0.3 } },
      { id: "d-am-2", label: "수분·장벽 앰플", kinds: ["ampoule"], tilt: { MOIST: 0.2, BARRIER: 0.3 } },
      { id: "d-am-3", label: "로션", kinds: ["lotion"], tilt: { MOIST: 0.2 } },
      { id: "d-am-4", label: "보습 크림", kinds: ["cream"], tilt: { RICH: 0.2, MOIST: 0.2 } },
    ],
    pm: [
      { id: "d-pm-1", label: "저자극 클렌저", kinds: ["cleanser"], tilt: { GENTLE: 0.5 } },
      { id: "d-pm-2", label: "고보습 토너", kinds: ["toner"], tilt: { MOIST: 0.4, RICH: 0.1 } },
      { id: "d-pm-3", label: "고농축 앰플", kinds: ["ampoule"], tilt: { BARRIER: 0.3, GENTLE: 0.2 } },
      { id: "d-pm-4", label: "보습 로션", kinds: ["lotion"], tilt: { RICH: 0.2, MOIST: 0.2 } },
      { id: "d-pm-5", label: "장벽 집중 크림", kinds: ["cream"], tilt: { BARRIER: 0.5, RICH: 0.2 } },
    ],
  },
};

/* 루틴 카드에 보여줄 쉬운 단계 이름(어려운 말은 괄호로 풀이)과 한 줄 역할 */
const STEP_GUIDE = {
  "o-am-1": { easy: "피지(얼굴 기름)·수분 토너", role: "세안 후 피부결을 정돈하고 번들거림을 덜어 줘요" },
  "o-am-2": { easy: "산뜻 수분 세럼", role: "끈적임 없이 피부 속까지 수분을 채워 줘요" },
  "o-am-3": { easy: "가벼운 수분크림 / 선케어(자외선 차단)", role: "촉촉함을 가볍게 덮고, 외출 전에는 햇빛을 막아 줘요" },
  "o-pm-1": { easy: "약산성(피부와 비슷한 산도) 클렌저", role: "자극을 덜 주면서 하루 동안 쌓인 기름과 노폐물을 씻어내요" },
  "o-pm-2": { easy: "진정(예민함 달래기) 토너", role: "세안 후 예민해진 피부를 달래고 결을 정돈해요" },
  "o-pm-3": { easy: "집중 진정(예민함 달래기) 앰플", role: "붉어지거나 예민한 부분을 집중해서 챙겨 줘요" },
  "o-pm-4": { easy: "산뜻 로션", role: "가볍게 수분과 유분을 채워 줘요" },
  "o-pm-5": { easy: "수분 보습크림", role: "자는 동안 수분이 날아가지 않게 마무리해 줘요" },
  "d-am-1": { easy: "보습 토너", role: "세안 직후 건조해진 피부에 수분을 먼저 채워 줘요" },
  "d-am-2": { easy: "수분·장벽(피부 보호막) 앰플", role: "수분을 채우고 피부 보호막을 튼튼하게 가꿔 줘요" },
  "d-am-3": { easy: "로션", role: "수분과 유분을 고르게 더해 피부를 부드럽게 해요" },
  "d-am-4": { easy: "보습 크림", role: "촉촉함이 오래가도록 보습막(수분 증발을 막는 막)으로 덮어 줘요" },
  "d-pm-1": { easy: "저자극(순한) 클렌저", role: "당김 없이 순하게 하루의 노폐물을 씻어내요" },
  "d-pm-2": { easy: "고보습(진한 보습) 토너", role: "세안 후 건조함을 바로 잡아 주는 첫 보습 단계예요" },
  "d-pm-3": { easy: "고농축(성분이 진한) 앰플", role: "피부 보호막과 예민함을 집중해서 챙겨요" },
  "d-pm-4": { easy: "보습 로션", role: "크림 전에 수분과 유분을 넉넉히 채워 줘요" },
  "d-pm-5": { easy: "장벽(피부 보호막) 집중 크림", role: "자는 동안 피부 보호막을 채우고 촉촉함을 지켜 줘요" },
};

const POOL_SIZE = 7;
const PICK_COUNT = 3;

function routineGroupOf(stageNo) {
  return stageNo <= 4 ? "oily" : "dry";
}

/* 단계별 상위 7개 후보군(Top Pool) */
function buildRoutine(axes, stageNo) {
  const group = ROUTINES[routineGroupOf(stageNo)];
  const make = (steps) =>
    steps.map((step, i) => {
      let items = PRODUCTS.filter((p) => step.kinds.includes(p.kind));
      if (step.filter) {
        const narrowed = items.filter(step.filter);
        if (narrowed.length >= POOL_SIZE) items = narrowed;
      }
      const pool = items
        .map((p) => scoreProduct(p, axes, step.tilt))
        .sort((a, b) => b.score - a.score || b.matchedCount - a.matchedCount || a.id - b.id)
        .slice(0, POOL_SIZE);
      return { ...step, ...STEP_GUIDE[step.id], no: i + 1, pool };
    });
  return { group: routineGroupOf(stageNo), am: make(group.am), pm: make(group.pm) };
}

/* 가중 비복원 샘플링: 일치도가 높을수록 뽑힐 확률이 큼 → 결과는 일치도 순 정렬 */
function samplePicks(pool, k = PICK_COUNT, rand = Math.random) {
  const top = pool.length ? pool[0].score : 0;
  const bag = pool.map((p) => ({ p, w: Math.exp((p.score - top) / 6) }));
  const picked = [];
  while (picked.length < k && bag.length) {
    const total = bag.reduce((a, b) => a + b.w, 0);
    let r = rand() * total;
    let idx = 0;
    for (; idx < bag.length - 1; idx++) {
      r -= bag[idx].w;
      if (r <= 0) break;
    }
    picked.push(bag[idx].p);
    bag.splice(idx, 1);
  }
  return picked.sort((a, b) => b.score - a.score || a.id - b.id);
}

const comboKey = (list) => list.map((p) => p.id).sort((a, b) => a - b).join(",");

/* 현재 조합과 다른 새 조합 뽑기 (가능한 조합이 하나뿐이면 그대로) */
function resamplePicks(pool, current) {
  const now = comboKey(current || []);
  let next = samplePicks(pool);
  for (let i = 0; i < 24 && comboKey(next) === now && pool.length > PICK_COUNT; i++) next = samplePicks(pool);
  if (comboKey(next) === now && pool.length > PICK_COUNT) {
    /* 확률적으로 계속 같으면 마지막 자리를 후보군의 다른 제품으로 교체 */
    const ids = new Set(current.map((p) => p.id));
    const alt = pool.find((p) => !ids.has(p.id));
    next = [...current.slice(0, PICK_COUNT - 1), alt].sort((a, b) => b.score - a.score || a.id - b.id);
  }
  return next;
}

/* 처음에는 단계별 실제 일치도 TOP 3, 이후 "다른 제품 조합 보기"로 교체 */
function initialPicks(routine) {
  const picks = {};
  for (const step of [...routine.am, ...routine.pm]) picks[step.id] = step.pool.slice(0, PICK_COUNT);
  return picks;
}

const store = {
  get(k, fallback) {
    try {
      const v = window.localStorage.getItem(k);
      return v === null ? fallback : JSON.parse(v);
    } catch (e) {
      return fallback;
    }
  },
  set(k, v) {
    try {
      window.localStorage.setItem(k, JSON.stringify(v));
      return true;
    } catch (e) {
      return false;
    }
  },
  remove(k) {
    try {
      window.localStorage.removeItem(k);
    } catch (e) {
      /* 저장소를 쓸 수 없는 환경 */
    }
  },
};

/* ---------- 내 결과 저장·복원 (인앱 브라우저에서 나갔다 와도 결과 유지) ---------- */
const NAME_KEY = "friday_nickname";
const SESSION_KEY = "skincloud_session";
const LEGACY_E2 = { good: -3, normal: 0, sleep: 2, hvac: 2, both: 3 };

/* 문항이 바뀌었거나 값이 손상된 기록은 무시하고 첫 화면부터 시작 */
function loadSession() {
  const s = store.get(SESSION_KEY, null);
  if (!s || typeof s !== "object" || !s.answers) return null;
  const answers = { ...s.answers };
  /* 이전 버전에서 선택지로 저장된 E2 응답은 같은 점수의 척도 값으로 변환 */
  if (Object.hasOwn(LEGACY_E2, answers.E2)) answers.E2 = LEGACY_E2[answers.E2];
  const valid = QUESTIONS.every((q) => Number.isInteger(answers[q.id]) && Math.abs(answers[q.id]) <= 3);
  if (!valid) return null;
  return { answers, name: typeof s.name === "string" ? s.name : "", screen: "result", toRoutine: s.screen === "recommend" };
}

/* 친구 링크로 들어와 테스트를 마친 뒤 새로고침해도 내 결과가 열리도록 주소에서 공유 파라미터 제거 */
function clearReferralParams() {
  try {
    const u = new URL(window.location.href);
    ["s", "ref", "name", "stage", "kw"].forEach((k) => u.searchParams.delete(k));
    window.history.replaceState(window.history.state, "", u.pathname + u.search + u.hash);
  } catch (e) {
    /* 주소를 바꿀 수 없는 환경 */
  }
}

/* =========================================================
   UI 컴포넌트
   ========================================================= */

function Disclaimer() {
  return <p className="disclaimer">{DISCLAIMER}</p>;
}

/* 서비스 안내 · 공식 채널 · 비제휴 고지 (첫 화면, 결과, 추천 공용) */
function SiteFooter({ notify }) {
  /* 메일 앱이 열리지 않는 인앱 브라우저에서도 문의할 수 있도록 주소를 함께 복사 */
  const copyEmail = async () => {
    const ok = await copyText(CONTACT_EMAIL);
    if (ok) notify("이메일 주소가 복사되었어요");
  };
  return (
    <footer className="site-foot">
      <p className="foot-name">
        <b>SkinCloud</b> · 전성분 데이터 매칭 서비스
      </p>
      <p className="foot-row">
        <span>
          Instagram{" "}
          <a href={INSTAGRAM_URL} target="_blank" rel="noopener noreferrer">
            @skincloud.kr
          </a>
        </span>
        <span aria-hidden="true">·</span>
        <span>
          문의{" "}
          <a href={`mailto:${CONTACT_EMAIL}`} onClick={copyEmail}>
            {CONTACT_EMAIL}
          </a>
        </span>
      </p>
      <p className="foot-notice">{BRAND_NOTICE}</p>
    </footer>
  );
}

/* ---------- 첫 화면: 1스크린 미니멀 테스트 진입 ---------- */
/* 표지 카드 4가지 버전 (의약품 연상 그래픽 없이 구름·버블·유리·물방울 추상 그래픽만 사용) */
const COVERS = [
  { id: "sky", name: "스카이 클라우드", bg: "linear-gradient(135deg,#E0F2FE 0%,#F0F9FF 100%)", lines: ["스킨클라우드만의", "데이터가 담긴", "전성분 피부 매칭"] },
  { id: "pulse", name: "데이터 펄스", bg: "linear-gradient(135deg,#E0F7FA 0%,#EFF6FF 100%)", lines: ["전성분 함량 순서까지", "데이터로 분석하는", "10단계 피부 스펙트럼"] },
  { id: "glass", name: "글래스 레이어", bg: "linear-gradient(135deg,#EEF2FF 0%,#F0F9FF 100%)", lines: ["후기보다 먼저", "내 피부 지수로 찾는", "유수분 맞춤 밸런스"] },
  { id: "orbit", name: "퓨어 워터 오빗", bg: "linear-gradient(135deg,#F0F9FF 0%,#FFFFFF 100%)", lines: ["10문항 1분 체크로", "내 피부에 딱 맞는", "성분 일치도 확인하기"] },
];

function CloudShapes({ y = 0 }) {
  return (
    <>
      <g filter="url(#cvSoft)" fill="#ffffff" opacity="0.8" transform={`translate(0 ${y})`}>
        <circle cx="46" cy="104" r="24" />
        <circle cx="78" cy="92" r="31" />
        <circle cx="114" cy="104" r="25" />
        <rect x="32" y="100" width="98" height="30" rx="15" />
      </g>
      <g fill="#ffffff" opacity="0.94" transform={`translate(0 ${y})`}>
        <circle cx="62" cy="114" r="18" />
        <circle cx="86" cy="107" r="22" />
        <circle cx="110" cy="116" r="15" />
        <rect x="48" y="112" width="76" height="20" rx="10" />
      </g>
    </>
  );
}

function CoverDefs() {
  return (
    <defs>
      <filter id="cvSoft" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="3" />
      </filter>
      <filter id="cvGlow" x="-100%" y="-100%" width="300%" height="300%">
        <feGaussianBlur stdDeviation="2.4" />
      </filter>
      <radialGradient id="cvBubSky" cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="60%" stopColor="#7DD3FC" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#0EA5E9" stopOpacity="0.38" />
      </radialGradient>
      <radialGradient id="cvBubMint" cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="60%" stopColor="#99F6E4" stopOpacity="0.5" />
        <stop offset="100%" stopColor="#2DD4BF" stopOpacity="0.36" />
      </radialGradient>
      <radialGradient id="cvBubLav" cx="35%" cy="30%" r="75%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="60%" stopColor="#C7D2FE" stopOpacity="0.55" />
        <stop offset="100%" stopColor="#818CF8" stopOpacity="0.36" />
      </radialGradient>
      <radialGradient id="cvCore" cx="38%" cy="32%" r="78%">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="1" />
        <stop offset="55%" stopColor="#CFFAFE" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#67E8F9" stopOpacity="0.55" />
      </radialGradient>
      <linearGradient id="cvGlassA" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.85" />
        <stop offset="100%" stopColor="#BAE6FD" stopOpacity="0.55" />
      </linearGradient>
      <linearGradient id="cvGlassB" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#C7D2FE" stopOpacity="0.6" />
      </linearGradient>
      <linearGradient id="cvDrop" x1="0.3" y1="0" x2="0.7" y2="1">
        <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
        <stop offset="55%" stopColor="#BAE6FD" stopOpacity="0.8" />
        <stop offset="100%" stopColor="#38BDF8" stopOpacity="0.6" />
      </linearGradient>
    </defs>
  );
}

/* 버전 1: 구름 위 파스텔 버블 3개가 각기 다른 속도로 부유 */
function ArtSky() {
  return (
    <>
      <CloudShapes />
      <g className="cv-float f1">
        <circle cx="104" cy="40" r="18" fill="url(#cvBubSky)" />
        <ellipse cx="98" cy="33" rx="5.5" ry="3.2" fill="#ffffff" opacity="0.9" />
      </g>
      <g className="cv-float f2">
        <circle cx="46" cy="58" r="13" fill="url(#cvBubLav)" />
        <ellipse cx="42" cy="53" rx="4" ry="2.4" fill="#ffffff" opacity="0.9" />
      </g>
      <g className="cv-float f3">
        <circle cx="140" cy="70" r="9" fill="url(#cvBubMint)" />
        <ellipse cx="137" cy="67" rx="2.8" ry="1.7" fill="#ffffff" opacity="0.9" />
      </g>
    </>
  );
}

/* 버전 2: 유리 원형 코어에서 수분 파동 링이 퍼짐 */
function ArtPulse() {
  return (
    <>
      {[0, 1, 2].map((n) => (
        <circle key={n} className={`cv-ring r${n}`} cx="88" cy="70" r="26" fill="none" stroke="#22D3EE" strokeWidth="1.4" />
      ))}
      <circle cx="88" cy="70" r="40" fill="#ffffff" opacity="0.35" />
      <circle className="cv-core" cx="88" cy="70" r="26" fill="url(#cvCore)" />
      <ellipse cx="80" cy="60" rx="8" ry="4.6" fill="#ffffff" opacity="0.95" />
      <g fill="#0EA5E9" opacity="0.55">
        <rect x="80" y="74" width="3" height="8" rx="1.5" />
        <rect x="86" y="70" width="3" height="12" rx="1.5" />
        <rect x="92" y="66" width="3" height="16" rx="1.5" />
      </g>
      <circle className="cv-float f2" cx="134" cy="38" r="6" fill="url(#cvBubMint)" />
      <circle className="cv-float f3" cx="40" cy="104" r="8" fill="url(#cvBubSky)" />
    </>
  );
}

/* 버전 3: 반투명 유리 카드 2장이 유수분 밸런스를 맞추듯 교차 */
function ArtGlass() {
  return (
    <>
      <circle cx="96" cy="70" r="50" fill="#ffffff" opacity="0.45" />
      <g className="cv-glass a">
        <rect x="46" y="34" width="62" height="78" rx="14" fill="url(#cvGlassA)" />
        <rect x="56" y="48" width="26" height="5" rx="2.5" fill="#38BDF8" opacity="0.7" />
        <rect x="56" y="58" width="40" height="4" rx="2" fill="#ffffff" opacity="0.9" />
        <rect x="56" y="66" width="32" height="4" rx="2" fill="#ffffff" opacity="0.9" />
      </g>
      <g className="cv-glass b">
        <rect x="84" y="28" width="62" height="78" rx="14" fill="url(#cvGlassB)" />
        <rect x="94" y="80" width="26" height="5" rx="2.5" fill="#818CF8" opacity="0.7" />
        <rect x="94" y="90" width="40" height="4" rx="2" fill="#ffffff" opacity="0.9" />
        <circle cx="128" cy="46" r="7" fill="#ffffff" opacity="0.9" />
      </g>
    </>
  );
}

/* 버전 4: 맑은 물방울 궤도를 따라 빛방울이 천천히 회전 */
function ArtOrbit() {
  return (
    <>
      <circle cx="90" cy="72" r="50" fill="none" stroke="#7DD3FC" strokeOpacity="0.45" strokeWidth="1" />
      <circle cx="90" cy="72" r="34" fill="none" stroke="#A5B4FC" strokeOpacity="0.4" strokeWidth="1" />
      <path d="M90 44 C 101 58 108 67 108 78 A 18 18 0 0 1 72 78 C 72 67 79 58 90 44 Z" fill="url(#cvDrop)" />
      <ellipse cx="83" cy="74" rx="4" ry="7" fill="#ffffff" opacity="0.85" />
      <g className="cv-spin s1">
        <circle cx="140" cy="72" r="7" fill="#7DD3FC" opacity="0.5" filter="url(#cvGlow)" />
        <circle cx="140" cy="72" r="3.6" fill="#ffffff" />
      </g>
      <g className="cv-spin s2">
        <circle cx="56" cy="72" r="5" fill="#A5B4FC" opacity="0.55" filter="url(#cvGlow)" />
        <circle cx="56" cy="72" r="2.6" fill="#ffffff" />
      </g>
    </>
  );
}

const COVER_ART = { sky: ArtSky, pulse: ArtPulse, glass: ArtGlass, orbit: ArtOrbit };

/* 첫 화면 표지 카드: 접속 시 랜덤 버전 → 4초마다 자동 전환, 카드 터치·도트로 수동 전환 */
function CoverCard() {
  const [idx, setIdx] = useState(() => Math.floor(Math.random() * COVERS.length));
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const t = window.setTimeout(() => setIdx((i) => (i + 1) % COVERS.length), 4000);
    return () => window.clearTimeout(t);
  }, [idx, tick]);

  const go = (n) => {
    setIdx(n);
    setTick((t) => t + 1);
  };

  const cover = COVERS[idx];
  const Art = COVER_ART[cover.id];

  return (
    <div
      className="visual-card"
      role="region"
      aria-roledescription="carousel"
      aria-label={`표지 ${idx + 1} / ${COVERS.length}: ${cover.name}`}
      onClick={() => go((idx + 1) % COVERS.length)}
    >
      {COVERS.map((c, n) => (
        <span key={c.id} className={`cv-bg ${n === idx ? "on" : ""}`} style={{ background: c.bg }} aria-hidden="true" />
      ))}
      <p className="visual-copy cv-in" key={`t-${cover.id}`}>
        {cover.lines[0]}
        <br />
        {cover.lines[1]}
        <br />
        <b>{cover.lines[2]}</b>
      </p>
      <svg className="art cv-in d1" key={`a-${cover.id}`} viewBox="20 14 140 128" role="img" aria-label={`${cover.name} 추상 그래픽`}>
        <CoverDefs />
        <Art />
      </svg>
      <div className="cv-dots" role="tablist" aria-label="표지 선택">
        {COVERS.map((c, n) => (
          <button
            key={c.id}
            type="button"
            role="tab"
            aria-selected={n === idx}
            aria-label={`${n + 1}번 표지: ${c.name}`}
            className={`cv-dot ${n === idx ? "on" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              go(n);
            }}
          >
            <span />
          </button>
        ))}
      </div>
    </div>
  );
}

function Intro({ name, setName, onStart, referral, notify }) {
  return (
    <div className="intro">
      <header className="wordmark" aria-label="SkinCloud">
        <span>SKINCLOUD</span>
        <svg className="wm-cloud" viewBox="0 0 24 16" aria-hidden="true">
          <path d="M6.5 14h11a4 4 0 0 0 .4-7.98A5.5 5.5 0 0 0 7.3 5.2 4.4 4.4 0 0 0 6.5 14z" fill="none" stroke="#0284c7" strokeWidth="1.6" strokeLinejoin="round" />
        </svg>
      </header>

      <div className="intro-title">
        {referral && (
          <p className="ref-badge">
            <span className="ref-dot" aria-hidden="true" />
            {referral.name}님의 분석 결과: Level {referral.stage} · {STAGES[referral.stage].name}
          </p>
        )}
        <p className="intro-tag">{referral ? "나도 1분 만에 내 피부 데이터 확인하기" : "전성분 데이터 기반 1분 체크"}</p>
        <h1>피부 타입 &amp; 성분 매칭 테스트</h1>
      </div>

      <CoverCard />

      <form
        className="start-form"
        onSubmit={(e) => {
          e.preventDefault();
          onStart();
        }}
      >
        <label className="nick-label" htmlFor="nick">
          닉네임 <span>(선택)</span>
        </label>
        <input
          id="nick"
          className="nick-input"
          value={name}
          maxLength={10}
          placeholder="예: 이름 또는 닉네임 입력"
          onChange={(e) => setName(e.target.value)}
          autoComplete="nickname"
          aria-label="닉네임 (선택)"
        />
        <button className="btn navy" type="submit">
          테스트 시작하기 →
        </button>
      </form>

      <div className="intro-foot">
        <p className="intro-disc">{DISCLAIMER}</p>
        <SiteFooter notify={notify} />
      </div>
    </div>
  );
}

function Survey({ order, variants, answers, setAnswer, index, setIndex, onDone }) {
  const q = QUESTIONS[order[index]];
  const selected = answers[q.id];
  const progress = ((index + (selected !== undefined ? 1 : 0)) / QUESTIONS.length) * 100;

  const choose = (v) => {
    setAnswer(q.id, v);
    /* 마지막 문항은 자동으로 넘기지 않고 '결과 확인하기' 버튼으로 진행 */
    if (index < QUESTIONS.length - 1) {
      window.setTimeout(() => setIndex(index + 1), 260);
    }
  };

  return (
    <div className="screen survey">
      <div className="survey-top">
        <button
          className="back"
          onClick={() => setIndex(Math.max(0, index - 1))}
          disabled={index === 0}
          aria-label="이전 문항"
        >
          <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M12.5 4.5 7 10l5.5 5.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
        </button>
        <div className="progress" role="progressbar" aria-valuenow={Math.round(progress)} aria-valuemin={0} aria-valuemax={100}>
          <div className="progress-fill" style={{ width: `${progress}%` }} />
        </div>
        <span className="count">
          {index + 1}/{QUESTIONS.length}
        </span>
      </div>

      <div className="card q-card" key={q.id}>
        <p className="q-text">{q.texts[variants[q.id]]}</p>
        <div className="scale" role="radiogroup" aria-label="응답 척도">
          {SCALE.map((s) => (
            <button
              key={s.v}
              role="radio"
              aria-checked={selected === s.v}
              aria-label={s.v > 0 ? `그렇다 ${s.v}단계` : s.v < 0 ? `그렇지 않다 ${-s.v}단계` : "중립"}
              className={`dot-hit ${s.tone} ${selected === s.v ? "on" : ""}`}
              onClick={() => choose(s.v)}
            >
              <span className="dot" style={{ width: s.size, height: s.size }} />
            </button>
          ))}
        </div>
        <div className="scale-labels">
          <span className="agree-t">그렇다</span>
          <span className="disagree-t">그렇지 않다</span>
        </div>
      </div>

      {index === QUESTIONS.length - 1 && selected !== undefined && (
        <button className="btn primary result-go" onClick={onDone}>
          결과 확인하기
        </button>
      )}
    </div>
  );
}


/* 수직 10단계 유수분 스펙트럼 (위 Level 1 극지성 → 아래 Level 10 극건성) */
const ROW = 34;
function VSpectrum({ stageNo, axes }) {
  const top = (stageNo - 0.5) * ROW;
  const color = LEVEL_COLORS[stageNo];
  return (
    <div className="vspec" aria-label={`10단계 유수분 스펙트럼 중 Level ${stageNo}`}>
      <div className="vspec-head">
        <span className="vspec-title">유수분 스펙트럼</span>
        <span className="vspec-range">극지성 → 극건성</span>
      </div>
      <div className="vspec-body" style={{ height: ROW * 10 }}>
        <div className="vspec-track" style={{ top: ROW / 2, bottom: ROW / 2 }} />
        <div className="vspec-balance" style={{ top: 4.5 * ROW }} aria-hidden="true" />
        {STAGES.slice(1).map((st) => {
          const on = st.no === stageNo;
          return (
            <div key={st.no} className={`vspec-row ${on ? "on" : ""}`} style={{ top: (st.no - 1) * ROW, height: ROW }}>
              <span className="vspec-no">{st.no}</span>
              <span className="vspec-name">{st.name}</span>
              {on ? (
                <span className="vspec-val">
                  유분 {axes.O.display}% · 수분 {axes.H.display}%
                </span>
              ) : st.no === 5 ? (
                <>
                  <span className="vspec-dash" aria-hidden="true" />
                  <span className="vspec-bal">유수분 균형점</span>
                </>
              ) : null}
            </div>
          );
        })}
        <span className="vspec-dot" style={{ "--y": `${top}px`, top, background: color }} aria-hidden="true" />
      </div>
    </div>
  );
}

const levelOf = (pct) => (pct >= 70 ? "높음" : pct >= 50 ? "약간 높음" : pct >= 30 ? "약간 낮음" : "낮음");

/* 4대 지수 세로형 캡슐 바 그래프 */
function VBars({ axes }) {
  return (
    <div className="vbars" role="img" aria-label={AXES.map((a) => `${a.label} ${axes[a.key].display}%`).join(", ")}>
      <div className="vspec-head">
        <span className="vspec-title">4대 피부 지수</span>
        <span className="vspec-range">0~100%</span>
      </div>
      <div className="vbars-grid">
        {AXES.map((a) => {
          const v = axes[a.key].display;
          return (
            <div className="vbar" key={a.key}>
              <span className="vbar-num">
                {v}
                <small>%</small>
              </span>
              <div className="vbar-track">
                <div className="vbar-fill" style={{ height: `${Math.max(v, 4)}%`, background: a.color }} />
              </div>
              <span className="vbar-label">{a.short}</span>
              <span className="vbar-level">{levelOf(v)}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

const LOADING_STEPS = (name) => [
  "4대 피부 지수 가중치를 계산하고 있어요...",
  "전성분 함량 순서 데이터를 비교하는 중이에요...",
  `${name ? name + "님" : "당신"}의 10단계 피부 스펙트럼 결과를 종합하고 있어요!`,
];

function Loading({ name, onDone }) {
  const steps = LOADING_STEPS(name);
  const [step, setStep] = useState(0);

  useEffect(() => {
    const t1 = window.setTimeout(() => setStep(1), 700);
    const t2 = window.setTimeout(() => setStep(2), 1400);
    const t3 = window.setTimeout(onDone, 2200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [onDone]);

  return (
    <div className="loading" role="status" aria-live="polite">
      <div className="card loading-card">
        <div className="loader-art" aria-hidden="true">
          <span className="halo" />
          <svg className="orbit" viewBox="0 0 120 120">
            <circle cx="60" cy="14" r="7" fill="#7dd3fc" />
            <circle cx="104" cy="74" r="5" fill="#a5b4fc" />
            <circle cx="22" cy="86" r="6" fill="#bae6fd" />
          </svg>
          <svg className="cloud-ico" viewBox="0 0 64 44">
            <path d="M16 40h32a12 12 0 0 0 1.2-23.94A16 16 0 0 0 18.4 13.2 13.4 13.4 0 0 0 16 40z" fill="#fff" stroke="#38bdf8" strokeWidth="2.4" strokeLinejoin="round" />
            <circle cx="25" cy="28" r="2.4" fill="#0284c7" />
            <circle cx="33" cy="24" r="2.4" fill="#0284c7" />
            <circle cx="41" cy="29" r="2.4" fill="#0284c7" />
            <path d="M25 28 33 24 41 29" fill="none" stroke="#0284c7" strokeWidth="1.4" />
          </svg>
        </div>
        <p className="loading-title">피부 데이터 분석 중</p>
        <p className="loading-text" key={step}>
          {steps[step]}
        </p>
        <div className="loading-track">
          <div className="loading-fill" />
        </div>
        <div className="loading-steps">
          {steps.map((_, i) => (
            <span key={i} className={i <= step ? "on" : ""} />
          ))}
        </div>
      </div>
    </div>
  );
}

/* 결과 공개 파티클 (순수 CSS keyframes) */
const PARTICLES = Array.from({ length: 22 }, (_, i) => {
  const angle = (360 / 22) * i + (i % 2 ? 8 : -6);
  const dist = 90 + ((i * 37) % 70);
  const size = 5 + ((i * 13) % 8);
  const color = ["#38bdf8", "#ffffff", "#7dd3fc", "#bae6fd", "#a5b4fc"][i % 5];
  const delay = (i % 4) * 0.04;
  return { angle, dist, size, color, delay, star: i % 3 === 0 };
});

function Burst() {
  const [show, setShow] = useState(true);
  useEffect(() => {
    const t = window.setTimeout(() => setShow(false), 1400);
    return () => window.clearTimeout(t);
  }, []);
  if (!show) return null;
  return (
    <div className="burst" aria-hidden="true">
      <span className="flash" />
      {PARTICLES.map((pt, i) => (
        <span
          key={i}
          className={`particle ${pt.star ? "star" : ""}`}
          style={{
            "--a": `${pt.angle}deg`,
            "--d": `${pt.dist}px`,
            width: pt.size,
            height: pt.size,
            background: pt.star ? "transparent" : pt.color,
            color: pt.color === "#ffffff" ? "#38bdf8" : pt.color,
            animationDelay: `${pt.delay}s`,
          }}
        >
          {pt.star ? "✦" : ""}
        </span>
      ))}
    </div>
  );
}

function NameEditor({ name, setName }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(name);

  useEffect(() => setDraft(name), [name]);

  const save = () => {
    setName(draft.trim().slice(0, 10));
    setEditing(false);
  };

  if (editing) {
    return (
      <form
        className="name-form"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <input
          autoFocus
          value={draft}
          maxLength={10}
          placeholder="닉네임 (최대 10자)"
          onChange={(e) => setDraft(e.target.value)}
          onBlur={save}
          aria-label="닉네임"
        />
        <span className="name-suffix">님의</span>
      </form>
    );
  }
  return (
    <button className="name-btn" onClick={() => setEditing(true)} title="눌러서 닉네임 바꾸기">
      {name ? `${name}님의` : "당신의"} 피부 데이터 분석 결과 <span className="pen">✎</span>
    </button>
  );
}

function ScreenHeader({ onRestart }) {
  return (
    <header className="top-bar">
      <span className="top-logo">SKINCLOUD</span>
      <button className="retest" onClick={onRestart}>
        다시 테스트하기
      </button>
    </header>
  );
}

/* 결과 요약 → 주의 포인트 1줄 → 맞춤 루틴을 한 번에 스크롤로 읽는 결과 페이지 */
function ResultPage({ type, axes, name, setName, topScore, routine, picks, tab, setTab, onShuffle, onShare, onStory, onCopyLink, onRestart, notify, toRoutine }) {
  const routineRef = useRef(null);
  const ctaRef = useRef(null);
  const [showBar, setShowBar] = useState(false);
  const steps = routine[tab];
  const guide = STAGE_GUIDE[type.stage.no];
  const groupText = routine.group === "oily" ? "Level 1~4 지성·수부지 루틴" : "Level 5~10 중성·건성 루틴";

  const scrollToRoutine = useCallback((smooth = true) => {
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    routineRef.current?.scrollIntoView({ behavior: smooth && !reduce ? "smooth" : "auto", block: "start" });
  }, []);

  /* 하단 고정 버튼: 카드 안 메인 버튼이 안 보이고 루틴 섹션에 닿기 전까지만 표시 */
  useEffect(() => {
    let raf = 0;
    const check = () => {
      raf = 0;
      const vh = window.innerHeight;
      const cta = ctaRef.current?.getBoundingClientRect();
      const sec = routineRef.current?.getBoundingClientRect();
      if (!cta || !sec) return;
      const ctaVisible = cta.top < vh && cta.bottom > 0;
      const reached = sec.top < vh - 80;
      setShowBar(!ctaVisible && !reached);
    };
    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(check);
    };
    check();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, []);

  /* 이전 버전에서 추천 화면을 보다가 나갔다면 루틴 위치에서 다시 시작 */
  useEffect(() => {
    if (!toRoutine) return undefined;
    /* 화면 전환 시 맨 위로 올리는 동작이 끝난 다음 프레임에 이동 */
    const id = window.requestAnimationFrame(() => scrollToRoutine(false));
    return () => window.cancelAnimationFrame(id);
  }, [toRoutine, scrollToRoutine]);

  const ctaLabel = `내 피부 밸런스 맞추는 ${steps.length}단계 루틴 바로 보기`;

  return (
    <div className="screen">
      <ScreenHeader onRestart={onRestart} />
      <div className="reveal-wrap">
        <Burst />
        <div className="card result-card reveal">
          <NameEditor name={name} setName={setName} />
          {type.care.length > 0 && (
            <div className="care-tags">
              {type.care.map((c) => (
                <span className="care-tag" key={c.name}>
                  {c.name}
                </span>
              ))}
            </div>
          )}
          <div className="stage-head">
            <span className="stage-badge">Level {type.code}</span>
            <h2 className="type-name">{type.stage.name}</h2>
          </div>
          <p className="type-en">{type.stage.range}</p>
          <button className="teaser" onClick={() => scrollToRoutine()}>
            <span>
              <b>전성분 일치도 {topScore}%</b> · {PRODUCTS.length}개 중 맞춤 루틴 준비됐어요
            </span>
            <svg width="12" height="7" viewBox="0 0 12 7" aria-hidden="true"><path d="m1 1 5 5 5-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
          </button>
          <VSpectrum stageNo={type.stage.no} axes={axes} />
          <VBars axes={axes} />
          <div className="focus">
            <span className="focus-label">케어 포인트</span>
            <span className="focus-text">{type.focus.map(easyFocus).join(" · ")}</span>
          </div>
          <p className="desc">{type.desc}</p>
          <IngTags items={type.keywords.map((k) => ({ name: k }))} center />
          <div className="result-share">
            <button className="btn secondary" onClick={onShare}>
              결과 공유하기
            </button>
            <button className="btn secondary" onClick={onStory}>
              스토리 카드 만들기
            </button>
          </div>
          <button className="btn routine-cta" ref={ctaRef} onClick={() => scrollToRoutine()}>
            {ctaLabel}
            <span className="cta-arrow" aria-hidden="true">
              ↓
            </span>
          </button>
        </div>
      </div>

      <p className="caution">
        <span className="caution-label">주의 포인트</span>
        {guide.caution}
      </p>

      <section className="routine-section" ref={routineRef} id="routine" aria-labelledby="routine-title">
        <div className="routine-head">
          <p className="tiny">{type.typeName} 맞춤</p>
          <h2 id="routine-title">
            내 피부 맞춤 {steps.length}단계 스킨케어 루틴
          </h2>
        </div>
        <p className="rx-summary">
          {name ? `${name}님의` : "당신의"} <b>{type.stage.name}</b> 피부는 <b>{guide.need}</b> 루틴이 필요합니다.
        </p>
        <RoutineTabs tab={tab} setTab={setTab} />
        <section className="card flow-card" key={`flow-${tab}`}>
          <p className="flow-title">
            {groupText} · {tab === "am" ? "아침" : "저녁"} {steps.length}단계
          </p>
          <ol className="flow">
            {steps.map((s) => (
              <li key={s.id}>
                <span className="flow-no">{s.no}</span>
                <span className="flow-label">{s.label}</span>
              </li>
            ))}
          </ol>
          {routine.group === "dry" && tab === "am" && <p className="flow-tip">외출 전에는 마지막 단계 뒤에 선케어를 함께 챙겨 주세요.</p>}
        </section>
        <div className="steps" key={`steps-${tab}`}>
          {steps.map((s) => (
            <RoutineStep key={s.id} step={s} picks={picks[s.id] || []} time={tab} onShuffle={() => onShuffle(s)} />
          ))}
        </div>
        <p className="tiny sample-note">
          실제 판매 제품의 전성분 앞부분(표기 순서 8~12개)을 기준으로 계산한 일치도예요. 구매 전 제품 패키지의 전성분을 꼭 확인해 주세요.
        </p>
      </section>

      <ShareCard onStory={onStory} onCopyLink={onCopyLink} />
      {SHOW_AD_BANNER && <SponsorBanner />}
      <Disclaimer />
      <SiteFooter notify={notify} />
      {showBar && (
        <div className="cta-bar">
          <button className="btn routine-cta" onClick={() => scrollToRoutine()}>
            {ctaLabel}
            <span className="cta-arrow" aria-hidden="true">
              ↓
            </span>
          </button>
        </div>
      )}
    </div>
  );
}

function SponsorBanner() {
  return (
    <div className="sponsor" role="complementary" aria-label="광고">
      <span className="ad-label">AD / 성분 일치 브랜드 스폰서</span>
      <div className="sponsor-body">
        <div className="sponsor-img" aria-hidden="true">
          <span>AD</span>
        </div>
        <div>
          <p className="sponsor-title">광고 영역 예시</p>
          <p className="sponsor-text">이 자리는 MVP 테스트용 스폰서 배너 자리예요. 광고는 추천 순위에 영향을 주지 않아요.</p>
        </div>
      </div>
    </div>
  );
}

/* =========================================================
   공유: 링크 생성 · 클립보드 · 캔버스 스토리 이미지 · 파일 저장
   ========================================================= */

/* 실제 배포 시 서비스 주소를 넣어 주세요. 비워 두면 현재 페이지 주소를 사용합니다. */
const SERVICE_URL = "https://skincloud.vercel.app/";

function shareBase() {
  if (SERVICE_URL) return SERVICE_URL;
  try {
    const u = new URL(window.location.href);
    if (u.protocol === "http:" || u.protocol === "https:") return u.origin + u.pathname;
  } catch (e) {
    /* 주소를 읽을 수 없는 환경 */
  }
  return "https://skincloud.example";
}

function displayHost() {
  try {
    return new URL(shareBase()).host;
  } catch (e) {
    return "SkinCloud";
  }
}

/* 메신저에서 깔끔하게 보이도록 레벨 번호만 담은 짧은 주소 */
function buildShareLink(type) {
  return `${shareBase()}?s=${type.stage.no}`;
}

/* 공유 문구: 결과 요약 + 테스트 유도, 줄바꿈으로 나눈 2문단 */
function shareMessage(name, type, axes) {
  const nick = (name || "").trim();
  const who = nick ? `${nick}님의` : "내";
  return `${who} 피부 데이터: [Level ${type.code} · ${type.stage.name}] (유분 ${axes.O.display}% · 수분 ${axes.H.display}%)\n시중 화장품 ${PRODUCTS.length}개 전성분과 내 피부 일치도 확인하기 👇`;
}

/* 문구 + 링크 전체 (공유 시트·클립보드 공용) */
function buildShareText(name, type, axes) {
  return `${shareMessage(name, type, axes)}\n\n테스트 해보기 → ${buildShareLink(type)}`;
}

/* 공유 링크로 들어온 경우 (?s=3, 예전 링크 ?ref=share&name=...&stage=... 도 지원) */
function readReferral() {
  try {
    const q = new URLSearchParams(window.location.search);
    if (!q.has("s") && q.get("ref") !== "share") return null;
    const stage = parseInt(q.get("s") ?? q.get("stage"), 10);
    if (!(stage >= 1 && stage <= 10)) return null;
    const name = (q.get("name") || "").trim().slice(0, 10) || "친구";
    return { name, stage };
  } catch (e) {
    return null;
  }
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    try {
      const ta = document.createElement("textarea");
      ta.value = text;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand("copy");
      ta.remove();
      return ok;
    } catch (err) {
      return false;
    }
  }
}

/* Claude 미리보기에서는 downloads 기능, 일반 배포 환경에서는 <a download>로 저장 */
let downloadsPromise = null;
function getDownloads() {
  if (downloadsPromise) return downloadsPromise;
  downloadsPromise = new Promise((resolve) => {
    try {
      if (window.claude && typeof window.claude.use === "function") {
        const timer = window.setTimeout(() => resolve(null), 4000);
        window.claude
          .use("downloads")
          .then((ns) => {
            window.clearTimeout(timer);
            resolve(ns || null);
          })
          .catch(() => {
            window.clearTimeout(timer);
            resolve(null);
          });
        return;
      }
    } catch (e) {
      /* 미리보기 환경이 아님 */
    }
    resolve(null);
  });
  return downloadsPromise;
}

async function saveBlob(blob, filename) {
  const ns = await getDownloads();
  if (ns) {
    try {
      await ns.save({ filename, data: blob });
      return "saved";
    } catch (e) {
      if (e && e.code === "declined") return "declined";
      if (e && e.code === "rate_limited") return "busy";
    }
  }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    return "saved";
  } catch (e) {
    return "failed";
  }
}

function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, h / 2, w / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function wrapLines(ctx, text, maxWidth) {
  const words = text.split(" ");
  const lines = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);
  return lines;
}

function pill(ctx, text, cx, y, { font, bg, fg, padX = 28, h = 64 }) {
  ctx.font = font;
  const w = ctx.measureText(text).width + padX * 2;
  const x = cx - w / 2;
  ctx.fillStyle = bg;
  rr(ctx, x, y, w, h, h / 2);
  ctx.fill();
  ctx.fillStyle = fg;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, cx, y + h / 2 + 1);
  return w;
}

/* 1080 × 1920 인스타 스토리 이미지 (외부 라이브러리 없이 canvas로 직접 그림) */
async function renderStoryPNG({ name, type, axes }) {
  try {
    if (document.fonts && document.fonts.ready) await document.fonts.ready;
  } catch (e) {
    /* 글꼴 대기 실패 시 기본 글꼴 사용 */
  }
  const W = 1080;
  const H = 1920;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d");
  const FONT = "'Pretendard Variable', Pretendard, 'Noto Sans KR', system-ui, sans-serif";
  const f = (w, s) => `${w} ${s}px ${FONT}`;
  const C = { ink: "#191F28", body: "#333D4B", sub: "#8B95A1", sky: "#38BDF8", skyD: "#0284C7", skyL: "#E0F2FE", track: "#E2E8F0", box: "#F8FAFC" };

  /* 바탕 + 카드 */
  ctx.fillStyle = "#F4F6F9";
  ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W * 0.85, 120, 10, W * 0.85, 120, 700);
  g.addColorStop(0, "rgba(186,230,253,.55)");
  g.addColorStop(1, "rgba(186,230,253,0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  /* 상단 면책 고지 */
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.sub;
  ctx.font = f(500, 26);
  wrapLines(ctx, DISCLAIMER, W - 200).forEach((l, i) => ctx.fillText(l, W / 2, 96 + i * 38));

  const cx = 64;
  const cy = 190;
  const cw = W - 128;
  const ch = 1520;
  ctx.save();
  ctx.shadowColor = "rgba(15,23,42,.06)";
  ctx.shadowBlur = 40;
  ctx.shadowOffsetY = 8;
  ctx.fillStyle = "#FFFFFF";
  rr(ctx, cx, cy, cw, ch, 56);
  ctx.fill();
  ctx.restore();

  let y = cy + 104;
  ctx.fillStyle = C.ink;
  ctx.font = f(800, 34);
  ctx.textAlign = "center";
  ctx.fillText("S K I N C L O U D", W / 2, y);

  y += 72;
  ctx.fillStyle = C.sub;
  ctx.font = f(600, 34);
  ctx.fillText(`${name ? name + "님의" : "나의"} 피부 데이터 분석 결과`, W / 2, y);

  /* 서브 배지 (민감·생활환경 지수가 높을 때만) */
  y += 40;
  if (type.care.length) {
    ctx.font = f(700, 28);
    const tagW = type.care.map((c) => ctx.measureText(c.name).width + 56);
    const gap = 16;
    let tx = W / 2 - (tagW.reduce((a, b) => a + b, 0) + gap * (tagW.length - 1)) / 2;
    type.care.forEach((c, i) => {
      pill(ctx, c.name, tx + tagW[i] / 2, y, { font: f(700, 28), bg: "#F2F4F6", fg: C.body, h: 54 });
      tx += tagW[i] + gap;
    });
    y += 78;
  } else {
    y += 16;
  }

  pill(ctx, `Level ${type.code}`, W / 2, y, { font: f(800, 30), bg: C.skyL, fg: C.skyD, h: 60 });

  y += 148;
  ctx.fillStyle = C.ink;
  let nameSize = 84;
  ctx.font = f(800, nameSize);
  while (ctx.measureText(type.stage.name).width > cw - 140 && nameSize > 48) {
    nameSize -= 4;
    ctx.font = f(800, nameSize);
  }
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(type.stage.name, W / 2, y);

  y += 56;
  ctx.fillStyle = C.sub;
  ctx.font = f(500, 30);
  ctx.fillText(type.stage.range, W / 2, y);

  /* 좌: 수직 10단계 스펙트럼 / 우: 4대 지수 세로 캡슐 바 */
  const gy = y + 64;
  const gh = 700;
  const sx = cx + 56;
  const sw = cw - 112;
  const lw = 460;
  const rx = sx + lw + 20;
  const rw = sw - lw - 20;
  ctx.fillStyle = C.box;
  rr(ctx, sx, gy, lw, gh, 40);
  ctx.fill();
  rr(ctx, rx, gy, rw, gh, 40);
  ctx.fill();

  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "left";
  ctx.fillStyle = C.ink;
  ctx.font = f(700, 28);
  ctx.fillText("유수분 스펙트럼", sx + 36, gy + 64);
  ctx.fillText("4대 피부 지수", rx + 32, gy + 64);

  const rowH = 54;
  const ry0 = gy + 100;
  const trackX = sx + 56;
  const grad = ctx.createLinearGradient(0, ry0 + rowH / 2, 0, ry0 + rowH * 9.5);
  for (let n = 1; n <= 10; n++) grad.addColorStop((n - 1) / 9, LEVEL_COLORS[n]);
  ctx.fillStyle = grad;
  rr(ctx, trackX - 7, ry0 + rowH / 2, 14, rowH * 9, 7);
  ctx.fill();
  /* 유수분 균형점 기준선 (Level 5) */
  const balY = ry0 + rowH * 4.5;
  ctx.fillStyle = "#94A3B8";
  rr(ctx, trackX - 18, balY - 2, 36, 4, 2);
  ctx.fill();
  for (let n = 1; n <= 10; n++) {
    const cyR = ry0 + rowH * (n - 0.5);
    const on = n === type.stage.no;
    if (on) {
      ctx.fillStyle = C.skyL;
      rr(ctx, trackX + 26, cyR - 22, lw - 26 - 56 - 22, 44, 22);
      ctx.fill();
    }
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.fillStyle = on ? C.skyD : C.sub;
    ctx.font = f(800, 22);
    ctx.fillText(String(n), trackX + 44, cyR + 1);
    ctx.fillStyle = on ? C.ink : C.body;
    ctx.font = f(on ? 800 : 500, 25);
    ctx.fillText(STAGES[n].name, trackX + 82, cyR + 1);
    if (n === 5 && !on) {
      const nameEnd = trackX + 82 + ctx.measureText(STAGES[n].name).width + 14;
      ctx.save();
      ctx.strokeStyle = "#CBD5E1";
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.moveTo(nameEnd, cyR);
      ctx.lineTo(sx + lw - 100, cyR);
      ctx.stroke();
      ctx.restore();
      ctx.textAlign = "right";
      ctx.fillStyle = C.sub;
      ctx.font = f(600, 19);
      ctx.fillText("균형점", sx + lw - 30, cyR + 1);
    }
  }
  const dotY = ry0 + rowH * (type.stage.no - 0.5);
  ctx.fillStyle = "rgba(56,189,248,.18)";
  ctx.beginPath();
  ctx.arc(trackX, dotY, 24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#FFFFFF";
  ctx.beginPath();
  ctx.arc(trackX, dotY, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = LEVEL_COLORS[type.stage.no];
  ctx.beginPath();
  ctx.arc(trackX, dotY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.fillStyle = C.skyD;
  ctx.font = f(700, 24);
  ctx.fillText(`유분 ${axes.O.display}% · 수분 ${axes.H.display}%`, sx + lw / 2, gy + gh - 28);

  /* 세로 캡슐 바 */
  const colW = rw / 4;
  const barW = 40;
  const barTop = gy + 170;
  const barH = 390;
  AXES.forEach((a, i) => {
    const v = axes[a.key].display;
    const bx = rx + colW * i + colW / 2;
    ctx.textAlign = "center";
    ctx.textBaseline = "alphabetic";
    ctx.fillStyle = C.ink;
    ctx.font = f(800, 30);
    ctx.fillText(`${v}%`, bx, barTop - 24);
    ctx.fillStyle = C.track;
    rr(ctx, bx - barW / 2, barTop, barW, barH, barW / 2);
    ctx.fill();
    const fh = Math.max(barW, (barH * v) / 100);
    ctx.fillStyle = a.color;
    rr(ctx, bx - barW / 2, barTop + barH - fh, barW, fh, barW / 2);
    ctx.fill();
    ctx.fillStyle = C.body;
    ctx.font = f(700, 26);
    ctx.fillText(a.short, bx, barTop + barH + 48);
    ctx.fillStyle = C.sub;
    ctx.font = f(600, 20);
    ctx.fillText(levelOf(v), bx, barTop + barH + 80);
  });

  /* 핵심 성분 키워드 */
  y = gy + gh + 74;
  ctx.fillStyle = C.sub;
  ctx.font = f(700, 26);
  ctx.textAlign = "center";
  ctx.fillText("핵심 매칭 성분", W / 2, y);
  y += 28;
  ctx.font = f(700, 30);
  const kws = type.keywords.map((k) => `#${k}`);
  const kwW = kws.map((k) => ctx.measureText(k).width + 56);
  let kx = W / 2 - (kwW.reduce((a, b) => a + b, 0) + 14 * (kwW.length - 1)) / 2;
  kws.forEach((k, i) => {
    pill(ctx, k, kx + kwW[i] / 2, y, { font: f(700, 30), bg: "#F2F4F6", fg: C.body, h: 64 });
    kx += kwW[i] + 14;
  });

  /* 하단: 서비스 주소 + 면책 고지 */
  ctx.textBaseline = "alphabetic";
  ctx.textAlign = "center";
  ctx.fillStyle = C.skyD;
  ctx.font = f(700, 30);
  ctx.fillText(`나도 1분 피부 테스트 · ${displayHost()}`, W / 2, cy + ch + 82);
  ctx.fillStyle = C.sub;
  ctx.font = f(500, 26);
  wrapLines(ctx, DISCLAIMER, W - 200).forEach((l, i) => ctx.fillText(l, W / 2, cy + ch + 136 + i * 38));

  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  return { blob, url: canvas.toDataURL("image/png") };
}

/* ---------- Web Share API (모바일 기본 공유 시트) ---------- */
function sharePayload(name, type, axes) {
  const nick = (name || "").trim();
  return {
    title: `SkinCloud | ${nick ? `${nick}님의` : "나의"} 피부 데이터 분석 결과`,
    /* url을 따로 넘기면 앱마다 붙는 위치가 달라져 문구 안에 링크를 넣음 */
    text: buildShareText(name, type, axes),
  };
}

/* 결과: "shared" | "cancelled" | "unsupported" | "failed" */
async function tryNativeShare(data) {
  if (typeof navigator === "undefined" || typeof navigator.share !== "function") return "unsupported";
  if (typeof navigator.canShare === "function") {
    try {
      if (!navigator.canShare(data)) return "unsupported";
    } catch (e) {
      return "unsupported";
    }
  }
  try {
    await navigator.share(data);
    return "shared";
  } catch (e) {
    /* 사용자가 공유 시트를 닫은 경우만 조용히 종료, 그 외(권한·iframe 정책 등)는 대체 동작 */
    if (e && e.name === "AbortError") return "cancelled";
    return "failed";
  }
}

/* TOP 3 아래 바이럴 공유 카드 */
function ShareCard({ onStory, onCopyLink }) {
  return (
    <section className="card share-card">
      <p className="share-title">내 피부 데이터 결과 공유하기</p>
      <p className="share-sub">친구와 결과를 비교하고, 같은 테스트를 바로 보내 보세요.</p>
      <div className="share-actions">
        <button className="btn primary" onClick={onStory}>
          인스타 스토리 카드 저장 · 공유
        </button>
        <button className="btn secondary" onClick={onCopyLink}>
          결과 링크 공유하기
        </button>
      </div>
    </section>
  );
}

/* ---------- 제품 이미지: 실제 사진이 있으면 사진, 없으면 용기 일러스트 ---------- */
/* 제품 종류 → 용기 유형 5가지 (배경색, 용기 그라데이션, 포인트 색) */
const PACKS = {
  toner: { bg: "#EAF6FF", from: "#D3EDFF", to: "#8CCBF8", accent: "#4FA9E8" },
  serum: { bg: "#F1F0FF", from: "#E2DFFF", to: "#ABA3F5", accent: "#7F75DD" },
  cream: { bg: "#FFF3EE", from: "#FFE4D9", to: "#FBB9A1", accent: "#EE8F70" },
  cleanser: { bg: "#E9FAF4", from: "#D0F5E6", to: "#84DABA", accent: "#45B68E" },
  sun: { bg: "#FFF8E3", from: "#FFEFBD", to: "#FBCF63", accent: "#EDA928" },
};
const PACK_OF_KIND = { toner: "toner", ampoule: "serum", lotion: "cream", cream: "cream", cleanser: "cleanser", sunscreen: "sun" };

function PackArt({ kind }) {
  const type = PACK_OF_KIND[kind] || "toner";
  const c = PACKS[type];
  const body = `url(#pack-${type})`;
  const shine = { fill: "#fff", opacity: 0.6 };
  return (
    <svg className="thumb-art" viewBox="0 0 56 56" aria-hidden="true">
      <defs>
        <linearGradient id={`pack-${type}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={c.from} />
          <stop offset="1" stopColor={c.to} />
        </linearGradient>
      </defs>
      <rect width="56" height="56" fill={c.bg} />
      <ellipse cx="28" cy="47" rx="14" ry="2.2" fill={c.accent} opacity=".2" />
      {type === "toner" && (
        <>
          <rect x="23" y="9" width="10" height="8" rx="2.2" fill={c.accent} />
          <rect x="18" y="16" width="20" height="31" rx="5.5" fill={body} />
          <rect x="18" y="27" width="20" height="11" fill="#fff" opacity=".75" />
          <path d="M28 28.8c1.9 2.2 2.8 3.6 2.8 4.8a2.8 2.8 0 0 1-5.6 0c0-1.2.9-2.6 2.8-4.8z" fill={c.accent} />
          <rect x="21" y="19.5" width="2.2" height="6" rx="1.1" {...shine} />
        </>
      )}
      {type === "serum" && (
        <>
          <rect x="24.5" y="7" width="7" height="9" rx="3.5" fill={c.accent} />
          <rect x="22" y="14" width="12" height="6" rx="1.8" fill={c.accent} opacity=".75" />
          <path d="M22.5 20h11c4 1.6 6 4.6 6 8.5V42a5 5 0 0 1-5 5h-13a5 5 0 0 1-5-5V28.5c0-3.9 2-6.9 6-8.5z" fill={body} />
          <rect x="27" y="20" width="2" height="18" rx="1" fill="#fff" opacity=".75" />
          <rect x="19.5" y="28" width="2.2" height="9" rx="1.1" {...shine} />
        </>
      )}
      {type === "cream" && (
        <>
          <rect x="13" y="17" width="30" height="10" rx="3.5" fill={c.accent} />
          <rect x="13" y="17" width="30" height="4" rx="2" fill="#fff" opacity=".28" />
          <path d="M15 27h26v12a8 8 0 0 1-8 8H23a8 8 0 0 1-8-8z" fill={body} />
          <rect x="21" y="33" width="14" height="6" rx="3" fill="#fff" opacity=".75" />
          <rect x="17.5" y="30" width="2.2" height="8" rx="1.1" {...shine} />
        </>
      )}
      {type === "cleanser" && (
        <>
          <path d="M28 14v-4.5h-8.5" fill="none" stroke={c.accent} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
          <rect x="22.5" y="14" width="11" height="6" rx="2" fill={c.accent} />
          <rect x="16" y="20" width="24" height="27" rx="6" fill={body} />
          <circle cx="26" cy="35" r="4" fill="#fff" opacity=".8" />
          <circle cx="32" cy="30.5" r="2.4" fill="#fff" opacity=".8" />
          <circle cx="32.5" cy="38.5" r="1.6" fill="#fff" opacity=".8" />
          <rect x="18.8" y="24" width="2.2" height="7" rx="1.1" {...shine} />
        </>
      )}
      {type === "sun" && (
        <>
          <path d="M17.5 11.5a2 2 0 0 1 2-2h17a2 2 0 0 1 2 2L35.5 39h-15z" fill={body} />
          <rect x="20.5" y="39" width="15" height="8" rx="2.2" fill={c.accent} />
          <circle cx="28" cy="23" r="4" fill={c.accent} />
          <g stroke={c.accent} strokeWidth="1.6" strokeLinecap="round">
            {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
              <path key={a} d="M28 16.8v-1.3" transform={`rotate(${a} 28 23)`} />
            ))}
          </g>
        </>
      )}
    </svg>
  );
}

/* 확인이 끝난 제품은 다시 요청하지 않음: 제품 id → 시도할 확장자 순번 (끝까지 실패하면 일러스트 고정) */
const THUMB_EXTS = ["png", "webp"];
const thumbTry = new Map();

/* public/products/{id}.png 또는 .webp 를 넣으면 자동으로 사진이 표시됨.
   사진이 완전히 로드되기 전까지는 일러스트를 보여 줘 깨진 이미지가 보이지 않음 */
function ProductThumb({ p }) {
  const [tryNo, setTryNo] = useState(() => thumbTry.get(p.id) ?? 0);
  const [loaded, setLoaded] = useState(false);
  const ext = THUMB_EXTS[tryNo];
  const next = () => {
    thumbTry.set(p.id, tryNo + 1);
    setTryNo(tryNo + 1);
  };
  return (
    <span className="thumb">
      {!loaded && <PackArt kind={p.kind} />}
      {ext && (
        <img
          key={ext}
          className={loaded ? "on" : ""}
          src={`/products/${p.id}.${ext}`}
          alt={loaded ? `${p.brand} ${p.name}` : ""}
          width="56"
          height="56"
          loading="lazy"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={next}
        />
      )}
    </span>
  );
}

/* 성분 태그: 누르면 바로 아래에 쉬운 설명, 다시 누르면 닫힘, 다른 태그를 누르면 전환 */
function IngTags({ items, center = false }) {
  const [open, setOpen] = useState(null);
  const current = items.find((it) => it.name === open);
  return (
    <div className="ing-tags">
      <div className={`chips${center ? " center" : ""}`}>
        {items.map((it) => (
          <button
            type="button"
            key={it.name}
            className={`chip ing-chip${open === it.name ? " on" : ""}`}
            aria-expanded={open === it.name}
            onClick={() => setOpen(open === it.name ? null : it.name)}
          >
            #{it.name}
          </button>
        ))}
      </div>
      {current && (
        <p className="ing-info" key={current.name} role="note">
          <b>{current.name}</b> · {ingInfo(current.name)}
          {current.note && <small>이 제품에서는: {current.note}</small>}
        </p>
      )}
    </div>
  );
}

function RoutineProduct({ p, rank }) {
  const band = bandOf(p.score);
  const [open, setOpen] = useState(false);
  return (
    <li className="rp">
      <div className="p-head">
        <ProductThumb p={p} />
        <div className="p-title">
          <span className="brand">
            <span className="rank">{rank}위</span>
            {p.brand}
            <span className="mini-score">일치도 {p.score}%</span>
          </span>
          <span className="p-name">{p.name}</span>
        </div>
      </div>
      <button className="more-btn" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? "자세히 보기 접기" : "성분 및 원리 자세히 보기"}
        <span className={`chev${open ? " up" : ""}`} aria-hidden="true">
          ▾
        </span>
      </button>
      {open && (
        <div className="rp-detail">
          <span className="meta">
            {CATEGORY_LABEL[p.kind]} · {p.volume} · {TEXTURE_LABEL[p.texture] || "기본 제형"}
          </span>
          <div className="score-row">
            <span className="score">일치도 {p.score}%</span>
            <span className={`badge ${band.cls}`}>{band.label}</span>
            {p.bonus > 0 && <span className="badge soft">무향 선호 +5</span>}
          </div>
          <div className="score-track">
            <div className="score-fill" style={{ width: `${p.score}%` }} />
          </div>
          {p.reasons.length > 0 && (
            <>
              <p className="why">
                매칭 근거 성분 <span>· 누르면 쉬운 설명이 나와요</span>
              </p>
              <IngTags items={p.reasons.slice(0, 3).map((r) => ({ name: r.ing, note: TAGS[r.tag] }))} />
            </>
          )}
          <p className="why">전성분 (표기 순서 앞부분)</p>
          <div className="full-ing">
            <p>{p.ingredients.join(", ")}</p>
          </div>
        </div>
      )}
    </li>
  );
}

function RoutineStep({ step, picks, time, onShuffle }) {
  const key = picks.map((p) => p.id).join("-");
  /* 후보가 3개 이하인 단계는 바꿀 조합이 없으므로 버튼을 숨김 */
  const canShuffle = step.pool.length > PICK_COUNT;
  return (
    <section className="card step-card">
      <div className="step-top">
        <span className="step-tags">
          <span className="step-no">STEP {step.no}</span>
          <span className="step-time">
            {time === "am" ? <SunIcon /> : <MoonIcon />}
            {time === "am" ? "아침" : "저녁"}
          </span>
        </span>
        {canShuffle && (
          <button className="shuffle" onClick={onShuffle} aria-label={`${step.label} 다른 제품 조합 보기`}>
            <span aria-hidden="true">↻</span> 다른 조합
          </button>
        )}
      </div>
      <h3 className="step-label">{step.easy || step.label}</h3>
      {step.role && <p className="step-role">{step.role}</p>}
      <p className="step-sub">
        아래 {picks.length}개 중 하나만 골라 쓰면 돼요 · {canShuffle ? `일치도 상위 ${step.pool.length}개 중 ${picks.length}개` : `${step.kinds.map((k) => CATEGORY_LABEL[k]).join(" · ")} 추천`}
      </p>
      <ol className="rp-list swap" key={key}>
        {picks.map((p, i) => (
          <RoutineProduct key={p.id} p={p} rank={i + 1} />
        ))}
      </ol>
    </section>
  );
}

function SunIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <circle cx="8" cy="8" r="3.2" fill="currentColor" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <rect key={a} x="7.3" y="0.6" width="1.4" height="2.6" rx=".7" fill="currentColor" transform={`rotate(${a} 8 8)`} />
      ))}
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M10.8 1.6A6.4 6.4 0 1 0 14.4 11 5.2 5.2 0 0 1 10.8 1.6Z" fill="currentColor" />
    </svg>
  );
}

const ROUTINE_TABS = [
  { id: "am", label: "아침 루틴 (AM)", Icon: SunIcon },
  { id: "pm", label: "저녁 루틴 (PM)", Icon: MoonIcon },
];

function RoutineTabs({ tab, setTab }) {
  return (
    <div className="seg" role="tablist" aria-label="루틴 선택">
      <span className="seg-thumb" style={{ transform: tab === "pm" ? "translateX(100%)" : "translateX(0)" }} aria-hidden="true" />
      {ROUTINE_TABS.map(({ id, label, Icon }) => (
        <button key={id} role="tab" aria-selected={tab === id} className={`seg-btn${tab === id ? " on" : ""}`} onClick={() => setTab(id)}>
          <Icon />
          {label}
        </button>
      ))}
    </div>
  );
}

function ShareModal({ type, axes, name, onClose, onCopyLink, notify }) {
  const [img, setImg] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let alive = true;
    getDownloads();
    renderStoryPNG({ name, type, axes }).then((res) => {
      if (alive) setImg(res);
    });
    return () => {
      alive = false;
    };
  }, [name, type, axes]);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = async () => {
    if (!img || busy) return;
    setBusy(true);
    const r = await saveBlob(img.blob, `skincloud-level${type.code.padStart(2, "0")}.png`);
    setBusy(false);
    reportSave(r);
  };

  const reportSave = (r) => {
    if (r === "saved") notify("스토리 이미지를 저장했어요. 인스타그램 스토리에 올려 보세요");
    else if (r === "declined") notify("저장을 취소했어요");
    else if (r === "busy") notify("잠시 후 다시 눌러 주세요");
    else notify("저장이 막혀 있어요. 이미지를 길게 눌러 저장해 주세요");
  };

  /* 9:16 PNG 파일 자체를 공유 시트로 전송. 이미지는 모달이 열릴 때 미리 만들어 두어
     클릭 직후 바로 navigator.share를 호출함 (사용자 동작 유효 시간 안에 실행) */
  const handleNativeImageShare = async () => {
    if (!img || busy) return;
    let file = null;
    try {
      file = new File([img.blob], "skincloud-result.png", { type: "image/png" });
    } catch (e) {
      file = null;
    }
    if (file && typeof navigator !== "undefined" && typeof navigator.canShare === "function") {
      let ok = false;
      try {
        ok = navigator.canShare({ files: [file] });
      } catch (e) {
        ok = false;
      }
      if (ok) {
        const r = await tryNativeShare({ files: [file], title: sharePayload(name, type, axes).title });
        if (r === "shared" || r === "cancelled") return;
      }
    }
    /* 공유 시트로 파일 전송이 안 되는 환경: PNG 다운로드로 대체 */
    setBusy(true);
    const r = await saveBlob(img.blob, "skincloud-result.png");
    setBusy(false);
    reportSave(r);
  };

  return (
    <div className="modal-bg" onClick={onClose} role="dialog" aria-modal="true" aria-label="인스타 스토리 카드 미리보기">
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="story-frame">
          {img ? (
            <img className="story-img" src={img.url} alt={`Level ${type.code} ${type.stage.name} 스토리 카드`} />
          ) : (
            <div className="story-loading">스토리 카드를 만드는 중이에요</div>
          )}
        </div>
        <p className="tiny center-t">1080×1920 · 인스타그램 스토리 비율</p>
        <div className="modal-actions">
          <button className="btn primary" onClick={handleNativeImageShare} disabled={!img || busy}>
            바로 공유하기 (인스타 · 카톡)
          </button>
          <button className="btn secondary" onClick={save} disabled={!img || busy}>
            {busy ? "저장하는 중..." : "이미지 저장하기 (PNG)"}
          </button>
          <button className="btn text" onClick={onCopyLink}>
            결과 링크 공유하기
          </button>
          <button className="btn text" onClick={onClose}>
            닫기
          </button>
        </div>
      </div>
    </div>
  );
}

function Toast({ message }) {
  return (
    <div className={`toast ${message ? "show" : ""}`} role="status" aria-live="polite">
      {message}
    </div>
  );
}

/* =========================================================
   App
   ========================================================= */

export default function App() {
  const [referral] = useState(() => readReferral());
  /* 친구 공유 링크가 아니면 저장해 둔 내 결과를 바로 복원 */
  const [saved] = useState(() => (referral ? null : loadSession()));
  const [screen, setScreen] = useState(saved ? saved.screen : "intro");
  const [answers, setAnswers] = useState(saved ? saved.answers : {});
  const [index, setIndex] = useState(0);
  const [order, setOrder] = useState(() => shuffledOrder());
  const [variants, setVariants] = useState(() => drawVariants());
  const [name, setNameState] = useState(() => (saved ? saved.name : store.get(NAME_KEY, "")));
  const [sharing, setSharing] = useState(false);
  /* 이전 버전에서 추천 화면을 보던 기록이면 루틴 위치로 복원 (첫 진입 1회) */
  const [toRoutine] = useState(() => Boolean(saved?.toRoutine));
  const [toast, setToast] = useState("");

  const setName = (n) => {
    setNameState(n);
    store.set(NAME_KEY, n);
  };

  const setAnswer = (id, v) => setAnswers((prev) => ({ ...prev, [id]: v }));

  const axes = useMemo(() => scoreAxes(answers), [answers]);
  const type = useMemo(() => describeType(typeKeyOf(axes), axes), [axes]);
  const routine = useMemo(() => buildRoutine(axes, type.stage.no), [axes, type]);
  const [picks, setPicks] = useState({});
  const [routineTab, setRoutineTab] = useState("am");

  /* 새 결과가 나오면 단계별 일치도 TOP 3로 초기화 */
  useEffect(() => {
    setPicks(initialPicks(routine));
  }, [routine]);

  const shuffleStep = useCallback((step) => {
    setPicks((prev) => ({ ...prev, [step.id]: resamplePicks(step.pool, prev[step.id]) }));
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [screen]);

  /* 설문을 마친 순간부터 답변·닉네임·보던 화면을 자동 저장 */
  useEffect(() => {
    if (screen !== "loading" && screen !== "result") return;
    store.set(SESSION_KEY, { answers, name, screen: "result" });
    clearReferralParams();
  }, [screen, answers, name]);

  useEffect(() => {
    if (!toast) return undefined;
    const t = window.setTimeout(() => setToast(""), 2500);
    return () => window.clearTimeout(t);
  }, [toast]);

  /* 시작할 때만 문항 순서와 진술문을 새로 뽑고, 테스트가 끝날 때까지 고정 */
  const startSurvey = () => {
    setName(name.trim().slice(0, 10));
    setAnswers({});
    setIndex(0);
    setOrder(shuffledOrder());
    setVariants(drawVariants());
    setRoutineTab("am");
    setScreen("survey");
  };

  /* 사용자가 직접 누를 때만 저장 기록을 지우고 첫 화면으로 */
  const restart = () => {
    store.remove(SESSION_KEY);
    store.remove(NAME_KEY);
    setNameState("");
    setAnswers({});
    setScreen("intro");
  };

  /* 지금 보이는 루틴(아침/저녁)의 1순위 일치도 */
  const topScore = Math.max(...routine[routineTab].map((step) => step.pool[0]?.score ?? 0));

  const showResult = useCallback(() => setScreen("result"), []);

  const notify = useCallback((msg) => {
    setToast("");
    window.setTimeout(() => setToast(msg), 30);
  }, []);

  /* 결과 링크 공유: OS 기본 공유 시트 우선, 미지원·오류 시 클립보드 복사 + 토스트 */
  const handleNativeLinkShare = async () => {
    const r = await tryNativeShare(sharePayload(name, type, axes));
    if (r === "shared" || r === "cancelled") return;
    const ok = await copyText(buildShareText(name, type, axes));
    notify(ok ? "결과 링크가 복사되었어요! 카카오톡에 붙여넣어 보세요" : "복사가 막혀 있어요. 잠시 후 다시 시도해 주세요");
  };

  return (
    <div className="app">
      <style>{CSS}</style>
      <main className="frame">
        {screen === "intro" && <Intro name={name} setName={setName} onStart={startSurvey} referral={referral} notify={notify} />}
        {screen === "survey" && (
          <Survey order={order} variants={variants} answers={answers} setAnswer={setAnswer} index={index} setIndex={setIndex} onDone={() => setScreen("loading")} />
        )}
        {screen === "loading" && <Loading name={name} onDone={showResult} />}
        {screen === "result" && (
          <ResultPage
            type={type}
            axes={axes}
            name={name}
            setName={setName}
            topScore={topScore}
            routine={routine}
            picks={picks}
            tab={routineTab}
            setTab={setRoutineTab}
            onShuffle={shuffleStep}
            onShare={handleNativeLinkShare}
            onStory={() => setSharing(true)}
            onCopyLink={handleNativeLinkShare}
            onRestart={restart}
            notify={notify}
            toRoutine={toRoutine}
          />
        )}
        {sharing && (
          <ShareModal type={type} axes={axes} name={name} onClose={() => setSharing(false)} onCopyLink={handleNativeLinkShare} notify={notify} />
        )}
      </main>
      <Toast message={toast} />
    </div>
  );
}

/* =========================================================
   스타일 (토스형 클린 카드 + 파스텔 스카이 블루 · 모바일 퍼스트 480px)
   ========================================================= */
const CSS = `
@import url('https://cdn.jsdelivr.net/npm/pretendard@1.3.9/dist/web/variable/pretendardvariable-dynamic-subset.min.css');
@import url('https://fonts.googleapis.com/css2?family=Noto+Sans+KR:wght@400;500;700;800&display=swap');
*{box-sizing:border-box;min-width:0}
html,body{margin:0}
body{background:#F4F6F9;font-family:'Pretendard Variable','Pretendard','Noto Sans KR',system-ui,-apple-system,sans-serif;color:#333D4B;letter-spacing:-.01em;font-variant-numeric:tabular-nums;word-break:keep-all;overflow-wrap:break-word;-webkit-tap-highlight-color:transparent;-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale}
.app{position:relative;min-height:100vh;background:#F4F6F9;overflow-x:clip}
.frame{position:relative;z-index:1;max-width:480px;margin:0 auto;padding:16px 16px 40px;min-height:100vh}
.screen{display:flex;flex-direction:column;gap:16px;animation:fade .3s ease}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.card{background:#FFFFFF;border:1px solid rgba(15,23,42,.04);border-radius:24px;padding:24px;box-shadow:0 2px 10px rgba(15,23,42,.02)}
h1{font-size:32px;line-height:1.35;margin:8px 0 8px;font-weight:700;letter-spacing:-.025em;color:#191F28;word-break:keep-all}
h2{margin:0;font-size:22px;font-weight:700;letter-spacing:-.025em;line-height:1.35;color:#191F28;word-break:keep-all}
.lead{font-size:16px;line-height:1.6;letter-spacing:-.01em;color:#333D4B;margin:0 0 16px}
.tiny{font-size:13px;color:#8B95A1;margin:0;line-height:1.5}
.center-t{text-align:center}
.btn{display:flex;align-items:center;justify-content:center;width:100%;min-height:54px;height:54px;border:0;border-radius:16px;font:inherit;font-size:16px;font-weight:600;letter-spacing:-.01em;cursor:pointer;word-break:keep-all;transition:transform .35s cubic-bezier(.22,1,.36,1),background-color .2s ease,box-shadow .2s ease}
.btn:active{transform:scale(.97)}
.btn:focus-visible,.dot-hit:focus-visible,.name-btn:focus-visible,.back:focus-visible,.tabs button:focus-visible{outline:2px solid #0EA5E9;outline-offset:3px}
.btn.primary,.btn.dark,.btn.navy{background:#38BDF8;color:#fff;font-weight:600;border:0;box-shadow:0 10px 24px -6px rgba(56,189,248,.38)}
.btn.primary:hover,.btn.dark:hover,.btn.navy:hover{background:#0EA5E9}
.btn.primary:active,.btn.dark:active,.btn.navy:active{transform:scale(.97);background:#0EA5E9}
.btn.dark{margin-top:24px}
.btn.text{background:transparent;color:#8B95A1;font-weight:600;height:48px;min-height:48px}
.btn.small{font-size:14px;height:48px;min-height:48px}
.btn.navy{font-size:16px}
.intro{min-height:calc(100vh - 56px);min-height:calc(100dvh - 56px);display:flex;flex-direction:column;justify-content:space-between;gap:clamp(10px,2.6vh,26px);padding:clamp(4px,1.5vh,16px) 4px 0;animation:fade .3s ease}
.wordmark{display:flex;align-items:flex-start;gap:2px;font-size:20px;font-weight:800;letter-spacing:.14em;color:#191F28}
.wm-cloud{width:18px;height:12px;margin-top:-3px}
.intro-title{display:flex;flex-direction:column;gap:8px}
.intro-tag{margin:0;font-size:15px;font-weight:600;letter-spacing:-.01em;color:#0EA5E9}
.intro h1{margin:0;font-size:clamp(28px,8.4vw,34px);line-height:1.35;color:#191F28;font-weight:700;letter-spacing:-.025em;word-break:keep-all}
.visual-card{position:relative;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:center;border-radius:24px;padding:22px 10px 30px 22px;min-height:clamp(150px,22vh,220px);overflow:hidden;background:#F0F9FF;box-shadow:0 2px 12px rgba(0,0,0,.03);cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none}
.cv-bg{position:absolute;inset:0;opacity:0;transition:opacity .6s ease}
.cv-bg.on{opacity:1}
.cv-bg::after{content:"";position:absolute;inset:0;background:radial-gradient(60% 55% at 85% 80%,rgba(255,255,255,.8) 0%,rgba(255,255,255,0) 70%)}
.visual-copy{position:relative;z-index:1;margin:0;font-size:clamp(14px,4vw,15.5px);line-height:1.6;letter-spacing:-.01em;color:#333D4B;font-weight:500;word-break:keep-all}
.visual-copy b{display:inline-block;margin-top:4px;font-size:clamp(16px,4.6vw,19px);line-height:1.4;font-weight:700;letter-spacing:-.025em;color:#191F28}
.art{position:relative;z-index:1;width:100%;height:auto;max-height:190px;overflow:visible}
.cv-in{animation:cvIn .55s cubic-bezier(.22,1,.36,1) both}
.cv-in.d1{animation-delay:.06s}
@keyframes cvIn{from{opacity:0;transform:translateX(14px)}to{opacity:1;transform:none}}
.art *{transform-box:fill-box;transform-origin:center}
.cv-float{animation:cvBob 4s ease-in-out infinite}
.cv-float.f2{animation-duration:5.2s;animation-delay:-1.4s}
.cv-float.f3{animation-duration:3.3s;animation-delay:-2.2s}
@keyframes cvBob{0%,100%{transform:translateY(0)}50%{transform:translateY(-7px)}}
.cv-ring{animation:cvRing 3s cubic-bezier(.22,1,.36,1) infinite;opacity:0}
.cv-ring.r1{animation-delay:1s}.cv-ring.r2{animation-delay:2s}
@keyframes cvRing{0%{transform:scale(1);opacity:.65}100%{transform:scale(2.3);opacity:0}}
.cv-core{animation:cvCore 3s ease-in-out infinite}
@keyframes cvCore{0%,100%{transform:scale(1)}50%{transform:scale(1.05)}}
.cv-glass.a{animation:cvGlassA 4.4s ease-in-out infinite}
.cv-glass.b{animation:cvGlassB 4.4s ease-in-out infinite}
@keyframes cvGlassA{0%,100%{transform:translate(-4px,4px) rotate(-6deg)}50%{transform:translate(6px,-4px) rotate(-2deg)}}
@keyframes cvGlassB{0%,100%{transform:translate(4px,-4px) rotate(6deg)}50%{transform:translate(-6px,4px) rotate(2deg)}}
.art .cv-spin{transform-box:view-box;transform-origin:90px 72px}
.cv-spin.s1{animation:cvSpin 9s linear infinite}
.cv-spin.s2{animation:cvSpin 7s linear infinite reverse}
@keyframes cvSpin{to{transform:rotate(360deg)}}
.cv-dots{position:absolute;right:12px;bottom:8px;z-index:2;display:flex;align-items:center;gap:0;padding:0 4px;height:22px;border-radius:999px;background:rgba(255,255,255,.6)}
.cv-dot{appearance:none;border:0;background:none;padding:0;width:16px;height:22px;display:flex;align-items:center;justify-content:center;cursor:pointer}
.cv-dot span{display:block;width:5px;height:5px;border-radius:999px;background:#94A3B8;opacity:.45;transition:width .3s ease,opacity .3s ease,background .3s ease}
.cv-dot.on span{width:14px;opacity:1;background:#38BDF8}
.cv-dot.on{width:22px}
.cv-dot:focus-visible{outline:2px solid #38BDF8;outline-offset:-2px;border-radius:999px}
.start-form{display:flex;flex-direction:column;gap:8px}
.nick-label{font-size:13px;font-weight:600;color:#333D4B;padding-left:4px}
.nick-label span{font-weight:500;color:#8B95A1}
.nick-input{font:inherit;font-size:16px;height:54px;border:1px solid rgba(15,23,42,.06);border-radius:16px;padding:0 16px;background:#fff;color:#191F28;margin-bottom:8px;transition:border-color .2s,box-shadow .2s}
.nick-input:focus{outline:none;border-color:#38BDF8;box-shadow:0 0 0 4px rgba(56,189,248,.15)}
@media (max-height:700px){.visual-card{min-height:130px;padding:16px 8px 26px 18px}.art{max-height:140px}.intro h1{font-size:26px}.nick-label{display:none}.nick-input{min-height:46px}}
.intro-foot{text-align:center;display:flex;flex-direction:column;gap:6px;padding-bottom:4px}
.intro-disc{margin:0;font-size:11.5px;line-height:1.45;color:#8B95A1;word-break:keep-all}
.survey-top{display:flex;align-items:center;gap:12px;height:44px}
.back{display:flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border-radius:50%;border:0;background:#fff;color:#333D4B;cursor:pointer;flex:none;box-shadow:0 2px 10px rgba(15,23,42,.04)}
.back:disabled{opacity:.4;cursor:default}
.progress{flex:1;height:6px;border-radius:999px;background:rgba(226,232,240,.7);overflow:hidden;align-self:center}
.progress-fill{height:100%;border-radius:999px;background:#38BDF8;transition:width .3s ease-out}
.count{font-size:14px;line-height:1;color:#8B95A1;font-weight:600;flex:0 0 auto;min-width:44px;margin-left:4px;text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.q-card{padding:32px 16px 24px;text-align:center;animation:fade .3s ease}
.q-text{font-size:20px;line-height:1.5;font-weight:700;letter-spacing:-.025em;color:#191F28;margin:0 8px 32px;word-break:keep-all}
.scale{display:flex;justify-content:space-between;align-items:center}
.dot-hit{flex:1;min-width:44px;height:56px;display:flex;align-items:center;justify-content:center;background:none;border:0;padding:0;cursor:pointer}
.dot{display:block;border-radius:50%;border:1.5px solid;transition:transform .35s cubic-bezier(.22,1,.36,1),background-color .2s ease,box-shadow .25s ease,border-color .2s ease}
.dot-hit.agree .dot{border-color:#7DD3FC;background:rgba(240,249,255,.5)}
.dot-hit.neutral .dot{border-color:#CBD5E1;background:rgba(248,250,252,.6)}
.dot-hit.disagree .dot{border-color:#CBD5E1;background:rgba(248,250,252,.6)}
.dot-hit:hover .dot{transform:scale(1.05)}
.dot-hit:active .dot{transform:scale(.92)}
.dot-hit.agree.on .dot{background:#38BDF8;border-color:transparent;box-shadow:0 0 0 5px rgba(56,189,248,.15)}
.dot-hit.neutral.on .dot{background:#CBD5E1;border-color:transparent;box-shadow:0 0 0 5px rgba(148,163,184,.15)}
.dot-hit.disagree.on .dot{background:#94A3B8;border-color:transparent;box-shadow:0 0 0 5px rgba(148,163,184,.18)}
.dot-hit.on .dot{transform:scale(1.05)}
.scale-labels{display:flex;justify-content:space-between;margin-top:8px;font-size:13px;font-weight:600;padding:0 8px}
.agree-t{color:#0EA5E9}.disagree-t{color:#8B95A1}
.site-foot{padding:0 12px;text-align:center;font-size:11.5px;line-height:1.5;color:#8B95A1;word-break:keep-all}
.site-foot p{margin:0}
.foot-name b{font-weight:700}
.site-foot .foot-row{display:flex;flex-direction:row;justify-content:center;align-items:center;gap:6px;margin:0 -12px;font-size:clamp(9.5px,3.1vw,12px);letter-spacing:-.02em;white-space:nowrap}
.foot-row a{display:inline-block;padding:5px 0;color:#6B7684;font-weight:600;text-decoration:none}
.foot-row a:hover{text-decoration:underline}
.foot-row a:focus-visible{outline:2px solid #3182F6;outline-offset:2px;border-radius:4px}
.site-foot .foot-notice{margin-top:4px}
.disclaimer{margin:0;padding:0 12px;font-size:11.5px;line-height:1.5;color:#8B95A1;text-align:center;word-break:keep-all}
.result-card{text-align:center;padding:32px 24px 24px;overflow:hidden}
.type-name{font-size:clamp(26px,7vw,30px);font-weight:700;margin:0;letter-spacing:-.025em;line-height:1.35;color:#191F28;word-break:keep-all}
.type-en{margin:8px 0 0;color:#8B95A1;font-size:13px;font-weight:500;line-height:1.5}
.vspec,.vbars{background:#F8FAFC;border-radius:16px;padding:16px 16px 16px;margin-top:16px;text-align:left}
.vspec{margin-top:24px}
.vspec-head{display:flex;justify-content:space-between;align-items:baseline;margin-bottom:12px}
.vspec-title{font-size:14px;font-weight:700;color:#191F28;letter-spacing:-.01em}
.vspec-range{font-size:12px;font-weight:600;color:#8B95A1}
.vspec-body{position:relative}
.vspec-track{position:absolute;left:13px;width:8px;border-radius:999px;background:linear-gradient(180deg,#0EA5E9 0%,#0CBAD0 24%,#1FC79E 46%,#9AC273 70%,#E8994A 100%);box-shadow:0 1px 4px rgba(15,23,42,.08)}
.vspec-balance{position:absolute;left:7px;width:20px;height:0;border-top:2px solid #94A3B8;border-radius:2px;transform:translateY(-1px)}
.vspec-dash{flex:1;min-width:12px;height:0;border-top:1px dashed #CBD5E1}
.vspec-row{position:absolute;left:30px;right:0;display:flex;align-items:center;gap:8px;padding:0 10px;border-radius:999px;font-size:13px;color:#4E5968;white-space:nowrap}
.vspec-no{width:16px;flex:none;font-size:11px;font-weight:700;color:#B0B8C1;text-align:right;font-variant-numeric:tabular-nums}
.vspec-name{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;font-weight:500}
.vspec-bal{flex:none;font-size:11px;font-weight:600;color:#8B95A1}
.vspec-row.on{background:#fff;box-shadow:0 1px 6px rgba(15,23,42,.06);color:#191F28;animation:rowIn .5s ease-out .9s both}
.vspec-row.on .vspec-no{color:#0284C7}
.vspec-row.on .vspec-name{font-weight:700}
.vspec-val{flex:none;margin-left:auto;font-size:12px;font-weight:700;color:#0284C7;font-variant-numeric:tabular-nums}
.vspec-dot{position:absolute;left:17px;width:14px;height:14px;margin:-10px 0 0 -10px;border-radius:50%;border:3px solid #fff;box-sizing:content-box;box-shadow:0 0 0 5px rgba(56,189,248,.18),0 2px 6px rgba(15,23,42,.12);animation:dotDrop .6s cubic-bezier(.22,1,.36,1) .45s both}
@keyframes dotDrop{from{top:0;opacity:0}20%{opacity:1}to{top:var(--y);opacity:1}}
@keyframes rowIn{from{background:transparent;box-shadow:none}}
.vbars-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;align-items:end}
.vbar{display:flex;flex-direction:column;align-items:center;gap:8px}
.vbar-num{font-size:20px;font-weight:700;color:#191F28;letter-spacing:-.02em;line-height:1;font-variant-numeric:tabular-nums}
.vbar-num small{font-size:12px;color:#8B95A1;margin-left:1px;font-weight:600}
.vbar-track{position:relative;width:28px;height:128px;border-radius:999px;background:rgba(226,232,240,.8);overflow:hidden}
.vbar-fill{position:absolute;left:0;right:0;bottom:0;border-radius:999px;transform-origin:bottom;animation:barUp .6s cubic-bezier(.22,1,.36,1) .45s both}
@keyframes barIn{from{transform:scaleX(0)}to{transform:scaleX(1)}}
@keyframes barUp{from{transform:scaleY(0)}to{transform:scaleY(1)}}
.vbar-label{font-size:13px;font-weight:700;color:#333D4B;margin-top:2px}
.vbar-level{font-size:11px;font-weight:600;color:#8B95A1;margin-top:-4px}
.vbars + .focus{margin-top:24px}
.focus{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:8px;margin:24px 0 8px}
.focus-label{display:inline-flex;align-items:center;height:28px;padding:0 12px;font-size:12px;font-weight:700;color:#0284C7;background:#E0F2FE;border-radius:999px}
.focus-text{font-size:14px;font-weight:600;color:#191F28;line-height:1.5;word-break:keep-all}
.name-btn{display:inline-flex;align-items:center;gap:4px;background:none;border:0;font:inherit;font-size:14px;font-weight:600;color:#8B95A1;cursor:pointer;min-height:44px;padding:0 8px;border-radius:12px}
.name-btn .pen{font-size:13px;color:#0284c7;margin-left:2px}
.name-form{display:flex;justify-content:center;align-items:center;gap:6px;min-height:44px}
.name-form input{width:150px;font:inherit;font-size:16px;padding:8px 12px;border:1.5px solid #7DD3FC;border-radius:12px;text-align:center;background:#fff}
.name-suffix{font-weight:700}
.desc{font-size:15px;line-height:1.6;letter-spacing:-.01em;color:#333D4B;margin:0 0 16px;word-break:keep-all}
.chips{display:flex;flex-wrap:wrap;gap:8px}
.chips.center{justify-content:center}
.chip{display:inline-flex;align-items:center;height:28px;padding:0 12px;font-size:12.5px;background:#F2F4F6;border:0;border-radius:999px;color:#333D4B;font-weight:600;line-height:1;white-space:nowrap}
.rec-head{display:flex;align-items:center;gap:12px}
.sample-note{background:#fff;border:1px solid rgba(15,23,42,.04);border-radius:16px;padding:12px 16px;color:#8B95A1}
.product{padding:24px 24px 16px}
.p-head{display:flex;gap:12px;align-items:flex-start}
.rank{flex:none;display:inline-flex;align-items:center;justify-content:center;height:20px;padding:0 7px;margin-right:6px;border-radius:999px;background:#191F28;color:#fff;font-size:11px;font-weight:700;font-variant-numeric:tabular-nums}
.thumb{position:relative;flex:none;width:56px;height:56px;border:1px solid rgba(15,23,42,.06);border-radius:14px;overflow:hidden;background:#fff}
.thumb-art{display:block;width:100%;height:100%}
.thumb img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0}
.thumb img.on{opacity:1}
.p-title{display:flex;flex-direction:column;gap:2px}
.brand{font-size:13px;color:#8B95A1;font-weight:600;line-height:1.4}
.p-name{font-size:18px;font-weight:700;line-height:1.35;letter-spacing:-.025em;color:#191F28;word-break:keep-all}
.meta{font-size:13px;color:#8B95A1;line-height:1.4;font-variant-numeric:tabular-nums}
.score-row{display:flex;align-items:center;gap:8px;margin-top:16px;flex-wrap:wrap}
.score{display:inline-flex;align-items:center;height:28px;padding:0 12px;border-radius:999px;background:#38BDF8;color:#fff;font-size:13px;font-weight:700;font-variant-numeric:tabular-nums}
.badge{display:inline-flex;align-items:center;height:28px;padding:0 12px;font-size:12.5px;font-weight:700;border-radius:999px}
.badge.best{background:#E0F2FE;color:#0284C7}
.badge.balance{background:#F0F9FF;color:#0369A1;box-shadow:inset 0 0 0 1px #BAE6FD}
.badge.core{background:#EEF2FF;color:#4F46E5}
.badge.soft{background:#F2F4F6;color:#4E5968;font-weight:600}
.score-track{height:6px;background:rgba(226,232,240,.7);border-radius:999px;overflow:hidden;margin:16px 0}
.score-fill{height:100%;background:#38BDF8;border-radius:999px;transform-origin:left;animation:barIn .6s cubic-bezier(.22,1,.36,1) .15s both}
.why{font-size:13px;font-weight:600;color:#8B95A1;margin:0 0 8px}
.chip.ing-chip{height:auto;min-height:32px;padding:6px 12px;border:1px solid transparent;font:inherit;font-size:12.5px;font-weight:600;line-height:1.4;white-space:normal;text-align:left;cursor:pointer;transition:background-color .2s ease,border-color .2s ease,color .2s ease;-webkit-tap-highlight-color:transparent}
.chip.ing-chip:hover{background:#E9EDF1}
.chip.ing-chip.on{background:#F0F9FF;border-color:#38BDF8;color:#0284C7}
.chip.ing-chip:focus-visible{outline:2px solid #38BDF8;outline-offset:2px}
.ing-info{margin:8px 0 0;padding:10px 12px;border:1px solid #E5E8EB;border-radius:12px;background:#fff;font-size:13.5px;line-height:1.55;color:#333D4B;text-align:left;word-break:keep-all;animation:fade .2s ease}
.ing-info b{color:#191F28;font-weight:700}
.ing-info small{display:block;margin-top:4px;font-size:12px;color:#8B95A1}
.result-card .ing-tags{margin-top:4px}
.mini-score{margin-left:6px;color:#0284C7;font-weight:700;font-variant-numeric:tabular-nums}
.more-btn{display:inline-flex;align-items:center;gap:4px;min-height:36px;margin:12px 0 4px;padding:0 14px;border:1px solid #E5E8EB;border-radius:999px;background:#fff;color:#4E5968;font:inherit;font-size:13px;font-weight:600;cursor:pointer;-webkit-tap-highlight-color:transparent}
.more-btn:hover{background:#F8FAFC}
.more-btn:focus-visible{outline:2px solid #38BDF8;outline-offset:2px}
.more-btn .chev{display:inline-block;font-size:11px;transition:transform .2s ease}
.more-btn .chev.up{transform:rotate(180deg)}
.rp-detail{padding:8px 0 4px;animation:fade .25s ease}
.rp-detail .why{margin-top:4px}
.why span{font-weight:500;color:#B0B8C1}
.step-tags{display:inline-flex;align-items:center;gap:6px}
.step-time{display:inline-flex;align-items:center;gap:4px;height:26px;padding:0 10px;border:1px solid #E5E8EB;border-radius:999px;font-size:12px;font-weight:700;color:#4E5968}
.step-time svg{width:13px;height:13px;color:#38BDF8}
.step-role{margin:4px 0 6px;font-size:15px;line-height:1.5;font-weight:500;color:#333D4B;word-break:keep-all}
.chip.reason{height:auto;min-height:28px;padding:6px 12px;line-height:1.4;white-space:normal;background:#F8FAFC;color:#333D4B;border-radius:12px;text-align:left}
.full-ing{font-size:13px;line-height:1.6;color:#333D4B;background:#F8FAFC;border-radius:16px;padding:12px 16px;margin:0 0 8px}
.seg{position:relative;display:grid;grid-template-columns:1fr 1fr;background:#E9EDF1;border-radius:14px;padding:4px;height:48px}
.seg-thumb{position:absolute;top:4px;left:4px;width:calc(50% - 4px);height:40px;background:#fff;border-radius:11px;box-shadow:0 1px 4px rgba(15,23,42,.08);transition:transform .32s cubic-bezier(.22,1,.36,1)}
.seg-btn{position:relative;z-index:1;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:0;background:transparent;font:inherit;font-size:14.5px;font-weight:600;color:#8B95A1;letter-spacing:-.02em;cursor:pointer;border-radius:11px;white-space:nowrap;transition:color .2s ease;-webkit-tap-highlight-color:transparent}
.seg-btn.on{color:#191F28;font-weight:700}
.seg-btn.on svg{color:#38BDF8}
.seg-btn:focus-visible{outline:2px solid #38BDF8;outline-offset:2px}
.flow-card{padding:20px 24px;animation:fade .3s ease}
.flow-title{margin:0 0 12px;font-size:13px;font-weight:600;color:#8B95A1}
.flow{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.flow li{display:inline-flex;align-items:center;gap:6px;height:30px;padding:0 12px 0 4px;border-radius:999px;background:#F8FAFC;font-size:13px;font-weight:600;color:#333D4B;white-space:nowrap}
.flow-no{display:inline-flex;align-items:center;justify-content:center;width:22px;height:22px;border-radius:50%;background:#E0F2FE;color:#0284C7;font-size:12px;font-weight:700;font-variant-numeric:tabular-nums}
.flow-tip{margin:12px 0 0;font-size:13px;color:#4E5968;line-height:1.5;word-break:keep-all}
.steps{display:grid;gap:16px;animation:fade .3s ease}
.step-card{padding:20px 20px 8px}
.step-top{display:flex;align-items:center;justify-content:space-between;gap:8px}
.step-no{display:inline-flex;align-items:center;height:26px;padding:0 10px;border-radius:999px;background:#E0F2FE;color:#0284C7;font-size:12px;font-weight:800;letter-spacing:.02em;font-variant-numeric:tabular-nums}
.shuffle{display:inline-flex;align-items:center;gap:4px;height:32px;padding:0 12px;border:0;border-radius:999px;background:#F2F4F6;color:#333D4B;font:inherit;font-size:12.5px;font-weight:700;cursor:pointer;white-space:nowrap;transition:background .15s ease,transform .15s ease;-webkit-tap-highlight-color:transparent}
.shuffle span{font-size:14px;color:#0EA5E9}
.shuffle:hover{background:#E5E8EB}
.shuffle:active{transform:scale(.96)}
.step-label{margin:12px 0 2px;font-size:18px;font-weight:700;letter-spacing:-.03em;color:#191F28;word-break:keep-all}
.step-sub{margin:0;font-size:12.5px;color:#8B95A1}
.rp-list{list-style:none;margin:8px 0 0;padding:0}
.rp-list.swap{animation:swapIn .35s cubic-bezier(.22,1,.36,1)}
.rp{padding:16px 0 8px;border-top:1px solid #F2F4F6}
.rp:first-child{border-top:0}
.rp .score-row{margin-top:12px}
.rp .score-track{margin:12px 0}
.full-ing p{margin:0}
@keyframes swapIn{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.sponsor{border:1px dashed #CBD5E1;background:#fff;border-radius:24px;padding:16px 24px}
.ad-label{display:inline-block;font-size:11.5px;font-weight:800;color:#4E5968;background:#E5E8EB;border-radius:6px;padding:3px 7px;margin-bottom:10px}
.sponsor-body{display:flex;gap:12px;align-items:center}
.sponsor-img{flex:none;width:64px;height:64px;border-radius:16px;background:#F8FAFC;display:flex;align-items:center;justify-content:center;font-weight:700;color:#CBD5E1}
.sponsor-title{margin:0 0 2px;font-weight:700;font-size:15px}
.sponsor-text{margin:0;font-size:13px;color:#8B95A1;line-height:1.5}
.modal-bg{position:fixed;inset:0;background:rgba(25,31,40,.45);display:flex;align-items:center;justify-content:center;padding:16px;z-index:50;animation:fade .2s ease}
.modal{width:100%;max-width:360px;max-height:100%;overflow-y:auto;background:#fff;border-radius:24px;padding:16px}
.modal-actions{display:grid;gap:4px}
.result-go{animation:fade .3s ease}
.stage-head{display:flex;flex-direction:column;align-items:center;gap:8px;margin-top:8px}
.stage-badge{display:inline-flex;align-items:center;height:28px;padding:0 12px;font-size:12px;font-weight:700;letter-spacing:.08em;color:#0284C7;background:#E0F2FE;border-radius:999px;font-variant-numeric:tabular-nums}
.care-tags{display:flex;flex-wrap:wrap;justify-content:center;gap:8px;margin:12px 0 4px}
.care-tag{display:inline-flex;align-items:center;height:28px;padding:0 12px;font-size:12.5px;font-weight:600;color:#0284C7;background:#E0F2FE;border-radius:999px}
.loading{min-height:calc(100vh - 56px);min-height:calc(100dvh - 56px);display:flex;align-items:center}
.loading-card{width:100%;text-align:center;padding:40px 24px 32px}
.loader-art{position:relative;width:132px;height:132px;margin:0 auto 18px}
.halo{position:absolute;inset:18px;border-radius:50%;background:radial-gradient(circle,rgba(125,211,252,.55) 0%,rgba(125,211,252,0) 70%);animation:pulse 1.4s ease-in-out infinite}
.orbit{position:absolute;inset:0;width:100%;height:100%;animation:spin 2.4s linear infinite}
.cloud-ico{position:absolute;left:50%;top:50%;width:74px;transform:translate(-50%,-50%);animation:pulseIco 1.4s ease-in-out infinite;filter:drop-shadow(0 6px 12px rgba(2,132,199,.25))}
@keyframes spin{to{transform:rotate(360deg)}}
@keyframes pulse{0%,100%{transform:scale(.85);opacity:.7}50%{transform:scale(1.12);opacity:1}}
@keyframes pulseIco{0%,100%{transform:translate(-50%,-50%) scale(1)}50%{transform:translate(-50%,-50%) scale(1.08)}}
.loading-title{margin:0 0 8px;font-size:13px;font-weight:800;letter-spacing:.06em;color:#0284C7}
.loading-text{margin:0 0 24px;min-height:48px;font-size:17px;font-weight:700;letter-spacing:-.025em;line-height:1.4;color:#191F28;word-break:keep-all;animation:textIn .35s ease}
@keyframes textIn{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}
.loading-track{height:6px;border-radius:999px;background:rgba(226,232,240,.7);overflow:hidden}
.loading-fill{height:100%;width:100%;border-radius:999px;background:#38BDF8;transform-origin:left;animation:fill 2.2s cubic-bezier(.4,.1,.3,1) forwards}
@keyframes fill{from{transform:scaleX(0)}to{transform:scaleX(1)}}
.loading-steps{display:flex;justify-content:center;gap:8px;margin-top:16px}
.loading-steps span{width:8px;height:8px;border-radius:50%;background:#bae6fd;transition:background .3s,transform .3s}
.loading-steps span.on{background:#38BDF8;transform:scale(1.2)}
.reveal-wrap{position:relative}
.reveal{animation:springUp .85s cubic-bezier(.34,1.56,.64,1) both}
@keyframes springUp{0%{opacity:0;transform:translateY(60px) scale(.9)}60%{opacity:1}100%{opacity:1;transform:none}}
.burst{position:absolute;left:50%;top:120px;width:0;height:0;z-index:5;pointer-events:none}
.flash{position:absolute;left:-60px;top:-60px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.95) 0%,rgba(186,230,253,.6) 40%,rgba(186,230,253,0) 70%);animation:flash .7s ease-out forwards}
@keyframes flash{0%{transform:scale(.2);opacity:1}100%{transform:scale(2.4);opacity:0}}
.particle{position:absolute;left:0;top:0;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:14px;line-height:1;animation:burst 1.1s cubic-bezier(.15,.7,.3,1) forwards}
.particle.star{box-shadow:none}
@keyframes burst{0%{transform:translate(-50%,-50%) rotate(var(--a)) translateX(0) scale(.4);opacity:1}70%{opacity:1}100%{transform:translate(-50%,-50%) rotate(var(--a)) translateX(var(--d)) scale(1);opacity:0}}
.top-bar{display:flex;align-items:center;justify-content:space-between;height:32px;margin-bottom:-4px;padding:0 4px}
.top-logo{font-size:13px;font-weight:800;letter-spacing:.14em;color:#191F28}
.retest{height:44px;margin-right:-8px;padding:0 8px;border:0;background:none;font:inherit;font-size:13px;font-weight:600;color:#8B95A1;cursor:pointer;border-radius:12px}
.retest:hover{color:#4E5968}
.teaser{display:flex;align-items:center;justify-content:space-between;gap:6px;width:100%;min-height:44px;margin-top:20px;padding:0 12px;border:1px solid rgba(49,130,246,.16);border-radius:14px;background:#F2F8FF;color:#333D4B;font:inherit;font-size:clamp(10.5px,3.1vw,13.5px);font-weight:500;letter-spacing:-.025em;text-align:left;white-space:nowrap;cursor:pointer;transition:background-color .2s ease}
.teaser + .vspec{margin-top:12px}
.teaser b{font-weight:700;color:#1B64DA}
.teaser svg{flex:none;color:#3182F6}
.teaser:hover{background:#E8F3FF}
.btn.routine-cta{gap:8px;margin-top:12px;background:#38BDF8;color:#fff;font-size:15.5px;font-weight:700;letter-spacing:-.02em;box-shadow:none;transition:transform .15s ease,background-color .2s ease}
.btn.routine-cta:hover{background:#0EA5E9}
.btn.routine-cta:active{transform:scale(.98)}
.btn.routine-cta:focus-visible{outline:2px solid #0284C7;outline-offset:3px}
.cta-bar .btn.routine-cta{margin-top:0}
.cta-arrow{display:inline-block;font-weight:800;animation:nudge 1.8s ease-in-out infinite}
@keyframes nudge{0%,100%{transform:translateY(-1px)}50%{transform:translateY(2px)}}
@media (prefers-reduced-motion:reduce){.cta-arrow{animation:none}}
.caution{display:flex;align-items:flex-start;gap:8px;margin:0;padding:12px 16px;border:1px solid #E5E8EB;border-radius:16px;background:#fff;font-size:14px;line-height:1.5;color:#333D4B;word-break:keep-all}
.caution-label{flex:none;display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:#FFF4E5;color:#C2410C;font-size:11.5px;font-weight:700}
.routine-section{display:flex;flex-direction:column;gap:16px;scroll-margin-top:12px;padding-top:8px}
.routine-head h2{margin:2px 0 0;font-size:21px;font-weight:800;letter-spacing:-.03em;color:#191F28;word-break:keep-all}
.rx-summary{margin:0;padding:14px 16px;border:1px solid #BAE6FD;border-radius:16px;background:#F0F9FF;font-size:15px;line-height:1.55;color:#333D4B;word-break:keep-all}
.rx-summary b{color:#0284C7;font-weight:700}
.cta-bar{position:sticky;bottom:0;z-index:10;margin:0 -16px -40px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:rgba(255,255,255,.82);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid rgba(15,23,42,.08)}
.retest:focus-visible,.teaser:focus-visible{outline:2px solid #3182F6;outline-offset:2px}
.result-share{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:24px}
.result-share .btn{margin:0;font-size:15px}
.btn.secondary{background:#F2F4F6;color:#333D4B;box-shadow:none}
.btn.secondary:hover{background:#E8EBEF}
.btn:disabled{opacity:.55;cursor:default;transform:none}
.share-card{display:flex;flex-direction:column;gap:8px}
.share-title{margin:0;font-size:18px;font-weight:700;letter-spacing:-.025em;line-height:1.35;color:#191F28}
.share-sub{margin:0 0 8px;font-size:14px;line-height:1.6;color:#8B95A1}
.share-actions{display:grid;gap:8px}
.story-frame{aspect-ratio:9/16;width:auto;height:min(52vh,52dvh);max-width:100%;margin:0 auto;border-radius:16px;overflow:hidden;background:#F4F6F9}
.story-img{display:block;width:100%;height:100%;object-fit:contain}
.story-loading{height:100%;display:flex;align-items:center;justify-content:center;font-size:14px;color:#8B95A1}
.modal-actions{display:grid;gap:8px;margin-top:8px}
.modal .tiny{margin-top:8px}
.toast{position:fixed;left:50%;bottom:calc(24px + env(safe-area-inset-bottom));z-index:80;width:max-content;max-width:min(440px,calc(100vw - 32px));padding:14px 20px;border-radius:16px;background:rgba(25,31,40,.94);color:#fff;font-size:14px;font-weight:600;line-height:1.5;text-align:center;word-break:keep-all;box-shadow:0 10px 30px -10px rgba(15,23,42,.4);opacity:0;transform:translate(-50%,16px);pointer-events:none;transition:opacity .3s cubic-bezier(.22,1,.36,1),transform .3s cubic-bezier(.22,1,.36,1)}
.app:has(.cta-bar) .toast{bottom:calc(92px + env(safe-area-inset-bottom))}
.toast.show{opacity:1;transform:translate(-50%,0)}
.ref-badge{display:inline-flex;align-items:center;gap:8px;align-self:flex-start;margin:0 0 4px;min-height:32px;padding:6px 14px;border-radius:999px;background:#E0F2FE;color:#0284C7;font-size:13px;font-weight:700;line-height:1.4;word-break:keep-all}
.ref-dot{flex:none;width:6px;height:6px;border-radius:50%;background:#38BDF8}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}.burst{display:none}}
`;
