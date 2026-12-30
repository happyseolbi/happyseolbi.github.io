// 검색 의도 기반 자동 분류 엔진 (RSS 제목/본문 → 지역·동·서비스·증상·건물·배관 추출)

export type ServiceDef = {
  slug: string;
  name: string;
  keywords: string[];
  desc: string;
  /** 메인페이지·바로가기에 노출할 대표 서비스 */
  featured?: boolean;
};

export type RegionDef = {
  slug: string;
  name: string;
  short: string;
  keywords: string[];
  desc: string;
  dongs: string[];
};

export const REGION_DEFS: RegionDef[] = [
  {
    slug: "ansan",
    name: "안산시",
    short: "안산",
    keywords: ["안산", "상록구", "단원구", "반월공단", "반월", "사동", "고잔", "본오동", "초지동", "선부동", "월피동", "성포동", "와동"],
    desc: "안산시 상록구·단원구 및 반월공단 전 지역 출동",
    dongs: ["초지동", "고잔동", "사동", "본오동", "선부동", "월피동", "성포동", "와동", "부곡동", "일동", "이동", "원곡동"],
  },
  {
    slug: "siheung",
    name: "시흥시",
    short: "시흥",
    keywords: ["시흥", "정왕", "배곧", "시화공단", "시화", "월곶", "은행동", "대야동", "신천동", "능곡동", "장현"],
    desc: "시흥시 정왕·배곧·시화공단 전 지역 출동",
    dongs: ["정왕동", "배곧동", "월곶동", "은행동", "대야동", "신천동", "능곡동", "장현동", "목감동", "연성동"],
  },
  {
    slug: "hwaseong",
    name: "화성시",
    short: "화성",
    keywords: ["화성", "동탄", "봉담", "향남", "남양", "비봉", "매송", "정남", "발안", "우정", "장안"],
    desc: "화성시 동탄·봉담·향남 등 전 지역 출동",
    dongs: ["동탄", "봉담읍", "향남읍", "남양읍", "비봉면", "매송면", "정남면", "장안면", "우정읍", "팔탄면"],
  },
  {
    slug: "suwon",
    name: "수원시",
    short: "수원",
    keywords: ["수원", "권선구", "영통구", "장안구", "팔달구", "광교", "호매실", "매탄동", "인계동"],
    desc: "수원시 권선·영통·장안·팔달구 출동",
    dongs: ["매탄동", "인계동", "영통동", "권선동", "정자동", "조원동", "호매실동", "광교동", "세류동"],
  },
  {
    slug: "gunpo",
    name: "군포시",
    short: "군포",
    keywords: ["군포", "산본", "금정동", "당동", "부곡동", "대야미"],
    desc: "군포시 산본·금정·당동 출동",
    dongs: ["산본동", "금정동", "당동", "당정동", "부곡동", "대야동", "오금동", "재궁동", "수리동", "궁내동"],
  },
  {
    slug: "seongnam",
    name: "성남시",
    short: "성남",
    keywords: ["성남", "분당", "판교", "수정구", "중원구", "야탑", "서현", "모란"],
    desc: "성남시 분당·수정·중원구 출동",
    dongs: ["야탑동", "서현동", "정자동", "수내동", "판교동", "태평동", "신흥동", "상대원동", "금광동"],
  },
  {
    slug: "seoul",
    name: "서울특별시",
    short: "서울",
    keywords: ["서울", "강남구", "강서구", "구로구", "금천구", "관악구", "영등포구", "송파구", "마포구"],
    desc: "서울특별시 전 지역 출동 상담",
    dongs: [],
  },
];

export const INDUSTRIAL_PARKS = ["반월공단", "시화공단"];

export const WATER_THAWING_SLUG = "water-freezing-thawing";
export const WATER_THAWING_TITLE = "수도동파·해빙 전문업체 | 안산·시흥·화성 행복한설비";
export const WATER_THAWING_DESCRIPTION = "안산·시흥·화성 수도동파 및 언수도 해빙 전문 행복한설비입니다. 주택, 아파트, 빌라, 공장 수도배관 동결과 스팀 해빙 작업을 진행합니다.";
const WATER_THAWING_KEYWORDS = ["수도동파", "언수도", "수도얼음", "수도안나옴", "수도해빙", "배관동결", "스팀해빙", "수도녹이기", "수도가얼었을때", "물이얼어서안나옴", "동파된수도관복구", "공장수도동파", "산업시설수도해빙"];

