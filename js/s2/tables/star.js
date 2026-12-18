// 새 시즌 숫자 초안 — 성혼(별 강화) 0~30성(계획서 §G2 · §J4 · v658 26~30성). 확률은 퍼밀.
// 실패하면: 11성부터 일부는 「하락」, 15성부터 일부는 「파괴」. 나머지는 그냥 실패(그대로).
// v658 25 → 30 — 120일 봇이 ★25에 닿고 복구 주문서 · 은자가 쌓이기만 했다. 26~30성: 성공 18% → 12% · 은자는 25성 값에서 멈춤(gearstat STAR_GOLD.capS)
export const STAR_MAX = 30;
export const DOWN_FROM = 11;
export const BREAK_FROM = 15;
export const PROTECT_FROM = 15, PROTECT_TO = 19;    // 파괴 방지는 15~19성만
export const PROTECT_DOWN_COST_X = 1;               // 하락 방지 = 기본 비용의 ×1 추가
export const PROTECT_BREAK_COST_X = 1;              // 파괴 방지 = 기본 비용의 ×1 추가(v530 ×2 → ×1)
// v652 ★20부터 복구 주문서 보호 — 한 번에 주문서 n장이면 파괴 · 하락이 모두 「그냥 실패」(은자는 기본만).
//   ★20부터는 하락 43% · 파괴 8~15%라 파괴만 막아서는 안 오르고(★15에서 300번 해도 가운데 ★15~17) 하락이 진짜 벽이었다.
//   주문서로 보호하면 ★20 → ★25에 주문서 16장쯤(시뮬 가운데) — 하루 한 장쯤 들어오는 주문서가 만렙 뒤 성혼 몫이 된다
//   v654 ★20 → ★15부터 — 150일 봇 검객이 15~19성 하락(35~38%)에 막혀 ★18~19에서 멈추고 복구 주문서는 155장 쌓였다(★20에 못 닿아 쓸 곳이 없음).
//   파괴가 시작되는 15성부터 주문서로 막는다(주문서가 없으면 예전대로 은자 파괴 방지)
export const STAR_SCROLL = { from: 15, n: 1 };
export const PITY_POINTS = 100;                     // 실패 누적 포인트가 차면 다음 1회 성공 확정
// v651 남는 복구 주문서 → 강화석(keep장은 남김) — 하루 임무 · 출석 · 교환소에서 하루 한 장쯤 들어와 쓸 데 없이 쌓였다(120일 봇 120장 넘게).
//   값은 교환소 혈전패 값(복구 주문서 25 · 강화석 30개 20)으로 1장 ≈ 강화석 37 → 40
export const RESTORE_TRADE = { keep: 5, stones: 40 };

// 성(현재) → { ok: 성공, down: 하락, brk: 파괴 } 퍼밀. 나머지(1000 - 합)는 그대로.
export function starOdds(s) {
  let ok;
  if (s < 5) ok = 950 - s * 50;              // 95% → 75%
  else if (s < 10) ok = 700 - (s - 5) * 50;  // 70% → 50%
  else if (s < 15) ok = 450 - (s - 10) * 25; // 45% → 35%
  else if (s < 20) ok = 350;                 // 35%(v529 30% → v530 35% — 15성부터 막히던 것)
  else if (s < 25) ok = 300 - (s - 20) * 25; // 30% → 20%(20성부터)
  else ok = 180 - (s - 25) * 15;             // 18% → 12%(v658 25성부터)
  const fail = 1000 - ok;
  const brk = s < BREAK_FROM ? 0 : s < 20 ? 20 + (s - 15) * 10 : 80 + (s - 20) * 18;   // 2%→6% · 8%→15%
  const downShare = s < DOWN_FROM ? 0 : s < 15 ? 500 : s < 20 ? 600 : 700;
  const down = Math.floor(((fail - brk) * downShare) / 1000);
  return { ok, down, brk };
}
// 실패할 때 쌓이는 포인트(높은 성일수록 많이)
export const pityGain = (s) => 4 + Math.floor(s / 2);
