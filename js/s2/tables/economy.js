// 새 시즌 숫자 초안 — 보상량 · 대기 시간 · 방치(계획서 §I · §J5 · §J6).
// 보상량 단위: 「적정 사냥터 1시간」 = 1. 실제 양은 레벨별 사냥 1시간 벌이(S2 시뮬로 확정)에 곱한다.
export const REWARD_UNITS = {
  hunt1h: { gold: 1, exp: 1 },
  offline1h: { gold: 0.7, exp: 0.7 },
  dailyDungeons: { gold: 1.5, exp: 1 },      // 수련동 4종 × 3회(은자 던전·성장 던전 몫, 장비·강화석 던전은 재료)
  dailyMissions: { gold: 0.5, exp: 0.3 },
  worldBossDay: { gold: 0.3, exp: 0 },
  pvpDay: { gold: 0.2, exp: 0 },
  expedition8h: { gold: 2, exp: 1 },
};
// 은자 소비 몫(하루 수입 대비) — 비용을 이 몫에 맞춘다
export const GOLD_SINK_SHARE = { gearGacha: 0.5, starEnhance: 0.3, skill: 0.1, realm: 0.1 };

// 오프라인 — v814 주간 상한(84시간 · 넘으면 절반)은 없앴다: 하루 두세 번 들르는 사람이 주 후반마다 절반만 받았다
export const OFFLINE_CAP_H = 12;
export const OFFLINE_X = 2;   // v829 방치 몫은 늘 두 배 — 전에는 「두 배로 받기」(하루 3번)를 눌러야 붙었다. 광고가 없어 고를 것이 없었다
export const OFFLINE_TIX_MIN = 15;   // v858 비운 15분마다 장비 뽑기권 1장(배수 없이 · 12시간이면 48장) — 하루 두 번째부터 들르는 사람은 돌아와도 바로 뽑을 것이 0~3장뿐이었다. 켜 두면 사냥으로 2~3분에 1장이라 켜 둔 쪽이 여전히 다섯 배

// 대기 시간(분)
export const realmWaitMin = (n) => Math.min(12 * 60, n * 20);
export const MASTERY_NODE_WAIT_MIN = [5, 8 * 60];      // 노드 깊이에 따라 사이
export const GUILD_RESEARCH_WAIT_MIN = [60, 24 * 60];
export const JOURNEY_STEP_WAIT_MIN = [30, 6 * 60];
// 시간 티켓: 하루 미션으로 60분 · 광고 15분 × 하루 4번
export const TIME_TICKET_DAILY_MIN = 60, TIME_TICKET_AD_MIN = 15, TIME_TICKET_AD_PER_DAY = 4;

// 처치 시간 목표(초) — 몹 체력 = 기준 무인 기대 DPS × 목표 초 (§J3)
export const KILL_SEC = { mob: 1.2, elite: 8, boss: 45, worldBossStage: 180 };
// 기준 무인이 몇 대를 버티나(회복 없이) — 두목은 45초 싸움(공격 1.6초마다 28대)을 회복과 함께 버틸 만큼
export const SURVIVE_HITS = { mob: 40, elite: 15, boss: 36 };
// 체력 보정 — 짧은 싸움은 주력 무공이 첫 타에 터져 기대 DPS보다 빨리 끝난다(시뮬로 맞춘 값)
export const HP_FIT = { mob: 1.25, elite: 1, boss: 1 };
// 기본 체력 회복(초당 최대 체력의 퍼밀)
export const BASE_REGEN_P = 15;
export const TIER_HP_X = [1, 1.6, 2.5];      // 공격은 이 배율의 절반만 더한다
