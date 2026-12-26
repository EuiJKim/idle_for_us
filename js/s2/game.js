// 새 시즌(S9) 게임 층 — 엔진 부품(무인 · 장비 · 뽑기 · 병기/동료/영물 · 경지 · 강호행 · 콘텐츠 · 방치 · 미션)을 한 상태로 묶는다.
// 화면(js/s2/ui)은 이 Game만 본다. 시간은 밖에서 넘겨받는 ms(now) — 엔진은 시계를 직접 읽지 않는다(결정론).
import { Rng } from './core/rng.js';
import { pack, unpack } from './core/save.js';
import { pay, gain, canPay } from './core/cost.js';
import { QuestBook } from './core/quest.js';
import { Hero, newHero, trNeed, TR_EACH } from './hero/hero.js';
import { SideFight, makeSideMap } from './battle/side.js';
import { makeMob, refDps, FARM_AOE, bossSlope } from './battle/ref.js';
import { youngX, mobExp, KILLS_PER_MIN, STD_ROOM } from './tables/exp.js';
import { goldPerMob, SHARD_PER_TICKET, enhCost } from './tables/gearstat.js';
import { LEVEL_MAX, JOB_LV, STAGE_MAX, STAGE_END } from './tables/progress.js';
import { START_PULL_TICKETS, SLOTS, ENH_TR_MAX, enhMax, GRADES, GDX, gachaWeights, gachaExpNeed, GACHA_LV_MAX, ELITE_EVERY } from './tables/gear.js';
import { START_PULLS, COLLECT_LAST, JOURNEY_MAX, REALM_MAX, journeyBossLv, realmCost } from './tables/s5.js';
import { CDR_CAP, KILL_HEAL_CAP } from './tables/traits.js';
import { SUB_POOL } from './tables/gearstat.js';
import { DAILY_DUNGEONS, DAILY_RUNS, JOB_DUNGEON, towerMsFloors, towerMsReward, SURGE, surgeStar, TOWER_MAP, STAR_FIELDS, FIELD, TOWER_MAX } from './tables/content.js';
import { GUIDE, DAILY_MISSIONS, WEEKLY_MISSIONS, achievements, guideCurrent, LOOP, LOOP_ORDER, LOOP_REW, LOOP_FROM, GUIDE_WAIT_EV } from './tables/missions.js';
import { JOB_ADV, MASTERY, masteryCost, PATH_ADV, PATH_SWAP_MIN, JOB_PATH, pathOf } from './tables/skills.js';
import { SHOP, SHOP_FREE, shopById } from './tables/shop.js';
import { EXCHANGE, EX_CUR, EX_EARN, exItem } from './tables/exchange.js';   // v635 교환소
import { PASS, PASS_PTS, PASS_REWARDS } from './tables/pass.js';
import { BOUNTY_T, BOUNTY_SLOTS, BOUNTY_REW, BOUNTY_CHEST, bountySeed } from './tables/bounty.js';
import { ROSTER, MX, mxKind, mxSlot, mxEntry, mxTitle } from './tables/mobs.js';
import { chapterOf } from './tables/chapters.js';
import { FEST, festAt, festWeekend, dkMs, FEST_BOSS, festGrade, festBooks, FEST_SHOP, festShopById } from './tables/fest.js';   // v636 강호 축제
import { CHBOSS, CB, cbGearGrade, CB_REPEAT, WBF, CB_RAID, raidStars, DEX_REW } from './tables/chboss.js';
const CB_MANUAL_STONES = 50;   // v546
// v632 장비 비교 「종합」의 보스 피해 무게(Game.gearVal) — 봇의 장 두목 패배가 예전(점수 비교) 수준이 되게 맞춘 값
export const GEAR_BOSS = { w: 1 };
export const OUTFIT_N = 3;   // v634 차림 칸 수
// 기연 — 사냥으로 FATE_NEED마리를 잡을 때마다 한 번, 카드 셋 중 하나를 고른다(안 고른 것은 FATE_CAP번까지 쌓이고 그동안 칸은 멈춘다)
//   은자 · 경험치는 그 레벨 사냥 FATE_MIN분 몫 · 강화석은 5 + 레벨/10 · w는 나올 무게(셋은 서로 다르게)
export const FATE_NEED = 300, FATE_CAP = 3, FATE_MIN = 10;
export const FATE_CARDS = [
  { k: 'gold', w: 25 }, { k: 'exp', w: 25 },
  { k: 'ticket:gear', w: 20, n: 2 }, { k: 'item:stone', w: 14 },
  { k: 'ticket:weapon', w: 4, n: 1 }, { k: 'ticket:pal', w: 4, n: 1 }, { k: 'ticket:relic', w: 4, n: 1 },
  { k: 'ticket:time', w: 4, n: 1 },
];
const GUILD_CHECKIN = { tix: 2, goldMin: 15 };   // v549 문파 출석
// v550 문파 토벌 — 주마다 장 두목 하나(15명 차례로) · 90초 · 쓰러지지 않음 · 문파원 피해 합으로 단계(체력 ×1.4씩)
//   1단계 체력 = 그 주 토벌 레벨 기준 무인이 한 번 넣는 피해 × hpX · 단계마다 문파원 각자 보상 한 번(뽑기권 · 은자)
export const GRAID = { weekTries: 7, fightMs: 90000, hpX: 3, rew: { tix: 2, goldMin: 10 } };
// v552 문파 수련 — 오늘 할 일을 끝낸 개수(문파 출석 빼고 · 하루 최대 8)가 내 수련 점수 · 문파원 합이 목표(문파원 수 × perMember)를 채우면 각자 한 번 보상
export const GTRAIN = { perMember: 25, rew: { tix: 5, goldMin: 30 } };
const GHELP_GOLD_MIN = 3;   // v635 품앗이 — 남을 한 번 도우면 사냥 3분 몫 은자(하루 10번)
// v553 주간 보상 — 지난주 대결 최고 등급 · 지난주 월드보스 순위(서버). 월요일부터 한 번씩
export const WEEK_REW = {
  pvp: [2, 4, 6, 9, 12, 16, 20],                       // 등급(하수 → 현경)마다 장비 뽑기권
  wb: [[1, 30], [3, 20], [10, 15], [50, 10], [100, 6], [Infinity, 3]],   // 순위 이하 → 뽑기권(친 사람은 적어도 3)
};
// v576 무림 공동 토벌 — 이번 주 모든 무인의 월드보스 점수 합이 단계를 넘으면 각자 한 번씩(장비 뽑기권)
export const WB_COMMUNITY = [{ at: 50000, tix: 3 }, { at: 250000, tix: 5 }, { at: 1000000, tix: 10 }];
export const graidHp0 = (lv) => Math.round(WB.refTryDmg(Math.max(10, lv)) * GRAID.hpX);
// 동행 토벌 — 다른 무인의 덱(최대 둘)과 함께 두목 하나 · 하루 runsPerDay번(싸우면 이기든 지든 한 번 — 문파 토벌과 같다) · 60초
//   단계 n: 두목 Lv 10 + 5n(만렙 뒤로는 체력만 ×1.15씩) · 체력 = 그 레벨 두목 × hpX(기준 무인 혼자서는 시간 안에 못 깨고 셋이면 깬다)
//   동행 한 명의 피해는 내 무인이 넣은 피해를 넘지 못한다(content/dungeon.js runParty)
//   보상: 단계를 처음 깨면 first · 깬 단계를 다시 깨면 again · 지면 없음. 경험치 · 은자는 주지 않는다(레벨 곡선 그대로)
export const PARTY = { openLv: 28, runsPerDay: 2, allies: 2, timeMs: 60000, hpX: 3, overX: 1.15, jump: 5, jumpLv: 20,
  rew: { first: { tix: 4, stones: 30, pal: 1 }, again: { tix: 2, stones: 15, pal: 0 } } };
export const partyLv = (tier) => Math.min(LEVEL_MAX, 10 + 5 * Math.max(1, tier));
export const partyHpX = (tier) => PARTY.hpX * Math.pow(PARTY.overX, Math.max(0, 10 + 5 * tier - LEVEL_MAX) / 5);
const TODAY_CHEST = { tix: 3, goldMin: 30, dungeonRuns: 3 };   // v545 하루 상자
// v634 단약 — 하루 uses번씩 무료 · 하나에 ms(30분) · 같은 단약을 또 먹으면 남은 시간에 더한다(다른 단약끼리는 따로 돈다)
//   효과는 전투 · 경험치 · 은자 계산에 그대로(fighter) · 전투력(power)과 방어 덱에는 넣지 않는다 · 방치 보상(claimOffline)에도 안 붙는다
export const DANYAK = { uses: 3, ms: 30 * 60e3, list: [
  { id: 'exp', name: '청심단', what: '경험치 +50%', stats: { expP: 500 } },
  { id: 'gold', name: '재물부', what: '은자 +50%', stats: { goldP: 500 } },
  { id: 'atk', name: '혈기단', what: '공격 +10%', stats: { final5: 100 } },
] };
// v634 성장 봇짐 — 5레벨마다 작은 상자(뽑기권 · 강화석) · 10레벨마다 큰 상자(더 많이 + 확정 장비 한 점) · 50레벨마다 병기 · 동료 · 영물 뽑기권 1씩
//   받은 레벨은 S.lvBox.got · 옛 세이브는 이미 지난 레벨의 봇짐도 받을 수 있다
export const LVBOX = { every: 5, big: 10, coll: 50, small: { tix: 1, stoneAdd: 5 }, large: { tix: 3, stoneAdd: 10 } };
export const lvBoxLevels = () => Array.from({ length: Math.floor(LEVEL_MAX / LVBOX.every) }, (_, i) => (i + 1) * LVBOX.every);
export const lvBoxGearGrade = (lv) => Math.min(4, Math.floor(lv / 30));
export function lvBoxReward(lv) {
  if (!Number.isInteger(lv) || lv < LVBOX.every || lv > LEVEL_MAX || lv % LVBOX.every) return null;
  const big = lv % LVBOX.big === 0, R = big ? LVBOX.large : LVBOX.small;
  const r = { 'ticket:gear': R.tix, 'item:stone': Math.round(lv / 2) + R.stoneAdd };
  if (lv % LVBOX.coll === 0) for (const k of ['ticket:weapon', 'ticket:pal', 'ticket:relic']) r[k] = 1;
  return { give: r, gear: big ? lvBoxGearGrade(lv) : -1 };
}
import { ATTEND, ATTEND_DAYS } from './tables/attend.js';
import { MAIL_KEEP, BACK, MAIL_MAX, MAIL_GIFTS, MAIL_TXT } from './tables/mail.js';
import { TITLE_EACH, titleByName } from './tables/titles.js';
import { treeOf, skillById as kitById, TREE_GATE, kitCost } from './tables/kit.js';   // v727
import * as GR from './gear/gear.js';
import * as GC from './gear/gacha.js';
import * as CL from './grow/collect.js';
import * as RM from './grow/realm.js';
import * as WI from './core/wish.js';   // v634 뜻대로 굴리기
import * as ID from './content/idle.js';
import * as OF from './content/offline.js';
import { OFFLINE_CAP_H, OFFLINE_X } from './tables/economy.js';   // v636 방치 쌓임(rd2)
import { runDungeon, runParty } from './content/dungeon.js';
import { power, stdPower } from './online/power.js';
import { TABLE_VER } from './tables/version.js';
import * as WB from './online/wboss.js';
import * as GD from './online/guild.js';
import * as PV from './online/pvp.js';
import { refPlayer } from './battle/ref.js';
import { PVP, WBOSS, POWER_SLACK, PVP_TIERS, GUILD, TOGETHER } from './tables/online.js';
export const CLEAN = { minPats: 2, goldP: 500, chbStones: 2 };   // v647 무상처
import { JOBS, RANGED, defK, BASE_CRIT, BASE_CRIT_DMG, TAKEN_DOWN_CAP } from './tables/char.js';
import { STAR_SCROLL, RESTORE_TRADE, STAR_MAX, DOWN_FROM } from './tables/star.js';

export const COLLECTS = ['weapon', 'pal', 'relic'];
const DAY = 24 * 3600e3, KST = 9 * 3600e3;
export const dayKey = (ms) => Math.floor((ms + KST) / DAY);
// 주 키: 그 주 월요일의 dayKey
export const weekKey = (ms) => { const d = dayKey(ms); return d - ((d + 3) % 7); };
const GRAID_20_FROM = 20808;   // v660 문파 토벌 두목 20명이 되는 주(2026-12-21 월요일의 dayKey)
// 패스 시즌: 몇째 주((weekKey + 3) / 7)를 4주씩 묶은 번호 · 그 시즌이 끝나는 때(다음 시즌 첫 월요일 한국 시각 자정)
export const passSeason = (ms) => Math.floor((weekKey(ms) + 3) / 7 / PASS.weeks);
export const passEndMs = (season) => ((season + 1) * PASS.weeks * 7 - 3) * DAY - KST;
// 사냥터 두목: 이만큼 잡으면 하나 나온다
export const BOSS_EVERY = 300;
// 스테이지: 칸마다 잡을 수 · 칸 두목 제한 시간 · 옆보기 사냥터 몹 수
export const STAGE_KILLS = 20, STAGE_BOSS_MS = 60000;
// v838 사냥 칸 ↔ 도전 칸 — calm마리 동안 안 쓰러지면 그 칸에서 쓰러진 수를 잊는다
// v841 사냥 칸은 「버틸 수 있는 가장 높은 칸」이 아니라 「꺼 둔 것보다 over배 이상 버는 칸 가운데 가장 앞선 칸」(그런 칸이 없으면 가장 많이 버는 칸) — 전엔 높은 칸에서 더디게 잡느라, 켜 두고 보고 있으면 꺼 둔 것보다 덜 벌 때가 많았다(세이브 여덟에서 0.71~1.22배)
//   한 마리에 걸리는 시간 = 다가가는 goMs + 몹 체력 ÷ 초당 피해 · 아무리 약한 몹도 minMs(세이브 아홉 × 칸마다 3분씩 잰 것에 맞춤)
//   every마리마다 다시 고르되 바로 옆 칸이면 지금 칸에 그대로(왔다 갔다 하지 않게)
export const FARM = { calm: 20, every: 60, goMs: 800, minMs: 950, over: 1.15, stay: 0.95 };
// v838 사냥 꾸러미 — 들판에서 every마리마다 장비 뽑기권 tix장 · 은자 사냥 goldMin분 몫(되풀이하던 두목전이 주던 몫). 내 레벨보다 gap칸 넘게 낮은 칸은 세지 않는다(낮은 칸에서 빨리 모으지 못하게)
export const HUNT_PACK = { every: 80, young: 60, youngLv: 25, tix: 1, goldMin: 1, gap: 10 };   // v841 Lv 25부터 60 → 80마리: 사냥 칸이 잘 잡히는 칸이 되어 한 시간에 1.7배쯤 잡는다 — 한 시간에 들어오는 꾸러미는 전과 비슷하게. Lv 25 전에는 잡는 속도가 비슷해서 60마리 그대로
export const SIDE_ROOM = { n: 18, coolMs: 1000 };
export const STAGE_BOSS_HP_X = 0.5;
// v531 수련동을 옆보기로 — 던전마다 몹 수 · 다시 나오는 빠르기 · 목표(tools/s2sim/play.mjs 봇이 그 레벨에 대부분 깨게)
export const DG_SIDE = {
  gold: { need: 50, keep: 22, coolMs: 400 },           // 은자굴: 90초에 50마리
  gear: { hpX: 1, adds: 4 },                            // 병장고: 두목 하나(+ 졸개) · 120초
  stone: { keep: 12, coolMs: 900, lvUp: -5, eliteW: 1, mobW: 8 },   // 단련동: 몹 몰려옴 · 가끔 정예 · 60초 쓰러지지 않기
  growth: { n: 16 },                                    // 수련장: 16마리 다 잡기 · 90초
};
export const AUTO_RETRY_PW = 50;
export const RETREAT_BACK_MS = 300000;   // v840 도전 칸 몹에게 쓰러져 물러났으면(두목에게 진 것이 아니면) 이만큼 뒤 다시 — 잡아 둔 처치는 남아 있어 몇 번이면 두목 앞에 선다. 전엔 레벨업 · 전투력 +5%까지 기다려 첫날 15분을 두목도 못 보고 서 있었다
export const OVERTIME = { hpP: 150, p: 200 };   // v840 연장전 — 시간이 다 됐을 때 두목 체력이 15% 이하면 제한 시간의 20%만큼 한 번 더(칸 두목 12초 · 장 두목 30초 · 토벌 · 연습 · 던전은 그대로)
export const RETREAT_DEATHS = 3;   // v527 자동 사냥 중 한 칸에서 이만큼 쓰러지면 앞 칸으로 물러난다(다시 나아가기는 더 강해진 뒤)   // 자동 재도전: 진 때보다 전투력 +5%(또는 레벨업)   // 칸 두목은 기준 무인으로 20초 남짓(사냥터 두목의 절반)

export function newGame(job = 'sword', nowMs = 0, seed = 1) {
  return {
    v: 1, created: nowMs, seed,
    hero: newHero(job),
    gear: GR.newGearState(), gacha: GC.newGacha(),
    wallet: { gold: 0, 'ticket:gear': START_PULL_TICKETS, ...Object.fromEntries(COLLECTS.map((s) => [`ticket:${s}`, START_PULLS[s]])), 'ticket:time': 0, 'ticket:exped': 1 },
    colls: Object.fromEntries(COLLECTS.map((s) => [s, CL.newCollect(s)])),
    realm: RM.newRealm(), journey: RM.newJourney(), cosmetics: 0,
    stamina: { daily: ID.newStamina('daily', nowMs), field: ID.newStamina('field', nowMs) },
    exped: { run: null }, sudden: { cur: null, done: 0, failed: 0 }, tower: { best: 0 },
    dungeons: { day: dayKey(nowMs), runs: {} },
    offline: OF.newOffline(),
    q: { guide: {}, daily: {}, weekly: {}, ach: {} }, qDay: dayKey(nowMs), qWeek: weekKey(nowMs),
    gdx: { n: {} },   // v831 장비 도감
    zone: 1, autoZone: true, killsSinceBoss: 0, kills: 0,
    rng: null,
  };
}