/** 공백 변형을 허용하되 계절·한파만으로는 분류하지 않는다. */
export function isWaterThawing(text: string): boolean {
  const compact = text.replace(/\s+/g, "").replace(/동파(?:예방|방지)/g, "예방");
  return WATER_THAWING_KEYWORDS.some((k) => compact.includes(k)) ||
    /(?:수도|급수|배관|수도관|물).{0,16}(?:얼어|얼었|얼음|동결|해빙|동파)/.test(compact) ||
    /(?:동파|동결|해빙).{0,12}(?:수도|급수|배관|수도관)/.test(compact);
}

export const SERVICE_DEFS: ServiceDef[] = [
  { featured: true, slug: "nusu-tamji", name: "누수탐지", keywords: ["누수탐지", "누수 탐지", "누수점검", "청음", "열화상", "누수위치"], desc: "청음기·열화상 카메라 등 최신 장비로 정확한 누수 위치를 비파괴 진단합니다." },
  { slug: "nusu-gongsa", name: "누수공사", keywords: ["누수공사", "누수 공사", "누수보수", "누수수리", "누수"], desc: "탐지된 누수 지점을 최소 타공으로 신속하게 보수·시공합니다." },
  { featured: true, slug: "baegwan-gongsa", name: "배관공사", keywords: ["배관공사", "배관 공사", "배관설치", "배관"], desc: "급수·급탕·배수 배관 신설 및 보수 공사를 진행합니다." },
  { slug: "baegwan-gyoche", name: "배관교체", keywords: ["배관교체", "배관 교체", "노후배관", "배관 갱생"], desc: "노후·부식 배관을 안전한 신규 자재로 전면 교체합니다." },
  { slug: "hasu-baegwan", name: "하수배관공사", keywords: ["하수배관", "하수 배관", "오배수", "배수관공사"], desc: "하수·배수 배관의 파손, 역류, 구배 불량을 개선합니다." },
  { slug: "osu-baegwan", name: "오수배관공사", keywords: ["오수배관", "오수관", "오수"], desc: "오수관 파손 및 누수·역류 문제를 정비합니다." },
  { slug: "usugwan", name: "우수관공사", keywords: ["우수관", "우수 배관", "빗물관", "우수"], desc: "빗물 배수용 우수관 신설·교체 및 물고임을 해결합니다." },
  { slug: "sudo-baegwan", name: "수도배관공사", keywords: ["수도배관", "수도 배관", "급수관", "상수도"], desc: "급수(수도) 배관 누수 진단 및 신설·교체 공사." },
  { slug: "onsu-baegwan", name: "온수배관공사", keywords: ["온수배관", "온수관", "급탕", "온수"], desc: "온수·급탕 배관 누수 및 노후관 교체 공사." },
  { slug: "singkeudae-makhim", name: "싱크대막힘", keywords: ["싱크대막힘", "싱크대 막힘", "주방막힘", "싱크대"], desc: "주방 싱크대 배수 막힘을 관통·세척으로 해결합니다." },
  { featured: true, slug: "hasugu-makhim", name: "하수구막힘", keywords: ["하수구막힘", "하수구 막힘", "하수구", "배수막힘", "역류"], desc: "하수구 막힘·역류를 장비로 신속하게 뚫어드립니다." },
  { slug: "semyeondae-makhim", name: "세면대막힘", keywords: ["세면대막힘", "세면대 막힘"], desc: "세면대 배수 막힘 및 악취 문제를 해결합니다." },
  { featured: true, slug: "semyeondae-suri", name: "세면대수리", keywords: ["세면대수리", "세면대 수리", "세면대교체", "세면대"], desc: "세면대 누수·파손 수리 및 교체 시공." },
  { slug: "byeongi-makhim", name: "변기막힘", keywords: ["변기막힘", "변기 막힘"], desc: "변기 막힘을 관통기·이물질 제거로 해결합니다." },
  { featured: true, slug: "byeongi-suri", name: "변기수리", keywords: ["변기수리", "변기 수리", "양변기 수리", "변기누수"], desc: "변기 누수·물내림 불량 등 고장을 수리합니다." },
  { slug: "byeongi-gyoche", name: "변기교체", keywords: ["변기교체", "변기 교체", "양변기 교체"], desc: "노후 변기 철거 및 신규 양변기 설치." },
  { featured: true, slug: "sobyeongi-makhim", name: "소변기막힘", keywords: ["소변기막힘", "소변기 막힘"], desc: "상가·공장 소변기 막힘 및 요석 제거." },
  { slug: "sobyeongi-gyoche", name: "소변기교체", keywords: ["소변기교체", "소변기 교체", "소변기"], desc: "소변기 철거 및 신규 설치 시공." },
  { featured: true, slug: "sudokkokji-gyoche", name: "수도꼭지교체", keywords: ["수도꼭지", "수전교체", "수전"], desc: "수도꼭지·수전 누수 및 노후 교체 시공." },
  { featured: true, slug: "gowap-secheok", name: "고압세척", keywords: ["고압세척", "고압 세척", "고압", "관세척"], desc: "고압 세척기로 노후 배관 내부 스케일·이물질을 제거합니다." },
  { featured: true, slug: "manhol-gongsa", name: "맨홀공사", keywords: ["맨홀공사", "맨홀 공사", "맨홀"], desc: "맨홀 신설·보수 및 파손 복구 공사." },
  { slug: "jucheolgwan-gyoche", name: "주철관교체", keywords: ["주철관교체", "주철관 교체", "주철관"], desc: "노후 주철관 부식·누수 구간 교체 시공." },
  { slug: "jipsujeong-cheongso", name: "집수정청소", keywords: ["집수정청소", "집수정"], desc: "집수정 준설·청소 및 배수 펌프 점검." },
  { featured: true, slug: "yudo-baesu", name: "유도배수공사", keywords: ["유도배수", "유도 배수"], desc: "지하·바닥 물고임을 유도배수로 처리합니다." },
  { slug: "nusu-suri", name: "누수수리", keywords: ["누수수리", "누수 수리"], desc: "누수 부위를 확인해 필요한 구간만 수리합니다." },
  { slug: "sudo-nusu", name: "수도누수", keywords: ["수도누수", "수도 누수", "수도관 누수"], desc: "수도(급수) 배관 누수를 찾아 보수합니다." },
  { slug: "onsu-nusu", name: "온수누수", keywords: ["온수누수", "온수 누수", "온수관 누수"], desc: "온수 배관 누수를 탐지하고 보수합니다." },
  { slug: "baegwan-nusu", name: "배관누수", keywords: ["배관누수", "배관 누수"], desc: "매립·노출 배관 누수를 진단하고 보수합니다." },
  { slug: "hwajangsil-nusu", name: "화장실누수", keywords: ["화장실누수", "화장실 누수", "욕실누수", "욕실 누수"], desc: "화장실·욕실 바닥 및 배관 누수를 해결합니다." },
  { slug: "singkeudae-nusu", name: "싱크대누수", keywords: ["싱크대누수", "싱크대 누수"], desc: "싱크대 하부 배관·수전 누수를 수리합니다." },
  { slug: "cheonjang-nusu", name: "천장누수", keywords: ["천장누수", "천장 누수", "아래층 누수"], desc: "윗층 배관 원인을 찾아 천장 누수를 해결합니다." },
  { featured: true, slug: "usugwan-makhim", name: "우수관막힘", keywords: ["우수관막힘", "우수관 막힘", "빗물관 막힘"], desc: "우수관 막힘과 물넘침을 장비로 해결합니다." },
  { slug: "yoksil-baesugu", name: "욕실배수구막힘", keywords: ["욕실배수구", "욕실 배수구", "욕실하수구"], desc: "욕실 바닥 배수구 막힘을 뚫어드립니다." },
  { slug: "beranda-baesugu", name: "베란다배수구막힘", keywords: ["베란다배수구", "베란다 배수구", "베란다 하수구"], desc: "베란다 배수구 막힘·역류를 해결합니다." },
  { slug: "setaksil-baesugu", name: "세탁실배수구막힘", keywords: ["세탁실배수구", "세탁실 배수구", "세탁기 배수"], desc: "세탁실 배수 막힘과 역류를 해결합니다." },
  { slug: "hasugu-gowap", name: "하수구고압세척", keywords: ["하수구고압세척", "하수구 고압세척"], desc: "하수구 내부를 고압수로 세척합니다." },
  { slug: "singkeudae-sudokkokji", name: "싱크대수도꼭지교체", keywords: ["싱크대수도꼭지", "싱크대 수전", "주방수전"], desc: "주방 싱크대 수전을 교체합니다." },
  { slug: "semyeondae-sudokkokji", name: "세면대수도꼭지교체", keywords: ["세면대수도꼭지", "세면대 수전"], desc: "세면대 수전을 교체합니다." },
  { slug: "aenggeul-baelbeu", name: "앵글밸브교체", keywords: ["앵글밸브", "앵글 밸브"], desc: "노후·누수 앵글밸브를 교체합니다." },
  { slug: "naengsu-baegwan", name: "냉수배관공사", keywords: ["냉수배관", "냉수관"], desc: "냉수 배관 신설·교체 공사." },
  { slug: "jucheolgwan-gongsa", name: "주철관공사", keywords: ["주철관공사", "주철관 공사"], desc: "노후 주철관 구간 보수·교체 공사." },
  { slug: "pb-baegwan", name: "PB배관공사", keywords: ["PB배관", "PB관"], desc: "PB 배관 신설·교체 공사." },
  { slug: "baegwan-bosu", name: "배관보수", keywords: ["배관보수", "배관 보수"], desc: "손상된 배관 구간을 보수합니다." },
  { featured: true, slug: "guchuk-jeonche-baegwan", name: "구축전체배관교체", keywords: ["전체배관교체", "전체 배관 교체", "구축 배관"], desc: "구축 건물의 노후 배관을 전체 교체합니다." },
  { featured: true, slug: "hwajangsil-gongsa", name: "화장실공사", keywords: ["화장실공사", "화장실 공사", "욕실공사"], desc: "화장실 배관·설비 공사를 진행합니다." },
  { slug: "hasu-gowap", name: "하수배관고압세척", keywords: ["하수배관고압세척", "하수배관 고압세척"], desc: "하수 배관 내부를 고압 세척합니다." },
  { slug: "pyesugwan-gowap", name: "폐수관고압세척", keywords: ["폐수관", "폐수 배관"], desc: "공장 폐수관 내부 스케일을 고압 세척합니다." },
  { slug: "hasu-secheok", name: "하수배관세척", keywords: ["하수배관세척", "배관세척"], desc: "하수 배관 내부를 세척해 흐름을 개선합니다." },
  { slug: "manhol-cheongso", name: "맨홀청소", keywords: ["맨홀청소", "맨홀 청소"], desc: "맨홀 내부 준설·청소." },
  { featured: true, slug: WATER_THAWING_SLUG, name: "수도동파·해빙", keywords: WATER_THAWING_KEYWORDS, desc: "겨울철 수도 동파, 배관 동결, 언수도 해빙 및 공장·상가·주택 수도 복구 작업" },
];

