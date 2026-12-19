// 새 시즌(S6) 콘텐츠 숫자 — 던전 깃발 · 클리어 조건 · 수련동 · 전직 던전 · 성혼 필드 · 무한 탑 · 원정 · 돌발 미션 · 스태미나(계획서 §H · §I).
// 보상량은 「사냥 분 상당」으로 적는다 — 실제 경험치·은자는 그 레벨 사냥 벌이에 곱한다(경험치 곡선의 하루 +138분 가정과 맞춘다).

// 던전 규칙 깃발 — 던전마다 켜고 끔
export const FLAGS = ['noDie', 'noRepeat', 'forceAuto', 'noPal', 'noPotion', 'bossMeter', 'rush', 'killScore', 'noSkillSlot'];
// 클리어 조건 8종
export const CLEAR = ['kills', 'boss', 'wipe', 'survive', 'collect', 'reach', 'score', 'timeoutWin'];

// 스태미나 — 수련동·성혼 필드 입장권(종류 둘)
export const STAMINA = {
  daily: { max: 12, regenMin: 120, start: 12, overflow: 24 },   // 2시간마다 1 · 최대 12(충전으로 24까지 넘침 허용)
  field: { max: 6, regenMin: 240, start: 6, overflow: 12 },
};
export const STAMINA_RECHARGE_PER_DAY = 3;            // 하루 충전 한도(광고·미션 보상)

