// 새 시즌 숫자 초안 — 진행 목표(계획서 §J1). 시뮬(tools/s2sim)이 이 표를 합격선으로 쓴다.
// 기준 플레이어(v527): 하루 접속 20시간 + 나머지 4시간 방치, 광고 안 봄. 1일 Lv30 · 7일 70 · 30일 100 · 60일 만렙 150.
export const TABLE_VER = 's2-0.7';   // v529 성혼 비용 · v528 강화에 강화석 · v527 느린 곡선(20시간 접속 기준) · 전직 20/50/80/100/120

// day: 시작부터 지난 날 · lv: [아래, 위] · job: 전직 차수 · star: 성혼 목표
// v527 곡선 중간 점(경험치 표를 만드는 점 — tools/s2sim/fit_exp.mjs): [레벨, 날]. 처음이 늘어지지 않게 30분 Lv10 · 5시간 Lv20(1차 전직)
export const CURVE_PTS = [[2, 1 / 1440], [5, 6 / 1440], [10, 30 / 1440], [20, 5 / 24], [30, 1], [70, 7], [100, 30], [150, 60]];
export const PROGRESS = [
  { day: 1 / 48, lv: [9, 12], job: 0, gear: '범', star: 0 },     // 30분
  { day: 1, lv: [29, 31], job: 1, gear: '양上', star: 2 },
  { day: 7, lv: [69, 71], job: 2, gear: '정', star: 7 },
  { day: 30, lv: [99, 101], job: 4, gear: '진', star: 12 },
  { day: 60, lv: [150, 150], job: 5, gear: '진上', star: 13 },
];
// 정책별 허용 폭: 꽉 채움은 기준의 1.3배 이내, 방치만은 0.6배 이상(레벨이 아니라 「진행 속도」 기준)
export const POLICY_BAND = { full: { max: 1.3 }, idle: { min: 0.6 } };
// 전직 레벨
export const JOB_LV = [1, 20, 50, 80, 100, 120];   // 0차(시작) · 1차 · 2차 · 3차 · 4차 · 5차(v527)
export const LEVEL_MAX = 150;
// v655 칸은 200까지(16~20장). 151칸부터 몹은 Lv 150 몸에 칸마다 체력 ×hp · 공격 ×atk를 거듭 곱한다(레벨은 칸 번호 그대로 — 골드 · 경험치는 늘어난다)
export const STAGE_MAX = 200;
// v819 끝없는 길 — 20장(200칸) 뒤로도 칸이 이어진다: 21장, 22장 … 모습은 20장 그대로 · 몹은 칸마다 같은 배수(DEEP) · 장 두목은 없다(10칸째도 칸 두목)
//   수가 넘치지 않게 STAGE_END칸까지(1.04^9849 ≈ 1e167 — 닿을 수 없는 끝)
export const STAGE_END = 9999;
export const DEEP = { hp: 1.04, atk: 1.01 };   // 봇: 만렙 뒤 전투력이 15일에 ×1.2쯤 — ×1.07이면 한 주에 한 칸, ×1.05도 열흘에 세 칸이라 멈춘 느낌
export const deepX = (L) => { const n = Math.max(0, Math.min(STAGE_END, L) - LEVEL_MAX); return { hp: Math.pow(DEEP.hp, n), atk: Math.pow(DEEP.atk, n) }; };
