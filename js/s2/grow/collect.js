// 새 시즌(S5) 수집형 공용 틀 — 병기 · 동료 · 영물(계획서 §G 6·8·9).
// 뽑기(천장 · 10연 보장) → 겹치면 각성 → 정수로 레벨 → 장착 칸 · 보유만 해도 수집 옵션 · 전체 각성 합이 모두에 배율.
import { PULL_P, PULL_PITY, PULL_TEN_FLOOR } from '../tables/option.js';
import { COLLECT, AWAKE_NEED, AWAKE_MAX, AWAKE_STEP_P, TOTAL_AWAKE_P, TOTAL_AWAKE_CAP, COLLECT_LV_MAX, COLLECT_LV_P, collectLvCost } from '../tables/s5.js';
import { pay } from '../core/cost.js';
import { TRAIT, TRAIT_GX, TRAIT_AWK_P, TRAIT_LV_P, TRAIT_SYS_P, traitOf, RESO, RESO_NEED, RESO_W } from '../tables/traits.js';

// 종류 번호 → 등급(고정): 종류를 등급별로 나눠 둔다(보 1/10 · 진 2/10 · 정 2/10 · 양 2/10 · 범 3/10)
export function kindGrade(sys, i) {
  const n = COLLECT[sys].kinds, f = i / n;
  return f < 0.1 ? 4 : f < 0.3 ? 3 : f < 0.5 ? 2 : f < 0.7 ? 1 : 0;
}
export const kindsOfGrade = (sys, g) => Array.from({ length: COLLECT[sys].kinds }, (_, i) => i).filter((i) => kindGrade(sys, i) === g);
export const newCollect = (sys) => ({ sys, own: {}, eq: Array.from({ length: COLLECT[sys].slots }, () => null), pity: 0 });

// n번 뽑기(뽑기권 'ticket:<sys>') — 10연이면 정품 이상 하나 보장 · 천장: PULL_PITY번 안에 보 하나 · v652 마지막 몇 개는 등급 안에서 없는 것 먼저
export function pullCollect(C, n, rng, wallet, opt = {}) {   // opt.last: 남은 종류가 이 수 이하면 같은 등급 안에서 없는 것 먼저(게임만 넘긴다 · 표준 무인 시뮬은 예전대로)
  if (!pay(wallet, [{ k: `ticket:${C.sys}`, n }])) return null;
  const got = [];
  for (let i = 0; i < n; i++) {
    let g = rng.pick(PULL_P);
    C.pity++;
    if (C.pity >= PULL_PITY) g = 4;
    if (n >= 10 && i === n - 1 && !got.some((x) => x.g >= PULL_TEN_FLOOR) && g < PULL_TEN_FLOOR) g = PULL_TEN_FLOOR;
    if (g === 4) C.pity = 0;
    const ks = kindsOfGrade(C.sys, g), last = opt.last > 0 && COLLECT[C.sys].kinds - Object.keys(C.own).length <= opt.last;
    const miss = last ? ks.filter((x) => !C.own[x]) : [];   // v652 마지막 몇 개는 같은 등급 안에서 없는 것이 먼저(400번 뽑기 다 모음 병기 47→98% · 영물 5→44% · 각성 합은 그대로)
    const pool = miss.length ? miss : ks;
    const k = pool[rng.int(pool.length)];
    const o = (C.own[k] ??= { n: 0, awk: 0, lv: 1 });
    o.n++;
    got.push({ k, g });
  }
  return got;
}
// 각성 — 겹친 수(첫 하나 빼고)로
export function awaken(C, k) {
  const o = C.own[k];
  if (!o || o.awk >= AWAKE_MAX) return false;
  const need = AWAKE_NEED[o.awk];
  if (o.n - 1 < need) return false;
  o.n -= need; o.awk++;
  return true;
}
export function autoAwaken(C) { let c = 0; for (const k of Object.keys(C.own)) while (awaken(C, +k)) c++; return c; }
export function levelUp(C, k, wallet) {
  const o = C.own[k];
  if (!o || o.lv >= COLLECT_LV_MAX || !pay(wallet, collectLvCost(o.lv))) return false;
  o.lv++;
  return true;
}
// 장착: 좋은 것부터 자동(등급 → 각성 → 레벨)
export function autoEquip(C) {
  const order = Object.keys(C.own).map(Number).sort((a, b) => kindGrade(C.sys, b) - kindGrade(C.sys, a) || C.own[b].awk - C.own[a].awk || C.own[b].lv - C.own[a].lv);
  C.eq = C.eq.map((_, i) => order[i] ?? null);
}
export const totalAwake = (C) => Object.values(C.own).reduce((a, o) => a + o.awk, 0);
// 스탯 출처: 장착(그 층) + 보유(수집 옵션) · 전체 각성 배율
export function collectSources(C) {
  const D = COLLECT[C.sys];
  const mul = 1 + Math.min(TOTAL_AWAKE_CAP, totalAwake(C) * TOTAL_AWAKE_P) / 1000;
  let eq = 0, own = 0;
  C.eq.forEach((k, i) => {
    if (k == null) return;
    const o = C.own[k], g = kindGrade(C.sys, k);
    const v = D.equip[g] * (1 + (o.awk * AWAKE_STEP_P) / 1000) * (1 + (o.lv * COLLECT_LV_P) / 1000);
    eq += i === 0 || !D.subShare ? v : v * D.subShare;
  });
  for (const [k, o] of Object.entries(C.own)) own += D.own[kindGrade(C.sys, +k)] * (1 + (o.awk * AWAKE_STEP_P) / 1000);
  const st = {};
  st[D.layer] = Math.round(eq * mul);
  st[D.ownStat] = (st[D.ownStat] || 0) + Math.round(own * mul);
  return [{ src: D.name, stats: st }];
}

