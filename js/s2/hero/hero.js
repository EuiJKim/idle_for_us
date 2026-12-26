// 새 시즌(S3) 무인 — 레벨 · 경험치 · 스탯 찍기 · 고유 스탯 · 전직 · 무공 · 마스터리 트리(대기 시간).
// 시간은 엔진 ms(정수)만 받는다. 상태(this.s)는 세이브에 그대로 들어간다.
import { cumExp, expToNext } from '../tables/exp.js';
import { LEVEL_MAX, JOB_LV } from '../tables/progress.js';
// v648 초월 — Lv 150(상한) 뒤에도 경험치를 쌓아 단계마다 공격 · 체력 +0.5%(끝없이). 한 단계 = Lv 150 다음 레벨 경험치 × (1 + 단계 × 2%) — 꽉 채운 무인이면 하루 남짓에 하나
export const TR_EACH = { atkP: 8, hpP: 8 };   // v649 5 → 8(‰) — 90일 봇 초월 26에 전투력 +10%뿐이라 체감이 약했다
export const trNeed = (t) => Math.round(expToNext(LEVEL_MAX) * (1 + (t | 0) * 0.02));
import { JOBS, baseAtk, baseHp, baseDef, MAIN_TO_ATK, MAIN_TO_HP, SUB_TO_HP } from '../tables/char.js';
import { SKILLS, skillCap, skillCost, MASTERY, masteryCost, JOB_ADV, UNIQUE_EVERY, UNIQUE_STATS, PATH_ADV, pathOf } from '../tables/skills.js';
import { sumStats, finalize } from '../core/stats.js';
import { pay } from '../core/cost.js';
import { KIT, SLOT_N, kitCap, kitCost, skillById, battleKit, treeOf, TREE_GATE, kitPoints, treeResetCost, varsOf, VAR_GATE } from '../tables/kit.js';

const MAINS = ['str', 'agi', 'ene', 'wis'];
// 스탯 배분 — 레벨마다 1점. 한 점의 값(퍼밀)은 아주 작고 스탯마다 상한이 있다(다 찍어도 전투력 +5% 안쪽)
export const SP_KEYS = ['atk', 'hp', 'def', 'crit'];
export const SP_STAT = { atk: 'atkP', hp: 'hpP', def: 'defP', crit: 'crit' };
export const SP_EACH = { atk: 1, hp: 1, def: 1, crit: 0.2 };   // 공격 · 체력 · 방어 +0.1% · 치명 +0.02%p
export const SP_CAP = 40;                                       // 스탯마다 40점까지
// v639 내공 단계 — 스탯을 10점 찍을 때마다 1단 · 단마다 특수점 1 · 2차 스탯에 찍는다(되돌리기는 스탯과 함께)
export const SP2_EVERY = 10, SP2_CAP = 8;
export const SP2_KEYS = ['bossDmg', 'critDmg', 'skillP', 'cdr', 'goldP'];
export const SP2_EACH = { bossDmg: 12, critDmg: 15, skillP: 12, cdr: 5, goldP: 20 };   // 퍼밀 — 두목 피해 +1.2% · 치명 피해 +1.5% · 무공 피해 +1.2% · 무공 쿨 −0.5% · 은자 +2%

export function newHero(job = 'sword') {
  return {
    job, lv: 1, exp: 0, adv: 0,
    pts: { str: 0, agi: 0, ene: 0, wis: 0 }, autoPts: true,
    uniq: { crit: 0, critDmg: 0, bossDmg: 0 }, autoUniq: true,
    skills: { base: 1, main: 0, inner: 0, guard: 0 },
    mastery: { done: [], learning: null },        // learning: { id, endMs }
    cleared: [],                                   // 깬 전직 던전
    kit: { lv: {}, slots: [], off: [] },            // v493 무공 세트: 배운 레벨 · 6칸(공격·버프) · 자동 끈 칸
    sp: { atk: 0, hp: 0, def: 0, crit: 0 },         // 스탯 배분(레벨마다 1점)
  };
}