const STEP_DAYS = 28;   // v777
export const BAG = { max: 400, keep: 360 };   // v781
const BOSS_HOLD = 30000;   // v765
export class Game {
  constructor(S, nowMs = S.created) {
    this.S = S;
    this.now = nowMs;
    this.rng = new Rng(S.rng || S.seed);
    this.hero = new Hero(S.hero);
    this.hero.kitUnlock();   // v493 옛 세이브도 무공 세트를 받는다
    this.hero.spState();     // 옛 세이브도 스탯 배분 칸을 받는다(0점부터)
    OF.boostPending(S.offline?.pending);   // v829 옛 판이 적어 둔 방치 몫(한 배)은 두 배로 — 그때 「두 배로 받기」를 눌렀으면 받았을 양
    if (!S.gdx) Game.gdxBackfill(S);   // v831 옛 세이브의 장비 도감 — 지금까지 얻은 것을 한 번 되짚어 센다
    this.books = {
      daily: new QuestBook(DAILY_MISSIONS, S.q.daily),
      weekly: new QuestBook(WEEKLY_MISSIONS, S.q.weekly),
      ach: new QuestBook(achievements(), S.q.ach),
    };
    this.feed = [];          // 화면이 꺼내 갈 알림(레벨업 · 획득 · 길잡이 …)
    this.fight = null;
    this.dirtyStats = true;
  }
  // ── 스탯 ──
  sources() {
    const S = this.S, L = S.hero.lv;
    return [
      ...GR.gearSources(S.gear, L),
      ...COLLECTS.flatMap((s) => CL.collectSources(S.colls[s])),
      ...COLLECTS.flatMap((s) => CL.traitSources(S.colls[s])),   // v635 고유 기질(낄 때만)
      ...CL.resoSources(S.colls.relic),   // v639 영물 공명
      ...RM.realmSources(S.realm), ...RM.journeySources(S.journey), ...RM.cosmeticSources(S.cosmetics),
      ...ID.towerSources(S.tower.best),
      ...this.titleSources(),
      ...this.gresSources(),   // v635 연공실
      ...this.mxSources(),   // v636 요괴록
      ...this.gdxSources(),   // v831 장비 도감
    ];
  }
  // 스탯 배분 — 레벨마다 1점. 남은 점수 · 찍기 · 고르게 찍기 · 되돌리기(공짜)
  statPts() { return this.hero.spFree(); }
  statUp(key, n = 1) { const r = this.hero.spUp(key, n); if (r) { this.dirtyStats = true; this.emit('stat', { n: this.hero.spUsed() }); } return r; }
  statAuto() { const r = this.hero.spAuto(); if (r) { this.dirtyStats = true; this.emit('stat', { n: this.hero.spUsed() }); } return r; }
  statReset() { const r = this.hero.spReset(); if (r) { this.dirtyStats = true; const L = this.S.q.loop; if (L?.id === 'stat' && !L.done) L.base = this.hero.spUsed(); } return r; }   // v832 잇는 임무 「스탯 점수 찍기」 — 되돌린 뒤 다시 찍는 첫 점수부터 센다
  // v639 내공 단계 — 스탯 10점마다 1단 · 특수점
  stat2Pts() { return this.hero.sp2Free(); }
  stat2Up(key, n = 1) { const r = this.hero.sp2Up(key, n); if (r) this.dirtyStats = true; return r; }
  stat2Auto() { const r = this.hero.sp2Auto(); if (r) this.dirtyStats = true; return r; }
  // v640 표기값 → 실제 적용값 — 상한 · 기본값 · 곱셈 때문에 창에 보이는 수와 싸움에서 쓰이는 수가 다른 것들(battle/damage.js · side.js와 같은 셈)
  statReal() {
    const f = this.fighter(false), st = f.st, v = (k) => st[k] || 0, L = this.S.hero.lv, k = defK(L);
    const cp = Math.max(0, Math.min(1000, BASE_CRIT + v('crit')));
    const fin = ['final1', 'final2', 'final3', 'final4', 'final5'].reduce((a, n) => a * (1000 + v(n)) / 1000, 1);
    return [
      { k: 'crit', name: '치명 확률', shown: v('crit'), real: cp, cap: 1000, capped: BASE_CRIT + v('crit') > 1000, note: `기본 ${BASE_CRIT / 10}% + 표기 · 100%까지` },
      { k: 'critDmg', name: '치명 한 대', shown: v('critDmg'), real: 1000 + BASE_CRIT_DMG + v('critDmg'), mul: true, note: `평소 피해 × (1 + 기본 ${BASE_CRIT_DMG / 10}% + 표기)` },
      { k: 'def', name: '방어 → 받는 피해', shown: v('def'), flat: true, real: Math.round(1000 * v('def') / (k + v('def'))), neg: true, note: `같은 레벨 적 기준 · 방어 ÷ (방어 + ${k}) · 상대 관통만큼 줄어요` },
      { k: 'takenDownP', name: '받는 피해 감소', shown: v('takenDownP'), real: Math.min(TAKEN_DOWN_CAP, v('takenDownP')), cap: TAKEN_DOWN_CAP, capped: v('takenDownP') > TAKEN_DOWN_CAP, neg: true, note: `${TAKEN_DOWN_CAP / 10}%까지 · 방어 뒤에 한 번 더 곱` },
      { k: 'cdr', name: '무공 쿨 감소', shown: v('cdr'), real: Math.min(CDR_CAP, v('cdr')), cap: CDR_CAP, capped: v('cdr') > CDR_CAP, neg: true, note: `${CDR_CAP / 10}%까지` },
      { k: 'killHeal', name: '처치 회복', shown: v('killHeal'), real: Math.min(KILL_HEAL_CAP, v('killHeal')), cap: KILL_HEAL_CAP, capped: v('killHeal') > KILL_HEAL_CAP, note: `처치마다 최대 체력의 ${KILL_HEAL_CAP / 10}%까지` },
      { k: 'final', name: '최종 피해 합', shown: ['final1', 'final2', 'final3', 'final4', 'final5'].reduce((a, n) => a + v(n), 0), real: Math.round(fin * 1000), mul: true, note: '①~④는 더하지 않고 서로 곱해요' },
    ];
  }
  // v639 영물 공명
  resoState() { const C = this.S.colls.relic; return { on: CL.resoActive(C).map((R) => R.id) }; }
  resoEquip(id) { const C = this.S.colls.relic; if (!CL.resoEquip(C, id)) return false; this.dirtyStats = true; return true; }
  // v537 칭호 수집 효과 — 얻은 칭호 수만큼
  titleSources() { const n = (this.S.titles || []).filter((t) => titleByName(t)).length; return n ? [{ src: 'title', stats: Object.fromEntries(Object.entries(TITLE_EACH).map(([k, v]) => [k, v * n])) }] : []; }
  setTitle(nm) { if (nm && !(this.S.titles || []).includes(nm)) return false; this.S.titleOn = nm || null; return true; }
  // 장착한 동료(등급) — 전투에서 따로 친다(v497)
  palList() { const C = this.S.colls.pal; return C.eq.filter((k) => k !== null && k !== undefined).map((k) => ({ g: CL.kindGrade('pal', k), k })); }
  fighter(bf = true) { return this.traitKit(this.hero.fighter(bf ? [...this.sources(), ...this.bfSources()] : this.sources(), this.palList())); }   // v634 bf: 단약 효과까지(전투 · 벌이) · v635 기질(쿨)
  power(mode = 'pve') { return power(this.fighter(false), mode); }
  // v547 서열에 올리는 한 줄(규칙 s2_players 칸과 같다 — rank.js PROFILE_KEYS) · 이름은 1~12자
  // v549 문파 — 들어간 문파(코드) · 문파 출석 보상(하루 한 번 · 뽑기권 · 은자). 문파 문서는 서버(옛 게임과 같은 문파 — 계정에 하나)
  setGuild(id) { this.S.guildId = id ? String(id).slice(0, 8) : null; return true; }
  // v575 문파 Lv(경험치 500마다) — 출석 뽑기권 +1(2 Lv마다 · 최대 +3)
  static guildLvOf(exp) { return 1 + Math.floor(Math.max(0, exp || 0) / 500); }
  static guildBonus(glv) { return Math.min(3, Math.floor((Math.max(1, glv) - 1) / 2)); }
  guildCheckin(glv = 1) {
    const S = this.S, dk = dayKey(this.now);
    if (!S.guildId || S.gChk === dk) return null;
    S.gChk = dk;
    const gold = Math.round(GUILD_CHECKIN.goldMin * KILLS_PER_MIN * goldPerMob(S.hero.lv)), tix = GUILD_CHECKIN.tix + Game.guildBonus(glv);
    S.wallet.gold += gold; S.wallet['ticket:gear'] = (S.wallet['ticket:gear'] || 0) + tix;
    this.emit('guild');
    return { gold, tix, merit: this.exEarn('merit', EX_EARN.merit.checkin) };
  }
  // v550 문파 토벌 — 이번 주 내 도전 수 · 받은 단계 · 이번 주 두목(장 두목 15명 차례)
  graidState() { const S = this.S, wk = weekKey(this.now), R = (S.graid ??= { week: wk, used: 0, claimed: 0, last: { week: wk - 7, claimed: 0 } }); if (R.week !== wk) Object.assign(R, { last: { week: R.week, claimed: R.claimed || 0 }, week: wk, used: 0, claimed: 0, td: 0 }); return R; }
  // v751 지난주 몫 — 문파원이 일요일 밤에 깬 단계를 월요일에 받는다. 옛 세이브(last 없음)는 받았는지 몰라 받은 것으로 친다
  lastWeekOf(C, zero) { const wk = weekKey(this.now) - 7; if (!C.last) return null; if (C.last.week !== wk) C.last = { week: wk, ...zero }; return C.last; }
  graidClaimed(last = false) { const R = this.graidState(), C = last ? this.lastWeekOf(R, { claimed: 0 }) : R; return C ? C.claimed : Infinity; }
  // v660 문파 토벌 두목 — 2026-12-21 주(weekKey 20808)부터 20명 돌아가며(16~20장 두목도) · 그 전 주는 예전처럼 15명(주 가운데 두목이 바뀌지 않게)
  graidBoss() { const wk = weekKey(this.now); return wk >= GRAID_20_FROM ? 1 + (wk % (CHBOSS.length - 1)) : 1 + (wk % 15); }
  // v555 두목 도감 — 두목마다 깸 · 토벌 별 · 최고 기록 · 손으로 깸 / ★3 수 단계 보상
  //   at: 첫 처치 때(ms · 이 기능 전에 깬 두목은 0) · found: 만났거나 깬 두목 수(도감에 얼굴이 드러난 수)
  dex() {
    const S = this.S, R = S.raid || { star: {}, best: {} };
    const list = CHBOSS.slice(1).map((D, i) => { const ch = i + 1; return { ch, name: D.name, title: D.title, pats: D.pats, seen: this.stage().top >= ch * 10, beat: !!S.chb?.[ch], star: R.star?.[ch] || 0, best: R.best?.[ch] || 0, manual: !!S.chbMan?.[ch], at: S.chbAt?.[ch] || 0 }; });
    const three = list.filter((x) => x.star >= 3).length, got = S.dexGot || 0;
    return { list, three, found: list.filter((x) => x.seen || x.beat).length, got, next: DEX_REW[got] || null, can: !!DEX_REW[got] && three >= DEX_REW[got].n };
  }
  claimDex() {
    const d = this.dex(); if (!d.can) return null;
    const r = d.next; this.S.dexGot = d.got + 1;
    this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + r.tix;
    if (r.title) (this.S.titles ??= []).includes(r.title) || this.S.titles.push(r.title);
    return r;
  }
  // ── v636 요괴록(몹 도감) ── S.mx = { k: { 칸id: 처치 수 }, got: { 칸id: 새긴 별 } } · 칸id = 장 × 10 + 칸(0~5) · 옛 세이브는 처음 볼 때 빈 것으로
  mxSt() { const X = (this.S.mx ??= { k: {}, got: {} }); X.k ??= {}; X.got ??= {}; return X; }
  // 이 싸움에서 잡은 몹을 셀지 — 사냥터(현상 · 돌발 그대로) · 칸 두목전. 장 두목 무대 · 토벌 · 연습 · 던전은 빼고
  mxHunt(F) { const d = F.def; if (d.chb || d.raid || d.practice || this.dg) return null; const ch = chapterOf(d.lv); return ROSTER[ch - 1] ? { ch, base: ch * 10, k: this.mxSt().k } : null; }
  static mxStars(kind, n) { return MX.steps[kind].filter((x) => n >= x).length; }
  // 장마다 여섯 칸 — 이름 · 그림 · 처치 수 · 닿은 별 · 새긴 별 · 다음 별까지 · 만난 장(가장 멀리 간 칸이 그 장에 닿았는지)
  mxList() {
    const X = this.mxSt(), top = this.stage().top;
    return ROSTER.map((_, i) => {
      const ch = i + 1, cells = Array.from({ length: MX.slots }, (_, slot) => {
        const id = ch * 10 + slot, kind = mxKind(slot), n = X.k[id] || 0, star = Game.mxStars(kind, n), got = Math.min(star, X.got[id] || 0), [name, art] = mxEntry(ch, slot);
        return { id, ch, slot, kind, name, art, n, star, got, next: MX.steps[kind][star] || 0 };
      });
      const full = cells.every((c) => c.got >= 3);
      return { ch, seen: top > (ch - 1) * 10 || cells.some((c) => c.n > 0), cells, full, title: mxTitle(ch), stars: cells.reduce((a, c) => a + c.got, 0) };
    });
  }
  // v787 다음 별에 가장 가까운 몹(찬 만큼이 가장 큰 것 · 한 마리라도 잡은 일반 몹 · 정예만) · 그 장에서 사냥할 칸(두목 칸은 빼고 갈 수 있는 가장 먼 칸)
  mxCell(ch) { return Math.max(1, Math.min(this.stage().top, (ch - 1) * 10 + 9)); }
  mxNear() {
    let best = null, bp = 0;
    for (const x of this.mxList()) { if (!x.seen || this.stage().top <= (x.ch - 1) * 10) continue; for (const c of x.cells) { if (!c.n || !c.next || c.kind === 'boss') continue; const prev = c.star ? MX.steps[c.kind][c.star - 1] : 0, p = (c.n - prev) / (c.next - prev); if (p > bp) { bp = p; best = { ...c, p, left: c.next - c.n, cell: this.mxCell(x.ch) }; } } }
    return best;
  }
  mxGotStars() { return Object.values(this.mxSt().got).reduce((a, b) => a + (b || 0), 0); }
  mxCan() { const X = this.mxSt(); let c = 0; for (const [id, n] of Object.entries(X.k)) { const s = Game.mxStars(mxKind(id % 10), n); c += Math.max(0, s - (X.got[id] || 0)); } return c; }
  // 칸 하나의 닿은 별을 모두 새긴다 → 새긴 별 수(없으면 null) · 그 장이 모두 ★3이면 칭호
  mxClaim(id) {
    id = Number(id); const X = this.mxSt(), slot = id % 10, ch = Math.floor(id / 10);
    if (!ROSTER[ch - 1] || slot >= MX.slots) return null;
    const s = Game.mxStars(mxKind(slot), X.k[id] || 0), add = s - (X.got[id] || 0);
    if (add <= 0) return null;
    X.got[id] = s; this.dirtyStats = true;
    let title = null;
    if (Array.from({ length: MX.slots }, (_, k) => X.got[ch * 10 + k] || 0).every((v) => v >= 3)) { const t = mxTitle(ch); if (!(this.S.titles ??= []).includes(t)) { this.S.titles.push(t); title = t; } }
    return { id, ch, slot, add, star: s, title };
  }
  mxClaimAll() { const out = []; for (const id of Object.keys(this.mxSt().k)) { const r = this.mxClaim(id); if (r) out.push(r); } return out; }
  // 새긴 별마다 상시 효과(일반 몹 피해 · 은자 ‰)
  mxSources() { const n = this.mxGotStars(); return n ? [{ src: '요괴록', stats: Object.fromEntries(Object.entries(MX.each).map(([k, v]) => [k, v * n])) }] : []; }
  // ── v831 장비 도감 ── S.gdx = { n: { 칸id: 얻은 수 } } · 칸id = 부위 번호 × 10 + 등급(0~6)
  //   얻을 때마다 센다(뽑기 · 정예 · 상자 — obtain 하나로 모인다) · 분해해도 그대로 · 본품과 上은 같은 칸
  //   별은 얻은 수로 저절로(GDX.steps) — 받기 단추가 없다. 별마다 상시 효과(보스 피해 · 체력 ‰). 칸 70 × 별 다섯이 끝이라 세이브를 고쳐도 효과는 거기까지
  gdxSt() { let X = this.S.gdx; if (!X || typeof X !== 'object' || Array.isArray(X)) X = this.S.gdx = { n: {} }; if (!X.n || typeof X.n !== 'object') X.n = {}; return X; }
  static gdxId(it) { const i = SLOTS.indexOf(it?.slot); return i < 0 || !Number.isInteger(it.g) || it.g < 0 || it.g >= GRADES.length ? -1 : i * 10 + it.g; }
  static gdxN(v) { v = Math.floor(Number(v)); return v > 0 ? v : 0; }
  static gdxStars(n) { let s = 0; for (const x of GDX.steps) if (n >= x) s++; return s; }   // 스탯을 셀 때마다 70번 불린다 → 배열을 새로 만들지 않는다
  // 옛 세이브(이 기능 전) — 한 번만: 뽑기 횟수를 뽑기 단계별 확률로 나눈 기댓값(내림 · 정예가 떨군 셋도 같은 비율로) · 지금 가진 것은 적어도 그 수만큼
  //   단계 l에서 뽑은 수 = 그 단계의 뽑기 경험치(gachaExpNeed) · 지금 단계는 남은 몫. 주사위를 굴리지 않는다(같은 세이브 → 같은 수)
  static gdxBackfill(S) {
    const X = (S.gdx = { n: {} }), GA = S.gacha || {}, pulls = Game.gdxN(GA.pulls), lv = Math.max(1, Math.min(GACHA_LV_MAX, Game.gdxN(GA.lv))), exp = GRADES.map(() => 0);
    if (pulls > 0) {
      // 정예 처치 수(S.eliteN)는 v771부터 적었다 — 그 전 몫은 「뽑기 열 번에 한 마리」에서 아직 안 잡은 것(대기)을 빼고
      const elite = Math.max(Game.gdxN(S.eliteN), Math.floor(pulls / ELITE_EVERY) - Game.gdxN(GA.eliteQ)), f = 1 + 3 * elite / pulls;
      let left = pulls;
      for (let l = 1; l <= lv && left > 0; l++) { const n = l < lv ? Math.min(left, gachaExpNeed(l)) : left; left -= n; gachaWeights(l).forEach((w, g) => { exp[g] += n * f * w / 1000; }); }
      SLOTS.forEach((_, i) => exp.forEach((e, g) => { const c = Math.floor(e / SLOTS.length); if (c > 0) X.n[i * 10 + g] = c; }));
    }
    const own = {};
    for (const it of [...Object.values(S.gear?.eq || {}), ...(S.gear?.bag || [])]) { const id = Game.gdxId(it); if (id >= 0) own[id] = (own[id] || 0) + 1; }
    for (const [id, c] of Object.entries(own)) if (c > (X.n[id] || 0)) X.n[id] = c;
    return X;
  }
  // 얻은 것을 센다 → 새로 붙은 별 수(있으면 스탯을 다시 세고 알림 하나)
  gdxCount(items) {
    const X = this.gdxSt(); let add = 0;
    for (const it of items) { const id = Game.gdxId(it); if (id < 0) continue; const n = Game.gdxN(X.n[id]); X.n[id] = n + 1; add += Game.gdxStars(n + 1) - Game.gdxStars(n); }
    if (add > 0) { this.dirtyStats = true; this.feed.push({ k: 'gdx', add, stars: this.gdxStarSum() }); }
    return add;
  }
  gdxStarSum() { const X = this.gdxSt(); let s = 0; for (let i = 0; i < SLOTS.length; i++) for (let g = 0; g < GRADES.length; g++) s += Game.gdxStars(Game.gdxN(X.n[i * 10 + g])); return s; }
  // 등급마다 열 칸 — 얻은 수 · 별 · 다음 별까지
  gdxList() {
    const X = this.gdxSt();
    return GRADES.map((name, g) => {
      const cells = SLOTS.map((slot, i) => { const id = i * 10 + g, n = Game.gdxN(X.n[id]), star = Game.gdxStars(n); return { id, slot, g, n, star, next: GDX.steps[star] || 0 }; });
      return { g, name, cells, seen: cells.some((c) => c.n > 0), stars: cells.reduce((a, c) => a + c.star, 0), full: cells.every((c) => c.star >= GDX.steps.length) };
    });
  }
  // 다음 별에 가장 가까운 칸(하나라도 얻은 칸 · 찬 만큼이 가장 큰 것 · 같으면 높은 등급)
  gdxNear() {
    let best = null, bp = -1;
    for (const row of this.gdxList()) for (const c of row.cells) { if (!c.n || !c.next) continue; const prev = GDX.steps[c.star - 1] || 0, p = (c.n - prev) / (c.next - prev); if (p >= bp) { bp = p; best = { ...c, p, left: c.next - c.n }; } }
    return best;
  }
  gdxSources() { const n = this.gdxStarSum(); return n ? [{ src: '장비 도감', stats: Object.fromEntries(Object.entries(GDX.each).map(([k, v]) => [k, v * n])) }] : []; }
  // v553 대결 주간 최고 — 점수가 바뀔 때마다 이번 주 최고를 적어 두고, 주가 바뀌면 지난주 것으로 넘긴다
  pvpMark() {
    const P = (this.S.pvp ??= { score: PVP.start, day: '', used: 0, log: [] }), wk = weekKey(this.now);
    if (P.wk !== wk) { if (P.wk != null && P.wkBest != null) { this.mailPvp(P); P.lastWk = P.wk; P.lastBest = P.wkBest; } P.wk = wk; P.wkBest = P.score; }
    P.wkBest = Math.max(P.wkBest, P.score);
  }
  pvpWeekReward() {
    const P = this.S.pvp; this.pvpMark();
    if (!P || P.lastWk == null || P.lastGot === P.lastWk) return null;
    return { ...this.pvpTierRew(P.lastBest), wk: P.lastWk, best: P.lastBest, fame: EX_EARN.fame.week[Math.max(0, PVP_TIERS.filter((t) => P.lastBest >= t.min).length - 1)] || 0 };
  }
  pvpTierRew(best) { const ti = Math.max(0, PVP_TIERS.filter((t) => best >= t.min).length - 1); return { tier: PVP_TIERS[ti].name, tix: WEEK_REW.pvp[ti] }; }
  claimPvpWeek() {
    const r = this.pvpWeekReward(); if (!r) return null;
    this.S.pvp.lastGot = r.wk; this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + r.tix; this.exEarn('fame', r.fame);
    return r;
  }
  // v576 공동 토벌 보상 — 이번 주 합(서버) · 단계마다 한 번
  wbComSt() { const S = this.S, wk = weekKey(this.now), C = (S.wbCom ??= { wk, got: 0, last: { week: wk - 7, got: 0 } }); if (C.wk !== wk) Object.assign(C, { last: { week: C.wk, got: C.got || 0 }, wk, got: 0 }); return C; }
  wbCommunityClaim(total, last = false) {
    const S = this.S, C0 = this.wbComSt(), C = last ? this.lastWeekOf(C0, { got: 0 }) : C0; if (!C) return null;
    const reach = WB_COMMUNITY.filter((x) => total >= x.at).length; if (reach <= C.got) return null;
    const tix = WB_COMMUNITY.slice(C.got, reach).reduce((a, x) => a + x.tix, 0), got0 = C.got; C.got = reach;
    S.wallet['ticket:gear'] = (S.wallet['ticket:gear'] || 0) + tix;
    return { n: reach, tix, blood: this.exEarn('blood', (reach - got0) * EX_EARN.blood.community) };
  }
  wbCommunityGot(last = false) { const C0 = this.wbComSt(), C = last ? this.lastWeekOf(C0, { got: 0 }) : C0; return C ? C.got : Infinity; }
  // 지난주 월드보스 순위(서버가 센 것) → 뽑기권 · 그 주에 한 번
  wbRankReward(rank) { return rank > 0 ? WEEK_REW.wb.find(([n]) => rank <= n)[1] : 0; }
  claimWbWeek(wk, rank) {
    const S = this.S, got = (S.wbGot ??= {});
    if (!(rank > 0) || got[wk]) return null;
    const tix = this.wbRankReward(rank); got[wk] = rank;
    for (const k of Object.keys(got)) if (Object.keys(got).length > 8 && k !== String(wk)) delete got[k];   // 오래된 것 정리
    S.wallet['ticket:gear'] = (S.wallet['ticket:gear'] || 0) + tix;
    return { wk, rank, tix, blood: this.exEarn('blood', this.exWbRank(rank)) };
  }
  // v552 문파 수련 — 이번 주 내 점수(날마다 끝낸 오늘 할 일 개수의 합) · 목표를 채운 주에 보상 한 번
  gtrainState() { const S = this.S, wk = weekKey(this.now), T = (S.gtrain ??= { week: wk, days: {}, got: false, last: { week: wk - 7, got: false } }); if (T.week !== wk) Object.assign(T, { last: { week: T.week, got: !!T.got }, week: wk, days: {}, got: false }); return T; }
  gtrainGot(last = false) { const T = this.gtrainState(), C = last ? this.lastWeekOf(T, { got: false }) : T; return C ? !!C.got : true; }
  gtrainPts() {
    const T = this.gtrainState(), dk = dayKey(this.now), n = this.today().filter((x) => x.id !== 'guild' && x.open && x.done).length;
    T.days[dk] = Math.max(T.days[dk] || 0, n);
    return Object.values(T.days).reduce((a, b) => a + b, 0);
  }
  gtrainClaim(total, members, last = false) {
    const T0 = this.gtrainState(), T = last ? this.lastWeekOf(T0, { got: false }) : T0;
    if (!T || !this.S.guildId || T.got || total < GTRAIN.perMember * Math.max(1, members)) return null;
    T.got = true;
    const gold = Math.round(GTRAIN.rew.goldMin * KILLS_PER_MIN * goldPerMob(this.S.hero.lv)), tix = GTRAIN.rew.tix;
    this.S.wallet.gold += gold; this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + tix;
    return { gold, tix, merit: this.exEarn('merit', EX_EARN.merit.gtrain) };
  }
  // 문파 피해 합(서버) → 단계 · 받은 것보다 높은 단계마다 보상
  graidClaim(total, lv, last = false) {
    if (!this.S.guildId) return null;
    const R0 = this.graidState(), R = last ? this.lastWeekOf(R0, { claimed: 0 }) : R0; if (!R) return null;
    const ph = GD.raidPhase(Math.max(0, total || 0), graidHp0(lv)).phase, n = ph - R.claimed;
    if (n <= 0) return null;
    R.claimed = ph;
    const gold = Math.round(n * GRAID.rew.goldMin * KILLS_PER_MIN * goldPerMob(this.S.hero.lv)), tix = n * GRAID.rew.tix;
    this.S.wallet.gold += gold; this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + tix;
    return { n, phase: ph, gold, tix, merit: this.exEarn('merit', n * EX_EARN.merit.graidPhase) };
  }
  // ── v635 연공실 · 품앗이 · 겨루기(문파 문서는 서버 — 여기는 내 몫 · 받은 레벨 · 보상) ──
  //   S.gres { gid, lv{} } 서버에서 받은 연구 레벨(그 문파에 있을 때만 붙는다) · S.ghelp { req, day, gave } · S.gwar { week, help, don, got }
  gresSt() { return (this.S.gres ??= { gid: null, lv: {}, day: -1, don: 0 }); }
  gresSet(gid, lv) {
    const R = this.gresSt(), clean = Object.fromEntries(GD.GRES.map((r) => [r.k, Math.max(0, Math.min(GUILD.research.maxLv, (lv?.[r.k] | 0)))]));
    if (R.gid === gid && GD.GRES.every((r) => (R.lv[r.k] | 0) === clean[r.k])) return false;
    R.gid = gid || null; R.lv = clean; this.dirtyStats = true; return true;
  }
  gresOn() { const R = this.S.gres; return R && R.gid && R.gid === this.S.guildId ? R.lv : {}; }
  gresSources() { const { st } = GD.resStats(this.gresOn()); return Object.keys(st).length ? [{ src: 'guild', stats: st }] : []; }
  gresIdle() { return GD.resStats(this.gresOn()).idle; }
  gresCost() { return Math.round(GD.GRES_GOLD_MIN * KILLS_PER_MIN * goldPerMob(this.S.hero.lv)); }
  gresLeft() { const R = this.gresSt(), d = dayKey(this.now); return R.day === d ? Math.max(0, GD.GRES_DAY - R.don) : GD.GRES_DAY; }
  // 바치기 — 은자를 내고 오늘 횟수 하나 · 겨루기 점수(서버 막대는 화면이 올린다 · 실패하면 gresRefund)
  gresPay() {
    const R = this.gresSt(), d = dayKey(this.now), cost = this.gresCost();
    if (!this.S.guildId || this.gresLeft() <= 0 || (this.S.wallet.gold || 0) < cost) return null;
    if (R.day !== d) { R.day = d; R.don = 0; }
    R.don++; this.S.wallet.gold -= cost; this.gwarSt().don++;
    return { gold: cost, left: this.gresLeft() };
  }
  gresRefund(r) { if (!r) return; const R = this.gresSt(); R.don = Math.max(0, R.don - 1); this.S.wallet.gold += r.gold; const W = this.gwarSt(); W.don = Math.max(0, W.don - 1); }
  // 품앗이 — 당길 수 있는 내 대기(시간 티켓과 같은 다섯 칸)
  static HELP_KINDS = [['realm', '경지 대기'], ['mastery', '마스터리 배우기'], ['tree', '무공 강화 배우기'], ['gacha', '뽑기 레벨 대기'], ['exped', '원정']];
  helpTimer(k) { const S = this.S; return { realm: S.realm.wait, mastery: S.hero.mastery.learning, tree: S.hero.kit?.learning, gacha: S.gacha.wait, exped: S.exped.run }[k] || null; }
  helpable() { return Game.HELP_KINDS.map(([k, name]) => { const T = this.helpTimer(k); return T && T.endMs > this.now + 60000 ? { k, name, left: T.endMs - this.now } : null; }).filter(Boolean); }
  ghelpSt() { const H = (this.S.ghelp ??= { req: null, day: -1, gave: 0 }), d = dayKey(this.now); if (H.day !== d) { H.day = d; H.gave = 0; } return H; }
  // 지금 걸린 내 요청(대기가 끝났거나 바뀌었으면 치운다)
  helpReq() {
    const H = this.ghelpSt(), q = H.req; if (!q) return null;
    const T = this.helpTimer(q.k);
    if (!T || T.endMs <= this.now || T.endMs > q.end0 - q.cut || q.gid !== this.S.guildId) { H.req = null; return null; }
    return q;
  }
  helpAsk(k) {
    const H = this.ghelpSt(), T = this.helpTimer(k);
    if (!this.S.guildId || this.helpReq() || !T || T.endMs <= this.now + 60000) return null;
    H.req = { id: `${k}${Math.floor(this.now / 1000).toString(36)}`, k, gid: this.S.guildId, end0: T.endMs, at: this.now, cut: 0 };
    return H.req;
  }
  // 서버가 센 당김 합(ms) → 내 대기에 아직 안 넣은 만큼만 넣는다(한 요청 최대 = 도움 10번 × 3분 또는 남은 시간 1%)
  helpSync(cutMs) {
    const q = this.helpReq(); if (!q) return 0;
    const cap = GUILD.help.maxHelps * Math.max(GUILD.help.minMs, Math.round(((q.end0 - q.at) * GUILD.help.perHelpP) / 1000));
    const d = Math.min(Math.max(0, Math.floor(Number(cutMs) || 0)), cap) - q.cut; if (d <= 0) return 0;
    this.helpTimer(q.k).endMs -= d; q.cut += d;
    return d;
  }
  helpGiveLeft() { return Math.max(0, GUILD.help.perDayGive - this.ghelpSt().gave); }
  // 남을 도왔다(서버가 받아 줬을 때) — 은자 조금 · 겨루기 점수
  helpGave() {
    const H = this.ghelpSt(); if (!this.S.guildId || H.gave >= GUILD.help.perDayGive) return null;
    H.gave++; this.gwarSt().help++;
    const gold = Math.round(GHELP_GOLD_MIN * KILLS_PER_MIN * goldPerMob(this.S.hero.lv)); this.S.wallet.gold += gold;
    return { gold, left: this.helpGiveLeft() };
  }
  // 겨루기 — 이번 주 내 점수(수련 · 토벌 도전 · 돕기 · 바치기) · 지난주 판 보상(그 주에 점수를 낸 사람만 · 한 번)
  gwarSt() { const S = this.S, wk = weekKey(this.now), W = (S.gwar ??= { week: wk, help: 0, don: 0, got: '' }); if (W.week !== wk) Object.assign(W, { week: wk, help: 0, don: 0 }); return W; }
  gwarPts() { const W = this.gwarSt(), X = GD.GWAR; return this.gtrainPts() * X.train + this.graidState().used * X.raid + W.help * X.help + W.don * X.don; }
  gwarClaim(last, uid) {
    const W = this.gwarSt();
    if (!this.S.guildId || !last || !GD.GWAR.rew[last.res] || !(last.pts?.[uid] > 0) || W.got === last.week) return null;
    W.got = last.week;
    const R = GD.GWAR.rew[last.res], gold = Math.round(R.goldMin * KILLS_PER_MIN * goldPerMob(this.S.hero.lv));
    this.S.wallet.gold += gold; this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + R.tix;
    return { res: last.res, tix: R.tix, gold };
  }
  // v641 칠파 회전 — 지난주 순위 보상(그 주에 점수를 낸 사람 · 한 번)
  gleagueClaim(last, uid) {
    const W = this.gwarSt(), gid = this.S.guildId;
    if (!gid || !last || !last.week || !(last.pts?.[uid] > 0) || W.lgot === last.week) return null;
    const T = GD.leagueTable(gid, last.week, last.n || 1, last.us, 1), R = GD.GLEAGUE.rew[T.rank - 1]; if (!R) return null;
    W.lgot = last.week; this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + R.tix;
    return { rank: T.rank, tix: R.tix, merit: this.exEarn('merit', R.merit) };
  }
  // v642 전직 갈래 — 3차 전직부터 둘 가운데 하나 · 첫 고르기 공짜 · 바꾸기는 은자(사냥 30분 몫)
  pathState() { const H = this.S.hero, cur = H.adv >= PATH_ADV ? pathOf(H.job, H.path) : null; return { open: H.adv >= PATH_ADV, cur: cur?.id || null, list: JOB_PATH[H.job] || [], cost: cur ? Math.round(PATH_SWAP_MIN * KILLS_PER_MIN * goldPerMob(H.lv)) : 0 }; }
  pathPick(id) {
    const H = this.S.hero, P = this.pathState(), to = pathOf(H.job, id);
    if (!P.open || !to || P.cur === id || this.bossFight) return null;
    if (P.cost > (this.S.wallet.gold || 0)) return null;
    this.S.wallet.gold -= P.cost; H.path = id; this.dirtyStats = true;
    return { id, name: to.name, cost: P.cost };
  }
  // v641 지킬 옵션 — 켜면 그 부옵션이 붙은 장비는 자동 · 일괄 분해에서 빠진다
  gearKeepSub(k) { const G = this.S.gear, L = (G.keepSub ??= []), i = L.indexOf(k); if (i >= 0) L.splice(i, 1); else if (SUB_POOL.some((s) => s.k === k)) L.push(k); else return null; return L.includes(k); }
  setNick(name) { const n = String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 12); if (!n) return false; this.S.nick = n; return true; }
  rankProfile() {
    const S = this.S, f = this.fighter(false);
    return { season: 's2', nickname: S.nick || '무인', lv: S.hero.lv, job: String(S.hero.job).slice(0, 16), power: Math.round(power(f, 'pve')), pvpPower: Math.round(power(f, 'pvp')),
      ...(S.guildId ? { guildId: S.guildId } : {}), pvpScore: Math.max(0, Math.min(99999, Math.round(S.pvp?.score ?? 1000))), wbScore: Math.max(0, Math.round(S.wb?.week === S.qWeek ? S.wb.total || 0 : 0)), stage: Math.max(1, Math.min(STAGE_END, Math.floor(this.stage().top || 1))), tv: String(TABLE_VER).slice(0, 16), signed: true };   // v819 stage: 가장 멀리 간 칸
  }
  // ── 사건 → 미션 · 길잡이 · 업적 ──
  emit(ev, v = {}) {
    const S = this.S;
    for (const [k, b] of Object.entries(this.books)) { const fin = b.on(ev, v); if (k === 'ach') for (const id of fin) this.feed.push({ k: 'ach', id }); }   // v538 업적 달성 알림
    const cur = guideCurrent(S.q.guide);
    if (cur) { const fin = new QuestBook([cur], S.q.guide).on(ev, { lv: S.hero.lv, job: S.hero.adv, ...v }); if (fin.length) this.feed.push({ k: 'guide', id: cur.id }); }
    this.loopOn(ev, v, cur); if (ev !== 'kill') this.loopSync(cur);   // v827 잇는 임무 — 세고, 재화를 쓴 뒤 못 하게 된 임무는 바꾼다(처치는 잦아서 뺀다 · 1분마다는 achSync가)
    // 강호 패스 점수 — 수련동 깨기 · 스테이지 두목 · 월드보스 · 대결(임무 받기 · 출석 · 동행 토벌은 그 자리에서 바로 — login은 날이 바뀔 때도 와서 출석과 겹친다)
    const pp = ev === 'dungeon' ? (v.kind ? PASS_PTS.dungeon : v.stage ? PASS_PTS.stage : 0) : ev === 'wboss' ? PASS_PTS.wboss : ev === 'pvp' ? PASS_PTS.duel : 0;
    if (pp) this.passAdd(pp);
    this.festOn(ev, v);   // v636 축제 임무
  }
  claimGuide() {
    const cur = guideCurrent(this.S.q.guide);
    if (!cur || !this.S.q.guide[cur.id]?.done) return null;
    this.S.q.guide[cur.id].got = true;
    // 길잡이는 은자 · 물건만(경험치는 사냥이 정한다 — 첫 30분 Lv15, 곡선 J1)
    this.S.wallet.gold += Math.round(cur.huntMin * KILLS_PER_MIN * goldPerMob(this.S.hero.lv));
    if (cur.items) gain(this.S.wallet, Object.entries(cur.items).map(([k, n]) => ({ k, n })));
    // 다음 단계가 지금 상태로 이미 끝나 있으면(레벨 등) 바로 끝남 표시
    this.emit('level', { lv: this.S.hero.lv });
    this.achSync();
    return cur;
  }
  // v612 상태로 정해지는 업적 · 길잡이(스탯 · 기연 · 모음 · 동행 · 패스 · 오늘 덤) — 지금 값을 사건으로 실어 보낸다(분마다 · 길잡이 받을 때). 옛 세이브도 이미 한 만큼 바로 오른다
  collKinds() { return COLLECTS.reduce((a, s) => a + Object.keys(this.S.colls[s]?.own || {}).length, 0); }
  passTier() { return Math.min(PASS.tiers, Math.floor(this.passSt().pts / PASS.need)); }
  // v696 길잡이 — 그 순간의 사건만 보면 이미 지나온 단계는 다시 일어나지 않아 영영 막힌다(2차 전직 뒤의 「1차 전직」 · 끝까지 올린 경지). 한 번 더 하면 되는 것(강화 · 성혼 …)은 그대로 둔다 — 미리 끝내 주면 첫날 성장이 빨라진다
  //   v766 경지는 다르다 — 높을수록 한 단이 비싸 85단이면 사냥 28시간치 은자를 모아야 「한 번 더」가 된다. 20단이면 이미 익힌 것으로 본다(첫날 200분에 7단이라 새 판 속도는 그대로)
  // ── v827 잇는 임무 ── 길잡이가 기다리는 단계(레벨 · 수집 · 비웠다 돌아오기)에 머무는 동안과 다 끝낸 뒤, 한 줄씩 끝없이 이어진다
  //   S.q.loop = { n: 받은 수, id: 지금 임무, p: 진행, done, base(스탯: 낼 때 찍혀 있던 점수), day · dn(오늘 뽑기권을 받은 수) }
  loopActive(cur = guideCurrent(this.S.q.guide)) {
    if (!cur) return true;
    return GUIDE_WAIT_EV.includes(cur.ev) && !this.S.q.guide[cur.id]?.done && GUIDE.indexOf(cur) >= GUIDE.findIndex((q) => q.id === LOOP_FROM);
  }
  // 지금 할 수 있나(left = 남은 횟수) — 못 하는 임무는 내지 않고, 낸 뒤 못 하게 되면 다음 것으로 바꾼다
  loopCan(id, left = LOOP[id].need) {
    const S = this.S, W = S.wallet;
    if (id === 'gacha') return (W['ticket:gear'] || 0) >= left;
    if (id === 'stage') return this.stage().idx < STAGE_END && this.autoReady();   // 방금 진 칸 · 물러난 칸이면 더 강해진 뒤에
    if (id === 'enh') return SLOTS.some((s) => S.gear.slots[s].enh < enhMax(S.hero.lv) && canPay(W, enhCost(S.gear.slots[s].enh, S.hero.lv)));
    if (id === 'realm') return S.realm.lv < REALM_MAX && canPay(W, realmCost(S.realm.lv, goldPerMob(S.hero.lv)));
    if (id === 'stat') return this.hero.spCan();
    return true;   // 사냥은 늘 된다
  }
  // 다음 임무 — 돌림 차례에서 할 수 있는 첫 것(skip = 방금 한 것 · 못 하게 된 것). 다 안 되면 사냥
  loopPick(skip = '') {
    const L = (this.S.q.loop ??= { n: 0, id: '', p: 0, done: false, day: '', dn: 0 }), N = LOOP_ORDER.length;
    let id = 'kill';
    for (let k = 0; k < N; k++) { const c = LOOP_ORDER[(L.n + k) % N]; if (c !== skip && this.loopCan(c)) { id = c; break; } }
    L.id = id; L.p = 0; L.done = false; L.base = id === 'stat' ? this.hero.spUsed() : 0;
    return L;
  }
  loopSync(cur) {
    if (!this.loopActive(cur)) return;
    const L = this.S.q.loop;
    if (!L?.id) this.loopPick();
    else if (!L.done && !this.loopCan(L.id, LOOP[L.id].need - L.p)) this.loopPick(L.id);
  }
  loopOn(ev, v, cur) {
    const L = this.S.q.loop;
    if (!L?.id || L.done) return;
    const d = LOOP[L.id];
    if (d.ev !== ev || !this.loopActive(cur)) return;
    // 길잡이 맞추기(achSync)가 1분마다 보내는 stat은 지금 값일 뿐 — 낼 때보다 늘었을 때만 센다
    const add = L.id === 'kill' || L.id === 'gacha' ? v.n || 0 : L.id === 'stage' ? (v.stage ? 1 : 0) : L.id === 'stat' ? ((v.n || 0) > (L.base || 0) ? 1 : 0) : 1;
    if (!add) return;
    L.p = Math.min(d.need, L.p + add);
    if (L.p >= d.need) { L.done = true; this.feed.push({ k: 'loop', id: L.id }); }
  }
  loopGold() { return Math.round(LOOP_REW.huntMin * KILLS_PER_MIN * goldPerMob(this.S.hero.lv)); }
  claimLoop() {
    const L = this.S.q.loop;
    if (!L?.done) return null;
    const dk = String(dayKey(this.now)); if (L.day !== dk) { L.day = dk; L.dn = 0; }
    const gold = this.loopGold(), tix = L.dn < LOOP_REW.tixDay ? 1 : 0, id = L.id;
    this.S.wallet.gold += gold;
    if (tix) { this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + tix; L.dn++; }
    L.n++; this.loopPick(id);
    return { id, gold, tix, n: L.n };
  }
  loopState() {
    const L = this.S.q.loop, on = this.loopActive(), d = L?.id ? LOOP[L.id] : null;
    return { on, id: L?.id || '', p: L?.p || 0, need: d?.need || 0, done: !!L?.done, n: L?.n || 0, go: d?.go || '', gold: this.loopGold(),
      tixLeft: Math.max(0, LOOP_REW.tixDay - (L && L.day === String(dayKey(this.now)) ? L.dn : 0)), tixDay: LOOP_REW.tixDay };
  }
  guideHave(id) {
    // v771 뽑으면 바로 끼워지는데 그때 길잡이는 아직 「뽑기」라 끼기 · 정예가 안 세졌다(낄 것 · 잡을 것이 없어 멈춤)
    if (id === 'g4') return (this.S.gacha.pulls || 0) >= 10; if (id === 'g3') return Object.values(this.S.gear.eq).some(Boolean); if (id === 'g5') return (this.S.eliteN || 0) > 0;
    return id === 'g9' ? this.S.hero.adv >= 1 : id === 'g18' ? this.S.realm.lv >= 20 : id === 'g15' ? this.S.offline.weekUsedMs > 0 && !this.S.offline.pending : false;   // v753
  }
  // v698 길잡이가 오기 전에 뽑은 것도 센다 — 시작 뽑기권(동료 30 · 병기 20 · 영물 10)을 먼저 써 버리면 열 장을 새로 모을 때까지 하루 넘게 막혔다. 옛 세이브는 가진 장수 · 천장으로 적어도 이만큼
  collPulled(sys) { const C = this.S.colls[sys]; return C ? Math.max(C.tot || 0, C.pity || 0, Object.values(C.own || {}).reduce((a, o) => a + (o.n || 0), 0)) : 0; }
  achSync() {
    const cg = guideCurrent(this.S.q.guide), cs = cg && (this.S.q.guide[cg.id] ??= { p: 0, done: false, got: false });
    if (cg?.ev === 'pull' && !cs.done) { cs.p = Math.max(cs.p, Math.min(cg.need, this.collPulled(COLLECTS[+cg.cond.slice(-1) - 1]))); if (cs.p >= cg.need) { cs.done = true; this.feed.push({ k: 'guide', id: cg.id }); } }   // v698
    if (cg && !cs.done && this.guideHave(cg.id)) { cs.p = cg.need; cs.done = true; this.feed.push({ k: 'guide', id: cg.id }); }
    // v767 목표가 낮아진 업적 — 이미 넘은 만큼은 바로 끝(강화를 다 한 사람은 사건이 다시 오지 않는다)
    for (const [id, d] of this.books.ach.defs) if (d.ev === 'enhance') { const q = this.books.ach.st[id]; if (q && !q.done && q.p >= d.need) { q.p = d.need; q.done = true; this.feed.push({ k: 'ach', id }); } }
    this.emit('stat', { n: this.hero.spUsed() });
    this.emit('fate', { n: this.fate().n });
    this.emit('coll', { n: this.collKinds() });
    this.emit('party', { n: this.partyRec().best });
    this.emit('pass', { n: this.passTier(), got: this.passSt().got.length });
    this.emit('shop', { n: 0, free: this.shopFreeCan() ? 0 : 1 });
    this.emit('reach', { n: this.stage().top || 1 });   // v661
    this.emit('tr', { n: this.S.hero.tr | 0 }); this.emit('tower', { n: this.towerSt().best | 0 });   // v662
    this.emit('journey', { n: this.S.journey.step | 0 });   // v666
    this.loopSync();   // v827
  }
  // 최고형 업적의 지금 값(업적 창 진행 막대)
  achBest(ev) {
    return ev === 'combo' ? this.S.comboBest || 0 : ev === 'stat' ? this.hero.spUsed() : ev === 'fate' ? this.fate().n : ev === 'coll' ? this.collKinds()
      : ev === 'party' ? this.partyRec().best : ev === 'pass' ? this.passTier() : ev === 'reach' ? this.stage().top || 1 : ev === 'tr' ? this.S.hero.tr | 0 : ev === 'tower' ? this.towerSt().best | 0 : ev === 'journey' ? this.S.journey.step | 0 : 0;
  }
  claimMission(book, id) {
    const B = this.books[book], d = B.defs.get(id);
    if (!d || !B.st[id]?.done || B.st[id]?.got) return false;
    const r = this.missionRew(book, id);   // v635 우편(놓친 임무)도 같은 셈
    B.claim(id);
    this.addExp(r.exp); this.S.wallet.gold += r.gold;
    if (d.items) gain(this.S.wallet, Object.entries(d.items).map(([k, n]) => ({ k, n })));
    if (book === 'daily' || book === 'weekly') this.passAdd(PASS_PTS[book]);   // 강호 패스 점수
    return true;
  }
  // 「사냥 n분 상당」 보상 → 그 레벨 사냥 벌이(경험치 + 은자)
  giveHuntMin(min) { const r = this.huntRew(min); this.addExp(r.exp); this.S.wallet.gold += r.gold; }
  huntRew(min) { const L = this.S.hero.lv, kills = min * KILLS_PER_MIN; return { exp: Math.round(kills * mobExp(L)), gold: this.goldUp(kills * goldPerMob(L)) }; }
  // v760 「은자 획득 %」를 사냥 몫에 — 경험치 %는 늘 붙었는데 은자 %는 방치 · 원정 · 시간 티켓 · 임무에서 빠져 있었다. 잠깐 켜지는 것(단약 · 함께)은 빼고 — 모아 두었다 켜고 받지 않게
  goldUp(n) { const o = this.bfOff; this.bfOff = true; try { return Math.round(n * (1000 + (this.fighter().st.goldP || 0)) / 1000); } finally { this.bfOff = o; } }
  // v635 임무 하나의 보상(지금 레벨 · 주지 않고 셈만) → { exp, gold, ...items } · 경험치는 addExp 앞 값(받을 때 경험치 %가 붙는다)
  missionRew(book, id) { const d = this.books[book]?.defs.get(id); return d ? { ...this.huntRew(d.huntMin), ...(d.items || {}) } : {}; }
  addExp(n) {
    const before = this.S.hero.lv;
    const st = this.fighter().st;
    this.hero.addExp(Math.round(n * (1000 + (st.expP || 0)) / 1000));
    if (this.hero.trUps) { this.hero.trUps = 0; this.dirtyStats = true; this.feed.push({ k: 'tr', tr: this.S.hero.tr }); this.emit('tr', { n: this.S.hero.tr | 0 }); }   // v648 초월 · v662 업적
    if (this.S.hero.autoPts) this.hero.autoSpend();
    if (this.S.hero.lv > before) {
      this.feed.push({ k: 'level', lv: this.S.hero.lv });
      this.emit('level', { lv: this.S.hero.lv });
      this.dirtyStats = true;
    }
  }
  // ── 사냥(옆보기 · 스테이지) ──
  // 지역(장) 20 × 스테이지 10 = 200칸(v655 — 151칸부터는 몹 Lv 150 × 칸마다 배수 · progress.js DEEP). 칸 번호 = 몹 레벨. 칸마다 STAGE_KILLS마리 잡으면 「도전」 → 칸 두목을 시간 안에 잡으면 다음 칸
  stage() { return (this.S.stage ??= { idx: 1, kills: 0, top: 1, auto: true, failIdx: 0 }); }
  //   v819 200칸 뒤는 끝없는 길 — 장 두목 없이 칸 두목만 · STAGE_END까지
  zoneLv() { return Math.max(1, Math.min(STAGE_END, this.stage().idx)); }
  room() {
    const L = this.zoneLv();
    return { lv: L, map: makeSideMap(1000 + L), fams: {
      a: { mobs: [{ lv: L, kind: 'mob', w: 1 }], keep: SIDE_ROOM.n, coolMs: SIDE_ROOM.coolMs },
      e: { mobs: [{ lv: L, kind: 'elite', w: 1 }], keep: 0, coolMs: 500 },
      b: { mobs: [{ lv: L, kind: 'boss', w: 1 }], keep: 0, coolMs: 500 },
    } };
  }
  ensureFight() {
    if (this.dg) return this.dg.F;   // v531 실제 던전 안
    if (this.bossFight) return this.bossFight;
    this.outfitBack();   // v634 두목 싸움 뒤 차림 되돌리기(옛 세이브 · 싸움 도중 저장도)
    const L = this.zoneLv();
    if (!this.fight || this.fight.def.lv !== L) {
      this.fight = new SideFight(this.room(), this.fighter(), this.rng.u32(), { auto: this.S.auto !== false, autoDodge: this.S.dodge !== false });
      this.dirtyStats = false;
    } else if (this.dirtyStats) {
      const st = this.fighter().st, H = this.fight.hero;
      H.hp = Math.min(st.hp, Math.round(H.hp * st.hp / Math.max(1, (H.st0 || H.st).hp))); H.st0 = st; H.st = st; H.lv = this.S.hero.lv;
      H.pals = this.palList(); H.palCd = undefined;
      const kit = this.hero.battleKit(); if (!H.kit || kit.length !== H.kit.length || kit.some((k, i) => k.id !== H.kit[i].id)) H.cds = undefined; H.kit = kit;
      this.fight.restat?.();
      this.dirtyStats = false;
    }
    return this.fight;
  }
  canChallenge() { const T = this.stage(); return !this.bossFight && !this.dg && T.kills >= STAGE_KILLS && T.idx < STAGE_END; }
  // v838 사냥 칸 ↔ 도전 칸 — 최고 칸(top · 아직 안 깬 칸)이 도전 칸, 그 아래가 사냥 칸. 자동이면
  //   · 이미 깬 칸의 두목과는 다시 싸우지 않는다. 더 강해지면(autoReady) 최고 칸으로 바로 가서, 잡아 둔 처치(tk)부터 잇는다
  //   · 도전 칸 몹이 세거나(쓰러짐 RETREAT_DEATHS번) 두목에게 지면 사냥 칸(home — v841 그때 farmPick으로 다시 고른다)으로 한 번에 돌아온다
  //   · 사냥 칸은 안 쓰러지고 every마리를 잡을 때마다 다시 고르고(v841 farmMove), 버거우면 하나 내려간다 — 내려온 칸(cap)은 더 강해질 때까지 다시 안 오른다
  //   · 지도 · 요괴록 · 현상수배에서 고른 칸(pin)에는 더 강해질 때까지 머문다. 오늘 보상이 남은 장 두목 칸이면 한 번 싸우고 사냥하던 칸으로
  toStage(n, kills = 0) { const T = this.stage(); T.idx = n; T.kills = kills; T.dn = 0; T.dnIdx = n; T.calm = 0; }
  waitHere() { const T = this.stage(); T.failIdx = T.idx; T.failLv = this.S.hero.lv; T.failPw = this.power(); T.failTo = 0; this.loopSync(); }   // 다시 나아갈 잣대를 지금 힘으로 · v827 「칸 두목 잡기」 임무는 다른 것으로
  climb() { const T = this.stage(); if (T.idx < T.top && !T.pin) T.home = T.idx; this.toStage(T.top, Math.min(STAGE_KILLS, T.tk || 0)); T.failIdx = 0; T.failTo = 0; T.push = 1; T.cap = 0; T.pin = 0; T.back = 0; }
  pushUp(hand = false) {
    const T = this.stage(), from = T.idx;
    if (from >= T.top || this.bossFight || this.dg) return false;
    const rest = !hand && T.failIdx === from && !this.grown() ? 1 : 0;   // v840 강해져서가 아니라 5분이 지나서
    this.climb(); this.feed.push({ k: 'push', from, idx: T.idx, kills: T.kills, hand, rest });
    return true;
  }
  huntEvery() { return this.S.hero.lv < HUNT_PACK.youngLv ? HUNT_PACK.young : HUNT_PACK.every; }   // v841 사냥 꾸러미 하나에 몇 마리
  // v841 사냥 칸 고르기 — 최고 칸보다 아래(버거워 내려온 칸 cap보다도 아래) · 내 레벨보다 gap칸 넘게 낮지 않은 데서. at: 지금 사냥 칸
  farmPick(at = 0) {
    const T = this.stage(), lv = this.S.hero.lv, job = this.S.hero.job, p = this.fighter(), hi = Math.max(1, Math.min(T.top, T.cap || T.top) - 1), lo = Math.max(1, Math.min(hi, lv - HUNT_PACK.gap));
    const rate = (n) => { const m = makeMob(n, 'mob', 0, job); return mobExp(n, 'mob', lv) / Math.max(FARM.minMs, FARM.goMs + (1000 * m.st.hp) / Math.max(1, refDps(p, m, FARM_AOE))); };
    const R = []; let best = 0; for (let n = lo; n <= hi; n++) { const v = rate(n); R.push(v); if (v > best) best = v; else if (v * 2.5 < best) break; }
    const off = (KILLS_PER_MIN * OF.OFF_RATE * OFFLINE_X * mobExp(lv, 'mob', lv)) / 60000 / Math.min(1, youngX(lv)), need = Math.min(best, off * FARM.over);   // 초심자 ×3(Lv 12~19)은 빼고 견준다 — 넣으면 어느 칸이나 넉넉해져 맨 앞 칸에 섰다
    let n = lo; R.forEach((v, k) => { if (v >= need) n = lo + k; });
    return Math.abs(n - at) < 2 && R[at - lo] >= need * FARM.stay ? at : n;
  }
  fallBack(tk) {
    const T = this.stage(), from = T.idx; T.cap = 0; const home = Math.min(this.farmPick(), Math.max(1, from - 1));
    T.tk = Math.min(STAGE_KILLS, tk); this.toStage(home); T.home = home; T.push = 0; T.cap = 0; T.pin = 0; T.back = 0;
    this.waitHere(); return from;
  }
  stepDown() {   // 다시 도전할 잣대(failLv · failPw)는 그대로 — 사냥 칸을 옮겼다고 다음 도전이 멀어지지 않게
    const T = this.stage(), from = T.idx, keep = T.failIdx === from;
    if (T.pin) { this.backHome(); return from; }
    this.toStage(from - 1); T.home = T.idx; T.cap = from;
    if (keep) { T.failIdx = T.idx; this.loopSync(); } else this.waitHere();
    return from;
  }
  farmMove() {   // 사냥 칸에서 every마리를 잡을 때마다 다시 고른다(그새 강해졌으면 더 앞선 칸으로)
    const T = this.stage(), n = T.pin || T.idx >= T.top ? T.idx : this.farmPick(T.idx); T.calm = 0;
    if (n === T.idx) return false;
    const keep = T.failIdx === T.idx; this.feed.push({ k: 'farm', from: T.idx, idx: n });
    this.toStage(n); T.home = n; if (keep) T.failIdx = n;
    return true;
  }
  // 손으로 고른 칸(지도 · 요괴록 · 현상수배) — 최고 칸이면 도전 칸으로, 이미 깬 칸이면 그 칸에 머문다(자동이 곧바로 데려가지 않게)
  goStage(n) {
    const T = this.stage(); n = Math.max(1, Math.min(T.top, Math.floor(n) || 1));
    if (this.bossFight) return false;
    if (n >= T.top) { if (T.idx < T.top) this.climb(); return true; }
    if (T.idx >= T.top) T.tk = T.kills; else if (!T.pin) T.home = T.idx;
    if (!T.pin) T.back = [T.idx, T.kills, T.auto && !this.autoReady() ? T.failLv : 0, T.failPw || 0, T.failTo || 0];
    this.toStage(n); T.cap = 0; T.push = 0; T.pin = T.auto ? n : 0; if (T.auto) this.waitHere();
    return true;
  }
  backHome() {   // 고른 칸에서 떠나기 전 칸으로 — 처치 수 · 기다리던 잣대도 그대로(기다리던 것이 아니면 하던 도전을 잇는다)
    const T = this.stage(), [n, k, lv, pw, to] = T.back || [T.top, T.tk || 0, 0, 0, 0];
    this.toStage(Math.min(n, T.top), k); T.pin = 0; T.push = 0; T.back = 0;
    if (lv) { T.failIdx = T.idx; T.failLv = lv; T.failPw = pw; T.failTo = to || 0; this.loopSync(); } else T.failIdx = 0;
  }
  farming() { const T = this.stage(); return !!T.auto && T.idx < T.top; }   // 자동이고 최고 칸보다 아래에서 사냥 중
  // 「두목 도전」 — 자동으로 사냥 칸에 있으면 최고 칸으로(잡아 둔 처치가 차 있으면 바로 두목) · 직접 고른 칸이거나 자동이 꺼져 있으면 그 칸 두목
  pushNow() { const T = this.stage(); if (this.farming() && !(T.pin && this.canChallenge()) && !this.pushUp(true)) return false; return this.canChallenge() ? this.challenge() : T.idx >= T.top && !!T.push; }
  // 「다시 도전」 — 방금 진 칸으로 돌아가 바로 두목
  retryBoss(n) { const T = this.stage(); if (this.bossFight || this.dg) return false; if (n && n !== T.idx) this.goStage(n); T.kills = STAGE_KILLS; return this.challenge(); }
  chbLeft(n) { const ch = Math.ceil(n / 10); return this.isChapterBoss(n) && !!this.S.chb?.[ch] && this.S.chbDay?.[ch] !== dayKey(this.now); }   // 다시 깬 보상(CB_REPEAT)이 오늘 남은 장 두목 칸
  // v526 칸 두목에 지면 자동 재도전은 더 강해진 뒤(레벨업 · 전투력 +AUTO_RETRY_PW‰) — 같은 두목에 계속 지며 접속 시간을 버리지 않게.
  //   그 사이는 그 칸 사냥(반복 사냥). 손으로 누르는 「도전」은 언제든.
  autoReady() { const T = this.stage(); return T.failIdx !== T.idx || (T.failTo > 0 && !this.restMs()) || this.grown(); }
  restMs() { const d = (this.stage().failTo || 0) - this.now; return d > 0 && d <= RETREAT_BACK_MS ? d : 0; }   // v840 물러난 뒤 다시 갈 때까지 남은 시간(시계를 되돌려 5분보다 멀어졌으면 기다리지 않는다)
  grown() {   // 진 때 · 물러난 때보다 강해졌나
    const T = this.stage();
    return this.S.hero.lv > (T.failLv || 0) || this.power() * 1000 >= (T.failPw || 0) * (1000 + AUTO_RETRY_PW);
  }
  // v759 자동이 기다리는 중이면 다시 나아갈 전투력(안 기다리면 0)
  autoNeed() { const T = this.stage(); return T.auto && !this.autoReady() ? Math.ceil((T.failPw || 0) * (1000 + AUTO_RETRY_PW) / 1000) : 0; }
  // 칸 두목 도전 — 두목 하나 · 제한 시간 · 이기면 다음 칸
  isChapterBoss(idx = this.stage().idx) { return idx % 10 === 0 && idx <= STAGE_MAX; }   // v819 끝없는 길에는 장 두목이 없다
  challenge() {
    if (!this.canChallenge()) return false;
    const L = this.zoneLv(), chb = this.isChapterBoss(L), ch = Math.ceil(L / 10);
    this.bossFight = this.makeBoss(L, chb, ch);
    this.feed.push({ k: 'challenge', idx: L, chb: chb ? ch : 0 });
    return true;
  }
  // v541 장 두목 토벌 — 깬 장 두목을 지금 칸 강함으로(그 장보다 낮아지진 않음) 다시 · 하루 CB_RAID.perDay번(모든 두목이 함께 씀)
  raidState() {
    const S = this.S, dk = dayKey(this.now), R = (S.raid ??= { day: dk, n: 0, star: {}, best: {} });
    if (R.day !== dk) { R.day = dk; R.n = 0; }
    return R;
  }
  raidLeft() { return Math.max(0, CB_RAID.perDay - this.raidState().n); }
  raidLv(ch) { return Math.max(ch * 10, Math.min(LEVEL_MAX, this.zoneLv())); }   // v655 16장부터는 그 장 칸(151칸 위 배수 그대로)
  canRaid(ch) { return !!this.S.chb?.[ch] && this.raidLeft() > 0 && !this.busy(); }
  raid(ch) {
    if (!this.canRaid(ch)) return false;
    this.shelveFor(); this.raidState().n++;   // v852
    const L = this.raidLv(ch);
    this.bossFight = this.makeBoss(L, true, ch, { raid: 1 });
    this.feed.push({ k: 'challenge', idx: L, chb: ch, raid: 1 });
    return true;
  }
  // v730 토벌 소탕 — ★3으로 깬 두목은 싸움 없이(횟수는 같이 씀) · 깰 때마다의 보상 + 두목 처치 은자 · 경험치(졸개 몫은 없음). 새 기록 · 별은 없다
  canRaidSweep(ch) { return this.canRaid(ch) && (this.S.raid?.star?.[ch] || 0) >= 3; }
  raidSweep(ch) {
    if (!this.canRaidSweep(ch)) return null;
    if (this.onField()) return this.aside(() => this.raidSweep(ch));   // v852
    const S = this.S, W = S.wallet, L = this.raidLv(ch); this.raidState().n++;
    const exp = mobExp(L, 'boss', S.hero.lv), gold = Math.round(goldPerMob(L) * 20 * (1000 + (this.fighter().st.goldP || 0) + this.festGoldP()) / 1000);
    this.addExp(exp); W.gold += gold; S.kills++; this.emit('kill', { n: 1, boss: 1 });
    W['ticket:gear'] = (W['ticket:gear'] || 0) + CB_RAID.tix; W['item:stone'] = (W['item:stone'] || 0) + CB_RAID.stones;
    this.emit('raid');
    return { ch, exp, gold, tix: CB_RAID.tix, stones: CB_RAID.stones, left: this.raidLeft() };
  }
  // 자동 성장 — 깬 두목이 모두 ★3일 때만 가장 높은 장을(별이 남았으면 횟수를 사람 몫으로 둔다)
  raidSweepAuto() {
    const chs = Object.keys(this.S.chb || {}).map(Number).filter((c) => CHBOSS[c]).sort((a, b) => b - a); let n = 0;
    if (chs.length && chs.every((c) => (this.S.raid?.star?.[c] || 0) >= 3)) while (this.raidSweep(chs[0])) n++;
    return n;
  }
  // v583 두목 연습 — 깬 장 두목을 횟수 · 보상 없이(손으로 피하기 연습). 그 장 레벨로
  practice(ch) {
    if (!this.S.chb?.[ch] || this.busy()) return false;
    this.shelveFor(); const L = ch * 10;   // v852
    this.bossFight = this.makeBoss(L, true, ch, { raid: 1, practice: 1 });
    this.feed.push({ k: 'challenge', idx: L, chb: ch, raid: 1, practice: 1 });
    return true;
  }
  makeBoss(L, chb, ch, extra = {}) {
    this.outfitGo();   // v634 두목 차림
    // v532 장 두목(10칸마다): 전용 무대(좁고 한 층) · 체력 ×1.5(막대 세 줄) · 150초 · 국면 · 무력화 · 졸개
    const def = chb
      ? { lv: L, boss: true, chb: ch, map: makeSideMap(9000 + ch, CB.arena), fams: { b: { mobs: [{ lv: L, kind: 'boss', w: 1 }], keep: 0, coolMs: 1e12 }, a: { mobs: [{ lv: L, kind: 'mob', w: 1 }], keep: 0, coolMs: 1e12 } } }
      : { lv: L, boss: true, map: makeSideMap(5000 + L, { w: 14000, tiers: 1 }), fams: { b: { mobs: [{ lv: L, kind: 'boss', w: 1 }], keep: 0, coolMs: 1e12 } } };
    Object.assign(def, extra);
    const F = new SideFight(def, this.fighter(), this.rng.u32(), { auto: this.S.auto !== false, autoDodge: this.S.dodge !== false });
    F.spawn('b', { p: 0, x: chb ? Math.round(CB.arena.w * 0.72) : 9000 });
    for (const m of F.mobs) {
      m.hp = Math.round(m.hp * (chb ? CB.hpX : STAGE_BOSS_HP_X) * bossSlope(L)); m.st = { ...m.st, hp: m.hp };   // v844 비탈
      if (chb) { const D = CHBOSS[ch]; m.cb = { ch, pats: D.pats, phase: 0, gg: 0 }; m.name = D.name; }
    }
    F.limitMs = chb ? CB.limitMs : STAGE_BOSS_MS;
    return F;
  }
  // v840 연장전 — 두목을 거의 다 잡았는데 시간이 다 되면 한 번 더. 1% 남기고 지던 것이 아슬아슬한 승리가 된다(첫날 봇 넷이 3장 두목에게 3~16% 남기고 져서 15~50분을 서 있었다)
  overtime(F) {
    if (F.over || F !== this.bossFight || F.def.raid) return false;
    const m = F.mobs.find((x) => x.kind === 'boss'); if (!m || m.hp * 1000 > m.st.hp * OVERTIME.hpP) return false;
    const ms = Math.round(F.limitMs * OVERTIME.p / 1000); F.over = ms; F.limitMs += ms;
    this.feed.push({ k: 'overtime', ms, left: Math.ceil((m.hp / m.st.hp) * 100) }); return true;
  }
  // v765 들판 두목 미루기 — 던전 · 탑에 들어가려고 물러난다. 진 것이 아니라서 처치 칸 · 재도전 조건은 그대로, 자동 도전만 BOSS_HOLD 동안 쉰다(안 그러면 들어가기 전에 다시 시작한다)
  shelveBoss() { if (!this.bossFight || this.bossFight.def.raid) return false; this.bossFight = null; this.outfitBack(); this.bossHold = this.now + BOSS_HOLD; return true; }
  // v852 다른 싸움을 막는 것은 사람이 고른 싸움(던전 · 토벌 · 연습)뿐 — 들판 두목은 자동 도전이 건 것이라, 직접 들어가면(enterDungeon · raid · practice) 알아서 미뤄 두고
  //   화면 없이 바로 셈하는 것(소탕 · 탑 연속 · 동행 · 오늘 할 일 · 한 번에 키우기)은 그 싸움을 옆에 둔 채로 한다(두목전의 능력치는 시작할 때 정해졌다 — 차림은 사냥 것으로 돌려놓고 셈한다)
  busy() { return !!this.dg || !!this.bossFight?.def.raid; }
  onField() { return !!this.bossFight && !this.bossFight.def.raid; }
  aside(fn) { const B = this.bossFight; this.bossFight = null; this.outfitBack(); try { return fn(); } finally { this.bossFight = B; } }
  shelveFor() { if (this.shelveBoss()) this.feed.push({ k: 'shelve' }); }   // 다른 싸움에 들어가느라 미뤘다 — 화면이 한 줄로 알린다
  leaveRaid() { if (!this.bossFight?.def.raid) return false; this.endChallenge(false); return true; }   // v712 토벌 · 연습 그만두기(횟수는 이미 썼다)
  endRaid(win) {
    if (this.bossFight?.def.practice) {   // v583 연습 — 결과만(보상 · 기록 없음)
      const BF = this.bossFight; this.bossFight = null;
      const bm = BF.mobs.find((m) => m.kind === 'boss');
      this.feed.push({ k: 'raid-end', practice: 1, win, ch: BF.def.chb, lv: BF.def.lv, name: CHBOSS[BF.def.chb].name, ms: BF.t, deaths: BF.deaths, bossLeft: !win && bm ? Math.ceil((bm.hp / bm.st.hp) * 100) : 0, stars: raidStars(win, BF.t, BF.deaths), newStars: 0, best: 0, rew: {}, left: this.raidLeft(), perfects: BF.perfects || 0 });
      return;
    }
    const BF = this.bossFight, ch = BF.def.chb, ms = BF.t, deaths = BF.deaths, R = this.raidState(), W = this.S.wallet;
    this.bossFight = null;
    const bm = BF.mobs.find((m) => m.kind === 'boss'), bossLeft = !win && bm ? Math.ceil((bm.hp / bm.st.hp) * 100) : 0;
    const stars = raidStars(win, ms, deaths), had = R.star[ch] || 0, rew = {};
    const add = (o) => { for (const [k, n] of Object.entries(o)) { W[k] = (W[k] || 0) + n; rew[k] = (rew[k] || 0) + n; } };
    if (win) {
      add({ 'ticket:gear': CB_RAID.tix, 'item:stone': CB_RAID.stones });
      for (let s = had; s < stars; s++) add(CB_RAID.starRew[s]);
      R.star[ch] = Math.max(had, stars);
      if (!R.best[ch] || ms < R.best[ch]) R.best[ch] = ms;
      this.emit('raid');
    }
    this.feed.push({ k: 'raid-end', win, ch, lv: BF.def.lv, name: CHBOSS[ch].name, ms, deaths, bossLeft, stars, newStars: Math.max(0, stars - had), best: R.best[ch] || 0, rew, left: this.raidLeft() });
  }
  endChallenge(win) {
    this.outfitBack();   // v634 진 뒤 전투력(failPw)도 사냥 차림으로
    if (this.bossFight?.def.raid) return this.endRaid(win);
    const T = this.stage(), L = T.idx, BF = this.bossFight, ms = BF ? BF.t : 0, deaths = BF ? BF.deaths : 0, bm = BF?.mobs.find((m) => m.kind === 'boss'), bossLeft = !win && bm ? Math.ceil((bm.hp / bm.st.hp) * 100) : 0;
    this.bossFight = null;
    const prevLeft = !win && T.lost?.[0] === L ? T.lost[1] : 0; T.lost = win ? 0 : [L, bossLeft];   // v840 지난번 도전에서 남긴 두목 체력(같은 칸)
    const fresh = L >= (T.top || 1), calm = !T.dn, pushed = !!T.push;   // v838 fresh: 처음 깨는 칸 · calm: 그 칸 몹은 버틸 만했다
    if (win) {
      if (fresh) { if (calm) T.home = L; T.tk = 0; T.idx = Math.min(STAGE_END, L + 1); T.top = Math.max(T.top, T.idx); T.kills = 0; T.failIdx = 0; T.cap = 0; }
      else if (T.auto) this.backHome();   // 이미 깬 칸을 손으로 다시 깬 것 — 떠나기 전 칸으로
      else this.toStage(L + 1);
      T.push = 0; this.emit('dungeon', { stage: L }); this.emit('reach', { n: T.top }); this.bountyHit('boss', L, true);
    } else if (fresh && L > 1 && T.auto && this.S.auto !== false && (pushed || !calm)) this.fallBack(STAGE_KILLS);   // v838 사냥하던 칸으로 — 다음엔 두목부터
    else if (!fresh && T.auto) this.backHome();
    else { T.kills = fresh ? STAGE_KILLS : 0; T.push = 0; this.waitHere(); }   // 그 칸 몹은 버틸 만하면 그 자리에서 사냥 · 잡아 둔 처치는 남는다(자동 재도전은 더 강해진 뒤)
    // 칸 보상: 은자 · 뽑기권(경험치는 사냥이 정한다 — 곡선 J1). 결과 창이 실제 숫자 · 걸린 시간 · 진 까닭을 보여 준다(v513)
    const paid = win && fresh, gold0 = paid ? Math.round(2 * KILLS_PER_MIN * goldPerMob(L)) : 0, tix = paid ? (L % 10 === 0 ? 10 : 1) : 0;   // v838 칸 보상은 처음 깰 때 한 번 — 전엔 깰 때마다 나와서 1칸부터 다시 오르면 뽑기권이 한 시간에 400장이었다
    // v647 무상처 — 「두목 패턴 자동 피하기」를 끄고(직접) 두목 패턴을 둘 이상 모두 피해 이기면 은자 +50%(장 두목은 강화석 +2). 자동 피하기로는 안 붙는다(봇 곡선이 2레벨 빨라졌다)
    const clean = win && BF && BF.autoDodge === false && (BF.pats || 0) >= CLEAN.minPats && !BF.patHits ? { pats: BF.pats, gold: Math.round(gold0 * CLEAN.goldP / 1000), stones: BF.def.chb ? CLEAN.chbStones : 0 } : null;
    const gold = gold0 + (clean ? clean.gold : 0);
    if (clean) { this.S.wallet['item:stone'] = (this.S.wallet['item:stone'] || 0) + clean.stones; this.S.cleanN = (this.S.cleanN || 0) + 1; }
    if (win) { this.S.wallet.gold += gold; this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + tix; }
    // v532 장 두목 — 첫 처치: 그 장 확정 장비 + 칭호 · 다시: 강화석 · 뽑기권
    let chb = null;
    if (BF?.def.chb) {
      const ch = BF.def.chb, rec = (this.S.chb ??= {}), first = win && !rec[ch];
      chb = { ch, name: CHBOSS[ch].name, title: CHBOSS[ch].title, first, gear: null, stones: 0, tix2: 0 };
      if (win) {
        rec[ch] = (rec[ch] || 0) + 1;
        // v546 「두목 패턴 자동 피하기」를 끄고 처음 깨면(장마다 한 번) 강화석 더
        if (BF.autoDodge === false && !(this.S.chbMan ??= {})[ch]) { this.S.chbMan[ch] = 1; chb.manual = CB_MANUAL_STONES; this.S.wallet['item:stone'] = (this.S.wallet['item:stone'] || 0) + CB_MANUAL_STONES; }
        if (first) { (this.S.chbAt ??= {})[ch] = this.now; this.emit('chboss'); const it = GR.makeGear(this.rng, SLOTS[this.rng.int(SLOTS.length)], cbGearGrade(ch)); chb.gear = { g: it.g, slot: it.slot, up: it.up }; this.obtain([it]); (this.S.titles ??= []).push(`${CHBOSS[ch].name} 격파`); }
        else { const dd = (this.S.chbDay ??= {}), dk = dayKey(this.now); if (dd[ch] !== dk) { dd[ch] = dk; chb.stones = CB_REPEAT.stones; chb.tix2 = CB_REPEAT.tix; this.S.wallet['item:stone'] = (this.S.wallet['item:stone'] || 0) + chb.stones; this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + chb.tix2; } }   // 다시 깬 보상은 장마다 하루 한 번
      }
    }
    this.feed.push({ k: win ? 'stage-clear' : 'stage-fail', idx: L, rewardMin: paid ? 2 : 0, again: win && !fresh, gold, tix, ms, deaths, bossLeft, prevLeft, over: BF?.over || 0, next: T.idx, limitMs: BF?.limitMs || 0, chb, clean });
  }
  // 손 조작 — 방향(누르는 동안) · 점프 · 내려가기 · 무공 · 자동 켜고 끄기(세이브에 남음)
  hold(dir) { this.ensureFight().press({ dir }); }
  jump() { this.ensureFight().press({ jump: 1 }); }
  down() { this.ensureFight().press({ down: 1 }); }
  dash() { this.ensureFight().press({ dash: 1 }); }   // v546 회피
  // v540 자동 전투 때 두목 패턴 피하기(켜 두면 붉은 범위 밖으로 비킨다 · 끄면 직접 피해야 한다) — 지금 싸움에도 바로
  setDodge(on) { this.S.dodge = !!on; for (const F of [this.fight, this.bossFight, this.dg?.F]) if (F) F.autoDodge = !!on; }
  setAuto(on) { this.S.auto = !!on; this.ensureFight().press({ auto: !!on }); if (this.fight && this.bossFight) this.fight.press({ auto: !!on }); }
  // ms만큼 사냥(50ms 틱) — 처치마다 경험치 · 은자 · 사건
  hunt(ms) {
    if (this.dg) return this.huntDungeon(ms);
    const S = this.S, T = this.stage();
    if (!this.bossFight && T.auto && this.now >= (this.bossHold || 0)) {   // v838 더 강해졌으면 최고 칸으로 · 직접 고른 장 두목 칸은 오늘 보상이 남았을 때 한 번
      if (this.autoReady()) { if (T.idx < T.top) this.pushUp(); if (this.canChallenge()) this.challenge(); }
      else if (T.pin === T.idx && this.canChallenge() && this.chbLeft(T.idx)) this.challenge();
    }
    const F = this.ensureFight();
    if (!F.def.boss) {
      const fs = F.famState;
      fs.e.keep = S.gacha.eliteQ > 0 ? 1 : 0;
      fs.b.keep = S.killsSinceBoss >= BOSS_EVERY ? 1 : 0;
    }
    const end = F.t + ms;
    while (F.t < end) {
      F.step();
      if (F.def.boss && (F.killsBy.boss || (F.t >= F.limitMs && !this.overtime(F)))) break;
    }
    let n = 0;
    const mxc = this.mxHunt(F);   // v636 요괴록 — 셀 싸움이면 그 장 칸 수
    for (const e of F.events) {
      if (e[0] !== 'kill') continue;
      const kind = e[3], L = F.def.lv;
      n++; S.kills++; this.fateKill(1);
      if (mxc) { const id = mxc.base + mxSlot(mxc.ch, kind, e[2]); mxc.k[id] = (mxc.k[id] || 0) + 1; }
      if (!F.def.boss) this.bountyHit(kind, L);   // 현상수배 — 사냥터에서만(두목전 · 토벌 안은 빼고)
      this.addExp(mobExp(L, kind, S.hero.lv) * youngX(S.hero.lv));   // v763
      const gp = (this.fighter().st.goldP || 0) + this.festGoldP();   // v636 주말 대란 은자
      S.wallet.gold += Math.round(goldPerMob(L) * (kind === 'boss' ? 20 : kind === 'elite' ? 5 : 1) * (1000 + gp) / 1000);
      this.festKill(kind);   // v636 축제 물건
      if (kind === 'elite') { S.gacha.eliteQ = Math.max(0, S.gacha.eliteQ - 1); this.obtain(GC.eliteDrop(S.gacha, this.rng)); S.eliteN = (S.eliteN || 0) + 1; this.emit('kill', { n: 1, elite: 1 }); if (this.starHigh()) this.books.daily.on('star', {}); }
      else if (kind === 'boss') { if (!F.def.boss) S.killsSinceBoss = 0; this.emit('kill', { n: 1, boss: 1 }); if (!F.def.boss) this.feed.push({ k: 'boss' }); }
      else { S.killsSinceBoss++; if (!F.def.raid) T.kills = Math.min(STAGE_KILLS, T.kills + 1); this.emit('kill', { n: 1 }); }
      const r = ID.suddenProgress(S.sudden, 1, this.now);
      if (r) { this.giveHuntMin(r.huntMin); this.feed.push({ k: 'sudden-done' }); }
    }
    // v838 사냥 꾸러미
    if (!F.def.boss && n && F.def.lv >= S.hero.lv - HUNT_PACK.gap) {
      S.htx = (S.htx || 0) + n; const E = this.huntEvery(), k = Math.floor(S.htx / E);
      if (k) { S.htx -= k * E; const gold = k * Math.round(HUNT_PACK.goldMin * KILLS_PER_MIN * goldPerMob(F.def.lv)), tix = k * HUNT_PACK.tix; S.wallet.gold += gold; S.wallet['ticket:gear'] = (S.wallet['ticket:gear'] || 0) + tix; this.passAdd(PASS_PTS.hunt * k); this.feed.push({ k: 'hunt-pack', tix, gold }); }
    }
    // v527 물러나기 — 칸이 레벨보다 앞서 몹에게 계속 쓰러지면 앞 칸에서 사냥. 다시 그 칸으로는 더 강해진 뒤 · v838 도전 칸이면 사냥하던 칸으로 한 번에, 사냥 칸이면 하나 아래로
    if (!F.def.boss) {
      if (T.dnIdx !== T.idx) { T.dnIdx = T.idx; T.dn = 0; T.calm = 0; }
      let d = F.deaths - (F.dSeen ?? 0); F.dSeen = F.deaths;
      if ((JOBS[S.hero.job].range >= RANGED.minRange || S.hero.adv >= 2) && S.auto !== false && T.auto) d += this.rgSlow(T, ms, n);   // v628 원거리는 「처치가 느림」도 센다 · v650 근접도 2차부터(튼튼한 근접이 레벨보다 20칸 앞에서 분당 20마리로 눌러앉던 것 · 1차까지는 곡선 그대로)
      if (S.auto !== false && T.auto) {
        if (d > 0) {
          T.dn = (T.dn || 0) + d; T.calm = 0;
          if (T.dn >= RETREAT_DEATHS && T.idx > 1) {
            const farm = T.idx < T.top, from = farm ? this.stepDown() : this.fallBack(T.kills);
            if (!farm) T.failTo = this.now + RETREAT_BACK_MS;
            this.feed.push({ k: 'retreat', from, idx: T.idx, slow: !F.deaths, farm });   // slow: 쓰러지진 않았고 처치가 느렸을 뿐(v759) · farm: 사냥 칸을 하나 내린 것(도전에서 물러난 것이 아님)
          }
        } else if (n) { T.calm = (T.calm || 0) + n; if (T.calm >= FARM.calm) T.dn = 0; if (T.calm >= FARM.every && T.idx < T.top) this.farmMove(); }
      }
    }
    this.lastEvents = F.events;
    this.lastFight = F;
    F.events = [];
    if (F.def.boss && (F.killsBy.boss || F.t >= F.limitMs)) this.endChallenge(!!F.killsBy.boss);
    return n;
  }
  // v628 원거리(궁사 · 술사)는 거리를 벌려 싸워 잘 쓰러지지 않는다 — 그러면 자동 물러나기(한 칸에서 쓰러짐 RETREAT_DEATHS번)가 거의 안 일어나
  //   너무 앞선 칸에 눌러앉아 처치가 느려진다(봇: 분당 처치 −30%). 그래서 「칸이 레벨보다 앞서고 처치가 느림」도 쓰러짐 하나로 센다:
  //   그 칸 사냥 RANGED.retreat.winMs마다 그동안 처치가 kills마리 아래면 1. 근접은 부르지 않는다(예전 그대로) · 세이브 칸 T.rg*는 여기서 생긴다
  rgSlow(T, ms, n) {
    if (T.rgIdx !== T.idx) { T.rgIdx = T.idx; T.rgMs = 0; T.rgK = 0; }
    T.rgMs = (T.rgMs || 0) + ms; T.rgK = (T.rgK || 0) + n;
    if (T.rgMs < RANGED.retreat.winMs) return 0;
    const slow = T.rgK < RANGED.retreat.kills && T.idx > this.S.hero.lv ? 1 : 0;
    T.rgMs = 0; T.rgK = 0;
    return slow;
  }
  // ── 시간이 흐름(타이머 · 날 바뀜) ──
  tick(nowMs) {
    const S = this.S;
    if (this.togOn() && nowMs > this.now) this.togAdd(Math.min(60000, nowMs - this.now));   // v647 함께한 시간(접속해 있는 동안만 · 한 번에 1분까지)
    this.now = nowMs;
    this.daySnapTick();   // v647 오늘의 요약
    if (this.hero.tickMastery(nowMs)) { this.dirtyStats = true; this.feed.push({ k: 'mastery' }); }
    const tl = this.hero.treeTick(nowMs); if (tl) { this.dirtyStats = true; this.feed.push({ k: 'tree', id: tl.id, n: tl.n }); }
    if (GC.tickGacha(S.gacha, nowMs)) this.feed.push({ k: 'gacha-lv', lv: S.gacha.lv });
    if (RM.realmTick(S.realm, nowMs)) { this.dirtyStats = true; this.emit('realm', { lv: S.realm.lv }); this.feed.push({ k: 'realm', lv: S.realm.lv }); }
    if (RM.journeyTick(S.journey, nowMs, this.rng)) { this.dirtyStats = true; this.feed.push({ k: 'journey', step: S.journey.step }); }
    const d = dayKey(nowMs), w = weekKey(nowMs);
    if (S.qDay !== d) { this.mailMissed('daily'); S.qDay = d; this.books.daily.reset(DAILY_MISSIONS.map((m) => m.id)); S.dungeons = { day: d, runs: {}, best: S.dungeons?.best || {} }; /* v581 소탕 열림(best)은 날이 바뀌어도 남긴다 */ S.wallet['ticket:exped'] = (S.wallet['ticket:exped'] || 0) + 1; this.emit('login'); }
    if (S.qWeek !== w) { this.mailMissed('weekly'); S.qWeek = w; this.books.weekly.reset(WEEKLY_MISSIONS.map((m) => m.id)); }
    OF.touch(S.offline, nowMs);
    this.bfTick();   // v634 단약이 끝나면 싸움 스탯을 다시
  }
  // 1분마다 돌발 미션 판정(화면이 부른다)
  minute() { const s = ID.suddenTick(this.S.sudden, this.rng, this.now); if (s) this.feed.push({ k: 'sudden', need: s.need }); this.achSync(); return s; }

  // ── 장비 ──
  // v565 외형 — 부위마다 보일 등급(얻어 본 등급까지) · 비워 두면 낀 장비대로. 능력치와 상관없음
  lookSeen() {
    const S = this.S, sn = (S.lookSeen ??= {}), up = (sl, gr) => { if (gr > (sn[sl] ?? -1)) sn[sl] = gr; };
    for (const sl of SLOTS) if (S.gear.eq[sl]) up(sl, S.gear.eq[sl].g);
    for (const it of S.gear.bag) up(it.slot, it.g);
    return sn;
  }
  setLook(slot, gr) {
    const L = (this.S.look ??= {});
    if (gr == null) { delete L[slot]; return true; }
    if (!SLOTS.includes(slot) || !Number.isInteger(gr) || gr < 0 || gr > (this.lookSeen()[slot] ?? -1)) return false;
    L[slot] = gr; return true;
  }
  lookEq() {
    const E = this.S.gear.eq, L = this.S.look; if (!L || !Object.keys(L).length) return E;
    const o = { ...E }; for (const [sl, gr] of Object.entries(L)) o[sl] = { ...(E[sl] || { slot: sl, up: 0, subs: [] }), g: gr };
    return o;
  }
  // v631 장비 비교는 실제 전투력으로 — 그 칸에 it를 끼면(null이면 빈 칸) 전투력(셈만 하고 바로 되돌림 · 칸 강화 · 성혼 · 세트까지 그대로)
  //   v632 「종합」 = 사냥 전투력 × (1 + w × 보스 피해‰/1000) — 전투력은 보스 피해를 안 세서, 그것만 보면 장 두목에 약한 장비를 골랐다
  gearVal() { const f = this.fighter(false); return Math.round(power(f, 'pve') * (1 + (GEAR_BOSS.w * (f.st.bossDmg || 0)) / 1000)); }
  gearPw(it, sl = it?.slot) { const G = this.S.gear, prev = G.eq[sl]; G.eq[sl] = it || null; try { return this.gearVal(); } finally { G.eq[sl] = prev; } }
  // it가 cur보다 나을 수 없음(등급이 높지 않고 스탯이 모두 같거나 낮음) — 전투력을 셀 필요 없이 거른다
  gearDom(it, cur) {
    if (!cur || it.g > cur.g) return false;
    const S2 = this.S.gear.slots[it.slot], L = this.S.hero.lv, a = GR.itemStats(it, S2, L), b = GR.itemStats(cur, S2, L);
    for (const k of Object.keys(a)) if ((a[k] || 0) > (b[k] || 0)) return false;
    return true;
  }
  // it를 끼면 지금 그 칸보다 전투력이 얼마나 바뀌나(낀 것이면 0)
  gearDelta(it) { const cur = this.S.gear.eq[it.slot]; if (cur === it) return 0; return this.gearPw(it, it.slot) - this.gearPw(cur, it.slot); }
  gearBetter(it, cur) { return !this.gearDom(it, cur) && this.gearPw(it, it.slot) > this.gearPw(cur, it.slot); }
  // v631 새로 낀 장비(저절로 · 모두 끼기) — 칸마다 { g, up, fg, fup(전 것 · 없으면 -1), dp } · 장비 창에서 보면 화면이 지운다
  gearNews() { return (this.S.gearNew ??= {}); }
  gearNewMark(slot, to, from, dp, src) {
    const N = this.gearNews(), o = N[slot];
    N[slot] = { g: to.g, up: to.up ? 1 : 0, fg: o ? o.fg : from ? from.g : -1, fup: o ? o.fup : from?.up ? 1 : 0, dp: Math.round((o ? o.dp : 0) + dp) };
    this.feed.push({ k: 'gear-eq', slot, g: to.g, up: to.up ? 1 : 0, fg: from ? from.g : -1, dp: Math.round(dp), src });
  }
  // v631 최고 장비 모두 끼기 — 칸마다 가방에서 실제 전투력이 가장 높은 것(바뀐 칸 수)
  equipBest(src = 'best') {
    const G = this.S.gear, log = [];
    const o = { log, score: (it, sl) => (it && G.eq[sl] && it !== G.eq[sl] && this.gearDom(it, G.eq[sl]) ? -Infinity : this.gearPw(it, sl)) };
    let n = 0;
    for (let i = 0; i < 3; i++) { const k = GR.equipBest(G, this.S.hero.lv, o); n += k; if (!k) break; }   // 세트가 바뀌면 다른 칸 답도 바뀐다 — 한두 번 더
    if (!n) return 0;
    this.dirtyStats = true; this.emit('equip');
    for (const x of log) this.gearNewMark(x.slot, x.to, x.from, x.dv, src);
    return n;
  }
  // v631 일괄 분해 대상 — 낀 것보다 세지 않은 것(실제 전투력)
  gearJunk(maxG = 6, dOf = null) {   // v644 낀 것의 값은 한 번만 센다(칸마다 같은 값 — gearPw(cur) = gearVal()) · dOf(it): 화면이 이미 센 「끼면 차이」(가방 칸 배지와 같은 값)
    const keep = this.outfitUids(), base = dOf ? 0 : this.gearVal();
    return GR.junkOf(this.S.gear, this.S.hero.lv, maxG, (it, cur) => !this.gearDom(it, cur) && (dOf ? dOf(it) > 0 : this.gearPw(it, it.slot) > base)).filter((it) => !keep.has(it.uid));
  }   // v634 차림에 적힌 것은 빼고
  obtain(items, src = 'drop') {
    const dx = this.gdxCount(items);   // v831 장비 도감 — 얻은 것은 모두 센다(바로 분해돼도)
    { const sn = (this.S.lookSeen ??= {}); for (const it of items) if (it && it.slot && it.g > (sn[it.slot] ?? -1)) sn[it.slot] = it.g; }   // v565
    const dps = new Map();
    const got = GR.obtain(this.S.gear, items, this.S.hero.lv, this.S.wallet, (it, cur) => {
      if (this.gearDom(it, cur) || this.outfitHold()) return false;   // v634 차림을 입고 있으면 빈 칸만
      const d = this.gearPw(it, it.slot) - this.gearPw(cur, it.slot);
      if (d > 0) dps.set(it, d);
      return d > 0;
    });
    if (got.some((g) => g.equipped)) { this.dirtyStats = true; this.emit('equip'); }
    for (const x of got) if (x.equipped) { x.dp = Math.round(dps.get(x.it) ?? (this.gearPw(x.it) - this.gearPw(null, x.it.slot))); this.gearNewMark(x.it.slot, x.it, x.from, x.dp, src); }
    // v534 좋은 장비를 주우면 알림(뽑기는 제 연출이 있다) — 진품(3) 이상 · 낀 것인지
    if (src !== 'gacha') for (const it of items) if (it.g >= 3) this.feed.push({ k: 'loot', g: it.g, up: it.up, slot: it.slot, equipped: got.some((x) => x.it === it && x.equipped) });
    this.bagTrim();
    got.dx = dx;   // v831 이번에 붙은 도감 별(뽑기 결과 창이 보여 준다)
    return got;
  }
  // v781 가방 한도 — 자동 분해를 끈 채 몇 주면 수천 개가 쌓여 창이 느려지고 서버 저장 한도(900KB)에 걸린다.
  //   400개를 넘으면 안 쓰는 것(낀 것보다 약함 · 잠금 · 차림 · 지킬 옵션은 빼고)을 낮은 등급 · 오래된 것부터 360개까지 분해. 쓸 것뿐이면 그대로 둔다
  bagTrim() {
    const G = this.S.gear; if (G.bag.length <= BAG.max) return 0;
    const at = new Map(G.bag.map((it, i) => [it.uid, i])), pre = new Set(G.presets.flatMap((p) => (p ? Object.values(p) : [])));
    const L = this.gearJunk().filter((it) => !pre.has(it.uid)).sort((a, b) => a.g - b.g || (a.up ? 1 : 0) - (b.up ? 1 : 0) || at.get(a.uid) - at.get(b.uid)).slice(0, G.bag.length - BAG.keep);
    if (!L.length) return 0;
    GR.dismantleMany(G, L.map((it) => it.uid), this.S.wallet); this.feed.push({ k: 'bag-trim', n: L.length }); return L.length;
  }
  pullGear(n, ticket = (this.S.wallet['ticket:gear'] || 0) >= n) {
    const items = GC.pull(this.S.gacha, n, this.rng, this.S.wallet, this.S.hero.lv, { ticket });
    if (!items) return null;
    this.emit('gacha', { n });
    if (GC.canLevelUp(this.S.gacha) && GC.startLevelUp(this.S.gacha, this.now)) this.feed.push({ k: 'gacha-lv', lv: this.S.gacha.lv });   // v505 바로 오른다
    return { items, got: this.obtain(items, 'gacha') };
  }
  // 뽑기 조각(분해하면 나옴) → 장비 뽑기권. 모자라면 null
  shardExchange() {
    const W = this.S.wallet, n = Math.floor((W['item:shard'] || 0) / SHARD_PER_TICKET);
    if (n < 1) return null;
    W['item:shard'] -= n * SHARD_PER_TICKET; W['ticket:gear'] = (W['ticket:gear'] || 0) + n;
    this.emit('shard', { n });
    return { tickets: n, left: W['item:shard'] };
  }
  enhance(slot) { const r = GR.enhance(this.S.gear, slot, this.rng, this.S.wallet, this.S.hero.lv); if (r !== null) this.emit("enhance"); if (r) this.dirtyStats = true; return r; }
  // v579 무공 칸 묶음(둘) — 지금 칸 순서 · 자동/수동을 적어 두고 불러온다(배운 무공만)
  kitPresetSave(i) { if (i !== 0 && i !== 1) return false; const K = this.hero.kitState(); (this.S.kitPre ??= [null, null])[i] = { slots: [...K.slots], off: [...K.off] }; return true; }
  kitPresetLoad(i) {
    const P = this.S.kitPre?.[i]; if (!P) return false;
    const K = this.hero.kitState(), ok = P.slots.filter((id) => K.lv[id]);
    K.slots = ok.slice(0, K.slots.length || ok.length); K.off = (P.off || []).filter((id) => K.lv[id]);
    this.dirtyStats = true; if (this.fight) this.fight.hero.kit = this.hero.battleKit?.() ?? this.fight.hero.kit;
    return true;
  }
  // ── v634 차림(셋) ── 장비(uid · gear.js 프리셋 칸과 같이 적음) · 무공 칸 · 자동/수동 · 병기 · 동료 · 영물을 한 벌로 적고 갈아입는다
  //   hunt/boss: 사냥 · 두목 싸움(칸 두목 · 토벌 · 탑 · 월드보스 · 문파 토벌 · 전직)에 걸어 둔 차림(-1 = 없음) — 두목 싸움이 끝나면 되돌린다(ret)
  //   cur: 입은 차림(-1 = 없음) — 입고 있으면 장비 저절로 끼기(주운 것 · 자동 성장)를 쉰다(빈 칸만 채움). 「벗기」로 다시
  outfitSt() {
    const O = (this.S.outfit ??= {});
    if (!Array.isArray(O.sets) || O.sets.length !== OUTFIT_N) O.sets = Array.from({ length: OUTFIT_N }, (_, i) => O.sets?.[i] ?? null);
    if (!Array.isArray(O.names) || O.names.length !== OUTFIT_N) O.names = Array.from({ length: OUTFIT_N }, (_, i) => O.names?.[i] || `차림 ${i + 1}`);
    for (const k of ['hunt', 'boss', 'cur']) if (!Number.isInteger(O[k]) || O[k] < -1 || O[k] >= OUTFIT_N || (O[k] >= 0 && !O.sets[O[k]])) O[k] = -1;
    O.ret ??= null;
    return O;
  }
  outfitSnap() {
    const K = this.hero.kitState();
    return { gear: Object.fromEntries(SLOTS.map((s) => [s, this.S.gear.eq[s]?.uid ?? null])), kit: { slots: [...K.slots], off: [...K.off] }, coll: Object.fromEntries(COLLECTS.map((s) => [s, [...this.S.colls[s].eq]])) };
  }
  // 한 벌 입기 — 없어진 장비(분해 등) · 안 배운 무공 · 없는 동료는 건너뛰고 지금 것을 둔다 · 건너뛴 장비 수
  outfitApply(P) {
    const G = this.S.gear, K = this.hero.kitState(); let miss = 0;
    for (const s of SLOTS) {
      const uid = P.gear?.[s]; if (uid == null || G.eq[s]?.uid === uid) continue;
      const it = G.bag.find((x) => x.uid === uid);
      if (it && it.slot === s) GR.equip(G, uid); else miss++;
    }
    if (P.kit) { const sl = (P.kit.slots || []).filter((id) => K.lv[id]); if (sl.length) { K.slots = sl; K.off = (P.kit.off || []).filter((id) => K.lv[id]); } }
    for (const sys of COLLECTS) {
      const C = this.S.colls[sys], want = P.coll?.[sys]; if (!Array.isArray(want)) continue;
      const used = new Set(), eq = C.eq.map((_, i) => { const k = want[i]; if (k == null || !C.own[k] || used.has(k)) return null; used.add(k); return k; });
      const rest = Object.keys(C.own).map(Number).filter((k) => !used.has(k)).sort((a, b) => CL.kindGrade(sys, b) - CL.kindGrade(sys, a) || C.own[b].awk - C.own[a].awk || C.own[b].lv - C.own[a].lv);
      C.eq = eq.map((k) => k ?? rest.shift() ?? null);   // 빈 칸은 좋은 것부터
      C.man = true;   // v635 차림으로 입은 동료 · 영물 · 병기는 「직접 고름」 — 다음 뽑기의 추천 자동이 덮어쓰지 않게
    }
    this.dirtyStats = true;
    return miss;
  }
  outfitSave(i) {
    const O = this.outfitSt(); if (!(i >= 0 && i < OUTFIT_N)) return false;
    GR.savePreset(this.S.gear, i); const p = this.outfitSnap(); p.gear = { ...this.S.gear.presets[i] };
    O.sets[i] = p; O.cur = i; return true;
  }
  outfitLoad(i) {
    const O = this.outfitSt(); if (!(i >= 0 && i < OUTFIT_N) || !O.sets[i] || this.bossFight || this.dg) return null;
    const miss = this.outfitApply(O.sets[i]); O.cur = i; O.ret = null;
    return { miss };
  }
  outfitOff() { const O = this.outfitSt(); if (O.cur < 0) return false; O.cur = -1; return true; }
  outfitName(i, s) { const O = this.outfitSt(), t = String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, 8); if (!(i >= 0 && i < OUTFIT_N) || !t) return false; O.names[i] = t; return true; }
  // 걸기 — k 'hunt' | 'boss' · i -1이면 풀기. 사냥 차림을 걸면 (싸움 밖이면) 바로 입는다
  outfitUse(k, i) {
    const O = this.outfitSt(); if ((k !== 'hunt' && k !== 'boss') || !Number.isInteger(i) || i < -1 || i >= OUTFIT_N || (i >= 0 && !O.sets[i])) return false;
    O[k] = i; if (k === 'hunt' && i >= 0 && !this.bossFight && !this.dg) this.outfitLoad(i);
    return true;
  }
  outfitHold() { const O = this.S.outfit; return !!O && Number.isInteger(O.cur) && O.cur >= 0 && !!O.sets?.[O.cur]; }
  // v821 낡은 차림 — 적어 둔 장비가 없어졌거나(분해 등), 지금 낀 것보다 뚜렷이 낮은(등급이 높지 않고 스탯이 모두 같거나 낮으며 똑같지는 않은) 칸 수. 입고 있는 차림은 0
  outfitStale(i) {
    const O = this.outfitSt(), P = O.sets[i]; if (!P || O.cur === i) return 0;
    const G = this.S.gear; let n = 0;
    for (const s of SLOTS) {
      const uid = P.gear?.[s], cur = G.eq[s]; if (uid == null || cur?.uid === uid) continue;
      const it = G.bag.find((x) => x.uid === uid);
      if (!it || it.slot !== s || (cur && this.gearDom(it, cur) && !this.gearDom(cur, it))) n++;
    }
    return n;
  }
  outfitUids() { const u = new Set(); for (const p of this.S.outfit?.sets || []) for (const v of Object.values(p?.gear || {})) if (v != null) u.add(v); return u; }
  // 두목 싸움 들어갈 때(makeBoss · enterDungeon) — 두목 차림이 걸려 있으면 지금 것을 적어 두고 갈아입는다
  outfitGo() {
    const O = this.S.outfit; if (!O || !(O.boss >= 0) || !O.sets?.[O.boss]) return;
    if (!O.ret) O.ret = { snap: this.outfitSnap(), cur: O.cur };
    this.outfitApply(O.sets[O.boss]); O.cur = O.boss;
  }
  // 두목 싸움이 끝나면 — 사냥 차림이 걸려 있으면 그것, 아니면 들어가기 전 그대로
  outfitBack() {
    const O = this.S.outfit; if (!O?.ret) return;
    const R = O.ret; O.ret = null;
    if (O.hunt >= 0 && O.sets[O.hunt]) { this.outfitApply(O.sets[O.hunt]); O.cur = O.hunt; } else { this.outfitApply(R.snap); O.cur = R.cur ?? -1; }
  }
  // ── 기연 ── 사냥 처치가 칸을 채운다 · 차면 카드 셋 중 하나
  fate() { const f = (this.S.fate ??= { g: 0, ready: 0, n: 0, cards: null }); f.g ??= 0; f.ready ??= 0; f.n ??= 0; f.cards ??= null; return f; }
  fateKill(n) {
    const f = this.fate();
    if (f.ready >= FATE_CAP) return;
    f.g += n;
    while (f.g >= FATE_NEED && f.ready < FATE_CAP) { f.g -= FATE_NEED; f.ready++; this.feed.push({ k: 'fate' }); }
    if (f.ready >= FATE_CAP) f.g = 0;
  }
  fateState() { const f = this.fate(); return { g: f.g, need: FATE_NEED, ready: f.ready, cards: f.cards }; }
  fateAmount(k) {
    const L = this.S.hero.lv;
    if (k === 'gold') return Math.round(FATE_MIN * KILLS_PER_MIN * goldPerMob(L));
    if (k === 'exp') return Math.round(FATE_MIN * KILLS_PER_MIN * mobExp(L));
    if (k === 'item:stone') return 5 + Math.floor(L / 10);
    return FATE_CARDS.find((c) => c.k === k)?.n || 1;
  }
  fateOpen() {
    const f = this.fate();
    if (f.cards) return f.cards;
    if (f.ready <= 0) return null;
    const pool = FATE_CARDS.filter((c) => c.k !== 'exp' || this.S.hero.lv < LEVEL_MAX), cards = [];   // 만렙이면 경험치 카드는 빼고(받아도 0)
    for (let i = 0; i < 3; i++) { const c = pool.splice(this.rng.pick(pool.map((x) => x.w)), 1)[0]; cards.push({ k: c.k, n: this.fateAmount(c.k) }); }
    return (f.cards = cards);
  }
  fatePick(i) {
    const f = this.fate(), c = Number.isInteger(i) && Array.isArray(f.cards) ? f.cards[i] : null;   // 번호(0~2)만 — 'length' 같은 이름으로는 못 고른다
    if (!c || f.ready <= 0) return null;
    if (c.k === 'exp') this.addExp(c.n);
    else this.S.wallet[c.k] = (this.S.wallet[c.k] || 0) + c.n;
    f.cards = null; f.ready--; f.n++;
    this.emit('fate', { n: f.n });
    return c;
  }
  // v588 자동 성장(방치) — 받을 보상 받기 · 장비 뽑기권 쓰기 · 최고 장비 끼기 · 무공 모두 올리기 · 모두 강화. 은자로 뽑지는 않는다(뽑기권만)
  autoGrow(o = {}) {
    const S = this.S, out = { claim: 0, pull: 0, coll: 0, equip: 0, kit: 0, enh: 0, train: 0, daily: [] };
    // v589 하루 일도 — 출석 · 수련동 모두 소탕 · 원정 받고 다시 보내기(12시간) · 하루 상자(다 했으면)
    if (o.daily !== false) {
      if (this.canAttend() && this.attend()) out.daily.push('출석');
      const sw = this.sweepAll(true); if (sw?.n) out.daily.push(`소탕 ${sw.n}`);
      if (S.dungeons.best?.field) { const fs = this.fieldSweep(); if (fs) out.daily.push(`성혼 필드 ${fs.n}`); }   // v653
      const rs = this.raidSweepAuto(); if (rs) out.daily.push(`토벌 소탕 ${rs}`);   // v730
      const E = S.exped; if (E.run && this.now >= E.run.endMs && this.claimExped()) out.daily.push('원정 받음');
      if (!E.run && this.startExped(12)) out.daily.push('원정 보냄');
      if (this.shopFreeCan() && this.shopBuy(SHOP_FREE)) out.daily.push('상점 덤');   // 덤만 — 은자로는 사지 않는다
    }
    if (o.daily !== false && this.partyState().left && this.power() > (S.party.autoPw || 0) * 1.01) { const pt = this.partyAuto(); if (pt) out.daily.push(`동행 토벌 ${pt.n}`); if (this.partyState().left) S.party.autoPw = this.power(); else delete S.party.autoPw; }   // v732 못 깨면 1% 넘게 세질 때까지 다시 재지 않는다
    // v729 전직 — 레벨이 닿은 전직 던전(공짜 · 고를 것 없음) · 한 번에 하나 · 지면 전투력이 1% 넘게 오를 때까지 쉼
    if (o.job !== false && !this.dg && !this.bossFight && !this.canDungeon('job')) {
      const pw = this.power();
      if (pw > (S.jobFail || 0) * 1.01) { const r = this.jobDungeon(); if (r?.cleared) { out.job = S.hero.adv; delete S.jobFail; } else if (r) S.jobFail = pw; }
    }
    // v672 무한 탑 — 공짜 · v675 보상 받기 앞으로(오른 층의 이정표 상자 · 그 뽑기권까지 이번에) · 이기는 동안 열 층까지 · 지면 그때 전투력을 적고 1% 넘게 오를 때까지 쉼(던전이 열려 있거나 두목전 중이면 안 함)
    if (o.tower !== false && !this.dg && !this.bossFight) {
      const T = this.towerSt(), pw = this.power();
      for (let i = 0; i < 10 && T.best < TOWER_MAX && pw > (T.failPw || 0) * 1.01; i++) { const r = this.towerFight(); if (!r) break; if (r.cleared) { out.tower = (out.tower || 0) + 1; delete T.failPw; } else { T.failPw = pw; break; } }
    }
    if (o.claim !== false) {
      for (let i = 0; i < 30 && this.claimGuide(); i++) out.claim++;
      if (this.claimLoop()) out.claim++;   // v827 잇는 임무
      for (const [b, B] of Object.entries(this.books)) for (const id of B.claimable()) if (this.claimMission(b, id)) out.claim++;
      for (let i = 0; i < FATE_CAP && this.fateOpen(); i++) if (this.fatePick(0)) out.claim++; else break;   // 기연 — 첫 카드
      out.claim += this.passClaimAll().length;   // 강호 패스 — 받을 수 있는 단 모두
      for (let i = 0; i < BOUNTY_SLOTS.length; i++) if (this.bountyClaim(i)) out.claim++;   // 현상수배 — 끝낸 것 · 상자
      if (this.bountyChest()) out.claim++;
      for (let i = 0; i < 20 && this.claimDex(); i++) out.claim++;   // v691 두목 도감 · 지난주 대결 — 받을 수 있는데 빠져 있었다
      if (this.claimPvpWeek()) out.claim++;
      out.claim += this.towerMsClaimAll().length;   // v616 탑 이정표 상자
      out.claim += this.lvBoxClaimAll().length;   // v634 성장 봇짐
      out.claim += this.mxClaimAll().length;   // v636 요괴록 별
      out.claim += this.festClaimAll().length;   // v636 축제 임무
    }
    // v682 쌓인 재화 쓰기(설정에서 켤 때만 · 기본은 그대로 둔다 — v635) — 교환소 · 축제 교환 → 뽑기권은 바로 아래에서 · 시간 티켓의 은자 · 레벨은 뒤의 강화 · 수련에
    if (o.spend === true) {
      out.ex = this.exBuyAll();
      const ml = this.mailClaimAll(); if (ml) out.claim += ml.n;   // v686 우편 — 14일이 지나 사라지기 전에
      this.expedTrade();   // v686
      const tm = this.timeHunt(1e9); if (tm) out.time = tm.n;
    }
    if (o.pull !== false) {
      this.shardExchange();   // 분해로 모인 뽑기 조각부터 뽑기권으로
      for (let i = 0; i < 100 && (S.wallet['ticket:gear'] || 0) >= 10; i++) if (this.pullGear(10, true)) out.pull += 10; else break;
      for (let i = 0; i < 10 && (S.wallet['ticket:gear'] || 0) >= 1; i++) if (this.pullGear(1, true)) out.pull++; else break;
    }
    // v591 병기 · 동료 · 영물 뽑기권도(뽑기권만 — 각성 · 끼기는 뽑기가 알아서)
    if (o.coll !== false) for (const sys of COLLECTS) {
      for (let i = 0; i < 100 && (S.wallet[`ticket:${sys}`] || 0) >= 10; i++) if (this.pullCollect(sys, 10)) out.coll += 10; else break;
      for (let i = 0; i < 10 && (S.wallet[`ticket:${sys}`] || 0) >= 1; i++) if (this.pullCollect(sys, 1)) out.coll++; else break;
    }
    if (o.buff === true) out.buff = this.bfEatAll().length;   // v634 단약 자동(설정에서 켤 때만 · 기본은 먹지 않는다)
    if (!this.outfitHold() && this.equipBest('auto')) out.equip = 1;   // v634 차림을 입고 있으면 쉰다   // v631 실제 전투력으로
    if (o.kit !== false) { const k = this.kitUpAll(); if (k) out.kit = k.n; }
    { const rs = this.restoreAll(); if (rs.length) out.restore = rs.length; }   // v667 강화 앞으로(복구가 먼저 주문서를 쓴다)
    if (o.enh !== false && this.starAllMax()) { const t = this.restoreTrade(); if (t) out.trade = t.n; }   // v667 모든 칸 ★30이면 남는 주문서(5장은 남김) → 강화석 → 바로 강화에
    if (o.enh !== false) { const e = this.enhanceAll(); if (e) { out.enh = e.ok; if (e.fail) out.enhF = e.fail; } }   // v849 실패도 센다 — 은자는 썼는데 「올릴 것이 없다」고 하던 것
    if (o.enh !== false && o.star !== false) { const F = { n: 0 }, st = this.starSafeAll(60, F); if (st) out.star = st; if (F.n) out.starF = F.n; }   // v671 잃는 것 없는 성혼만   // v651 파괴된 칸은 복구 주문서로(은자 안 듦 · 설정과 무관)
    // v592 수련 — 배울 수 있는 마스터리 · 경지 돌파(은자가 되는 만큼, 강화 뒤에)
    if (o.stat !== false) { out.train += this.statAuto(); this.stat2Auto(); const tr = this.treeAuto(); if (tr) out.tree = tr; }
    if (o.path !== false) { const P = this.pathState(); if (P.open && !P.cur && P.list[1]) this.pathPick(P.list[1].id); }   // v642 갈래를 안 골랐으면 둘째를 — 공짜   // 남은 스탯 점수는 고르게(공짜 — v609 은자 아끼기(train 끔)여도 찍는다)
    if (o.train !== false) {
      for (const m of MASTERY) if (this.learn(m.id)) out.train++;
      for (let i = 0; i < 10 && this.realmUp(); i++) out.train++;
    }
    if (o.spend === true) { const w = this.wishAuto(); if (w) out.wish = w.up; }   // v682 심법 구슬 — 나아질 때만 남긴다
    // v670 강호행 — 두목 도전(공짜 · 진 뒤엔 전투력이 1% 넘게 오를 때까지 쉼) · 다음 단계 열기(은자 — 은자 쓰기일 때만)
    if (o.journey !== false) {
      const J = this.S.journey, pw = this.power();
      for (let i = 0; i < 5 && J.cleared <= J.step && J.cleared < JOURNEY_MAX && pw > (J.failPw || 0) * 1.01; i++) { const r = this.journeyFight(); if (r.cleared) { out.journey = (out.journey || 0) + 1; delete J.failPw; } else { J.failPw = pw; break; } if (o.train === false || !this.journeyOpen()) break; out.journey++; }
      if (o.train !== false && J.cleared > J.step && this.journeyOpen()) out.journey = (out.journey || 0) + 1;
    }
    if (o.daily !== false && this.todayChest().can && this.claimToday()) out.daily.push('하루 상자');   // 받을 것을 다 받은 뒤
    return out;
  }
  // ── v843 한 번에 키우기 ── 자동 성장이 1분마다 하는 일을 단추로 한 번(은자를 쓰는 차례도 그대로). 하루 일 · 단약 · 쌓인 재화 쓰기 · 갈래 고르기는 하지 않는다.
  //   o = 자동 성장 설정(「은자 쓰기」를 껐으면 kit · enh · train: false)
  // 지금 올릴 것의 이름(지갑은 건드리지 않는다) — 탑 · 강호행 · 받을 보상은 함께 되지만 이것만으로는 「올릴 것」이라 하지 않는다
  growCan(o = {}) {
    const S = this.S, W = S.wallet, H = this.hero, G = S.gear.slots, K = H.kitState(), L = S.hero.lv, out = [], has = (k, n = 1) => (W[k] || 0) >= n;
    if (!this.canDungeon('job') && this.power() > (S.jobFail || 0) * 1.01) out.push('전직');
    if (has('ticket:gear') || has('item:shard', SHARD_PER_TICKET) || COLLECTS.some((s) => has(`ticket:${s}`))) out.push('뽑기');
    if (o.kit !== false && Object.keys(K.lv).some((id) => H.canKitUp(id) && canPay(W, kitCost(K.lv[id], kitById(id).tier)))) out.push('무공');
    if (o.enh !== false && SLOTS.some((s) => !G[s].broken && G[s].enh < enhMax(L) && canPay(W, enhCost(G[s].enh, L)))) out.push('강화');
    if (o.enh !== false && SLOTS.some((s) => { const q = this.starSafeOpts(s); return q && canPay(W, GR.starPrice(G[s].star, L, q).cost); })) out.push('성혼');
    if (H.spCan() || H.sp2Can()) out.push('스탯');
    { const P = this.treePts().left > 0 ? this.treePlan() : null; if (P && H.canTreeUp(P.id, P.seq[0], this.stage().top)) out.push('무공 강화'); }   // 다음 것이 비싸면 모으는 중(treeAuto)
    if (o.train !== false && MASTERY.some((m) => H.canLearn(m.id) && canPay(W, masteryCost(m)))) out.push('마스터리');
    if (o.train !== false && this.realmAfford(1).n) out.push('경지');
    return out;
  }
  // 받은 보상으로 또 할 것이 생기므로 더 할 것이 없을 때까지(여섯 번까지) → 무엇이 얼마나 올랐는지(없으면 null)
  growAll(o = {}) {
    if (this.onField()) return this.aside(() => this.growAll(o));   // v852
    const S = this.S, H = this.hero, G = S.gear, pw0 = this.power(), eq0 = SLOTS.map((s) => G.eq[s]), sp0 = H.spUsed() + H.sp2Used(), ms0 = S.hero.mastery.done.length, rl0 = S.realm.lv, sum = {};
    let any = false;
    for (let i = 0; i < 6; i++) {
      const r = this.autoGrow({ ...o, daily: false, buff: false, spend: false, path: false }), ks = Object.keys(r).filter((k) => k !== 'daily' && r[k]);
      if (!ks.length) break;
      any = true; for (const k of ks) sum[k] = k === 'job' ? r.job : (sum[k] || 0) + r[k];
    }
    if (!any) return null;
    return { ...sum, equip: SLOTS.filter((s, i) => G.eq[s] !== eq0[i]).length, stat: H.spUsed() + H.sp2Used() - sp0, mastery: S.hero.mastery.done.length - ms0, realm: S.realm.lv - rl0, pw0, pw1: this.power() };
  }
  // v559 무공 모두 올리기 — 배운 무공 중 가장 낮은 것부터 고르게, 은자가 되는 만큼(상한까지). 무공마다 전 → 후 · 쓴 은자 · 전투력
  kitUpAll(max = 600) {
    const H = this.hero, K = H.kitState(), W = this.S.wallet, ids = Object.keys(K.lv).filter((id) => K.lv[id] > 0);
    const before = Object.fromEntries(ids.map((id) => [id, K.lv[id]])), g0 = W.gold || 0, pw0 = this.power(), stuck = new Set();
    let n = 0;
    for (let i = 0; i < max; i++) {
      const open = ids.filter((id) => !stuck.has(id) && H.canKitUp(id));
      if (!open.length) break;
      const id = open.reduce((a, b) => (K.lv[b] < K.lv[a] ? b : a));
      if (H.kitUp(id, W)) n++; else stuck.add(id);
    }
    if (!n) return null;
    this.dirtyStats = true; this.emit('skill');
    const per = ids.filter((id) => K.lv[id] !== before[id]).map((id) => ({ id, from: before[id], to: K.lv[id] }));
    return { n, per, gold: g0 - (W.gold || 0), pw0, pw1: this.power() };
  }
  // v543 모두 강화 — 가장 낮은 칸부터 고르게, 재료(은자 · 강화석)가 되는 만큼. 칸마다 전/후 · 성공/실패 · 쓴 재료 · 전투력
  enhanceAll(max = 300) {
    const G = this.S.gear, W = this.S.wallet, before = Object.fromEntries(SLOTS.map((s) => [s, G.slots[s].enh]));
    const g0 = W.gold || 0, s0 = W['item:stone'] || 0, pw0 = this.power(), stuck = new Set();
    let ok = 0, fail = 0;
    for (let i = 0; i < max; i++) {
      const open = SLOTS.filter((s) => !stuck.has(s));
      if (!open.length) break;
      const sl = open.reduce((a, b) => (G.slots[b].enh < G.slots[a].enh ? b : a));
      const r = this.enhance(sl);
      if (r === null) { stuck.add(sl); continue; }
      if (r) ok++; else fail++;
    }
    if (!ok && !fail) return null;
    const per = SLOTS.filter((s) => G.slots[s].enh !== before[s]).map((s) => ({ slot: s, from: before[s], to: G.slots[s].enh }));
    return { ok, fail, per, gold: g0 - (W.gold || 0), stones: s0 - (W['item:stone'] || 0), pw0, pw1: this.power() };
  }
  // v651 파괴된 칸 모두 되살리기(복구 주문서가 되는 만큼) — 자동 성장 · 봇 · 강화 창 「모두 복구」
  restoreAll() {
    const G = this.S.gear, out = [];
    for (const sl of SLOTS) { const S2 = G.slots[sl]; if (!S2.broken) continue; const from = S2.broken; if (!GR.restoreSlot(G, sl, this.S.wallet)) break; out.push({ slot: sl, from, to: S2.star }); }
    if (out.length) this.dirtyStats = true;
    return out;
  }
  // v651 남는 복구 주문서 → 강화석(RESTORE_TRADE.keep장은 남김) — 바꿀 수 있는 장 수 · 바꾸기
  restoreTradeN() { return Math.max(0, (this.S.wallet['item:restore'] || 0) - RESTORE_TRADE.keep); }
  // v667 모든 칸 ★30(파괴 없음) — 주문서를 쓸 곳이 없다
  // v768 모든 칸이 ★20을 넘으면 성혼 한 번이 사냥 5~8시간치고 ★30이면 아예 할 수 없다 — 일일 「성혼 3번」을 정예 처치로도 채운다(뽑기 10번에 정예 하나 · 업적 성혼 수에는 안 셈)
  starHigh() { return SLOTS.every((s) => { const x = this.S.gear.slots[s]; return x && x.star >= 20; }); }
  starAllMax() { return SLOTS.every((s) => { const x = this.S.gear.slots[s]; return x && !x.broken && x.star >= STAR_MAX; }); }
  restoreTrade(n = Infinity) {
    const k = Math.min(Math.floor(n), this.restoreTradeN()); if (!(k > 0)) return null;
    const W = this.S.wallet; W['item:restore'] -= k; W['item:stone'] = (W['item:stone'] || 0) + k * RESTORE_TRADE.stones;
    return { n: k, stones: k * RESTORE_TRADE.stones };
  }
  // v671 잃는 것 없는 성혼만 — ★10까지 그대로(하락 · 파괴 없음) · ★11~14 하락 방지(은자 두 배 · 파괴는 ★15부터) · ★15부터 주문서 보호(있을 때만). 가장 낮은 칸부터 · 오른 단계 수
  starSafeOpts(slot) { const x = this.S.gear.slots[slot]; if (!x || x.broken || x.star >= STAR_MAX || !this.S.gear.eq[slot]) return null; return x.star < DOWN_FROM ? {} : x.star < STAR_SCROLL.from ? { noDown: true } : (this.S.wallet['item:restore'] || 0) >= STAR_SCROLL.n ? { scroll: true } : null; }
  starSafeAll(max = 60, fail = null) {   // fail.n: 실패한 번 수를 담아 준다(v849)
    let up = 0; const skip = new Set();
    for (let i = 0; i < max; i++) {
      const c = SLOTS.filter((s) => !skip.has(s) && this.starSafeOpts(s)); if (!c.length) break;
      const sl = c.reduce((a, b) => (this.S.gear.slots[b].star < this.S.gear.slots[a].star ? b : a)), r = this.star(sl, this.starSafeOpts(sl));
      if (r === null) { skip.add(sl); if (this.S.gear.slots[sl].star < DOWN_FROM) break; continue; }   // 은자가 모자라면(가장 싼 칸도 못 하면) 멈춤
      if (r === 'ok') up++; else if (fail) fail.n++;
    }
    return up;
  }
  star(slot, opts) { const r = GR.starForce(this.S.gear, slot, this.rng, this.S.wallet, this.S.hero.lv, opts); if (r) { this.dirtyStats = true; this.emit('star', { s: this.S.gear.slots[slot].star }); } return r; }
  // v659 주문서 보호로 여러 번 — ★STAR_SCROLL.from부터(하락 · 파괴 없음) · 성공하거나 재료가 떨어지면 멈춤 → 결과 목록(없으면 null)
  starUntil(slot, n = 10) {
    const rs = [], S2 = this.S.gear.slots[slot];
    for (let i = 0; i < n; i++) { if (!S2 || S2.broken || S2.star < STAR_SCROLL.from) break; const r = this.star(slot, { scroll: true }); if (r === null) break; rs.push(r); if (r === 'ok') break; }
    return rs.length ? rs : null;
  }
  // ── 병기 · 동료 · 영물 ──
  pullCollect(sys, n) {
    const C = this.S.colls[sys], got = CL.pullCollect(C, n, this.rng, this.S.wallet, { last: COLLECT_LAST });   // v652 마지막 몇 개는 없는 것 먼저
    if (!got) return null;
    C.tot = (C.tot || 0) + n;   // v698 뽑은 횟수(길잡이)
    CL.autoAwaken(C); if (!CL.isManual(C)) CL.autoEquipBest(C); this.dirtyStats = true;   // v635 직접 고름이면 낀 것 그대로
    this.emit('pull', { sys: COLLECTS.indexOf(sys) + 1, n });
    this.emit('coll', { n: this.collKinds() });
    return got;
  }
  // v635 고유 기질 — 무공 쿨(cdr)은 무공 쿨에 바로 · 손으로 끼기/빼기 · 추천 자동 · 끼면 전투력 미리 보기
  traitKit(f) { const c = Math.min(CDR_CAP, f.st.cdr || 0); if (c > 0) f.kit = f.kit.map((k) => (k.cdMs ? { ...k, cdMs: Math.round(k.cdMs * (1000 - c) / 1000) } : k)); return f; }
  collEquip(sys, slot, k) { const C = this.S.colls[sys]; if (!C || !CL.equipAt(C, slot, k)) return false; this.dirtyStats = true; return true; }
  collAuto(sys, on) { const C = this.S.colls[sys]; if (!C) return false; CL.setAutoEquip(C, on); this.dirtyStats = true; return true; }
  collPreview(sys, slot, k) {
    const C = this.S.colls[sys], eq0 = [...C.eq], man0 = C.man, pw0 = this.power();
    if (!CL.equipAt(C, slot, k)) return { pw0, pw1: pw0, same: true };
    const pw1 = this.power(); C.eq = eq0; if (man0) C.man = man0; else delete C.man;
    return { pw0, pw1 };
  }
  // ── 무공 강화 트리 ── 점수는 레벨 · 가장 멀리 간 칸에서
  treeUp(id, n) { const r = this.hero.treeUp(id, n, this.now, this.stage().top); if (r) { this.dirtyStats = true; this.emit('skill'); } return r; }
  treeReset() { const r = this.hero.treeReset(this.S.wallet, this.stage().top); if (r) this.dirtyStats = true; return r; }
  treePts() { return this.hero.treePts(this.stage().top); }
  // v727 낀 무공에 점수를 알아서 — 한 점마다 전투력이 가장 많이 오르는 쪽. 2 · 3단은 여는 데 드는 점수까지 셈한다.
  //   다음 것이 비싸면 모을 때까지 멈춘다(레벨마다 한 점씩 들어와도, 한꺼번에 써도 같은 트리). 변형은 고르지 않는다(사람이 고르는 갈림길).
  treePlan() {
    const H = this.hero, K = H.kitState(), ids = K.slots.filter((id) => id && K.lv[id]), T0 = (K.tree ??= {}), cp = (x) => JSON.parse(JSON.stringify(x));
    const at = (T) => { K.tree = T; this.dirtyStats = true; return this.power(); };
    let best = null;
    try {
      const b0 = at(T0);
      for (const id of ids) {
        const L = treeOf(kitById(id)), now = T0[id] || {}, spent = L.reduce((a, x) => a + (now[x.n] || 0) * x.pts, 0);
        for (const nd of L) {
          if ((now[nd.n] || 0) >= nd.max) continue;
          const N = { ...now }, seq = []; let sp = spent;
          while (sp < TREE_GATE[nd.tier]) { const x = L.find((y) => y.tier < nd.tier && (N[y.n] || 0) < y.max && sp >= TREE_GATE[y.tier]); if (!x) break; N[x.n] = (N[x.n] || 0) + 1; sp += x.pts; seq.push(x.n); }
          if (sp < TREE_GATE[nd.tier]) continue;
          N[nd.n] = (N[nd.n] || 0) + 1; sp += nd.pts; seq.push(nd.n);
          const v = (at({ ...cp(T0), [id]: N }) - b0) / (sp - spent); if (!best || v > best.v) best = { v, id, seq };
        }
      }
    } finally { K.tree = T0; this.dirtyStats = true; }
    return best;
  }
  treeAuto() {
    const u0 = this.treePts(); if (u0.left <= 0) return 0;
    for (let i = 0; i < 400; i++) { const P = this.treePts().left > 0 ? this.treePlan() : null; if (!P || !P.seq.every((n) => this.treeUp(P.id, n))) break; }
    return this.treePts().used - u0.used;
  }
  treeVar(id, v) { const r = this.hero.treeVar(id, v); if (r) { this.dirtyStats = true; this.emit('skill'); } return r; }   // v632 무공 변형 고르기
  // ── 경지 · 강호행 ──
  realmUp(quiet = false) { const ok = RM.realmStart(this.S.realm, this.now, this.S.wallet, goldPerMob(this.S.hero.lv)); if (ok) { this.dirtyStats = true; this.emit('realm', { lv: this.S.realm.lv }); if (!quiet) this.feed.push({ k: 'realm', lv: this.S.realm.lv }); } return ok; }
  // v828 지금 은자로 올릴 수 있는 경지 단계 수와 그 값의 합(지갑은 건드리지 않는다) — 「되는 만큼」 단추가 미리 보여 준다
  realmAfford(max = REALM_MAX) {
    const R = this.S.realm, gpm = goldPerMob(this.S.hero.lv); let left = this.S.wallet.gold || 0, n = 0, gold = 0;
    if (R.wait) return { n, gold };
    while (R.lv + n < REALM_MAX && n < max) { const c = realmCost(R.lv + n, gpm)[0].n; if (left < c) break; left -= c; gold += c; n++; }
    return { n, gold };
  }
  // v828 되는 만큼 — 한 단계씩 사는 것과 똑같이 셈하고(단계마다 사건), 알림은 한 번(몇 단계 올랐는지)
  realmUpMax(max = REALM_MAX) { let n = 0; while (n < max && this.realmUp(true)) n++; if (n) this.feed.push({ k: 'realm', lv: this.S.realm.lv, n }); return n; }
  journeyFight() {
    const J = this.S.journey, step = J.cleared;
    if (step >= JOURNEY_MAX) return { cleared: false, end: true };   // v665 끝 단계 뒤로는 싸우지 않는다(전엔 cleared가 끝+1까지 올랐다)
    const r = runDungeon({ clear: 'boss', timeMs: 60000, mobLv: journeyBossLv(step), kind: 'boss', n: 1 }, this.fighter(), this.rng.u32());
    if (r.cleared) J.cleared++;
    return r;
  }
  journeyOpen() { const ok = RM.journeyStart(this.S.journey, this.now, this.S.wallet, this.rng); if (ok) { this.dirtyStats = true; this.feed.push({ k: 'journey', step: this.S.journey.step }); this.emit('journey', { n: this.S.journey.step }); } return ok; }
  // ── 무인 ──
  learn(id) { const ok = this.hero.learn(id, this.now, this.S.wallet); if (ok) { this.dirtyStats = true; this.emit('skill'); this.feed.push({ k: 'mastery' }); } return ok; }
  skillUp(k) { const ok = this.hero.skillUp(k, this.S.wallet); if (ok) { this.dirtyStats = true; this.emit('skill'); } return ok; }
  jobDungeon() { return this.runNow('job'); }
  // ── 콘텐츠 ──
  dailyDungeon(kind) { return this.runNow('daily', kind); }
  // v581 모두 소탕 — 한 번 깬(소탕 열린) 수련동을 입장권이 되는 만큼 차례로 · 보상 합
  // v722 한 번 소탕 — 못 깨면 입장권 · 오늘 횟수를 돌려준다(던전 카드의 「소탕」 · 모두 소탕이 함께 쓴다)
  sweepOne(k) {
    const D = this.S.dungeons, st = { ...this.S.stamina.daily }, run = D.runs[k] || 0, r = this.dailyDungeon(k);
    if (r && !r.cleared) { Object.assign(this.S.stamina.daily, st); D.runs[k] = run; }
    return r;
  }
  // v721 못 깬 것은 입장권 · 오늘 횟수를 돌려주고 이번 소탕에서는 건너뛴다(전엔 보상 없이 사라졌다 — 단련동은 깬 뒤에도 가끔 못 버틴다)
  //   auto(자동 성장)면 그날은 다시 해 보지 않는다 · fails = 못 깬 던전들
  sweepAll(auto = false) {
    const sum = { n: 0, gold: 0, exp: 0, tix: 0, stones: 0, heart: 0, fail: 0, fails: [] }, dk = dayKey(this.now), no = new Set(auto && this.swNo?.dk === dk ? this.swNo.k : []);
    for (let guard = 0; guard < 40; guard++) {
      const k = Object.keys(DAILY_DUNGEONS).find((kk) => !no.has(kk) && this.S.dungeons.best?.[kk] && !this.canDungeon('daily', kk));
      if (!k) break;
      const r = this.sweepOne(k); if (!r) break;
      if (!r.cleared) { no.add(k); sum.fail++; sum.fails.push(k); if (auto) this.swNo = { dk, k: [...no] }; continue; }
      sum.n++;
      for (const x of ['gold', 'exp', 'tix', 'stones', 'heart']) sum[x] += r[x] || 0;
    }
    return sum.n || sum.fail ? sum : null;
  }
  // v653 만렙 뒤 할 일(한 장) — 초월 · 초월 강화 · 성혼 ★20 · 무한 탑 · 성혼 필드 · 수집
  endgame() {
    const S = this.S, H = S.hero, sl = SLOTS.map((k) => S.gear.slots[k]), T = this.towerSt(), tr = H.tr | 0;
    const nextMs = towerMsFloors().find((f) => f > T.best && !T.ms.includes(f)) ?? null;
    return {
      on: H.lv >= LEVEL_MAX, tr, trP: (tr * TR_EACH.atkP) / 10, trPct: H.lv >= LEVEL_MAX ? Math.min(99, Math.floor((H.exp / trNeed(tr)) * 100)) : 0,
      enh: Math.round((sl.reduce((a, x) => a + (x.enh || 0), 0) / sl.length) * 10) / 10, enhMax: ENH_TR_MAX,
      star: Math.round((sl.reduce((a, x) => a + (x.broken ? 0 : x.star), 0) / sl.length) * 10) / 10, star20: sl.filter((x) => !x.broken && x.star >= 20).length, restore: S.wallet['item:restore'] || 0,
      tower: T.best, towerNext: nextMs, field: this.fieldNow(),
      top: this.stage().top || 1, deepChb: [16, 17, 18, 19, 20].filter((c) => S.chb?.[c]).length,   // v657 151~200칸 진행 · 16~20장 두목 처치
      shopRst: (this.shopState().find((x) => x.id === 'restore')?.left || 0),   // v657 오늘 상점에서 더 살 수 있는 복구 주문서
      colls: Object.fromEntries(COLLECTS.map((k) => [k, Object.keys(S.colls[k].own).length])),
    };
  }
  // v653 성혼 필드 — 별 합 · 레벨로 열린 가장 높은 단계(cur · idx) · 다음 단계 · 입장권
  fieldNow() {
    const S = this.S, sum = ID.starSum(S.gear), lv = S.hero.lv, cur = ID.bestStarField(sum, lv), idx = cur ? STAR_FIELDS.indexOf(cur) : -1;
    const T = (S.stamina.field ??= ID.newStamina('field', this.now));
    return { sum, lv, cur, idx, next: STAR_FIELDS[idx + 1] || null, tix: ID.staminaNow(T, this.now) };
  }
  fieldRun() { return this.runNow('field'); }
  // 입장권이 되는 만큼 바로(소탕 · 자동 성장 · 봇) — 받은 경험치 합
  fieldSweep(max = 12) { let n = 0, exp = 0; for (; n < max && !this.canDungeon('field'); n++) { const r = this.fieldRun(); if (!r) break; exp += r.exp || 0; } return n ? { n, exp } : null; }
  towerFight() { return this.runNow('tower'); }
  // v616 탑 이정표 상자 — 10층마다 처음 깨면 한 번(옛 세이브: 이미 깬 층의 상자도 받을 수 있다). 받은 층은 S.tower.ms
  towerSt() { const T = (this.S.tower ??= { best: 0 }); if (!Array.isArray(T.ms)) T.ms = []; return T; }
  towerMsState() { const T = this.towerSt(); return towerMsFloors().map((floor) => ({ floor, reward: towerMsReward(floor), state: T.ms.includes(floor) ? 'got' : floor <= T.best ? 'can' : 'lock' })); }
  towerMsCan() { const T = this.towerSt(); return towerMsFloors().filter((f) => f <= T.best && !T.ms.includes(f)).length; }
  towerMsClaim(floor) {
    const T = this.towerSt(), R = towerMsReward(floor), W = this.S.wallet;
    if (!R || floor > T.best || T.ms.includes(floor)) return null;
    T.ms.push(floor);
    for (const [k, n] of Object.entries(R)) W[k] = (W[k] || 0) + n;
    return { floor, give: { ...R } };
  }
  towerMsClaimAll() { const out = []; const T = this.towerSt(); for (const f of towerMsFloors()) { if (f > T.best) break; const r = this.towerMsClaim(f); if (r) out.push(r); } return out; }
  // v582 탑 연속 오르기 — 질 때까지(최대 max층) 다음 층을 바로 · 오른 층 수
  towerClimb(max = 30) {
    const from = this.S.tower.best; let tries = 0, lastWin = false;
    for (; tries < max; tries++) { const r = this.towerFight(); if (!r) break; lastWin = !!r.cleared; if (!lastWin) { tries++; break; } }
    return tries ? { from, to: this.S.tower.best, up: this.S.tower.best - from, tries, stopped: !lastWin } : null;
  }
  // ── v531 실제 던전 ── 옆보기 사냥 엔진(SideFight) 위에서 직접 싸운다. 입장 → 목표(처치 · 두목 · 다 잡기 · 버티기) · 제한 시간 → 결과
  //   enterDungeon: 화면에서 직접(사냥터 대신 던전이 그려진다) · runNow: 같은 던전을 바로 끝까지(소탕 · 봇)
  // v544 오늘 할 일 — 하루마다 도는 것들의 오늘 진행(n / of) · 열렸는지 · 어디로 갈지(go: 창 키)
  //   출석 · 일일 임무 · 수련동 · 장 두목 토벌 · 월드보스 · 대결 · 원정 · 받을 업적(of 0이면 받을 것 n개)
  today() {
    const S = this.S, dk = String(dayKey(this.now)), out = [];
    const add = (id, name, n, of, go, open = true, why = '') => out.push({ id, name, n: Math.min(n, of || n), of, go, open, why, done: open && (of ? n >= of : n === 0) });
    add('attend', '출석', this.canAttend() ? 0 : 1, 1, 'attend:0');
    const dm = this.books.daily, ids = [...dm.defs.keys()];
    add('daily', '일일 임무 받기', ids.filter((id) => dm.get(id).got).length, ids.length, 'mission:1');
    const dks = Object.entries(DAILY_DUNGEONS).filter(([, D]) => S.hero.lv >= D.unlockLv).map(([k]) => k);
    const lockLv = Math.min(...Object.values(DAILY_DUNGEONS).map((D) => D.unlockLv));
    // v545 수련동은 아무 던전이나 3번(입장권이 2시간마다 1이라 던전마다 3번은 하루에 다 못 한다)
    add('dungeon', '수련동 3번', Object.values(S.dungeons.runs).reduce((a, n) => a + (n || 0), 0), TODAY_CHEST.dungeonRuns, 'content:0', dks.length > 0, `Lv ${lockLv}부터`);
    const anyChb = Object.keys(S.chb || {}).length > 0;
    add('raid', '장 두목 토벌', anyChb ? CB_RAID.perDay - this.raidLeft() : 0, CB_RAID.perDay, 'raid:0', anyChb, '장 두목을 깨면');
    const Wb = S.wb || {}; add('wboss', '월드보스', Wb.day === dk ? Wb.used || 0 : 0, 3, 'rival:0');
    const P = S.pvp || {}; add('pvp', '대결', P.day === dk ? P.used || 0 : 0, 5, 'rival:1');
    const E = S.exped; add('exped', '원정 보내기', E.run && this.now < E.run.endMs ? 1 : 0, 1, 'content:2');
    const ach = this.books.ach.claimable().length; add('ach', '업적 보상 받기', ach, 0, 'ach:0', true);
    add('guild', '문파 출석', S.gChk === dayKey(this.now) ? 1 : 0, 1, 'rival:2', !!S.guildId, '문파에 들면');   // v549
    return out;
  }
  // v735 오늘 할 일 한 번에 — 지켜볼 싸움이 없는 것만: 출석 · 소탕 · 원정 · 동행 · 대결 · 임무 받기 · 하루 상자. 직접 싸워야 하는 것(처음 치는 월드보스 · ★3이 아닌 두목)은 left에 남긴다
  //   o.pvp:false면 대결은 두고 간다 → { done: [[이름, 값]], duel, wb(서버에 올릴 것), left: [이름] } · 한 것이 없으면 null
  todayAll(o = {}) {
    if (this.busy()) return null;
    if (this.onField()) return this.aside(() => this.todayAll(o));   // v852
    const S = this.S, out = { done: [], duel: null, wb: null, left: [] }, add = (n, v) => out.done.push([n, v]);
    if (this.canAttend() && this.attend()) add('출석', '받음');
    if (o.guildLv) { out.guild = this.guildCheckin(o.guildLv); if (out.guild) add('문파 출석', `뽑기권 ${out.guild.tix}`); }   // v742 문파 레벨은 서버가 안다 — 화면이 건넬 때만
    const sw = this.sweepAll(true); if (sw?.n) add('수련동 소탕', `${sw.n}번`);
    if (S.dungeons.best?.field) { const f = this.fieldSweep(); if (f) add('성혼 필드 소탕', `${f.n}번`); }
    const rs = this.raidSweepAuto(); if (rs) add('장 두목 소탕', `${rs}번`);
    if (S.exped.run && this.now >= S.exped.run.endMs && this.claimExped()) add('원정', '받음');
    if (!S.exped.run && this.startExped(12)) add('원정', '12시간 보냄');
    if (this.shopFreeCan() && this.shopBuy(SHOP_FREE)) add('상점 덤', '받음');
    const pt = this.partyAuto(); if (pt) add('동행 토벌', `${pt.n}번`);
    out.wb = this.wbSweep(); if (out.wb) add('월드보스 소탕', `${out.wb.n}번`);
    if (o.pvp !== false) { out.duel = this.pvpAll(); if (out.duel) add('대결', `${out.duel.win}승 ${out.duel.n - out.duel.win}패`); }
    let n = 0; for (const [b, B] of Object.entries(this.books)) for (const id of B.claimable()) if (this.claimMission(b, id)) n++;
    if (n) add('임무 · 업적 보상', `${n}개`);
    const c = this.claimToday(); if (c) add('하루 상자', `뽑기권 ${c.tix}`);
    out.left = this.today().filter((x) => x.open && !x.done).map((x) => x.name);
    return out.done.length ? out : null;
  }
  // v545 하루 상자 — 열린 오늘 할 일을 다 하면 하루 한 번: 장비 뽑기권 · 은자(사냥 TODAY_CHEST.goldMin분 몫). 경험치는 주지 않는다(레벨 곡선 그대로)
  todayChest() {
    const S = this.S, dk = dayKey(this.now), T = this.today();
    const can = S.todayGot !== dk && T.every((x) => !x.open || x.done);
    return { can, got: S.todayGot === dk, left: T.filter((x) => x.open && !x.done).length };
  }
  claimToday() {
    if (!this.todayChest().can) return null;
    const S = this.S, L = S.hero.lv, gold = Math.round(TODAY_CHEST.goldMin * KILLS_PER_MIN * goldPerMob(L));
    S.todayGot = dayKey(this.now);
    S.wallet.gold += gold; S.wallet['ticket:gear'] = (S.wallet['ticket:gear'] || 0) + TODAY_CHEST.tix;
    this.emit('today');
    return { gold, tix: TODAY_CHEST.tix };
  }
  // ── 상점 ── 날마다 은자로 사는 물건(tables/shop.js) · 하루 살 수 있는 수 · 날이 바뀌면 새로. 덤은 값 없이 하루 한 번
  shopSt() { const S = this.S, dk = dayKey(this.now); if (!S.shop || S.shop.day !== dk) S.shop = { day: dk, bought: {} }; S.shop.bought ??= {}; return S.shop; }   // 옛 세이브도 여기서 생긴다
  shopState() {
    const B = this.shopSt().bought, lv = this.S.hero.lv, gold = this.S.wallet.gold || 0;
    return SHOP.map((s) => { const cost = s.cost(lv), left = Math.max(0, s.limit - (B[s.id] || 0)), lock = s.minLv && lv < s.minLv ? `Lv ${s.minLv}부터` : ''; return { id: s.id, name: s.name, give: s.give, cost, limit: s.limit, left, lock, can: !lock && left > 0 && gold >= cost }; });   // v656 lock: 레벨이 모자람
  }
  shopFreeCan() { return !(this.shopSt().bought[SHOP_FREE] > 0); }
  // n개 산다(남은 수 · 은자가 모자라면 하나도 사지 않는다) → 받은 것 { give: { 종류: 양 }, gold: 쓴 은자, n }
  shopBuy(id, n = 1) {
    const s = shopById(id), T = this.shopSt(); n = Math.floor(n);
    if (!s || !(n >= 1) || (T.bought[id] || 0) + n > s.limit || (s.minLv && this.S.hero.lv < s.minLv)) return null;
    const gold = s.cost(this.S.hero.lv) * n;
    if (gold > 0 && !pay(this.S.wallet, [{ k: 'gold', n: gold }])) return null;
    const give = Object.fromEntries(Object.entries(s.give).map(([k, v]) => [k, v * n]));
    gain(this.S.wallet, Object.entries(give).map(([k, v]) => ({ k, n: v })));
    T.bought[id] = (T.bought[id] || 0) + n;
    this.emit('shop', { n, free: T.bought[SHOP_FREE] > 0 ? 1 : 0 });
    return { give, gold, n };
  }
  // ── v635 교환소 ── 명성(대결) · 공적(문파) · 혈전패(월드보스)로 바꾸기(tables/exchange.js) · 물건마다 주간 한도 · 재화는 넘어간다
  exSt() { const S = this.S, wk = weekKey(this.now); if (!S.ex || S.ex.wk !== wk) S.ex = { wk, bought: {} }; S.ex.bought ??= {}; return S.ex; }   // 옛 세이브도 여기서 생긴다
  exCoin(cur) { const c = EX_CUR[cur]; return c ? Math.max(0, this.S.wallet[c.key] || 0) : 0; }
  exEarn(cur, n) { const c = EX_CUR[cur]; n = Math.max(0, Math.floor(n || 0)); if (!c || !n) return 0; this.S.wallet[c.key] = (this.S.wallet[c.key] || 0) + n; return n; }
  exWbRank(rank) { return rank > 0 ? EX_EARN.blood.week.find(([n]) => rank <= n)[1] : 0; }
  exState(cur) {
    const B = this.exSt().bought, have = this.exCoin(cur);
    return (EXCHANGE[cur] || []).map((x) => { const left = Math.max(0, x.limit - (B[`${cur}:${x.id}`] || 0)); return { id: x.id, name: x.name, give: x.give, price: x.price, limit: x.limit, left, can: left > 0 && have >= x.price }; });
  }
  // n개 바꾼다(한도 · 재화가 모자라면 하나도 안 바꾼다) → { give, paid, n }
  exBuy(cur, id, n = 1) {
    const x = exItem(cur, id), c = EX_CUR[cur], T = this.exSt(), k = `${cur}:${id}`; n = Math.floor(n);
    if (!x || !c || !(n >= 1) || (T.bought[k] || 0) + n > x.limit) return null;
    const paid = x.price * n;
    if (!pay(this.S.wallet, [{ k: c.key, n: paid }])) return null;
    const give = Object.fromEntries(Object.entries(x.give).map(([g, v]) => [g, v * n]));
    gain(this.S.wallet, Object.entries(give).map(([g, v]) => ({ k: g, n: v })));
    T.bought[k] = (T.bought[k] || 0) + n;
    return { give, paid, n };
  }
  // v745 한 재화로 살 수 있는 만큼 모두(진열 순서대로 · 주간 한도 안) → { n, paid, give } · 살 것이 없으면 null
  exBuyCur(cur) {
    const out = { n: 0, paid: 0, give: {} };
    for (const x of EXCHANGE[cur] || []) for (let r; (r = this.exBuy(cur, x.id));) { out.n++; out.paid += r.paid; for (const [k, v] of Object.entries(r.give)) out.give[k] = (out.give[k] || 0) + v; }
    return out.n ? out : null;
  }
  // v682 살 수 있는 만큼 모두(진열 순서대로 · 주간 한도 안) — 교환소 셋 + 축제 교환. 산 개수
  exBuyAll() {
    let n = 0;
    for (const cur of Object.keys(EXCHANGE)) n += this.exBuyCur(cur)?.n || 0;
    n += this.festBuyAll()?.n || 0;
    return n;
  }
  // ── v636 강호 축제(tables/fest.js) ── 날짜로 도는 축제 · 사냥 축제 물건 · 축제 임무(날마다 · 축제 내내) · 교환소 · 축제 두목(하루 한 번 · 점수)
  //   S.fest는 여기서 생긴다(옛 세이브도) · 축제 칸(slot)이 바뀌면 새로(물건 · 임무 · 교환 수 · 두목 기록은 그 축제 것만)
  festSt() {
    const S = this.S, dk = dayKey(this.now), A = festAt(dk);
    let F = S.fest;
    if (F && F.slot !== A.slot) { this.festMiss(F, ['fd', 'ft']); const x = this.festLeft(F); if (x) this.feed?.push({ k: 'fest-left', ...x }); }   // v746 남은 물건이 말없이 사라지지 않게
    if (!F || F.slot !== A.slot) F = S.fest = { slot: A.slot, fc: 0, got: 0, acc: 0, hd: dk, hn: 0, buy: {}, qd: {}, qt: {}, qDay: dk, lday: -1, bDay: -1, bN: 0, best: 0, bestG: '' };
    if (F.qDay !== dk) { this.festMiss(F, ['fd']); F.qDay = dk; F.qd = {}; }
    if (F.hd !== dk) { F.hd = dk; F.hn = 0; }
    return F;
  }
  // 지금 축제 — 이름 · 축제 중인지 · 끝나는 때(축제 중) 또는 다음 축제가 열리는 때(쉬는 주) · 주말 대란
  festInfo() {
    const dk = dayKey(this.now), A = festAt(dk), F = this.festSt();
    return { ...A, dk, weekend: festWeekend(dk), leftMs: Math.max(0, dkMs(A.on ? A.endDk : A.nextDk) - this.now), nextMs: Math.max(0, dkMs(A.nextDk) - this.now),
      fc: F.fc, got: F.got, huntToday: F.hn, huntCap: FEST.dayCap, bossLeft: A.on && F.bDay !== dk ? 1 : 0, best: F.best, bestG: F.bestG, bossN: F.bN };
  }
  festGoldP() { return festWeekend(dayKey(this.now)) ? FEST.wkGold : 0; }   // 주말 대란 — 사냥 은자 ‰
  festBk() { const F = this.festSt(), C = this._fbk; if (!C || C.qd !== F.qd || C.qt !== F.qt) this._fbk = { qd: F.qd, qt: F.qt, ...festBooks(F) }; return this._fbk; }
  // 엔진 사건 → 축제 임무(축제 중에만) · login은 하루 한 번만 fday로
  festOn(ev, v = {}) {
    const dk = dayKey(this.now); if (!festAt(dk).on) return;
    if (ev === 'login') { const F = this.festSt(); if (F.lday === dk) return; F.lday = dk; ev = 'fday'; }
    const B = this.festBk(); B.fd.on(ev, v); B.ft.on(ev, v);
  }
  // 사냥 처치 → 축제 물건(몹 FEST.dropPer마리 몫마다 하나 · 하루 FEST.dayCap개까지 · 주말 +20%) — 쌓는 수(acc)로 정해진다(무작위 없음)
  festKill(kind) {
    const dk = dayKey(this.now); if (!festAt(dk).on) return;
    const F = this.festSt(); if (F.hn >= FEST.dayCap) return;
    F.acc += (kind === 'boss' ? 20 : kind === 'elite' ? 5 : 1) * (1000 + (festWeekend(dk) ? FEST.wkDrop : 0));
    const per = FEST.dropPer * 1000; let n = 0;
    while (F.acc >= per && F.hn < FEST.dayCap) { F.acc -= per; F.hn++; n++; }
    if (F.hn >= FEST.dayCap) F.acc = 0;
    if (n) { F.fc += n; F.got += n; this.festOn('fget', { n }); }
  }
  festGive(rew) { const F = this.festSt(), W = this.S.wallet; for (const [k, n] of Object.entries(rew)) { if (k === 'fc') F.fc += n; else W[k] = (W[k] || 0) + n; } }
  festCan() { const B = this.festBk(); return B.fd.claimable().length + B.ft.claimable().length; }
  festClaim(book, id) {
    const B = this.festBk()[book], d = B?.defs.get(id); if (!d) return null;
    const s = B.get(id); if (!s.done || s.got) return null;
    B.claim(id); this.festGive(d.rew);
    return { book, id, give: { ...d.rew } };
  }
  festClaimAll() { const out = []; for (const b of ['fd', 'ft']) for (const id of this.festBk()[b].claimable()) { const r = this.festClaim(b, id); if (r) out.push(r); } return out; }
  // 교환소 — 축제 한 칸 동안 살 수 있는 수(쉬는 주에도 열림)
  festShopState() { const F = this.festSt(); return FEST_SHOP.map((s) => { const left = Math.max(0, s.limit - (F.buy[s.id] || 0)); return { ...s, left, can: left > 0 && F.fc >= s.cost }; }); }
  // v746 끝내고 안 받은 축제 임무 — 날(오늘 임무) · 축제가 바뀌기 바로 전에 넣어 준다
  festMiss(F, books) { const B = festBooks(F); let n = 0; for (const b of books) for (const id of B[b].claimable()) { for (const [k, v] of Object.entries(B[b].defs.get(id).rew)) { if (k === 'fc') F.fc = (F.fc || 0) + v; else this.S.wallet[k] = (this.S.wallet[k] || 0) + v; } B[b].claim(id); n++; } return n; }
  // v746 지난 축제 F의 남은 물건 → 그 축제 교환소에서 살 수 있던 만큼 저절로(진열 순서대로). 바꾼 것이 없으면 null
  festLeft(F) {
    const out = { n: 0, cost: 0, give: {} }; F.buy ??= {};
    for (const s of FEST_SHOP) { const n = Math.min(Math.max(0, s.limit - (F.buy[s.id] || 0)), Math.floor((F.fc || 0) / s.cost)); if (!(n > 0)) continue; F.fc -= s.cost * n; F.buy[s.id] = (F.buy[s.id] || 0) + n; out.n += n; out.cost += s.cost * n; for (const [k, v] of Object.entries(s.give)) { out.give[k] = (out.give[k] || 0) + v * n; this.S.wallet[k] = (this.S.wallet[k] || 0) + v * n; } }
    return out.n ? out : null;
  }
  festBuyAll() { return this.festLeft(this.festSt()); }   // 지금 축제 물건으로 살 수 있는 만큼 모두
  festBuy(id, n = 1) {
    const s = festShopById(id), F = this.festSt(); n = Math.floor(n);
    if (!s || !(n >= 1) || (F.buy[id] || 0) + n > s.limit || F.fc < s.cost * n) return null;
    F.fc -= s.cost * n; F.buy[id] = (F.buy[id] || 0) + n;
    const give = Object.fromEntries(Object.entries(s.give).map(([k, v]) => [k, v * n])); this.festGive(give);
    return { id, n, give, cost: s.cost * n };
  }
  // 축제 두목 — 하루 한 번 · FEST_BOSS.ms · 쓰러지지 않는 두목(장 두목 무늬를 빌림) · 넣은 피해 = 점수(월드보스와 같은 셈) · 등급마다 축제 물건
  festBossWhy() { const dk = dayKey(this.now); if (!festAt(dk).on) return '축제 때만 나와요'; return this.festSt().bDay === dk ? '오늘은 다 했어요' : ''; }
  festBossDef(L) {
    const A = festAt(dayKey(this.now)), D = A.fest, mob = (lv, k) => ({ lv, kind: k, w: 1 });
    return { title: `축제 두목 · ${D.boss}`, clear: 'timeoutWin', limitMs: FEST_BOSS.ms, boss: true, map: makeSideMap(9300 + D.ch, CB.arena),
      fams: { b: { mobs: [mob(L, 'boss')], keep: 0, coolMs: 1e12 }, a: { mobs: [mob(L, 'mob')], keep: 0, coolMs: 1e12 } } };
  }
  festBossMobs(F) { const D = festAt(dayKey(this.now)).fest; for (const m of F.mobs) { m.hp = 1e15; m.st = { ...m.st, hp: 1e15 }; m.cb = { ch: D.ch, pats: CHBOSS[D.ch].pats, phase: 1, gg: 0 }; m.name = D.boss; } }
  festBossRef(L) { return WB.refTryDmg(L) * FEST_BOSS.ms / WBOSS.fightMs; }   // 기준 무인이 60초에 넣는 피해
  festBossEnd(F, L) {
    const S = this.festSt(), dmg = Math.round(F.dmgOut * WBF.sideX), score = WB.bossScore(dmg, L), G = festGrade(dmg / this.festBossRef(L));
    const give = { fc: G.fc, ...(G.tix ? { 'ticket:gear': G.tix } : {}) }; this.festGive(give);
    const nb = score > S.best; if (nb) { S.best = score; S.bestG = G.g; }
    this.festOn('fboss');
    return { dmg, score, grade: G.g, fc: G.fc, tix: G.tix || 0, best: S.best, newBest: nb, fest: festAt(dayKey(this.now)).fest.id };
  }
  canDungeon(type, kind) {
    const S = this.S;
    if (this.busy()) return '다른 싸움 중이에요';
    if (type === 'daily') {
      const D = DAILY_DUNGEONS[kind];
      if (!D) return '없는 던전이에요';
      if (S.hero.lv < D.unlockLv) return `Lv ${D.unlockLv}부터`;
      if ((S.dungeons.runs[kind] || 0) >= DAILY_RUNS) return '오늘은 다 했어요';
      if (ID.staminaNow(S.stamina.daily, this.now) < 1) return '입장권이 없어요';
    } else if (type === 'job') {
      const n = S.hero.adv + 1;
      if (n >= JOB_LV.length) return '전직을 다 했어요';
      if (S.hero.lv < JOB_LV[n]) return `Lv ${JOB_LV[n]}부터`;
    } else if (type === 'wboss') {
      const W = S.wb; if (W && W.day === String(dayKey(this.now)) && W.used >= WBOSS.tries) return '오늘은 다 했어요';
    } else if (type === 'graid') {
      if (!S.guildId) return '문파에 들면';
      if (this.graidState().used >= GRAID.weekTries) return '이번 주는 다 했어요';
    } else if (type === 'fest') { const w = this.festBossWhy(); if (w) return w;   // v636 축제 두목
    } else if (type === 'field') {   // v653 성혼 필드
      const f = this.fieldNow();
      if (!f.cur) return f.next ? `별 합 ${f.next.need} · Lv ${f.next.lv}부터` : '성혼 필드가 없어요';
      if (f.tix < 1) return '입장권이 없어요';
    } else if (type === 'tower') { if (this.towerSt().best >= TOWER_MAX) return '끝까지 올랐어요';   // v654 엔진도 끝에서 멈춤(전엔 화면만 단추를 숨겼다)
    } else if (type !== 'tower') return '없는 던전이에요';
    return '';
  }
  enterDungeon(type, kind) {
    if (this.canDungeon(type, kind)) return false;
    this.shelveFor();   // v852
    if (type !== 'daily' && type !== 'field') this.outfitGo();   // v634 탑 · 월드보스 · 문파 토벌 · 전직은 두목 차림(v653 성혼 필드는 사냥 차림)
    const S = this.S, L = S.hero.lv, D = type === 'daily' ? DAILY_DUNGEONS[kind] : null;
    if (type === 'daily') { ID.useStamina(S.stamina.daily, this.now); S.dungeons.runs[kind] = (S.dungeons.runs[kind] || 0) + 1; }
    if (type === 'field') ID.useStamina(S.stamina.field, this.now);   // v653
    if (type === 'graid') this.graidState().used++;
    if (type === 'fest') { const FS = this.festSt(); FS.bDay = dayKey(this.now); FS.bN++; }   // v636
    if (type === 'wboss') { const W = (S.wb ??= { day: '', used: 0, best: 0, week: 0, total: 0 }); if (W.week !== S.qWeek) { W.week = S.qWeek; W.total = 0; W.best = 0; } WB.useTry(W, String(dayKey(this.now))); }
    const mob = (lv, kind2 = 'mob', w = 1) => ({ lv, kind: kind2, w });
    let title, clear, need = 0, limitMs, map, fams, hpX = 1, wipeN = 0, boss = false, extra = {};
    if (type === 'daily') {
      title = D.name; clear = D.clear; limitMs = D.timeMs;
      const X = DG_SIDE[kind];
      if (clear === 'kills') { need = X.need; map = makeSideMap(7000 + L, { w: 16000, tiers: 2 }); fams = { a: { mobs: [mob(L)], keep: X.keep, coolMs: X.coolMs } }; }
      else if (clear === 'boss') { need = 1; boss = true; hpX = X.hpX; map = makeSideMap(7100 + L, { w: 14000, tiers: 1 }); fams = { a: { mobs: [mob(L)], keep: X.adds, coolMs: 4000 }, b: { mobs: [mob(L, 'boss')], keep: 0, coolMs: 1e12 } }; }
      else if (clear === 'survive') { map = makeSideMap(7200 + L, { w: 12000, tiers: 2 }); fams = { a: { mobs: [mob(L + X.lvUp, 'mob', X.mobW), mob(L, 'elite', X.eliteW)], keep: X.keep, coolMs: X.coolMs } }; }
      else if (clear === 'score') { ({ map, fams } = this.sgSetup(L)); extra.sg = { phase: 0, stack: 0, at: 0, bossMs: null }; }   // v636 기세동
      else { wipeN = need = X.n; map = makeSideMap(7300 + L, { w: 18000, tiers: 2 }); fams = { a: { mobs: [mob(L)], keep: X.n, coolMs: 1e12 } }; }
    } else if (type === 'wboss') {   // v535 월드보스 — 쓰러지지 않는 거대 두목 · 90초 동안 넣은 피해 = 점수
      title = `월드보스 · ${WBF.name}`; clear = 'timeoutWin'; limitMs = WBOSS.fightMs; boss = true;
      map = makeSideMap(9100, CB.arena); fams = { b: { mobs: [mob(L, 'boss')], keep: 0, coolMs: 1e12 }, a: { mobs: [mob(L)], keep: 0, coolMs: 1e12 } };
    } else if (type === 'graid') {   // v550 문파 토벌
      const ch = this.graidBoss(); title = `문파 토벌 · ${CHBOSS[ch].name}`; clear = 'timeoutWin'; limitMs = GRAID.fightMs; boss = true; extra.ch = ch;
      map = makeSideMap(9200 + ch, CB.arena); fams = { b: { mobs: [mob(L, 'boss')], keep: 0, coolMs: 1e12 }, a: { mobs: [mob(L)], keep: 0, coolMs: 1e12 } };
    } else if (type === 'field') {   // v653 성혼 필드 — 90초 사냥 · 끝나면 경험치(필드 배율 × 처치 수 구간)
      const F0 = this.fieldNow(); title = `성혼 필드 ${FIELD.roman[F0.idx] || F0.idx + 1}`; clear = 'timeoutWin'; limitMs = FIELD.ms; extra.fx = F0.cur.expX; extra.fi = F0.idx;
      map = makeSideMap(7700 + F0.idx, { w: 16000, tiers: 2 }); fams = { a: { mobs: [mob(L)], keep: FIELD.keep, coolMs: FIELD.coolMs } };
    } else if (type === 'fest') { ({ title, clear, limitMs, boss, map, fams } = this.festBossDef(L));   // v636 축제 두목
    } else if (type === 'tower') {
      const f = S.tower.best + 1;
      title = `무한의 탑 ${f}층`; clear = 'wipe'; limitMs = 60000; wipeN = need = 4; hpX = ID.towerX(f); extra.floor = f;
      map = makeSideMap(TOWER_MAP, { w: 10000, tiers: 1 }); fams = { a: { mobs: [mob(ID.towerLv(f))], keep: 4, coolMs: 1e12 } };   // v650 몹은 그 층 레벨 · 지도는 모든 층 같게
    } else {
      const n = S.hero.adv + 1;
      title = `${n}차 전직 던전`; clear = 'boss'; need = 1; boss = true; limitMs = 90000; hpX = JOB_DUNGEON[n].hpX; extra.n = n;
      map = makeSideMap(7500 + n, { w: 14000, tiers: 1 }); fams = { b: { mobs: [mob(JOB_LV[n], 'boss')], keep: 0, coolMs: 1e12 } };
    }
    const F = new SideFight({ lv: L, dungeon: type, map, fams, wb: type === 'wboss' }, this.fighter(), this.rng.u32(), { auto: S.auto !== false, autoDodge: S.dodge !== false });
    if (boss) F.spawn('b', { p: 0, x: Math.round(map.w * 0.75) });
    if (wipeN) F.famState.a.keep = 0;   // 다 잡기: 처음 자리 몹만 · 다시 나오지 않음
    if (hpX !== 1) for (const m of F.mobs) { m.hp = Math.round(m.hp * hpX); m.st = { ...m.st, hp: m.hp }; }
    if (type === 'graid') for (const m of F.mobs) { m.hp = 1e15; m.st = { ...m.st, hp: 1e15 }; const D = CHBOSS[extra.ch]; m.cb = { ch: extra.ch, pats: D.pats, phase: 1, gg: 0 }; m.name = D.name; }
    if (type === 'fest') this.festBossMobs(F);   // v636
    if (type === 'wboss') for (const m of F.mobs) { m.hp = 1e15; m.st = { ...m.st, hp: 1e15 }; m.cb = { ch: 0, wb: true, pats: WBF.pats, phase: 1, gg: 0 }; m.name = WBF.name; }
    F.limitMs = limitMs;
    this.dg = { type, kind, title, clear, need, limitMs, F, ...extra };
    this.feed.push({ k: 'dungeon-start', type, kind, title });
    return true;
  }
  dgStatus() {
    const d = this.dg; if (!d) return null;
    const F = d.F, left = Math.max(0, d.limitMs - F.t);
    let p = 0, label = '';
    if (d.clear === 'kills') { p = F.kills / d.need; label = `처치 ${Math.min(F.kills, d.need)} / ${d.need}`; }
    else if (d.clear === 'boss') { const b = F.mobs.find((m) => m.kind === 'boss'); const r = b ? b.hp / b.st.hp : 0; p = 1 - r; label = `두목 체력 ${Math.ceil(r * 100)}%`; }
    else if (d.clear === 'wipe') { p = 1 - F.mobs.length / d.need; label = `남은 적 ${F.mobs.length} / ${d.need}`; }
    else if (d.clear === 'timeoutWin') { p = F.t / d.limitMs; const dmg = Math.round(F.dmgOut * WBF.sideX); label = d.type === 'graid' ? `피해 ${dmg}` : `피해 ${dmg} · 점수 ${WB.bossScore(dmg, this.S.hero.lv)}`; }
    else if (d.sg) ({ p, label } = this.sgLabel(d));   // v636 기세동
    else { p = F.t / d.limitMs; label = F.deaths ? '쓰러짐 — 실패' : `쓰러지지 말고 버티기 · ${Math.ceil(left / 1000)}초`; }
    return { title: d.title, type: d.type, kind: d.kind, clear: d.clear, p: Math.max(0, Math.min(1, p)), label, leftMs: left, ...(d.sg ? { sg: this.sgView(d) } : {}) };
  }
  dgCheck() {
    const d = this.dg, F = d.F;
    if (d.clear === 'kills' && F.kills >= d.need) return true;
    if (d.clear === 'boss' && F.killsBy.boss) return true;
    if (d.clear === 'score' && d.sg?.phase === 1 && F.killsBy.boss) return true;   // v636 기세동 두목
    if (d.clear === 'wipe' && F.mobs.length === 0) return true;
    if (d.clear === 'survive' && F.deaths > 0) return false;
    if (F.t >= d.limitMs) return d.clear === 'survive' || d.clear === 'timeoutWin';
    return null;
  }
  huntDungeon(ms) {
    const F = this.dg.F, end = F.t + ms;
    let r = null;
    while (F.t < end) { F.step(); if (this.dg.sg) this.sgStep(); r = this.dgCheck(); if (r !== null) break; }
    this.lastEvents = F.events; this.lastFight = F; F.events = [];
    if (r !== null) this.endDungeon(r);
    return 0;
  }
  // 포기(나가기) — 실패로 끝(입장권은 이미 씀)
  leaveDungeon() { if (!this.dg) return false; this.endDungeon(false, true); return true; }
  endDungeon(cleared, gaveUp = false) {
    const d = this.dg, S = this.S, F = d.F, L = S.hero.lv, out = { gold: 0, exp: 0, tix: 0, stones: 0 };
    this.dg = null; this.dirtyStats = true; this.outfitBack();   // v634
    if (d.sg) Object.assign(out, { stack: d.sg.stack, bossMs: d.sg.phase ? F.t - d.sg.at : null, star: 0 });   // v636 기세동(못 잡아도 기록은 보여 준다)
    if (cleared && d.type === 'daily') {
      const R = DAILY_DUNGEONS[d.kind].reward;
      if (R.expMin) { out.exp = Math.round(R.expMin * KILLS_PER_MIN * mobExp(L, 'mob', L)); this.addExp(out.exp); }
      if (R.goldMin) { out.gold = Math.round(R.goldMin * KILLS_PER_MIN * goldPerMob(L)); S.wallet.gold += out.gold; }
      if (R.gearTickets) { out.tix = R.gearTickets; S.wallet['ticket:gear'] = (S.wallet['ticket:gear'] || 0) + out.tix; }
      if (R.stones) { out.stones = R.stones; S.wallet['item:stone'] = (S.wallet['item:stone'] || 0) + out.stones; }
      if (R.surge) this.sgEnd(d, out);   // v636 기세동 — 별 따라
      (S.dungeons.best ??= {})[d.kind] = true;
      this.emit('dungeon', { kind: 1 });
    } else if (cleared && d.type === 'field') {   // v653 성혼 필드
      const band = ID.fieldBand(F.kills); out.exp = Math.round(F.kills * mobExp(L, 'mob', L) * d.fx * band); out.band = band; out.fx = d.fx; this.addExp(out.exp);
      if (d.fi >= FIELD.rst.from) { S.fieldN = (S.fieldN || 0) + 1; if (S.fieldN % FIELD.rst.every === 0) { out.restore = 1; S.wallet['item:restore'] = (S.wallet['item:restore'] || 0) + 1; } }   // v654
      (S.dungeons.best ??= {}).field = true; this.emit('dungeon', { kind: 1 });
    } else if (cleared && d.type === 'tower') { const T = this.towerSt(); T.best = Math.max(T.best, d.floor); this.emit('tower', { n: T.best }); if (towerMsReward(d.floor) && !T.ms.includes(d.floor)) out.chest = d.floor; }
    else if (d.type === 'wboss') {   // 나가도 넣은 만큼은 점수
      const W = S.wb, dmg = Math.round(F.dmgOut * WBF.sideX), score = WB.bossScore(dmg, L);
      W.total += score; W.best = Math.max(W.best, score); out.dmg = dmg; out.score = score; out.best = W.best; out.total = W.total;
      if (score > 0 && !(W.td?.day === W.day && W.td.score >= score)) W.td = { day: W.day, score, dmg };   // v733 오늘 가장 잘한 한 번 — 소탕의 기준
      out.blood = this.exEarn('blood', EX_EARN.blood.try);   // v635 혈전패
      this.emit('wboss');
    }
    else if (d.type === 'graid') { out.dmg = Math.round(F.dmgOut * WBF.sideX); out.ch = d.ch; const R = this.graidState(); if (out.dmg > (R.td || 0)) R.td = out.dmg; out.merit = this.exEarn('merit', EX_EARN.merit.graidTry); this.emit('graid'); }   // v550 나가도 넣은 만큼
    else if (d.type === 'fest') Object.assign(out, this.festBossEnd(F, L));   // v636 나가도 넣은 만큼
    else if (cleared && d.type === 'job') { this.hero.clearDungeon(JOB_ADV[d.n].dungeon); this.hero.advance(); this.emit('dungeon', { job: d.n }); this.feed.push({ k: 'advance', n: d.n }); }
    const res = { k: 'dungeon-end', type: d.type, kind: d.kind, title: d.title, cleared, gaveUp, ms: F.t, kills: F.kills, deaths: F.deaths, floor: d.floor, n: d.n, ...out };
    this.feed.push(res); this.lastDg = res;
    return res;
  }
  // ── v636 기세동 ── 앞 30초 몹(처치마다 기세 1단 · 단마다 피해 +SURGE.per‰) → 몹이 물러나고 두목 · 두목을 잡은 시간 = 별
  //   기세는 SideFight.dmgX(무인 피해 배율)로만 얹는다 · 최고 기록은 S.surge(처음 열 때 생김)
  surgeSt() { return (this.S.surge ??= { best: 0, star: 0 }); }
  sgSetup(L) {
    const map = makeSideMap(7600 + L, { w: 16000, tiers: 2 });
    return { map, fams: { a: { mobs: [{ lv: L, kind: 'mob', w: 1 }], keep: SURGE.keep, coolMs: SURGE.coolMs }, b: { mobs: [{ lv: L, kind: 'boss', w: 1 }], keep: 0, coolMs: 1e12 } } };
  }
  sgStep() {
    const d = this.dg, F = d.F, G = d.sg;
    if (G.phase !== 0) return;
    G.stack = Math.min(SURGE.cap, F.kills); F.dmgX = 1 + (G.stack * SURGE.per) / 1000;
    if (F.t < SURGE.phaseMs) return;
    G.phase = 1; G.at = F.t;
    F.mobs = F.mobs.filter((m) => m.fam !== 'a'); F.famState.a.keep = 0; F.hero.target = -1;
    const H = F.hero, P = F.def.map.plats[Math.max(0, H.plat)] || F.def.map.plats[0];
    F.spawn('b', { p: Math.max(0, H.plat), x: Math.min(P.x1 - 600, H.x + 1800) });
    const b = F.mobs[F.mobs.length - 1]; if (SURGE.bossHpX !== 1) { b.hp = Math.round(b.hp * SURGE.bossHpX); b.st = { ...b.st, hp: b.hp }; }
    F.events.push(['sg-boss', F.t, b.id]);
  }
  sgView(d) { const G = d.sg, F = d.F; return { phase: G.phase, stack: G.stack, cap: SURGE.cap, dmgP: (G.stack * SURGE.per) / 10, leftMs: G.phase ? Math.max(0, d.limitMs - F.t) : Math.max(0, SURGE.phaseMs - F.t), bossMs: G.phase ? F.t - G.at : 0 }; }
  sgLabel(d) {
    const G = d.sg, F = d.F;
    if (!G.phase) return { p: F.t / SURGE.phaseMs, label: `몹을 잡아 기세 쌓기 · ${G.stack}단` };
    const b = F.mobs.find((m) => m.kind === 'boss'), r = b ? b.hp / b.st.hp : 0;
    return { p: 1 - r, label: `두목 ${Math.ceil(r * 100)}% · ${((F.t - G.at) / 1000).toFixed(1)}초` };
  }
  sgEnd(d, out) {
    const S = this.S, L = S.hero.lv, ms = d.F.t - d.sg.at, star = surgeStar(ms), T = this.surgeSt();
    out.star = star;
    if (!star) return;
    out.gold = Math.round(SURGE.goldMin[star - 1] * KILLS_PER_MIN * goldPerMob(L)); S.wallet.gold += out.gold;
    out.heart = SURGE.heart[star - 1]; S.wallet['item:heart'] = (S.wallet['item:heart'] || 0) + out.heart;
    if (!T.best || ms < T.best) { T.best = ms; out.record = 1; }
    T.star = Math.max(T.star, star);
  }
  // 같은 던전을 화면 없이 끝까지(소탕 · 봇)
  runNow(type, kind) {
    if (this.onField()) return this.aside(() => this.runNow(type, kind));   // v852
    if (!this.enterDungeon(type, kind)) return null;
    for (let i = 0; i < 4000 && this.dg; i++) this.huntDungeon(1000);
    if (this.dg) this.endDungeon(false);
    const r = this.lastDg;
    this.feed = this.feed.filter((f) => f.k !== 'dungeon-start' && f !== r);
    return { cleared: r.cleared, ...r };
  }
  // v686 남는 원정권 — 하루 한 장씩 들어오는데 원정은 한 번에 하나라 쌓인다. 5장은 남기고 2장마다 시간 티켓 1장
  expedTradeN() { return Math.max(0, Math.floor(((this.S.wallet['ticket:exped'] || 0) - EXPED_TRADE.keep) / EXPED_TRADE.per)); }
  expedTrade(n = Infinity) {
    const k = Math.min(Math.floor(n), this.expedTradeN()); if (!(k > 0)) return null;
    const W = this.S.wallet; W['ticket:exped'] -= k * EXPED_TRADE.per; W['ticket:time'] = (W['ticket:time'] || 0) + k;
    return { n: k, paid: k * EXPED_TRADE.per };
  }
  startExped(h) { return ID.startExpedition(this.S.exped, h, this.now, this.S.wallet); }
  claimExped() { const r = ID.claimExpedition(this.S.exped, this.now); if (r) this.giveHuntMin(r.huntMin); return r; }
  // ── 경쟁(미리보기: 서버 없이 같은 엔진으로) ──
  // 월드보스 한 번(90초) — 넣은 피해 → 보스 점수 · 하루 3번 · 주간 합계
  // v734 문파 토벌 소탕 — 이번 주 한 번 직접 쳤으면, 이번 주 가장 큰 피해로 한 번(몇 번이고 — 세지면 다시 직접)
  graidSweepCan() { const R = this.graidState(); return R.td > 0 && !this.canDungeon('graid') ? GRAID.weekTries - R.used : 0; }
  graidSweep() {
    if (!this.graidSweepCan()) return null;
    const R = this.graidState(); R.used++; const merit = this.exEarn('merit', EX_EARN.merit.graidTry) || 0; this.emit('graid');
    return { dmg: R.td, merit, left: GRAID.weekTries - R.used };
  }
  // v733 월드보스 소탕 — 오늘 한 번 직접 쳤으면 남은 번은 싸움 없이 오늘 가장 좋은 점수로(혈전패 · 패스 · 임무는 번마다 그대로)
  wbSweepCan() { const W = this.S.wb, dk = String(dayKey(this.now)); return !this.busy() && W && W.day === dk && W.week === this.S.qWeek && W.td?.day === dk && W.td.score > 0 ? Math.max(0, WBOSS.tries - W.used) : 0; }
  wbSweep() {
    const n = this.wbSweepCan(); if (!n) return null;
    const W = this.S.wb, out = { n, score: W.td.score, blood: 0 };
    for (let i = 0; i < n; i++) { WB.useTry(W, W.day); W.total += out.score; out.blood += this.exEarn('blood', EX_EARN.blood.try) || 0; this.emit('wboss'); }
    return { ...out, total: W.total };
  }
  wbossFight() { const r = this.runNow('wboss'); return r ? { dmg: r.dmg, score: r.score, deaths: r.deaths } : null; }
  // 대결 상대 셋(미리보기: 내 레벨 근처 기준 무인 — 서버가 붙으면 다른 무인의 방어 덱)
  // v548 진짜 상대 — 서버에서 받은 방어 덱(점수가 가까운 무인) · 있을 수 없는 덱(레벨 · 직업 · 전투력이 표준의 6배 넘음)은 뺀다
  // 덱 하나 고르기 — 있을 수 없는 덱이면 null · 쓸 것만 남긴 모양({ uid, name, f, score, lk })으로
  deckClean(x) {
    const f = x && x.f, st = f && f.st;
    if (!f || !JOBS[f.job] || !Number.isInteger(f.lv) || f.lv < 1 || f.lv > LEVEL_MAX || !st || !(st.atk > 0) || !(st.hp > 0) || !Object.values(st).every((v) => typeof v === 'number' && Number.isFinite(v))) return null;
    if (!(power(f, 'pvp') <= stdPower(f.lv, 'pvp', f.job) * POWER_SLACK * 2)) return null;
    return { uid: String(x.uid), name: String(x.name || '무인').slice(0, 12), f: { lv: f.lv, job: f.job, kind: 'hero', st: f.st }, score: x.score | 0,
      lk: Object.fromEntries(Object.entries(f.lk || {}).filter(([sl, gr]) => SLOTS.includes(sl) && Number.isInteger(gr) && gr >= 0 && gr <= 6)) };   // v566 외형(있는 칸 · 0~6만)
  }
  setPvpReal(list) {
    this.pvpReal = (list || []).map((x) => this.deckClean(x)).filter(Boolean).slice(0, 3);
    return this.pvpReal.length;
  }
  // ── 동행 토벌 ── 오늘 남은 횟수 · 깬 최고 단계 · 다음 단계
  partyRec() { const S = this.S, dk = dayKey(this.now), P = (S.party ??= { day: dk, runs: 0, best: 0 }); if (P.day !== dk) { P.day = dk; P.runs = 0; } return P; }
  partyState() { const P = this.partyRec(); return { left: Math.max(0, PARTY.runsPerDay - P.runs), best: P.best, tier: P.best + 1, top: this.partyTop() }; }
  // v780 갈 수 있는 가장 높은 단계 — 보통은 최고 + 1. 두목이 나보다 20레벨 넘게 낮은 동안은 한 번에 다섯 단계까지(늦게 시작한 Lv 136이 Lv 15 두목부터 하루 두 단계씩 올랐다)
  partyTop() { const b = this.partyRec().best; let t = b + 1; while (t < b + PARTY.jump && 10 + 5 * (t + 1) <= this.S.hero.lv - PARTY.jumpLv) t++; return t; }
  deckPower(d) { return d && d.f ? power(d.f, 'pve') : 0; }   // 덱의 사냥 전투력(화면에 보이는 값)
  // 연습 동행 셋(서버 없이 · 내 레벨 근처 기준 무인) — 날마다 직업이 돈다
  partyBots() {
    const L = this.S.hero.lv, seed = dayKey(this.now);
    return ['낭인', '협객', '고수'].map((name, i) => {
      const f = refPlayer(Math.max(1, Math.min(LEVEL_MAX, Math.round(L * (0.95 + 0.05 * i)))), ['sword', 'spear', 'fist', 'bow', 'mage'][(seed + i * 2) % 5] || 'sword');
      return { uid: `bot${i}`, name, f: { lv: f.lv, job: f.job, kind: 'hero', st: f.st }, pw: power(f, 'pve'), bot: true };
    });
  }
  // v732 동행 토벌 알아서 — 가장 센 동행 둘과 남은 횟수만큼. 지면 횟수가 그냥 사라지므로 먼저 다른 씨앗으로 세 번 가늠해 다 깨는 단계로만(새 단계 → 안 되면 깬 단계 · 둘 다 안 되면 남겨 둔다)
  partyAuto() {
    if (this.S.hero.lv < PARTY.openLv || this.busy() || !this.partyState().left) return null;
    if (this.onField()) return this.aside(() => this.partyAuto());   // v852
    const team = [...(this.pvpReal || []), ...this.partyBots()].map((x) => this.deckClean(x)).filter(Boolean).sort((a, b) => this.deckPower(b) - this.deckPower(a)).slice(0, PARTY.allies);
    const me = this.fighter(), fs = team.map((a) => ({ ...refPlayer(a.f.lv, a.f.job), st: a.f.st })), out = { n: 0, up: 0 };
    const sure = (t) => [1, 2, 3].every((s) => runParty({ mobLv: partyLv(t), hpX: partyHpX(t), timeMs: PARTY.timeMs }, me, fs, s * 7919 + t).cleared);
    while (this.partyState().left) {
      const P = this.partyState(), t = Array.from({ length: P.top - P.best }, (_, i) => P.top - i).find(sure) || (P.best && sure(P.best) ? P.best : 0); if (!t) break;
      const r = this.partyFight(t, team); if (!r) break; out.n++; if (r.rewards?.first) out.up += r.rewards.n;
    }
    return out.n ? out : null;
  }
  // 한 번 싸우기 — tier: 1 ~ 최고 + 1 · allies: 덱 0~2개(대결 덱과 같은 모양 { uid, name, f: { lv, job, st, lk } })
  //   싸우면 이기든 지든 오늘 횟수 하나(문파 토벌처럼 — 져도 얼마나 모자랐는지 보이므로 공짜로 되풀이하지 못하게)
  //   → { cleared, timeMs, share: [나 %, 동행1 %, 동행2 %], rewards: { tix, stones, pal, first } | null, ... }
  partyFight(tier, allies = []) {
    const P = this.partyRec(); tier = tier | 0;
    if (P.runs >= PARTY.runsPerDay || tier < 1 || tier > this.partyTop() || this.busy()) return null;
    if (this.onField()) return this.aside(() => this.partyFight(tier, allies));   // v852
    const team = (Array.isArray(allies) ? allies : []).slice(0, PARTY.allies).map((x) => this.deckClean(x)).filter(Boolean)
      .filter((a, i, T) => T.findIndex((b) => b.uid === a.uid) === i);   // 같은 무인을 두 번 데려갈 수는 없다
    // 동행은 그 레벨 표준 무공 세트로 친다(덱에는 능력치만 있다)
    const fs = team.map((a) => ({ ...refPlayer(a.f.lv, a.f.job), st: a.f.st }));
    const lv = partyLv(tier), r = runParty({ mobLv: lv, hpX: partyHpX(tier), timeMs: PARTY.timeMs }, this.fighter(), fs, this.rng.u32());
    P.runs++; this.passAdd(PASS_PTS.party);   // 강호 패스 점수(이기든 지든 한 번)
    const sum = r.dmg.reduce((a, b) => a + b, 0) || 1, share = r.dmg.map((d) => Math.round((d * 1000) / sum) / 10);
    let rewards = null;
    if (r.cleared) {
      const first = tier > P.best, n = first ? tier - P.best : 1, R0 = first ? PARTY.rew.first : PARTY.rew.again, RW = { tix: R0.tix * n, stones: R0.stones * n, pal: R0.pal * n }, W = this.S.wallet;   // v780 건너뛴 단계의 처음 보상도 모두
      if (first) P.best = tier;
      W['ticket:gear'] = (W['ticket:gear'] || 0) + RW.tix; W['item:stone'] = (W['item:stone'] || 0) + RW.stones;
      if (RW.pal) W['ticket:pal'] = (W['ticket:pal'] || 0) + RW.pal;
      rewards = { ...RW, first, n };
      this.emit('party', { n: P.best });   // v612 업적 · 길잡이
    }
    return { cleared: r.cleared, timeMs: r.timeMs, share, rewards, tier, lv, dmg: r.dmg, hp0: r.hp0, deaths: r.deaths, left: PARTY.runsPerDay - P.runs,
      allies: team.map((a) => ({ name: a.name, job: a.f.job, lv: a.f.lv, lk: a.lk || null })) };
  }
  // v569 즐겨찾기 무인(최대 20) · 친선 대결(점수 · 횟수와 상관없이 그 덱과 겨뤄 보기 — 기록 남지 않음)
  toggleFav(uid, name) {
    const F = (this.S.favs ??= []), i = F.findIndex((x) => x.uid === uid);
    if (i >= 0) { F.splice(i, 1); return false; }
    if (F.length >= 20) return null;
    F.push({ uid: String(uid).slice(0, 64), name: String(name || '무인').slice(0, 12) }); return true;
  }
  // v571 연속 처치 최고(화면이 센다) — 최고 기록 · 업적
  comboMark(n) { const S = this.S; if (n > (S.comboBest || 0)) S.comboBest = n; this.emit('combo', { n }); }
  isFav(uid) { return (this.S.favs || []).some((x) => x.uid === uid); }
  pvpFriendly(opp) {
    const save = this.pvpReal; if (!this.setPvpReal([opp])) { this.pvpReal = save; return null; }
    const o = this.pvpReal[0]; this.pvpReal = save; this.emit('friendly');   // v571
    const me = this.fighter(), log = [], r = PV.duel(me, o.f, this.rng.u32(), log);
    return { ...r, d: 0, friendly: true, score: this.S.pvp?.score ?? PVP.start, tier: PV.tierOf(this.S.pvp?.score ?? PVP.start).name, log, opp: { name: o.name, job: o.f.job, lv: o.f.lv, hp: o.f.st.hp, real: true, lk: o.lk || null }, myHp: me.st.hp };
  }
  // v563 복수 — 방어에서 진 상대(그 덱)와 바로 겨룬다(오늘 횟수 하나). 이기면 그 기록에 「복수함」
  pvpRevenge(logIdx, opp) {
    const P = this.S.pvp, L = P?.log?.[logIdx];
    if (!L || !L.def || L.win || L.rev || !L.by || !opp || opp.uid !== L.by) return null;
    if (!this.setPvpReal([opp])) return null;
    const r = this.pvpFight(0);
    if (r) { const L2 = P.log.find((x) => x === L) || L; L2.rev = r.win ? 1 : 2; r.revenge = true; if (r.win) this.emit('revenge'); }   // v571
    return r;
  }
  // 내 방어 덱 — 대결이 쓰는 것만(레벨 · 직업 · 능력치)
  pvpDeck() {   // v566 외형(부위마다 보이는 등급)도 — 상대 화면에 내 모습으로
    const f = this.fighter(false), E = this.lookEq(), lk = {}; for (const sl of SLOTS) if (E[sl]) lk[sl] = E[sl].g;
    return JSON.stringify({ lv: f.lv, job: f.job, st: f.st, lk });
  }
  // 받은 공격 기록 — 내 점수에 더하고 「지난 대결」에 방어로
  pvpDefend(list) {
    const P = (this.S.pvp ??= { score: PVP.start, day: '', used: 0, log: [] });
    let sum = 0;
    for (const x of list || []) { const d = Math.max(-20, Math.min(3, x.d | 0)); sum += d; P.log = [{ name: String(x.name || '무인').slice(0, 12), win: !x.win, d, def: 1, by: x.by ? String(x.by).slice(0, 64) : undefined }, ...P.log].slice(0, 10); }
    P.score = Math.max(0, P.score + sum); this.pvpMark();
    return sum;
  }
  pvpOpponents() {
    const S = this.S, P = (S.pvp ??= { score: PVP.start, day: '', used: 0, log: [] });
    const L = S.hero.lv, seed = dayKey(this.now) * 7 + P.used;
    const real = (this.pvpReal || []).map((o) => ({ ...o, pw: power(o.f, 'pvp'), real: true }));
    return [...real, ...[0.85, 1, 1.2].map((x, i) => {
      const f = refPlayer(Math.max(1, Math.min(150, Math.round(L * (0.95 + 0.05 * i)))), ['sword', 'spear', 'fist', 'bow', 'mage'][(seed + i) % 5] || 'sword');
      f.st = { ...f.st, atk: Math.round(f.st.atk * x), hp: Math.round(f.st.hp * x) };
      return { name: ['낭인', '협객', '고수'][i], f, pw: power(f, 'pvp'), score: P.score + (i - 1) * 40 };
    })].slice(0, 3);
  }
  pvpFight(i) {
    const S = this.S, P = (S.pvp ??= { score: PVP.start, day: '', used: 0, log: [] });
    const opp = this.pvpOpponents()[i];
    if (!opp || !PV.useTry(P, String(dayKey(this.now)))) return null;
    const me = this.fighter(), log = [], r = PV.duel(me, opp.f, this.rng.u32(), log);   // v539 화면이 다시 보여 줄 기록
    const sd = PV.scoreDelta(r.win, power(me, 'pvp'), opp.pw), d = sd.atk;
    P.score = Math.max(0, P.score + d); this.pvpMark();
    P.log = [{ name: opp.name, win: r.win, d }, ...P.log].slice(0, 10);
    this.emit('pvp');
    const fame = this.exEarn('fame', r.win ? EX_EARN.fame.win : EX_EARN.fame.lose);   // v635 명성
    return { ...r, d, fame, score: P.score, tier: PV.tierOf(P.score).name, log, opp: { name: opp.name, job: opp.f.job, lv: opp.f.lv, hp: opp.f.st.hp, real: !!opp.real, lk: opp.lk || null }, myHp: me.st.hp, oppUid: opp.uid || null, defD: sd.def };
  }
  // v731 이길 확률 — 같은 싸움을 다른 씨앗으로 25번(1ms쯤 · 점수 · 횟수 · 난수에는 손대지 않는다). 전투력 비로는 맞지 않았다: 0.85배 상대에게 46%
  pvpOdds(o) {
    const me = this.fighter(), k = `${power(me, 'pvp')}|${me.st.hp}|${o.pw}|${o.f.job}|${o.f.st.hp}|${o.name}`, C = (this._odds ??= new Map()); if (C.has(k)) return C.get(k);
    let w = 0; for (let s = 1; s <= 25; s++) if (PV.duel(me, o.f, s * 7919).win) w++;
    if (C.size > 60) C.clear(); C.set(k, w / 25); return w / 25;
  }
  // v731 남은 대결 모두 — 한 판마다 얻을 점수(이길 확률까지 셈)가 가장 큰 상대와
  pvpAll() {
    const list = [], met = {}; let fame = 0, d = 0;   // met — v741 진짜 무인 한 사람에게는 두 판까지(셋이면 다섯 판을 다 한다) · 한 사람의 점수만 연달아 깎지 않게
    for (let k = 0; k < 20; k++) {
      const me = power(this.fighter(), 'pvp'); let b = null;
      this.pvpOpponents().forEach((o, i) => { if (o.uid && met[o.uid] >= 2) return; const p = this.pvpOdds(o), v = p * PV.scoreDelta(true, me, o.pw).atk + (1 - p) * PV.scoreDelta(false, me, o.pw).atk; if (!b || v > b.v) b = { v, i }; });
      const r = b && this.pvpFight(b.i); if (!r) break;
      if (r.oppUid) met[r.oppUid] = (met[r.oppUid] || 0) + 1;
      fame += r.fame || 0; d += r.d; list.push({ name: r.opp.name, win: r.win, d: r.d, oppUid: r.oppUid, defD: r.defD });
    }
    return list.length ? { list, n: list.length, win: list.filter((x) => x.win).length, d, fame, score: this.S.pvp.score } : null;
  }
  // ── 강호 패스 ── 4주 시즌 · 놀면 점수(하루 150점까지) · 100점마다 한 단 · 서른 단(tables/pass.js). 값 없이 누구나
  //   시즌이 바뀌면 처음부터(안 받은 보상은 우편으로 — v726) · 옛 세이브도 여기서 생긴다
  passSt() {
    const S = this.S, se = passSeason(this.now), dk = dayKey(this.now), P = (S.pass ??= { season: se, pts: 0, day: dk, dayPts: 0, got: [] });
    if (P.season !== se) this.mailPass(P);   // v726 지난 시즌에 닿고 안 받은 단 → 우편
    if (P.season !== se) Object.assign(P, { season: se, pts: 0, day: dk, dayPts: 0, got: [] });
    if (P.day !== dk) { P.day = dk; P.dayPts = 0; }
    if (!Array.isArray(P.got)) P.got = [];
    return P;
  }
  // 점수 더하기(안에서만 부른다) — 하루 상한 · 시즌 끝(서른 단)까지만 → 실제로 오른 점수
  passAdd(n) {
    const P = this.passSt(), add = Math.max(0, Math.min(Math.floor(n) || 0, PASS.dayCap - P.dayPts, PASS.tiers * PASS.need - P.pts));
    const t0 = Math.floor(P.pts / PASS.need);
    P.pts += add; P.dayPts += add;
    if (Math.floor(P.pts / PASS.need) > t0) this.emit('pass', { n: this.passTier(), got: P.got.length });   // v612 단이 오르면 업적
    return add;
  }
  passState() {
    const P = this.passSt(), tier = Math.min(PASS.tiers, Math.floor(P.pts / PASS.need));
    return { season: P.season, no: Math.max(1, P.season - PASS.first + 1), endsInMs: Math.max(0, passEndMs(P.season) - this.now), pts: P.pts, tier, need: PASS.need, into: tier >= PASS.tiers ? PASS.need : P.pts % PASS.need,
      dayPts: P.dayPts, dayCap: PASS.dayCap, rewards: PASS_REWARDS.map((reward, i) => ({ tier: i + 1, reward, state: P.got.includes(i + 1) ? 'got' : i + 1 <= tier ? 'can' : 'lock' })) };
  }
  passCan() { return this.passState().rewards.filter((r) => r.state === 'can').length; }
  // 한 단 받기 → { tier, give: { 종류: 양 }, gold } (아직 못 닿았거나 이미 받았으면 null)
  passClaim(tier) {
    const P = this.passSt(), R = PASS_REWARDS[tier - 1], W = this.S.wallet;
    if (!Number.isInteger(tier) || !R || tier > Math.floor(P.pts / PASS.need) || P.got.includes(tier)) return null;
    P.got.push(tier);
    this.emit('pass', { n: this.passTier(), got: P.got.length });
    const out = { tier, give: {}, gold: 0 };
    for (const [k, n] of Object.entries(R)) {
      if (k === 'goldMin') { out.gold = Math.round(n * KILLS_PER_MIN * goldPerMob(this.S.hero.lv)); W.gold = (W.gold || 0) + out.gold; }
      else { W[k] = (W[k] || 0) + n; out.give[k] = n; }
    }
    return out;
  }
  passClaimAll() { const out = []; for (let t = 1; t <= PASS.tiers; t++) { const r = this.passClaim(t); if (r) out.push(r); } return out; }
  // ── 현상수배(날마다 사냥 목표 셋 · tables/bounty.js) ── 그날 처음 볼 때 만든다(옛 세이브도). 난수는 그날 씨앗으로 따로(this.rng는 그대로)
  bountySt() {
    const S = this.S, dk = dayKey(this.now);
    if (S.bounty && S.bounty.day === dk && Array.isArray(S.bounty.list)) return S.bounty;
    if (S.bounty && Array.isArray(S.bounty.list)) this.mailBounty(S.bounty);   // v635 어제 끝내고 안 받은 것 → 우편
    const st = this.stage(), r = new Rng(bountySeed(dk, S.seed)), top = Math.max(1, Math.min(LEVEL_MAX, st.top || 1)), pick = (a) => a[r.int(a.length)];
    const list = BOUNTY_SLOTS.map((kind) => {
      const T = BOUNTY_T[kind];
      let target = 0, need;
      if (kind === 'boss') need = pick(T.n);
      else { need = Math.max(T.unit, Math.round(pick(T.min) * KILLS_PER_MIN / T.unit) * T.unit); if (kind === 'stage') target = Math.max(1, (st.idx < st.top ? Math.min(top, st.home || st.idx) : top) - r.int(T.back + 1)); }
      const ex = pick(BOUNTY_REW.extra);
      return { kind, target, need, n: 0, done: false, got: false, rew: { k: ex.k, n: pick(ex.n) } };
    });
    S.bounty = { day: dk, list, chest: false, coll: pick(BOUNTY_CHEST.coll) };
    return S.bounty;
  }
  // 사냥이 부른다 — 몹 하나(종류 · 칸) 또는 칸 두목 깸(stageWin). 끝나는 순간 화면 알림(feed)
  bountyHit(kind, L, stageWin = false) {
    const B = this.bountySt();
    B.list.forEach((x, i) => {
      if (x.done) return;
      const hit = x.kind === 'boss' ? (stageWin || kind === 'boss') : !stageWin && (x.kind === 'kill' || L >= x.target);
      if (!hit) return;
      x.n = Math.min(x.need, x.n + 1);
      if (x.n >= x.need) { x.done = true; this.feed.push({ k: 'bounty', i, all: B.list.every((y) => y.done) }); }
    });
  }
  bountyGold() { return Math.round(BOUNTY_REW.goldMin * KILLS_PER_MIN * goldPerMob(this.S.hero.lv)); }
  bountyState() {
    const B = this.bountySt(), gold = this.bountyGold(), all = B.list.every((x) => x.done);
    const list = B.list.map((x, i) => {
      const o = { i, kind: x.kind, target: x.target, need: x.need, n: x.n, done: x.done, got: x.got, gold, rew: { ...x.rew }, can: x.done && !x.got };
      if (x.kind === 'stage') { const ch = Math.ceil(x.target / 10), R = ROSTER[ch - 1] || ROSTER[0], m = R.mobs.find((a) => a[1].startsWith('s2:c')) || R.mobs[0]; Object.assign(o, { ch, k: ((x.target - 1) % 10) + 1, mob: m[0], art: m[1] }); }
      else if (x.kind === 'boss') { const ch = Math.max(1, Math.min(ROSTER.length, Math.ceil((this.stage().top || 1) / 10))); Object.assign(o, { ch, mob: ROSTER[ch - 1].boss[0], art: ROSTER[ch - 1].boss[1] }); }
      return o;
    });
    return { day: B.day, list, chest: { got: !!B.chest, can: all && !B.chest, give: { 'ticket:gear': BOUNTY_CHEST['ticket:gear'], [B.coll]: 1 } }, left: B.list.filter((x) => !x.done).length };
  }
  bountyCan() { const s = this.bountyState(); return s.list.filter((x) => x.can).length + (s.chest.can ? 1 : 0); }
  // 하나 받기 → { i, gold, give } (안 끝났거나 받았으면 null)
  bountyClaim(i) {
    const B = this.bountySt(), x = Number.isInteger(i) ? B.list[i] : null, W = this.S.wallet;
    if (!x || !x.done || x.got) return null;
    x.got = true;
    const gold = this.bountyGold(), k = x.rew?.k, n = Math.max(0, Math.floor(x.rew?.n) || 0);
    W.gold = (W.gold || 0) + gold;
    if (k && n) W[k] = (W[k] || 0) + n;
    return { i, gold, give: k && n ? { [k]: n } : {} };
  }
  // 상자 — 셋 다 끝내면 한 번
  bountyChest() {
    const B = this.bountySt(), W = this.S.wallet;
    if (B.chest || !B.list.every((x) => x.done)) return null;
    B.chest = true;
    const give = this.bountyChestGive(B);
    for (const [k, n] of Object.entries(give)) W[k] = (W[k] || 0) + n;
    return { give };
  }
  bountyChestGive(B) { return { 'ticket:gear': BOUNTY_CHEST['ticket:gear'], [BOUNTY_CHEST.coll.includes(B.coll) ? B.coll : 'ticket:weapon']: 1 }; }
  // ── v536 출석 ── 하루 한 번(한국 시각 자정에 바뀜) · 28칸 · 다 채우면 처음부터
  attendState() { return (this.S.att ??= { n: 0, last: -1, cycle: 0 }); }
  canAttend() { return this.attendState().last !== dayKey(this.now); }
  attendNext() { return (this.attendState().n % ATTEND_DAYS) + 1; }
  attend() {
    if (!this.canAttend()) return null;
    const A = this.attendState(), day = this.attendNext(), R = ATTEND[day], S = this.S, got = { day, gold: 0, items: {}, gear: null, title: null };
    A.last = dayKey(this.now); A.n++; if (day === ATTEND_DAYS) A.cycle++;
    if (R.goldMin) { got.gold = Math.round(R.goldMin * KILLS_PER_MIN * goldPerMob(S.hero.lv)); S.wallet.gold += got.gold; }
    for (const [k, n] of Object.entries(R)) if (k.includes(':')) { S.wallet[k] = (S.wallet[k] || 0) + n; got.items[k] = n; }
    if (R.gear) { const it = GR.makeGear(this.rng, SLOTS[this.rng.int(SLOTS.length)], R.gear.g); if (R.gear.up) it.up = 1; got.gear = { g: it.g, up: it.up, slot: it.slot }; this.obtain([it], 'attend'); }
    if (R.title && !(S.titles ??= []).includes(R.title)) { S.titles.push(R.title); got.title = R.title; }
    this.emit('login'); this.passAdd(PASS_PTS.attend);   // 강호 패스 점수
    this.feed.push({ k: 'attend', ...got });
    return got;
  }
  // ── 방치 ──
  returnCheck(nowMs, x = OFFLINE_X) {
    // v684 앞 몫을 안 받은 채 또 비웠으면 앞 몫부터 넣는다(예전엔 새 몫이 덮어써 사라졌다) · 새 몫이 없으면(1분 안) 앞 몫을 다시 보여 준다
    // v829 방치 몫은 늘 두 배(x) — 「두 배로 받기」(하루 3번)가 없어졌다 · 카드에 보이는 수가 받는 수. 곡선 시험의 봇만 x = 1(설계 기준)로 부른다
    const O = this.S.offline, prev = OF.boostPending(O.pending), from = Math.max(O.lastSeen || 0, O.clockMax || 0), away = from ? Math.floor((nowMs - from) / 86400000) : 0, p = OF.checkReturn(O, nowMs, String(weekKey(nowMs)), this.S.hero.lv, this.S.hero.exp, this.zoneLv());   // v657 만렙이면 그 칸 몹으로
    this.now = nowMs;
    if (p) p.gold = this.goldUp(p.gold);   // v760
    const gi = p ? this.gresIdle() : 0; if (gi) { p.gres = gi; p.exp = Math.round((p.exp * (1000 + gi)) / 1000); p.gold = Math.round((p.gold * (1000 + gi)) / 1000); }   // v635 연공실 좌공 비결
    if (away >= BACK.from) { const n = Math.min(BACK.max, away), rew = Object.fromEntries(Object.entries(BACK.per).map(([k, v]) => [k, v * n])); this.mailPush('gift', MAIL_TXT.back(away), rew); if (p) p.back = { d: away, rew }; }   // v752
    if (!p) return prev || null;
    OF.boostPending(p, x);   // 은자 획득 · 좌공 비결을 얹은 뒤에 — 전의 「두 배로 받기」와 같은 차례(받는 양이 똑같다)
    if (prev) { O.pending = prev; this.claimOffline(); O.pending = p; p.prev = { exp: prev.exp, gold: prev.gold, tix: prev.tix || 0 }; }
    return p;
  }
  claimOffline() {   // v829 받기는 하나 — 적어 둔 몫 그대로
    const r = OF.claimOffline(this.S.offline);
    if (!r) return null;
    this.bfOff = true; try { this.addExp(r.exp); } finally { this.bfOff = false; } this.S.wallet.gold += r.gold;   // v634 방치 보상엔 단약 없음
    if (r.tix) this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + r.tix;   // v858
    this.emit('offline');
    return r;
  }
  // v580 시간 티켓 바로 쓰기 — 1장 = 사냥 15분 몫(경험치 · 은자) · 쓸 곳(원정 · 배우기)이 없어 쌓이던 것
  timeHunt(n = 1) {
    const W = this.S.wallet, k = Math.max(0, Math.min(n | 0, W['ticket:time'] || 0)); if (!k) return null;
    W['ticket:time'] -= k; const lv0 = this.S.hero.lv, g0 = W.gold || 0, x0 = this.S.hero.exp;
    this.giveHuntMin(15 * k);
    return { n: k, min: 15 * k, gold: (W.gold || 0) - g0, lv: this.S.hero.lv - lv0 };
  }
  // v636 방치 쌓임(rd2) — HUD 칩 · 창이 읽기만 하는 모음(바꾸는 것 없음 · 세이브 필드 없음)
  //   원정: 떠난 것(남은 ms · 찬 몫 p · 도착) / 보낼 수 있음(원정권) · 자리 비움: 한 번에 OFFLINE_CAP_H(v814 주간 상한 없음) · rate = 쌓이는 빠르기(v829 두 배 포함 — 기준 사냥의 140%)
  idleState() {
    const S = this.S, t = this.now, E = S.exped || {}, H = 3600e3;
    const R = E.run, run = R ? { hours: R.hours, endMs: R.endMs, leftMs: Math.max(0, R.endMs - t), p: Math.max(0, Math.min(1, 1 - (R.endMs - t) / (R.hours * H))), done: t >= R.endMs } : null;
    const tix = S.wallet['ticket:exped'] || 0;
    return { run, tix, canSend: !R && tix > 0, rate: OF.OFF_RATE * OFFLINE_X, capH: OFFLINE_CAP_H };
  }
  timeTicket(which, minutes) {
    const S = this.S;
    const T = { realm: S.realm.wait, mastery: S.hero.mastery.learning, tree: S.hero.kit?.learning, gacha: S.gacha.wait, journey: S.journey.wait, exped: S.exped.run }[which];
    return OF.useTimeTicket(T, S.wallet, minutes);
  }
  // ── v634 단약(무료 시간 버프) ── S.bf = { day, used: { id: 오늘 먹은 수 }, end: { id: 끝나는 ms } } — 날이 바뀌면 먹은 수만 0으로(돌던 시간은 그대로)
  bfSt() {
    const B = (this.S.bf ??= { day: -1, used: {}, end: {} }), dk = dayKey(this.now);
    B.used ??= {}; B.end ??= {};
    if (B.day !== dk) { B.day = dk; B.used = {}; }
    return B;
  }
  bfLeftMs(id) { return Math.max(0, (this.bfSt().end[id] || 0) - this.now); }
  bfState() {
    const B = this.bfSt();
    return DANYAK.list.map((d) => { const leftMs = this.bfLeftMs(d.id); return { id: d.id, name: d.name, what: d.what, leftMs, on: leftMs > 0, uses: Math.max(0, DANYAK.uses - (B.used[d.id] || 0)), of: DANYAK.uses }; });
  }
  // 먹기 — 오늘 남은 수가 있으면 30분(켜져 있으면 끝나는 때에 30분 더) → { id, endMs, uses }
  bfEat(id) {
    const d = DANYAK.list.find((x) => x.id === id), B = this.bfSt();
    if (!d || (B.used[id] || 0) >= DANYAK.uses) return null;
    B.used[id] = (B.used[id] || 0) + 1;
    B.end[id] = Math.max(this.now, B.end[id] || 0) + DANYAK.ms;
    this.dirtyStats = true; this.bfKey = null;
    return { id, endMs: B.end[id], uses: DANYAK.uses - B.used[id] };
  }
  // 모두 먹기 — 꺼져 있고 오늘 남은 것만 하나씩(켜진 것은 늘이지 않는다)
  bfEatAll() { const out = []; for (const s of this.bfState()) if (!s.on && s.uses > 0) { const r = this.bfEat(s.id); if (r) out.push(r); } return out; }
  bfSources() {
    if (this.bfOff) return [];
    const out = [];
    if (this.togOn()) out.push({ src: '함께', stats: { goldP: TOGETHER.p, expP: TOGETHER.p } });   // v646 문파원과 같은 때
    if (!this.S.bf) return out;
    const E = this.S.bf.end || {}, st = {};
    for (const d of DANYAK.list) if ((E[d.id] || 0) > this.now) for (const [k, v] of Object.entries(d.stats)) st[k] = (st[k] || 0) + v;
    return Object.keys(st).length ? [...out, { src: 'danyak', stats: st }] : out;
  }
  // v646 함께 — 화면이 문파 품앗이 문서에서 「지금 접속 중인 다른 문파원」을 찾으면 그때부터 ttl 동안(사냥만 · 방치 보상엔 안 붙음)
  togSet(names, at = this.now) { const n = (names || []).map((x) => String(x || '무인').slice(0, 12)).slice(0, 3); if (!n.length) return false; this.S.tog = { until: at + TOGETHER.ttlMs, n }; return true; }
  togOn() { return !!this.S.tog && this.S.tog.until > this.now; }
  // v647 이번 주 함께한 시간 · 이정표(1 · 3 · 6시간 → 뽑기권)
  togWk() { const wk = weekKey(this.now), W = (this.S.togWk ??= { wk, ms: 0, got: [] }); if (W.wk !== wk) { this.mailTog(W); Object.assign(W, { wk, ms: 0, got: [] }); } return W; }
  mailTog(W) { const L = TOGETHER.wk.filter((s, i) => Math.floor((W.ms || 0) / 60000) >= s.min && !(W.got || []).includes(i)); return L.length ? this.mailPush('missed', MAIL_TXT.tog(L.length), { 'ticket:gear': L.reduce((a, s) => a + s.tix, 0) }) : null; }   // v726 지난주에 닿고 안 받은 이정표 → 우편
  togAdd(ms) { this.togWk().ms += Math.max(0, ms); }
  togWkState() { const W = this.togWk(), min = Math.floor(W.ms / 60000); return { min, steps: TOGETHER.wk.map((s, i) => ({ ...s, i, got: W.got.includes(i), can: min >= s.min && !W.got.includes(i) })) }; }
  togClaim(i) { const W = this.togWk(), s = TOGETHER.wk[i]; if (!s || W.got.includes(i) || Math.floor(W.ms / 60000) < s.min) return null; W.got.push(i); this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + s.tix; return { i, tix: s.tix }; }
  togCan() { return this.togWkState().steps.filter((s) => s.can).length; }
  // v647 오늘의 요약 — 날이 바뀐 뒤 처음 tick에서 어제 사진과 견준 한 장(화면이 한 번 가져간다)
  daySnapTick() {
    const dk = dayKey(this.now), P = this.S.daySnap;
    if (P && P.day === dk) return;
    const cur = { day: dk, lv: this.S.hero.lv, pw: Math.round(this.power()), kills: this.S.kills || 0, top: this.stage().top || 0, gold: this.S.wallet.gold || 0 };
    if (P && P.day < dk) this.S.daySum = { from: P, to: cur };
    const L = this.stepsSt(); if (L.at(-1)?.day !== dk) L.push(cur); if (L.length > STEP_DAYS) L.splice(0, L.length - STEP_DAYS);
    this.S.daySnap = cur;
  }
  // v777 요즘 걸음 — 날마다 처음 들어왔을 때의 사진을 28일 남긴다(전엔 하루 뒤 버렸다) · 끝은 늘 「지금」
  stepsSt() { const S = this.S; if (!Array.isArray(S.steps)) S.steps = S.daySnap ? [S.daySnap] : []; return S.steps; }
  steps(n = 14) {
    const dk = dayKey(this.now), now = { day: dk, lv: this.S.hero.lv, pw: Math.round(this.power()), kills: this.S.kills || 0, top: this.stage().top || 0, now: true };
    const past = this.stepsSt().filter((x) => x.day <= dk), rows = [...past.slice(-(n - 1)), now].map((x, i, A) => ({ ...x, dk: i ? Math.max(0, x.kills - A[i - 1].kills) : 0 }));
    const from = past.filter((x) => x.day <= dk - 7).at(-1) || past[0] || now;   // 이레 전(없으면 가장 오래된 것)과 견준다
    return { rows, days: dk - from.day, pwP: from.pw > 0 ? Math.round((now.pw / from.pw - 1) * 100) : 0, lv: now.lv - from.lv, top: now.top - from.top, kills: Math.max(0, now.kills - from.kills) };
  }
  daySumTake() { const D = this.S.daySum; if (!D) return null; delete this.S.daySum; return D; }
  // v648 응원 — 하루 한 번 문파원 하나에게(보낸 쪽 뽑기권) · 받은 응원은 하루 셋까지(받은 쪽 뽑기권)
  cheerSt() { const dk = dayKey(this.now), C = (this.S.cheer ??= { day: dk, sent: '', got: [] }); if (C.day !== dk) Object.assign(C, { day: dk, sent: '', got: [] }); return C; }
  cheerSend(to) { const C = this.cheerSt(); if (C.sent || !to) return null; C.sent = String(to).slice(0, 40); const n = TOGETHER.cheer.sendTix; this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + n; return { tix: n }; }
  cheerTake(froms) { const C = this.cheerSt(); let n = 0; for (const f of froms || []) { const u = String(f).slice(0, 40); if (C.got.includes(u) || C.got.length >= TOGETHER.cheer.gotMax) continue; C.got.push(u); n++; } if (n) this.S.wallet['ticket:gear'] = (this.S.wallet['ticket:gear'] || 0) + n * TOGETHER.cheer.gotTix; return n; }
  togInfo() { return this.togOn() ? { names: this.S.tog.n, leftMs: this.S.tog.until - this.now, p: TOGETHER.p } : null; }
  // 켜지고 꺼짐이 바뀌면 싸움 스탯을 다시(tick에서)
  bfTick() { const k = (this.S.bf ? DANYAK.list.map((d) => ((this.S.bf.end?.[d.id] || 0) > this.now ? 1 : 0)).join('') : '') + (this.togOn() ? 't' : ''); if (k !== this.bfKey) { if (this.bfKey != null) this.dirtyStats = true; this.bfKey = k; } }
  // ── v634 성장 봇짐(레벨 상자) ──
  lvBoxSt() { const B = (this.S.lvBox ??= { got: [] }); if (!Array.isArray(B.got)) B.got = []; return B; }
  lvBoxState() { const B = this.lvBoxSt(), L = this.S.hero.lv; return lvBoxLevels().map((lv) => ({ lv, ...lvBoxReward(lv), state: B.got.includes(lv) ? 'got' : lv <= L ? 'can' : 'lock' })); }
  lvBoxCan() { const B = this.lvBoxSt(), L = this.S.hero.lv; return lvBoxLevels().filter((lv) => lv <= L && !B.got.includes(lv)).length; }
  lvBoxNext() { const L = this.S.hero.lv; return lvBoxLevels().find((lv) => lv > L) || 0; }
  lvBoxClaim(lv) {
    const B = this.lvBoxSt(), R = lvBoxReward(lv), W = this.S.wallet;
    if (!R || lv > this.S.hero.lv || B.got.includes(lv)) return null;
    B.got.push(lv);
    for (const [k, n] of Object.entries(R.give)) W[k] = (W[k] || 0) + n;
    let gear = null;
    if (R.gear >= 0) { const it = GR.makeGear(this.rng, SLOTS[this.rng.int(SLOTS.length)], R.gear); gear = { g: it.g, up: it.up, slot: it.slot }; this.obtain([it], 'lvbox'); }
    return { lv, give: { ...R.give }, gear };
  }
  lvBoxClaimAll() { const out = [], L = this.S.hero.lv; for (const lv of lvBoxLevels()) { if (lv > L) break; const r = this.lvBoxClaim(lv); if (r) out.push(r); } return out; }
  // v634 뜻대로 굴리기(core/wish.js) · 전투력 미리보기 — 복사한 게임에 fn을 해 보고 전투력만 잰다(이 게임은 그대로)
  wishList() { return WI.wishList(this.S); }
  wishTarget(id) { return WI.wishTarget(this.S, id); }
  wishRoll(id, want, budget) { const r = WI.wishRun(this.S, this.rng, id, want, budget); if (r?.n) this.dirtyStats = true; return r; }
  wishUndo(r) { const ok = WI.wishUndo(this.S, r); if (ok) this.dirtyStats = true; return ok; }
  wishLock(id, i) { return WI.wishLock(this.S, id, i); }
  // v682 심법 구슬 알아서 — 등급 합이 가장 낮은 칸(경지 심법 · 강호행 단계)부터 한 번씩 굴려, 종합(gearVal)이 오르면 두고 아니면 이전 줄로. 잠근 줄은 그대로 · 다 잠갔으면 건너뜀
  //   → { n 굴린 수, up 나아진 수, spent }. max는 한 번에 굴리는 상한(전투력을 매번 다시 세서)
  wishAuto(max = 40) {
    const W = this.S.wallet, h0 = W['item:heart'] || 0; if (h0 < 1) return null;
    const rank = new Map();
    for (const id of this.wishList()) { const T = this.wishTarget(id); if (T && T.lock.length < T.lines.length) rank.set(id, 0); }
    const low = (id) => this.wishTarget(id).lines.reduce((a, l) => a + (l ? l.g + 1 : 0), 0) / this.wishTarget(id).lines.length;
    for (const id of rank.keys()) rank.set(id, low(id));
    let n = 0, up = 0, v = rank.size ? this.gearVal() : 0;
    while (n < max && rank.size) {
      const id = [...rank.keys()].reduce((a, b) => (rank.get(b) < rank.get(a) ? b : a)), T = this.wishTarget(id);
      if ((T.cost()[0]?.n || 0) > (W['item:heart'] || 0)) { rank.delete(id); continue; }
      const old = T.lines.map((l) => (l ? { ...l } : null));
      if (!T.roll(this.rng, W)) { rank.delete(id); continue; }
      n++; const v1 = this.gearVal();
      if (v1 > v) { v = v1; up++; rank.set(id, low(id)); } else this.wishTarget(id).set(old);
    }
    if (!n) return null;
    this.dirtyStats = true;
    return { n, up, spent: h0 - (W['item:heart'] || 0) };
  }
  powerIf(fn, mode = 'pve') { const G2 = new Game(structuredClone(this.S), this.now); G2.emit = () => {}; G2.rng = new Rng(this.rng.state()); let ok; try { ok = fn(G2); } catch { return null; } if (ok === false) return null; const p0 = Math.round(this.power(mode)), p1 = Math.round(G2.power(mode)); return { p0, p1, d: p1 - p0 }; }
  // ── v635 전서구 함(우편 · tables/mail.js) ── { id, at, kind, title, rew: { 지갑 키 | exp: n }, exp: 사라지는 때 }
  //   옛 세이브도 여기서 생긴다 · 선물은 id마다 한 번 · 기한 지난 것 · 넘친 것은 버리지 않고 넣어 준다(v748 — 방치만 하는 사람이 잃지 않게)
  mailSt() {
    const M = (this.S.mail ??= { list: [], n: 0, gifts: {} }); M.list ??= []; M.gifts ??= {}; M.n ||= 0;
    for (const G of MAIL_GIFTS) if (!M.gifts[G.id]) { M.gifts[G.id] = 1; this.mailAdd(M, 'gift', G.title, G.rew); }
    if (M.list.some((m) => this.now > m.exp)) { const old = M.list.filter((m) => this.now > m.exp); M.list = M.list.filter((m) => this.now <= m.exp); for (const m of old) this.mailGive(m); }
    return M;
  }
  mailAdd(M, kind, title, rew) {
    const r = {}; for (const [k, n] of Object.entries(rew || {})) { const v = Math.floor(n) || 0; if (v > 0) r[k] = v; }
    if (!Object.keys(r).length) return null;
    const m = { id: ++M.n, at: this.now, kind, title, rew: r, exp: this.now + MAIL_KEEP };
    M.list.push(m); if (M.list.length > MAIL_MAX) for (const x of M.list.splice(0, M.list.length - MAIL_MAX)) this.mailGive(x);   // 오래된 것부터 저절로
    return m;
  }
  mailPush(kind, title, rew) { return this.mailAdd(this.mailSt(), kind, title, rew); }
  mailList() { return this.mailSt().list.slice().reverse(); }   // 새것부터
  mailCan() { return this.mailSt().list.length; }
  mailGive(m) { const W = this.S.wallet; for (const [k, n] of Object.entries(m.rew)) if (k === 'exp') this.addExp(n); else W[k] = (W[k] || 0) + n; }
  mailClaim(id) {
    const M = this.mailSt(), i = M.list.findIndex((m) => m.id === id); if (i < 0) return null;
    const [m] = M.list.splice(i, 1); this.mailGive(m);
    return { rew: { ...m.rew } };
  }
  mailClaimAll() {
    const ids = this.mailSt().list.map((m) => m.id); if (!ids.length) return null;
    const rew = {}; let n = 0;
    for (const id of ids) { const r = this.mailClaim(id); if (!r) continue; n++; for (const [k, v] of Object.entries(r.rew)) rew[k] = (rew[k] || 0) + v; }
    return n ? { n, rew } : null;
  }
  // 날 · 주가 바뀌기 바로 전(tick) — 끝내고 안 받은 임무를 claimMission과 같은 셈으로 한 통에(강호 패스 점수는 빼고)
  mailMissed(book) {
    const ids = this.books[book].claimable(); if (!ids.length) return null;
    const sum = {}; for (const id of ids) for (const [k, n] of Object.entries(this.missionRew(book, id))) sum[k] = (sum[k] || 0) + n;
    return this.mailPush('missed', MAIL_TXT[book](ids.length), sum);
  }
  // 현상수배 — 날이 바뀌어 새 목표를 만들기 바로 전(bountySt) · bountyClaim · bountyChest와 같은 셈
  mailBounty(B) {
    const sum = {}, add = (k, n) => { if (k && n > 0) sum[k] = (sum[k] || 0) + n; }; let n = 0;
    for (const x of B.list) if (x.done && !x.got) { n++; add('gold', this.bountyGold()); add(x.rew?.k, Math.max(0, Math.floor(x.rew?.n) || 0)); }
    if (!B.chest && B.list.length && B.list.every((x) => x.done)) { n++; for (const [k, v] of Object.entries(this.bountyChestGive(B))) add(k, v); }
    return n ? this.mailPush('missed', MAIL_TXT.bounty(n), sum) : null;
  }
  // v726 강호 패스 — 시즌이 바뀌어 비우기 바로 전(passSt) · passClaim과 같은 셈
  mailPass(P) {
    const sum = {}, got = Array.isArray(P.got) ? P.got : [], top = Math.min(PASS.tiers, Math.floor((P.pts || 0) / PASS.need)); let n = 0;
    for (let t = 1; t <= top; t++) if (!got.includes(t)) { n++; for (const [k, v] of Object.entries(PASS_REWARDS[t - 1])) { const gm = k === 'goldMin', id = gm ? 'gold' : k; sum[id] = (sum[id] || 0) + (gm ? Math.round(v * KILLS_PER_MIN * goldPerMob(this.S.hero.lv)) : v); } }
    return n ? this.mailPush('missed', MAIL_TXT.pass(n), sum) : null;
  }
  // 대결 주간 — 지난주 보상을 안 받은 채 한 주가 더 지나 덮어쓰기 바로 전(pvpMark)
  mailPvp(P) {
    if (P.lastWk == null || P.lastGot === P.lastWk) return null;
    const r = this.pvpTierRew(P.lastBest); P.lastGot = P.lastWk;
    return this.mailPush('week', MAIL_TXT.pvp(r.tier), { 'ticket:gear': r.tix });
  }
  // ── 저장 ──
  save() { this.S.rng = this.rng.state(); return pack(this.S, this.now); }
  static load(text, nowMs) {
    const u = unpack(text);
    if (!u.body) return null;
    const g = new Game(u.body, nowMs);
    g.signed = u.ok; g.tableOk = u.tableOk;
    return g;
  }
}
// 편의: 지갑에서 내기(화면 단추 → 비용 검사)
export { pay };
export const EXPED_TRADE = { keep: 5, per: 2 };   // v686 남는 원정권 → 시간 티켓