// 수련동 4종 — 하루 입장 3회씩(입장권 1) · 단계 = 무인 레벨 따라 · 보상은 사냥 분 상당
export const DAILY_DUNGEONS = {
  gold: { name: '은자굴', clear: 'kills', need: 60, timeMs: 90000, reward: { goldMin: 30 }, unlockLv: 20 },
  gear: { name: '병장고', clear: 'boss', timeMs: 120000, reward: { gearTickets: 6 }, unlockLv: 25 },
  stone: { name: '단련동', clear: 'survive', timeMs: 60000, reward: { stones: 40 }, unlockLv: 30 },
  growth: { name: '수련장', clear: 'wipe', timeMs: 90000, reward: { expMin: 15 }, unlockLv: 35 },
  surge: { name: '기세동', clear: 'score', timeMs: 60000, reward: { surge: 1 }, unlockLv: 40 },   // v636 보상은 별 따라(SURGE)
};
// v636 기세동 — 앞 30초는 몹 사냥(잡을 때마다 기세 1단 · 단마다 피해 +per‰ · cap단까지) → 몹이 물러나고 두목(남은 30초)
//   두목을 몇 초 만에 잡았나 = 별(starMs 안이면 3 · 2 · 1별) · 보상은 별마다 은자(사냥 분 상당) + 심법 구슬(경지 심법 굴리기 재료)
export const SURGE = {
  phaseMs: 30000, per: 20, cap: 50, keep: 22, coolMs: 400, bossHpX: 0.5,
  starMs: [5000, 12000, 30000],             // 3별 · 2별 · 1별
  goldMin: [10, 15, 20], heart: [1, 1, 2],  // 1별 · 2별 · 3별
};
export const surgeStar = (ms) => (ms == null ? 0 : SURGE.starMs.findIndex((t) => ms <= t) < 0 ? 0 : 3 - SURGE.starMs.findIndex((t) => ms <= t));
export const DAILY_RUNS = 3;
// 전직 던전 — 차수마다(레벨은 progress.js JOB_LV) · 두목 처치 · 보스 체력 배율
export const JOB_DUNGEON = [null, { hpX: 0.6 }, { hpX: 0.8 }, { hpX: 1 }, { hpX: 1.2 }, { hpX: 1.4 }];
// 성혼 필드 — 칸 별 합(10칸)이 기준 이상이면 들어감 · 경험치 배율
// v653 실제로 들어가는 필드(v484부터 표 · 입장권만 있고 쓰는 곳이 없었다) — 입장권(field 스태미나) 1장 · 90초 사냥
//   경험치 = 처치 × 몹 경험치 × 필드 배율 × 처치 수 구간(FIELD.bands) · 만렙 뒤엔 초월 경험치. ★20 넘는 성혼(v652) 몫으로 합 220 · 250 단계를 더함
export const STAR_FIELDS = [
  { need: 50, lv: 90, expX: 1.15 }, { need: 120, lv: 105, expX: 1.25 }, { need: 160, lv: 120, expX: 1.35 }, { need: 190, lv: 135, expX: 1.5 },
  { need: 220, lv: 150, expX: 1.65 }, { need: 250, lv: 150, expX: 1.8 },
];
export const FIELD = { ms: 90000, keep: 18, coolMs: 700, bands: [[90, 1.6], [60, 1.4], [30, 1.2]], roman: ['Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ', 'Ⅵ'], rst: { from: 2, every: 3 } };
//   v654 rst: 필드 Ⅲ(합 160 · Lv 120)부터 세 번 깰 때마다 복구 주문서 1장 — ★15부터 주문서로 하락 · 파괴를 막는데(STAR_SCROLL) 하루 한 장쯤만 들어와
//   하루 한 번만 막혀 별이 거의 안 올랐다(봇 검객 60일 ★17.7 → 18.0)
// 무한 탑 — 층 보상(영구 보너스 작게: 층마다 공격%① +0.1% · 체력% +0.1% · 10층마다 상자)
// v654 300 → 500층 — 150일 봇 궁사가 120일에 279층(끝이 보여 그 뒤 오를 곳 · 상자가 없었다). 층마다 보너스 · 10층 상자도 500층까지
export const TOWER_MAX = 500, TOWER_BONUS = { atkL1: 1, hpP: 1 };
// v650 층마다 몹 레벨이 정해진 탑 — n층 = Lv n 몹(150층까지) · 몹 체력 ×hp(같은 레벨 사냥 몹보다 단단하게).
//   예전(v531~v649)엔 몹이 내 레벨이라 탑이 「같은 레벨 표준보다 얼마나 센가」만 쟀다 — 그 차이가 가장 큰 3~5일째에 84~94층까지 오르고
//   그 뒤 120일까지 한 층도 못 올랐다(90일 · 120일 봇). 이제는 레벨 · 장비가 오르는 만큼 계속 오른다.
//   150층 뒤: 몹은 Lv 150 그대로 · 처음 30층은 한 층에 ×1.04(레벨 하나만큼 — 만렙 가까이 레벨이 오르는 힘이 한꺼번에 몰리지 않게) · 그 뒤 ×1.015(초월 · 초월 강화로 천천히)
//   봇(하루 6시간 · 광고) 검객: 1일 44층 · 10일 97 · 30일 127 · 45일 162 · 60일 212 · 95일 232 / 궁사: 30일 137 · 60일 245 · 95일 264
export const TOWER_LV = { hp: 8, near: 30, nearX: 1.04, farX: 1.015, deep: 200, deepX: 1.005 };   // v669 350층(150+200)부터 층마다 +0.5%(봇 300일 370층 · 하루 0.3층이라 400 · 500층이 닿지 않았다)
// v650 모든 층 같은 지도 — 층마다 지도(7400 + 층)가 달라 다 잡는 시간이 지도만으로 두 배까지 벌어졌다(같은 몹 · 기준 무인 12.7~24.3초).
//   그런 층(213 · 220 …)에서 봇이 25일씩 막혔다. 7508은 다섯 직업 모두 지도 30개 평균의 0.90~1.00
export const TOWER_MAP = 7508;
// v616 탑 이정표 — 10층마다 처음 깨면 한 번 상자(장비 뽑기권 3 · 강화석 층 + 10) · 50층마다 병기 · 동료 · 영물 뽑기권 1씩 더
export const TOWER_MS = { every: 10, tix: 3, stoneAdd: 10, big: 50, bigColl: 1, late: 200, lateTix: 5, lateStoneX: 3, lateColl: 2 };
//   v650 200층 뒤(봇은 거의 만렙 뒤에 닿음) 상자는 크게 — 뽑기권 5 · 강화석 층 × 3(초월 강화 몫) · 50층마다 수집 뽑기권 2씩. 복구 주문서는 120일 봇에 100장 넘게 남아 넣지 않음
export const towerMsFloors = () => Array.from({ length: Math.floor(TOWER_MAX / TOWER_MS.every) }, (_, i) => (i + 1) * TOWER_MS.every);
export function towerMsReward(floor) {
  if (!Number.isInteger(floor) || floor < TOWER_MS.every || floor > TOWER_MAX || floor % TOWER_MS.every) return null;
  const late = floor > TOWER_MS.late;
  const r = { 'ticket:gear': late ? TOWER_MS.lateTix : TOWER_MS.tix, 'item:stone': late ? floor * TOWER_MS.lateStoneX : floor + TOWER_MS.stoneAdd };
  if (floor % TOWER_MS.big === 0) for (const k of ['ticket:weapon', 'ticket:pal', 'ticket:relic']) r[k] = late ? TOWER_MS.lateColl : TOWER_MS.bigColl;
  return r;
}
// 원정 — 티켓(4·8·12시간) · 시간 × 효율 · 하루 티켓 1장
export const EXPEDITION = { hours: [4, 8, 12], rate: 0.15, ticketsPerDay: 1 };   // 1시간 = 사냥 9분 상당
// 돌발 미션 — 사냥 중 분당 확률(퍼밀) · 시간 제한 · 보상(사냥 분 상당)
export const SUDDEN = { perMinP: 8, limitMin: 10, extendMin: 5, rewardMin: 6 };
// 일일 미션 묶음(전부) — 보상 사냥 분 상당
export const DAILY_MISSION_MIN = 15;
// 하루 콘텐츠 몫(사냥 분 상당) — 경험치 곡선의 「둘째 날부터 +138」과 맞아야 한다(시험이 본다)
export function dailyContentMin() {
  const dd = DAILY_DUNGEONS.growth.reward.expMin * DAILY_RUNS;          // 수련장(경험치)
  const exped = 8 * 60 * EXPEDITION.rate;                                // 8시간 원정
  const sudden = (SUDDEN.perMinP / 1000) * 120 * SUDDEN.rewardMin;       // 접속 2시간 중 돌발 미션
  return dd + exped + sudden + DAILY_MISSION_MIN;
}