export class Hero {
  constructor(s = newHero()) { this.s = s; }
  get job() { return JOBS[this.s.job]; }
  // 스탯 점수: 쓴 것 / 받은 것
  ptsTotal() { return (this.s.lv - 1) * 5; }
  ptsUsed() { return MAINS.reduce((a, k) => a + this.s.pts[k], 0); }
  uniqTotal() { return Math.floor(this.ptsTotal() / UNIQUE_EVERY); }
  uniqUsed() { return Object.values(this.s.uniq).reduce((a, b) => a + b, 0); }

  // 경험치 — 레벨업한 수를 돌려준다
  addExp(n) {
    const s = this.s;
    let ups = 0;
    s.exp += Math.max(0, Math.floor(n));
    while (s.lv < LEVEL_MAX && s.exp >= expToNext(s.lv)) { s.exp -= expToNext(s.lv); s.lv++; ups++; }
    if (s.lv >= LEVEL_MAX) { s.tr = s.tr | 0; while (s.exp >= trNeed(s.tr)) { s.exp -= trNeed(s.tr); s.tr++; this.trUps = (this.trUps || 0) + 1; } }   // v648 초월(전엔 0으로 버렸다)
    if (ups) this.autoSpend();
    return ups;
  }
  totalExp() { return cumExp(this.s.lv) + this.s.exp; }
  // ── 스탯 배분 ── 레벨마다 1점 · 공격 / 체력 / 방어 / 치명에 손으로 찍는다(옛 세이브는 0점부터)
  spState() { const p = (this.s.sp ??= {}); for (const k of SP_KEYS) p[k] = Math.max(0, Math.min(SP_CAP, Math.floor(p[k] || 0))); return p; }
  spUsed() { const p = this.spState(); return SP_KEYS.reduce((a, k) => a + p[k], 0); }
  spFree() { return Math.max(0, this.s.lv - 1 - this.spUsed()); }
  spCan() { const p = this.spState(); return this.spFree() > 0 && SP_KEYS.some((k) => p[k] < SP_CAP); }   // v827 찍을 곳이 있나(점수가 남아도 모두 상한이면 못 찍는다)
  spUp(key, n = 1) {
    const p = this.spState(); if (!SP_KEYS.includes(key)) return 0;
    const add = Math.max(0, Math.min(Math.floor(n) || 0, this.spFree(), SP_CAP - p[key]));
    p[key] += add; return add;
  }
  // 고르게 — 가장 적게 찍은 스탯부터(같으면 공격 → 체력 → 방어 → 치명)
  spAuto() {
    const p = this.spState(); let n = 0;
    for (let left = this.spFree(); left > 0; left--) {
      const open = SP_KEYS.filter((k) => p[k] < SP_CAP); if (!open.length) break;
      p[open.reduce((a, b) => (p[b] < p[a] ? b : a))]++; n++;
    }
    return n;
  }
  spReset() { const p = this.spState(), n = this.spUsed(); for (const k of SP_KEYS) p[k] = 0; const q = this.sp2State(); for (const k of SP2_KEYS) q[k] = 0; return n; }
  // v639 내공 단계
  sp2State() { const p = (this.s.sp2 ??= {}); for (const k of SP2_KEYS) p[k] = Math.max(0, Math.min(SP2_CAP, Math.floor(p[k] || 0))); return p; }
  sp2Total() { return Math.floor(this.spUsed() / SP2_EVERY); }
  sp2Used() { const p = this.sp2State(); return SP2_KEYS.reduce((a, k) => a + p[k], 0); }
  sp2Free() { return Math.max(0, this.sp2Total() - this.sp2Used()); }
  sp2Up(key, n = 1) {
    const p = this.sp2State(); if (!SP2_KEYS.includes(key)) return 0;
    const add = Math.max(0, Math.min(Math.floor(n) || 0, this.sp2Free(), SP2_CAP - p[key]));
    p[key] += add; return add;
  }
  // 고르게 — 싸움 쪽 셋(두목 피해 → 치명 피해 → 무공 피해)부터 적게 찍은 것에, 다 차면 나머지
  sp2Can() { const p = this.sp2State(); return this.sp2Free() > 0 && SP2_KEYS.some((k) => p[k] < SP2_CAP); }   // v843
  sp2Auto() {
    const p = this.sp2State(); let n = 0;
    for (let left = this.sp2Free(); left > 0; left--) {
      let open = SP2_KEYS.slice(0, 3).filter((k) => p[k] < SP2_CAP); if (!open.length) open = SP2_KEYS.filter((k) => p[k] < SP2_CAP); if (!open.length) break;
      p[open.reduce((a, b) => (p[b] < p[a] ? b : a))]++; n++;
    }
    return n;
  }
  // 자동 찍기: 주 스탯에 몰아서 · 고유 스탯은 치명 → 치명 피해 → 보스 피해 순으로 고르게
  autoSpend() {
    const s = this.s;
    if (s.autoPts) s.pts[this.job.main] += this.ptsTotal() - this.ptsUsed();
    if (s.autoUniq) {
      const order = ['crit', 'critDmg', 'bossDmg'];
      let left = this.uniqTotal() - this.uniqUsed(), i = 0;
      while (left-- > 0) { s.uniq[order[i % 3]]++; i++; }
    }
    for (const k of ['main', 'inner', 'guard']) if (!s.skills[k] && s.lv >= SKILLS[k].unlockLv) s.skills[k] = 1;
    this.kitUnlock();
  }
  // ── v493 무공 세트 ── 전직 차수가 되면 열리고(레벨 1), 공격·버프는 빈 칸에 저절로 들어간다(높은 차수가 앞 — 자동 사용 순서)
  kitState() { return (this.s.kit ??= { lv: {}, slots: [], off: [] }); }
  kitUnlock() {
    const K = this.kitState();
    for (const sk of KIT[this.s.job] || []) {
      if (sk.tier > this.s.adv || K.lv[sk.id]) continue;
      K.lv[sk.id] = 1;
      if (sk.kind === 'passive') continue;
      if (K.slots.length < SLOT_N) K.slots.push(sk.id);
      else { const low = K.slots.map(skillById).reduce((a, b) => (b.tier < a.tier ? b : a)); if (low.tier < sk.tier) K.slots[K.slots.indexOf(low.id)] = sk.id; }
      K.slots.sort((a, b) => skillById(b).tier - skillById(a).tier);
    }
  }
  canKitUp(id) { const K = this.kitState(); return (K.lv[id] || 0) > 0 && K.lv[id] < kitCap(this.s.lv); }
  kitUp(id, wallet) {
    if (!this.canKitUp(id)) return false;
    const K = this.kitState();
    if (!pay(wallet, kitCost(K.lv[id], skillById(id).tier))) return false;
    K.lv[id]++;
    return true;
  }
  // 칸 바꾸기: i번 칸에 id(공격·버프만) — 이미 다른 칸에 있으면 자리를 맞바꾼다
  kitSlot(i, id) {
    const K = this.kitState(), sk = skillById(id);
    if (!sk || sk.kind === 'passive' || !K.lv[id] || i < 0 || i >= SLOT_N) return false;
    const j = K.slots.indexOf(id);
    if (j >= 0) [K.slots[i], K.slots[j]] = [K.slots[j], K.slots[i]];
    else K.slots[i] = id;
    K.slots = K.slots.filter(Boolean);
    return true;
  }
  kitAuto(id, on) { const K = this.kitState(); K.off = K.off.filter((x) => x !== id); if (!on) K.off.push(id); }
  battleKit() {
    const K = this.kitState();
    return battleKit(K.slots.map((id) => ({ ...skillById(id), lv: K.lv[id] || 1, auto: !K.off.includes(id), tree: K.tree?.[id], vr: this.treeVarOf(id) })));
  }
  // ── v494 무공 강화 트리 ── 점수(레벨 · 칸 진행) · 노드 올리기 · 3단은 배우는 시간 · 초기화
  treePts(stageTop = 1) {
    const K = this.kitState();
    let used = 0;
    for (const [id, nodes] of Object.entries(K.tree || {})) for (const nd of treeOf(skillById(id))) used += (nodes[nd.n] || 0) * nd.pts;
    if (K.learning) used += treeOf(skillById(K.learning.id)).find((x) => x.n === K.learning.n)?.pts || 0;
    return { total: kitPoints(this.s.lv, stageTop), used, left: kitPoints(this.s.lv, stageTop) - used };
  }
  treeSpent(id) { const K = this.kitState(), nodes = K.tree?.[id] || {}; return treeOf(skillById(id)).reduce((a, nd) => a + (nodes[nd.n] || 0) * nd.pts, 0); }
  canTreeUp(id, n, stageTop = 1) {
    const K = this.kitState(), sk = skillById(id), nd = treeOf(sk).find((x) => x.n === n);
    if (!sk || !nd || !K.lv[id]) return false;
    if ((K.tree?.[id]?.[n] || 0) >= nd.max) return false;
    if (this.treeSpent(id) < TREE_GATE[nd.tier]) return false;
    return this.treePts(stageTop).left >= nd.pts;
  }
  treeUp(id, n, nowMs, stageTop = 1) {
    if (!this.canTreeUp(id, n, stageTop)) return false;
    const K = this.kitState(), nd = treeOf(skillById(id)).find((x) => x.n === n);
    ((K.tree ??= {})[id] ??= {})[n] = (K.tree[id][n] || 0) + 1;
    return true;
  }
  // v632 무공 변형 — 그 무공에 VAR_GATE점 넘게 쓰면 하나 고른다(점수 안 듦) · 이미 골랐으면 트리 초기화 뒤에만 바꾼다
  varSt() { return (this.kitState().var ??= {}); }
  treeVarOf(id) { const v = this.kitState().var?.[id]; return v && this.treeSpent(id) >= VAR_GATE && varsOf(skillById(id)).some((x) => x.v === v) ? v : null; }
  canTreeVar(id, v) {
    const K = this.kitState(), sk = skillById(id);
    if (!sk || !K.lv[id] || !varsOf(sk).some((x) => x.v === v)) return false;
    return !K.var?.[id] && this.treeSpent(id) >= VAR_GATE;
  }
  treeVar(id, v) { if (!this.canTreeVar(id, v)) return false; this.varSt()[id] = v; return true; }
  // 예전 세이브에 남은 「배우는 중」은 바로 끝낸다(v505 — 기다리는 시간 없음)
  treeTick() {
    const K = this.kitState(), L = K.learning;
    if (!L) return null;
    ((K.tree ??= {})[L.id] ??= {})[L.n] = (K.tree[L.id][L.n] || 0) + 1; K.learning = null;
    return L;
  }
  treeReset(wallet, stageTop = 1) {
    const K = this.kitState(), used = this.treePts(stageTop).used;
    if (!used || K.learning || !pay(wallet, treeResetCost(used))) return false;
    K.tree = {}; if (K.var) K.var = {};
    return true;
  }
  // 무공 레벨업(은자)
  canSkillUp(k) { return this.s.skills[k] > 0 && this.s.skills[k] < skillCap(this.s.lv); }
  skillUp(k, wallet) {
    if (!this.canSkillUp(k)) return false;
    if (!pay(wallet, skillCost(this.s.skills[k]))) return false;
    this.s.skills[k]++;
    return true;
  }
  // 전직 — 레벨이 닿고, 그 차수 전직 던전을 깼으면
  canAdvance() {
    const n = this.s.adv + 1;
    return n < JOB_LV.length && this.s.lv >= JOB_LV[n] && this.s.cleared.includes(JOB_ADV[n].dungeon);
  }
  advance() { if (!this.canAdvance()) return false; this.s.adv++; this.kitUnlock(); return true; }
  clearDungeon(id) { if (!this.s.cleared.includes(id)) this.s.cleared.push(id); }
  // 마스터리 — 배우기 시작(비용) → endMs가 지나면 끝
  canLearn(id) {
    const n = MASTERY.find((x) => x.id === id), m = this.s.mastery;
    return !!n && !m.learning && !m.done.includes(id) && this.s.lv >= n.lv && (!n.need || m.done.includes(n.need));
  }
  learn(id, nowMs, wallet) {
    if (!this.canLearn(id)) return false;
    const n = MASTERY.find((x) => x.id === id);
    if (!pay(wallet, masteryCost(n))) return false;
    this.s.mastery.done.push(id);   // v505 바로 배운다
    return true;
  }
  // 시간이 흐르면 끝난 마스터리를 거둔다(시간 티켓은 endMs를 당긴다)
  tickMastery(nowMs) {
    const L = this.s.mastery.learning;
    if (L) { this.s.mastery.done.push(L.id); this.s.mastery.learning = null; return L.id; }
    return null;
  }
  rushMastery(ms) { const L = this.s.mastery.learning; if (L) L.endMs -= Math.max(0, ms); }