export const BUILDING_TYPES = [
  "아파트", "빌라", "상가", "공장", "회사", "주택", "단독주택", "다세대", "오피스텔",
  "원룸", "학교", "교회", "창고", "구축빌라", "지하", "반지하", "사무실", "식당", "카페",
];

export const PIPE_TYPES = [
  "주철관", "PB관", "PPC관", "PE관", "PVC관", "엑셀관", "동관", "스테인리스관", "스텐관", "이중관",
];

export const PIPE_DETAILS = ["냉수배관", "온수배관", "급수배관", "급탕배관", "난방배관", "엘보", "티이", "소켓", "밸브"];

export const METHODS = [
  "청음식 탐지", "청음탐지", "청음기", "가스탐지", "가스식 탐지", "열화상", "내시경", "배관 카메라",
  "고압세척", "석션", "관통기", "스프링", "부분 타공", "최소 타공", "비파괴", "가압 테스트", "압력 테스트",
];

export const WORK_PARTS = [
  "화장실", "욕실", "주방", "싱크대", "세면대", "변기", "소변기", "베란다", "세탁실", "보일러실",
  "천장", "벽체", "바닥", "옥상", "계량기", "맨홀", "집수정", "지하주차장", "외벽",
];

export const SYMPTOMS = [
  "천장 누수", "천장누수", "아래층 누수", "아래층 천장 누수", "벽체 누수", "바닥 누수",
  "물고임", "역류", "막힘", "악취", "냄새", "수압저하", "결로", "동파", "물바다", "물샘",
];

