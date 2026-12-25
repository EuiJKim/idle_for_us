// 새 시즌 숫자 초안 — 장비(계획서 §G2 · §J4). 확률은 퍼밀 정수(1000 = 100%).
import { lerpTable } from '../core/fixed.js';

export const SLOTS = ['weapon', 'hat', 'top', 'bottom', 'glove', 'shoes', 'cape', 'belt', 'neck', 'ring'];
export const SLOT_NAME = { weapon: '무기', hat: '모자', top: '상의', bottom: '하의', glove: '장갑', shoes: '신발', cape: '망토', belt: '허리띠', neck: '목걸이', ring: '반지' };
// 등급 7 × 본·上 = 14단
export const GRADES = ['범', '양', '정', '진', '보', '신', '천'];
export const UPPER_P = 250;   // 같은 등급 안에서 「上」이 나올 확률(퍼밀) — 본:上 = 75:25

// 장비 뽑기 레벨별 등급 확률(퍼밀) — 사이 레벨은 직선 보간
export const GACHA_ROWS = [
  { at: 1, g0: 550, g1: 330, g2: 120, g3: 0, g4: 0, g5: 0, g6: 0 },
  { at: 5, g0: 350, g1: 400, g2: 220, g3: 30, g4: 0, g5: 0, g6: 0 },
  { at: 10, g0: 220, g1: 380, g2: 300, g3: 96, g4: 4, g5: 0, g6: 0 },
  { at: 15, g0: 60, g1: 260, g2: 380, g3: 262, g4: 37, g5: 1, g6: 0 },
  { at: 20, g0: 0, g1: 100, g2: 350, g3: 380, g4: 150, g5: 19, g6: 1 },
];
export const GACHA_LV_MAX = 20;
// v557 천장 — 지금 뽑기 레벨에서 1% 넘게 나오는 가장 높은 등급(목표)이 PITY_N번 안 나오면 다음 하나는 그 등급 확정
export const PITY_N = 150;
export const pityGrade = (lv) => { const w = gachaWeights(lv); let g = 0; w.forEach((x, i) => { if (x >= 10) g = i; }); return g; };
// 뽑기 레벨의 등급 가중치(합 1000 — 보간 반올림 오차는 가장 흔한 등급에 몰아준다)
export function gachaWeights(lv) {
  const w = GRADES.map((_, i) => lerpTable(GACHA_ROWS, lv, `g${i}`));
  const sum = w.reduce((a, b) => a + b, 0);
  const top = w.indexOf(Math.max(...w));
  w[top] += 1000 - sum;
  return w;
}
// 뽑기 경험치: 1회 = 1 · 레벨 n → n+1 필요 · 레벨업 대기(분, 최대 24시간)
export const gachaExpNeed = (n) => Math.round(30 * Math.pow(1.42, n));
// 시즌 시작 선물(길잡이 보상) — 장비 뽑기권. 첫날 정품 장비를 맞춰 주려고
export const START_PULL_TICKETS = 150;
export const gachaWaitMin = (n) => Math.min(24 * 60, n * n * 10);
// 정예: 뽑기 10회마다 1마리 · 행운 3%면 3마리
export const ELITE_EVERY = 10;
export const LUCKY_P = 30;
export const LUCKY_COUNT = 3;
// 부옵션 줄 수 확률(퍼밀): 0줄·1줄·2줄·3줄·4줄
export const SUBOPT_COUNT_P = [100, 350, 330, 170, 50];
// 강화 +0~+20 · 실패해도 안 깨짐
export const ENH_MAX = 20;
// v649 초월 강화 +21~+25 — 만렙(Lv 150)부터 · 강화석을 크게 쓴다(만렙 뒤 쌓이기만 하던 강화석 쓸 곳)
export const ENH_TR_MAX = 30, ENH_TR_LV = 150;   // v663 +26~+30(쌓이던 강화석 · 은자 쓸 곳)
export const enhMax = (heroLv) => (heroLv >= ENH_TR_LV ? ENH_TR_MAX : ENH_MAX);
// v831 장비 도감 — 칸(부위 × 등급 = 70칸)마다 얻은 수가 쌓이면 별 다섯(1 · 20 · 60 · 150 · 400개째) · 별마다 상시 효과(퍼밀: 보스 피해 · 체력 +0.1%)
//   기준: 봇(하루 두 시간)이 얻는 장비 — 첫날 520개 · 7일 1,440개 · 30일 4,010개 · 60일 6,820개(60일에 칸마다 범 160 · 양 250 · 정 200 · 진 70 · 보 6개쯤)
//   둘째 별을 5개째에 주면(1 · 5 · 20 · 60 · 150) 처음 뽑는 150번으로 첫날 별이 76개 — 첫날 최고 칸이 여섯 칸 앞선다(씨앗 여덟). 20개째로 미루면 첫날 45개 · 두세 칸
export const GDX = { steps: [1, 20, 60, 150, 400], each: { bossDmg: 1, hpP: 1 } };