  // 이 무인이 주는 스탯 출처(다른 시스템 출처는 S4~에서 더한다)
  sources() {
    const s = this.s, L = s.lv, main = this.job.main;
    const pts = s.pts;
    const subs = MAINS.filter((k) => k !== main).reduce((a, k) => a + pts[k], 0);
    const out = [
      { src: '기본', stats: { atk: baseAtk(L) + pts[main] * MAIN_TO_ATK, hp: baseHp(L) + pts[main] * MAIN_TO_HP + subs * SUB_TO_HP, def: baseDef(L) } },
      { src: '고유 스탯', stats: Object.fromEntries(Object.entries(s.uniq).map(([k, v]) => [k, v * UNIQUE_STATS[k]])) },
    ];
    for (let n = 1; n <= s.adv; n++) out.push({ src: `${n}차 전직`, stats: { atkP: JOB_ADV[n].atkP, hpP: JOB_ADV[n].hpP } });
    // v493 상시 무공(무공 세트의 passive) — 옛 내공심법 · 호신기는 여기로 옮겨 갔다
    const K = s.kit || { lv: {} };
    for (const sk of KIT[s.job] || []) if (sk.kind === 'passive' && K.lv[sk.id]) out.push({ src: sk.name, stats: sk.stats(K.lv[sk.id]) });
    const f1 = MASTERY.filter((n) => s.mastery.done.includes(n.id)).reduce((a, n) => a + n.final1, 0);
    if (f1) out.push({ src: '무공 마스터리', stats: { final1: f1 } });
    const sp = s.sp;
    if (sp && SP_KEYS.some((k) => sp[k] > 0)) out.push({ src: '스탯 배분', stats: Object.fromEntries(SP_KEYS.filter((k) => sp[k] > 0).map((k) => [SP_STAT[k], Math.min(SP_CAP, sp[k]) * SP_EACH[k]])) });
    { const P = s.adv >= PATH_ADV ? pathOf(s.job, s.path) : null; if (P) out.push({ src: `갈래 · ${P.name}`, stats: { ...P.stats } }); }   // v642 전직 갈래(3차부터)
    if (s.tr > 0) out.push({ src: `초월 ${s.tr}`, stats: { atkP: s.tr * TR_EACH.atkP, hpP: s.tr * TR_EACH.hpP } });   // v648
    const sp2 = s.sp2;
    if (sp2 && SP2_KEYS.some((k) => sp2[k] > 0)) out.push({ src: '내공 단계', stats: Object.fromEntries(SP2_KEYS.filter((k) => sp2[k] > 0).map((k) => [k, Math.min(SP2_CAP, sp2[k]) * SP2_EACH[k]])) });
    return out;
  }
  stats(extra = []) { return finalize(sumStats([...this.sources(), ...extra])); }
  // 전투에 넘길 모양
  fighter(extra = [], pals = []) { return { lv: this.s.lv, job: this.s.job, kind: 'hero', st: this.stats(extra), kit: this.battleKit(), pals }; }
  skillCoef(k) { return SKILLS[k].coef(this.s.skills[k] || 1); }
}