const norm = (s: string) => s.replace(/\s+/g, " ").trim();

export function findRegion(text: string): RegionDef | null {
  for (const r of REGION_DEFS) {
    if (r.keywords.some((k) => text.includes(k))) return r;
  }
  return null;
}

export function findDong(text: string, region: RegionDef | null): string | null {
  if (region) {
    const hit = region.dongs.find((d) => text.includes(d));
    if (hit) return hit;
  }
  const m = text.match(/([가-힣]{2,4}(?:동|읍|면))/);
  return m ? m[1] : null;
}

export function findServices(text: string): ServiceDef[] {
  // 더 구체적인(긴) 키워드가 먼저 매칭되도록 정렬
  const scored = SERVICE_DEFS.map((s) => ({
    s,
    len: Math.max(0, ...s.keywords.filter((k) => text.includes(k)).map((k) => k.length)),
  })).filter((x) => x.s.slug !== WATER_THAWING_SLUG && x.len > 0);
  scored.sort((a, b) => b.len - a.len);
  const services = scored.slice(0, 6).map((x) => x.s);
  const thawing = serviceBySlug(WATER_THAWING_SLUG);
  if (thawing && isWaterThawing(text)) services.push(thawing);
  return services;
}

export function findAll(text: string, list: string[], max = 6): string[] {
  const out: string[] = [];
  for (const k of list) if (text.includes(k) && !out.includes(k)) out.push(k);
  return out.slice(0, max);
}