// ── v635 고유 기질(tables/traits.js) — 낄 때만 · 칸 몫 · 「추천 자동」(장착 값 + 기질 무게) · 손으로 끼기(C.man이면 뽑아도 그대로) ──
export function traitVal(C, k, slot = 0) {
  const t = TRAIT[traitOf(C.sys, k)], o = C.own[k];
  if (!t || !o) return 0;
  const sub = slot > 0 && COLLECT[C.sys].subShare ? COLLECT[C.sys].subShare : 1;
  return Math.round(t.v * TRAIT_GX[kindGrade(C.sys, k)] / 1000 * (1 + (o.awk * TRAIT_AWK_P) / 1000) * (1 + ((o.lv - 1) * TRAIT_LV_P) / 1000) * TRAIT_SYS_P[C.sys] / 1000 * sub);
}
export function traitSources(C) {
  const st = {};
  C.eq.forEach((k, i) => { if (k == null) return; const t = TRAIT[traitOf(C.sys, k)], v = traitVal(C, k, i); if (t && v) st[t.stat] = (st[t.stat] || 0) + v; });
  return Object.keys(st).length ? [{ src: `${COLLECT[C.sys].name} 기질`, stats: st }] : [];
}
// 섞은 값(주 칸 기준) — 장착 층 값 + 기질 × 무게
export function blendVal(C, k) {
  const o = C.own[k]; if (!o) return -1;
  const D = COLLECT[C.sys], t = TRAIT[traitOf(C.sys, k)];
  return D.equip[kindGrade(C.sys, k)] * (1 + (o.awk * AWAKE_STEP_P) / 1000) * (1 + (o.lv * COLLECT_LV_P) / 1000) + (t ? traitVal(C, k, 0) * t.w : 0);
}
export function autoEquipBest(C) {
  const order = Object.keys(C.own).map(Number).sort((a, b) => blendVal(C, b) - blendVal(C, a) || a - b);
  let best = order.slice(0, C.eq.length);
  if (C.sys === 'relic') {   // v639 공명 — 가장 센 셋과, 맞출 수 있는 무리마다 가장 센 셋(+ 공명 값)을 견주어 큰 쪽
    const sum = (ks) => ks.reduce((a, k) => a + blendVal(C, k), 0) + resoOf(ks).reduce((a, R) => a + resoWeight(R), 0);
    let bs = sum(best);
    for (const R of RESO) { const m = order.filter((k) => R.ks.includes(k)).slice(0, RESO_NEED); if (m.length < RESO_NEED) continue; const sc = sum(m); if (sc > bs) { bs = sc; best = m; } }
  }
  C.eq = C.eq.map((_, i) => best[i] ?? null);
}
// ── v639 영물 공명 — 같은 무리 셋을 함께 끼면 켜진다 ──
export const resoOf = (ks) => RESO.filter((R) => R.ks.filter((k) => ks.includes(k)).length >= RESO_NEED);
export const resoWeight = (R) => Object.entries(R.stats).reduce((a, [k, v]) => a + v * (RESO_W[k] || 0.5), 0);
export const resoActive = (C) => (C.sys === 'relic' ? resoOf(C.eq.filter((k) => k != null)) : []);
export function resoSources(C) {
  const st = {};
  for (const R of resoActive(C)) for (const [k, v] of Object.entries(R.stats)) st[k] = (st[k] || 0) + v;
  return Object.keys(st).length ? [{ src: '영물 공명', stats: st }] : [];
}
// 무리를 손으로 끼기 — 가진 것 가운데 센 셋(직접 고름이 된다)
export function resoEquip(C, id) {
  const R = RESO.find((x) => x.id === id); if (!R || C.sys !== 'relic') return false;
  const m = R.ks.filter((k) => C.own[k]).sort((a, b) => blendVal(C, b) - blendVal(C, a) || a - b).slice(0, RESO_NEED);
  if (m.length < RESO_NEED) return false;
  C.eq = C.eq.map((_, i) => m[i] ?? null); C.man = true; return true;
}
export const isManual = (C) => !!C.man;
// 칸 slot에 k를 낀다(다른 칸에 있으면 자리를 바꾼다) · k=null이면 뺀다 → 직접 고름으로
export function equipAt(C, slot, k) {
  if (slot < 0 || slot >= C.eq.length || (k != null && !C.own[k])) return false;
  const at = k == null ? -1 : C.eq.indexOf(k);
  if (at === slot) return false;
  if (at >= 0) C.eq[at] = C.eq[slot];
  C.eq[slot] = k;
  C.man = true;
  return true;
}
export function setAutoEquip(C, on) { if (on) { delete C.man; autoEquipBest(C); } else C.man = true; return true; }
