// 새 시즌(S7) 방치 · 돌아왔을 때 대기열 · 시간 티켓(계획서 §I).
// 오프라인: 흐른 시간(최대 12시간) × 70% = 사냥 분 상당 → 그 레벨 사냥 벌이로 → ×2(v829 늘). 한 번에 12시간이 끝 — 주간 상한은 없다(v814).
// v829 받기는 하나 — 전의 「두 배로 받기」(하루 3번)를 방치 몫에 넣었다. 받는 양은 그 단추를 누른 것과 똑같다(레벨을 오르며 센 몫 × 2).
//   checkReturn은 한 배 몫을 적고, 게임이 은자 획득 · 좌공 비결을 얹은 뒤 boostPending으로 배수를 얹는다(pending.x = 얹은 배수).
//   설계 곡선(exp.js DAY_MIN = 방치 70%)과 곡선 시험의 봇만 한 배로 센다(game.returnCheck의 x = 1).
// 시계: 「지금까지 본 가장 늦은 시각」(clockMax)부터만 센다(v475 — 시계를 돌려도 미래 몫을 두 번 못 받음).
import { OFFLINE_CAP_H, OFFLINE_X, OFFLINE_TIX_MIN } from '../tables/economy.js';
import { KILLS_PER_MIN, mobExp, expToNext } from '../tables/exp.js';
import { LEVEL_MAX, STAGE_END } from '../tables/progress.js';
import { goldPerMob } from '../tables/gearstat.js';

export const OFF_RATE = 0.7;
export const MIN_OFFLINE_MS = 60000;   // 1분 안 된 자리 비움은 보상 없음
export const newOffline = () => ({ lastSeen: 0, clockMax: 0, week: '', weekUsedMs: 0, tixMs: 0, pending: null });   // v829 하루 3번 셈(adDay · adUsed)은 없앴다 — 옛 세이브에 남아 있어도 읽지 않는다

// 돌아왔을 때 — 받을 몫을 계산해 pending에 둔다(받기 단추로 확정)
export function checkReturn(O, nowMs, weekKey, heroLv, heroExp = 0, zoneLv = 0) {
  const from = Math.max(O.lastSeen, O.clockMax);
  O.clockMax = Math.max(O.clockMax, nowMs);
  O.lastSeen = nowMs;
  if (!from || nowMs - from < MIN_OFFLINE_MS) return null;
  if (O.week !== weekKey) { O.week = weekKey; O.weekUsedMs = 0; }
  const ms = Math.min(nowMs - from, OFFLINE_CAP_H * 3600e3);
  O.weekUsedMs += ms;   // v814 상한은 없다 — 이번 주에 쌓인 시간만 적어 둔다(길잡이 「방치 보상」이 읽는다)
  const huntMin = (ms / 60000) * OFF_RATE;
  const kills = Math.floor(huntMin * KILLS_PER_MIN), w = walk(kills, heroLv, heroExp, zoneLv);
  const tm = (O.tixMs || 0) + ms, per = OFFLINE_TIX_MIN * 60000; O.tixMs = tm % per;   // v858 뽑기권 — 15분에 모자란 몫은 다음 비움으로 넘긴다(10분씩 끊어 비워도 똑같이 쌓인다)
  O.pending = { ms, huntMin, kills, exp: w.exp, gold: w.gold, tix: Math.floor(tm / per), capped: nowMs - from > ms };
  return O.pending;
}
// v526 방치 몫은 레벨을 오르며 센다 — 처치를 그 레벨 몹으로 하나씩 쌓다가 레벨이 오르면 다음 레벨 몹으로(곡선 시뮬 sim/progress와 같은 셈).
//   예전엔 떠날 때 레벨로만 세서, 낮은 레벨에 오래 비우면(방치만 하는 사람) 곡선보다 크게 뒤졌다.
// v657 만렙(Lv 150)이면 몹 레벨은 사냥하던 칸(151~200칸 — zoneLv) — 접속해 사냥할 때와 같은 은자 · 경험치(초월)
export function walk(kills, L, cur = 0, zoneLv = 0) {
  let exp = 0, gold = 0, left = kills;
  L = Math.max(1, L | 0); cur = Math.max(0, cur);
  while (left > 0) {
    const M = L >= LEVEL_MAX ? Math.max(L, Math.min(STAGE_END, zoneLv | 0)) : L;   // v819 끝없는 길에서도 사냥하던 칸 그대로
    const per = mobExp(M, 'mob', L), need = L >= LEVEL_MAX ? Infinity : Math.max(0, expToNext(L) - cur), k = Math.min(left, Math.max(1, Math.ceil(need / per)));
    exp += k * per; gold += k * goldPerMob(M); left -= k;
    if (k * per >= need) { L++; cur = 0; } else cur += k * per;
  }
  return { exp, gold, lv: L };
}
// v829 배수 얹기 — 한 몫에 딱 한 번(p.x가 있으면 이미 얹은 것). 옛 판이 적어 둔 몫(x 없음 = 한 배)도 이것으로 올린다
export function boostPending(p, x = OFFLINE_X) {
  if (!p || p.x) return p || null;
  for (const k of ['huntMin', 'kills', 'exp', 'gold']) if (typeof p[k] === 'number') p[k] *= x;
  p.x = x;
  return p;
}
// 받기 — 적어 둔 몫 그대로(v829 하루에 몇 번이든 같다 · 아직 배수를 안 얹은 몫이면 여기서 얹는다)
export function claimOffline(O) {
  const p = boostPending(O.pending);
  if (!p) return null;
  O.pending = null;
  return { exp: p.exp, gold: p.gold, tix: p.tix || 0, kills: p.kills, x: p.x };
}
// 앱이 떠 있는 동안에도 lastSeen을 갱신(1분마다)
export const touch = (O, nowMs) => { O.lastSeen = nowMs; O.clockMax = Math.max(O.clockMax, nowMs); };

// ── 돌아왔을 때 대기열 — 한 번에 하나씩, 이 순서로 ──
export const QUEUE_ORDER = ['offline', 'attendance', 'timer', 'event', 'sudden'];
export function buildQueue(items) {
  return [...items].sort((a, b) => QUEUE_ORDER.indexOf(a.kind) - QUEUE_ORDER.indexOf(b.kind) || (a.at ?? 0) - (b.at ?? 0));
}

// ── 시간 티켓 — 대기 시간을 N분 당긴다(어느 것에 쓸지 고름) ──
// 타이머 모양: { endMs } — 경지(R.wait) · 마스터리(hero.s.mastery.learning) · 뽑기(GA.wait) · 강호행(J.wait) · 원정(E.run)
export function useTimeTicket(timer, wallet, minutes) {
  if (!timer || !(timer.endMs > 0)) return false;
  const need = Math.ceil(minutes / 15);   // 티켓 1장 = 15분
  if ((wallet['ticket:time'] || 0) < need) return false;
  wallet['ticket:time'] -= need;
  timer.endMs -= need * 15 * 60000;
  return true;
}