export function findFirst(text: string, list: string[]): string | null {
  for (const k of list) if (text.includes(k)) return k;
  return null;
}

export function findSymptom(text: string): string | null {
  const hit = findFirst(text, SYMPTOMS);
  if (!hit) return null;
  if (hit === "천장누수") return "천장 누수";
  return hit;
}

export function serviceBySlug(slug: string): ServiceDef | undefined {
  return SERVICE_DEFS.find((s) => s.slug === slug);
}

export function regionBySlug(slug: string): RegionDef | undefined {
  return REGION_DEFS.find((r) => r.slug === slug);
}

/** 연관 검색 키워드 자동 생성 */
export function buildTags(input: {
  region: RegionDef | null;
  dong: string | null;
  services: ServiceDef[];
  symptom: string | null;
  buildingType: string | null;
  pipeType: string | null;
}): string[] {
  const { region, dong, services, symptom, buildingType, pipeType } = input;
  const tags: string[] = [];
  const push = (t: string) => {
    const v = norm(t);
    if (v && !tags.includes(v)) tags.push(v);
  };

  const r = region?.short ?? null;
  for (const s of services) {
    if (r) push(`${r} ${s.name}`);
    if (dong) push(`${dong} ${s.name}`);
    push(s.name);
  }
  if (symptom) {
    if (r) push(`${r} ${symptom}`);
    push(symptom);
  }
  if (buildingType) {
    push(`${buildingType} 누수`);
    if (r) push(`${r} ${buildingType} 누수`);
  }
  if (pipeType) push(`${pipeType} 교체`);
  if (dong) push(`${dong} 설비`);
  return tags.slice(0, 12);
}

export const FEATURED_SERVICES = SERVICE_DEFS.filter((s) => s.featured);
