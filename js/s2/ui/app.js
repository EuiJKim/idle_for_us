// 새 시즌 화면 — v524부터 첫 화면(index.html). 옛 게임은 classic.html(세이브는 따로 · ifu.s2.*가 새 시즌).
// 화면은 엔진(js/s2/game.js)만 본다. 시계는 화면 쪽에서만 읽어 엔진에 넘긴다(엔진은 결정론).
import { Game, newGame, BAG, COLLECTS, dayKey, weekKey, STAGE_KILLS, RETREAT_BACK_MS, GRAID, graidHp0, GTRAIN, WEEK_REW, WB_COMMUNITY, PARTY, partyLv } from '../game.js';
import { raidPhase } from '../online/guild.js';
import { GRES, GRES_DAY, gresNeed, resTarget, resCan, resStats, helpCut, GWAR, rival, rivalNow, GLEAGUE, leagueTable } from '../online/guild.js';   // v635 연공실 · 품앗이 · 겨루기
import { GUILD, TOGETHER } from '../tables/online.js';
import { scoreDelta as pvpDelta } from '../online/pvp.js';   // 대결 카드 — 이기면/지면 점수 미리 보기
import { PVP_TIERS, pvpEdge, PVP_COUNTER, PVP_COUNTER_P } from '../tables/online.js';
import { SAVE_KEY } from '../core/save.js';
import { S2Net } from './net.js';
import { reportList } from '../../operator.js';   // v813
import { encodeSave, decodeAny } from '../../savecode.js';
import { SLOTS, SLOT_NAME, GRADES, gachaExpNeed, gachaWeights, PITY_N, pityGrade } from '../tables/gear.js';
import { DANYAK, LVBOX } from '../game.js';   // v634 단약 · 성장 봇짐
const LVBOX_BIG = LVBOX.big;
import { itemStats, unequip, equip, dismantleMany, dismantleItem, newSlot, restoreSlot } from '../gear/gear.js';
import { MATS } from '../tables/matinfo.js';   // v631 재료 안내
import { dismantle as dismantleYield, enhCost, enhOk, starCost, SHARD_PER_TICKET, gachaCost } from '../tables/gearstat.js';
import { starOdds, STAR_MAX, PITY_POINTS, BREAK_FROM, PROTECT_FROM, PROTECT_TO, PROTECT_BREAK_COST_X, RESTORE_TRADE, STAR_SCROLL } from '../tables/star.js';
import { ENH_MAX, ENH_TR_LV, enhMax, GDX } from '../tables/gear.js';
import { drawCreature, CREATURES } from '../../creatures.js';
import { drawFighter, femaleHeadKey } from '../../battle.js';
import { hasBodyArt, artPending, artReady as artReadyNow, mergeGen } from '../../art.js';
import { RELIC_FIELD, RELIC_EXTRA, PAL_FIELD } from '../tables/relicfield.js';   // v6xx 사냥터 따르는 무리
import { JOBS } from '../tables/char.js';
import { SP_KEYS, SP_EACH, SP_CAP, SP2_KEYS, SP2_EACH, SP2_CAP, SP2_EVERY, trNeed, TR_EACH } from '../hero/hero.js';
import { SKILLS, MASTERY, JOB_ADV, masteryCost } from '../tables/skills.js';
import { JOB_LV, LEVEL_MAX, STAGE_MAX } from '../tables/progress.js';
import { COLLECT_LAST, COLLECT, AWAKE_NEED, AWAKE_MAX, AWAKE_STEP_P, TOTAL_AWAKE_P, TOTAL_AWAKE_CAP, COLLECT_LV_MAX, COLLECT_LV_P, collectLvCost, REALM_MAX, REALM_ATK_P, REALM_HP_P, realmCost, heartLines, JOURNEY_MAX, JOURNEY_STEP_P, journeyCost, journeyBossLv } from '../tables/s5.js';
import { DAILY_DUNGEONS, DAILY_RUNS, EXPEDITION, TOWER_MAX, TOWER_BONUS, STAMINA, SURGE, STAR_FIELDS, FIELD } from '../tables/content.js';
import { GUIDE, DAILY_MISSIONS, WEEKLY_MISSIONS, guideCurrent, achievements, ACHIEVE } from '../tables/missions.js';
const ACH = achievements(), achById = new Map(ACH.map((a) => [a.id, a]));
import { youngX, YOUNG, expToNext, mobExp, KILLS_PER_MIN } from '../tables/exp.js';
import { staminaNow, nextRegenMs, towerLv } from '../content/idle.js';
import { buildQueue } from '../content/offline.js';
import { OFFLINE_TIX_MIN } from '../tables/economy.js';
import { kindGrade, totalAwake, traitVal, isManual, resoActive } from '../grow/collect.js';
import { TRAIT, TRAIT_GX, TRAIT_SYS_P, traitOf, RESO, RESO_NEED } from '../tables/traits.js';
import { PULL_P, PULL_PITY, PULL_TEN_FLOOR } from '../tables/option.js';
import { loadLooks, zoneFor, drawHero, drawMob, mobName, mobHeight, mobLie, preloadMobs, drawPaintedBack, drawPaintedLedge, drawEarth, chbImg, preloadChapter, preloadHero, fxImg, oldImg, tintImg, ULT_ART, SEAL_ART, CUT_ART, BUFF_ART, BOSS_ART, wearCount, filtered } from './look.js';
import { BOSS_PATS } from '../tables/kit.js';
import { ADV_MAX, advOf, advPal, ADV_S, ADV_N, setPathTint, pathTintOf } from './advfx.js';
// v629 컴퓨터 화면 고정 — pc.html 틀 안이면 틀 바깥이 이 화면을 통째로 키운다(__pcScale). 캔버스는 그만큼 더 촘촘히 그려 흐려지지 않게
const pcFramed = (() => { try { return window.top !== window; } catch { return true; } })();
const pxr = () => (window.devicePixelRatio || 1) * (pcFramed ? window.__pcScale || 1 : 1);
const fsEl = () => { try { return (pcFramed ? window.top.document : document).fullscreenElement; } catch { return document.fullscreenElement; } };   // v628 전직 단계 이펙트 표(평타 · 무공 · 오라가 같이 쓴다)
import { CHBOSS, CB_PATS, CB, WBF, CB_RAID, DEX_REW } from '../tables/chboss.js';
import { DASH } from '../battle/side.js';   // v546 회피
import { RANGED } from '../tables/char.js';   // v628 원거리(뒤로 뛰기 · 밀림 · 느려짐) — 화면 연출이 엔진 때를 읽는다
import { mobLook, MX } from '../tables/mobs.js';   // v628 서리 — 그림 몹인지(구운 판으로 싸게 물들일 수 있는지)
import { uiIcon } from '../tables/uiicons.js';   // v610 창 줄 그림 아이콘
import { FEST, festAt, FEST_DAILY, FEST_TOTAL, FEST_BOSS } from '../tables/fest.js';   // v636 강호 축제
import { NEWS, NEWS_V, newsSince } from '../tables/news.js';   // v560 업데이트 소식
import { ATTEND, ATTEND_DAYS, ATTEND_NAME } from '../tables/attend.js';
import { EX_CUR, EX_IDS, EX_EARN, EX_GIVE_NAME } from '../tables/exchange.js';   // v635 교환소
import { PASS, PASS_PTS } from '../tables/pass.js';
import { SHOP_FREE } from '../tables/shop.js';   // 받을 보상 칸 — 상점 덤(값 없음)   // 강호 패스
import { WBOSS } from '../tables/online.js';   // 월드보스 하루 횟수 · 싸움 시간
import { TITLES, TITLE_EACH, titleByName } from '../tables/titles.js';
import { play, unlock, setOpt, bgm } from './sound.js';
import { PoseAnim, POSES, IDLE, mixPose } from '../../pose.js';
import { restPose } from './arm.js';
import { drawBeast, RELIC_ART, PAL_DEF, trimmed } from './beast.js';   // v800 따라다니는 영물 · v801 동료
import { sceneBack, sceneFront, tellZone, tellUlt, stageWipe, WIPE_S, dimFor, backShade, puff, DUST_MS } from './scene.js';   // v791 살아 있는 풍경
import { PO_PRE, PO_REL, PO_POST, poSeq, poU, poSample, poMix, poFull, poBody, poBlurPaint, poCutPaint, poCutEnd } from './pomove.js';   // v628 무공 동작(r13-pose)
import { collName, collGly } from '../tables/collnames.js';
// 설정(v504) — 이 기기에만(ifu.s2.opt). 소리 · 배경 가락 · 흔들림 · 피해 숫자 · 진동 · 그래픽 · 피해 측정기
const OPT_KEY = 'ifu.s2.opt';
const opt = Object.assign({ sfx: true, bgm: true, shake: true, nums: 'all', vib: true, vibK: 1, gfx: 'high', dps: false, autoNext: true, saver: true, wake: true, autoGrow: false, agGold: true }, (() => { try { return JSON.parse(localStorage.getItem(OPT_KEY) || '{}'); } catch { return {}; } })());
const saveOpt = () => { try { localStorage.setItem(OPT_KEY, JSON.stringify(opt)); } catch { /* 저장 못 함 */ } setOpt({ sfx: opt.sfx, bgm: opt.bgm }); if (typeof wakeSync === 'function') wakeSync(); };
setOpt({ sfx: opt.sfx, bgm: opt.bgm });
// 진동 세기(약하게 · 보통 · 세게) — 울리는 길이만 늘이고 줄인다(무늬 사이 쉬는 틈은 그대로)
const VIB_K = [0.6, 1, 1.5], VIB_K_NAME = ['약하게', '보통', '세게'];
const buzz = (ms) => { if (!opt.vib || !navigator.vibrate) return; const k = VIB_K[opt.vibK] ?? 1, sc = (v) => Math.max(1, Math.round(v * k)); try { navigator.vibrate(Array.isArray(ms) ? ms.map((v, i) => (i % 2 ? v : sc(v))) : sc(ms)); } catch { /* 진동 없음 */ } };
// 진동 무늬 — 소리가 없는 지금 손에 닿는 단 하나의 층. 사냥터에선 1초에 4번을 넘지 않고(crit · elite), 무공 · 두목 것(VIB_HI)은 그 제한을 건너뛰되 서로 0.08초 안에는 겹치지 않는다
const VIB = { crit: 8, sk3: 12, sk4: [10, 30, 14], sk5: [14, 30, 14, 30, 24], elite: 18, bossMs: [20, 40, 20], bossKill: [30, 50, 30, 50, 60], bossHurt: 60, die: 200 };
const VIB_HI = new Set(['sk3', 'sk4', 'sk5', 'bossMs', 'bossKill', 'bossHurt', 'die']);
let vibAt = -1e9, vibHiAt = -1e9, vibBusy = 0;
function vib(key) {
  const p = VIB[key]; if (p == null) return; const n = now(), hi = VIB_HI.has(key);
  if (hi ? n - vibHiAt < 80 : (n - vibAt < 250 || n < vibBusy)) return;   // 보통 것은 큰 무늬가 울리는 동안 끼어들지 않는다(무늬를 끊어 먹지 않게)
  vibAt = n; if (hi) { vibHiAt = n; vibBusy = n + (Array.isArray(p) ? p.reduce((a, b) => a + b, 0) : p) * 1.5; }
  buzz(p);
}
const dmgLog = [];   // 피해 측정기: [시각, 피해] 최근 10초
const killLog = [];
const killRate = () => { const t0 = now() - 60000; while (killLog.length && killLog[0] < t0) killLog.shift(); return killLog.length; };
import { chapterOf, chapterName, CHAPTERS, ENDLESS_NAME } from '../tables/chapters.js';
import { BUILD } from '../../data.js';   // 설정 맨 아래 판 번호
import { statLoad, statSave, statDoc, statSummary, newRid, STAT_GAP, STAT_WINS, STAT_ASK, STAT_NEWS } from './stat.js';   // v820 익명 플레이 기록
import { noteKind, noteDenied, noteSet, noteBack, noteAway, noteTick } from './capnote.js';   // v854 방치 보상이 다 차면 알림
import { BOSS_LORE } from '../tables/bosslore.js';   // v613 두목 도감 한 줄
import { KIT, SLOT_N, kitCap, kitCost, kitCoef, skillById, treeOf, TREE_GATE, treeResetCost, varsOf, VAR_GATE } from '../tables/kit.js';
import { STATS } from '../core/stats.js';
import { pulse } from '../grow/pulse.js';   // v634 강함 진맥
const statTxt = (o) => Object.entries(o).map(([k2, v]) => `${STATS[k2]?.name || k2} +${STATS[k2]?.kind === 'rate' ? `${(v / 10).toFixed(1)}%` : v}`).join(' · ');
import { goldPerMob } from '../tables/gearstat.js';
import { canInstall, install, inAppName, isIOS, isStandalone, openExternal } from '../../appmode.js';   // v808

const $ = (id) => document.getElementById(id);
const now = () => Date.now();
const fmt = (n) => { n = Math.floor(n || 0); if (n >= 1e12) return (n / 1e12).toFixed(1) + '조'; if (n >= 1e8) return (n / 1e8).toFixed(1) + '억'; if (n >= 1e4) return (n / 1e4).toFixed(1) + '만'; return String(n); };
// v673 자동 성장이 다시 도전할 때 — 진 뒤 적어 둔 전투력보다 1% 넘게 강해지면
const agHint = (fp, idle) => (fp > 0 ? (g.power() > fp * 1.01 ? '전투력이 올라 다음 자동 성장 때 다시 도전해요' : `졌을 때 전투력 ${pwN(fp)} — ${pwN(fp * 1.01 + 1)} 넘으면 다시 도전(지금 ${pwN(g.power())})`) : idle);
const hms = (ms) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 3600)}:${String(Math.floor(s % 3600 / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };   // 남은 시간 1:23:45
const left = (endMs) => { const s = Math.max(0, Math.ceil((endMs - now()) / 1000)); return s >= 3600 ? `${Math.floor(s / 3600)}시간 ${Math.floor(s % 3600 / 60)}분` : s >= 60 ? `${Math.floor(s / 60)}분 ${s % 60}초` : `${s}초`; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const GUIDE_TEXT = { kill: '몹 잡기', level: '레벨 올리기', equip: '장비 끼기', gacha: '장비 뽑기', skill: '무공 올리기', enhance: '장비 강화', dungeon: '던전 깨기', pull: '뽑기', star: '성혼', offline: '방치 보상 받기', realm: '경지 올리기', login: '접속하기', wboss: '월드보스 도전', pvp: '대결 하기', stat: '스탯 점수 찍기', fate: '기연 하나 고르기', shop: '상점에서 덤 받기', shard: '분해 조각을 뽑기권으로', party: '동행 토벌 1단계 깨기', pass: '강호 패스 보상 받기' };   // v522 일일 · 주간 임무에 영문 id가 보이던 것
const MASTERY_NAME = ['기본기', '호흡법', '보법', '연환', '내공 순환', '신법', '절초', '심법 대성', '신행', '화경', '검기 성강', '등봉조극'];
// v827 잇는 임무 — 길잡이 칸에 끝없이 이어지는 한 줄(엔진: game.loopState). guideWait: 그동안 길잡이가 기다리는 것(칸 머리 오른쪽에 작게)
const LOOP_LABEL = { kill: (n) => `몹 ${n}마리 잡기`, gacha: (n) => `장비 뽑기 ${n}번`, stage: () => '칸 두목 잡기', enh: () => '장비 강화하기', realm: () => '경지 올리기', stat: () => '스탯 점수 찍기' };
const loopLabel = (lp) => LOOP_LABEL[lp.id]?.(lp.need) || '';
const guideWait = (q) => (q.ev === 'level' ? `Lv ${q.cond.split('>=')[1].trim()}` : q.ev === 'coll' ? `수집 ${q.cond.split('>=')[1].trim()}가지` : '방치 보상');
const guideLabel = (q) => {
  if (q.ev === 'level') return `Lv ${q.cond.split('>=')[1].trim()} 달성`;
  if (q.id === 'g14') return '장비 성혼(★ 올리기)';   // v836 「성혼」 두 글자뿐이었다
  if (q.ev === 'kill' && q.cond === 'elite') return '정예 잡기(뽑기 10번마다 나옴)';
  if (q.ev === 'kill' && q.cond === 'boss') return '사냥터 두목 잡기';
  if (q.ev === 'pull') return `${COLLECT[COLLECTS[+q.cond.split('==')[1] - 1]].name} 뽑기 ${q.need}번`;
  if (q.ev === 'dungeon' && q.cond === 'job == 1') return '1차 전직 던전 깨기';
  if (q.ev === 'dungeon') return q.need > 1 ? `수련동 깨기 ${q.need}번` : '수련동 깨기';
  if (q.ev === 'login') return q.need > 1 ? `${q.need}일 접속` : '오늘 접속';
  if (q.ev === 'kill' && !q.cond) return `몹 ${q.need}마리 잡기`;
  if (q.ev === 'gacha') return `장비 뽑기 ${q.need}번`;
  if (q.ev === 'coll') return `병기 · 동료 · 영물 ${q.cond.split('>=')[1].trim()}가지 모으기`;
  return `${GUIDE_TEXT[q.ev] || q.ev}${q.need > 1 ? ` ${q.need}번` : ''}`;
};
// 임무 창(길잡이 · 일일 · 주간 · 업적 · 오늘) 보상 칩 — 그림 + 수. hunt = 사냥 n분 몫(은자 · 경험치)
const MS_PIC = { 'ticket:gear': 'pull', 'ticket:weapon': 'pullw', 'ticket:pal': 'pullp', 'ticket:relic': 'pullr', 'item:stone': 'stone', 'ticket:time': 'time', 'ticket:exped': 'exped', 'item:restore': 'reset', 'item:heart': 'realm', 'item:shard': 'shard', exp: 'training', hunt: 'silver', gold: 'silver' };   // v784 주문서 · 구슬 · 경험치도 그림(전엔 한자)
const msName = (k) => ({ hunt: '사냥', gold: '은자', exp: '경험치', 'ticket:exped': '원정권', 'item:heart': '심법 구슬' }[k] || ATTEND_NAME[k] || k);
const msGold = (min) => Math.round(min * KILLS_PER_MIN * goldPerMob(g?.S.hero.lv || 1));   // 은자만 주는 n분 몫(길잡이 · 하루 상자) → 지금 레벨 은자
// v677 은자 n이 사냥으로 얼마나 걸리나(평균 처치 속도 · 대략) — 「약 3시간」 · 「약 2일」
const huntFor = (n) => { const m = Math.ceil(n / Math.max(1, msGold(1))); return m < 60 ? `약 ${m}분` : m < 1440 ? `약 ${Math.round(m / 60)}시간` : `약 ${Math.round(m / 1440)}일`; };
const msRew = (d, huntKey = 'hunt') => { const o = {}; if (d.huntMin) o[huntKey] = d.huntMin; for (const [k, n] of Object.entries(d.items || {})) o[k] = n; return o; };
const msChips = (rw, raw = false) => `<span class="ms-rw">${Object.entries(rw).map(([k, n]) => `<span class="ms-chip" data-k="${esc(k)}" title="${esc(k === 'hunt' ? `사냥 ${n}분 몫(은자 · 경험치)` : msName(k))}">${MS_PIC[k] ? `<img alt="${esc(msName(k))}" loading="lazy" src="art/s2/ui/${MS_PIC[k]}.webp">` : '<i>·</i>'}<b>${k === 'hunt' ? `${n}분` : k === 'gold' ? unitS(raw ? n : msGold(n)) : k === 'exp' ? unitS(n) : `×${unitS(n)}`}</b></span>`).join('')}</span>`;   // 보상 칩은 짧게(옛 모양)
const msBar = (r, txt) => `<div class="achbar ms-bar"><i style="width:${Math.round(Math.max(0, Math.min(1, r)) * 100)}%"></i><span>${txt}</span></div>`;
// 받기 전후 지갑을 견줘 받은 것을 종류마다 한 줄로(모두 받기 알림)
const PULL_TIX = ['ticket:gear', 'ticket:weapon', 'ticket:pal', 'ticket:relic'];
const msGot = (w0, w1) => {
  const d = (k) => (w1[k] || 0) - (w0[k] || 0), ks = Object.keys(w1).filter((k) => MS_PIC[k] && d(k) > 0).sort((a, b) => (a === 'gold' ? -1 : b === 'gold' ? 1 : 0)), px = ks.filter((k) => PULL_TIX.includes(k));
  if (ks.length > 4 && px.length > 1) return ks.filter((k) => !px.includes(k) || k === px[0]).map((k) => (k === px[0] ? `뽑기권 +${unit(px.reduce((a, x) => a + d(x), 0))}` : `${msName(k)} +${unit(Math.round(d(k)))}`)).join(' · ');   // v852 일곱 가지를 다 적어 작은 화면에서 다섯 줄로 창을 덮었다 → 뽑기권 넷은 더해서
  return ks.map((k) => `${msName(k)} +${unit(Math.round(d(k)))}`).join(' · ');
};

// ── 불러오기 / 새로 시작 ──
let g = null;
// bootAt — 이 기기 저장의 마지막 시각을 열면서 읽어 둔 것. 첫 화면이 바로 저장하며 시각을 지금으로 덮으므로, 서버 것과 견줄 때는 이 값을 쓴다(새로 시작한 무인이면 null — 견주지 않고 올린다)
let bootAt = null, atHold = false;   // atHold — 서버 것과 견주기 전(또는 묻는 동안)에는 기기 저장 시각을 그대로 둔다(안 고르고 닫아도 다음에 다시 묻게)
// v778 저장을 연다 — 못 읽거나(Game.load가 null) 열려도 첫 순간에 멈추는 저장이면 오류를 낸다. 시험은 버리는 사본으로
function openSave(t) {
  const z = Game.load(t, now()); if (!z) throw new Error('저장을 읽을 수 없어요');
  z.returnCheck(now()); z.tick(now()); z.hunt(1000); z.today(); if (!Number.isFinite(z.power()) || !Number.isFinite(z.S.wallet.gold)) throw new Error('저장이 깨져 있어요');
  return Game.load(t, now());
}
// v778 멀쩡히 열린 저장을 하루 하나 따로 — 깨지면 처음부터가 아니라 이것으로 이어 한다
const PREV_KEY = SAVE_KEY + '.prev'; let saveBack = 0;
const prevRead = () => { try { const p = JSON.parse(localStorage.getItem(PREV_KEY) || 'null'); return p && typeof p.t === 'string' ? p : null; } catch { return null; } };
function prevKeep(t, at) { try { const d = dayKey(now()); if (prevRead()?.d !== d) localStorage.setItem(PREV_KEY, JSON.stringify({ d, at, t })); } catch { /* 자리 없음 — 없어도 된다 */ } }
function load() {
  let t = null; try { t = localStorage.getItem(SAVE_KEY); } catch { /* 저장소를 못 씀 */ }
  if (!t) return;
  try { g = openSave(t); } catch (e) { g = null; console.warn('[s2] load', e?.message || e); }
  atHold = true;
  if (g) { bootAt = Number(localStorage.getItem(SAVE_KEY + '.at') || 0); prevKeep(t, bootAt); return; }
  // v685 읽지 못한 저장 — 새로 골라 덮기 전에 따로 남기고(설정에서 복사), 서버 것이 있으면 덮지 않고 묻게 한다(bootAt 0 = 서버 것이 더 새것)
  bootAt = 0; saveBad = true; try { localStorage.setItem(BAD_KEY, t); } catch { /* 자리 없음 */ }
  const p = prevRead(); if (!p) return;
  try { g = openSave(p.t); bootAt = p.at || 0; saveBack = p.at || 1; localStorage.setItem(SAVE_KEY + '.at', String(bootAt)); } catch { g = null; }   // 시각도 그때로 — 서버 것이 더 새것이면 묻는다
}
const BAD_KEY = SAVE_KEY + '.bad', TAB_KEY = SAVE_KEY + '.tab', TAB_ID = `${Date.now()}-${performance.now()}`;
let saveBad = false, saveFailAt = 0;
// v685 두 창 — 같은 세이브를 두 창에서 열면 서로 덮어썼다. 나중에 연 창이 갖고, 먼저 창은 저장을 멈추고 알린다
let tabLost = false;
const tabClaim = () => { try { localStorage.setItem(TAB_KEY, TAB_ID); } catch { /* 못 씀 */ } };
function tabCheck() {
  if (tabLost) return false;
  let v = null; try { v = localStorage.getItem(TAB_KEY); } catch { /* 못 씀 */ }
  if (!v || v === TAB_ID) return true;
  tabLost = true; frozen = true;
  pop('다른 창에서 이어 하고 있어요', '<p class="note">같은 무인을 두 창에서 하면 서로 덮어써 진행이 사라져요. 이 창은 멈췄어요.</p>', [['이 창에서 이어 하기', () => location.reload()]]);
  modalOne = () => {};   // 바깥을 눌러도 그대로
  return false;
}
window.addEventListener('storage', (e) => { if (e.key === TAB_KEY && e.newValue) tabCheck(); });
window.addEventListener('pageshow', (e) => { if (e.persisted) tabCheck(); });   // 뒤로 가기로 되살아난 창
let frozen = false;   // 시험용: 저장 멈춤
let cloudHold = false;   // 서버 것이 더 새로워 「어느 것을 쓸까요」를 묻는 동안 — 고르기 전에는 서버에 올리지 않는다
function save() { if (frozen) return; try { localStorage.setItem(SAVE_KEY, g.save()); if (!atHold) localStorage.setItem(SAVE_KEY + '.at', String(Date.now())); }
  catch (e) { if (Date.now() - saveFailAt > 600000) { saveFailAt = Date.now(); console.warn('[s2] save', e?.name || e); toast('이 기기에 저장하지 못했어요(저장 공간 부족) — 설정의 「저장 코드」를 복사해 두세요'); } } }   // v685 10분에 한 번 알림
// v525 계정 · 서버 저장 — 3분마다 · 화면을 떠날 때 올린다(기기를 잃거나 지워도 Google로 되살린다)
const net = new S2Net((w) => { if (w === 'account' && net.uid !== cloudUid) { cloudOk = false; bootAt = 0; atHold = true; } if (w === 'status' && net.online) cloudCheck(); if (w !== 'push') repCheck(); if (open === 'opt' || (w === 'status' && open === 'social' && keyOf() === 'chat:0')) paintWin(); });
let cloudBusy = null;   // 올리는 중인 약속 — 꼭 올려야 할 때(force)는 그것을 기다렸다 다시 올린다
let cloudOk = false, cloudChk = null, cloudRe = 0, cloudUid = null;   // v693 서버 것을 한 번 읽어 견준 뒤에만 올린다 — 읽기가 실패했거나 아직 오는 중이면 더 새 진행을 덮을 수 있었다
async function cloudPush(force) {
  if (!g || frozen || !net.online || cloudHold) return false;
  if (!cloudOk) { cloudCheck(); return false; }
  if (cloudBusy) { if (!force) return false; await cloudBusy.catch(() => {}); if (cloudBusy) await cloudBusy.catch(() => {}); }
  if (!force && Date.now() - net.lastPush < 170000) return false;
  const p = net.push(g.save(), g.S.hero.lv, g.S.hero.job);
  cloudBusy = p;
  try { await p; rankPush(); pvpInbox(); return true; } catch (err) { console.warn('[s2net] push', err?.code || err); return false; } finally { if (cloudBusy === p) cloudBusy = null; }
}
// v547 서열 — 저장할 때 프로필도(바뀐 때만) · 월드보스는 칠 때마다 주간 점수
const wkStr = (ms) => new Date(weekKey(ms) * 86400000).toISOString().slice(0, 10);   // 그 주 월요일(한국 날) — 10자
function ensureNick() { if (!g.S.nick) g.setNick(`${JOBS[g.S.hero.job]?.name || '무인'}${(net.uid || '0000').slice(-4)}`); }
let socialPre = false;
function rankPush() {
  if (!socialPre && net.online && g) { socialPre = true; guildLoad(true); wbComLoad(); wbLastLoad(); }
  if (!net.online || !g) return; ensureNick();
  net.pushProfile(g.rankProfile()).catch((e) => console.warn('[s2net] rank', e?.code || e));
  net.pushDeck(g.S.nick, g.pvpDeck(), g.S.pvp?.score ?? 1000, g.S.hero.lv).catch((e) => console.warn('[s2net] deck', e?.code || e));   // v548 방어 덱
}
// v548 대결 — 우편함(받은 공격)을 점수에 · 진짜 상대 찾기(1분마다 새로)
let pvpAt = 0, inboxAt = 0;
function pvpInbox() {
  if (!net.online || !g || Date.now() - inboxAt < 30000) return; inboxAt = Date.now();
  net.pvpInbox().then((list) => { if (!list.length) return; const d = g.pvpDefend(list); save(); toast(`방어 기록 ${list.length}건 · 대결 점수 ${d >= 0 ? '+' : ''}${d}`); addLog(`대결 방어 ${list.length}건 (${d >= 0 ? '+' : ''}${d})`); if (open === 'social') paintWin(); }).catch((e) => console.warn('[s2net] inbox', e?.code || e));
}
function pvpFetch() {
  if (!net.online || !g || Date.now() - pvpAt < 60000) return; pvpAt = Date.now();
  net.pvpFind(g.S.pvp?.score ?? 1000).then((list) => { g.setPvpReal(list); if (open === 'social' || keyOf() === 'party:0') paintWin(); }).catch((e) => console.warn('[s2net] pvp', e?.code || e));
}
// v694 월드보스 · 문파 토벌 기록 — 횟수는 이미 썼으니 못 올렸으면(끊김 · 오프라인) 이 기기에 두고 연결되면 하나씩 다시. 그 주가 지났거나 문파가 바뀐 것은 버린다
const SENDQ_KEY = 'ifu.s2.sendq'; let sendBusy = false, sendAt = 0, wbSentAt = 0;   // 월드보스는 서버 규칙이 60초에 한 판만 받는다 — 밀린 것은 65초씩 띄워 올린다
const sendRead = () => { try { const L = JSON.parse(localStorage.getItem(SENDQ_KEY) || '[]'); return Array.isArray(L) ? L.filter((x) => x && x.v > 0 && typeof x.id === 'string') : []; } catch { return []; } };
const sendWrite = (L) => { try { if (L.length) localStorage.setItem(SENDQ_KEY, JSON.stringify(L.slice(-40))); else localStorage.removeItem(SENDQ_KEY); } catch { /* 저장 칸이 없으면 이번 판만 */ } };
function sendAdd(x) { const L = sendRead(); L.push({ ...x, id: `${Date.now()}-${L.length}`, wk: wkStr(Date.now()), uid: net.uid || null, n: 0 }); sendWrite(L); if (!net.online) toast('기록은 연결되면 올릴게요'); sendFlush(true); }
const sendOk = (x) => x.wk === wkStr(Date.now()) && (!x.uid || x.uid === net.uid) && (x.k === 'wboss' || x.gid === g.S.guildId) && (x.k !== 'gchk' || x.day === S2Net.kstDay());
async function sendFlush(now1) {
  if (sendBusy || !g || !net.online || (!now1 && Date.now() - sendAt < 20000)) return;
  sendBusy = true; sendAt = Date.now();
  try {
    for (let k = 0; k < 40; k++) {
      const L0 = sendRead(), L = L0.filter(sendOk); if (L.length < L0.length) sendWrite(L);
      const x = L.find((y) => y.k !== 'wboss' || Date.now() - wbSentAt > 65000); if (!x) break;
      ensureNick();
      const drop = () => sendWrite(sendRead().filter((y) => y.id !== x.id));
      try {
        if (x.k === 'wboss') { await net.pushWboss(x.wk, g.S.nick, x.v); wbSentAt = Date.now(); drop(); if (x.n) toastAuto(`월드보스 점수 ${unit(x.v)} — 이제 올렸어요`); }
        else if (x.k === 'gchk') { const G = await net.guildGet(x.gid); if (G?.memberIds.includes(net.uid)) await net.guildCheckin(G); drop(); guildState.at = 0; guildLoad(); }   // v699 문파 출석 — 문파 경험치가 빠지지 않게(오늘 것만 · 이미 했으면 넘어감)
        else { const RD = await net.graidHit(x.gid, x.wk, g.S.nick, x.v, x.lv); drop(); guildState.raid = RD; net.guildSay(x.gid, g.S.nick, `${g.S.nick} — 문파 토벌에 피해 ${unit(x.v)}를 보탰어요`, 'system').catch(() => {}); toast(`문파 토벌 — 피해 ${unit(x.v)} 보탬`); if (open === 'social') paintWin(); }
      } catch (e) {
        console.warn('[s2net] send', x.k, e?.code || e);
        if (/denied|invalid/.test(e?.code || '') && x.n >= 7) { drop(); continue; }   // 규칙이 받지 않는 것은 여덟 번(약 2분 반 — 60초 간격 때문에 막힌 것은 그 안에 풀린다)까지만
        sendWrite(sendRead().map((y) => (y.id === x.id ? { ...y, n: y.n + 1 } : y))); if (!x.n) toastAuto('기록을 못 올렸어요 — 연결되면 다시 올릴게요'); break;
      }
    }
  } finally { sendBusy = false; }
}
function wbPush(score) { if (g && score > 0) sendAdd({ k: 'wboss', v: Math.round(score) }); }
let rankMode = 'power', rankCache = {}, wbComState = null;   // v576
// v695 서버에서 받아 둔 이번 주 값 — 주가 바뀌면(켜 둔 채 월요일 0시) 모두 버리고 새로. 그대로 두면 지난주 합계로 새 주 보상을 받게 된다
let srvWk = null, wbLastRe = 0, wbComBusy = false;
function srvWeek() {
  const w = wkStr(Date.now()); if (w === srvWk) return; const first = srvWk === null; srvWk = w; if (first) return;
  wbComState = null; wbLastRe = 0; rankCache = {}; Object.assign(guildState, { wbLast: undefined, wbLastSum: 0, raid: null, train: null, at: 0 });
  if (net.online && g) { guildLoad(true); wbComLoad(); wbLastLoad(); }
}
const srvPaint = () => { if (open === 'social') paintWin(); else navDots(); };
function wbComLoad() {   // 이번 주 모든 무인 점수 합 — 못 읽으면 알던 합계를 그대로 둔다
  if (!net.online || wbComBusy) return; const wk = wkStr(Date.now()); wbComBusy = true;
  net.wbTotal(wk).then((r) => { if (wk === wkStr(Date.now())) wbComState = { sum: 0, n: 0, ...r, at: Date.now() }; }).catch(() => { if (wk === wkStr(Date.now())) wbComState = { sum: 0, n: 0, ...wbComState, at: Date.now() }; }).finally(() => { wbComBusy = false; srvPaint(); });
}
function wbLastLoad() {   // 지난주 내 순위 — 못 읽은 것은 「치지 않음」이 아니다(20초 뒤 다시)
  if (!net.online || guildState.wbLast !== undefined || Date.now() < wbLastRe) return;
  const wk = wkStr(Date.now() - 7 * 86400000), same = () => wk === wkStr(Date.now() - 7 * 86400000); guildState.wbLast = null;
  net.top('wb', wk, 1).then(async (r) => { const t = r?.me > 0 ? await net.wbTotal(wk).catch(() => null) : null; if (same()) { guildState.wbLast = r || { me: 0 }; guildState.wbLastSum = t?.sum || 0; } }).catch(() => { if (same()) { guildState.wbLast = undefined; wbLastRe = Date.now() + 20000; } }).finally(srvPaint);
}
// v549 문파 — 내 문파(서버) · 찾기 목록 · 문파원 프로필. 30초마다 새로 · 바꾸면 바로
const S2NetDay = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);
const guildState = { wbLast: undefined, g: null, list: null, prof: null, at: 0, busy: false, msgs: [], chatGid: null, unsub: null, seen: 0 };
// v551 문파 대화 — 문파에 있는 동안 실시간 구독 · 창을 다시 그리지 않고 목록만 고친다(쓰던 글이 지워지지 않게)
function chatWatch(gid) {
  if (guildState.chatGid === gid) return;
  if (guildState.unsub) { guildState.unsub(); guildState.unsub = null; }
  guildState.chatGid = gid; guildState.msgs = []; guildState.draft = '';
  if (!gid || !net.online) return;
  guildState.unsub = net.guildChatWatch(gid, (list) => { guildState.msgs = list; chatPaint(); navDots(); });
}
// v809 대화 숨기기 — 이 기기에서만(uid → 이름) · 말 옆 「⋯」에서 신고 · 숨기기(전체 · 문파 대화 같이)
const MUTE_KEY = 'ifu.s2.mute';
let mutes = null;
const muteMap = () => { if (!mutes) { try { mutes = JSON.parse(localStorage.getItem(MUTE_KEY) || '{}') || {}; } catch { mutes = {}; } } return mutes; };
const muted = (uid) => !!uid && Object.prototype.hasOwnProperty.call(muteMap(), uid);
function muteSet(uid, name) { const M = muteMap(); if (name == null) delete M[uid]; else M[uid] = String(name).slice(0, 12); try { localStorage.setItem(MUTE_KEY, JSON.stringify(M)); } catch { /* 이번만 */ } worldPaint(); chatPaint(); navDots(); }
const talkBtn = (m) => (m.uid && m.uid !== net.uid ? `<button class="gc-x" data-mid="${esc(m.id || '')}" aria-label="${esc(m.nick || m.name || '무인')}의 말 신고 · 숨기기">⋯</button>` : '');
function talkClick(e, list) { const b = e.target.closest?.('.gc-x'); if (!b) return false; const m = list.find((x) => x.id === b.dataset.mid); if (m) { play('click'); talkPop(m); } return true; }
function talkPop(m) {
  const nm = m.nick || m.name || '무인', gid = guildState.chatGid;
  pop(`${nm}의 말`, `<p class="gc-q">${esc(String(m.text || '').slice(0, 200))}</p><p class="note">신고하면 이 말이 운영자에게 가요. 숨기면 이 기기에서 이 무인의 말이 안 보여요.</p>`, [['닫기', null], ['숨기기', () => { muteSet(m.uid, nm); toast(`${nm}의 말을 숨겼어요 — 무림 → 대화에서 되돌릴 수 있어요`); }],
    ['신고', () => { net.reportTalk(m, gid).then((r) => toast(r === 'dup' ? '이미 신고한 말이에요' : r ? '신고했어요 — 살펴볼게요' : '신고할 수 없는 말이에요')).catch((err) => toast(err?.code === 'permission-denied' ? '신고하지 못했어요' : err?.code ? '신고하지 못했어요 — 잠시 뒤 다시' : err.message)); }]]);
}
function mutePop() {
  const L = Object.entries(muteMap()); if (!L.length) return;
  pop('숨긴 무인', `<div class="ds-list">${L.map(([, n]) => `<div class="ds-r"><span>${esc(n)}</span></div>`).join('')}</div>`, [['모두 보이기', () => { for (const [u] of L) muteSet(u, null); toast('다시 보여요'); }], ['닫기', null]]);
}
function chatHtml() {
  const L = guildState.msgs.filter((m) => !muted(m.uid));
  if (!L.length) return '<p class="note">아직 대화가 없어요 — 첫 인사를 남겨 보세요</p>';
  return L.map((m) => { const t = m.createdAt?.toDate ? m.createdAt.toDate() : null, hm = t ? `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` : '';
    return m.type === 'system' ? `<div class="gc-sys">${esc(m.text)}</div>` : `<div class="gc-m ${m.uid === net.uid ? 'me' : ''}"><b>${esc(m.name || '무인')}</b><span>${esc(m.text)}</span><small>${hm}</small>${talkBtn(m)}</div>`; }).join('');
}
const chatReadKey = () => `ifu.s2.chatRead.${g?.S?.guildId || ''}`;
const chatRead = () => { try { return +localStorage.getItem(chatReadKey()) || 0; } catch { return 0; } };
const chatLast = () => { const m = [...guildState.msgs].reverse().find((x) => x.uid !== net.uid && !muted(x.uid)); return m?.createdAt?.toMillis?.() || 0; };
function chatMarkRead() { const t = chatLast(); if (t > chatRead()) { try { localStorage.setItem(chatReadKey(), String(t)); } catch { /* 저장 못 함 */ } navDots(); } }   // v574
function chatPaint() { const el = document.querySelector('#gchat'); if (!el) return; if (el.isConnected) setTimeout(chatMarkRead, 0); const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 40; el.innerHTML = chatHtml(); if (atEnd || !el.dataset.init) { el.scrollTop = el.scrollHeight; el.dataset.init = 1; } guildState.seen = guildState.msgs.length ? (guildState.msgs.at(-1).createdAt?.toMillis?.() || 0) : 0; }
// v811 말이 거부된 까닭 — 운영자 입막음이면 언제 풀리는지(전체 · 문파 대화가 같이 쓴다)
async function talkFail(e, why) {
  if (e?.code !== 'permission-denied') { toast('보내지 못했어요'); return; }
  const m = Math.ceil((await net.mutedUntil().catch(() => 0) - Date.now()) / 60000);
  toast(m <= 0 ? why : m > 1e6 ? '운영자가 입을 막았어요 — 대화를 쓸 수 없어요' : `운영자가 입을 막았어요 — ${m < 60 ? `${m}분` : `${Math.floor(m / 60)}시간${m % 60 ? ` ${m % 60}분` : ''}`} 뒤에 말할 수 있어요`);
}
function chatSend() {
  const inp = document.querySelector('#gchat-in'); if (!inp || !g.S.guildId) return;
  const t = inp.value.trim(); if (!t) return; inp.value = ''; guildState.draft = ''; ensureNick();
  net.guildSay(g.S.guildId, g.S.nick, t).catch((e) => { if (!guildState.draft) { guildState.draft = t; const i2 = document.querySelector('#gchat-in'); if (i2 && !i2.value) i2.value = t; } talkFail(e, '보낼 수 없어요(문파원만)'); });   // v811 못 보낸 글은 돌려준다
}
// 전체 대화 — 무림 → 대화 칸이 열린 동안만 실시간 구독(닫기 · 다른 칸 · 절전이면 끊는다) · Lv 10부터 쓴다 · 5초에 하나
const WCHAT = { minLv: 10, gap: 5000, max: 80 };
const worldState = { msgs: [], unsub: null, lastAt: 0, lastText: '', draft: '' };
function worldWatch() { if (worldState.unsub || !net.online) return; worldState.unsub = net.worldChatWatch((list) => { worldState.msgs = list; worldPaint(); }); }
function worldStop() { if (worldState.unsub) { worldState.unsub(); worldState.unsub = null; } }
function worldHtml() {
  const L = worldState.msgs.filter((m) => !muted(m.uid));
  if (!L.length) return `<p class="note">${net.online ? '아직 대화가 없어요 — 첫 인사를 남겨 보세요' : '오프라인이에요 — 연결되면 대화가 보여요.'}</p>`;
  return L.map((m) => { const t = m.at?.toDate ? m.at.toDate() : null, hm = t ? `${t.getHours()}:${String(t.getMinutes()).padStart(2, '0')}` : '', jn = JOBS[m.job]?.name || '';
    return `<div class="gc-m wc-m ${m.uid === net.uid ? 'me' : ''}"><b data-uid="${esc(m.uid || '')}"><i>[Lv ${Math.floor(Number(m.lv) || 0)}${jn ? ` ${esc(jn)}` : ''}]</i> ${esc(m.nick || '무인')}${m.guild ? ` <em>${esc(m.guild)}</em>` : ''} :</b><span>${esc(m.text)}</span><small>${hm}</small>${talkBtn(m)}</div>`; }).join('');
}
function worldPaint() { const el = document.querySelector('#wchat'); if (!el) return; const atEnd = el.scrollHeight - el.scrollTop - el.clientHeight < 40; el.innerHTML = worldHtml(); if (atEnd || !el.dataset.init) { el.scrollTop = el.scrollHeight; el.dataset.init = 1; } }
// 보내기 — 돌려주는 값: true(보냄) · 'off' · 'lv' · 'empty' · 'long' · 'fast' · 'same'(시험에서도 본다)
function worldSend(text) {
  const inp = document.querySelector('#wchat-in'), t = S2Net.worldText(text ?? inp?.value ?? '');
  if (!t) return 'empty';
  if (!net.online) { toast('오프라인이라 보낼 수 없어요'); return 'off'; }
  if (g.S.hero.lv < WCHAT.minLv) { toast(`전체 대화는 Lv ${WCHAT.minLv}부터 쓸 수 있어요`); return 'lv'; }
  if (t.length > WCHAT.max) { toast(`${WCHAT.max}자까지 쓸 수 있어요`); return 'long'; }
  const left = WCHAT.gap - (Date.now() - worldState.lastAt);
  if (left > 0) { toast(`${Math.ceil(left / 1000)}초 뒤에 다시 보낼 수 있어요`); return 'fast'; }
  if (t === worldState.lastText) { toast('같은 말은 이어서 보낼 수 없어요'); return 'same'; }
  const prevAt = worldState.lastAt, prevText = worldState.lastText;
  worldState.lastAt = Date.now(); worldState.lastText = t; worldState.draft = ''; if (inp) inp.value = ''; ensureNick();
  net.worldSay(g.S.nick, t, { lv: g.S.hero.lv, job: g.S.hero.job, guild: g.S.guildId ? guildState.g?.name : '' })
    .catch((e) => { worldState.lastAt = prevAt; worldState.lastText = prevText; if (!worldState.draft) { worldState.draft = t; const i2 = document.querySelector('#wchat-in'); if (i2 && !i2.value) i2.value = t; } talkFail(e, '보낼 수 없어요(잠시 뒤 다시)'); });
  return true;
}
function guildLoad(force) {
  if (!net.online || !g) return;
  if (guildState.busy) { if (force) guildState.again = true; return; }   // v692 도는 중에 온 「바로 다시」를 버리지 않고 끝난 뒤 한 번 더
  if (!force && Date.now() - guildState.at < 30000 && guildState.for === (g.S.guildId || null)) return;
  const gid = g.S.guildId || null;
  guildState.busy = true; guildState.again = false; guildState.at = Date.now(); guildState.for = gid;   // v554 문파가 바뀌면 바로 다시
  (async () => {
    let G = null;
    if (gid) try { G = await net.guildGet(gid); } catch { return; }   // v692 통신이 끊긴 것은 「사라진 문파」가 아니다 — 문파에서 나가지 않고 다음에 다시
    if ((g.S.guildId || null) !== gid) { guildState.again = true; return; }   // 받는 사이 문파가 바뀌었으면 옛 답은 버린다
    if (G && G.memberIds.includes(net.uid)) {
      guildState.g = G; guildState.list = null;
      guildState.raid = await net.graidGet(G.id, wkStr(Date.now())).catch(() => null);   // v550
      guildState.info = await net.guildInfoGet(G.id).catch(() => ({}));   // v573
      chatWatch(G.id);   // v551
      ensureNick(); guildState.train = await net.gtrainSet(G.id, wkStr(Date.now()), g.S.nick, g.gtrainPts()).catch(() => null);   // v552 내 수련 점수 올리고 받기
      if (G.members?.[net.uid] !== g.S.nick && g.S.nick) net.guildRename(G, g.S.nick).catch(() => {});
      await gdExtraLoad(G);   // v635
      net.guildProfiles(G.memberIds).then((ps) => { guildState.prof = Object.fromEntries(ps.map((x) => [x.uid, x])); if (open === 'social' || keyOf() === 'party:0') paintWin(); });   // 동행 칸이 열려 있으면 문파원이 바로 보이게
    } else {
      if (g.S.guildId) { g.setGuild(null); save(); }   // 내보내졌거나 사라진 문파
      chatWatch(null);
      guildState.g = null; guildState.list = await net.guildList().catch(() => []);
    }
  })().catch(() => {}).finally(() => { guildState.busy = false; if (guildState.again) { guildState.again = false; guildLoad(true); } if (open === 'social' || keyOf() === 'party:0') paintWin(); else navDots(); });
}
// ── v635 문파 안쪽 갈래 — 본당(전 화면 그대로) · 연공실(연구) · 품앗이(서로 당겨 주기) · 겨루기(주간 맞수) ──
let gdTab = 'home';
const GD_TABS = [['home', '본당'], ['res', '연공실'], ['help', '품앗이'], ['war', '겨루기']];
const gdMin = (ms) => (ms >= 3600e3 ? `${Math.floor(ms / 3600e3)}시간 ${Math.round((ms % 3600e3) / 60000)}분` : `${Math.max(1, Math.round(ms / 60000))}분`);
const gdPct = (pm) => `${pm / 10}%`;   // ‰ → %
const GD_PERKS = () => [
  ['mastery', '연공실', `은자를 바쳐 연구 — 문파원 모두 은자 · 경험치 · 공격 · 방치 보상이 늘 올라요(Lv ${GUILD.research.maxLv}까지)`],
  ['friend', '품앗이', `경지 · 원정 같은 기다림을 서로 당겨요 — 하루 ${GUILD.help.perDayGive}번 도와줘요`],
  ['duel', '겨루기', `한 주 동안 맞수 문파와 점수 견주기 — 이기면 뽑기권 ${GWAR.rew.win.tix}`],
];
// 서버 문서 셋 — 연구 레벨은 내 몸에 · 내 요청에 모인 도움은 내 대기에 · 내 겨루기 점수는 올린다
async function gdExtraLoad(G) {
  guildState.res = await net.gresGet(G.id).catch(() => guildState.res || null);
  if (guildState.res && g.gresSet(G.id, guildState.res.lv)) save();
  guildState.help = await net.ghelpGet(G.id).catch(() => guildState.help || null);
  gdHelpSync();
  guildState.war = await net.gwarSet(G.id, wkStr(Date.now()), g.S.nick, g.gwarPts(), G.memberIds.length).catch(() => guildState.war || null);
}
function gdHelpSync() {
  const q = g.helpReq(), h = q && guildState.help?.helps?.[q.id]; if (!h) return 0;
  const d = g.helpSync(helpCut(h)); if (d > 0) { save(); toastAuto(`품앗이 — 문파원이 ${Game.HELP_KINDS.find(([k]) => k === q.k)?.[1] || '대기'}를 ${gdMin(d)} 당겨 줬어요`); }
  return d;
}
const gdOthers = () => Object.entries(guildState.help?.helps || {}).filter(([, h]) => h.owner !== net.uid && h.timer?.endMs > Date.now());
const gdWarCan = () => !!(guildState.war?.last && g.S.guildId && guildState.war.last.pts?.[net.uid] > 0 && (GWAR.rew[guildState.war.last.res] && g.gwarSt().got !== guildState.war.last.week || g.gwarSt().lgot !== guildState.war.last.week));   // v641 칠파 회전 보상도
const gdHelpCan = () => g.helpGiveLeft() > 0 && gdOthers().some(([, h]) => !h.by?.includes(net.uid) && (h.by?.length || 0) < GUILD.help.maxHelps);
function gdTodo() { const o = []; if (gdWarCan()) o.push('gwar'); if (gdHelpCan()) o.push('ghelp'); return o; }
function gdSeg() {
  const seg = document.createElement('div'); seg.className = 'seg gd-seg'; seg.setAttribute('role', 'tablist');
  const dot = { war: gdWarCan(), help: gdHelpCan() };
  for (const [k, nm] of GD_TABS) { const b = document.createElement('button'); b.dataset.gd = k; b.textContent = nm; b.className = `${k === gdTab ? 'on' : ''}${dot[k] ? ' dot-on' : ''}`; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(k === gdTab)); b.onclick = () => { play('click'); gdTab = k; paintWin(); }; seg.append(b); }
  return seg;
}
function gdView(tab, G, h) {
  const { add, card, R, note, box, B } = h, nowMs = Date.now(), W = g.S.wallet;
  const pic = (n) => `<img src="art/s2/ui/${n}.webp" alt="" loading="lazy" decoding="async">`;
  const wait = (t, what) => { const c = card(t, '불러오는 중…'); B.lastElementChild.classList.add('gd-full'); c(note(`${what}를 불러오고 있어요`)); };
  const busy = () => { if (guildState.gdBusy) return true; guildState.gdBusy = true; return false; };
  const done = () => { guildState.gdBusy = false; save(); paintWin(); paintHud(); navDots(); };
  if (tab === 'res') {
    const D = guildState.res; if (!D) return wait('연공실', '문파 연구');
    const { st, idle } = resStats(g.gresOn()), cost = g.gresCost(), leftN = g.gresLeft(), on = { ...st, idle };
    const run = D.run && D.run.endMs > nowMs ? D.run : null, rr = run && GRES.find((r) => r.k === run.k);
    const runH = run ? GUILD.research.waitH((D.lv[run.k] || 0) + 1) * 3600e3 : 1, runP = run ? Math.min(100, Math.max(0, 100 - ((run.endMs - nowMs) / runH) * 100)) : 0;
    add(box('gd-rs-top', `<div class="gd-rs-run">${run ? `<b>${esc(rr.name)} Lv ${(D.lv[run.k] || 0) + 1} 연구 중</b><div class="achbar gd-rs-tm"><i style="width:${runP}%"></i><span>남은 ${left(run.endMs)}</span></div><small>끝나면 문파원 모두에게 바로 붙어요</small>` : '<b>쉬는 중</b><small>막대 하나가 다 차면 바로 연구를 시작해요 · 한 번에 하나</small>'}</div>`
      + `<div class="gd-rs-on"><small>지금 늘 붙는 것</small><div>${GRES.map((r) => `<span class="${on[r.stat || 'idle'] ? 'on' : ''}"><b>${r.what}</b><em>+${gdPct(on[r.stat || 'idle'] || 0)}</em></span>`).join('')}</div></div>`));
    for (const r of GRES) {
      const lv = D.lv[r.k] || 0, tgt = resTarget(D, r.k), max = tgt >= GUILD.research.maxLv, need = gresNeed(Math.min(tgt, GUILD.research.maxLv - 1)), p = D.pts[r.k] || 0, can = resCan(D, r.k);
      const c = card(`${r.name} <small>Lv ${lv}/${GUILD.research.maxLv}</small>`, `${r.what} +${gdPct(lv * r.per)}${lv < GUILD.research.maxLv ? ` → +${gdPct((lv + 1) * r.per)}` : ''}`); B.lastElementChild.classList.add('gd-rs');
      c(box('achbar gd-rs-bar', `<i style="width:${max ? 100 : Math.min(100, (p / need) * 100)}%"></i><span>${max ? (run?.k === r.k ? '마지막 연구 중' : '다 올렸어요') : `막대 ${p} / ${need}${run?.k === r.k ? ' · 그다음 Lv' : ''}`}</span>`));
      const why = max ? '다 올렸어요' : !can ? '막대가 찼어요 — 연구를 기다려요' : leftN <= 0 ? '오늘은 다 바쳤어요 · 자정에 새로' : (W.gold || 0) < cost ? `은자가 모자라요(${unit(cost)})` : '';
      c(R('바치기', why || `은자 ${unit(cost)} · 막대 +1 · 문파 경험치 +5`, [['바치기', () => {
        play('click'); if (busy()) return; const r0 = g.gresPay(); if (!r0) { guildState.gdBusy = false; toast('바칠 수 없어요'); return; }
        save(); paintHud(); ensureNick();
        net.gresDonate(G, r.k, g.S.nick).then((x) => { guildState.res = x.doc; g.gresSet(G.id, x.doc.lv); if (x.ok) { play('coin'); toast(`${r.name}에 바쳤어요 — 오늘 ${GRES_DAY - g.gresLeft()}/${GRES_DAY}`); } else { g.gresRefund(r0); toast('막대가 이미 찼어요 — 은자를 돌려드렸어요'); } })
          .catch(() => { g.gresRefund(r0); toast('바치지 못했어요 — 은자를 돌려드렸어요'); }).finally(done);
      }, !!why]], 'i:silver:銀'));
    }
    const rk = Object.entries(D.by || {}).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...rk.map((x) => x[1]));
    const cB = card('바친 사람', `오늘 내 몫 ${GRES_DAY - leftN}/${GRES_DAY}번`); B.lastElementChild.classList.add('gd-full', 'gd-rs-by');
    if (rk.length) cB(box('gd-trl', rk.map(([id, v]) => `<div class="${id === net.uid ? 'me' : ''}"><span>${esc(D.names?.[id] || G.members?.[id] || '무인')}</span><i><u style="width:${(v / mx) * 100}%"></u></i><em>${v}</em></div>`).join('')));
    else cB(note('아직 아무도 안 바쳤어요 — 첫 막대는 5번이면 차요'));
    cB(note(`한 사람 하루 ${GRES_DAY}번 · 한 번 = 사냥 10분 몫 은자 · 연구 대기 ${GUILD.research.waitH(1)}~${GUILD.research.waitH(GUILD.research.maxLv)}시간 · 문파를 나오면 붙지 않아요`));
    return;
  }
  if (tab === 'help') {
    const H = guildState.help; if (!H) return wait('품앗이', '도움 요청');
    gdHelpSync();
    const q = g.helpReq(), mine = q && H.helps?.[q.id], list = g.helpable(), giveL = g.helpGiveLeft();
    const cA = card('내 기다림', `도움 한 번 = 남은 시간 ${GUILD.help.perHelpP / 10}% 또는 ${GUILD.help.minMs / 60000}분 · 한 요청에 ${GUILD.help.maxHelps}번`); B.lastElementChild.classList.add('gd-hp-mine');
    if (q) { const T = g.helpTimer(q.k), nm = Game.HELP_KINDS.find(([k]) => k === q.k)?.[1] || '대기', by = mine?.by || [];
      const r = R(`${esc(nm)} <small>요청 중</small>`, `도움 ${by.length}/${GUILD.help.maxHelps}${q.cut ? ` · ${gdMin(q.cut)} 당겨짐` : ''} · 남은 ${left(T.endMs)}${by.length ? ` · ${by.map((u) => esc(mine.names?.[u] || G.members?.[u] || '무인')).join(', ')}` : ''}`, [['새로', () => { play('click'); guildState.at = 0; guildLoad(true); }]], 'i:friend:友'); r.classList.add('gd-hp-on'); cA(r); }
    for (const x of list) { if (q && x.k === q.k) continue;
      cA(R(esc(x.name), `남은 ${left(nowMs + x.left)}${q ? ' · 요청은 한 번에 하나' : ''}`, [['요청', () => {
        play('click'); if (busy()) return; const rq = g.helpAsk(x.k); if (!rq) { guildState.gdBusy = false; toast('요청할 수 없어요'); return; } save(); ensureNick();
        net.ghelpAsk(G.id, rq, x.name, g.S.nick).then((doc) => { guildState.help = doc; toast('도움을 청했어요 — 문파원이 누르면 당겨져요'); net.guildSay(G.id, g.S.nick, `${g.S.nick} — ${x.name}에 도움을 청했어요(품앗이)`, 'system').catch(() => {}); })
          .catch(() => { g.ghelpSt().req = null; toast('요청하지 못했어요'); }).finally(done);
      }, !!q]], 'i:time:時')); }
    if (!q && !list.length) cA(note('지금 기다리는 것이 없어요 — 경지 · 마스터리 · 무공 강화 · 뽑기 레벨 · 원정을 시작하면 여기서 도움을 청해요'));
    const oth = gdOthers();
    const cB = card('문파원 요청', `오늘 도와줄 수 있는 횟수 ${giveL}/${GUILD.help.perDayGive}`); B.lastElementChild.classList.add('gd-hp-oth');
    for (const [id, x] of oth) { const by = x.by || [], did = by.includes(net.uid), full = by.length >= GUILD.help.maxHelps;
      cB(R(`${esc(x.nick || G.members?.[x.owner] || '무인')} <small>${esc(x.name || '')}</small>`, `남은 ${left(x.timer.endMs)} · 도움 ${by.length}/${GUILD.help.maxHelps}${did ? ' · 도왔어요' : ''}`, [[did ? '도움' : '돕기', () => {
        play('click'); if (busy()) return; ensureNick();
        net.ghelpGive(G.id, id, g.S.nick, G.memberIds).then((r) => { guildState.help = r.doc; if (!r.ok) { toast('도울 수 없어요(이미 도왔거나 다 찼어요)'); return; } const z = g.helpGave(); play('coin'); toast(`${x.nick || '문파원'} 님을 도왔어요${z ? ` — 은자 ${unit(z.gold)}` : ''}`); })
          .catch(() => toast('돕지 못했어요')).finally(done);
      }, did || full || giveL <= 0]], 'i:friend:友')); }
    if (!oth.length) cB(note('지금 도움을 청한 문파원이 없어요 — 대화로 불러 보세요'));
    cB(note(`도우면 은자(사냥 3분 몫) · 겨루기 +${GWAR.help}점 · 같은 요청은 한 번만`));
    return;
  }
  // 겨루기 — 이번 주 맞수 · 점수 막대 · 얻는 법 · 문파원 점수 · 지난주 판과 보상
  const Wd = guildState.war; if (!Wd) return wait('겨루기', '이번 주 겨루기');
  const wk = wkStr(nowMs), Rv = rival(G.id, wk, G.memberIds.length), wk0 = weekKey(nowMs) * 86400e3 - 9 * 3600e3, frac = (nowMs - wk0) / (7 * 86400e3);
  const pts = Wd.week === wk ? Wd.pts || {} : {}, us = Object.values(pts).reduce((a, b) => a + b, 0), them = rivalNow(Rv, frac), endIn = wk0 + 7 * 86400e3 - nowMs;
  const lead = us > them ? 'gd-vs-win' : us < them ? 'gd-vs-lose' : '';
  add(box(`gd-vs ${lead}`, `<div class="gd-vs-s us"><i>${pic('guild')}</i><div><b>${esc(G.name)}</b><em>${unit(us)}</em></div></div><div class="gd-vs-m"><b>VS</b><small>${us > them ? '앞서요' : us < them ? '뒤져요' : '팽팽'}</small></div><div class="gd-vs-s them"><div><b>${esc(Rv.name)}</b><em>${unit(them)}</em></div><i>${pic('duel')}</i></div>`
    + `<div class="gd-vs-bar"><i style="width:${(us + them ? us / (us + them) : 0.5) * 100}%"></i></div><small class="gd-vs-n">판정까지 ${gdMin(endIn)} · 맞수 점수는 주 내내 오르고 월요일에 견줘요 · 맞수 끝 점수 약 ${unit(Rv.final)}</small>`));
  const mineP = g.gwarPts();
  const cA = card('점수 얻는 법', `내 몫 ${unit(mineP)}점`); B.lastElementChild.classList.add('gd-war-how');
  cA(box('gd-war-ways', [['training', '수련 1점', GWAR.train], ['raid', '토벌 도전 한 번', GWAR.raid], ['friend', '품앗이 돕기', GWAR.help], ['silver', '연공실 바치기', GWAR.don]].map(([n, t, v]) => `<div><i>${pic(n)}</i><span>${t}</span><em>+${v}</em></div>`).join('')));
  if ((pts[net.uid] || 0) < mineP) cA(R('내 점수 올리기', `서버 ${unit(pts[net.uid] || 0)} → ${unit(mineP)}`, [['올리기', () => { play('click'); guildState.at = 0; guildLoad(true); }]], 'i:duel:鬪'));
  const rk = Object.entries(pts).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...rk.map((x) => x[1]));
  if (rk.length) cA(box('gd-trl', rk.map(([id, v]) => `<div class="${id === net.uid ? 'me' : ''}"><span>${esc(Wd.names?.[id] || G.members?.[id] || '무인')}</span><i><u style="width:${(v / mx) * 100}%"></u></i><em>${unit(v)}</em></div>`).join('')));
  const L = Wd.last, rec = Wd.rec || { w: 0, d: 0, l: 0, pts: 0 }, RES = { win: '이김', draw: '비김', lose: '짐' };
  const cB = card('지난주 · 전적', `${rec.w}승 ${rec.d}무 ${rec.l}패 · 승점 ${rec.pts}`); B.lastElementChild.classList.add('gd-war-last');
  if (L) { const got = g.gwarSt().got === L.week, mineL = L.pts?.[net.uid] || 0, rw = GWAR.rew[L.res];
    const r = R(`${RES[L.res] || '—'} <small>${unit(L.us)} : ${unit(L.them)} · ${esc(L.name)}</small>`, got ? '받았어요' : mineL > 0 ? `내 몫 ${unit(mineL)}점 — 뽑기권 ${rw.tix} · 은자` : '지난주에 점수를 안 내서 보상이 없어요',
      [['받기', act(() => { const z = g.gwarClaim(L, net.uid); if (z) { play('rare', 3); toast(`겨루기 ${RES[z.res]} — 뽑기권 ${z.tix} · 은자 ${unit(z.gold)}`); } return z; }), got || !(mineL > 0)]], 'i:duel:鬪'); r.classList.add(`gd-war-${L.res}`); cB(r); }
  else cB(note('지난 판이 없어요 — 이번 주가 첫 판이에요'));
  // v641 칠파 회전 — 일곱 문파 주간 순위(점수는 겨루기 점수 그대로)
  { const T = leagueTable(G.id, wk, G.memberIds.length, us, frac), top = Math.max(1, ...T.rows.map((r) => r.pts));
    const cL = card('칠파 회전', `이번 주 ${T.rank}위 / ${GLEAGUE.size} · 판정까지 ${gdMin(endIn)}`); B.lastElementChild.classList.add('gd-lg');
    cL(box('gd-lgt', T.rows.map((r, i) => `<div class="${r.me ? 'me' : ''}"><b>${i + 1}</b><span>${esc(r.me ? G.name : r.name)}</span><i><u style="width:${(r.pts / top) * 100}%"></u></i><em>${unit(r.pts)}</em><small>뽑기권 ${GLEAGUE.rew[i].tix} · 공적 ${GLEAGUE.rew[i].merit}</small></div>`).join('')));
    if (L) { const TL = leagueTable(G.id, L.week, L.n || 1, L.us, 1), gotL = g.gwarSt().lgot === L.week, mineL = L.pts?.[net.uid] || 0, rw = GLEAGUE.rew[TL.rank - 1];
      const r = R(`지난주 ${TL.rank}위`, gotL ? '받았어요' : mineL > 0 ? `뽑기권 ${rw.tix} · 공적 ${rw.merit}` : '지난주에 점수를 안 내서 보상이 없어요', [['받기', act(() => { const z = g.gleagueClaim(L, net.uid); if (z) { play('rare', 3); toast(`칠파 회전 ${z.rank}위 — 뽑기권 ${z.tix} · 공적 ${z.merit}`); } return z; }), gotL || !(mineL > 0)]], 'i:guild:派'); r.classList.add('gd-lg-last'); cL(r); }
    cL(note('여섯 문파 점수는 주 내내 오르고 월요일에 견줘요 · 순위 보상은 그 주에 점수를 낸 사람만')); }
  cB(note(`이기면 뽑기권 ${GWAR.rew.win.tix} · 비기면 ${GWAR.rew.draw.tix} · 지면 ${GWAR.rew.lose.tix}(그 주에 점수를 낸 사람) · 승점은 이기면 ${GUILD.war.winPts} · 비기면 ${GUILD.war.drawPts}`));
}
function guildDo(fn, msg) {
  if (guildState.doing) return; guildState.doing = true;   // v700 빠르게 두 번 누르면 두 문파에 들어갔다
  guildState.busy = true; paintWin();
  const was = g.S.guildId;
  fn().then((code) => { g.setGuild(code || null); save(); rankPush(); toast(msg); if (code && code !== was) net.guildSay(code, g.S.nick, `${g.S.nick} 님이 문파에 들어왔어요`, 'system').catch(() => {}); }).catch((e) => toast(e?.message || '할 수 없어요')).finally(() => { guildState.doing = false; guildState.busy = false; guildState.at = 0; guildLoad(true); });
}
async function rankLoad(mode) {
  const k = `${mode}:${wkStr(Date.now())}`, c = rankCache[k];
  if (c && Date.now() - c.at < 30000) return c.r;
  const r = await net.top(mode, wkStr(Date.now()), 50); rankCache[k] = { at: Date.now(), r }; return r;
}
// 처음 연결될 때 — 서버 진행이 이 기기보다 새로우면 고르게 한다(기기가 비었으면 그냥 받는다)
function cloudCheck() { return (cloudChk ??= cloudCheckDo().finally(() => { cloudChk = null; })); }
async function cloudCheckDo() {
  clearTimeout(cloudRe); cloudOk = false;
  try {
    const d = await net.fetch(); if (!net.online) throw new Error('offline');
    cloudOk = true; cloudUid = net.uid;   // 견준 계정 — Google을 「잇기」만 하면 uid가 그대로라 다시 묻지 않는다
    const localAt = bootAt ?? Number(localStorage.getItem(SAVE_KEY + '.at') || 0);
    bootAt = null;   // 한 번 견준 뒤로는 지금 시각으로
    if (!d) { atHold = false; cloudPush(true); return; }
    if (!g) { applyCloud(d); return; }
    if (d.at > localAt + 60000) { cloudHold = true; cloudD = d; whenFree('cloud', () => cloudAsk(localAt)); }
    else { atHold = false; cloudPush(true); }
  } catch (err) { console.warn('[s2net] check', err?.code || err); if (!cloudOk) cloudRe = setTimeout(cloudCheck, 20000); }   // 못 읽었으면 20초 뒤 다시(그동안 올리지 않는다)
}
let cloudD = null;   // 묻는 중인 서버 진행 — 안 고르고 닫았으면 설정에서 다시(v685 · 고를 때까지 서버 저장이 멈춰 있다)
function cloudAsk(localAt) {
  const d = cloudD; if (!d) return;
  pop('서버에 더 새 진행이 있어요', `<p class="note">서버: Lv.${d.lv} · ${new Date(d.at).toLocaleString()}<br>이 기기: Lv.${g.S.hero.lv} · ${localAt ? new Date(localAt).toLocaleString() : '모름'}</p>`, [['이 기기 것 쓰기', () => { cloudHold = false; cloudD = null; atHold = false; save(); cloudPush(true); returnQueue(); }], ['서버 것 받기', () => applyCloud(d)]]);
}
function applyCloud(d) {
  try { openSave(d.data); } catch { toast('서버 진행을 열 수 없어요'); return; }
  localStorage.setItem(SAVE_KEY, d.data); localStorage.setItem(SAVE_KEY + '.at', String(d.at)); frozen = true; location.reload();
}
// 저장 코드 — 글자 한 줄로 옮기기(계정 없이도)
async function exportCode() {
  save();
  const code = await encodeSave({ s2: 1, data: g.save() });
  try { await navigator.clipboard.writeText(code); toast('저장 코드를 복사했어요 — 메모장 · 카톡 나에게에 붙여 두세요'); }
  catch { pop('저장 코드', `<textarea class="gift-memo" style="height:120px" readonly>${esc(code)}</textarea><p class="note">길게 눌러 전부 복사해 두세요.</p>`); }
}
function importCode() {
  pop('저장 코드 불러오기', '<textarea id="codein" class="gift-memo" style="height:120px" placeholder="IFU1. 로 시작하는 글 전부"></textarea><p class="note">지금 이 기기의 새 시즌 진행이 코드의 진행으로 바뀌어요.</p>', [['닫기', null], ['불러오기', async () => {
    const v = document.getElementById('codein')?.value || '';
    try { const o = await decodeAny(v); if (!o || o.s2 !== 1 || typeof o.data !== 'string') throw new Error('새 시즌 저장 코드가 아니에요'); openSave(o.data); localStorage.setItem(SAVE_KEY, o.data); localStorage.setItem(SAVE_KEY + '.at', String(Date.now())); frozen = true; location.reload(); }
    catch (err) { toast(err?.message || '코드를 열 수 없어요'); }
  }]]);
  setTimeout(() => document.getElementById('codein')?.focus(), 50);
}
async function linkGoogle() {
  try {
    const r = await net.linkGoogle();
    if (r.linked) { toast(`Google 연결 · ${net.email()}`); cloudPush(true); }
    else if (r.conflict) pop('이미 쓰던 Google 계정이에요', `<p class="note">${esc(r.email)} 계정에 다른 진행이 이어져 있어요. 그 계정으로 바꾸면 그쪽 새 시즌 진행을 받아 와요(이 기기 진행은 저장 코드로 남겨 두세요).</p>`, [['그대로', null], ['그 계정으로', async () => { try { const d = await net.switchTo(r.cred); if (d) applyCloud(d); else { toast('그 계정에는 새 시즌 진행이 없어요 — 지금 진행을 올려요'); cloudPush(true); } } catch (err) { toast(err?.message || '바꾸지 못했어요'); } }]]);
  } catch (err) { toast(err?.code === 'auth/popup-blocked' ? '팝업이 막혔어요 — 다시 눌러 주세요' : err?.code === 'auth/popup-closed-by-user' ? '취소했어요' : (err?.message || '연결하지 못했어요')); }
}
function start(job) { g = new Game(newGame(job, now(), (now() & 0x7fffffff) || 1), now()); g.S.newsV = NEWS_V; g.emit('login'); save(); firstRun = true; boot(); }   // v614 firstRun — 이 판은 출석 창을 띄우지 않고 길 안내만   // v560 새로 시작하면 볼 소식 없음

// ── 토스트 · 팝업 — 지금 게임과 같은 틀(#toast .toast · #modal .sheet h2 · .btn-row) ──
// v644 같은 머리(숫자 · 「—」 앞)의 알림은 쌓지 않고 바꿔 쓴다 — 레벨이 여러 번 오르면 「성장 봇짐이 생겼어요 — 받을 것 n개」가 겹겹이 쌓였다
const toastKey = (t) => String(t).split(/[—·(\d]/)[0].trim();
const TOAST_MAX = 3;   // v833 한꺼번에 떠 있는 알림 — 재 보니 셋까지는 모든 화면 크기 · 상태(들판 · 창 · 모달)에서 다 들어간다
// v842 저절로 뜨는 알림(사냥 · 도전 · 축제 …)은 알림 창 · 뽑기 화면 · 기능 소개가 떠 있으면 미뤄 두었다가 닫힌 뒤 하나씩 — 돌아옴 카드의 제목 · 시간 · 받은 양 이름을 덮었다. 단추를 눌러 뜨는 알림은 그대로 바로
//   autoT: 사냥 기록(g.feed)을 풀어내는 동안 참. LATE_MS 넘게 밀린 것은 버린다(기록 줄에는 남는다) · keep이면 끝까지
let autoT = false, lateAt = 0, achHold = 0, featTalk = 0; const lateT = [], LATE_MS = 20000;
const covered = () => popBusy() || !!document.querySelector('#feat');
const talking = () => $('toast').childElementCount > 0 || achBusy;   // 알림이나 업적 띠가 떠 있나
function toastLate(t, keep = false) { const k = toastKey(t), i = lateT.findIndex((x) => x.k === k); if (i >= 0) lateT.splice(i, 1); lateT.push({ k, t, keep, at: now() }); if (lateT.length > TOAST_MAX) lateT.splice(Math.max(0, lateT.findIndex((x) => !x.keep)), 1); }
const toastAuto = (t) => (covered() ? toastLate(t) : toast(t));   // 단추와 상관없이 저절로 뜨는 알림
function lateTick(t) {
  if (!lateT.length || t < lateAt) return; lateAt = t + 250;
  for (let i = lateT.length - 1; i >= 0; i--) if (!lateT[i].keep && t - lateT[i].at > LATE_MS) lateT.splice(i, 1);
  if (!lateT.length || covered() || saverOn || talking() || featTick()) return;   // 기다리는 기능 소개가 있으면 그것이 먼저
  if (achQ.length) { achPump(); if (achBusy) return; }   // 기다리는 업적 띠도 먼저
  toast(lateT.shift().t);
}
function toast(t, go = null) {   // v839 go — 누르면 할 일(소식 보기). 그런 알림은 8초 · 뒤에 온 알림에 밀리지 않는다
  if (autoT && covered()) { toastLate(t); return; }
  const k = toastKey(t), box = $('toast'), ms = go ? 8000 : 2700;
  if (k.length >= 4) for (const o of box.children) if (o.dataset.k === k) { o.textContent = t; clearTimeout(o._t); o._t = setTimeout(() => o.remove(), ms); return; }
  while (box.children.length >= TOAST_MAX) { const o = [...box.children].find((x) => !x.classList.contains('act')) || box.firstElementChild; clearTimeout(o._t); o.remove(); }   // v833
  const d = document.createElement('div'); d.className = 'toast'; d.dataset.k = k; d.textContent = t; box.append(d); d._t = setTimeout(() => d.remove(), ms); if (box.childElementCount === 1) toastPlace(box);
  if (go) { d.classList.add('act'); d.setAttribute('role', 'button'); d.onclick = () => { clearTimeout(d._t); d.remove(); go(); }; }
}
// v857 들판에서 알림 띠가 싸우는 무인 몸 위에 떴다(844×390에서 뜰 때마다 가슴 · 허리를 2.7초) → 겹치면 비킨다: 바닥에 서 있으면 머리 위, 위층이면 발밑. 창 · 알림 창 · 결과 띠가 있을 때의 자리는 그대로(그 자리들은 --tb를 안 쓴다)
function toastPlace(box) {
  box.style.removeProperty('--tb');
  const c = window.__cam; if (!c || open || saverOn || popBusy()) return;
  const q = klRect(box, cv.getBoundingClientRect()), VH = document.body.offsetHeight, s = c[5], hh = 1385 * s, x = c[2], y = c[3], h = q.b - q.t;
  if (q.l > x + 350 * s || q.r < x - 350 * s || q.b < y - hh * 0.92 || q.t > y - hh * 0.08) return;
  const yb = y > VH * 0.6 ? y - hh + 6 : y + 4 + h;
  if (yb - h > 40 && yb < VH - 84) box.style.setProperty('--tb', `calc(${Math.round(VH - yb)}px - var(--sb))`);
}
// v595 친구에게 알리기 — 손전화면 공유 창(카톡 · 문자 …), 없으면 주소 복사, 그것도 안 되면 주소를 보여 줌
const shareUrl = () => location.origin + location.pathname.replace(/[^/]*$/, '');
let shareLast = '';
async function shareGame(code = '') {
  const url = shareUrl() + (code ? `?g=${code}` : ''), title = document.title; shareLast = url;
  if (navigator.share && !navigator.webdriver) { try { await navigator.share({ title, text: code ? `${title} — 우리 문파로 와요(코드 ${code})` : `${title} — 같이 해요`, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(url); toast(code ? '초대 주소를 복사했어요 — 친구에게 붙여 보내세요' : '게임 주소를 복사했어요 — 친구에게 붙여 보내세요'); }
  catch (e) { pop('친구에게 알리기', `<p class="note">아래 주소를 길게 눌러 복사하세요</p><p style="word-break:break-all;user-select:all">${esc(url)}</p>`); }
}
// v596 문파 초대 주소(…/?g=코드) — 그 주소로 들어오면(문파가 없고 서버에 이어졌을 때) 「들어갈까요?」를 한 번 묻는다
let inviteCode = (() => { try { const c = (new URLSearchParams(location.search).get('g') || '').toUpperCase(); return /^[A-Z2-9]{6}$/.test(c) ? c : ''; } catch (e) { return ''; } })();
function inviteCheck() {
  if (!inviteCode) return;
  const t0 = Date.now(), iv = setInterval(() => {
    if (!inviteCode || Date.now() - t0 > 180000) { clearInterval(iv); return; }
    if (!g || !net.online || !$('modal').classList.contains('hidden') || document.querySelector('.gx, .duel') || $('res').classList.contains('open') || g.bossFight || g.dg) return;
    clearInterval(iv); const c = inviteCode; inviteCode = '';
    try { history.replaceState(null, '', location.pathname); } catch (e) { /* 주소는 그대로 */ }
    if (g.S.guildId) { if (g.S.guildId !== c) toast('이미 문파에 들어 있어요 — 초대는 넘겼어요'); return; }
    pop('문파 초대', `<p class="note">친구가 문파로 불렀어요 — 코드 <b>${esc(c)}</b></p>`, [['나중에', null], ['들어가기', () => { ensureNick(); guildDo(() => net.guildJoin(c, g.S.nick), '문파에 들어갔어요'); }]]);
  }, 1000);
}
// v684 저절로 뜨는 창(돌아옴 · 출석 · 서버 진행 묻기)은 열린 창을 덮지 않고 닫힌 뒤에 — 덮으면 묻던 창의 단추가 사라졌다. 같은 이름(k)은 마지막 것 하나만
const freeQ = {};
const popBusy = () => !$('modal').classList.contains('hidden') || !!document.querySelector('.gx, .duel') || $('res').classList.contains('open');
function whenFree(k, fn, first = 0) {
  const had = k in freeQ; freeQ[k] = fn; if (had) return;
  // 서버 진행 묻기는 저절로 뜬 카드(돌아옴 · 출석)보다 먼저 — 어느 진행을 쓸지 고르기 전에 보상을 받으면 안 된다. 밀린 카드는 고른 뒤 다시(returnQueue)
  const over = () => k === 'cloud' && !$('modal').classList.contains('hidden') && !!$('modal').querySelector('.sheet.rets, .sheet.attw') && !document.querySelector('.gx, .duel');
  const go = () => { if (popBusy() && !over()) { setTimeout(go, 400); return; } const f = freeQ[k]; delete freeQ[k]; f(); };
  if (first) setTimeout(go, first); else go();
}
// v837 결과 창(#res)은 열린 알림 창(돌아옴 · 출석 · 오늘의 요약 …) 위를 덮지 않는다 — 그 창이 닫힌 뒤에 뜬다.
//   창이 떠 있는 동안에도 사냥은 돌아서, 그사이 두목을 잡으면 결과 창이 알림 창을 덮었다(#res가 #modal보다 위) — 「확인」 자리에 「다음 스테이지」가 와서 잘못 눌렸다
//   late — 10초 넘게 묵었으면 창 대신 할 일(진 결과: 그사이 사냥이 이어져 지난 이야기가 된다 → 기록 한 줄만). 첫 처치 · 던전 · 토벌 결과는 늦어도 보여 준다
const resWait = (fn, late = null) => { if ($('modal').classList.contains('hidden')) return false; const at = now(); whenFree('res', () => (late && now() - at > 10000 ? late() : fn())); return true; };
const modalOn = () => !$('modal').classList.contains('hidden');   // v846 알림 창에 그리는 고리는 이것을 본다 — 닫아도 내용은 남아 있어 isConnected만으로는 멈추지 않는다
function closeModal() { $('modal').classList.add('hidden'); $('modal').classList.remove('first'); $('modal').querySelector('.sheet').classList.remove('rets', 'retsm'); modalOne = null; }
// v594 알림 창 바깥(어두운 곳)을 누르면 닫힌다 — 단추가 「확인」 하나뿐이면 그 단추를 누른 것과 같게, 여럿이면 그냥 닫기(고르지 않음).
//   창이 뜨자마자(0.3초) 누른 것은 잘못 누름으로 보고 넘긴다
let modalOne = null, modalAt = 0;
if (typeof MutationObserver !== 'undefined') new MutationObserver(() => { if (!$('modal').classList.contains('hidden')) modalAt = Date.now(); }).observe($('modal'), { attributes: true, attributeFilter: ['class'] });
$('modal').addEventListener('click', (e) => {
  if (e.target !== $('modal') || Date.now() - modalAt < 300) return;
  modalOut();
});
function modalOut() { const f = modalOne; if (f) f(); else { closeModal(); if (g) paintHud(); } }   // v736 Esc도 바깥 누름과 같게
function pop(title, html, acts = [['확인', null]]) {
  const sh = $('modal').querySelector('.sheet');
  sh.classList.toggle('wide', false); sh.classList.remove('enhs', 'attw', 'rets', 'retsm', 'jobpick', 'cl-w', 'cl-sm'); sh.innerHTML = `<h2>${esc(title)}</h2><div>${html}</div><div class="btn-row" style="margin-top:12px${acts.length > 3 ? ';display:grid;grid-template-columns:repeat(3,1fr)' : ''}"></div>`;
  const a = sh.querySelector('.btn-row');
  acts.forEach(([label, fn], i) => { const b = document.createElement('button'); b.className = `btn${i === acts.length - 1 ? ' primary' : ''}`; b.textContent = label; b.onclick = () => { closeModal(); fn?.(); paintHud(); paintWin(); }; a.append(b); });
  modalOne = acts.length === 1 ? () => a.firstChild.click() : null;
  $('modal').classList.remove('hidden');
}

// v613 두목 도감 — 별(그림) · 날짜 · 자세히 창(장 배경 위 큰 그림 · 수치 · 패턴 · 별 · 토벌 바로 가기)
const DEX_STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6l2.9 6 6.6.8-4.9 4.6 1.3 6.5L12 17.3 6.1 20.5l1.3-6.5L2.5 9.4l6.6-.8z"/></svg>';
const dexStars = (n) => `<span class="dex-st" aria-label="토벌 별 ${n} / 3">${[0, 1, 2].map((i) => `<i class="${i < n ? 'on' : ''}">${DEX_STAR}</i>`).join('')}</span>`;
// v782 무인 그림 — 지금 사냥터를 배경으로 내 모습 · 이름 · 숫자 넷을 1200×630 한 장으로. 기기 안에서만 그린다(서버에 올리지 않음)
async function heroCard() {
  const cv = document.createElement('canvas'), x = cv.getContext('2d'), H = g.S.hero, T = g.stage(), W = 1200, HH = 630; cv.width = W; cv.height = HH;
  const bg = await new Promise((r) => { const im = new Image(); im.onload = () => r(im); im.onerror = () => r(null); im.src = `art/s2/bg/c${Math.max(1, Math.min(CHAPTERS.length, chapterOf(g.zoneLv())))}.webp`; });
  const FF = getComputedStyle(document.body).fontFamily, SF = getComputedStyle(document.documentElement).getPropertyValue('--serif') || FF; try { await document.fonts?.ready; } catch { /* 글꼴 없이 */ }
  const paint = () => {
    x.fillStyle = '#17130e'; x.fillRect(0, 0, W, HH); if (bg) { const k = Math.max(W / bg.width, HH / bg.height); x.drawImage(bg, (W - bg.width * k) / 2, (HH - bg.height * k) * 0.7, bg.width * k, bg.height * k); }
    const gr = x.createLinearGradient(0, 0, W, 0); gr.addColorStop(0, 'rgba(12,10,8,.12)'); gr.addColorStop(0.36, 'rgba(12,10,8,.35)'); gr.addColorStop(0.5, 'rgba(12,10,8,.86)'); gr.addColorStop(1, 'rgba(12,10,8,.92)'); x.fillStyle = gr; x.fillRect(0, 0, W, HH);
    x.save(); drawHero(x, 290, 566, H.job, H.lv, { t: 0.4, scale: 5, eq: g.lookEq(), me: 1 }); x.restore();
    const tx = (s, px, py, font, col, max) => { x.font = font; x.fillStyle = col; x.fillText(s, px, py, max); }; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
    const nm = g.S.nick || JOBS[H.job].name, L = 590; if (g.S.titleOn) tx(`「${g.S.titleOn}」`, L, 92, `700 26px ${FF}`, titleByName(g.S.titleOn)?.col || '#f0cf7c', 540);
    tx(nm, L - 2, 160, `900 60px ${SF}`, '#fff', 540); tx(`${JOBS[H.job].name}${H.adv ? ` · ${H.adv}차 ${jbTitle(H.job, H.adv)}` : ''}`, L, 204, `600 27px ${FF}`, 'rgba(255,255,255,.78)', 540);
    const V = [['레벨', `Lv ${H.lv}`], ['전투력', pwN(g.power())], ['가장 멀리', `${Math.ceil(T.top / 10)}장 ${((T.top - 1) % 10) + 1}칸`], ['잡은 몹', unit(g.S.kills || 0)]];
    V.forEach(([k, v], i) => { const px = L + (i % 2) * 272, py = 242 + Math.floor(i / 2) * 128; x.fillStyle = 'rgba(255,255,255,.07)'; x.beginPath(); x.roundRect ? x.roundRect(px, py, 256, 112, 14) : x.rect(px, py, 256, 112); x.fill(); tx(k, px + 20, py + 38, `600 21px ${FF}`, 'rgba(255,255,255,.66)', 216); tx(v, px + 20, py + 86, `900 40px ${FF}`, '#f6d98c', 216); });
    const day = g.S.created > 1e12 ? `${Math.max(1, Math.floor((now() - g.S.created) / 86400000) + 1)}일째 강호` : ''; x.fillStyle = 'rgba(232,194,106,.5)'; x.fillRect(L, 524, 528, 2); tx(document.title, L, 570, `900 28px ${SF}`, '#e8c26a', 330); if (day) { x.textAlign = 'right'; tx(day, L + 528, 568, `600 23px ${FF}`, 'rgba(255,255,255,.75)', 190); }
  };
  paint(); await new Promise((r) => setTimeout(r, 500)); paint();   // 입은 것 그림이 늦게 오면 한 번 더
  const blob = await new Promise((r) => cv.toBlob(r, 'image/png')); if (!blob) { toast('그림을 만들지 못했어요'); return; }
  const url = URL.createObjectURL(blob), file = typeof File === 'function' ? new File([blob], 'hero.png', { type: 'image/png' }) : null, can = !!(file && navigator.canShare?.({ files: [file] }));
  pop('무인 그림', `<img class="hc-img" src="${url}" alt="${esc(g.S.nick || JOBS[H.job].name)} — Lv ${H.lv} · 전투력 ${pwN(g.power())}"><p class="note">길게 눌러 저장할 수도 있어요</p>`, [['닫기', null], ...(can ? [['보내기', () => navigator.share({ files: [file], title: document.title }).catch(() => {})]] : []), ['저장', () => { const a = document.createElement('a'); a.href = url; a.download = `무인_${dexDate(now())}.png`; document.body.append(a); a.click(); a.remove(); toast('그림을 저장했어요'); }]]);
  setTimeout(() => URL.revokeObjectURL(url), 300000);
}
// v777 요즘 걸음 — 날마다의 전투력 막대(한 가지 값 · 0부터) · 누르면 그날의 레벨 · 칸 · 처치
function stepsCard(card, note) {
  const D = g.steps(14), R = D.rows, max = Math.max(1, ...R.map((x) => x.pw)), stg = (t) => `${Math.ceil(t / 10)}장 ${((t - 1) % 10) + 1}칸`, dt = (d) => { const x = new Date(d * 86400000); return `${x.getUTCMonth() + 1}.${x.getUTCDate()}`; };
  const c = card('요즘 걸음', '날마다 처음 들어왔을 때의 전투력'), el = document.createElement('div'); el.className = 'sp-w';
  if (R.length < 2 || !D.days) { c(note('내일부터 날마다의 전투력이 막대로 쌓여요')); return; }
  const sum = [D.pwP > 0 && (D.pwP >= 200 ? `전투력 ${((x) => (x < 100 ? x : unit(Math.round(x))))(Math.round(D.pwP / 10 + 10) / 10)}배` : `전투력 +${D.pwP}%`), D.lv > 0 && `Lv +${D.lv}`, D.top > 0 && `${D.top}칸 나아감`, D.kills > 0 && `${unit(D.kills)}마리 처치`].filter(Boolean);
  el.innerHTML = `<p class="sp-s"><small>${D.days}일 전보다</small> ${sum.length ? sum.map((x) => `<b>${x}</b>`).join('') : '<b>그대로</b>'}</p><div class="sp-b" role="group" aria-label="날마다의 전투력">${R.map((x, i) => `<button type="button" data-i="${i}" aria-label="${x.now ? '지금' : dt(x.day)} 전투력 ${pwN(x.pw)}"><i style="height:${Math.max(3, Math.round(x.pw / max * 100))}%"></i></button>`).join('')}</div><div class="sp-x"><span>${dt(R[0].day)}</span><span>지금</span></div><p class="sp-d" aria-live="polite"></p>`;
  const pick = (i) => { const x = R[i]; for (const b of el.querySelectorAll('.sp-b button')) b.classList.toggle('on', +b.dataset.i === i); el.querySelector('.sp-d').innerHTML = `<b>${x.now ? '지금' : dt(x.day)}</b> 전투력 ${pwN(x.pw)} · Lv ${x.lv} · ${stg(Math.max(1, x.top))}${x.dk ? ` · 그사이 ${unit(x.dk)}마리` : ''}`; };
  for (const b of el.querySelectorAll('.sp-b button')) { b.onclick = () => { play('click'); pick(+b.dataset.i); }; b.onpointerenter = (e) => { if (e.pointerType === 'mouse') pick(+b.dataset.i); }; }
  pick(R.length - 1); c(el);
}
const AG_DO = [['받기', '출석 · 하루 상자 · 문파 출석 · 임무와 업적 보상'], ['던전', '수련동 소탕 · 원정 · 동행 토벌 · 무한 탑 · 전직'], ['뽑기', '가진 뽑기권만(장비 · 병기 · 동료 · 영물)'], ['성장', '최고 장비 · 무공 · 강화 · 마스터리 · 경지 · 강호행'], ['안 해요', '은자로 뽑기 · 단계를 잃을 수 있는 성혼']];   // v779
const dexDate = (ms) => { const d = new Date(ms); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()}`; };
function dexPop(x) {
  const ch = x.ch, B0 = CHBOSS[ch];
  const pats = [...x.pats, 'ult'].map((p2) => CB_PATS[p2]).filter(Boolean).map((P) => `<span class="pill">${esc(P.name)}${P.x ? ` ×${P.x}` : ''}</span>`).join('');
  const stats = [['레벨', `Lv ${g.raidLv(ch)}`], ['체력', `×${CB.hpX} · 막대 ${CB.bars}줄`], ['제한', `${CB.limitMs / 1000}초`], ['처치', x.beat ? `${g.S.chb?.[ch] || 0}번` : '아직']];
  const html = `<div class="dex-d"><div class="dex-stage" style="background-image:url(art/s2/bg/c${ch}.webp);--bc:${B0.col}"><img src="art/s2/chb/chb${ch}.webp" alt="${esc(x.name)}"></div>
    <div class="dex-info"><small>${ch}장 ${esc(CHAPTERS[ch - 1])} · ${ch * 10}칸</small><b class="dex-tt">${esc(x.title)}</b><p class="dex-lore">${esc(BOSS_LORE[ch] || '')}</p>
    <div class="dex-sg">${stats.map(([k, v]) => `<div>${k}<b>${v}</b></div>`).join('')}</div>
    <div class="dex-pats">${pats}</div>
    <div class="dex-rec">${dexStars(x.star)}<span>${x.best ? `최고 ${(x.best / 1000).toFixed(1)}초` : '토벌 기록 없음'}${x.at ? ` · 첫 처치 ${dexDate(x.at)}` : ''}${x.manual ? ' · 손으로 피함' : ''}</span></div></div></div>`;
  pop(`${ch}장 · ${x.name}`, html, x.beat ? [['토벌', () => openWin('dgn', 1)], ['닫기', null]] : [['닫기', null]]);
  $('modal').querySelector('.sheet').classList.add('wide', 'dexw');
}

// v620 모음 칸 자세히 — 큰 그림 · 등급 · Lv · 각성 점 · 겹친 수 · 보유/장착 효과(지금 → 다음 레벨 · 다음 각성) · 레벨 업
//   각성과 끼기는 뽑기가 알아서 한다(손으로 하는 것 없음) — 여기서는 보여 주기만
const CL_STAT = { mainDmg: '주 피해', final4: '최종 피해④', final2: '최종 피해②', hpP: '체력' };
const CL_GCOL = ['#a8a29e', '#7cc47a', '#6aa8e0', '#b27ae0', '#e8c26a'];
function collPop(sys, k) {
  const C = g.S.colls[sys], D = COLLECT[sys], o = C.own[k], gr = kindGrade(sys, k), nm = collName(sys, k), W = g.S.wallet;
  const full = sys === 'pal' ? ' cl-full' : '', src = full ? `art/s2/pal/p${k}.webp` : `art/s2/coll/${sys}-${k}.webp`, gc = CL_GCOL[gr] || '#aaa';   // v801 동료는 전신으로
  if (!o) {
    pop(nm, `<div class="cl-d cl-no${full}" style="--gc:${gc}"><div class="cl-art"><img src="${src}" alt="${esc(nm)} 그림자"></div>
      <div class="cl-info"><small>${D.name} · <b class="g${gr}t">${GRADES[gr]}품</b></small><b class="cl-get">뽑기로 얻어요</b>
      <p class="note">가지기만 해도 ${CL_STAT[D.ownStat]} +${clPm(D.own[gr] * clMul(C))} · 끼면 ${CL_STAT[D.layer]} +${clPm(D.equip[gr] * clMul(C))}</p>${trLine(sys, k, trBase(sys, k), '끼면')}</div></div>`, [['닫기', null]]);
    $('modal').querySelector('.sheet').classList.add('cl-sm');
    return;
  }
  const mul = clMul(C), slot = C.eq.indexOf(k), sub = slot > 0 && D.subShare ? D.subShare : 1;
  const ownV = (awk) => D.own[gr] * (1 + (awk * AWAKE_STEP_P) / 1000) * mul;
  const eqV = (awk, lv) => D.equip[gr] * (1 + (awk * AWAKE_STEP_P) / 1000) * (1 + (lv * COLLECT_LV_P) / 1000) * mul * sub;
  const lvMax = o.lv >= COLLECT_LV_MAX, awMax = o.awk >= AWAKE_MAX, need = awMax ? 0 : AWAKE_NEED[o.awk], have = Math.max(0, o.n - 1);
  const dots = Array.from({ length: AWAKE_MAX }, (_, i) => `<i class="${i < o.awk ? 'on' : ''}"></i>`).join('');
  const rows = [
    [`보유 · ${CL_STAT[D.ownStat]}`, ownV(o.awk), null, awMax ? null : ownV(o.awk + 1)],
    [`장착 · ${CL_STAT[D.layer]}${sub < 1 ? ` (부 칸 ×${Math.round(sub * 100)}%)` : ''}`, eqV(o.awk, o.lv), lvMax ? null : eqV(o.awk, o.lv + 1), awMax ? null : eqV(o.awk + 1, o.lv)],
  ];
  const html = `<div class="cl-d${full}" style="--gc:${gc}"><div class="cl-art"><img src="${src}" alt="${esc(nm)}">${slot >= 0 ? `<u>장착 ${slot + 1}번 칸</u>` : ''}</div>
    <div class="cl-info"><small>${D.name} · <b class="g${gr}t">${GRADES[gr]}품</b></small>
      <div class="cl-lv"><span>Lv <b>${o.lv}</b>/${COLLECT_LV_MAX}</span><span class="cl-awk" aria-label="각성 ${o.awk} / ${AWAKE_MAX}">각성 ${dots} <b>${o.awk}/${AWAKE_MAX}</b></span></div>
      <div class="cl-cp">${awMax ? '각성 끝 · 겹친 것 ' + have + '개' : `겹친 것 <b>${have}</b> / 다음 각성 ${need}개`}<div class="cl-bar"><i style="width:${awMax ? 100 : Math.min(100, Math.round((have / need) * 100))}%"></i></div></div>
      <div class="cl-ef"><div class="cl-h"><span>효과</span><span>지금</span><span>Lv+1</span><span>각성+1</span></div>${rows.map(([l, a, b, c]) => `<div><span>${l}</span><b>${clPm(a)}</b><span>${b == null ? '—' : clPm(b)}</span><span>${c == null ? '—' : clPm(c)}</span></div>`).join('')}</div>
      ${trRow(C, k, slot)}
      <p class="note">${slot >= 0 ? '낀 것 · 기질 켜짐' : `안 낌(기질은 낄 때만) · ${isManual(C) ? '직접 고름 — 끼기로 칸을 골라요' : `추천 자동`}`} · 겹치면 저절로 각성</p></div></div>`;
  pop(nm, html, slot >= 0 ? [['칸 옮기기', () => trPick(sys, k)], ['빼기', act(() => { const r = g.collEquip(sys, slot, null); if (r) toast(`${nm} 뺌 · 직접 고름`); return r; })], ['닫기', null]] : [['끼기', () => trPick(sys, k)], ['닫기', null]]);   // 레벨 올리기 재료(정수)를 얻을 곳이 아직 없어 단추는 뺐다
  rl2CollPv(sys, k);   // v634 끼면 · 빼면 전투력
  const sh = $('modal').querySelector('.sheet'); sh.classList.add('cl-w');
}
const clMul = (C) => 1 + Math.min(TOTAL_AWAKE_CAP, totalAwake(C) * TOTAL_AWAKE_P) / 1000;
const clPm = (v) => `${(v / 10).toFixed(1)}%`;
// v635 고유 기질 — 글 · 자세히 줄 · 칸 고르기(끼면 전투력 미리 보기) · 장착 칸 줄(추천 자동 / 직접 고름)
const TR_SHORT = { boss: '두목 피해', mob: '몹 피해', crit: '치명', critDmg: '치명 피해', skill: '무공 피해', basic: '평타 피해', cdr: '무공 쿨', heal: '처치 회복', gold: '은자', exp: '경험치', guard: '받는 피해', pierce: '관통', stun: '무력화', splash: '평타 옆' };
const trBase = (sys, k) => Math.round(TRAIT[traitOf(sys, k)].v * TRAIT_GX[kindGrade(sys, k)] / 1000 * TRAIT_SYS_P[sys] / 1000);
const trSign = (sys, k, v) => `${TRAIT[traitOf(sys, k)].neg ? '−' : '+'}${clPm(v)}`;
const trShort = (sys, k, v) => `${TR_SHORT[traitOf(sys, k)]} ${trSign(sys, k, v)}`;
const trLine = (sys, k, v, pre) => { const t = TRAIT[traitOf(sys, k)]; return `<p class="cl-tr1"><b>${esc(t.name)}</b> ${esc(t.txt)} ${trSign(sys, k, v)} <small>${pre} · 낄 때만</small></p>`; };
function trRow(C, k, slot) {
  const sys = C.sys, o = C.own[k], t = TRAIT[traitOf(sys, k)], sl = Math.max(0, slot), at = (awk, lv) => { const o0 = { ...o }; Object.assign(o, { awk, lv }); const v = traitVal(C, k, sl); Object.assign(o, o0); return v; };
  return `<div class="cl-tr"><span><b>기질 · ${esc(t.name)}</b><small>${esc(t.txt)}</small></span><b>${trSign(sys, k, at(o.awk, o.lv))}</b><span>${o.lv >= COLLECT_LV_MAX ? '—' : trSign(sys, k, at(o.awk, o.lv + 1))}</span><span>${o.awk >= AWAKE_MAX ? '—' : trSign(sys, k, at(o.awk + 1, o.lv))}</span></div>`;
}
const pwTxt = (d) => (d === 0 ? '전투력 그대로' : `전투력 ${d > 0 ? '+' : '−'}${unit(Math.abs(d))}`);
// 칸 고르기 — 칸마다 지금 낀 것 · 바꾸면 전투력(엔진 power를 가상으로) · 누르면 그 칸에(직접 고름으로)
function trPick(sys, k) {
  const C = g.S.colls[sys], D = COLLECT[sys], nm = collName(sys, k), cur = C.eq.indexOf(k);
  const rows = C.eq.map((x, i) => {
    const pv = i === cur ? null : g.collPreview(sys, i, k), d = pv ? pv.pw1 - pv.pw0 : 0;
    const who = x == null ? '<span class="tr-em">비었음</span>' : `<span>${esc(collName(sys, x))}<small>${trShort(sys, x, traitVal(C, x, i))}</small></span>`;
    return `<button class="tr-pk${i === cur ? ' on' : ''}" data-i="${i}"${i === cur ? ' disabled' : ''}><em>${i + 1}${D.subShare ? (i ? ' 부' : ' 주') : ''}</em>${who}<b class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${i === cur ? '여기 있음' : pwTxt(d)}</b></button>`;
  }).join('');
  pop(`${nm} — 어느 칸에?`, `<p class="note tr-pn">${trShort(sys, k, traitVal(C, k, 0))}${D.subShare ? ` · 부 칸 ${Math.round(D.subShare * 100)}%` : ''} · 고르면 직접 고름</p><div class="tr-pks">${rows}</div>`, [['닫기', null]]);
  $('modal').querySelector('.sheet').classList.add('wide');
  for (const b of $('modal').querySelectorAll('.tr-pk:not([disabled])')) b.onclick = () => { closeModal(); act(() => { const r = g.collEquip(sys, +b.dataset.i, k); if (r) toast(`${nm} → ${+b.dataset.i + 1}번 칸`); return r; })(); };
}
// 장착 칸 줄 — 모음 카드 맨 위
function trStrip(sys) {
  const C = g.S.colls[sys], D = COLLECT[sys], auto = !isManual(C), el = document.createElement('div'); el.className = 'tr-eq';
  el.innerHTML = `<div class="tr-mode" role="group" aria-label="장착 방식"><button class="${auto ? 'on' : ''}" data-m="1" aria-pressed="${auto}">추천 자동</button><button class="${auto ? '' : 'on'}" data-m="0" aria-pressed="${!auto}">직접 고름</button></div>`
    + `<div class="tr-slots">${C.eq.map((x, i) => `<button class="tr-sl${x == null ? ' empty' : ''}" data-i="${i}" style="--gc:${x == null ? '#666' : CL_GCOL[kindGrade(sys, x)]}">${x == null ? '<em>+</em>' : `<img src="art/s2/coll/${sys}-${x}.webp" alt="" decoding="async">`}<span><b>${x == null ? '비었음' : esc(collName(sys, x))}</b><small>${x == null ? '아래에서 골라 끼기' : trShort(sys, x, traitVal(C, x, i))}</small></span>${D.subShare ? `<u>${i ? '부' : '주'}</u>` : ''}</button>`).join('')}</div>`;
  for (const b of el.querySelectorAll('.tr-mode button')) b.onclick = act(() => { const on = b.dataset.m === '1'; if (on === !isManual(C)) return true; g.collAuto(sys, on); toast(on ? '추천 자동 — 좋은 것부터 다시 꼈어요' : '직접 고름 — 뽑아도 낀 것을 그대로 둬요'); return true; });
  for (const b of el.querySelectorAll('.tr-sl')) b.onclick = () => { play('click'); const x = C.eq[+b.dataset.i]; if (x == null) toast('아래 모음에서 골라 「끼기」'); else collPop(sys, x); };
  return el;
}

// 기연 — 카드 셋 중 하나. 닫아도 같은 카드가 남는다(다시 굴리지 않음)
const FATE_VIEW = { gold: ['銀', '은자'], exp: ['經', '경험치'], 'ticket:gear': ['裝', '장비 뽑기권'], 'item:stone': ['石', '강화석'], 'ticket:weapon': ['兵', '병기 뽑기권'], 'ticket:pal': ['友', '동료 뽑기권'], 'ticket:relic': ['靈', '영물 뽑기권'], 'ticket:time': ['時', '시간 티켓'] };
const fateAmt = (c) => (c.k === 'gold' || c.k === 'exp' ? `+${unit(c.n)}` : `× ${c.n}`);
// 카드 앞면 그림(art/s2/ui) · 테두리 등급(흔함 금빛 · 뽑기권 · 강화석 파랑 · 드문 것(무게 4) 보라)
const FATE_PIC = { gold: 'silver', exp: 'mastery', 'ticket:gear': 'pull', 'item:stone': 'stone', 'ticket:weapon': 'pullw', 'ticket:pal': 'pullp', 'ticket:relic': 'pullr', 'ticket:time': 'time' };
const fateTier = (k) => (k === 'gold' || k === 'exp' ? 'c' : k === 'ticket:gear' || k === 'item:stone' ? 'b' : 'p');
function fatePop() {
  const cards = g.fateOpen(); if (!cards) return;
  save();
  const sh = $('modal').querySelector('.sheet'), left = g.fateState().ready - 1, low = opt.gfx === 'low';
  sh.classList.remove('wide', 'enhs');
  sh.innerHTML = `<h2>기연</h2><p class="note">셋 중 하나를 골라요.</p><div class="fate-row${low ? ' fate-up fate-low' : ' fate-deal'}">${cards.map((c, i) => { const v = FATE_VIEW[c.k] || ['緣', c.k], pic = FATE_PIC[c.k]; return `<button class="fate-card fate-t${fateTier(c.k)}" data-i="${i}" style="--fd:${i * 120}ms" aria-label="${esc(`${v[1]} ${fateAmt(c)}`)}"><span class="fate-in"><span class="fate-back" aria-hidden="true"><em><img src="art/s2/ui/fate.webp" alt=""></em></span><span class="fate-face"><i class="fate-ic">${pic ? `<img src="art/s2/ui/${pic}.webp" alt="" decoding="async" onerror="this.remove()">` : ''}<u>${v[0]}</u></i><span>${v[1]}</span><b>${fateAmt(c)}</b></span></span></button>`; }).join('')}</div>${left > 0 ? `<div class="fate-left">남은 기연 ${left}번</div>` : ''}`;
  const row = sh.querySelector('.fate-row');
  let busy = false, tUp = 0;
  const faceUp = () => { clearTimeout(tUp); row.classList.remove('fate-deal'); row.classList.add('fate-up'); };   // 돌리는 중에 누르면 바로 앞면으로
  if (!low) tUp = setTimeout(() => { row.classList.add('fate-flip'); tUp = setTimeout(faceUp, 2 * 120 + 360); }, 2 * 120 + 300);   // 깔기(120ms씩) → 뒤집기(0.35초씩)
  row.addEventListener('pointerdown', (e) => { if (!row.classList.contains('fate-up')) { faceUp(); if (e.target.closest('.fate-card')) row.dataset.skip = '1'; } }, true);
  for (const b of sh.querySelectorAll('.fate-card')) b.onclick = () => {
    if (busy) return;
    if (row.dataset.skip) { delete row.dataset.skip; return; }   // 앞면으로 넘기려고 누른 것 — 고르지는 않는다
    if (!row.classList.contains('fate-up')) { faceUp(); return; }
    const c = g.fatePick(Number(b.dataset.i)); if (!c) { closeModal(); paintHud(); return; }   // 창이 열린 사이 자동 성장이 먼저 골랐으면 — 눌러도 아무 일 없는 창으로 남지 않게 닫는다
    busy = true; buzz(30); save();
    const done = () => {
      toast(`기연 — ${(FATE_VIEW[c.k] || ['', c.k])[1]} ${fateAmt(c)}`);
      if (row.isConnected) closeModal(); paintHud(); if (open) paintWin();
      if (g.fateState().ready > 0) fatePop();
    };
    if (low) { done(); return; }
    row.classList.add('fate-picked'); b.classList.add('fate-sel');
    const fx = document.createElement('span'); fx.className = 'fate-fx';
    for (let k = 0; k < 12; k++) { const sp = document.createElement('i'), a = (k / 12) * Math.PI * 2 + Math.random() * 0.4, d = 70 + Math.random() * 40; sp.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px`; fx.append(sp); }
    b.append(fx);
    setTimeout(done, 480);
  };
  modalOne = null;
  $('modal').classList.remove('hidden');
}

// ── 창 — 지금 게임과 같은 일곱 창(들판 양옆 단추 · 창 머리 줄) + 설정(⚙). 칸은 붉은 알약(.subtabs .seg.wide) ──
const TABS = [
  // v818 아홉 칸을 다섯으로 — 넷째 값 'pick': 그 칸을 열면 칸 줄 안에서 묶음이 펼쳐지고 하나씩 본다(화면이 큰 것들 · 임무 창처럼 한 쪽에 쌓지 않는다)
  ['char', '캐릭터', [['스탯', 'hero:0'], ['무공', 'hero:1', [['무공', 'hero:1'], ['무공 강화', 'hero:4'], ['마스터리', 'hero:2']], 'pick'], ['전직', 'hero:3'], ['경지', 'grow:3', [['경지', 'grow:3'], ['강호행', 'grow:4']], 'pick'], ['기록', 'rec:0', [['기록', 'rec:0'], ['칭호', 'title:0']], 'pick']]],
  ['bag', '장비', [['장착', 'gear:0'], ['뽑기', 'gear:1'], ['강화·성혼', 'gear:2'], ['가방', 'gear:3'], ['외형', 'look:0']]],
  ['comp', '동료', [['병기', 'grow:0'], ['동료', 'grow:1'], ['영물', 'grow:2']]],
  ['dgn', '던전', [['수련동', 'content:0'], ['토벌', 'raid:0'], ['무한 탑', 'content:1'], ['원정', 'content:2'], ['동행', 'party:0']]],
  ['map', '지도', [['스테이지', 'content:3'], ['도감', 'dex:0', [['두목 도감', 'dex:0'], ['요괴록', 'mx:0'], ['장비 도감', 'gdx:0']], 'pick']]],
  // v815 열두 칸을 다섯으로 — 날마다 도는 것 · 오래 걸리는 목표 · 철마다 도는 것 · 사는 곳 · 우편. 셋째 값이 그 칸에 차례로 그리는 묶음(이름 · 열쇠)
  ['town', '임무', [
    ['오늘', 'today:0', [['할 일', 'today:0'], ['출석', 'attend:0'], ['일일', 'mission:1'], ['현상수배', 'bounty:0']]],
    ['목표', 'mission:0', [['길잡이', 'mission:0'], ['주간', 'mission:2'], ['업적', 'ach:0']]],
    ['행사', 'pass:0', [['패스', 'pass:0'], ['축제', 'fest:0']]],
    ['상점', 'shop:0', [['상점', 'shop:0'], ['교환소', 'shop:1']]],
    ['우편', 'mail:0'],
  ]],
  ['social', '무림', [['서열', 'rank:0'], ['월드보스', 'rival:0'], ['대결', 'rival:1'], ['문파', 'rival:2'], ['대화', 'chat:0']]],
  ['opt', '설정', [['설정', 'mission:3']]],
];
const MAIN_TABS = TABS.filter((t) => t[0] !== 'opt');
// v511 창 아이콘 — 들판 HUD와 같은 선 그림(s2.html의 .ic)
const ICON = {
  char: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7"/>',
  bag: '<path d="M8 3L3 6l2 5 3-1v11h8V10l3 1 2-5-5-3c-.6 1.8-2.1 3-4 3S8.6 4.8 8 3z"/>',
  comp: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.6 2.7-6 6-6s6 2.4 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M15.6 14.2c3 .2 5.4 2.3 5.4 5.8"/>',
  dgn: '<path d="M4 21V9l8-6 8 6v12"/><path d="M9 21v-6a3 3 0 0 1 6 0v6"/>',
  map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>',
  town: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h4"/>',
  social: '<path d="M5 21V3"/><path d="M5 4h12l-2.5 4L17 12H5"/>',
  opt: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};
const ico = (k) => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICON[k] || ''}</svg>`;
// v818 고르는 칸('pick')에서 지금 보는 묶음 — '창:칸 번호' → 열쇠(이 판 동안만 기억)
const secSel = {};
const subOf = () => TABS.find((t) => t[0] === open)?.[2][tab];
const pickOf = (s, id = open, i = tab) => (s?.[3] === 'pick' ? (s[2].some((x) => x[1] === secSel[`${id}:${i}`]) ? secSel[`${id}:${i}`] : s[1]) : null);
const keyOf = () => { const s = subOf(); return pickOf(s) || s?.[1]; };
// v815 합친 칸 — 칸 하나가 묶음 여럿을 차례로 보여 준다: [칸 이름, 첫 열쇠, [[묶음 이름, 열쇠], …]] · 묶음이 없으면 예전처럼 열쇠 하나
const subKeys = (s) => (s?.[2] ? s[2].map((x) => x[1]) : s ? [s[1]] : []);
const keysOf = () => { const s = subOf(), p = pickOf(s); return p ? [p] : subKeys(s); };   // 쌓는 칸은 묶음 모두 · 고르는 칸은 고른 것 하나
const onKey = (k) => !!open && keysOf().includes(k);
// 끝낸 길잡이는 그 칸 맨 뒤로 — 다 끝낸 스물여덟 줄이 주간 · 업적을 밀어내지 않게
const secOrder = (secs) => (guideCurrent(g.S.q.guide) ? secs : [...secs.filter((x) => x[1] !== 'mission:0'), ...secs.filter((x) => x[1] === 'mission:0')]);
// 내용 열쇠(예: 'hero:1')로 그 창 · 그 칸 열기(합친 칸이면 그 묶음까지 내려간다)
function openKey(key) { if (key === 'lvbox:0') { lvbPop(); return; } for (const [id, , subs] of TABS) { const i = subs.findIndex((x) => subKeys(x).includes(key)); if (i >= 0) { const pick = subs[i][3] === 'pick'; if (pick) secSel[`${id}:${i}`] = key; openWin(id, i); if (subs[i][2] && !pick) secScroll(key); return; } } }
// 합친 칸 안의 묶음으로 내려가기 — 창이 곧바로 한 번 더 그려지면 맨 위로 돌아가므로 잠깐 뒤에 두 번 더 맞춘다(featScroll과 같은 까닭) · hit: 그 묶음 첫 카드를 한 번 빛낸다
function secScroll(key, hit) {
  const go1 = () => { const pb = $('panel-body'), a = pb.querySelector(`#wb > [data-sec="${key}"]`); if (!a) return null; const st = pb.querySelector('.subtabs');
    pb.scrollTop = a === pb.querySelector('#wb > [data-sec]') ? 0 : pb.scrollTop + topIn(a, pb) - (st ? st.offsetHeight : 0) - 6; return a; };
  if (hit) { const a = go1(); if (a) { a.classList.remove('sec-hit'); void a.offsetWidth; a.classList.add('sec-hit'); } }
  requestAnimationFrame(go1); setTimeout(go1, 160); setTimeout(go1, 420);
}
let passIv = 0;   // v836 강호 패스 — 창이 열려 있는 동안 점수가 바뀌면 다시 그린다
let dgIv = 0;   // v6xx 수련동 · 원정 — 창이 열려 있는 동안만 1초마다 남은 시간을 고친다(닫으면 멈춤)
const dgStop = () => { clearInterval(dgIv); dgIv = 0; };
let open = null, tab = 0, treeSel = null, eqSel = null, lkPrev = {};   // lkPrev: 외형 창에서 눌러 입혀 보는 중인 것(부위 → 등급) · 「이 외형으로」 전에는 보이기만
let bagOpt = '';   // v641 가방 옵션 거르기(부옵션 열쇠 · '' 전부)
const SUBN = { atkL1: '공격', hpP: '체력', defP: '방어', crit: '치명', critDmg: '치명 피해', bossDmg: '두목 피해', mobDmg: '몹 피해', pierce: '관통', goldP: '은자', expP: '경험치' };
let bagF = 'all', bagSort = 'g', bagJunkG = 3, bagMore = false, bagAsk = false;   // v521 가방 보기 · 일괄 분해 한 번 더 묻기
// 가방 「NEW」 — 가방을 지난번 열었을 때 없던 것(화면만 · 이 기기에만 기억)
const BAG_SEEN = 'ifu-s2-bagSeen';
let bagNew = new Set(), bagIn = false;
function bagMark(G) {
  let seen = null; try { const s = localStorage.getItem(BAG_SEEN); if (s) seen = new Set(JSON.parse(s)); } catch (e) { seen = null; }
  if (!bagIn) { bagNew = new Set(); bagIn = true; }
  if (seen) for (const it of G.bag) if (!seen.has(it.uid)) bagNew.add(it.uid);
  try { localStorage.setItem(BAG_SEEN, JSON.stringify([...G.bag, ...Object.values(G.eq).filter(Boolean)].map((x) => x.uid))); } catch (e) { /* 저장 못 해도 화면은 그대로 */ }
}
// 장비 아이콘: 지금 게임 그림(무기 · 방어구 · 장신구 × 등급 6)
// v515 장비 그림 — 부위 열 × 등급 일곱(무기는 지금 무인 직업 다섯), 빈 칸은 그 부위 범급을 흐리게
const eqIcon = (sl, it) => `art/s2/eq/${sl === 'weapon' ? `w-${g?.S?.hero?.job || 'sword'}` : sl}-${it ? Math.min(6, it.g) : 0}.webp`;
// 가방에서 이 칸에 낀 것보다 좋은 것(가장 좋은 하나) — 「최고 장비 모두 끼기」와 같은 잣대(v631 실제 전투력)
function bestFor(sl) {
  let best = null, bd = 0;
  for (const x of g.S.gear.bag) if (x.slot === sl) { const d = gqDp(x); if (d > bd) { bd = d; best = x; } }
  return best;
}
// v631 장비 — 끼면 「종합」(v632 전투력 × 보스 피해 · 엔진 gearVal)이 얼마나 바뀌나(엔진 gearPw · 한 번 그리는 동안은 다시 안 셈 · 그릴 때마다 gqReset)
let gqC = null, gqShown = null, gqEnhSl = null;   // gqShown: 장비 창에서 보여 주는 「새로 낀 것」(창을 떠나면 지움) · gqEnhSl: 재료 창 「돌아가기」로 열 강화 칸
const gqReset = () => { gqC = null; };
function gqDp(it) {
  if (!it || g.S.gear.eq[it.slot] === it) return 0;
  if (!gqC) gqC = { base: g.gearVal(), m: new Map() };
  let v = gqC.m.get(it.uid);
  if (v === undefined) { v = Math.round(g.gearPw(it, it.slot) - gqC.base); gqC.m.set(it.uid, v); }
  return v;
}
const gqDpTx = (d) => (d > 0 ? `<em class="gq-dp up">▲ +${unit(d)}</em>` : d < 0 ? `<em class="gq-dp dn">▼ −${unit(-d)}</em>` : '<em class="gq-dp eq">= 같음</em>');
const gqNm = (gr, up) => (gr >= 0 ? `${GRADES[gr]}품${up ? '上' : ''}` : '빈 칸');
// v631 재료 창 — 무엇에 쓰나 · 가진 것 · (need가 있으면) 부족한 만큼 · 얻는 곳마다 「가기」
const gqAmt = (k, n) => (k === 'item:restore' ? `${unit(n)}장` : k === 'gold' ? unit(n) : `${unit(n)}개`);
function gqMatPop(k, need = 0, back = null) {
  const M = MATS[k]; if (!M) return;
  const h = g.S.wallet[k] || 0, short = need > h ? need - h : 0;
  const html = `<div class="gq-mh"><img src="art/s2/ui/${M.icon}.webp" alt=""><div><b>${esc(M.name)} — ${esc(M.use)}</b><small>가진 ${gqAmt(k, h)}</small>${need ? `<small class="${short ? 'gq-short' : 'gq-ok'}">${short ? `부족 — ${gqAmt(k, short)} 더 필요` : `필요 ${gqAmt(k, need)} · 넉넉해요`}</small>` : ''}</div></div>`
    + `<div class="gq-src"><div class="gq-st">얻는 곳</div>${M.src.map((x, i) => `<div class="gq-sr"><span><b>${esc(x.t)}</b><small>${esc(x.d)}</small></span><button class="btn gq-go" data-i="${i}">가기</button></div>`).join('')}</div>`;
  pop('재료', html, back ? [['돌아가기', back], ['닫기', null]] : [['닫기', null]]);
  for (const b of $('modal').querySelectorAll('.gq-go')) b.onclick = () => { play('click'); closeModal(); openKey(M.src[+b.dataset.i].go); };
}
// 재료 칩(data-gqmat · data-gqneed)은 어디서 눌러도 재료 창 — 강화 창 안이면 「돌아가기」로 그 창
document.addEventListener('click', (e) => {
  const t = e.target.closest?.('[data-gqmat]'); if (!t || !g) return;
  e.stopPropagation(); play('click');
  const sl = gqEnhSl, back = t.closest('.sheet.enhs') && sl ? () => enhPop(sl) : null;
  gqMatPop(t.dataset.gqmat, +(t.dataset.gqneed || 0), back);
}, true);
// v631 저절로 낀 장비 알림 — 들판 오른쪽 알림 칸(#lootbox) · 한 번에 여럿이면 하나로 묶음 · 뽑기 연출 중이면 그 창이 보여 준다
let gqPend = new Map(), gqTm = 0;
function gqEqFeed(f) {
  const o = gqPend.get(f.slot);
  gqPend.set(f.slot, { ...f, fg: o ? o.fg : f.fg, dp: (o ? o.dp : 0) + f.dp });
  if (!gqTm) gqTm = setTimeout(gqEqFlush, 0);
}
function gqEqFlush() {
  gqTm = 0; const L = [...gqPend.values()]; gqPend = new Map();
  if (!L.length) return;
  const sum = L.reduce((a, x) => a + x.dp, 0);
  addLog(`새 장비 장착 — ${L.map((x) => `${SLOT_NAME[x.slot]} ${gqNm(x.g, x.up)}`).join(' · ')}${sum > 0 ? ` · 종합 +${unit(sum)}` : ''}`);
  if (document.querySelector('.gx')) return;
  const box = $('lootbox'), top = L.reduce((a, x) => (x.g > a.g ? x : a));
  const d = document.createElement('div'); d.className = `loot g${top.g} gq-eqn`; d.style.setProperty('--c', LOOT_COL[top.g] || '#fff');
  d.innerHTML = `<img src="${eqIcon(top.slot, { g: top.g, up: top.up, slot: top.slot })}" alt=""><div><b>${L.length > 1 ? `새 장비 ${L.length}칸 장착` : '새 장비 장착'}</b><small>${L.length > 1 ? L.slice(0, 3).map((x) => SLOT_NAME[x.slot]).join(' · ') + (L.length > 3 ? ' …' : '') : `${SLOT_NAME[top.slot]} · ${gqNm(top.g, top.up)}`}${sum > 0 ? ` <em>▲종합 +${unit(sum)}</em>` : ''}</small></div>`;
  box.prepend(d); while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => d.classList.add('out'), 3000); setTimeout(() => d.remove(), 3500);
}
// v631 장비 창 「새로 낀 장비」 — 저절로 · 모두 끼기로 바뀐 칸(전 → 새 · 전투력). 처음 보는 순간 엔진 표시는 지우고, 이 창을 떠날 때까지 보여 준다
function gqNewTake() {
  const N = g.gearNews(), ks = Object.keys(N);
  if (ks.length) { gqShown ??= {}; for (const sl of ks) { const o = gqShown[sl], n = N[sl]; gqShown[sl] = o ? { ...n, fg: o.fg, fup: o.fup, dp: o.dp + n.dp } : { ...n }; delete N[sl]; } save(); navDots(); }
}
function gqNewCard(c0) {
  const L = gqShown ? SLOTS.filter((sl) => gqShown[sl]) : [];
  if (!L.length) return;
  const box = document.createElement('div'); box.className = 'gq-news';
  box.innerHTML = `<div class="gq-nh">새로 낀 장비 <small>${L.length}칸</small></div>` + L.map((sl) => { const x = gqShown[sl]; return `<div class="gq-nr" data-slot="${sl}"><span>${SLOT_NAME[sl]}</span><b><i class="g${Math.max(0, x.fg)}t">${gqNm(x.fg, x.fup)}</i> → <i class="g${x.g}t">${gqNm(x.g, x.up)}</i></b>${x.dp ? gqDpTx(x.dp) : ''}</div>`; }).join('');
  c0(box);
}
// 이 칸에 it를 끼면 전투력(화면에서만 잠깐 바꿔 셈 · 바로 되돌림)
function powerWith(sl, it) { const G = g.S.gear, prev = G.eq[sl]; G.eq[sl] = it; try { return g.power(); } finally { G.eq[sl] = prev; } }
let eqCand = null;   // 장착 창 「가방에서 고르기」에서 고른 후보(uid)
function eqCell(sl) {
  const it = g.S.gear.eq[sl], S2 = g.S.gear.slots[sl], b = document.createElement('button'), best = bestFor(sl);
  b.className = `eqcell gr-cell ${it ? 'g' + it.g : 'empty'} ${eqSel === sl ? 'sel' : ''}${best ? ' gr-has-up' : ''}`;
  if (it) b.style.setProperty('--gc', GX_COL[it.g]);
  b.innerHTML = `<img src="${eqIcon(sl, it)}" alt="${SLOT_NAME[sl]}" style="${it ? '' : 'opacity:.25'}"><span class="gr-b"><span class="en">${S2.enh ? '+' + S2.enh : ''}</span><span class="sr">${S2.star ? '★' + S2.star : ''}</span></span>${best ? '<i class="gr-up" title="가방에 더 좋은 것">▲</i>' : ''}${gqShown?.[sl] ? '<i class="gq-new" title="새로 낀 장비">N</i>' : ''}<span class="nm">${SLOT_NAME[sl]}</span>`;
  if (best) b.setAttribute('aria-label', `${SLOT_NAME[sl]} — 가방에 더 좋은 것`);
  // v528 낀 장비를 누르면 바로 강화 창 · ▲(가방에 더 좋은 것)이면 아래에 바로 비교
  b.onclick = () => {
    play('click');
    if (best) { eqSel = sl; eqCand = best.uid; paintWin(); requestAnimationFrame(() => document.querySelector('.gr-cmp')?.scrollIntoView({ block: 'nearest' })); }
    else if (it) enhPop(sl); else { eqSel = eqSel === sl ? null : sl; eqCand = null; paintWin(); }
  };
  return b;
}
// ── 장비 뽑기 연출(v497) ── 카드가 차례로 뒤집힌다. 보(4)↑는 뒤집기 전에 두근(떨림 · 빛) · 신(5)↑는 화면이 번쩍 · 건너뛰기
const GX_COL = ['#9ca3af', '#7cc47a', '#6aa8e0', '#b27ae0', '#e8c26a', '#e06a5a', '#ffffff'];
const optGfx = () => opt.gfx;   // showGacha 안에서는 opt가 인자라 설정은 이걸로
// 장비 뽑기 n번 — 연출 창의 「한 번 더」도 같은 길로(뽑기권 n장 또는 은자)
function gearPull(n) {
  const r2 = g.pullGear(n);
  if (r2) showGacha(r2, { again: act(() => gearPull(n)), can: () => { const W = g.S.wallet; return (W['ticket:gear'] || 0) >= n || gachaCost(g.S.hero.lv, g.S.gacha.lv).every((x) => (W[x.k] || 0) >= Math.floor(x.n * n)); } });
  return r2;
}
function showGacha(r, opt = {}) {   // v558 opt: { title, face(it) } — 병기 · 동료 · 영물 뽑기도 같은 카드 뒤집기
  const prev = document.querySelector('.gx'); if (prev) prev.parentNode.removeChild(prev);
  const ov = document.createElement('div'); ov.className = 'gx';
  const close = () => { if (ov.parentNode) ov.parentNode.removeChild(ov); };
  const best = Math.max(...r.items.map((i) => i.g));
  ov.innerHTML = `<div class="gxt">${opt.title || '장비 뽑기'} ${r.items.length}번</div><div class="gxs"></div><div class="gxg ${r.items.length > 10 ? 'many' : r.items.length < 5 ? 'few' : ''}"></div><div class="gxb"><button class="btn skip">건너뛰기</button>${opt.again ? '<button class="btn primary again hidden">한 번 더</button>' : ''}</div>`;
  const grid = ov.querySelector('.gxg'), eqd = new Set(r.got.filter((x) => x.equipped).map((x) => x.it?.uid));
  const eqDp = new Map(r.got.filter((x) => x.equipped).map((x) => [x.it?.uid, x.dp || 0])); gqReset();   // v631 낀 것은 낄 때 오른 만큼 · 아닌 것은 지금 낀 것과 견줌
  const cards = r.items.map((it) => {
    const c = document.createElement('div'); c.className = `gc g${it.g}`; c.style.setProperty('--gc', GX_COL[it.g] || '#fff');
    c.innerHTML = `<div class="back"></div><div class="face">${opt.face ? opt.face(it) : `<img src="${eqIcon(it.slot, it)}" alt="${SLOT_NAME[it.slot]}"><b class="g${it.g}t">${GRADES[it.g]}</b><small>${SLOT_NAME[it.slot]}</small>${eqd.has(it.uid) ? `<i>장착</i>${gqDpTx(eqDp.get(it.uid) || 0)}` : it.slot && g.S.gear.eq[it.slot] !== it ? gqDpTx(gqDp(it)) : ''}`}</div>`;
    grid.append(c); return c;
  });
  document.body.append(ov);
  let i = 0, timer = null, done = false;
  const step = r.items.length > 10 ? 70 : 150;
  const flash = (gr) => { ov.classList.remove('flash'); void ov.offsetWidth; ov.style.setProperty('--gc', GX_COL[gr]); ov.classList.add('flash'); };
  const finish = () => {
    if (done) return; done = true; clearTimeout(timer);
    cards.forEach((c) => { c.classList.remove('tense'); c.classList.add('open'); });
    if (best >= 5) flash(best);
    // v624 다 뒤집으면 — 등급별 장수 칩 · 새로 n · 진(3)↑ 가장 좋은 것에 「최고」 띠와 도는 빛살(그래픽 낮음이면 빛살 없음)
    const cnt = []; r.items.forEach((it) => { cnt[it.g] = (cnt[it.g] || 0) + 1; });
    const nNew = opt.fresh ? new Set(r.items.filter(opt.fresh).map((it) => it.k)).size : 0, nEq = r.got.filter((x) => x.equipped).length;
    ov.querySelector('.gxs').innerHTML = cnt.map((n, gr) => (n ? `<span class="gxs-c" data-g="${gr}" data-n="${n}" style="--gc:${GX_COL[gr]}">${GRADES[gr]} <b>${n}</b></span>` : '')).join('')
      + (opt.fresh ? `<span class="gxs-n">새로 <b>${nNew}</b></span>` : nEq ? `<span class="gxs-n">장착 <b>${nEq}</b></span>` : '')
      + (r.got?.dx > 0 ? `<span class="gxs-n gxs-dx">도감 ★ <b>+${r.got.dx}</b></span>` : '');   // v831 이번 뽑기로 붙은 장비 도감 별
    if (best >= 3) cards.forEach((c, k) => { if (r.items[k].g === best) { c.classList.add('top'); if (optGfx() !== 'low') c.classList.add('rays'); c.insertAdjacentHTML('beforeend', '<em class="gx-rib">최고</em>'); } });
    const ag = ov.querySelector('.again'); if (ag) { ag.classList.remove('hidden'); ag.disabled = !!opt.can && !opt.can(); }
    ov.querySelector('.skip').textContent = '닫기';
    ov.querySelector('.gxt').textContent = opt.done ? opt.done(best) : r.got.some((x) => x.equipped) ? '더 좋은 것은 바로 장착했어요' : `가장 좋은 것: ${GRADES[best]}`;
  };
  const next = () => {
    if (done) return;
    if (i >= cards.length) { finish(); return; }
    const c = cards[i], it = r.items[i];
    if (it.g >= 4 && !c.classList.contains('tense')) { c.classList.add('tense'); play('tense'); timer = setTimeout(next, it.g >= 5 ? 900 : 550); return; }   // 두근
    c.classList.remove('tense'); c.classList.add('open'); if (it.g >= 5) flash(it.g); play(it.g >= 4 ? 'rare' : 'flip', it.g);
    i++; timer = setTimeout(next, step);
  };
  timer = setTimeout(next, 250);
  ov.querySelector('.skip').onclick = (e) => { e.stopPropagation(); if (done) close(); else finish(); };
  const ag = ov.querySelector('.again'); if (ag) ag.onclick = (e) => { e.stopPropagation(); if (done && !ag.disabled) opt.again(); };   // 같은 뽑기를 한 번 더(새 창으로 바뀐다)
  ov.onclick = () => { if (done) close(); else finish(); };   // 뒤집는 중에 아무 데나 누르면 한꺼번에
}
function openWin(id, t = 0) { open = id; tab = t; document.body.classList.add('winopen'); $('panel').classList.add('open'); $('panel-dim').classList.add('open'); paintWin(); paintNav(); winIn(); }
// v798 창 · 칸을 열면 카드가 위에서부터 차례로 떠오른다(투명도만 — 자리는 처음부터 그대로)
function winIn() { const B = document.querySelector('#wb'); if (!B || opt.gfx === 'low') return; B.classList.add('wi'); setTimeout(() => B.classList.remove('wi'), 520); }
// 상점 머리의 자정(한국 시각)까지 남은 시간 — 창이 상점일 때만 1초마다 고치고, 날이 바뀌면 창을 새로 그린다
let shopClock = 0;
function shopLeftTxt() { const t = now(), ms = Math.max(0, (dayKey(t) + 1) * 864e5 - 324e5 - t), s = Math.floor(ms / 1000); return `${String(Math.floor(s / 3600)).padStart(2, '0')}:${String(Math.floor((s % 3600) / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')} 남음`; }
function shopClockOff() { if (shopClock) { clearInterval(shopClock); shopClock = 0; } }
function shopClockOn() {
  shopClockOff(); const d0 = dayKey(now());
  shopClock = setInterval(() => { const el = document.querySelector('#sh-clock'); if (!onKey('shop:0') || !el) { shopClockOff(); return; } if (dayKey(now()) !== d0) { paintWin(); return; } el.textContent = shopLeftTxt(); }, 1000);
}
// v635 교환소 — 지금 보는 재화 · 다음 월요일 0시(한국 시각)까지 남은 시간(창이 교환소일 때만 30초마다 · 주가 바뀌면 다시 그림)
let exCur = 'fame', exClock = 0;
function exLeftTxt() { const t = now(), ms = Math.max(0, (weekKey(t) + 7) * 864e5 - 324e5 - t), m = Math.floor(ms / 60000), d = Math.floor(m / 1440), h = Math.floor((m % 1440) / 60); return d ? `${d}일 ${h}시간 남음` : `${h}시간 ${m % 60}분 남음`; }
function exClockOff() { if (exClock) { clearInterval(exClock); exClock = 0; } }
function exClockOn() {
  exClockOff(); const w0 = weekKey(now());
  exClock = setInterval(() => { const el = document.querySelector('#ex-clock'); if (!onKey('shop:1') || !el) { exClockOff(); return; } if (weekKey(now()) !== w0) { paintWin(); return; } el.textContent = exLeftTxt(); }, 30000);
}
function closeWin() { shopClockOff(); exClockOff(); open = null; gqShown = null; lkPrev = {}; bagIn = false; bagAsk = false; worldStop(); dgStop(); ptStop(); document.body.classList.remove('winopen'); $('panel').classList.remove('open'); $('panel-dim').classList.remove('open'); paintNav(); }
function paintNav() {
  if (!$('ptabs').children.length) for (const [id, name] of MAIN_TABS) { const b = document.createElement('button'); b.dataset.tab = id; b.innerHTML = `${ico(id)}<span>${name}</span>`; b.onclick = () => { play('click'); openWin(id); }; $('ptabs').append(b); }
  for (const b of document.querySelectorAll('.nb[data-tab], #ptabs button[data-tab]')) b.classList.toggle('active', b.dataset.tab === open);
  navDots();
}
// v636 점 셋(rd2) — 창 단추 · 창 왼쪽 줄 · 칸(sub-tab)이 같은 규칙: 받을 것 = 빨강(red) · 할 수 있는 것 = 금빛(gold) · 새 것 = 파랑 작게(new)
//   칸마다 정하고(dotSubs) 창은 그 칸들 가운데 가장 센 것(빨강 > 금빛 > 파랑). 「.dot-on」은 점이 있다는 뜻 그대로, 빛깔은 data-dot
//   금빛은 늘 켜져 있기 쉬워(올릴 무공 · 스탯 점수) 그 칸을 한 번 보면 다음 새 일까지 끈다(v520 규칙을 칸마다) · 빨강은 받을 때까지 그대로
const dotSeen = (() => { try { return JSON.parse(localStorage.getItem('ifu.s2.dots') || '{}'); } catch { return {}; } })();
let dotSaved = '';
const DOT_RANK = { new: 1, gold: 2, red: 3 };
// 무림에 받을 것 — 서버에서 불러 둔 것만 본다(없으면 조용히) · v554 주간 보상 · v577 공동 토벌 단계 · 문파 출석 · 토벌 단계 · 수련 · v574 안 읽은 문파 대화(새 것)
function socialDots(put) {
  srvWeek();   // v695
  if (g.pvpWeekReward()) put('rival:1', 'red');
  const lastWk = wkStr(Date.now() - 7 * 86400000), wr = guildState.wbLast;
  if (wr?.me && !g.S.wbGot?.[lastWk]) put('rival:0', 'red');
  if (wbComState && WB_COMMUNITY.filter((x) => (wbComState.sum || 0) >= x.at).length > g.wbCommunityGot()) put('rival:0', 'red');
  const G = guildState.g;
  if (g.S.guildId && G) {
    if (gdTodo().length) put('rival:2', 'red');
    if (g.togCan?.() || (g.cheerSt && cheerNew().length)) put('rival:2', 'red');   // v647 함께 이정표 · v648 받은 응원   // v635 겨루기 지난주 보상 · 도와줄 품앗이
    if (g.S.gChk !== dayKey(now())) put('rival:2', 'red');
    if (chatLast() > chatRead()) put('rival:2', 'new');
    const RD = guildState.raid; if (RD) { const tot = Object.values(RD.dmg || {}).reduce((a, b) => a + b, 0), lvR = RD.lv || Math.max(10, Math.floor(g.S.hero.lv / 10) * 10); if (raidPhase(tot, graidHp0(lvR)).phase > g.graidState().claimed) put('rival:2', 'red'); }
    const TR = guildState.train; if (TR && !g.gtrainState().got && Object.values(TR.pts || {}).reduce((a, b) => a + b, 0) >= GTRAIN.perMember * G.memberIds.length) put('rival:2', 'red');
  }
}
function treeOpen(left) {   // v849 남은 점수로 올릴 수 있는 무공 강화 칸이 있나 — 끼운 무공만 · 점수 · 단 문턱 · 상한
  const K = g.hero.kitState();
  return K.slots.some((id) => { const sk = id && skillById(id), nd = K.tree?.[id] || {}; if (!sk || !K.lv[id]) return false; const sp = g.hero.treeSpent(id); return treeOf(sk).some((x) => x.pts <= left && (nd[x.n] || 0) < x.max && sp >= TREE_GATE[x.tier]); });
}
function dotSubs() {
  const S = g.S, h = g.hero, W = S.wallet, D = {}, curK = open ? keysOf() : [];   // v815 합친 칸은 그 칸의 묶음 모두가 「보고 있는 것」
  const put = (key, lv, sig, sk = key) => {   // sk: 한 칸에 알릴 것이 둘이면 본 기록을 따로(v683)
    if (lv === 'gold' && sig !== undefined) { if (curK.includes(key)) dotSeen[sk] = sig; if (dotSeen[sk] === sig) return; }   // 본 금빛은 끔
    if ((DOT_RANK[lv] || 0) > (DOT_RANK[D[key]] || 0)) D[key] = lv;
  };
  // 캐릭터 — 스탯 점수 · 올릴 수 있는 무공 · 무공 강화 점수 · 전직(할 수 있는 것)
  const pts = (g.statPts?.() || 0) + (g.stat2Pts?.() || 0); if (pts > 0) put('hero:0', 'gold', `${pts}`);
  let kitUp = 0;
  try { const K = h.kitState(); for (const id of Object.keys(K.lv)) { const sk = skillById(id); if (sk && h.canKitUp(id) && (W.gold || 0) >= kitCost(K.lv[id], sk.tier)[0].n) kitUp++; } } catch { /* 없음 */ }
  if (kitUp) put('hero:1', 'gold', `${kitUp}`);
  const tree = g.treePts?.().left || 0; if (tree > 0 && treeOpen(tree)) put('hero:4', 'gold', `${tree}`);
  if (h.canAdvance?.()) put('hero:3', 'gold', `${S.hero.adv || 0}`);
  { const P = g.pathState?.(); if (P && P.open && !P.cur) put('hero:3', 'gold', 'path'); }   // v642 갈래를 아직 안 골랐다
  // 장비 — 뽑기권 10장↑(할 수 있는 것) · 저절로 새로 낀 장비(새 것)
  const tix = W['ticket:gear'] || 0; if (tix >= 10) put('gear:1', 'gold', `${Math.floor(tix / 10)}`);
  // v725 병기 · 동료 · 영물 뽑기권도 10장이면 — 처음 받는 30장씩을 모르고 지나쳤다
  ['weapon', 'pal', 'relic'].forEach((k, i) => { const n = Math.floor((W[`ticket:${k}`] || 0) / 10); if (n) put(`grow:${i}`, 'gold', `${n}`); });
  if (Object.keys(S.gearNew || {}).length) put('gear:0', 'new');
  // 던전 — 탑 이정표 상자 · 도착한 원정(받을 것) · 들어갈 수 있는 수련동 · 보낼 수 있는 원정(할 수 있는 것)
  if (g.towerMsCan() > 0) put('content:1', 'red');
  const I = g.idleState(), dk = dayKey(now());
  if (I.run?.done) put('content:2', 'red'); else if (I.canSend) put('content:2', 'gold', `${dk}`);
  const dgN = Object.keys(DAILY_DUNGEONS).filter((k) => !g.canDungeon('daily', k)).length; if (dgN) put('content:0', 'gold', `${dk}|${dgN}`);
  // 임무 — 받을 것은 모두 빨강
  if (g.canAttend()) put('attend:0', 'red');
  { const tc = g.todayChest(); if (tc.can) put('today:0', 'red'); else if (tc.left && !tc.got && S.hero.lv >= 32) put('today:0', 'gold', `${dk}`); }   // v737 남은 할 일 — 하루 한 번만(열어 보면 꺼짐) · 하루 일이 다 열린 뒤부터
  if (g.shopFreeCan()) put('shop:0', 'red');
  if (g.passCan()) put('pass:0', 'red');
  if (g.bountyCan()) put('bounty:0', 'red');
  const gc = guideCurrent(S.q.guide), lp = g.loopState(); if ((gc && S.q.guide[gc.id]?.done) || (lp.on && lp.done)) put('mission:0', 'red');   // v827 잇는 임무도
  if (g.books.daily.claimable().length) put('mission:1', 'red');
  if (g.books.weekly.claimable().length) put('mission:2', 'red');
  if (g.books.ach.claimable().length) put('ach:0', 'red');
  if (g.mailCan?.()) put('mail:0', 'red'); if (g.festCan?.()) put('fest:0', 'red'); if (g.mxCan?.()) put('mx:0', 'red'); if (g.dex().can) put('dex:0', 'red');   // v691 도감 보상
    // v637 우편 · 축제 임무 · 요괴록 별
  // v683 놀고 있는 재화 — 빈 심법 줄(구슬 있음) · 시간 티켓 10장↑ · 바꿀 수 있는 교환소(한 주에 한 번 알림) — 쌓인 재화 쓰기를 켰으면 저절로 쓰니 알리지 않는다
  if (!(opt.autoGrow && opt.agSpend)) {
    const orb = W['item:heart'] || 0, hn = heartLines(S.realm.lv), em = hn && orb ? S.realm.heart.lines.slice(0, hn).filter((l) => !l).length : 0;
    if (em) put('grow:3', 'gold', `heart${em}`);
    const tt = Math.floor((W['ticket:time'] || 0) / 10); if (tt) put('content:2', 'gold', `${tt}`, 'content:2|time');
    if (EX_IDS.some((c) => g.exState(c).some((x) => x.can))) put('shop:1', 'gold', `${weekKey(now())}`);
  }
  socialDots(put);
  if (repN) put('mission:3', 'red');   // v813 운영자 — 기다리는 신고
  return D;
}
const dotBest = (D, ks) => { let best = ''; for (const k of ks) if ((DOT_RANK[D[k]] || 0) > (DOT_RANK[best] || 0)) best = D[k]; return best; };
const dotWin = (D, id) => dotBest(D, (TABS.find((t) => t[0] === id)?.[2] || []).flatMap(subKeys));
const DOT_TIP = { red: '받을 것이 있어요', gold: '할 수 있는 것이 있어요', new: '새것이 있어요' };
function dotSet(b, lv) {
  b.classList.toggle('dot-on', !!lv);
  if (lv) { if (b.dataset.dot !== lv) b.dataset.dot = lv; } else if (b.dataset.dot) delete b.dataset.dot;
}
function navDots() {
  if (!g) return;
  const D = dotSubs();
  for (const b of document.querySelectorAll('.nb[data-tab], #ptabs button[data-tab]')) dotSet(b, dotWin(D, b.dataset.tab));
  dotSet($('b-opt'), dotWin(D, 'opt'));   // v813
  for (const b of document.querySelectorAll('.nb[data-key]')) dotSet(b, D[b.dataset.key] || '');   // 아래 「무공」 단추 = 무공 칸
  const M = open && TABS.find((t) => t[0] === open);
  if (M) for (const b of document.querySelectorAll('#panel-body .subtabs button[data-key]')) { const lv = dotBest(D, subKeys(M[2][+b.dataset.key])); dotSet(b, lv); b.title = lv ? DOT_TIP[lv] : ''; }
  for (const b of document.querySelectorAll('#wb > .jump button[data-sec], #panel-body .subtabs button[data-sec]')) { const lv = D[b.dataset.sec] || ''; dotSet(b, lv); b.title = lv ? DOT_TIP[lv] : ''; }   // v815 합친 칸의 묶음 줄
  const ds = JSON.stringify(dotSeen); if (ds !== dotSaved) { dotSaved = ds; try { localStorage.setItem('ifu.s2.dots', ds); } catch { /* 저장 못 해도 */ } }
}
// 무공 아이콘(art/s2/skill/<id>.webp) — 그림이 안 뜨면 빛깔 동그라미에 첫 글자
const skIco = (sk) => `<span class="sk-ic" style="--c:${sk.col}"><b>${esc(sk.name[0])}</b><img src="art/s2/skill/${sk.id}.webp" alt="" decoding="async" onerror="this.remove()"></span>`;
let mpScroll = { ch: 0, x: 0 };   // v6xx 지도 장 카드 띠 — 다시 그려도 넘긴 자리 그대로 · 장이 바뀌면 지금 장으로
let rlBurst = 0;   // 경지를 막 올린 때 — 다음 그리기에서 금빛 물결 한 번
function act(fn) { return () => { play('click'); const r = fn(); if (r === null || r === false) toast('할 수 없어요(재료·조건)'); save(); paintWin(); paintHud(); return r; }; }
// 한 줄 — 지금 게임의 .row(.info .name · .desc · 단추). 첫 단추는 붉은 주 단추
function rowEl(k, v, btns = []) {
  const r = document.createElement('div'); r.className = btns.length >= 3 || (btns.length === 2 && btns.reduce((n, x) => n + String(x[0]).length, 0) > 8) ? 'row wide' : 'row';   // v522 글이 긴 단추 둘도 아래 줄로(지도 「◀ 앞 칸 · 다음 칸 ▶」)   // 단추가 셋 이상이면 글을 한 줄 다 쓰고 단추는 아래 줄
  r.innerHTML = `<div class="info"><div class="name">${k}</div>${v !== undefined && v !== '' && v !== null ? `<div class="desc">${v}</div>` : ''}</div>`;
  btns.forEach(([label, fn, dis], i) => { const b = document.createElement('button'); b.className = `btn${i === 0 ? ' primary' : ''}`; b.textContent = label; b.disabled = !!dis; b.onclick = fn; r.append(b); });
  return r;
}
// ── v634 차림(of-) ── 장비 · 캐릭터 창 위에 작게: 칸 셋(이름 · 사냥/두목 표 · 입기 · 적기) · 벗기 · 고치기(이름 · 저절로 갈아입기)
function outfitSame(P) {
  if (!P) return false; const s = g.outfitSnap();
  return SLOTS.every((sl) => (P.gear?.[sl] ?? null) === (s.gear[sl] ?? null) || P.gear?.[sl] == null) && (P.kit?.slots || []).join() === s.kit.slots.join() && (P.kit?.off || []).join() === s.kit.off.join();
}
// v821 차림 카드는 Lv 24부터(소개 띠와 함께) — 이미 적어 둔 차림이 있으면 그대로 보인다. 자동 시험(webdriver)에서는 window.__s2hud가 켜져 있을 때만
const OUTFIT_LV = 24;
const ofWait = () => hudGated() && g.S.hero.lv < OUTFIT_LV && !g.outfitSt().sets.some(Boolean);
// v821 두목에게 졌을 때 — 걸어 둔 두목 차림이 낡았으면(없어졌거나 지금 낀 것보다 낮은 칸) 「가장 뒤처진 것」 대신 그 한 줄
function ofTip() { const O = g.outfitSt(), n = O.boss >= 0 ? g.outfitStale(O.boss) : 0; return n ? `<span class="rpz"><span>두목 차림 <b>${n}칸</b>이 지금 낀 장비보다 낮아요</span> <button class="btn rpz-go" id="rof">차림</button></span>` : ''; }
function ofTipWire() { const b = document.querySelector('#rof'); if (b) b.onclick = () => { play('click'); closeResult(); openKey('gear:0'); featScroll('#of-card'); }; }
function outfitBar() {
  const O = g.outfitSt(), busy = !!(g.bossFight || g.dg), wear = O.cur >= 0 ? O.sets[O.cur] : null;
  const c = document.createElement('div'); c.className = 'card of-card'; c.id = 'of-card';
  const old = O.sets.map((_, i) => g.outfitStale(i)), oldB = O.boss >= 0 ? old[O.boss] : 0;   // v821 낡은 차림(칸 수)
  const sub = (wear ? `「${esc(O.names[O.cur])}」 입는 중${outfitSame(wear) ? '' : ' · 바뀜'} · 새 장비는 가방으로` : '장비 · 무공 · 동료 · 영물 · 병기를 한 벌로 — 두목용을 따로 적어 걸어 두면 두목 싸움에 저절로 갈아입어요')
    + (oldB ? `<b class="of-old">두목 차림 「${esc(O.names[O.boss])}」의 ${oldB}칸이 없어졌거나 지금 낀 것보다 낮아요 — 좋은 것으로 갈아 끼고 「적기」</b>` : '');
  c.innerHTML = `<div class="of-hd"><h3>차림</h3></div><p class="of-sub">${sub}</p>`;
  const row = document.createElement('div'); row.className = 'of-row'; c.append(row);
  const pw = () => pwN(g.power());
  O.sets.forEach((P, i) => {
    const sg = document.createElement('div'); sg.className = `sk-seg of-seg${O.cur === i ? ' on' : ''}${P ? '' : ' none'}`; sg.dataset.i = String(i);
    const tag = [O.hunt === i ? '사냥' : '', O.boss === i ? '두목' : ''].filter(Boolean).map((t) => `<em>${t}</em>`).join('') + (old[i] ? `<em class="old" title="없어졌거나 지금 낀 것보다 낮은 칸 ${old[i]}">↓${old[i]}</em>` : '');
    sg.innerHTML = `<span><b>${esc(O.names[i])}</b>${tag}</span>`;
    const bIn = document.createElement('button'); bIn.textContent = O.cur === i ? '입음' : '입기'; bIn.disabled = !P || busy || O.cur === i;
    bIn.onclick = act(() => { const p0 = pw(), r = g.outfitLoad(i); if (r) setTimeout(() => toast(`${O.names[i]} 입음 · 전투력 ${p0} → ${pw()}${r.miss ? ` · 없어진 장비 ${r.miss}개는 지금 것 그대로` : ''}`), 0); return r; });
    const bSv = document.createElement('button'); bSv.textContent = '적기';
    bSv.onclick = () => { const go = () => { act(() => g.outfitSave(i))(); toast(`${O.names[i]}에 지금 차림을 적었어요`); };
      if (P && O.cur !== i) pop(`${O.names[i]} 덮어쓰기`, `<p>적어 둔 차림을 지금 차림으로 바꿔 적어요.</p>`, [['그만', null], ['덮어쓰기', go]]); else go(); };
    sg.append(bIn, bSv); row.append(sg);
  });
  const ctl = document.createElement('div'); ctl.className = 'sk-seg of-ctl';
  const bOff = document.createElement('button'); bOff.textContent = '벗기'; bOff.disabled = !wear; bOff.title = '저절로 끼기를 다시 켜요';
  bOff.onclick = act(() => { const r = g.outfitOff(); if (r) setTimeout(() => toast('차림을 벗었어요 · 장비 저절로 끼기 다시 켬'), 0); return r; });
  const bSet = document.createElement('button'); bSet.textContent = '고치기'; bSet.onclick = () => outfitPop();
  ctl.append(bOff, bSet); c.querySelector('.of-hd').append(ctl);
  return c;
}
function outfitPop() {
  const O = g.outfitSt(), opts = (cur) => `<option value="-1"${cur < 0 ? ' selected' : ''}>없음</option>${O.sets.map((P, i) => (P ? `<option value="${i}"${cur === i ? ' selected' : ''}>${esc(O.names[i])}</option>` : '')).join('')}`;
  const html = `<div class="of-pop">${O.names.map((n, i) => `<label>칸 ${i + 1}<input class="of-nm" data-i="${i}" maxlength="8" value="${esc(n)}" autocomplete="off"><small>${O.sets[i] ? '적음' : '빔'}</small></label>`).join('')}
    <label>사냥할 때<select id="of-hunt">${opts(O.hunt)}</select></label><label>두목 싸움<select id="of-boss">${opts(O.boss)}</select></label>
    <p class="note">두목 싸움 = 칸 두목 · 토벌 · 무한 탑 · 월드보스 · 문파 토벌 · 전직. 들어갈 때 갈아입고, 끝나면 사냥 차림(없으면 전 차림)으로 돌아와요. 차림을 입고 있으면 새 장비를 저절로 끼지 않아요. 차림에 적힌 장비는 일괄 분해에서 빠져요.</p></div>`;
  pop('차림 고치기', html, [['그만', null], ['고치기', () => {
    for (const el of nm) if (el.value.trim() && el.value.trim() !== O.names[+el.dataset.i]) g.outfitName(+el.dataset.i, el.value);
    if (+hs.value !== O.hunt) g.outfitUse('hunt', +hs.value); if (+bs.value !== O.boss) g.outfitUse('boss', +bs.value); save(); toast('차림을 고쳤어요');
  }]]);
  const sh = $('modal').querySelector('.sheet'), nm = [...sh.querySelectorAll('.of-nm')], hs = sh.querySelector('#of-hunt'), bs = sh.querySelector('#of-boss');
}
// ── v634 뜻대로 굴리기(rl2) ── 경지 심법 · 강호행 단계 줄 · 장비 부옵션: 원하는 스탯 · 최소 등급 · 줄 수 · 쓸 한도 → 맞으면 멈춤 · 이전 줄과 나란히 · 되돌리기
//   + 전투력 미리보기(rl2Pv): 스탯 찍기 · 마스터리 · 무공 칸/올리기 · 강화 트리 · 동료/영물/병기 자세히 — g.powerIf(복사한 게임에 해 보기)
const RL2_GN = ['일반', '희귀', '영웅', '전설'], RL2_GC = ['#a8a29e', '#6aa8e0', '#b27ae0', '#e8c26a'];
const RL2_MAT = { 'item:heart': ['심법 구슬', [3, 10, 30]], 'item:stone': ['강화석', [50, 200, 1000]] };
const rl2St = {};   // 대상 종류마다 고른 바람(이번 접속만): { keys: [], g, n, b }
const rl2Kind = (id) => id.split(':')[0];
const rl2Want = (id) => (rl2St[rl2Kind(id)] ??= { keys: [], g: 2, n: 1, b: 1 });
const rl2Line = (l, i, lk) => l ? `<span class="rl2-ln${lk ? ' lk' : ''}" style="--gc:${RL2_GC[l.g ?? 0]}"><em>${RL2_GN[l.g ?? 0]}</em><b>${esc(STATS[l.k]?.name || l.k)}</b><i>+${fmtStat(l.k, l.v)}</i></span>` : `<span class="rl2-ln none"><em>빈 줄</em><b>아직 안 굴림</b></span>`;
const rl2N = (n) => (n < 1e8 ? Math.round(n).toLocaleString('ko-KR') : unit(n));
const rl2Pw = (d) => `<em class="rl2-pv ${d > 0 ? 'up' : d < 0 ? 'dn' : 'eq'}">${d > 0 ? `▲ +${unit(d)}` : d < 0 ? `▼ −${unit(-d)}` : '±0'}</em>`;
const rl2Cost = (T) => { const c = T.cost()[0] || { k: 'item:heart', n: 0 }; return { k: c.k, n: c.n, nm: RL2_MAT[c.k]?.[0] || c.k }; };
function rl2Open(id) {
  const T = g.wishTarget(id); if (!T) { toast('지금은 굴릴 수 없어요'); return; }
  const w = rl2Want(id), c = rl2Cost(T), have = g.S.wallet[c.k] || 0, opts = [...(RL2_MAT[c.k]?.[1] || [10]), have], cap = opts[Math.min(w.b, opts.length - 1)];
  w.n = Math.min(w.n, T.lines.length);
  const lines = T.lines.map((l, i) => `<button class="rl2-lb${T.lock.includes(i) ? ' on' : ''}" data-i="${i}" aria-pressed="${T.lock.includes(i)}" title="눌러서 잠그기 · 풀기"${l ? '' : ' disabled'}>${rl2Line(l, i, T.lock.includes(i))}<u>${!l ? '' : T.lock.includes(i) ? '잠김' : '잠그기'}</u></button>`).join('');   // 빈 줄은 잠글 것이 없다
  const chips = T.pool.map((k) => `<button class="rl2-ch${w.keys.includes(k) ? ' on' : ''}" data-k="${k}">${esc(STATS[k]?.name || k)}</button>`).join('');
  const seg = (nm, list, cur) => `<div class="rl2-seg" data-s="${nm}">${list.map(([v, t]) => `<button class="${v === cur ? 'on' : ''}" data-v="${v}">${t}</button>`).join('')}</div>`;
  const html = `<div class="rl2">`
    + `<div class="rl2-lines rl2-pick">${lines}</div>`
    + `<div class="rl2-f"><small>원하는 스탯 <i>(안 고르면 아무거나)</i></small><div class="rl2-chs">${chips}</div></div>`
    + `<div class="rl2-f rl2-row"><div><small>최소 등급${id.startsWith('sub:') ? ' <i>(값이 범위의 40·70·90%↑)</i>' : ''}</small>${seg('g', [1, 2, 3].map((x) => [x, RL2_GN[x]]), w.g)}</div>${T.lines.length > 1 ? `<div><small>맞는 줄</small>${seg('n', T.lines.map((_, i) => [i + 1, `${i + 1}줄`]), w.n)}</div>` : ''}`
    + `<div><small>쓸 한도 · ${c.nm} ${unit(have)}개 · 한 번 ${c.n}${T.lock.length ? `(잠금 ${T.lock.length})` : ''}</small>${seg('b', opts.map((v, i) => [i, i === opts.length - 1 ? '가진 만큼' : `${v}개`]), w.b)}</div></div>`
    + `<p class="note rl2-nt">맞거나 한도에 닿으면 멈춤 · 멈춘 뒤 되돌리기 가능(쓴 ${c.nm}은 그대로)</p></div>`;
  pop(`뜻대로 굴리기 · ${T.name}`, html, [['닫기', null], ['한 번', () => rl2Go(id, { keys: ['-'], g: 9, n: 1 }, c.n)], ['멈출 때까지 굴리기', () => rl2Go(id, w, cap)]]);
  const sh = $('modal').querySelector('.sheet');
  for (const b of sh.querySelectorAll('.rl2-lb')) b.onclick = () => { play('click'); g.wishLock(id, +b.dataset.i); save(); rl2Open(id); };
  for (const b of sh.querySelectorAll('.rl2-ch')) b.onclick = () => { play('click'); const k = b.dataset.k; w.keys = w.keys.includes(k) ? w.keys.filter((x) => x !== k) : [...w.keys, k]; rl2Open(id); };
  for (const s of sh.querySelectorAll('.rl2-seg')) for (const b of s.querySelectorAll('button')) b.onclick = () => { play('click'); w[s.dataset.s] = +b.dataset.v; rl2Open(id); };
}
function rl2Go(id, want, budget) {
  const r = g.wishRoll(id, want, budget);
  if (!r) { toast('지금은 굴릴 수 없어요'); return; }
  save();
  if (r.why === 'already') { toast('이미 바라는 줄이 있어요'); setTimeout(() => rl2Open(id), 0); return; }
  if (!r.n) { toast(r.why === 'locked' ? '줄을 다 잠갔어요' : `${RL2_MAT[r.k]?.[0] || '재료'}가 모자라요`); setTimeout(() => rl2Open(id), 0); return; }
  setTimeout(() => rl2Res(r, want), 0);   // pop 단추가 닫은 뒤 결과 창
}
function rl2Res(r, want) {
  const pv = g.powerIf((G) => G.wishUndo(r)), d = pv ? -pv.d : 0, T = g.wishTarget(r.id), nm = RL2_MAT[r.k]?.[0] || r.k;
  const one = want.keys?.[0] === '-';
  const head = one ? '한 번 굴렸어요' : r.why === 'hit' ? '찾았다!' : r.why === 'budget' ? '한도까지 굴렸어요 — 못 찾음' : `${nm}가 떨어졌어요 — 못 찾음`;
  const col = (L, t) => `<div class="rl2-col"><small>${t}</small>${L.map((l, i) => rl2Line(l, i, T?.lock.includes(i))).join('')}</div>`;
  const html = `<div class="rl2 rl2-res${r.why === 'hit' && !one ? ' hit' : ''}"><div class="rl2-hd"><b>${head}</b><span>${r.n}번 · ${nm} ${unit(r.spent)}개</span></div>`
    + `<div class="rl2-cmp">${col(r.old, '이전')}<span class="rl2-ar">→</span>${col(r.now, '지금')}</div>`
    + `<div class="rl2-pw"><small>전투력 ${pv ? `${rl2N(pv.p1)} → ${rl2N(pv.p0)}` : ''}${[...r.old, ...r.now].some((l) => l?.k === 'bossDmg') ? ' · 보스 피해는 두목에게만 붙어요' : ''}</small>${rl2Pw(d)}</div></div>`;
  pop(`뜻대로 굴리기 · ${T?.name || ''}`, html, [['되돌리기', () => { if (g.wishUndo(r)) { save(); toast('이전 줄로 되돌렸어요'); } else toast('되돌릴 수 없어요'); }], ['또 굴리기', () => setTimeout(() => rl2Open(r.id), 0)], ['이대로', () => toast('새 줄로 정했어요')]]);
}
// 경지 창 — 심법 줄 카드(grow:3 끝에서 부름)
function rl2Heart(card, R) {
  const T = g.wishTarget('heart'), have = g.S.wallet['item:heart'] || 0, c = card('심법', T ? `줄 ${T.lines.length}/3 열림 · 심법 구슬 ${have}개` : '경지 10에 첫 줄이 열려요');
  if (!T) return;
  const box = document.createElement('div'); box.className = 'rl2-lines rl2-card'; box.innerHTML = T.lines.map((l, i) => rl2Line(l, i, T.lock.includes(i))).join(''); c(box);
  c(R('뜻대로 굴리기', `원하는 줄이 나올 때까지 · 잠근 줄은 그대로 · 한 번 구슬 ${rl2Cost(T).n}개`, [['뜻대로', () => { play('click'); rl2Open('heart'); }]], '心'));
  c(R('알아서 굴리기', '구슬을 다 써서 심법 · 강호행 줄을 나아질 때만 바꿔요 · 잠근 줄은 그대로', [['알아서', () => { play('click'); pop('알아서 굴리기', `<p>심법 구슬 ${have}개로 심법 · 강호행 줄을 굴려요. 종합(전투력 + 두목 피해)이 나아진 줄만 남고, 쓴 구슬은 돌아오지 않아요.</p>`, [['그만', null], ['굴리기', rl2AutoGo]]); }, have < 1]], '育'));
}
// v683 구슬이 다할 때까지(한 번에 600번까지) — 나아진 줄만 남는다
function rl2AutoGo() {
  const p0 = g.gearVal(); let n = 0, up = 0;
  for (let i = 0; i < 10; i++) { const r = g.wishAuto(60); if (!r) break; n += r.n; up += r.up; }
  if (!n) { toast('굴릴 수 있는 줄이 없어요'); return; }
  play('coin'); save(); toast(`${n}번 굴려 ${up}번 나아짐 · 종합 ${pwN(p0)} → ${pwN(g.gearVal())}`);
}
// 강호행 창 — 연 단계마다 옵션 2줄(grow:4 끝에서 부름)
function rl2Jour(card) {
  const ids = g.wishList().filter((x) => x.startsWith('jour:')); if (!ids.length) return;
  const c = card('단계 옵션', `${ids.length}단계 · 눌러서 뜻대로 굴리기 · 심법 구슬 ${g.S.wallet['item:heart'] || 0}개`);
  const grid = document.createElement('div'); grid.className = 'rl2-jg';
  for (const id of ids.slice().reverse()) { const T = g.wishTarget(id), b = document.createElement('button'); b.className = 'rl2-jb'; b.dataset.id = id; b.innerHTML = `<small>${esc(T.name.replace('강호행 ', ''))}</small>${T.lines.map((l, i) => rl2Line(l, i, T.lock.includes(i))).join('')}`; b.onclick = () => { play('click'); rl2Open(id); }; grid.append(b); }
  c(grid);
}
// 장비 — 부옵션 줄(낀 칸 자세히 · 가방 비교 창)
const rl2SubRow = (it, R) => { const T = g.wishTarget(`sub:${it.uid}`); return T ? R('부옵션 굴리기', `${T.lines.length}줄 · 한 번 강화석 ${rl2Cost(T).n} · 잠근 줄 그대로`, [['뜻대로', () => { play('click'); rl2Open(`sub:${it.uid}`); }]], '洗') : document.createDocumentFragment(); };
function rl2EnhBtn(sh, sl) {
  const it = g.S.gear.eq[sl], s1 = sh.querySelector('#ep-s1'); if (!it?.subs?.length || !s1) return;   // 성혼 단추 옆(위 단추 줄은 이름 칸과 겹친다)
  const b = document.createElement('button'); b.className = 'btn rl2-eb'; b.textContent = '부옵션'; b.title = '부옵션 뜻대로 굴리기'; b.onclick = () => { play('click'); rl2Open(`sub:${it.uid}`); };
  s1.after(b);
}
const rl2ItemAct = (c) => (c.subs?.length ? [['부옵션 굴리기', () => setTimeout(() => rl2Open(`sub:${c.uid}`), 0)]] : []);
// 전투력 미리보기 — 복사한 게임에 재료를 넉넉히 주고 해 본다(값이 모자라도 「하면 얼마나」를 보여 준다)
const rl2If = (fn) => g.powerIf((G) => { const W2 = G.S.wallet; W2.gold = 1e18; W2['item:stone'] = 1e9; W2['item:heart'] = 1e9; return fn(G); });
const rl2Tag = (el, fn, lab = '전투력') => { const p = rl2If(fn); if (!p || !el) return; const t = document.createElement('span'); t.className = 'rl2-pvt'; t.innerHTML = `${lab} ${rl2Pw(p.d)}`; el.append(t); };
function rl2Pv(key, B) {
  if (key === 'hero:0') {
    const NM = { 공격: 'atk', 체력: 'hp', 방어: 'def', '치명 확률': 'crit' }, free = g.statPts();
    for (const r of B.querySelectorAll('.row')) {
      const n = r.querySelector('.name')?.textContent, k = NM[n], ds = r.querySelector('.desc'); if (!ds) continue;
      if (k && free) { const m = free >= 10 ? 10 : 1; rl2Tag(ds, (G) => G.statUp(k, m), `+${m}점`); }
      else if (n === '고르게 찍기' && free) rl2Tag(ds, (G) => G.statAuto() > 0);
      else if (n === '되돌리기' && g.hero.spUsed()) rl2Tag(ds, (G) => G.statReset() > 0);
    }
  } else if (key === 'hero:2') {
    for (const n of B.querySelectorAll('.ma-node.ma-can[data-id]')) rl2Tag(n.querySelector('p'), (G) => G.learn(n.dataset.id));
  } else if (key === 'hero:4') {
    const id = B.querySelector('.sk-tree')?.dataset.id;
    if (id) for (const n of B.querySelectorAll('.sk-node[data-n]')) { const b = n.querySelector('button'); if (b && !b.disabled) rl2Tag(n.querySelector('p'), (G) => G.treeUp(id, n.dataset.n)); }
  } else if (key === 'hero:1') {
    const K = g.hero.kitState(), SN = K.slots.length;
    for (const d of B.querySelectorAll('.sk-card[data-id]')) {
      const id = d.dataset.id, p = d.querySelector('p'), slot = K.slots.indexOf(id), sk = skillById(id); if (!p || !K.lv[id]) continue;
      if (g.hero.canKitUp(id)) rl2Tag(p, (G) => G.hero.kitUp(id, G.S.wallet), '올리면');
      if (sk && sk.kind !== 'passive' && slot < 0) { const i = Math.min(SN, SLOT_N - 1); rl2Tag(p, (G) => G.hero.kitSlot(i, id), '칸에 끼면'); }
    }
  }
}
// 동료 · 영물 · 병기 자세히 — 낀 것은 「빼면」, 안 낀 것은 「가장 나은 칸에 바꿔 끼면」
function rl2CollPv(sys, k) {
  const C = g.S.colls[sys], el = $('modal').querySelector('.cl-art'); if (!el || !C.own[k]) return;   // 그림 칸 아래에 겹쳐(창 높이는 그대로)
  const slot = C.eq.indexOf(k); let best = null;
  if (slot >= 0) best = rl2If((G) => { G.S.colls[sys].eq[slot] = null; });
  else for (let j = 0; j < C.eq.length; j++) { const p = rl2If((G) => { G.S.colls[sys].eq[j] = k; }); if (p && (!best || p.d > best.d)) best = p; }
  if (!best) return;
  const t = document.createElement('span'); t.className = 'rl2-cl'; t.title = slot >= 0 ? '이것을 빼면' : best.d < 0 ? '지금 낀 것이 더 세요' : '가장 나은 칸에 바꿔 끼면'; t.innerHTML = `${slot >= 0 ? '빼면' : '끼면'} ${rl2Pw(best.d)}`; el.append(t);
}
// ── v632 무공 변형(tv) ── 무공 강화 4단: 그 무공에 VAR_GATE점 넘게 쓰면 변형 둘 중 하나를 고른다(점수 안 듦 · 바꾸려면 트리 초기화)
//   카드마다 움직이는 작은 그림(무인 · 몹 · 그 변형이 하는 일)을 되풀이해 보여 준다 — 빛깔은 그 무공 차수 빛깔(advPal)
function tvRow(sk, spent) {
  const Hs = g.hero, K = Hs.kitState(), cur = K.var?.[sk.id] || null, open = spent >= VAR_GATE, vs = varsOf(sk), p = sk2Pal(sk);
  const w = document.createElement('div'); w.className = `tv-row${open ? ' on' : ''}`; w.dataset.id = sk.id; w.style.setProperty('--c', p.c); w.style.setProperty('--g', p.glow);
  w.innerHTML = `<h4>4단 · 변형 <small>${cur ? '고름 · 바꾸려면 트리 초기화' : open ? '하나만 고른다 · 점수는 안 든다' : `${VAR_GATE}점 쓰면 열림 · 지금 ${spent}점`}</small></h4>`;
  const row = document.createElement('div'); row.className = 'tv-cards'; w.append(row);
  for (const v of vs) {
    const on = cur === v.v, c = document.createElement('div'); c.className = `tv-card${on ? ' on' : ''}${cur && !on ? ' off' : ''}`; c.dataset.v = v.v;
    c.innerHTML = `<canvas class="tv-cv" width="264" height="120" data-v="${v.v}" data-sh="${sk.kind === 'buff' ? 'buff' : sk.shape}" data-c="${p.c}" data-c2="${p.c2}" data-g="${p.glow}" aria-hidden="true"></canvas><div class="tv-tx"><div class="tv-h"><b>${esc(v.name)}</b><em class="tv-tag">${v.tag} 쪽</em></div><p>${esc(v.desc)}</p></div>`;
    const b = document.createElement('button'); b.className = 'btn primary';
    b.textContent = on ? '고름' : '고르기'; b.disabled = on || !Hs.canTreeVar(sk.id, v.v);
    b.onclick = act(() => { const r = g.treeVar(sk.id, v.v); if (r) toast(`${sk.name} — ${v.name}`); return r; });
    c.append(b); row.append(c);
  }
  tvKick();
  return w;
}
let tvRaf = 0;
function tvKick() { if (!tvRaf) tvRaf = requestAnimationFrame(tvLoop); }
function tvLoop(ts) {
  tvRaf = 0;
  const cvs = document.querySelectorAll('canvas.tv-cv'); if (!cvs.length) return;
  for (const c of cvs) tvDraw(c, ts / 1000);
  tvRaf = requestAnimationFrame(tvLoop);
}
// 미리 보기 한 장 — 1.8초마다 되풀이 · 바닥 둘(위층 · 아래층) · 왼쪽에 무인 · 오른쪽에 몹 · 두목은 큰 점
function tvDraw(c, ts) {
  const x = c.getContext('2d'), W = c.width, H = c.height, v = c.dataset.v, sh = c.dataset.sh, col = c.dataset.c, c2 = c.dataset.c2, gl = c.dataset.g;
  const per = v === 'spin' || v === 'wave' || v === 'calm' ? 2.4 : 1.8, q = (ts % per) / per, e = (u) => 1 - (1 - Math.max(0, Math.min(1, u))) ** 2;
  x.clearRect(0, 0, W, H);
  const gy = 92, hx = v === 'pull' || v === 'spin' ? W / 2 : 42, up = 44, dn = 112;
  x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, gy, W, 2);
  if (v === 'fork') { x.fillRect(110, up, 140, 2); x.fillRect(118, dn + 6, 132, 2); }
  const mob = (mx, my, r = 6, boss = false, hit = 0) => { x.fillStyle = hit > 0 ? '#ffffff' : boss ? '#e05a4a' : '#9a8f86'; x.globalAlpha = 1; x.beginPath(); x.arc(mx, my - r, r, 0, 7); x.fill(); if (boss) { x.strokeStyle = '#fde68a'; x.lineWidth = 1.5; x.stroke(); } };
  const glow = (gx, gy2, r, a) => { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = a; const gr = x.createRadialGradient(gx, gy2, 0, gx, gy2, r); gr.addColorStop(0, gl); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(gx - r, gy2 - r, r * 2, r * 2); x.restore(); };
  const stroke = (w, a, cc = c2) => { x.globalAlpha = a; x.strokeStyle = cc; x.lineWidth = w; x.lineCap = 'round'; };
  // 무인
  x.globalAlpha = 1; x.fillStyle = '#f3efe4'; x.beginPath(); x.arc(hx, gy - 22, 6, 0, 7); x.fill(); x.fillRect(hx - 4, gy - 16, 8, 16);
  const hy = gy - 12;
  if (v === 'fork' || v === 'back') {
    const L = v === 'back' ? 170 : 200, out = e(q / 0.4), back = v === 'back' ? e((q - 0.45) / 0.35) : 0;
    const rays = v === 'fork' ? [[up - hy - 4, 0], [0, 1], [dn - hy + 2, 2]] : [[0, 1]];
    for (const [dy] of rays) { const ex = hx + L * out - L * back * out, ey = hy + dy * out * (1 - back); stroke(5, 0.35 * (1 - q), gl); x.beginPath(); x.moveTo(hx, hy); x.lineTo(ex, ey); x.stroke(); stroke(2, 0.9 * (1 - q * 0.6)); x.stroke(); glow(ex, ey, 14, 0.8 * (1 - q)); }
    if (v === 'fork') { mob(150, up); mob(190, up); mob(130, gy); mob(170, gy); mob(150, dn + 6); mob(200, dn + 6); }
    else { mob(120, gy); mob(160, gy, 10, true, q > 0.3 && q < 0.4 || q > 0.62 && q < 0.72 ? 1 : 0); mob(200, gy); }
  } else if (v === 'wide' || v === 'twin') {
    const R = v === 'wide' ? 92 : 64, sweep = (u, f) => { const a0 = -1.3, a1 = 1.0, s = e(u), ang = a0 + (a1 - a0) * s; if (u <= 0 || u >= 1.2) return; x.save(); x.translate(hx, hy); x.scale(f, 1); stroke(v === 'wide' ? 12 : 6, 0.4 * (1.2 - u), gl); x.beginPath(); x.arc(0, 0, R, Math.max(a0, ang - (v === 'wide' ? 1.6 : 1.0)), ang); x.stroke(); stroke(2.4, 0.9 * (1.2 - u)); x.stroke(); x.restore(); };
    sweep(q / 0.4, 1); if (v === 'twin') sweep((q - 0.42) / 0.4, -1);
    if (v === 'wide') { mob(90, gy); mob(115, gy); mob(130, gy - 40); mob(105, gy - 62); } else { mob(88, gy, 10, true); mob(8, gy); }
  } else if (v === 'pull' || v === 'spin') {
    const cx0 = W / 2, R = 80;
    if (v === 'pull') {
      const k1 = e(q / 0.45), mx = (d) => cx0 + d * (1 - 0.7 * k1);
      for (const d of [-110, -70, 75, 118]) mob(mx(d), gy, 6, false, q > 0.5 && q < 0.6 ? 1 : 0);
      if (q < 0.5) { stroke(2, 0.8 * (1 - q / 0.5)); x.beginPath(); x.ellipse(cx0, gy, R * 1.4 * (1 - 0.6 * k1), 12, 0, 0, 7); x.stroke(); for (const s of [-1, 1]) { const ax = cx0 + s * R * 1.25 * (1 - 0.6 * k1); x.beginPath(); x.moveTo(ax, gy - 22); x.lineTo(ax - s * 9, gy - 14); x.lineTo(ax, gy - 6); x.stroke(); } }
      if (q >= 0.45) { const u = (q - 0.45) / 0.55; stroke(3, 0.9 * (1 - u)); x.beginPath(); x.ellipse(cx0, gy, R * (0.2 + 0.8 * e(u)), 12 * (0.2 + 0.8 * e(u)), 0, 0, 7); x.stroke(); glow(cx0, gy - 12, 46, 0.7 * (1 - u)); }
    } else {
      for (let j = 0; j < 4; j++) { const u = (q - j * 0.2) / 0.24; if (u < 0 || u > 1) continue; const th = u * Math.PI * 2; stroke(3, 0.9 * (1 - u)); x.beginPath(); x.ellipse(cx0, gy - 12, 50, 16, 0, th, th + 2.2); x.stroke(); glow(cx0 + Math.cos(th + 2.2) * 50, gy - 12 + Math.sin(th + 2.2) * 16, 12, 0.8); }
      mob(cx0 + 40, gy, 10, true, ((q * 5) % 1) < 0.2 && q < 0.85 ? 1 : 0);
    }
  } else if (v === 'wave' || v === 'focus') {
    const drops = v === 'wave' ? [0.12, 0.3, 0.48, 0.66, 0.84] : [0.5, 0.53, 0.47, 0.51, 0.49];
    const waves = v === 'wave' ? [0, 0.42] : [0];
    for (const w0 of waves) drops.forEach((d, j) => {
      const u = (q - w0 - j * 0.05) / 0.16, lx = 70 + d * 180; if (u < 0) return;
      if (u < 1) { const py = gy - 80 * (1 - u * u); stroke(3, 0.9); x.beginPath(); x.moveTo(lx + 6 * (1 - u), py - 18); x.lineTo(lx, py); x.stroke(); }
      else if (u < 2.5) { stroke(1.6, 0.7 * (1 - (u - 1) / 1.5)); x.beginPath(); x.ellipse(lx, gy, 4 + 10 * (u - 1), 3 + 2 * (u - 1), 0, 0, 7); x.stroke(); }
    });
    if (v === 'wave') { mob(110, gy); mob(160, gy); mob(205, gy); mob(250 - 60 * e((q - 0.2) / 0.3), gy, 6, false); } else { mob(160, gy, 10, true, q > 0.2 && q < 0.6 && ((q * 12) % 1) < 0.4 ? 1 : 0); mob(215, gy); }
  } else {   // buff — burst 크고 빠르게 확 / calm 작고 오래 은은하게
    const burst = v === 'burst', on = burst ? q < 0.35 : q < 0.9, u = burst ? q / 0.35 : q / 0.9;
    if (on) { glow(hx, gy - 18, (burst ? 54 : 34) * (burst ? 0.6 + 0.6 * e(u) : 1), (burst ? 0.95 : 0.45) * (burst ? 1 - u * 0.5 : 0.7 + 0.3 * Math.sin(u * 12))); stroke(burst ? 3 : 1.6, burst ? 0.9 * (1 - u) : 0.6); x.beginPath(); x.ellipse(hx, gy, (burst ? 20 + 30 * e(u) : 28), burst ? 6 + 8 * e(u) : 8, 0, 0, 7); x.stroke(); }
    x.globalAlpha = 1; x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(90, 30, 160, 8); x.fillStyle = col; x.fillRect(90, 30, 160 * (burst ? 0.5 : 1) * (on ? 1 - u : 0), 8);   // 지속 막대(짧게 / 길게)
    x.fillStyle = col; const hgt = burst ? 46 : 18; x.fillRect(110, 76 - hgt, 26, hgt); x.fillStyle = 'rgba(255,255,255,.5)'; x.font = '700 11px system-ui'; x.fillText('효과', 108, 90 - 2); x.fillText('지속', 160, 50);
  }
  x.globalAlpha = 1;
}
// v648 누르는 동안 창을 다시 그리지 않는다 — 사냥 사건(장비가 떨어짐 · 서버 응답 …)으로 창이 다시 그려지면 누르던 단추가 새것으로 바뀌어 클릭이 사라졌다(「눌렀는데 아무 일도 없음」).
//   창 · 알림 창을 누르기 시작하면(pointerdown) 그동안 온 다시 그리기는 미뤘다가, 클릭이 끝난 직후(또는 손을 떼고 클릭이 없으면) 한 번 그린다. 누른 단추 자체가 부르는 다시 그리기는 바로(클릭 때 「누르는 중」을 푼다) · 1.5초 넘게 누르고 있으면 그대로 그린다
let winPress = 0, winPend = false;
// ── v828 꾹 누르기 ── 단추를 누른 채 0.4초가 지나면 손을 뗄 때까지 step()을 잇달아 부른다(점점 빠르게 · false면 멈추기만 한다)
//   누르는 동안은 창을 통째로 다시 그리지 않는다(winPress를 새로 적어 미룬다 — 단추가 손가락 밑에서 바뀌면 끊긴다). step이 제 카드만 고친다
//   손을 떼면 done(몇 번). 꾹 눌러 한 번이라도 됐으면 손을 뗄 때 따라오는 클릭은 버린다(holdUsed — 한 단계 더 오르거나 「모자라요」 창이 뜨지 않게)
//   버리는 것은 그 클릭 하나뿐 — 다시 누르면(pointerdown) 바로 풀린다(뗀 직후의 새 누르기가 씹히지 않게)
let holdTm = 0, holdCnt = 0, holdFin = null, holdEndAt = 0;
const holdUsed = () => { const u = Date.now() - holdEndAt < 700; holdEndAt = 0; return u; };
function holdEnd() {
  clearTimeout(holdTm); holdTm = 0;
  const fin = holdFin, n = holdCnt; holdFin = null; holdCnt = 0;
  if (!fin || !n) return;
  holdEndAt = Date.now(); winPress = 0; winPend = false; fin(n);
}
function holdable(btn, step, done) {
  btn.addEventListener('pointerdown', (ev) => {
    holdEnd();
    if (btn.disabled || (ev.pointerType === 'mouse' && ev.button !== 0)) return;
    const tick = () => {
      holdTm = 0;
      if (!holdFin || !btn.isConnected || btn.disabled || step() === false) return;   // 더 못 하면 멈추기만 — 마무리는 손을 뗄 때
      holdCnt++; winPress = Date.now();
      holdTm = setTimeout(tick, Math.max(90, 220 - holdCnt * 15));   // 0.22초에서 0.09초까지 — 한 단계 값이 크니 너무 빠르지 않게
    };
    holdFin = done; holdCnt = 0; holdTm = setTimeout(tick, 400);
  });
  btn.addEventListener('pointerleave', holdEnd);   // 마우스가 단추 밖으로(손가락은 뗄 때 온다)
  btn.addEventListener('contextmenu', (ev) => ev.preventDefault());   // 길게 누를 때 뜨는 메뉴
}
addEventListener('pointerdown', () => { holdEndAt = 0; }, true);
addEventListener('pointerup', holdEnd, true); addEventListener('pointercancel', holdEnd, true); addEventListener('blur', holdEnd);
document.addEventListener('visibilitychange', () => { if (document.hidden) holdEnd(); });
const winFlush = () => { winPress = 0; if (winPend) { winPend = false; paintWin(); } };
for (const id of ['panel', 'modal']) {
  const el = document.getElementById(id); if (!el) continue;
  el.addEventListener('pointerdown', () => { winPress = Date.now(); }, true);
  el.addEventListener('click', () => { winPress = 0; setTimeout(winFlush, 0); }, true);
  el.addEventListener('pointercancel', () => { winPress = 0; setTimeout(winFlush, 0); }, true);   // v679 누르다 스크롤로 바뀌면 바로 풀기
}
addEventListener('pointerup', () => { if (winPress) setTimeout(() => { if (winPress) winFlush(); }, 0); }, true);
addEventListener('pointercancel', () => { if (winPress) winFlush(); }, true);
// v702 창을 연 채 자정(한국 시각)을 넘기면 어제 횟수 · 임무가 그대로 보였다 → 날이 바뀌면 열린 창과 점을 다시 그린다(엔진이 새 날로 넘긴 뒤에)
let dayAt = dayKey(Date.now());
setInterval(() => { const d = dayKey(now()); if (!g || d === dayAt || dayKey(g.now) !== d) return; dayAt = d; paintWin(); navDots(); }, 2000);
// v701 싸우는 동안은 도전 단추가 모두 쉰다 — 까닭 · 남은 시간을 창 위에 적고, 끝나면 바로 다시 그려 켠다(전엔 흐린 채로 남았다)
//   v852 들판 두목은 더 막지 않는다(소탕 · 오늘 할 일은 그대로 되고, 입장 · 도전은 두목을 미루고 바로) → 사람이 고른 싸움(던전 · 토벌 · 연습)일 때만
const BF_KEYS = new Set(['content:0', 'raid:0', 'content:1', 'party:0', 'rival:0', 'rival:2', 'fest:0']);
let bfIv = null;
function bfNote(B, keys) {   // v815 keys: 지금 칸의 묶음 열쇠들
  clearInterval(bfIv); bfIv = null; if (!g.busy() || !keys.some((key) => BF_KEYS.has(key) && !(key === 'fest:0' && g.festBossWhy()) && !(key === 'rival:2' && !guildState.g))) return;   // v706 쉬는 주 · 오늘 다 한 축제엔 도전할 것이 없다
  const el = document.createElement('p'); el.className = 'bfw-note';   // v738 div면 카드가 하나뿐인 창도 「둘째 div」로 세어 두 단으로 갈라졌다(왼쪽 절반이 빔)
  el.setAttribute('role', 'status');   // v710 이름이 단약 창 설명(.bf-note)과 겹쳐 그쪽이 빨간 띠로 보였다
  const tx = () => { const F = g.dg ? g.dg.F : g.bossFight, l = Math.max(0, Math.ceil(((F.limitMs || 0) - F.t) / 1000)); return `${g.dg ? g.dg.title : F.def.practice ? '두목 연습' : '장 두목 토벌'} — 싸우는 중이에요 · ${l ? `길어도 ${l}초 뒤` : '곧'} 도전이 열려요`; };
  const sp = document.createElement('span'); sp.textContent = tx(); el.append(sp); B.prepend(el);
  bfIv = setInterval(() => { if (!open || !el.isConnected) { clearInterval(bfIv); bfIv = null; return; } if (!g.busy()) { clearInterval(bfIv); bfIv = null; paintWin(); return; } const t = tx(); if (sp.textContent !== t) sp.textContent = t; }, 400);
}
// v712 토벌 — 지금 노릴 수 있는 별과 그 별까지 남은 시간(전엔 칸 두목 글이 그대로 나왔다)
function raidAim(B) {
  if (B.def.practice) return '연습 — 보상 · 기록 없음';
  const [two, three] = CB_RAID.starMs, s = (ms) => Math.max(1, Math.ceil((ms - B.t) / 1000));
  return B.t <= three && !B.deaths ? `★★★까지 ${s(three)}초` : B.t <= two ? `★★까지 ${s(two)}초` : '깨면 ★';
}
const gdNo = (id) => GUIDE.findIndex((q) => q.id === id) + 1;   // v769 길잡이 번호는 순서대로(전엔 만든 차례라 11 → 18 → 16 → 9로 뛰었다)
const MS_GO = { d_dungeon: 'content:0', d_gacha: 'gear:1', d_star: 'gear:2', w_dungeon: 'content:0', w_wboss: 'rival:0', w_pvp: 'rival:1' };   // v713 직접 해야 차는 임무 → 하는 곳(사냥 · 접속은 저절로)
const duelPw = (n) => (n < 1e6 ? Math.round(n).toLocaleString() : n < 1e7 ? pwN(n) : unit(n));   // v834 백만 대도 끝자리까지(「135만」끼리는 견줄 수 없다) · 천만부터는 네 자리(1354만)   // v715 「1만」끼리는 견줄 수 없다 — 백만 아래는 온전한 수로
// v719 은자가 모자라면 얼마나 모자라고 어디서 얻는지 재료 창으로(전엔 「할 수 없어요(재료 · 조건)」)
function goldShort(need) { if (need <= (g.S.wallet.gold || 0)) return false; play('click'); gqMatPop('gold', need); return true; }
// v717 칸 옮기기 — 싸우는 중이면 까닭을 알린다(전엔 「재료 · 조건」이라 했다)
const cellName = (i) => `${Math.ceil(i / 10)}장 ${((i - 1) % 10) + 1}칸`;   // v819 칸 이름(21장부터는 끝없는 길)
// ── v820 익명 플레이 기록 ── 기기마다 임의 번호 하나(계정과 이어지지 않는다) · 며칠째 · 레벨 · 가장 멀리 간 칸 · 열어 본 창 · 판 번호 · 보낸 날짜와 시각만. 설정에서 끄면 보낸 기록도 지운다(stat.js)
//   자동 시험(webdriver)에서는 window.__s2stat가 켜져 있을 때만 — 다른 시험 흐름은 그대로
const ST = statLoad();
let statBusy = false;
const statOn = () => opt.stat !== false;
const statLive = () => !navigator.webdriver || !!window.__s2stat;
function statSeen(keys) { if (!statOn() || !statLive()) return; let ch = false; for (const k of keys) if (k && !ST.w.includes(k) && ST.w.length < STAT_WINS) { ST.w.push(k); ch = true; } if (ch) statSave(ST); }
const statNow = () => statDoc({ created: g.S.created, now: Date.now(), lv: g.S.hero.lv, top: g.stage().top, w: ST.w, build: Number(/(\d+)/.exec(BUILD)?.[1]) || 0, day: S2Net.kstDay() });
// v822 안내를 본 기기에서만 보낸다(ST.ok) — 소식 창에서 익명 기록 글을 봤거나 · 아래 안내 창을 닫았거나 · 설정 스위치를 만진 기기.
//   새로 시작한 판은 소식 창이 뜨지 않고(이미 본 것으로 시작), 다른 기기에서 이어 하는 판 · 여러 판을 건너뛴 판도 그 글을 못 본다 — 그런 기기에는 안내 창을 한 번.
//   창을 닫아야 본 것으로 친다(뜬 채 게임을 닫으면 다음에 다시) · 바깥 누름 · Esc는 「알겠어요」와 같다
function statKnown() { if (!ST.ok && statLive()) { ST.ok = 1; statSave(ST); } }
function statAsk() {
  if (g.S.hero.lv < STAT_ASK.lv && Date.now() - g.S.created < STAT_ASK.ms) return;   // 첫 몇 분은 길 안내에 맡긴다
  if (saverOn || popBusy() || coachStep >= 0 || g.bossFight || g.dg || document.querySelector('#feat')) return;   // 싸움 · 다른 창 · 길 안내 · 기능 띠가 끝난 뒤에
  pop('알려요 — 익명 플레이 기록', '<p>게임을 고치려고 <b>이름 없는</b> 플레이 기록을 모아요.</p><p class="note">보내는 것: 며칠째인지 · 레벨 · 가장 멀리 간 칸 · 열어 본 창 · 판 번호 · 보낸 날짜와 시각. 이름 · 계정은 담지 않아요.<br>설정 → 계정 · 저장 → 「익명 플레이 기록」에서 언제든 끌 수 있어요(끄면 보낸 기록도 지워요).</p>',
    [['끄기', () => { statKnown(); opt.stat = false; saveOpt(); statOff(); toast('익명 기록을 껐어요 — 아무것도 보내지 않아요'); }], ['알겠어요', statKnown]]);
  modalOne = () => $('modal').querySelector('.btn-row .btn.primary').click();
}
function statTick(leaving = false) {
  if (!g || !statLive() || statBusy || !net.online) return;
  if (ST.del.length) {   // 끈 뒤 — 보냈던 기록 지우기(오프라인이었으면 이어질 때)
    const rid = ST.del[0]; statBusy = true;
    net.statDel(rid).then(() => { ST.del = ST.del.filter((x) => x !== rid); statSave(ST); }).catch(() => {}).finally(() => { statBusy = false; });
    return;
  }
  if (!statOn()) return;
  if (!ST.ok) { if (!leaving) statAsk(); return; }   // v822 안내를 본 뒤부터
  const d = statNow(), sig = JSON.stringify(d), t = Date.now();
  if (sig === ST.sig) return;   // 바뀐 것이 없다
  if (ST.day === d.day && t - ST.at < (leaving ? STAT_GAP.leave : STAT_GAP.day)) return;   // 같은 날에는 30분에 한 번(화면을 떠날 때는 5분)
  if (!ST.rid) ST.rid = newRid();
  const at0 = ST.at; statBusy = true; ST.at = t; statSave(ST);
  net.statPush(ST.rid, d).then((ok) => { if (ok) { ST.sig = sig; ST.day = d.day; } else ST.at = at0; statSave(ST); }).catch(() => { ST.at = at0; statSave(ST); }).finally(() => { statBusy = false; });
}
function statOff() {   // 끄기 — 보낸 기록을 지우고(오프라인이면 다음에) 이 기기의 번호 · 열어 본 창 목록도 지운다
  if (ST.rid && ST.at) ST.del = [...ST.del, ST.rid].slice(-5);
  ST.rid = ''; ST.sig = ''; ST.day = ''; ST.at = 0; ST.w = []; statSave(ST); statTick();
}
// 운영자 요약 — 그만둔 기기가 며칠째에 멈췄는지 · 창마다 열어 본 기기 비율(낮은 순)
function statHtml(M) {
  const names = Object.fromEntries(TABS.flatMap(([, wn, subs]) => subs.flatMap((s) => (s[2] ? s[2].map((x) => [x[1], `${wn} › ${s[0] === x[0] ? x[0] : `${s[0]} › ${x[0]}`}`]) : [[s[1], `${wn} › ${s[0]}`]]))));
  const pct = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : '-');
  const tb = (title, by, tot) => `<h4 class="st-h">${title} <small>${tot}대</small></h4>${by.map((b) => `<div class="st-r"><span>${b.name}</span><b>${b.n}대 · ${pct(b.n, tot)}${b.n ? ` <small>Lv ${b.lv} · ${cellName(b.st)}</small>` : ''}</b></div>`).join('')}`;
  const keys = Object.keys(names).sort((a, b) => (M.wins[a] || 0) - (M.wins[b] || 0));
  return `<p class="note">기기 ${M.n}대 — 요즘도 하는 기기 ${M.live}대(최근 3일 안에 보냄) · 그만둔 기기 ${M.quit}대. 레벨 · 칸은 그 묶음의 가운데 값이에요.</p>`
    + tb('그만둔 기기 — 며칠째에 멈췄나', M.quitBy, M.quit) + tb('하는 기기 — 며칠째인가', M.liveBy, M.live)
    + `<h4 class="st-h">창을 열어 본 기기 <small>낮은 순 · 괄호는 첫날 그만둔 ${M.q1}대 가운데</small></h4>${keys.map((k) => `<div class="st-r"><span>${esc(names[k])}</span><b>${pct(M.wins[k] || 0, M.n)} <small>(${pct(M.wins1[k] || 0, M.q1)})</small></b></div>`).join('')}`;
}
function statPop() {
  pop('익명 기록 요약', '<p class="note">불러오는 중…</p>', [['닫기', null]]);
  const sh = $('modal').querySelector('.sheet'), body = sh.children[1]; sh.classList.add('wide');
  net.statAll().then((rows) => { if (body.isConnected) body.innerHTML = statHtml(statSummary(rows, S2Net.kstDay())); }).catch((e) => { if (body.isConnected) body.innerHTML = `<p class="note">불러오지 못했어요(${esc(e?.code || '연결')})</p>`; });
}
function goCell(n, msg) {
  if (g.bossFight && !g.shelveBoss()) { toast('토벌 중이에요 — 끝나면 옮길 수 있어요'); return undefined; }   // v765 들판 두목은 그만두고 바로 옮긴다
  if (!g.goStage(n)) return undefined;   // v838 이미 깬 칸이면 더 강해질 때까지 그 칸에 머문다(자동이 곧바로 최고 칸으로 데려가지 않게)
  if (msg) toast(msg); return true;
}
function paintWin() {
  if (winPress && Date.now() - winPress < 1500) { if (!winPend) setTimeout(() => { if (winPend) paintWin(); }, 1510 - (Date.now() - winPress)); winPend = true; return; }   // v679 클릭이 안 오면(밀어서 스크롤 · 손가락을 밖에서 뗌) 1.5초 뒤 스스로 다시 그림
  winPend = false;
  if (!open) return;
  const M = TABS.find((m) => m[0] === open);
  $('panel-title').innerHTML = `${ico(M[0])}<span>${M[1]}</span>`;
  $('panel-head').querySelector('.res-row').innerHTML = `<button class="cur-pill" data-gqmat="gold" aria-label="은자 — 얻는 곳"><i class="coin s"></i><b>${unit(g.S.wallet.gold)}</b></button><button class="cur-pill" data-key="gear:1" aria-label="장비 뽑기권 — 뽑기 창"><i class="coin t"></i><b>${g.S.wallet['ticket:gear'] || 0}</b></button>`;
  const wFocus = document.activeElement?.id === 'wchat-in', gFocus = document.activeElement?.id === 'gchat-in';
  const chatAt = (id) => { const el = document.querySelector(id); return el && el.dataset.init && el.scrollHeight - el.scrollTop - el.clientHeight >= 40 ? el.scrollTop : null; };   // 대화를 올려 읽던 자리(맨 아래였으면 null) — 창을 다시 그려도 그대로
  const wAt = chatAt('#wchat'), gAt = chatAt('#gchat');
  const pkey = `${open}:${tab}${subOf()?.[3] === 'pick' ? `:${keyOf()}` : ''}`;   // v818 고르는 칸은 묶음을 바꾸면 맨 위부터
  const passX = $('panel-body').dataset.key === pkey ? document.querySelector('#pass-track')?.scrollLeft ?? null : null;   // 패스 줄을 옆으로 넘겨 보던 자리
  const PB = $('panel-body'), keepScroll = PB.dataset.key === pkey ? PB.scrollTop : 0; PB.innerHTML = ''; PB.dataset.key = pkey;
  if (M[2].length > 1) {
    const st = document.createElement('div'); st.className = 'subtabs'; const seg = document.createElement('div'); seg.className = 'seg wide';
    M[2].forEach((s, i) => {
      if (i === tab && s[3] === 'pick') {   // v818 펼친 묶음 — 옅은 띠로 한 덩어리임을 보인다
        const cur = keyOf();
        s[2].forEach(([sn, sk], j) => { const b = document.createElement('button'); b.dataset.sec = sk; b.textContent = sn; b.className = `grp${j === 0 ? ' g0' : ''}${j === s[2].length - 1 ? ' g1' : ''}${sk === cur ? ' on' : ''}`; b.onclick = () => { play('click'); secSel[`${open}:${i}`] = sk; paintWin(); paintNav(); winIn(); }; seg.append(b); });
        return;
      }
      const b = document.createElement('button'); b.dataset.key = String(i); b.textContent = s[0]; b.className = i === tab ? 'on' : ''; if (s[3] === 'pick') b.classList.add('grp-off'); b.onclick = () => { play('click'); tab = i; paintWin(); paintNav(); winIn(); }; seg.append(b);
    });
    st.append(seg); PB.append(st); navDots();   // v636 칸 점
    // v644 좁은 화면에서 칸 줄이 넘치면 — 열린 칸이 보이게 밀어 두고 · 양끝에 더 있으면 흐리게
    const segMore = () => { const o = seg.scrollWidth - seg.clientWidth; seg.classList.toggle('more-l', o > 2 && seg.scrollLeft > 2); seg.classList.toggle('more-r', o > 2 && seg.scrollLeft < o - 2); };
    seg.addEventListener('scroll', segMore, { passive: true });
    requestAnimationFrame(() => { const on = seg.querySelector('button.on'); if (on && seg.scrollWidth > seg.clientWidth + 2) seg.scrollLeft = Math.max(0, on.offsetLeft - (seg.clientWidth - on.offsetWidth) / 2); segMore(); });
  }
  const B = document.createElement('div'); B.id = 'wb'; PB.append(B); queueMicrotask(() => { if (B.isConnected) bfNote(B, keysOf()); }); statSeen(keysOf());
  requestAnimationFrame(() => { PB.scrollTop = keepScroll; });
  const W = g.S.wallet, add = (...e) => B.append(...e);
  const key = keyOf();
  if (key !== 'chat:0') worldStop();
  if (key !== 'look:0') lkPrev = {};
  if (key !== 'gear:3') { bagIn = false; bagAsk = false; }
  if (key !== 'gear:0') { eqCand = null; gqShown = null; }
  gqReset();   // v631 전투력 차이는 그릴 때마다 새로
  const st = g.fighter().st;
  // v508 창 안쪽도 지금 게임 부품으로 — 묶음은 제목 있는 카드(.card h3), 스탯은 두 칸 격자(.stat-grid), 줄은 붓글씨 한 글자(.ico), 장비는 그림 칸(.inv-grid), 수집은 타일(.gear-grid)
  const card = (title, sub = '') => { const c = document.createElement('div'); c.className = 'card'; c.innerHTML = `<h3>${title}${sub ? ` <small>${sub}</small>` : ''}</h3>`; B.append(c); return (...e) => c.append(...e); };
  // v610 넷째 값(글자)에 그림이 있으면 그림으로(tables/uiicons.js) — 그림이 안 뜨면 글자로 돌아간다
  const R = (k, v, btns = [], ico = '') => { const r = rowEl(k, v, btns); if (ico) { const i = document.createElement('div'), [pic, gly] = uiIcon(ico); i.className = 'ico';
    if (pic) { const im = new Image(); im.alt = ''; im.loading = 'lazy'; im.decoding = 'sync'; im.onerror = () => { i.classList.remove('pic'); i.textContent = gly; }; im.src = `art/s2/ui/${pic}.webp`; i.classList.add('pic'); i.append(im); } else i.textContent = gly;
    r.prepend(i); } return r; };
  const note = (t) => Object.assign(document.createElement('p'), { className: 'note', textContent: t });
  // 임무 창 「모두 받기」 줄 — 받을 것 합친 보상 칩 · 받은 뒤 알림(종류마다 합)
  const msAll = (book, ids, label, what) => {
    const sum = {}; for (const id of ids) for (const [k, n] of Object.entries(msRew(g.books[book].defs.get(id) || {}))) sum[k] = (sum[k] || 0) + n;
    const r = R(label, ids.length ? `${ids.length}개${msChips(sum)}` : '아직 없어요', [['모두 받기', act(() => { const w0 = { ...g.S.wallet }; let n = 0; for (const id of g.books[book].claimable()) if (g.claimMission(book, id)) n++;
      if (n) { play('coin'); const t = msGot(w0, g.S.wallet); setTimeout(() => toast(`${what} ${n}개 받음${t ? ` — ${t}` : ''}`), 0); } return n > 0; }), !ids.length]], 'i:chest:賞');
    r.classList.add('ms-all'); if (ids.length) r.classList.add('ms-can'); return r;
  };
  const statGrid = (pairs) => { const d = document.createElement('div'); d.className = 'stat-grid'; d.innerHTML = pairs.map(([n, v]) => `<div>${n}<b>${v}</b></div>`).join(''); return d; };
  const GCOL = ['#a8a29e', '#7cc47a', '#6aa8e0', '#b27ae0', '#e8c26a', '#e06a5a', '#ffffff'];
  const pm = (v) => `${(v / 10).toFixed(1)}%`;
  const paintKey = (key) => {   // v815 열쇠 하나의 내용을 B 끝에 그린다 — 합친 칸은 묶음마다 한 번씩
  if (key === 'hero:0') {
    // v6xx 스탯(st-) — 전투력 띠(작은 모습 · 큰 수 · 사냥/대결) · 능력치 네 칸(그림) · 최종 피해 네 칸(어디서 오는지) · 아래 스탯 배분은 그대로
    const H0 = g.S.hero, c1 = card('전투력', JOBS[H0.job].name + (H0.adv ? ` ${H0.adv}차` : ''));
    const hb = document.createElement('div'); hb.className = 'st-hero';
    hb.innerHTML = `<canvas class="st-cv" width="132" height="156"></canvas><div class="st-pw"><b>${pwN(g.power())}</b><small>${esc(JOBS[H0.job].name)} · Lv ${H0.lv}${H0.adv ? ` · ${H0.adv}차 전직` : ''}</small></div><div class="st-split"><div><span>사냥</span><b>${unitS(g.power())}</b></div><div><span>대결</span><b>${pwN(g.power('pvp'))}</b></div></div>`;
    c1(hb); hb.parentNode.classList.add('st-card', 'st-top'); fitNums(hb, '.st-pw > b', 16); fitNums(hb, '.st-pw > small', 10);   // v832 큰 전투력 숫자는 한 줄로 — 길면 줄인다(아래 직업 · 레벨 줄도)
    { const cv = hb.querySelector('canvas'); let last = -1e9; const paint = (ts) => {
        if (!cv.isConnected || !open) return;   // 창을 닫거나 다른 칸으로 가면 멈춤
        const low = opt.gfx === 'low';
        if (ts - last > (low ? 500 : 66)) { last = ts; const x = cv.getContext('2d'); x.clearRect(0, 0, 132, 156); const gr = x.createRadialGradient(66, 104, 6, 66, 104, 72); gr.addColorStop(0, '#e8c26a44'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 132, 156); drawHero(x, 66, 150, H0.job, H0.lv, { t: low ? 0 : now() / 1000, scale: 1.1, eq: g.lookEq(), me: 1 }); cv.dataset.n = String((+cv.dataset.n || 0) + 1); }
        requestAnimationFrame(paint);
      }; requestAnimationFrame(paint); }
    { const L = growList(); if (L.length && !(L.length === 1 && L[0] === '스탯')) { const q = R('한 번에 키우기', L.join(' · '), [['키우기', act(() => growGo())]], '育'); q.classList.add('st-grow'); c1(q); } }   // v843 스탯만 남았으면 아래 「고르게 찍기」로 넉넉하다
    { const n1 = g.statPts(), n2 = g.stat2Pts();   // v706 남은 점수가 있으면 맨 위에서 바로 — 배분 칸은 두 화면 아래라 모르고 지나쳤다
      if (n1 || n2) { const q = R('남은 점수', [n1 ? `스탯 ${n1}점` : '', n2 ? `내공 특수점 ${n2}점` : ''].filter(Boolean).join(' · ') + ' — 하나씩은 아래에서', [['고르게 찍기', act(() => { const a = g.statAuto(), b = g.stat2Auto(); if (a || b) toast([a ? `스탯 ${a}점` : '', b ? `특수점 ${b}점` : ''].filter(Boolean).join(' · ') + ' 찍음'); return a + b; })]], '均'); q.classList.add('st-quick'); c1(q); } }
    pulseCard(card);   // v634 강함 진맥
    const stIc = (n) => `<span class="ico pic st-ic"><img src="art/s2/ui/${n}.webp" alt="" decoding="async" onerror="this.parentNode?.classList.remove('pic');this.remove()"></span>`;
    if (!ofWait()) add(outfitBar());   // v634 차림 · v821 Lv 24부터
    const c2 = card('능력치');
    const t2 = document.createElement('div'); t2.className = 'st-tiles';
    t2.innerHTML = [['atk', '공격', unit(st.atk || 0)], ['hp', '체력', unit(st.hp || 0)], ['def', '방어', unit(st.def || 0)], ['crit', '치명 확률', pm(st.crit || 0)]].map(([ic, n, v]) => `<div class="st-t" data-k="${ic}">${stIc(ic)}<span class="st-l">${n}</span><b>${v}</b></div>`).join('');
    const mo = document.createElement('div'); mo.className = 'st-more';
    mo.innerHTML = [['치명 피해', pm(st.critDmg || 0)], ['보스 피해', pm(st.bossDmg || 0)], ['경험치', `+${pm(st.expP || 0)}`], ['무공 피해', `+${pm(st.skillP || 0)}`]].map(([n, v]) => `<span>${n} <b>${v}</b></span>`).join('');
    c2(t2, mo); t2.parentNode.classList.add('st-card'); fitNums(t2, '.st-t > b', 11);   // v834 「13만 5543」이 옆 칸에 닿았다
    // 최종 피해 — 넷이 곱으로(battle/damage.js ⑩) · 어디서 오는지는 표 그대로(core/stats.js LAYER_OWNER · 5차 상시 무공 · tables/s5.js)
    const c3 = card('최종 피해', '곱으로 붙는 넷');
    const FD = [['final1', '마스터리 · 5차 상시 무공'], ['final2', `낀 영물 ${COLLECT.relic.slots}칸`], ['final3', `강호행 단계마다 +${pm(JOURNEY_STEP_P)} · 옵션 줄`], ['final4', `낀 동료 ${COLLECT.pal.slots}칸 · 둘째 칸부터 ${Math.round(COLLECT.pal.subShare * 100)}%`]];
    const t3 = document.createElement('div'); t3.className = 'st-tiles st-fin';
    t3.innerHTML = FD.map(([k, why], i) => `<div class="st-t st-f${st[k] ? '' : ' zero'}" data-k="${k}"><span class="st-l">최종 피해${'①②③④'[i]}</span><b>${pm(st[k] || 0)}</b><small class="st-w">${why}</small></div>`).join('');
    c3(t3); t3.parentNode.classList.add('st-card');
    // v640 실제 적용값 — 표기값과 싸움에서 쓰이는 값이 다른 것(상한 · 기본값 · 곱)
    { const c4 = card('실제 적용값', '창에 보이는 수 → 싸움에서 쓰이는 수'), tb = document.createElement('div'); tb.className = 'sr-list';
      tb.innerHTML = g.statReal().map((r) => `<div class="sr-row${r.capped ? ' cap' : ''}" data-k="${r.k}"><b>${r.name}</b><span class="sr-v"><i>${r.flat ? unit(r.shown) : pm(r.shown)}</i><u>→</u><em>${r.mul ? `×${(r.real / 1000).toFixed(2)}` : `${r.neg && r.real > 0 ? "−" : ""}${pm(r.real)}`}</em>${r.capped ? '<s>상한</s>' : ''}</span><small>${r.note}</small></div>`).join('');
      c4(tb); }
    // 스탯 배분 — 레벨마다 1점 · 네 스탯에 손으로(값은 작다 · 되돌리기는 공짜)
    { const P = g.hero.spState(), free = g.statPts(), used = g.hero.spUsed(), cs = card('스탯 배분', `남은 점수 ${free} · 레벨마다 1점`);
      const NM = { atk: ['공격', '攻'], hp: ['체력', '體'], def: ['방어', 'i:def:防'], crit: ['치명 확률', '銳'] };
      for (const k of SP_KEYS) { const full = P[k] >= SP_CAP, no = !free || full;
        cs(R(NM[k][0], `${P[k]}/${SP_CAP}점 · +${(P[k] * SP_EACH[k] / 10).toFixed(2)}%${k === 'crit' ? 'p' : ''}${full ? ' · 상한' : ''}`, [['+1', act(() => g.statUp(k, 1)), no], ['+10', act(() => g.statUp(k, 10)), no]], NM[k][1])); }
      cs(R('고르게 찍기', free ? `남은 ${free}점을 넷에 고르게(공격부터)` : '남은 점수가 없어요', [['고르게 찍기', act(() => { const n = g.statAuto(); if (n) toast(`${n}점 찍음`); return n; }), !free]], '均'));
      cs(R('되돌리기', used ? `찍은 ${used}점을 모두 돌려받아요 · 공짜` : '찍은 점수가 없어요', [['되돌리기', act(() => { const n = g.statReset(); if (n) toast(`${n}점 돌려받음`); return n; }), !used]], '還'));
      // v639 내공 단계 — 스탯 10점마다 1단 · 단마다 특수점 1(2차 스탯)
      const Q = g.hero.sp2State(), dan = g.hero.sp2Total(), f2 = g.stat2Pts(), c2 = card(`내공 ${dan}단`, f2 ? `남은 특수점 ${f2}` : `다음 단까지 스탯 ${SP2_EVERY - (used % SP2_EVERY)}점`);
      c2(note(`스탯을 ${SP2_EVERY}점 찍을 때마다 1단 — 단마다 특수점 1 · 스탯을 되돌리면 함께 돌아와요`));
      const N2 = { bossDmg: ['두목 피해', '魁'], critDmg: ['치명 피해', '銳'], skillP: ['무공 피해', '武'], cdr: ['무공 쿨 감소', '息'], goldP: ['은자 획득', '財'] };
      for (const k of SP2_KEYS) { const full = Q[k] >= SP2_CAP, no = !f2 || full;
        const r2 = R(N2[k][0], `${Q[k]}/${SP2_CAP}점 · ${k === 'cdr' ? '−' : '+'}${(Q[k] * SP2_EACH[k] / 10).toFixed(1)}%${full ? ' · 상한' : ''} · 한 점 ${SP2_EACH[k] / 10}%`, [['+1', act(() => g.stat2Up(k, 1)), no]], N2[k][1]); r2.classList.add('sp2-row'); c2(r2); }
      c2(R('고르게 찍기', f2 ? `남은 ${f2}점을 두목 피해 · 치명 피해 · 무공 피해에 고르게` : '남은 특수점이 없어요', [['고르게 찍기', act(() => { const n = g.stat2Auto(); if (n) toast(`특수점 ${n}점 찍음`); return n; }), !f2]], '均')); }
  } else if (key === 'hero:1') {
    // 무공 — 위에 낀 칸 여섯(그림 · 이름 · Lv · 쿨 · 잠긴 칸은 열리는 조건) · 묶음 가/나 · 모두 올리기 · 차수별 무공 카드
    const Hs = g.hero, K = Hs.kitState(), cap = kitCap(g.S.hero.lv), H = g.S.hero, BK = Hs.battleKit();
    const KIND = { active: '공격', passive: '상시', buff: '버프' }, SHAPE = { line: '앞 일직선', arc: '앞 부채꼴', circle: '주변', rain: '앞쪽 하늘에서' };
    const top = document.createElement('div'); top.className = 'sk-top'; add(top);
    const PR = g.S.kitPre || [null, null];
    top.innerHTML = `<div class="sk-hd"><div class="sk-ht"><b>장착 무공 <em>${K.slots.length}/${SLOT_N}</em></b><small>자동 사냥이면 칸 순서대로 써요 · 무공 레벨 상한 ${cap}(무인 레벨 5마다 1)</small></div></div>`;
    // v579 칸 묶음 — 사냥용 · 두목용처럼 둘을 적어 두고 한 번에(가/나 마디 단추)
    const pre = document.createElement('div'); pre.className = 'sk-pre'; top.querySelector('.sk-hd').append(pre);
    ['가', '나'].forEach((nm, i) => {
      const sg = document.createElement('div'); sg.className = 'sk-seg'; sg.title = PR[i] ? PR[i].slots.map((id) => skillById(id)?.name || id).join(' · ') || '(빈 칸)' : '비어 있음';
      sg.innerHTML = `<span>묶음 ${nm}</span>`;
      for (const [lb, fn, dis] of [['불러오기', () => { const ok = g.kitPresetLoad(i); if (ok) toast(`묶음 ${nm} 불러옴`); return ok; }, !PR[i]], ['적기', () => { const ok = g.kitPresetSave(i); if (ok) toast(`지금 칸을 묶음 ${nm}에 적음`); return ok; }, false]]) { const bt = document.createElement('button'); bt.textContent = lb; bt.disabled = dis; bt.onclick = act(fn); sg.append(bt); }
      pre.append(sg);
    });
    // 낀 칸 — 빈 칸은 다음 전직에 열리는 차수(필드 무공 줄과 같은 셈)
    const lockedT = (KIT[H.job] || []).filter((x) => x.kind !== 'passive' && x.tier > (H.adv || 0)).map((x) => x.tier).sort((x, y) => x - y);
    const slots = document.createElement('div'); slots.className = 'sk-slots'; top.append(slots);
    for (let i = 0, emptyN = 0; i < SLOT_N; i++) {
      const id = K.slots[i], sk = id && skillById(id), t = document.createElement('button'); t.className = 'sk-slot';
      if (sk) {
        const lv = K.lv[id] || 1, bk = BK[i] || {}; t.dataset.id = id; t.style.setProperty('--c', sk.col);
        t.innerHTML = `<i class="sk-n">${i + 1}</i>${skIco(sk)}<b>${esc(sk.name)}</b><span class="sk-lv">Lv ${lv}</span><small>쿨 ${((bk.cdMs || sk.cdMs) / 1000).toFixed(1).replace(/\.0$/, '')}초<i class="sk-d"> · </i>${K.off.includes(id) ? '수동' : '자동'}</small>`;
        t.title = `${sk.name} — 눌러서 무공 강화`; t.onclick = () => { play('click'); treeSel = id; openKey('hero:4'); };
      } else {
        const lt = lockedT[emptyN++]; t.classList.add(lt != null ? 'lock' : 'empty');
        t.innerHTML = lt != null ? `<i class="sk-n">${i + 1}</i><span class="sk-ic sk-lk"><svg viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg></span><b>${lt}차 전직</b><small>${H.lv < JOB_LV[lt] ? `Lv ${JOB_LV[lt]} 되면` : '전직 던전을 깨면'}</small>`
          : `<i class="sk-n">${i + 1}</i><span class="sk-ic sk-plus">+</span><b>빈 칸</b><small>아래 무공 「칸에」</small>`;
        if (lt != null) t.onclick = () => { play('click'); if (H.lv < JOB_LV[lt]) toast(`${lt}차 전직(Lv ${JOB_LV[lt]})을 하면 열려요 · 지금 Lv ${H.lv}`); else openKey('hero:3'); };
        else t.disabled = true;
      }
      slots.append(t);
    }
    // v559 모두 올리기 — 가장 낮은 무공부터 고르게 · 은자가 되는 만큼
    { const any = Object.keys(K.lv).some((id) => K.lv[id] > 0 && Hs.canKitUp(id));
      const r = R('모두 올리기', `${any ? '배운 무공을 가장 낮은 것부터 고르게 — 은자가 되는 만큼 · 상한까지' : '올릴 수 있는 무공이 없어요(은자 · 상한)'} · 은자 ${unit(g.S.wallet.gold || 0)}`, [['모두 올리기', act(() => { const r2 = g.kitUpAll(); if (r2) kitAllPop(r2); return r2; }), !any]], 'i:skill:功');
      r.classList.add('sk-all'); add(r); }
    const tiers = document.createElement('div'); tiers.className = 'sk-tiers'; add(tiers);   // 차수 묶음을 옆으로 이어 놓는다(한 차수에 무공이 한둘이라 줄마다 빈자리가 컸다)
    for (let tier = 0; tier <= 5; tier++) {
      const list = KIT[H.job].filter((sk) => sk.tier === tier); if (!list.length) continue;
      const shut = tier > H.adv, c = document.createElement('div'); c.className = `sk-tier${shut ? ' shut' : ''}`;
      c.innerHTML = `<h4>${tier}차 무공${shut ? ` <small>${tier}차 전직 때 열림</small>` : ''}</h4>`;
      const grid = document.createElement('div'); grid.className = 'sk-grid'; c.style.setProperty('--n', list.length); c.append(grid); tiers.append(c);
      for (const sk of list) {
        const lv = K.lv[sk.id] || 0, slot = K.slots.indexOf(sk.id), on = !K.off.includes(sk.id), L1 = Math.max(1, lv);
        const eff = sk.kind === 'active' ? `${SHAPE[sk.shape]} · ${sk.maxT}마리 · ${sk.hits}연타 · 한 대 ${(kitCoef(sk, L1) / 10).toFixed(0)}%`
          : sk.kind === 'buff' ? `${sk.durMs / 1000}초 동안 ${statTxt(sk.stats(L1))}` : statTxt(sk.stats(L1));
        const d = document.createElement('div'); d.className = `sk-card${lv ? '' : ' no'}${slot >= 0 ? ' eq' : ''}`; d.dataset.id = sk.id; d.style.setProperty('--c', sk.col);
        d.innerHTML = `<div class="sk-ch">${skIco(sk)}<div><b>${esc(sk.name)}</b><span><i class="sk-k ${sk.kind}">${KIND[sk.kind]}</i>${lv ? `<em class="sk-lv">Lv ${lv}</em>` : ''}${sk.cdMs ? `<small>쿨 ${sk.cdMs / 1000}초</small>` : ''}${slot >= 0 ? `<u>${slot + 1}칸</u>` : ''}</span></div></div><p>${eff}</p>`;
        const bt = document.createElement('div'); bt.className = 'sk-bt'; d.append(bt);
        const mk = (lb, fn, dis, cls) => { const x = document.createElement('button'); x.className = `btn${cls ? ` ${cls}` : ''}`; x.textContent = lb; x.disabled = !!dis; x.onclick = fn; bt.append(x); return x; };
        if (lv) {
          mk(lv < cap ? `올리기 ${unit(kitCost(lv, sk.tier)[0].n)}` : '상한', act(() => Hs.kitUp(sk.id, g.S.wallet) && (g.dirtyStats = true, g.emit('skill'), true)), !Hs.canKitUp(sk.id), 'primary sk-up');
          if (sk.kind !== 'passive') {
            mk(slot >= 0 ? `${slot + 1}칸 ▶` : '칸에', act(() => { const i = slot >= 0 ? (slot + 1) % K.slots.length : Math.min(K.slots.length, SLOT_N - 1); const r = Hs.kitSlot(i, sk.id); g.dirtyStats = true; return r; }));
            if (slot >= 0) mk(on ? '자동' : '수동', act(() => { Hs.kitAuto(sk.id, !on); g.dirtyStats = true; return true; }));
          }
        } else { const q = document.createElement('small'); q.className = 'sk-q'; q.textContent = `${tier}차 전직 때 배워요`; bt.append(q); }
        grid.append(d);
      }
    }
  } else if (key === 'hero:4') {
    // 무공 강화 트리 — 무공마다 3단(1단 → 5점 → 2단 → 12점 → 3단). 기다림 없음 · 단마다 세로 칸, 칸 사이 가는 줄
    const Hs = g.hero, K = Hs.kitState(), pts = g.treePts();
    const owned = KIT[g.S.hero.job].filter((sk) => K.lv[sk.id] && sk.kind !== 'passive');
    if (!owned.some((sk) => sk.id === treeSel)) treeSel = owned[0]?.id;
    const hd = document.createElement('div'); hd.className = 'sk-th'; add(hd);
    hd.innerHTML = `<div class="sk-pts"><b>${pts.left}</b><span>/ ${pts.total}점<small>남은 무공 점수 · 레벨마다 1점 · 10칸마다 3점</small></span></div>`;
    { const idle = Object.keys(K.tree || {}).filter((id) => !K.slots.includes(id)).reduce((a, id) => a + Hs.treeSpent(id), 0), cost = unit(treeResetCost(pts.used)[0].n), rw = document.createElement('div'); rw.className = 'sk-rw'; rw.innerHTML = `<small>쓴 ${pts.used}점 돌려받기 · 은자 ${cost}</small>`;
      const rb = document.createElement('button'); rb.className = 'btn sk-reset'; rb.textContent = '트리 초기화'; rb.disabled = !pts.used;
      rb.onclick = () => pop('트리를 초기화할까요?', `<p>쓴 점수 ${pts.used}점을 돌려받아요.</p>${idle ? `<p>안 낀 무공에 ${idle}점이 들어 있어요 — 돌려받아 「모두 올리기」로 낀 무공에 쓸 수 있어요.</p>` : ''}<p class="note">은자 ${cost} · 고른 변형도 풀려요</p>`, [['아니요', null], ['예', act(() => g.treeReset())]]);
      const ab = document.createElement('button'); ab.className = 'btn primary sk-auto'; ab.textContent = '모두 올리기'; ab.disabled = !pts.left;
      ab.onclick = act(() => { const p0 = g.power(), n = g.treeAuto(), left = g.treePts().left; setTimeout(() => toast(n ? `낀 무공에 ${n}점 · 전투력 +${unit(Math.max(0, g.power() - p0))}` : g.treePlan() ? `다음 강화에 점수가 모자라요 — ${left}점 모으는 중` : '낀 무공은 다 올렸어요'), 0); return n || undefined; });
      rw.append(rb, ab); hd.append(rw); }
    const chips = document.createElement('div'); chips.className = 'sk-pick'; add(chips);
    for (const sk of owned) { const b = document.createElement('button'); b.className = `chip${sk.id === treeSel ? ' on' : ''}`; b.dataset.id = sk.id; b.style.setProperty('--c', sk.col); b.innerHTML = `${skIco(sk)}<span>${esc(sk.name)}</span>${Hs.treeSpent(sk.id) ? `<em>${Hs.treeSpent(sk.id)}점</em>` : ''}`; b.onclick = () => { play('click'); treeSel = sk.id; paintWin(); }; chips.append(b); }
    const sk = skillById(treeSel);
    if (sk) {
      const spent = Hs.treeSpent(sk.id), nodes = K.tree?.[sk.id] || {};
      const NIC = { pow: 'atk', cdr: 'time', rng: 'dodge', tgt: 'duel', hit: 'enhance', cri: 'crit', dur: 'moon', amp: 'starsoul', all: 'realm' };
      const EF = (k2, v) => ({ pow: `위력 +${v / 10}%`, cdr: `쿨 −${v / 10}%`, rng: `범위 +${v / 10}%`, tgt: `대상 +${v}`, hit: `연타 +${v}`, cri: `이 무공 치명 +${v / 10}%`, dur: `지속 +${v / 10}%`, amp: `효과 +${v / 10}%` }[k2]);
      const tree = document.createElement('div'); tree.className = 'sk-tree'; tree.style.setProperty('--c', sk.col); tree.dataset.id = sk.id; add(tree);
      for (let tier = 0; tier < 3; tier++) {
        const list = treeOf(sk).filter((nd) => nd.tier === tier); if (!list.length) continue;
        const opened = spent >= TREE_GATE[tier], col = document.createElement('div'); col.className = `sk-col${opened ? ' on' : ''}`;
        col.innerHTML = `<h4>${tier + 1}단 <small>${opened ? '열림' : `${TREE_GATE[tier]}점 쓰면 열림 · 지금 ${spent}점`}</small></h4>`;
        const ns = document.createElement('div'); ns.className = 'sk-nodes'; col.append(ns);
        for (const nd of list) {
          const lv = nodes[nd.n] || 0, eff = Object.entries(nd.eff).map(([k2, v]) => EF(k2, v)).join(' · ');
          const n = document.createElement('div'); n.className = `sk-node${lv ? ' got' : ''}${lv >= nd.max ? ' max' : ''}`; n.dataset.n = nd.n;
          n.innerHTML = `<div class="sk-nh"><span class="sk-nic"><b>${nd.name[0]}</b><img src="art/s2/ui/${NIC[nd.n]}.webp" alt="" decoding="async" onerror="this.remove()"></span><div><b>${nd.name}</b><span class="sk-pp">${lv}/${nd.max}</span></div></div><p>레벨마다 ${eff}</p><i class="sk-bar"><i style="width:${Math.round(lv / nd.max * 100)}%"></i></i>`;
          const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = lv >= nd.max ? '끝' : `올리기 · ${nd.pts}점`; b.disabled = !Hs.canTreeUp(sk.id, nd.n, g.stage().top); b.onclick = act(() => g.treeUp(sk.id, nd.n)); n.append(b);
          ns.append(n);
        }
        tree.append(col);
      }
      add(tvRow(sk, spent));   // v632 4단 · 변형
    } else B.append(note('무공을 하나 이상 배우면 강화할 수 있어요.'));
  } else if (key === 'hero:2') {
    // v6xx 마스터리(ma-) — 단마다 한 칸(1단 → 2단 → …) · 「먼저」인 앞 단 노드와 선으로 · 익힘 ✓ / 배울 수 있음(금빛 · 「배우기」) / 잠김(Lv n부터 · 앞 노드 먼저)
    const c = card('마스터리', '최종 피해① · 값을 내면 바로 익힘'), H0 = g.S.hero, got = new Set(H0.mastery.done);
    const mn = (id) => MASTERY_NAME[+id.slice(1) - 1] || id;   // v522 m1 같은 id 대신 이름
    const byId = new Map(MASTERY.map((m) => [m.id, m])), D = Math.max(...MASTERY.map((m) => m.depth)), lane = {}, taken = {};
    for (const m of [...MASTERY].sort((a, b) => a.depth - b.depth)) { let l = m.need && lane[m.need] != null ? lane[m.need] : 0; const T = (taken[m.depth] ??= new Set()); while (T.has(l)) l++; T.add(l); lane[m.id] = l; }   // 줄: 먼저 배울 노드와 같은 줄
    const path = document.createElement('div'); path.className = 'ma-path'; path.style.setProperty('--cols', D);
    path.innerHTML = Array.from({ length: D }, (_, i) => `<div class="ma-dh" style="grid-column:${i + 1}">${i + 1}단${i < D - 1 ? ' <i>→</i>' : ''}</div>`).join('');
    for (const m of MASTERY) {
      const ok = got.has(m.id), can = g.hero.canLearn(m.id), pre = m.need && byId.get(m.need), link = !!pre && pre.depth === m.depth - 1 && lane[pre.id] === lane[m.id], cost = masteryCost(m)[0]?.n || 0;
      const n = document.createElement('div'); n.className = `ma-node ${ok ? 'ma-done' : can ? 'ma-can' : 'ma-lock'}${link ? ` ma-link${got.has(m.need) ? ' ma-on' : ''}` : ''}`; n.dataset.id = m.id;
      n.style.gridColumn = String(m.depth); n.style.gridRow = String(lane[m.id] + 2);
      const why = ok ? '<em class="ma-ok">✓ 익힘</em>' : can ? `<em class="ma-cost${(g.S.wallet.gold || 0) < cost ? ' short' : ''}">은자 ${unit(cost)}</em>` : H0.lv < m.lv ? `<em class="ma-why">${lvHint(m.lv)}</em>` : pre && !got.has(pre.id) ? `<em class="ma-why">${mn(pre.id)} 먼저</em>` : '<em class="ma-why">잠김</em>';
      n.innerHTML = `<div class="ma-h"><span class="ico pic ma-ic"><img src="art/s2/ui/mastery.webp" alt="" decoding="async" onerror="this.parentNode?.classList.remove('pic');this.remove()"></span><div><b>${mn(m.id)}</b><small>Lv ${m.lv}${pre && !link ? ` · ${mn(pre.id)} 먼저` : ''}</small></div></div><p>최종 피해① +${m.final1 / 10}%</p>${why}`;
      if (!ok && can) { const bt = document.createElement('button'); bt.className = 'btn primary ma-btn'; bt.textContent = '배우기'; bt.onclick = act(() => g.learn(m.id)); n.append(bt); }
      path.append(n);
    }
    c(path);
    { const n = MASTERY.filter((m) => got.has(m.id)), f1 = n.reduce((a, m) => a + m.final1, 0); c(note(`익힌 노드 ${n.length} / ${MASTERY.length} · 최종 피해① +${f1 / 10}% · 선은 「먼저 배울 노드」`)); }
  } else if (key === 'hero:3') {
    // 전직 사다리(jb-) — 왼쪽 큰 무인(지금 모습) · 오른쪽 다섯 차수 카드(이름 · 레벨 문 · 여는 무공 · 공격/체력 보너스) · 마친 차수는 금빛 도장
    const H = g.S.hero, n = H.adv + 1, low = opt.gfx === 'low';
    const wrap = document.createElement('div'); wrap.className = `jb${low ? ' jb-low' : ''}`; add(wrap);
    const side = document.createElement('div'); side.className = 'jb-side';
    const cvs = document.createElement('canvas'); cvs.className = 'jb-cv'; cvs.width = 220; cvs.height = 280;
    const sumP = JOB_ADV.slice(1, H.adv + 1).reduce((a, x) => a + x.atkP, 0);
    side.innerHTML = `<div class="jb-me"><small>${JOBS[H.job].name} · Lv ${H.lv}</small><b>${H.adv ? `${H.adv}차 ${esc(jbTitle(H.job, H.adv))}` : '아직 전직 전'}</b><span>${sumP ? `전직 보너스 공격 · 체력 +${sumP / 10}%` : '1차 전직부터 무공과 보너스가 붙어요'}</span><em class="au-now">${auSw(H.job, H.adv)}<i class="au-cap">지금 빛깔</i></em></div>`;
    side.prepend(cvs); wrap.append(side);
    const lad = document.createElement('div'); lad.className = 'jb-lad'; wrap.append(lad);
    // v628 차수마다 오라 · 무공 빛깔 동그라미 — 줄을 누르면 왼쪽 무인이 그 차수 오라로(4초)
    const cap = side.querySelector('.au-cap'); auPrev = null; let kick = null;
    for (let i = 1; i < JOB_LV.length; i++) {
      const done = H.adv >= i, next = i === n, sks = (KIT[H.job] || []).filter((x) => x.tier === i);
      const el = document.createElement('div'); el.className = `jb-t${done ? ' jb-done' : ''}${i === H.adv ? ' jb-cur' : ''}${next ? ' jb-next' : ''}`; el.dataset.n = String(i);
      el.onclick = (e) => { if (e.target.closest('button')) return; auPrev = { n: i, at: now() }; for (const o of lad.querySelectorAll('.jb-t')) o.classList.toggle('au-pv', o === el); cap.textContent = `${i}차 빛깔 미리 보기`; kick?.(); };
      el.innerHTML = `<span class="jb-no"><b>${i}</b>차</span>${auSw(H.job, i)}<div class="jb-tx"><h4><span class="jb-nm">${i}차 전직</span> <em>${esc(jbTitle(H.job, i))}</em> <small>Lv ${JOB_LV[i]}</small></h4><p>${sks.length ? `무공 ${sks.map((x) => esc(x.name)).join(' · ')}` : '무공 없음'} · 공격 · 체력 +${JOB_ADV[i].atkP / 10}%</p></div>`;
      const end = document.createElement('div'); end.className = 'jb-end'; el.append(end);
      if (done) end.innerHTML = '<span class="jb-seal">轉</span>';
      else if (next && H.lv < JOB_LV[i]) end.innerHTML = `<small class="jb-hint">${lvHint(JOB_LV[i])}</small>`;
      else if (next) { const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = '도전'; b.onclick = () => { play('click'); if (!g.enterDungeon('job')) toast(g.canDungeon('job') || '들어갈 수 없어요'); }; end.append(b); }
      else end.innerHTML = `<small class="jb-hint">${i - 1}차 다음</small>`;
      lad.append(el);
    }
    // v642 전직 갈래 — 3차 전직부터 둘 가운데 하나(첫 고르기 공짜 · 바꾸기는 은자)
    { const P = g.pathState(), PS = { baseP: '평타 피해', crit: '치명 확률', skillP: '무공 피해', bossDmg: '두목 피해', mobDmg: '몹 피해', pierce: '관통', takenDownP: '받는 피해 감소', hpP: '체력', critDmg: '치명 피해', cdr: '무공 쿨 감소' };
      const cp = card('전직 갈래', P.open ? (P.cur ? `바꾸기 은자 ${unit(P.cost)}` : '하나를 골라요 — 처음은 공짜') : `${JOB_LV[3]}레벨 3차 전직부터`), pg = document.createElement('div'); pg.className = `pt-grid${P.open ? '' : ' lock'}`;
      for (const X of P.list) { const on = P.cur === X.id, d = document.createElement('div'); d.className = `pt-card${on ? ' on' : ''}`; d.dataset.id = X.id;
        d.innerHTML = `<div class="pt-h"><b>${X.name}</b>${on ? '<em>지금 갈래</em>' : ''}</div><p>${X.txt}</p><div class="pt-s">${Object.entries(X.stats).map(([k, v]) => `<span>${PS[k]} <b>${k === 'cdr' || k === 'takenDownP' ? '' : '+'}${v / 10}%${k === 'crit' ? 'p' : ''}</b></span>`).join('')}</div>`;
        if (P.open && !on) { const b = document.createElement('button'); b.className = `btn${P.cur ? '' : ' primary'} pt-go`; b.textContent = P.cur ? `바꾸기 · ${unit(P.cost)}` : '이 갈래로'; b.disabled = P.cost > (W.gold || 0); b.onclick = act(() => { const r = g.pathPick(X.id); if (r) { play('rare', 3); toast(`갈래 — ${r.name}${r.cost ? ` · 은자 −${unit(r.cost)}` : ''}`); } else toast(g.bossFight ? '두목전 중에는 바꿀 수 없어요' : '은자가 모자라요'); return r; }); d.append(b); }
        pg.append(d); }
      cp(pg); if (P.open && !P.cur) B.insertBefore(B.lastElementChild, wrap); }   // v852 고를 수 있을 때만 맨 위 · 잠겼거나 골랐으면 차수 줄 아래
    // 무인 — 창이 열려 있는 동안만 그린다(닫거나 다른 칸이면 멈춤) · 낮은 그래픽은 숨쉬기 없이 그림이 받아질 때까지 몇 번만
    { let last = 0, k = 0, run = true; const paint = (ts) => {
        if (!cvs.isConnected || !open) { run = false; return; }
        if (ts - last > (low ? 400 : 50)) { last = ts; k++; const t = low ? 0 : now() / 1000, x = cvs.getContext('2d'); x.clearRect(0, 0, 220, 280);
          if (auPrev && now() - auPrev.at > 4000) { auPrev = null; cap.textContent = '지금 빛깔'; for (const o of lad.querySelectorAll('.au-pv')) o.classList.remove('au-pv'); }
          const pv = auPrev ? auPrev.n : H.adv;   // v628 미리 보는 차수(없으면 지금) — 뒤 빛도 그 빛깔
          const gr = x.createRadialGradient(110, 190, 8, 110, 190, 120 + (low ? 0 : Math.sin(t * 1.5) * 8)); gr.addColorStop(0, pv ? hexAlpha(advPal(H.job, pv).glow, 0.33) : '#ffffff22'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 220, 280);
          auPaint(x, 110, 262, 2.1, pv, H.job, 1, t);
          drawHero(x, 110, 262, H.job, H.lv, { t, scale: 2.1, eq: g.lookEq(), me: 1 }); }
        if (low && k >= 8) { run = false; return; }
        requestAnimationFrame(paint);
      }; kick = () => { k = 0; last = 0; if (!run) { run = true; requestAnimationFrame(paint); } }; requestAnimationFrame(paint); }
  } else if (key === 'gear:0') {
    // 장착 — 가운데 무인 · 양옆 다섯 칸씩 · 칸을 누르면 아래에 자세히
    // gr- 칸: 등급 빛 테두리 · +강화(오른쪽 위) · ★성혼(왼쪽 아래) · ▲ 가방에 더 좋은 것 / 가운데: 큰 전투력 · 공격 · 체력 · 방어 · 평균 등급 빛
    const G = g.S.gear, L = g.S.hero.lv, wrap = document.createElement('div'); wrap.className = 'eqwrap';
    gqNewTake();   // v631 저절로 낀 칸 → NEW
    const col = (list) => { const c = document.createElement('div'); c.className = 'eqcol'; for (const sl of list) c.append(eqCell(sl)); return c; };
    const mid = document.createElement('div'); mid.className = 'eqmid';
    const cvs = document.createElement('canvas'); cvs.width = 240; cvs.height = 300; mid.append(cvs);
    const worn = SLOTS.map((s) => G.eq[s]).filter(Boolean), avgG = worn.length ? Math.round(worn.reduce((a, x) => a + x.g, 0) / worn.length) : 0;
    const pw = document.createElement('div'); pw.className = 'eqpw gr-pw'; pw.style.setProperty('--gc', GX_COL[avgG]);
    pw.innerHTML = `<span class="gr-pwl">전투력</span><b class="gr-pwn">${pwN(g.power())}</b><span class="gr-brk"><i>공격 ${unit(st.atk || 0)}</i><i>체력 ${unit(st.hp || 0)}</i><i>방어 ${unit(st.def || 0)}</i></span><small>${JOBS[g.S.hero.job].name} · Lv.${L} · 평균 <em class="g${avgG}t">${GRADES[avgG]}품</em></small>`;
    mid.append(pw);
    wrap.append(col(SLOTS.slice(0, 5)), mid, col(SLOTS.slice(5)));
    const c0 = card('끼고 있는 것', `전투력 ${pwN(g.power())}`); c0(wrap);
    const nb = SLOTS.filter((s) => bestFor(s)).length;
    const cB = card('갈아 끼우기', nb ? `더 좋은 것 ${nb}칸` : '');   // v785 넓으면 오른쪽 위 — 전엔 무인 아래라 휴대폰에서 스크롤해야 보였다
    cB(R('최고 장비 모두 끼기', nb ? `${nb}칸을 더 좋은 것으로 · ▲ 칸을 누르면 비교` : '모두 가장 좋은 것을 끼고 있어요', [['모두 끼기', act(() => { const p0 = g.power(), n = g.equipBest('best'); eqCand = null; if (n) setTimeout(() => toast(`${n}칸 바꿈 · 전투력 ${pwN(p0)} → ${pwN(g.power())}`), 0); return n > 0; }), !nb]], '裝'));
    gqNewCard(cB);   // v631 새로 낀 것(전 → 새 · 전투력) — 이 창을 떠나면 사라짐
    if (!ofWait()) add(outfitBar());   // v634 차림 · v821 Lv 24부터
    // v585 장비 창 무인 — 한 번만 그리면 머리 · 옷 그림이 아직 안 받아졌을 때 대신 그린 얼굴이 남았다(얼굴이 깨져 보임) → 창이 열려 있는 동안 계속 그린다(초당 20번) · 외형대로
    // 뒤 빛: 낀 장비 평균 등급 빛깔 · 천천히 숨 쉬듯(높은 등급일수록 조금 진하게)
    { let last = 0; const aura = GX_COL[avgG], aA = Math.round(34 + avgG * 12).toString(16).padStart(2, '0'); const paint = (ts) => {
        if (!cvs.isConnected || !open) return;   // 창을 닫거나 다른 칸으로 가면 멈춤
        if (ts - last > 50) { last = ts; const t = now() / 1000, x = cvs.getContext('2d'); x.clearRect(0, 0, 240, 300); x.save(); x.translate(0, 10); const rr = 128 + Math.sin(t * 1.6) * 8, gr = x.createRadialGradient(120, 190, 10, 120, 190, rr); gr.addColorStop(0, aura + aA); gr.addColorStop(0.55, aura + '22'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 240, 300); drawHero(x, 120, 270, g.S.hero.job, g.S.hero.lv, { t, scale: 2.2, eq: g.lookEq(), me: 1 }); x.restore(); }
        requestAnimationFrame(paint);
      }; requestAnimationFrame(paint); }
    const sl = eqSel && SLOTS.includes(eqSel) ? eqSel : null;
    if (sl) {
      const it = G.eq[sl], S2 = G.slots[sl], stt = it ? itemStats(it, S2, L) : {};
      const c1 = card(it ? `<span class="g${it.g}t">${GRADES[it.g]}품${it.up ? '上' : ''} ${SLOT_NAME[sl]}</span>` : `${SLOT_NAME[sl]} — 비어 있음`, `칸 강화 +${S2.enh} · 성혼 ★${S2.star}${S2.broken ? ' (파괴)' : ''}`);
      if (it) { const box = document.createElement('div'); box.className = 'eqst'; box.innerHTML = statTxt(stt).split(' · ').map((x) => `<span>${x}</span>`).join(''); c1(box); }
      c1(R('칸 강화', `+${S2.enh}`, [['강화', act(() => { const r = g.enhance(sl); if (r !== null) toast(r ? '강화 성공' : '강화 실패'); return r; })]], '强'));
      c1(R('칸 성혼', `★${S2.star}`, [['성혼', act(() => { const r = g.star(sl); if (r) toast({ ok: '성혼 성공', fail: '실패', down: '하락', break: '파괴!' }[r]); return r; }), !!S2.broken]], '魂'));
      if (it) c1(R('장착 해제', '가방으로', [['해제', act(() => { const r = unequip(G, sl); g.dirtyStats = true; eqCand = null; return r; })]], '解'));
      if (it) c1(rl2SubRow(it, R));   // v634 부옵션 뜻대로 굴리기
      const all = G.bag.filter((x) => x.slot === sl).sort((a2, b2) => gqDp(b2) - gqDp(a2)), cand = all.slice(0, 8);
      const pick = eqCand !== null ? all.find((x) => x.uid === eqCand) || null : null;
      if (pick && !cand.includes(pick)) cand.unshift(pick);
      if (cand.length) {
        const c2 = card('가방에서 고르기', `${SLOT_NAME[sl]} ${all.length}개 · 누르면 비교`);
        if (pick) c2(gearCmp(sl, it, pick, L));
        c2(invGrid(it ? [it, ...cand] : cand, it, L, { sel: pick?.uid, pick: (c) => { eqCand = eqCand === c.uid ? null : c.uid; paintWin(); if (eqCand !== null) requestAnimationFrame(() => document.querySelector('.gr-cmp')?.scrollIntoView({ block: 'nearest' })); } }));
      }
    } else B.append(note('칸을 누르면 옵션 · 강화 · 성혼 · 가방의 다른 장비를 볼 수 있어요. ▲ 칸은 가방에 더 좋은 것이 있어요.'));
  } else if (key === 'gear:1') {
    const GA = g.S.gacha;
    // 장비 뽑기 화면 — 위: 지금 뽑기 레벨에서 나오는 가장 높은 등급 장비 그림 · 이름 · 경험치 / 아래: 가진 것 · 등급 확률 · 천장 · 뽑기 셋
    const need = gachaExpNeed(GA.lv), wt = gachaWeights(GA.lv), pg = pityGrade(GA.lv), pt = GA.pity || 0, tix = W['ticket:gear'] || 0;
    const top = wt.reduce((m, x, i) => (x ? i : m), 0), sub = top > 0 && wt[top - 1] ? top - 1 : top;
    const c = document.createElement('div'); c.className = 'card gch'; c.style.setProperty('--gc', GX_COL[top]); B.append(c);
    const show = [['hat', sub], ['top', top], ['weapon', top], ['ring', top], ['cape', sub]];
    const hero = document.createElement('div'); hero.className = 'gch-hero';
    hero.innerHTML = `<div class="gch-show">${show.map(([sl, gr], i) => `<img class="${i === 2 ? 'mid' : i === 1 || i === 3 ? 'in' : ''}" src="${eqIcon(sl, { g: gr })}" alt="${GRADES[gr]}품 ${SLOT_NAME[sl]}" style="--gc:${GX_COL[gr]}">`).join('')}</div>`
      + `<h3>장비 뽑기 Lv ${GA.lv} <small>경험치 ${GA.exp}/${need} · 차면 바로 오름</small></h3>`
      + `<div class="bar"><div style="width:${Math.min(100, (GA.exp / need) * 100)}%"></div><span>${GA.exp} / ${need}</span></div>`;
    const body = document.createElement('div'); body.className = 'gch-body';
    body.innerHTML = `<div class="gch-stats"><span>뽑기권 <b>${tix}장</b></span><span>정예 대기 <b>${GA.eliteQ}마리</b></span></div>`
      + `<div class="gch-odds"><em>확률</em>${wt.map((x, i) => (x ? `<span class="g${i}t" style="--gc:${GX_COL[i]}"><b>${GRADES[i]}</b>${(x / 10).toFixed(1)}%</span>` : '')).join('')}<small>각 등급 안에서 上 25%</small></div>`
      + `<div class="gch-pity"><div class="gch-pl"><span>천장</span><b>${pt} / ${PITY_N}</b><small class="g${pg}t">${GRADES[pg]}품 이상 확정</small></div><div class="achbar"><i style="width:${Math.min(100, (pt / PITY_N) * 100)}%"></i></div></div>`;
    const tiles = document.createElement('div'); tiles.className = 'gch-tiles';
    const one = gachaCost(g.S.hero.lv, GA.lv);
    for (const n of [1, 10, 30]) {   // 뽑기권이 n장 있으면 뽑기권, 모자라면 은자(누르면 하는 일은 그대로)
      const r = rowEl(`${n}번 뽑기`, tix >= n ? `뽑기권 ${n}장` : costTxt(one.map((x) => ({ k: x.k, n: Math.floor(x.n * n) }))), [['뽑기', () => { const need = tix >= n ? 0 : Math.floor((one.find((x) => x.k === 'gold')?.n || 0) * n); if (!goldShort(need)) act(() => gearPull(n))(); }]]);
      r.classList.add('gch-tile'); if (n === 10) r.classList.add('main');
      const btn = r.querySelector('.btn'); if (n !== 10) btn.classList.remove('primary');
      r.onclick = (e) => { if (!e.target.closest('.btn')) btn.click(); };   // 칸 어디를 눌러도 뽑기
      tiles.append(r);
    }
    body.append(tiles, note(`뽑기권은 새 칸을 깰 때 · 사냥 ${g.huntEvery()}마리마다(지금 ${g.S.htx || 0}) 들어와요 · 10번 뽑으면 사냥터에 정예 한 마리`));
    c.append(hero, body); fitNums(tiles, '.desc', 9);   // v832 「은자 45만 2760」이 좁은 칸에서 두 줄로 꺾이지 않게
  } else if (key === 'gear:2') {
    // v528 가진 재료를 맨 위에 · 칸마다 다음 강화로 무엇이 얼마나 오르는지 · 누르면 강화 창
    const L = g.S.hero.lv, G = g.S.gear;
    // v626 en- 재료 칩 셋(그림) · 「모두 강화」 줄 · 칸 카드 격자(장비 그림 · +강화 · ★ · 다음 강화 확률 · 비용 · 파괴 표시)
    const c0 = card('재료', '강화 = 은자 + 강화석 · 성혼 = 은자 · 누르면 얻는 곳');
    const mats = document.createElement('div'); mats.className = 'en-mats gq4';   // v631 재료 넷 · 누르면 재료 창(얻는 곳 · 가기)
    mats.innerHTML = Object.entries(MATS).map(([k, M]) => `<button class="en-mat gq-mat" data-gqmat="${k}"><img src="art/s2/ui/${M.icon}.webp" alt=""><span>${M.name}</span><b>${gqAmt(k, W[k] || 0)}</b></button>`).join('');
    c0(mats); fitNums(mats, '.en-mat > b', 13);   // v832
    c0(note('재료를 누르면 어디서 얻는지 나와요.'));
    // v543 모두 강화 — 낮은 칸부터 고르게 · 재료가 되는 만큼 · 결과 창(칸마다 전 → 후 · 성공/실패 · 쓴 재료 · 전투력)
    const lo = SLOTS.reduce((a, b) => (G.slots[b].enh < G.slots[a].enh ? b : a)), loE = G.slots[lo].enh, loMax = loE >= enhMax(L), loCost = loMax ? [] : enhCost(loE, L);
    // v772 강화석만 모자라고 가방에 안 쓰는 장비가 있으면 — 몇 개를 분해하면 얼마인지 알려 주고 가방으로(새 무인은 뽑기 150번 뒤 장비가 140개인데 강화석 0개라 「강화 3번」 앞에서 막혔다)
    const dsJ = !loMax && !have(loCost) && have(loCost.filter((c) => c.k === 'gold')) && G.bag.length ? g.gearJunk(bagJunkG, gqDp) : [], dsN = dsJ.reduce((a, it) => a + dismantleYield(it.g).reduce((x, c) => x + (c.k === 'item:stone' ? c.n : 0), 0), 0);
    const ra = R('모두 강화', loMax ? (loE >= ENH_MAX && L < ENH_TR_LV ? `모든 칸 +${loE} — 초월 강화(+21~+30)는 Lv ${ENH_TR_LV}부터` : `모든 칸 강화 끝(+${loE})`) : have(loCost) ? `가장 낮은 칸부터 고르게 · 재료가 되는 만큼<br>다음: ${SLOT_NAME[lo]} +${G.slots[lo].enh} — ${costTxt(loCost)}` : `재료가 모자라요 — ${SLOT_NAME[lo]} +${G.slots[lo].enh}에 ${costTxt(loCost)}${dsN ? `<br>가방의 안 쓰는 장비 ${dsJ.length}개를 분해하면 강화석 +${unit(dsN)}` : ''}`,
      dsN ? [['분해하러', () => { play('click'); openKey('gear:3'); }]] : [['모두 강화', act(() => { const r = g.enhanceAll(); if (r) enhAllPop(r); return r; }), loMax || !have(loCost)]], '鍊');
    ra.classList.add('en-all'); c0(ra);
    // v651 복구 주문서 — 파괴된 칸 모두 복구 · 남는 것은 강화석으로(RESTORE_TRADE.keep장은 남김)
    { const nR = W['item:restore'] || 0, nB = SLOTS.filter((s) => G.slots[s].broken).length, tn = g.restoreTradeN();
      const rr = R('복구 주문서', `가진 ${nR}장${nB ? ` · 파괴된 칸 ${nB}개` : ''} · ★${STAR_SCROLL.from}부터 성혼 보호에 써요 · ${RESTORE_TRADE.keep}장 넘는 것은 1장에 강화석 ${RESTORE_TRADE.stones}${tn ? `(지금 ${tn}장 → ${tn * RESTORE_TRADE.stones})` : ''}`, [
        ...(nB ? [['모두 복구', act(() => { const r = g.restoreAll(); if (r.length) { play('clear'); toast(`복구 ${r.length}칸 — ${r.map((x) => `${SLOT_NAME[x.slot]} ★${x.to}`).join(' · ')}`); } return r.length || null; }), !nR]] : []),
        ['강화석으로', act(() => { const r = g.restoreTrade(); if (r) { play('coin'); toast(`복구 주문서 ${r.n}장 → 강화석 ${r.stones}`); } return r; }), !tn]], 'i:reset:復');
      rr.classList.add('en-rst'); c0(rr); }
    const c = card('칸 강화 · 성혼', '칸에 붙는다 — 장비를 바꿔도 남음 · 누르면 강화 창');
    const grid = document.createElement('div'); grid.className = 'en-grid'; c(grid);
    for (const sl of SLOTS) {
      const S2 = G.slots[sl], it = G.eq[sl], eMax = S2.enh >= enhMax(L);
      const cost = eMax ? [] : enhCost(S2.enh, L), can = cost.length && have(cost);
      const d = document.createElement('div'); d.className = `en-card${it ? ` g${it.g}` : ' empty'}${can ? ' can' : ''}${S2.broken ? ' en-brk' : ''}`; d.dataset.slot = sl;
      if (it) d.style.setProperty('--gc', GX_COL[it.g]);
      d.innerHTML = `<div class="en-ic"><img src="${eqIcon(sl, it)}" alt="${SLOT_NAME[sl]}">${S2.broken ? '<i class="en-bk">파괴</i>' : ''}</div>
        <span class="en-nm">${SLOT_NAME[sl]}${it ? ` <small class="g${it.g}t">${GRADES[it.g]}품${it.up ? '上' : ''}</small>` : ' <small>비어 있음</small>'}</span><b class="en-lv">+${S2.enh}</b>
        <div class="en-st">${S2.broken ? `<span class="en-bkt">★${S2.broken} 파괴</span>` : starPips(S2.star)}</div>
        <div class="en-nx">${S2.broken ? '<span class="en-bkt">복구 주문서로 되살릴 수 있어요</span>' : ''}${eMax ? `<span>${S2.enh >= ENH_MAX && L < ENH_TR_LV ? `+20 · 초월 강화는 Lv ${ENH_TR_LV}부터` : `강화 끝(+${S2.enh})`}</span>` : `<span>${S2.enh >= ENH_MAX ? '초월 ' : ''}+${S2.enh + 1} · 성공 <b>${pctTxt(enhOk(S2.enh))}</b></span><span>${costTxt(cost)}</span>`}</div>`;
      const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = '열기'; b.onclick = () => { play('click'); enhPop(sl); }; d.append(b);
      d.onclick = (e) => { if (e.target.closest('button')) return; play('click'); enhPop(sl); };
      grid.append(d);
    }
  } else if (key === 'gear:3') {
    const G = g.S.gear, L = g.S.hero.lv;
    bagMark(G);
    const c0 = card(`가방 ${G.bag.length}개`, `누르면 비교 · 장착 · 잠금 · 분해<span class="bag-lg"> · ▲▼ 끼면 종합(전투력 × 보스 피해) 차이</span>${bagNew.size ? ` · <span class="gr-newtx">NEW ${bagNew.size}</span>` : ''}`);
    const rows = document.createElement('div'); rows.className = 'gr-rows';   // 넓으면 두 줄 나란히 · v852 목록 아래로(전엔 이 두 줄과 고르는 줄 셋이 첫 화면을 다 채워 물건이 하나도 안 보였다)
    rows.append(R('자동 분해', G.autoDis < 0 ? `끔 · 가방이 ${BAG.max}개를 넘을 때만 안 쓰는 낮은 것부터` : `${GRADES[G.autoDis]}품 이하는 주우면 바로 분해`, [['바꾸기', act(() => { G.autoDis = G.autoDis >= 3 ? -1 : G.autoDis + 1; return true; })]], '分'));
    { const sh = W['item:shard'] || 0;
      rows.append(R(`뽑기 조각 ${sh}개`, sh < SHARD_PER_TICKET ? `${SHARD_PER_TICKET}개마다 장비 뽑기권 1장 · ${SHARD_PER_TICKET - sh}개 더(분해하면 모여요)` : `${SHARD_PER_TICKET}개마다 장비 뽑기권 1장 · 지금 ${Math.floor(sh / SHARD_PER_TICKET)}장`, [['뽑기권으로', act(() => { const r = g.shardExchange(); if (r) setTimeout(() => toast(`장비 뽑기권 +${r.tickets} · 조각 ${r.left}개 남음`), 0); return !!r; }), sh < SHARD_PER_TICKET]], '片')); }
    // v521 부위 고르기 · 정렬(gr- 칩 셋: 등급순 · 부위순 · 새로 얻은 순) · 일괄 분해(아래 붙은 띠)
    if (bagF !== 'all' && !G.bag.some((x) => x.slot === bagF)) bagF = 'all';   // v717 고른 부위의 마지막 것을 분해하면 칩은 사라지는데 거르기는 남아 「가방이 비었어요」로 보였다
    const chips = document.createElement('div'); chips.className = 'chip-row bagf bag1';
    for (const [k, nm] of [['all', '전부'], ...SLOTS.map((s) => [s, SLOT_NAME[s]])]) { const n = k === 'all' ? G.bag.length : G.bag.filter((x) => x.slot === k).length; if (k !== 'all' && !n) continue; const b = document.createElement('button'); b.className = `chip${bagF === k ? ' on' : ''}`; b.textContent = `${nm} ${n}`; b.onclick = () => { play('click'); bagF = k; paintWin(); }; chips.append(b); }
    if (!['g', 's', 'n', 'd'].includes(bagSort)) bagSort = 'g';
    const sorts = document.createElement('span'); sorts.className = 'gr-sort'; sorts.innerHTML = '<span class="gr-sortl">정렬</span>';   // v852 옵션 줄 맨 앞
    for (const [k, nm] of [['g', '등급순'], ['d', '좋은 순'], ['s', '부위순'], ['n', '새로 얻은 순']]) { const b = document.createElement('button'); b.className = `chip gr-so${bagSort === k ? ' on' : ''}`; b.textContent = nm; b.onclick = () => { play('click'); bagSort = k; paintWin(); }; sorts.append(b); }
    const pick = G.bag.length > 1 || bagF !== 'all' || !!bagOpt || !!G.keepSub?.length; if (pick && G.bag.length) c0(chips);   // v717 빈 가방엔 고를 것도 없다 · v852 하나뿐일 때도
    // v641 옵션 거르기 — 가방에 있는 부옵션마다 칩 · 고르면 그 옵션 붙은 것만 · 「분해 안 함」을 켜면 자동 · 일괄 분해에서 빠진다
    { const has = (k) => G.bag.filter((x) => (bagF === 'all' || x.slot === bagF) && x.subs?.some((s) => s.k === k)).length, keep = G.keepSub || [];
      if (bagOpt && !SUBN[bagOpt]) bagOpt = '';
      const oc = document.createElement('div'); oc.className = 'chip-row bagf bago bag1'; oc.innerHTML = '<span class="gr-sortl">옵션</span>'; if (G.bag.length) oc.prepend(sorts);
      for (const [k, nm] of [['', '전부'], ...Object.entries(SUBN)]) { const n = k ? has(k) : 0; if (k && !n && bagOpt !== k && !keep.includes(k)) continue; const b = document.createElement('button'); b.className = `chip${bagOpt === k ? ' on' : ''}${keep.includes(k) ? ' keep' : ''}`; b.dataset.opt = k; b.textContent = k ? `${nm} ${n}` : nm; b.onclick = () => { play('click'); bagOpt = k; paintWin(); }; oc.append(b); }
      if (bagOpt) { const on = keep.includes(bagOpt), b = document.createElement('button'); b.className = `chip bago-keep${on ? ' on' : ''}`; b.textContent = on ? '분해 안 함 ✓' : '분해 안 함'; b.title = '이 옵션이 붙은 장비는 자동 분해 · 일괄 분해에서 빼요'; b.onclick = act(() => { const r = g.gearKeepSub(bagOpt); toast(r ? `${SUBN[bagOpt]} 옵션 장비는 분해하지 않아요` : `${SUBN[bagOpt]} 옵션 지키기 끔`); return true; }); (oc.querySelector(`.chip[data-opt="${bagOpt}"]`) || oc.lastElementChild).after(b); }
      if (pick) c0(oc);
      requestAnimationFrame(() => { for (const [r, q] of [[chips, '.chip.on'], [oc, bagOpt ? '.chip.on[data-opt]' : '']]) { const e = q && r.querySelector(q); if (e && r.scrollWidth > r.clientWidth + 2) r.scrollLeft = Math.max(0, e.offsetLeft - r.offsetLeft - (r.clientWidth - e.offsetWidth) / 2); } }); }   // 고른 칩이 줄 밖에 있지 않게
    const list = G.bag.filter((x) => (bagF === 'all' || x.slot === bagF) && (!bagOpt || x.subs?.some((s) => s.k === bagOpt))).sort(bagSort === 'n' ? (a2, b2) => (bagNew.has(b2.uid) - bagNew.has(a2.uid)) || b2.uid - a2.uid : bagSort === 's' ? (a2, b2) => SLOTS.indexOf(a2.slot) - SLOTS.indexOf(b2.slot) || b2.g - a2.g : bagSort === 'd' ? (a2, b2) => gqDp(b2) - gqDp(a2) || b2.g - a2.g : (a2, b2) => b2.g - a2.g || gqDp(b2) - gqDp(a2));
    const eqT = bagF !== 'all' && G.eq[bagF] ? [G.eq[bagF]] : [];   // v631 부위를 고르면 낀 것도 맨 앞에(「장착 중」)
    if (list.length) { c0(invGrid([...eqT, ...list.slice(0, bagMore ? 400 : 60)], null, L, { nw: bagNew })); if (list.length > 60 && !bagMore) c0(R(`${list.length - 60}개 더 있어요`, '', [['전부 보기', () => { play('click'); bagMore = true; paintWin(); }]], '…')); }
    else c0(note(G.bag.length ? '고른 옵션이 붙은 장비가 없어요. 옵션 「전부」를 누르면 다 보여요.' : '가방이 비었어요. 뽑기에서 더 좋은 것은 바로 껴요.'));
    c0(rows);
    // 일괄 분해 띠 — 창 아래에 붙어 있다: 몇 개 · 강화석 · 조각을 먼저 보여 주고, 「분해」 → 한 번 더 묻고 → 분해
    const junk = g.gearJunk(bagJunkG, gqDp);   // v644 칸 배지와 같은 셈을 나눠 씀(장비마다 한 번)
    const yld = {}; for (const it of junk) for (const c of dismantleYield(it.g)) yld[c.k] = (yld[c.k] || 0) + c.n;
    const sum = `${junk.length}개 · <span class="gq-ml" data-gqmat="item:stone">강화석 +${unit(yld['item:stone'] || 0)}</span> · <span class="gq-ml" data-gqmat="item:shard">조각 +${unit(yld['item:shard'] || 0)}</span>`;
    if (!junk.length) bagAsk = false;
    const bar = document.createElement('div'); bar.className = `gr-dis${bagAsk ? ' ask' : ''}`;
    bar.innerHTML = `<div class="gr-dis-t"><b>${bagAsk ? '정말 분해할까요?' : '일괄 분해'}</b><small>${junk.length ? `${bagAsk ? '' : `낀 것보다 나쁜 ${GRADES[bagJunkG]}품 이하(잠금 빼고) · `}${sum}` : `낀 것보다 나쁜 장비가 없어요(${GRADES[bagJunkG]}품 이하)`}</small></div>`
      + (bagAsk ? '<button class="btn gr-dis-no">취소</button><button class="btn primary gr-dis-ok">분해</button>'
        : `<button class="btn gr-dis-g" aria-label="분해할 등급 바꾸기">${GRADES[bagJunkG]}품↓</button><button class="btn primary gr-dis-go" ${junk.length ? '' : 'disabled'}>분해</button>`);
    if (!list.length && !junk.length && bagF === 'all' && !bagOpt) bar.classList.add('hidden');   // v713 빈 가방 — 할 일이 없는데 목록 아래를 덮었다
    const on = (s, f) => { const e = bar.querySelector(s); if (e) e.onclick = f; };
    on('.gr-dis-g', () => { play('click'); bagJunkG = (bagJunkG + 1) % 7; paintWin(); });
    on('.gr-dis-go', () => { play('click'); bagAsk = true; paintWin(); });
    on('.gr-dis-no', () => { play('click'); bagAsk = false; paintWin(); });
    on('.gr-dis-ok', act(() => { bagAsk = false; const r = dismantleMany(G, junk.map((x) => x.uid), W); if (r.n) setTimeout(() => toast(`${r.n}개 분해 · 강화석 +${r.out['item:stone'] || 0} · 뽑기 조각 +${r.out['item:shard'] || 0}`), 0); return r.n > 0; }));
    add(bar);
  } else if (key === 'grow:0' || key === 'grow:1' || key === 'grow:2') {
    const sys = COLLECTS[+key.slice(5)], C = g.S.colls[sys], D = COLLECT[sys];
    // v558 병기 · 동료 · 영물 뽑기도 카드 뒤집기(높은 등급은 두근 · 번쩍) — 처음 얻은 것은 「새로」
    const pullFx = (n) => { const lack = n - (g.S.wallet[`ticket:${sys}`] || 0); if (lack > 0) { toast(`${D.name} 뽑기권이 ${lack}장 모자라요`); return; }   // v707 전엔 눌러도 아무 말이 없었다
      const before = new Set(Object.keys(C.own)); const r = g.pullCollect(sys, n); if (r) showGacha({ items: r, got: [] }, { title: `${D.name} 뽑기`, again: act(() => pullFx(n)), can: () => (g.S.wallet[`ticket:${sys}`] || 0) >= n, fresh: (it) => !before.has(String(it.k)), done: (b) => `가장 좋은 것: ${GRADES[b]} · 새로 ${new Set(r.filter((x) => !before.has(String(x.k))).map((x) => x.k)).size}종`, face: (it) => `<img class="gx-coll" src="art/s2/coll/${sys}-${it.k}.webp" alt=""><b class="g${it.g}t">${GRADES[it.g]}</b><small>${esc(collName(sys, it.k))}</small>${before.has(String(it.k)) ? '' : '<i>새로</i>'}` }); return r; };
    // v6xx 뽑기 깃발(cg-) — 맨 위 등급 그림 셋(0~2번) · 뽑기권 · 모음 효과 합 · 천장 막대 · 등급 확률 · 1번 / 10번 칸(칸 어디를 눌러도 뽑기)
    const tix = W[`ticket:${sys}`] || 0, TOP = PULL_P.length - 1, show = [1, 0, 2].map((k) => [k, kindGrade(sys, k)]);
    const ownSum = Object.entries(C.own).reduce((a, [k, o]) => a + D.own[kindGrade(sys, +k)] * (1 + (o.awk * AWAKE_STEP_P) / 1000), 0) * clMul(C);   // 자세히 창 「보유」 값의 합
    const c0 = document.createElement('div'); c0.className = 'card cg'; c0.style.setProperty('--gc', GCOL[kindGrade(sys, 0)]); B.append(c0);
    c0.innerHTML = `<div class="cg-hero"><div class="cg-show">${show.map(([k, gr]) => `<img class="${k ? 's' : 'm'}" src="art/s2/coll/${sys}-${k}.webp" alt="${GRADES[gr]}품 ${esc(collName(sys, k))}" decoding="async" style="--gc:${GCOL[gr]}">`).join('')}</div>`
      + `<div class="cg-head"><h3>${D.name} 뽑기</h3><span class="cg-tix">뽑기권 <b>${tix}장</b></span></div></div>`
      + `<p class="cg-sum">모음 효과 합 <b>${CL_STAT[D.ownStat]} +${clPm(ownSum)}</b></p>`
      + `<div class="cg-pity"><div class="cg-pl"><span>천장</span><b>${C.pity} / ${PULL_PITY}</b><small class="g${TOP}t">${GRADES[TOP]}품 확정</small></div><div class="achbar"><i style="width:${Math.min(100, (C.pity / PULL_PITY) * 100)}%"></i></div></div>`
      + `<div class="cg-odds"><em>확률</em>${PULL_P.map((x, i) => `<span class="g${i}t" style="--gc:${GCOL[i]}"><b>${GRADES[i]}</b>${+(x / 10).toFixed(1)}%</span>`).join('')}</div>`
      + `<p class="note cg-new">${D.kinds - Object.keys(C.own).length <= COLLECT_LAST && Object.keys(C.own).length < D.kinds ? '마지막 몇 개 — 같은 등급에서는 아직 없는 것이 먼저 나와요' : `남은 것이 ${COLLECT_LAST}개 이하가 되면 같은 등급에서 없는 것이 먼저 나와요`}</p>`;   // v652
    const tiles = document.createElement('div'); tiles.className = 'cg-tiles';
    for (const n of [1, 10]) {   // 누르면 하는 일 · 단추 글은 그대로(1번 · 10번) — 뽑기권이 모자라면 장 수만 붉게
      const r = rowEl(`뽑기권 ${n}장`, n >= 10 ? `${GRADES[PULL_TEN_FLOOR]}품 이상 하나` : '', [[`${n}번`, act(() => pullFx(n))]]);
      r.classList.add('cg-tile'); if (n === 10) r.classList.add('main'); if (tix < n) r.classList.add('short');
      const btn = r.querySelector('.btn'); if (n !== 10) btn.classList.remove('primary');
      r.onclick = (e) => { if (!e.target.closest('.btn')) btn.click(); };
      tiles.append(r);
    }
    c0.append(tiles);
    // v603 모음 격자 — 가진 것은 등급 빛깔로, 아직 없는 것도 흐리게 다 보인다(무엇을 모으는지 · 얼마나 모았는지)
    const nOwn = Object.keys(C.own).length;
    const c1 = card(`${D.name} 모음 ${nOwn}/${D.kinds}`, `장착 ${C.eq.filter((x) => x !== null && x !== undefined).length}/${C.eq.length}`);
    const bar = document.createElement('div'); bar.className = 'coll-bar'; bar.innerHTML = `<i style="width:${Math.round((nOwn / D.kinds) * 100)}%"></i>`; c1(bar);
    if (nOwn) c1(trStrip(sys));   // v635 장착 칸 · 추천 자동 / 직접 고름
    const grid = document.createElement('div'); grid.className = 'coll-grid';
    // v854 낀 것 → 가진 것 → 아직 없는 것(저마다 높은 등급부터) — 전엔 번호 차례라 못 얻은 보품 그림자가 맨 앞줄을 채우고 내 것은 아래로 밀렸다
    const rank = (k) => (C.eq.includes(k) ? 0 : C.own[k] ? 1 : 2), order = [...Array(D.kinds).keys()].sort((a, b) => rank(a) - rank(b) || a - b);
    for (const [i, k] of order.entries()) {
      if (nOwn && rank(k) === 2 && rank(order[i - 1]) < 2) { const sp = document.createElement('p'); sp.className = 'coll-sep'; sp.textContent = `아직 없는 것 ${D.kinds - nOwn}`; grid.append(sp); }
      const o = C.own[k], gr = kindGrade(sys, k), t2 = document.createElement('div'); t2.className = `coll-tile${o ? '' : ' no'}${C.eq.includes(k) ? ' on' : ''}`; t2.dataset.k = k; t2.style.setProperty('--gc', GCOL[gr]);
      t2.innerHTML = `<img src="art/s2/coll/${sys}-${k}.webp" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement('em'),{textContent:'${o ? collGly(sys, k) : '?'}'}))"><b>${esc(collName(sys, k))}</b><small>${GRADES[gr]}품${o ? ` · Lv ${o.lv || 1}${o.awk ? ` · 각성 ${o.awk}` : ''}` : ''}</small><i class="tr-t">${trShort(sys, k, o ? traitVal(C, k, 0) : trBase(sys, k))}</i>${C.eq.includes(k) ? '<u>장착</u>' : ''}`;
      t2.tabIndex = 0; t2.setAttribute('role', 'button'); t2.onclick = () => { play('click'); collPop(sys, k); }; t2.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); t2.click(); } };   // v620 누르면 자세히
      grid.append(t2);
    }
    c1(grid);
    if (sys === 'relic') {   // v639 영물 공명 — 같은 무리 셋을 함께 끼면 켜진다
      const on = new Set(resoActive(C).map((x) => x.id)), RS = { bossDmg: '두목 피해', skillP: '무공 피해', critDmg: '치명 피해', goldP: '은자', expP: '경험치', crit: '치명 확률', mobDmg: '몹 피해' };
      const cr = card('영물 공명', on.size ? `켜짐 — ${RESO.filter((x) => on.has(x.id)).map((x) => x.name).join(' · ')}` : `같은 무리 ${RESO_NEED}마리를 함께 끼면 켜져요`);
      const rg = document.createElement('div'); rg.className = 'rs-grid';
      for (const X of RESO) {
        const have = X.ks.filter((k) => C.own[k]).length, eqn = X.ks.filter((k) => C.eq.includes(k)).length, isOn = on.has(X.id), can = have >= RESO_NEED && !isOn;
        const d = document.createElement('div'); d.className = `rs-card${isOn ? ' on' : ''}${have ? '' : ' no'}`; d.dataset.id = X.id;
        d.innerHTML = `<div class="rs-h"><b>${X.name}</b><em>${Object.entries(X.stats).map(([k, v]) => `${RS[k]} +${v / 10}%${k === 'crit' ? 'p' : ''}`).join(' · ')}</em></div>`
          + `<div class="rs-m">${X.ks.map((k) => `<span class="${C.eq.includes(k) ? 'eq' : C.own[k] ? 'own' : ''}" style="--gc:${GCOL[kindGrade(sys, k)]}"><img src="art/s2/coll/${sys}-${k}.webp" alt="" loading="lazy"><i>${esc(collName(sys, k))}</i></span>`).join('')}</div>`
          + `<div class="rs-f"><small>${isOn ? '공명 켜짐' : `낀 것 ${eqn}/${RESO_NEED} · 가진 것 ${have}/${X.ks.length}${X.ks.length > RESO_NEED ? ` (아무 ${RESO_NEED})` : ''}`}</small>${can ? '<button class="btn rs-go">이 무리로 끼기</button>' : ''}</div>`;
        const b = d.querySelector('.rs-go'); if (b) b.onclick = act(() => { const r = g.resoEquip(X.id); if (r) toast(`${X.name} 공명 — 직접 고름으로 바뀌었어요`); return r; });
        rg.append(d);
      }
      cr(rg);
    }
    if (!nOwn) c1(note('아직 모은 것이 없어요 — 왼쪽 뽑기로 모아요. 가지기만 해도 효과가 붙고, 좋은 것은 저절로 낍니다.'));
  } else if (key === 'grow:3') {
    // 경지 — 둥근 돌파 눈금(모은 은자 / 다음 값) · 가운데 큰 경지 · 한 단계마다 오르는 값 · 10레벨마다 표(심법 줄 1~3) · 올리면 금빛 물결
    // v828 올리기 단추를 값 바로 아래로(카드 맨 아래 줄에 있어 작은 화면에서는 창 아래로 밀려 안 보였다) · 꾹 누르면 이어서 · 「되는 만큼」
    //   값은 rlFill 하나가 채운다 — 창을 그릴 때 한 번, 꾹 누르는 동안은 오를 때마다(단추는 그대로 두고 값만)
    const low = opt.gfx === 'low', pc = (v) => `${(v / 10).toFixed(1).replace(/\.0$/, '')}%`;
    const c = card(`경지 ${g.S.realm.lv}`, '계정 공용 · 공격 · 체력');
    const gz = document.createElement('div'), ms = document.createElement('div'); ms.className = 'rl-ms';
    gz.innerHTML = `<div class="rl-gauge" role="img"></div><div class="rl-side"><div class="rl-cost"></div><div class="rl-act"><button class="btn primary rl-up">올리기</button><button class="btn rl-max">되는 만큼</button></div><small class="rl-hint"></small>`
      + `<div class="rl-gain"><span>한 단계마다</span><b>공격 +${pc(REALM_ATK_P)}</b><b>체력 +${pc(REALM_HP_P)}</b></div><div class="rl-tot"></div></div>`;
    c(gz, ms);
    const rq = (s) => gz.querySelector(s), bUp = rq('.rl-up'), bMax = rq('.rl-max'), h3 = gz.parentNode.querySelector('h3');
    const rlCost = () => realmCost(g.S.realm.lv, goldPerMob(g.S.hero.lv))[0].n;
    const rlFill = () => {
      const lv = g.S.realm.lv, mx = lv >= REALM_MAX, cost = mx ? 0 : rlCost(), gold = g.S.wallet.gold || 0, fill = mx ? 1 : Math.min(1, gold / Math.max(1, cost)), af = g.realmAfford();
      const burst = !low && performance.now() - rlBurst < 900; rlBurst = 0;
      gz.className = `rl-realm${low ? ' rl-low' : ''}${fill >= 1 && !mx ? ' rl-ready' : ''}`;
      const ga = rq('.rl-gauge'); ga.className = `rl-gauge${burst ? ' rl-burst' : ''}`; ga.style.setProperty('--p', `${(fill * 100).toFixed(1)}%`); ga.setAttribute('aria-label', `경지 ${lv} · 다음까지 은자 ${Math.round(fill * 100)}%`);
      ga.innerHTML = `<div class="rl-core"><small>경지</small><b class="rl-lv">${lv}</b><em>${mx ? '끝' : `/ ${REALM_MAX}`}</em></div>${burst ? '<i class="rl-ripple"></i><i class="rl-ripple rl-r2"></i>' : ''}`;
      rq('.rl-cost').innerHTML = mx ? '<span>끝까지 올랐어요</span>' : `<small>다음 경지 값</small><span><i class="coin s"></i><b>${unit(cost)}</b></span><small class="rl-have">가진 은자 ${unit(gold)} · ${Math.round(fill * 100)}%${gold < cost ? ` · 사냥 ${huntFor(cost - gold)} 몫 더` : ''}</small>`;
      rq('.rl-act').hidden = mx; bUp.disabled = mx; bMax.disabled = af.n < 2; bMax.innerHTML = af.n >= 2 ? `되는 만큼 <b>+${af.n}</b>` : '되는 만큼';
      rq('.rl-hint').textContent = mx ? '' : af.n >= 2 ? `+${af.n}단계 = 은자 ${unit(af.gold)} · 꾹 누르면 이어서` : '값을 내면 바로 올라요';
      rq('.rl-tot').textContent = `지금 공격 +${pc(lv * REALM_ATK_P)} · 체력 +${pc(lv * REALM_HP_P)}`;
      h3.firstChild.textContent = `경지 ${lv} `;
      let mk = '';
      for (let m = lv >= 100 ? 110 : 10; m <= (lv >= 100 ? REALM_MAX : 100); m += 10) {   // v664 100 뒤는 110~150 눈금
        const hl = m <= 30; mk += `<span class="rl-mk${lv >= m ? ' on' : ''}${hl ? ' rl-heart' : ''}" title="${hl ? `경지 ${m} — 심법 줄 ${m / 10}칸 열림` : `경지 ${m}`}"><b>${m}</b>${hl ? `<small>심법 ${m / 10}</small>` : ''}</span>`; }
      ms.innerHTML = mk;
    };
    rlFill();
    bUp.onclick = () => { if (holdUsed()) return; if (!goldShort(rlCost())) act(() => { const ok = g.realmUp(); if (ok) rlBurst = performance.now(); return ok; })(); };
    holdable(bUp, () => {   // 꾹 누르는 동안 — 한 단계씩, 이 카드와 은자 수만 고친다
      if (!g.realmUp()) return false;
      rlBurst = performance.now(); rlFill();
      const hb = $('panel-head').querySelector('.res-row .cur-pill b'); if (hb) hb.textContent = unit(g.S.wallet.gold);
      paintHud(); return true;
    }, () => { save(); paintWin(); paintHud(); });
    bMax.onclick = act(() => { const n = g.realmUpMax(); if (n) { rlBurst = performance.now(); toast(`경지 +${n}`); } return n > 0; });
    rl2Heart(card, R);   // v634 심법 줄 · 뜻대로 굴리기
  } else if (key === 'grow:4') {
    // 강호행 — 굽은 길 위 단계 칸(연 칸 · 이긴 칸 · 지금 두목 빛남 · 잠김) · 다음 두목(Lv = 엔진 셈) · 열기 값과 얻는 것
    const J = g.S.journey, low = opt.gfx === 'low', bossLv = journeyBossLv(J.cleared), endF = J.cleared >= JOURNEY_MAX, endJ = J.step >= JOURNEY_MAX, oc = endJ ? 0 : journeyCost(J.step)[0].n;
    const c = card(`강호행 ${J.step}단계`, `이긴 두목 ${J.cleared}`);
    const N = 7, from = Math.max(0, Math.min(JOURNEY_MAX - N, J.cleared - 2)), pts = [];
    const path = document.createElement('div'); path.className = `rl-path${low ? ' rl-low' : ''}`;
    let nodes = '';
    for (let i = 0; i < N; i++) {
      const n = from + i + 1, x = 7 + i * (86 / (N - 1)), y = 50 + (i % 2 ? -22 : 22); pts.push(`${x},${y}`);
      const stt = n <= J.step ? 'done' : n <= J.cleared ? 'won' : n === J.cleared + 1 ? 'cur' : 'lock';
      nodes += `<span class="rl-node rl-${stt}" data-n="${n}" style="left:${x}%;top:${y}%"><b>${n}</b></span>`;
    }
    path.innerHTML = `<svg class="rl-road" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts.join(' ')}"/></svg>${nodes}`;
    c(path);
    const bs = document.createElement('div'); bs.className = 'rl-boss';
    bs.innerHTML = `<img src="art/s2/chb/chb${(J.cleared % (CHBOSS.length - 1)) + 1}.webp" alt="${J.cleared + 1}단계 두목" loading="lazy" decoding="async" onerror="this.remove()"><div class="rl-binfo"><small>다음 두목</small><b>${endF ? `${JOURNEY_MAX}단계 모두 이김` : `${J.cleared + 1}단계 두목`}</b><span class="rl-blv">${endF ? '끝' : `Lv ${bossLv}`}</span><small>내 Lv ${g.S.hero.lv} · 60초 안에</small></div>`
      + `<div class="rl-open"><small>단계 열기</small>${endJ ? '<span>끝까지 열었어요</span>' : `<span><i class="coin s"></i><b>${unit(oc)}</b></span><em>최종 피해③ +${(JOURNEY_STEP_P / 10).toFixed(1)}% · 축복 · 옵션 2줄</em>`}</div>`;
    c(bs);
    c(R(`${J.cleared + 1}단계 두목`, '이기면 다음 단계를 열 수 있음', [['도전', act(() => { const r = g.journeyFight(); toast(r.cleared ? '이겼다' : '졌다'); return r; }), endF]], '鬪'));
    if (opt.autoGrow && !endF) c(R('자동 성장', agHint(J.failPw, '열린 단계까지 알아서 두목에 도전해요'), [], '自'));   // v673
    c(R('다음 단계 열기', '최종 피해③ · 축복 · 옵션 2줄 — 바로 열림', [['열기', () => { if (!goldShort(oc)) act(() => g.journeyOpen())(); }, J.cleared <= J.step]], '開'));
    rl2Jour(card);   // v634 단계 옵션 줄 · 뜻대로 굴리기
  } else if (key === 'raid:0') {
    // v541 장 두목 토벌 — 깬 장 두목을 지금 칸 강함으로 다시(하루 2번 함께) · 빨리 깨면 별 · 별마다 처음 한 번 보상
    const left = g.raidLeft(), done = Object.keys(g.S.chb || {}).map(Number).filter((c) => CHBOSS[c]).sort((a, b) => b - a), Rd = g.S.raid || { star: {}, best: {} };
    const c0 = card('장 두목 토벌', `오늘 ${left} / ${CB_RAID.perDay}번 남음 · 자정에 다시`);
    // v6xx 토벌 화면(rd-) — 위: 오늘 남은 횟수 점 · 별 규칙 칩 셋 / 아래: 깬 두목 카드 격자(그림 · 별 · 최고 기록 · Lv · 토벌 · 연습) · 별 셋은 금테
    const rwTx = (o) => Object.entries(o).map(([k, n]) => `${k === 'item:stone' ? '강화석' : '뽑기권'} ${n}`).join(' · ');
    const hd = document.createElement('div'); hd.className = 'rd-hd';
    hd.innerHTML = `<div class="rd-left"><span class="rd-pips" aria-label="오늘 ${left}번 남음">${Array.from({ length: CB_RAID.perDay }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}</span><small>오늘 남은 토벌</small></div>`
      + `<div class="rd-rules" aria-label="별 받기">${[['깸', 1], [`${CB_RAID.starMs[0] / 1000}초 안`, 2], [`${CB_RAID.starMs[1] / 1000}초 안 · 안 쓰러짐`, 3]].map(([t, n]) => `<div class="rd-chip"><b>${'★'.repeat(n)}</b><span>${t}</span><em>${rwTx(CB_RAID.starRew[n - 1])}</em></div>`).join('')}</div>`
      + `<p class="rd-note">별 받기: 두목마다 별 보상은 처음 한 번 · 깰 때마다 뽑기권 ${CB_RAID.tix} · 강화석 ${CB_RAID.stones} · 처치 은자 · 경험치 · ★3이면 「소탕」으로 바로</p>`;
    c0(hd);
    if (!done.length) {
      const em = document.createElement('div'); em.className = 'rd-empty';
      em.innerHTML = '<img src="art/s2/chb/chb1.webp" alt="" aria-hidden="true" loading="lazy" decoding="async"><div><b>아직 깬 장 두목이 없어요</b><span>10칸마다 나오는 장 두목을 깨면 여기서 다시 칠 수 있어요</span></div>';
      c0(em);
    }
    const grid = document.createElement('div'); grid.className = 'rd-grid';
    for (const ch of done) {
      const D = CHBOSS[ch], st = Rd.star?.[ch] || 0, best = Rd.best?.[ch];
      const el = document.createElement('div'); el.className = `rdrow rd-card${st >= 3 ? ' rd-gold' : ''}`; el.style.setProperty('--bc', D.col);
      el.innerHTML = `<div class="rd-art"><img class="rdimg" src="art/s2/chb/chb${ch}.webp" alt="${esc(D.name)}" loading="lazy" decoding="async"><span class="rd-ch">${ch}장</span><span class="rd-lv">Lv ${g.raidLv(ch)}</span></div>`
        + `<div class="rd-info"><b>${esc(D.name)}</b><span class="rd-st" aria-label="별 ${st}개">${[0, 1, 2].map((i) => `<i class="${i < st ? 'on' : ''}">★</i>`).join('')}</span>`
        + `<small>${best ? `최고 ${(best / 1000).toFixed(1)}초` : '아직 기록 없음'}</small><small class="rd-next">${st < 3 ? `다음 별 ${esc(rwTx(CB_RAID.starRew[st]))}` : '별 다 받음'}</small></div>`;
      const bs = document.createElement('div'); bs.className = 'rd-btns';
      if (st >= 3) {   // v730 ★3이면 싸움 없이
        const sb = document.createElement('button'); sb.className = 'btn primary rd-sw'; sb.textContent = '소탕'; sb.disabled = !g.canRaidSweep(ch);
        sb.onclick = act(() => { const r = g.raidSweep(ch); if (r) setTimeout(() => toast(`${D.name} 소탕 — 뽑기권 ${r.tix} · 강화석 ${r.stones} · 은자 +${unit(r.gold)} · 경험치 +${unit(r.exp)}`), 0); return r; }); bs.append(sb);
      }
      for (const [t, fn, off, cls] of [['토벌', () => g.raid(ch), !g.canRaid(ch), st >= 3 ? 'btn' : 'btn primary'], ['연습', () => g.practice(ch), g.busy(), 'btn']]) {   // v583 연습(횟수 · 보상 없음)
        const bt = document.createElement('button'); bt.className = cls; bt.textContent = t; bt.disabled = off;
        bt.onclick = act(() => { const ok2 = fn(); if (ok2) closeWin(); return ok2; }); bs.append(bt);
      }
      el.append(bs); grid.append(el);
    }
    if (done.length) c0(grid);
  } else if (key === 'party:0') {
    // 동행 토벌 — 다른 무인의 덱(문파원 · 대결에서 만난 무인 · 즐겨찾기 · 연습 동행) 둘까지 골라 두목 하나
    const ps = g.partyState(); partyTier = Math.max(1, Math.min(ps.top, partyTier || ps.top));
    partySel = partySel.filter((u) => partyDecks[u]);
    const pN = Math.max(1, partyTier - ps.best), R0 = partyTier > ps.best ? PARTY.rew.first : PARTY.rew.again, RW = { tix: R0.tix * pN, stones: R0.stones * pN, pal: R0.pal * pN };   // v780
    const c0 = card('동행 토벌', `오늘 ${ps.left} / ${PARTY.runsPerDay}번 남음 · 자정에 다시`);
    // v6xx 그림 카드 — 위: 그 단계 두목(두목 Lv에 맞는 장 두목 그림) · 단계 큰 숫자 · 오늘 횟수 점 둘 · 최고 단계 / 가운데: 나 + 동료 자리 둘 / 아래: 큰 「출발」
    const bLv = partyLv(partyTier), bCh = Math.max(1, Math.min(CHBOSS.length - 1, Math.ceil(bLv / 10))), BD = CHBOSS[bCh];
    const hd = document.createElement('div'); hd.className = 'pt-hd';
    hd.innerHTML = `<div class="pt-boss" style="--bc:${BD.col}"><img src="art/s2/chb/chb${bCh}.webp" alt="${esc(BD.name)}" loading="lazy" decoding="async"><span>두목 Lv ${bLv}</span></div>`
      + `<div class="pt-info"><div class="pt-tier"><b>${partyTier}</b><em>단계</em>${partyTier > ps.best ? '' : '<span class="pill">깬 단계</span>'}</div>`
      + `<div class="pt-runs"><span class="pt-pips" aria-label="오늘 ${ps.left}번 남음">${Array.from({ length: PARTY.runsPerDay }, (_, i) => `<i class="${i < ps.left ? 'on' : ''}"></i>`).join('')}</span><span>최고 <b>${ps.best}</b>단계 · ${PARTY.timeMs / 1000}초</span></div>`
      + `<div class="pt-rew"><small>${partyTier > ps.best ? (pN > 1 ? `${pN}단계 한꺼번에` : '처음 깨면') : '다시 깨면'}</small><span>뽑기권 <b>${RW.tix}</b></span><span>강화석 <b>${RW.stones}</b></span>${RW.pal ? `<span>동료 뽑기권 <b>${RW.pal}</b></span>` : ''}</div></div>`;
    const nav = document.createElement('div'); nav.className = 'pt-nav';
    for (const [t, d, off] of [['◀', -1, partyTier <= 1], ['▶', 1, partyTier >= ps.top]]) { const b = document.createElement('button'); b.className = 'btn'; b.textContent = t; b.disabled = off; b.onclick = () => { play('click'); partyTier += d; paintWin(); }; nav.append(b); }
    hd.append(nav); c0(hd);
    const slots = document.createElement('div'); slots.className = 'pt-slots';
    const team = [{ me: true, name: '나', job: g.S.hero.job, lv: g.S.hero.lv, eq: g.lookEq() }, ...Array.from({ length: PARTY.allies }, (_, i) => { const u = partySel[i], d = u && partyDecks[u]; return d ? { uid: u, name: d.name, job: d.f.job, lv: d.f.lv, eq: lookOf(d.lk || d.f.lk, d.f.lv) } : null; })];
    for (const w of team) {
      const sl = document.createElement(w?.me ? 'div' : 'button');
      if (!w) { sl.className = 'pt-slot pt-empty'; sl.type = 'button'; sl.title = '가장 센 동료 넣기'; sl.innerHTML = '<i>+</i><span>동료 자리</span>'; sl.onclick = () => { const b = list.filter((x) => partyDecks[x.uid] && !partySel.includes(x.uid)).sort((x, y) => partyPw(partyDecks[y.uid]) - partyPw(partyDecks[x.uid]))[0]; if (b) pick(b.uid); }; slots.append(sl); continue; }
      sl.className = `pt-slot${w.me ? ' pt-me' : ''}`; sl.innerHTML = `<canvas width="84" height="96" aria-hidden="true"></canvas><b>${esc(w.name)}</b><small>${esc(JOBS[w.job]?.name || '')} Lv ${w.lv}</small>`;
      if (!w.me) { sl.type = 'button'; sl.title = '빼기'; sl.onclick = () => pick(w.uid); }
      sl.querySelector('canvas')._d = w; slots.append(sl);
    }
    c0(slots);
    const go = document.createElement('button'); go.className = 'btn primary pt-go'; go.textContent = '출발'; go.disabled = ps.left <= 0 || g.busy();
    // v836 빈 자리는 출발할 때 가장 센 동료로 채운다 — 큰 「출발」만 누르면 혼자 갔고, 혼자서는 1단계도 못 깼다(Lv 28~30 · 스무 번에 0번 · 동행 둘이면 스무 번 다). 하루 두 번뿐인 횟수만 사라져 길잡이 「동행 토벌 1단계 깨기」가 다음 날까지 멈췄다
    go.onclick = () => { play('click'); const fill = list.filter((x) => partyDecks[x.uid] && !partySel.includes(x.uid)).sort((x, y) => partyPw(partyDecks[y.uid]) - partyPw(partyDecks[x.uid])).slice(0, Math.max(0, PARTY.allies - partySel.length)).map((x) => x.uid), team = [...partySel, ...fill];
      const r = g.partyFight(partyTier, team.map((u) => partyDecks[u])); if (!r) { toast(g.partyState().left ? '지금은 갈 수 없어요' : '오늘은 다 했어요'); return; } partySel = team; save(); partyTier = 0; partyShow(r); paintWin(); paintHud(); };
    c0(go);
    ptRun(slots);
    c0(note('빈 자리는 출발할 때 가장 센 동료로 채워져요 · 동행은 내가 넣은 피해만큼까지만 거들어요 · 싸우면 이기든 지든 한 번이에요'));
    const c1 = card('함께 갈 무인', `${partySel.length} / ${PARTY.allies}명 골랐어요`); B.lastChild.classList.add('pt-list');
    if (net.online) { pvpFetch(); if (g.S.guildId) guildLoad(); }
    const seen = new Set([net.uid]), list = [];
    const push = (uid, name, tag, deck, info) => { if (!uid || seen.has(uid)) return; seen.add(uid); if (deck) partyDecks[uid] = deck; list.push({ uid, name, tag, info }); };
    if (g.S.guildId && guildState.g) for (const id of guildState.g.memberIds || []) { const p2 = guildState.prof?.[id]; if (p2?.lv && JOBS[p2.job]) push(id, p2.nickname || guildState.g.members?.[id] || '무인', '문파', null, { job: p2.job, lv: p2.lv, pw: p2.power }); }
    for (const o of g.pvpReal || []) push(o.uid, o.name, '무인', o);
    for (const f of g.S.favs || []) push(f.uid, f.name, '벗', null);
    for (const o of g.partyBots()) push(o.uid, o.name, '연습', o);
    for (const u of partySel) if (!seen.has(u)) push(u, partyDecks[u].name, '무인', partyDecks[u]);
    const pick = (uid) => {
      play('click');
      const i = partySel.indexOf(uid); if (i >= 0) { partySel.splice(i, 1); paintWin(); return; }
      if (partySel.length >= PARTY.allies) { toast(`${PARTY.allies}명까지 고를 수 있어요`); return; }
      if (partyDecks[uid]) { partySel.push(uid); paintWin(); return; }
      if (partyBusy.has(uid)) return;
      partyBusy.add(uid); paintWin();   // 불러오는 동안 그 줄 단추를 잠근다(두 번 눌러 두 번 부르지 않게)
      net.pvpDeckOf(uid).then((opp) => { const d = opp && g.deckClean(opp); if (!d) { toast('함께 갈 수 없어요(덱 없음)'); return; } partyDecks[uid] = d; if (partySel.length < PARTY.allies && !partySel.includes(uid)) partySel.push(uid); }).catch(() => toast('불러오지 못했어요')).finally(() => { partyBusy.delete(uid); if (keyOf() === 'party:0') paintWin(); });
    };
    for (const x of list) {
      const d = partyDecks[x.uid], job = d?.f.job || x.info?.job, lv = d?.f.lv || x.info?.lv, on = partySel.includes(x.uid);
      const r = R(`${esc(x.name)}${job ? ` <small>${JOBS[job].name} Lv ${lv}</small>` : ''} <span class="pill${x.tag === '연습' ? '' : ' pv-real'}">${x.tag}</span>`,
        partyBusy.has(x.uid) ? '덱을 불러오는 중…' : d ? `전투력 ${pwN(partyPw(d))}` : x.info?.pw ? `전투력 ${pwN(x.info.pw)}` : '고르면 덱을 불러와요',
        [[on ? '빼기' : '고르기', () => pick(x.uid), partyBusy.has(x.uid) || (!on && (partySel.length >= PARTY.allies || (!d && !net.online)))]], job ? JOBS[job].name[0] : '友');
      r.classList.add('pt-cand'); if (on) r.classList.add('pty-on'); c1(r);
    }
    if (!list.some((x) => x.tag !== '연습')) c1(note(net.online ? '문파원 · 대결에서 만난 무인 · 즐겨찾기 무인이 여기에 나와요' : '오프라인 — 연습 동행과 함께 가요'));
  } else if (key === 'content:0') {
    // v531 실제 던전 — 「입장」은 직접 싸움(사냥터 대신 던전) · 한 번 깬 던전은 「소탕」(바로 결과)
    // v6xx 그림 카드 — 던전마다 장 배경 한 조각 · 보상 칩 · 오늘 횟수 점 · 깬 표시 · 잠김 덮개 / 위: 입장권 큰 숫자 · 다음 한 장까지(1초마다) · 모두 소탕
    const ST = g.S.stamina.daily, tix = staminaNow(ST, now()), L = g.S.hero.lv;
    const wrap = document.createElement('div'); wrap.className = `dg${opt.gfx === 'low' ? ' dg-low' : ''}`; add(wrap);
    const regen = () => { const ms = nextRegenMs(ST, now()); return ms ? `다음 1장 <b>${hms(ms)}</b>` : '가득 찼어요'; };
    const top = document.createElement('div'); top.className = 'dg-top'; wrap.append(top);
    top.innerHTML = `<div class="dg-tix"><img src="art/s2/ui/gate.webp" alt="" loading="lazy"><div><small>입장권</small><b>${tix}<em>/${STAMINA.daily.max}</em></b></div><div class="dg-rg"><span class="dg-regen">${regen()}</span><span>2시간마다 1</span></div></div>`;
    // v581 모두 소탕
    { const canAny = Object.keys(DAILY_DUNGEONS).some((k) => g.S.dungeons.best?.[k] && !g.canDungeon('daily', k));
      const sw = R('모두 소탕', canAny ? '입장권만큼 바로 끝내요' : g.busy() ? '싸움이 끝나면 할 수 있어요' : Object.keys(DAILY_DUNGEONS).some((k) => g.S.dungeons.best?.[k]) ? '입장권이나 오늘 횟수를 다 썼어요' : '한 번 깬 수련동부터 소탕할 수 있어요', [['모두 소탕', act(() => { const r = g.sweepAll(); if (r) pop('모두 소탕', `<div class="ea-sum"><span>소탕 <b>${r.n}</b>번</span></div>${r.fail ? `<p class="note">${r.fails.map((k) => esc(DAILY_DUNGEONS[k].name)).join(' · ')} — 이번엔 못 깼어요. 입장권과 오늘 횟수는 돌려받았어요.</p>` : ''}<div class="td-got">${r.gold ? `<span><i class="coin s"></i>은자 <b>${unit(r.gold)}</b></span>` : ''}${r.exp ? `<span>경험치 <b>${unit(r.exp)}</b></span>` : ''}${r.tix ? `<span><i class="coin t"></i>뽑기권 <b>${r.tix}</b></span>` : ''}${r.stones ? `<span>강화석 <b>${r.stones}</b></span>` : ''}${r.heart ? `<span>심법 구슬 <b>${r.heart}</b></span>` : ''}</div>`); return r; }), !canAny]], 'i:sweep:掃');
      sw.classList.add('dg-sweep'); if (canAny) sw.classList.add('dg-can'); top.append(sw); }
    const BG = { gold: ['c2', '70% 42%'], gear: ['c5', '60% 32%'], stone: ['c14', '42% 48%'], growth: ['c1', '84% 46%'], surge: ['c9', '55% 40%'] }, IC = { gold: 'silver', gear: 'equip', stone: 'enhance', growth: 'training', surge: 'realm' };
    const GOAL = { kills: (D) => `${D.need}마리 처치`, boss: () => '두목 처치', wipe: () => '모두 처치', survive: () => '버티기', score: () => '기세 쌓고 두목' };
    const rw = (D) => (D.reward.surge ? sgRewardTxt(L) : D.reward.goldMin ? `은자 ${unitS(Math.round(D.reward.goldMin * KILLS_PER_MIN * goldPerMob(L)))}` : D.reward.gearTickets ? `뽑기권 ${D.reward.gearTickets}` : D.reward.stones ? `강화석 ${D.reward.stones}` : `경험치 ${unitS(Math.round(D.reward.expMin * KILLS_PER_MIN * mobExp(L, 'mob', L)))}`);
    const grid = document.createElement('div'); grid.className = 'dg-grid'; wrap.append(grid);
    for (const [k, D] of Object.entries(DAILY_DUNGEONS)) {
      const why = g.canDungeon('daily', k), swept = !!g.S.dungeons.best?.[k], runs = g.S.dungeons.runs[k] || 0, lock = L < D.unlockLv, [bg, pos] = BG[k] || ['c1', '50% 50%'], ic = IC[k] || 'training';
      const el = document.createElement('div'); el.className = `row dg-card${lock ? ' dg-lock' : ''}${swept ? ' dg-best' : ''}`; el.dataset.k = k;
      el.innerHTML = `<div class="dg-pic"><img class="dg-bg" src="art/s2/bg/${bg}.webp" alt="${D.name} 풍경" loading="lazy" decoding="async" style="object-position:${pos}"><img class="dg-ic" src="art/s2/ui/${ic}.webp" alt="" loading="lazy">${swept ? '<i class="dg-clear">깸</i>' : ''}${D.reward.surge ? sgBestChip() : ''}</div>`
        + `<div class="info"><div class="name">${D.name}</div><div class="desc">${GOAL[D.clear](D)} · <span style="white-space:nowrap">${Math.round(D.timeMs / 1000)}초</span></div>`
        + `<div class="dg-chips"><span><img src="art/s2/ui/${ic}.webp" alt="">${rw(D)}</span></div>`
        + `<div class="dg-runs" title="오늘 ${runs}/${DAILY_RUNS}">${Array.from({ length: DAILY_RUNS }, (_, i) => `<i${i < runs ? ' class="on"' : ''}></i>`).join('')}<small>오늘 ${runs}/${DAILY_RUNS}</small></div>`
        + `${why && !lock ? `<div class="dg-why">${why}</div>` : ''}</div><div class="dg-acts"></div>`
        + `${lock ? `<div class="dg-lockov"><img src="art/s2/ui/lock.webp" alt=""><b>Lv ${D.unlockLv}부터</b><span class="dg-sep"> · </span><small>지금 Lv ${L}</small></div>` : ''}`;
      const acts = el.querySelector('.dg-acts');
      const btn = (label, fn, dis, pri) => { const b = document.createElement('button'); b.className = `btn${pri ? ' primary' : ''}`; b.textContent = label; b.disabled = !!dis; b.onclick = fn; acts.append(b); };
      btn('입장', () => { play('click'); if (!g.enterDungeon('daily', k)) toast(g.canDungeon('daily', k) || '들어갈 수 없어요'); }, !!why, true);
      if (swept) btn('소탕', act(() => { const r2 = g.sweepOne(k); if (r2) toast(r2.cleared ? `소탕 — ${D.name} 클리어` : `이번엔 못 깼어요 — 입장권과 오늘 횟수는 돌려받았어요`); return r2; }), !!why);
      grid.append(el);
    }
    // v653 성혼 필드 — 칸 별 합 · 레벨로 열리는 여섯 단계 · 입장권(4시간마다 1 · 6장) · 90초 사냥 · 경험치 = 처치 × 필드 배율 × 처치 수 구간
    { const FN = g.fieldNow(), fwhy = g.canDungeon('field'), done = !!g.S.dungeons.best?.field, fw = document.createElement('div'); fw.className = 'dg-fwrap'; wrap.append(fw);
      const el = document.createElement('div'); el.className = `row dg-card dg-fld${FN.cur ? '' : ' dg-lock'}${done ? ' dg-best' : ''}`;
      el.innerHTML = `<div class="dg-pic"><img class="dg-bg" src="art/s2/bg/c12.webp" alt="성혼 필드 풍경" loading="lazy" decoding="async" style="object-position:50% 40%"><img class="dg-ic" src="art/s2/ui/starsoul.webp" alt="" loading="lazy"></div>`
        + `<div class="info"><div class="name">성혼 필드${FN.cur ? ` ${FIELD.roman[FN.idx]}` : ''}</div><div class="desc">90초 사냥 · 많이 잡을수록 더${FN.idx >= FIELD.rst.from ? ` · 세 번에 복구 주문서 1장` : ''}</div>`
        + `<div class="dg-chips"><span><img src="art/s2/ui/starsoul.webp" alt="">경험치 ×${FN.cur ? FN.cur.expX : '-'}</span><span><img src="art/s2/ui/gate.webp" alt="">입장권 ${FN.tix}/${STAMINA.field.max}</span></div>`
        + `${fwhy && FN.cur ? `<div class="dg-why">${fwhy}</div>` : ''}</div><div class="dg-acts"></div>`
        + `${FN.cur ? '' : `<div class="dg-lockov"><img src="art/s2/ui/lock.webp" alt=""><b>별 합 ${STAR_FIELDS[0].need} · Lv ${STAR_FIELDS[0].lv}부터</b><span class="dg-sep"> · </span><small>지금 합 ${FN.sum} · Lv ${L}</small></div>`}`;
      const acts = el.querySelector('.dg-acts'), fbtn = (label, fn, dis, pri) => { const b = document.createElement('button'); b.className = `btn${pri ? ' primary' : ''}`; b.textContent = label; b.disabled = !!dis; b.onclick = fn; acts.append(b); };
      fbtn('입장', () => { play('click'); if (!g.enterDungeon('field')) toast(g.canDungeon('field') || '들어갈 수 없어요'); }, !!fwhy, true);
      if (done) fbtn('소탕', act(() => { const r2 = g.fieldRun(); if (r2) toast(`${r2.title} — 경험치 ${unit(r2.exp || 0)}`); return r2; }), !!fwhy);
      fw.append(el);
      const tb = document.createElement('div'); tb.className = 'dg-ftb';
      tb.innerHTML = `<div class="dg-fth"><b>칸 별 합 ${FN.sum}</b><small>${FN.next ? `다음 ${FIELD.roman[FN.idx + 1]} — 합 ${FN.next.need} · Lv ${FN.next.lv}` : '가장 높은 단계예요'} · 입장권 4시간마다 1</small></div>`
        + STAR_FIELDS.map((f, i) => `<span class="${i === FN.idx ? 'on' : FN.sum >= f.need && L >= f.lv ? 'ok' : ''}"><b>${FIELD.roman[i]}</b><em>합 ${f.need} · Lv ${f.lv}</em><i>경험치 ×${f.expX}</i></span>`).join('')
        + `<p>처치 수 구간 — ${FIELD.bands.slice().reverse().map(([n, x]) => `${n}마리 ×${x}`).join(' · ')} · 만렙 뒤엔 초월 경험치 · ${FIELD.roman[FIELD.rst.from]}부터 ${FIELD.rst.every}번에 복구 주문서 1장</p>`;
      fw.append(tb); }
    dgStop(); dgIv = setInterval(() => { if (!open || !wrap.isConnected) { dgStop(); return; } if (staminaNow(ST, now()) !== tix) { paintWin(); return; } const e = wrap.querySelector('.dg-regen'); if (e) e.innerHTML = regen(); }, 1000);
  } else if (key === 'content:1') {
    // v616 무한 탑 — 왼쪽은 탑(깬 층은 불 켜짐 · 지금 층은 금빛 · 위로 다음 다섯 층 · 10층마다 상자) · 오른쪽은 지금 층 · 영구 보너스 · 도전 · 연속 오르기 · 이정표 상자
    const T = g.towerSt(), best = T.best, top = Math.min(TOWER_MAX, best + 5), MSs = g.towerMsState(), msOf = (f) => MSs.find((m) => m.floor === f);
    const bon = (n) => `+${(Math.min(TOWER_MAX, n) * TOWER_BONUS.atkL1 / 10).toFixed(1)}%`, nextMs = MSs.find((m) => m.floor > best);
    const fls = [];
    for (let f = top; f >= Math.max(0, best - 2); f--) {
      const st = f === best ? 'tw-cur' : f < best ? 'tw-done' : f === best + 1 ? 'tw-next' : 'tw-up', m = msOf(f);
      fls.push(`<div class="tw-fl ${st}${m ? ` tw-msf tw-${m.state}` : ''}" data-f="${f}" style="--w:${Math.max(62, 100 - (f - Math.max(0, best - 2)) * 5)}%"><i class="tw-roof"></i><div class="tw-body"><b>${f ? `${f}층` : '입구'}</b>${f > best ? `<small>Lv ${towerLv(f)} · 적 4</small>` : f === best && f ? '<small>지금</small>' : ''}${m ? `<img src="art/s2/ui/chest.webp" alt="${f}층 상자" loading="lazy">` : ''}</div></div>`);
    }
    const tw = document.createElement('div'); tw.className = 'tw'; add(tw);
    tw.innerHTML = `<div class="tw-tower" aria-label="무한의 탑 ${best}층">${top < TOWER_MAX ? '<div class="tw-mist"></div>' : ''}${fls.join('')}<div class="tw-base"></div></div>
      <div class="tw-side"><div class="tw-now"><small>무한의 탑</small><b>${best}<em>층</em></b><span>깬 층만큼 영구 보너스</span></div>
      <div class="tw-bon"><div><span>지금</span><b>공격%① ${bon(best)} · 체력% ${bon(best)}</b></div>${nextMs ? `<div><span>${nextMs.floor}층</span><b>${bon(nextMs.floor)} · 상자(${nextMs.floor - best}층 남음)</b></div>` : ''}</div></div>`;
    const side = tw.querySelector('.tw-side');
    side.append(R('연속 오르기', '질 때까지(최대 30층) 다음 층을 바로 끝내요', [['오르기', act(() => { const r = g.towerClimb(30); if (r) { play(r.up ? 'clear' : 'fail'); const ms = MSs.filter((m) => m.state === 'lock' && m.floor <= r.to).map((m) => m.floor); pop('무한의 탑', `<div class="ea-sum"><span>도전 <b>${r.tries}</b>번</span><span>${r.from}층 → <b>${r.to}층</b></span></div>${r.up ? `<div class="tw-pop"><b>${r.to}층 돌파!</b>${ms.map((f) => `<b>${f}층 상자!</b>`).join('')}</div>` : ''}<p class="note">${r.up ? `${r.up}층 올랐어요 — 영구 보너스${ms.length ? ' · 상자는 아래 이정표에서' : ''}` : '한 층도 못 올랐어요 — 전투력을 올리고 다시'}${r.stopped ? '' : ' · 30층 오름(다시 누르면 계속)'}</p>`); } return r; }), !!g.canDungeon('tower')]], '塔'));
    if (best < TOWER_MAX) side.append(R(`${best + 1}층`, `Lv ${towerLv(best + 1)} 적 넷을 60초 안에 모두 · 이기면 한 층 위로${towerLv(best + 1) > g.S.hero.lv ? ' · 내 레벨보다 높아요' : ''}`, [['도전', () => { play('click'); if (!g.enterDungeon('tower')) toast(g.canDungeon('tower') || '들어갈 수 없어요'); }, !!g.canDungeon('tower')]], '塔'));
    if (opt.autoGrow && best < TOWER_MAX) side.append(R('자동 성장', agHint(T.failPw, '이기는 동안 한 번에 열 층까지 알아서 올라요'), [], '自'));   // v673
    // 이정표 상자 — 받을 것 · 다음 둘 · 받은 것은 한 줄로
    const can = MSs.filter((m) => m.state === 'can'), got = MSs.filter((m) => m.state === 'got').length, next = MSs.filter((m) => m.state === 'lock').slice(0, 2);
    const NM = { 'ticket:gear': '뽑기권', 'item:stone': '강화석', 'ticket:weapon': '병기 뽑기권', 'ticket:pal': '동료 뽑기권', 'ticket:relic': '영물 뽑기권' };
    const rew = (R2) => Object.entries(R2).map(([k, n]) => `${NM[k] || k} ${n}`).join(' · ');
    const claim = (f) => act(() => { const r = g.towerMsClaim(f); if (r) { play('coin'); toast(`${f}층 상자 — ${rew(r.give)}`); } return r; });
    const cm = card('이정표 상자', `10층마다 처음 한 번${got ? ` · 받은 상자 ${got}개` : ''}`);
    if (can.length > 1) cm(R('모두 받기', `받을 상자 ${can.length}개`, [['모두 받기', act(() => { const rs = g.towerMsClaimAll(); if (rs.length) { play('coin'); toast(`상자 ${rs.length}개 받음`); } return rs.length || null; })]], 'i:chest:賞'));
    for (const m of [...can, ...next]) { const r = R(`${m.floor}층 상자`, rew(m.reward), [[m.state === 'can' ? '받기' : `${m.floor}층부터`, claim(m.floor), m.state !== 'can']], 'i:chest:賞'); r.classList.add('tw-ms', `tw-${m.state}`); r.dataset.f = m.floor; cm(r); }
    if (!can.length && !next.length) cm(note('상자를 모두 받았어요'));
  } else if (key === 'content:2') {
    // v6xx 원정 — 떠난 원정: 그림 길(무인 그림자가 걷는다) · 남은 시간(1초마다) · 막대 · 받기 / 아니면 4 · 8 · 12시간 고르기(받을 몫 미리) · 옆에 시간 티켓
    const E = g.S.exped, L = g.S.hero.lv, nT = W['ticket:time'] || 0, low = opt.gfx === 'low';
    const gain = (h) => { const min = Math.round(h * 60 * EXPEDITION.rate), kills = min * KILLS_PER_MIN; return { min, gold: g.goldUp(kills * goldPerMob(L)), exp: Math.round(Math.round(kills * mobExp(L)) * (1000 + (st.expP || 0)) / 1000) }; };   // claimExpedition → giveHuntMin 과 같은 셈
    const wrap = document.createElement('div'); wrap.className = `dg dg-exw${low ? ' dg-low' : ''}`; add(wrap);
    const mk = (title, sub, cls) => { const c = document.createElement('div'); c.className = `card ${cls}`; c.innerHTML = `<h3>${title}${sub ? ` <small>${sub}</small>` : ''}</h3>`; wrap.append(c); return c; };
    const ce = mk('원정', `원정권 ${W['ticket:exped'] || 0}장`, 'dg-excard');
    dgStop();
    if (E.run) {
      const run = E.run, dur = run.hours * 3600e3, G = gain(run.hours), done = now() >= run.endMs;
      const sc = document.createElement('div'); sc.className = `dg-scene${done ? ' dg-done' : ''}`; ce.append(sc);
      sc.innerHTML = `<img class="dg-bg" src="art/s2/bg/c13.webp" alt="원정 길" loading="lazy" decoding="async"><div class="dg-path"><i class="dg-road"></i><i class="dg-trail"></i><span class="dg-walker"><canvas width="72" height="90" aria-hidden="true"></canvas></span><img class="dg-goal" src="art/s2/ui/chest.webp" alt="" loading="lazy"></div>`
        + `<div class="dg-cdw"><small>${run.hours}시간 원정</small><b class="dg-cd">${done ? '도착!' : hms(run.endMs - now())}</b></div><div class="dg-bar"><i></i></div>`;
      const r = R(`원정 ${run.hours}시간`, `<span class="nw">${done ? '끝남 — 받기' : `남은 <span class="dg-left">${left(run.endMs)}</span>`}</span> · <span class="nw">은자 ${unitS(G.gold)}</span> · <span class="nw">경험치 ${unitS(G.exp)}</span>`, [['받기', act(() => g.claimExped()), !done], ['시간 티켓', act(() => g.timeTicket('exped', 15)), !(nT > 0)]], 'i:exped:征');
      ce.append(r);
      const setP = () => sc.style.setProperty('--p', `${Math.max(0, Math.min(100, (1 - (run.endMs - now()) / dur) * 100)).toFixed(2)}%`);
      const cv = sc.querySelector('canvas'), job = g.S.hero.job, eq = g.lookEq();
      const draw = (t) => { const x = cv.getContext('2d'); x.clearRect(0, 0, 72, 90); drawHero(x, 36, 86, job, L, { t, run: t > 0, scale: 0.6, eq, me: 1 }); cv.dataset.n = String((+cv.dataset.n || 0) + 1); };
      setP(); draw(low || done ? 0 : now() / 1000);
      if (low || done) for (const ms of [400, 1500, 4000]) setTimeout(() => { if (cv.isConnected) draw(0); }, ms);   // v690 한 번만 그리면 그림이 아직 안 와 검은 그림자로 남았다
      if (!low && !done) { let last = -1e9; const loop = (ts) => { if (!cv.isConnected || !open) return; if (ts - last > 80) { last = ts; draw(now() / 1000); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }   // 걷는 몸짓(초당 12번) · 창을 닫으면 멈춤
      dgIv = setInterval(() => {
        if (!open || !sc.isConnected) { dgStop(); return; }
        if (!done && now() >= run.endMs) { paintWin(); return; }
        if (low || done) draw(0);   // 그림이 늦게 받아져도 채워지게
        if (done) return;
        sc.querySelector('.dg-cd').textContent = hms(run.endMs - now()); const lf = r.querySelector('.dg-left'); if (lf) lf.textContent = left(run.endMs); setP();
      }, 1000);
    } else {
      const tiles = document.createElement('div'); tiles.className = 'dg-tiles'; ce.append(tiles);
      for (const h of EXPEDITION.hours) {
        const G = gain(h), t = document.createElement('div'); t.className = 'row dg-tile'; t.dataset.h = h;
        t.innerHTML = `<div class="dg-h"><b>${h}</b><em>시간</em></div><div class="info"><div class="name">${h}시간 원정</div><div class="desc">사냥 ${G.min}분 몫</div><div class="dg-chips"><span><i class="coin s"></i>${unitS(G.gold)}</span><span title="경험치"><img src="art/s2/ui/training.webp" alt="경험치"><em class="dg-xl">경험치&nbsp;</em>${unitS(G.exp)}</span></div></div>`;
        const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = '출발'; b.onclick = act(() => g.startExped(h)); t.append(b);
        tiles.append(t);
      }
      ce.append(note('원정권 1장으로 떠나요 · 날마다 1장'));
    }
    // v580 시간 티켓 바로 쓰기
    const ct = mk('시간 티켓', '1장 = 15분', 'dg-ttcard');
    { const tt = document.createElement('div'); tt.className = 'dg-tt'; tt.innerHTML = `<img src="art/s2/ui/time.webp" alt="" loading="lazy"><b${nT > 999 ? ' class="l"' : ''}>${nT}</b><small>장</small>`; ct.append(tt);
      const use = (n) => act(() => { const r = g.timeHunt(n); if (r) { play('coin'); toast(`시간 티켓 ${r.n}장 — 사냥 ${r.min}분 몫 · 은자 +${unit(r.gold)}${r.lv ? ` · Lv +${r.lv}` : ''}`); } return r; });
      ct.append(R('바로 사냥 보상', '사냥 15분 몫 경험치 · 은자(원정 시간 줄이기에도 써요)', [['1장', use(1), nT < 1], ['모두', use(nT), nT < 1]]));
      const xN = g.expedTradeN(); if (xN) { const xr = R('남는 원정권 바꾸기', `원정권 ${W['ticket:exped']}장 — 5장은 남기고 2장마다 시간 티켓 1장`, [[`${xN}장 받기`, act(() => { const r = g.expedTrade(); if (r) { play('coin'); toast(`원정권 ${r.paid}장 → 시간 티켓 ${r.n}장`); } return r; })]], 'i:exped:征'); xr.classList.add('dg-xt'); ce.append(xr); } }   // v783 넓은 원정 카드로   // v686 · v750 좁은 칸에서 단추가 15px로 짓눌렸다 → 아래 줄로
  } else if (key === 'content:3') {
    // v6xx 지도 — 위: 지금 장의 칸 길(10칸 · 10칸째 두목 · 지금 칸 빛남 · 깬 칸 밝음) · 아래: 장 카드 20장(옆으로 넘김 · 지금 장으로 저절로)
    const T = g.stage(), cur = Math.ceil(T.idx / 10), topCh = Math.ceil(T.top / 10), st = ((T.idx - 1) % 10) + 1;
    const c = card(`${cur}. ${chapterName(T.idx)} · Stage ${st}/10`, `가장 멀리 ${topCh}장 ${((T.top - 1) % 10) + 1}칸`);
    const trk = document.createElement('div'); trk.className = 'mp-track';
    const mvBtn = (label, fn, dis) => { const b = document.createElement('button'); b.className = 'btn mp-mv'; b.textContent = label; b.disabled = !!dis; b.onclick = fn; return b; };
    const nodes = document.createElement('div'); nodes.className = 'mp-nodes'; nodes.style.setProperty('--bc', CHBOSS[cur]?.col || '#f87171');
    for (let n = 1; n <= 10; n++) { const i = (cur - 1) * 10 + n, d = document.createElement('span');
      const cb = n === 10 && !!CHBOSS[cur];   // v819 끝없는 길(21장~)에는 장 두목이 없다
      d.className = `mp-n${cb ? ' boss' : ''}${i < T.top ? ' clr' : ''}${i === T.idx ? ' now' : ''}${i > T.top ? ' lock' : ''}`;
      d.innerHTML = cb ? `<img src="art/s2/chb/chb${cur}.webp" alt="${esc(CHBOSS[cur]?.name || '두목')}" loading="lazy" decoding="async">` : `<b>${n}</b>`; nodes.append(d); }
    trk.append(mvBtn('◀ 앞 칸', act(() => T.idx > 1 && goCell(T.idx - 1)), T.idx <= 1), nodes,
      mvBtn('다음 칸 ▶', act(() => T.idx < T.top && goCell(T.idx + 1)), T.idx >= T.top));
    c(trk);
    { const nd = g.autoNeed(), at = `${T.failTo ? '5분 뒤나 ' : ''}전투력 ${pwN(nd)}${g.S.hero.lv < LEVEL_MAX ? '이나 레벨업' : ''}`, far = g.farming();   // v838 사냥 칸이면 어느 칸에 도전하러 가는지까지
    c(R('두목 자동 도전', nd && far ? `${T.pin ? '고른 칸' : '잘 잡히는 칸'}에서 사냥 — ${at}이면 ${cellName(T.top)}에 도전해요` : nd ? `지금은 이 칸에서 사냥 — ${at}이면 다시 도전해요` : T.auto ? '켬 — 칸 몹을 다 잡으면 저절로 · 이미 깬 칸 두목은 건너뛰어요' : '끔 — 들판의 「두목 도전」으로', [['바꾸기', act(() => { T.auto = !T.auto; T.pin = 0; return true; })]], '自')); }
    const c2 = card('장 목록', `${CHAPTERS.length}장 · 장마다 10칸 · 연 장을 누르면 가기${CHAPTERS.length > 15 ? ' · 16장부터 몹이 칸마다 더 세다' : ''} · ${CHAPTERS.length}장 뒤는 ${ENDLESS_NAME}`);
    const strip = document.createElement('div'); strip.className = 'mp-strip';
    for (let ch = 1; ch <= CHAPTERS.length + 1; ch++) {
      const end = ch > CHAPTERS.length, here = end ? cur >= ch : ch === cur;   // v819 맨 끝 카드 하나 = 끝없는 길(21장~ · 20장 두목을 잡으면 열린다)
      const first = (ch - 1) * 10 + 1, opened = T.top >= first, done = !end && topCh > ch;
      const prog = done ? 10 : opened ? (T.top - 1) % 10 : 0;   // 깬 칸 수(맨 끝 칸은 아직 안 깸)
      const el = document.createElement('button'); el.type = 'button'; el.className = `mp-ch${here ? ' cur' : ''}${opened ? '' : ' lock'}${done ? ' done' : ''}${end ? ' mp-end' : ''}`; el.dataset.ch = ch;
      el.disabled = !opened; el.setAttribute('aria-label', `${end ? `${ch}장부터 ` : `${ch}장 `}${chapterName(first)}${opened ? '' : ' · 잠김'}`);
      el.innerHTML = `<img class="mp-bg" src="art/s2/bg/c${Math.min(ch, CHAPTERS.length)}.webp" alt="" loading="lazy" decoding="async">${end ? '' : `<img class="mp-boss" src="art/s2/chb/chb${ch}.webp" alt="${opened ? esc(CHBOSS[ch]?.name || '') : ''}" loading="lazy" decoding="async">`}`
        + `<span class="mp-t"><i>${ch}장${end ? '부터' : ''}</i><b>${esc(chapterName(first))}</b></span>`
        + (opened ? `<span class="mp-p"><small>${end ? `${topCh}장 ${((T.top - 1) % 10) + 1}칸까지` : done ? '다 깸' : `10칸 중 ${prog}`}</small>${end ? '' : `<span class="mp-bar"><i style="width:${prog * 10}%"></i></span>`}</span><span class="mp-go">${here ? '지금' : '가기'}</span>` : `<span class="mp-lk" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>잠김</span>`);
      if (opened) el.onclick = act(() => goCell(end ? T.top : Math.min(T.top, ch * 10)));
      strip.append(el);
    }
    strip.addEventListener('scroll', () => { mpScroll.x = strip.scrollLeft; }, { passive: true });
    c2(strip);
    requestAnimationFrame(() => { if (!strip.isConnected) return;
      if (mpScroll.ch !== cur) { mpScroll.ch = cur; const e = strip.querySelector('.mp-ch.cur'); if (e) strip.scrollLeft = Math.max(0, e.offsetLeft - (strip.clientWidth - e.offsetWidth) / 2); mpScroll.x = strip.scrollLeft; }
      else strip.scrollLeft = mpScroll.x; });
  } else if (key === 'rec:0') {
    // v572 무인 기록 — 이제까지 한 것(업적 마지막 단계의 진행 수 = 처음부터 센 수) · 최고 기록 · 지금 상태
    const S = g.S, B = g.books.ach, cnt = (ev) => { const st = ACHIEVE[ev]?.steps; if (!st) return 0; const s2 = B.get(`a_${ev}_${st.length - 1}`); return s2.done ? st.at(-1) : s2.p || 0; };
    const plus = (ev) => { const st = ACHIEVE[ev]?.steps; return st && B.get(`a_${ev}_${st.length - 1}`).done ? '+' : ''; };
    const T = g.stage(), P = S.pvp || {}, wins = (P.log || []).filter((l) => !l.def && l.win).length;
    // v6xx 기록(rc-) — 묶음 카드(진행 · 전투 · 뽑기 · 강화 · 모음) · 칸마다 그림 · 큰 숫자 · 세이브를 시작한 날
    const n2 = (ev) => `${unit(cnt(ev))}${plus(ev)}`;
    const GRP = [
      ['무인 기록', [['job', '무인', `Lv ${S.hero.lv}`, `${esc(JOBS[S.hero.job].name)} · ${S.hero.adv ? `${S.hero.adv}차 전직` : '입문'}`], ['atk', '전투력', pwN(g.power())], ['map', '가장 멀리', `${Math.ceil(T.top / 10)}장`, `${((T.top - 1) % 10) + 1}칸`], ['dex', '장 두목 처치', `${Object.keys(S.chb || {}).length}`, `/ ${CHBOSS.length - 1}`]]],
      ['전투', [['sweep', '잡은 몹', unit(S.kills || 0)], ['meter', '최고 연속 처치', `${S.comboBest || 0}`], ['gate', '던전 클리어', n2('dungeon'), '번'], ['raid', '장 두목 토벌', n2('raid'), '번'], ['stamp', '토벌 ★3', `${g.dex().three}`, `/ ${CHBOSS.length - 1}`], ['wboss', '월드보스', n2('wboss'), '번'], ['duel', '대결 점수', `${P.score ?? 1000}`, `최근 열 판 중 이긴 공격 ${wins}번`], ['guild', '문파 토벌', n2('graid'), '번']]],
      ['뽑기 · 강화', [['pull', '장비 뽑기', unit(S.gacha?.pulls || 0), '번'], ['enhance', '강화', n2('enhance'), '번'], ['starsoul', '성혼', n2('star'), '번']]],
      ['모음', [['title', '칭호', `${(S.titles || []).length}`, '개'], ['medal', '업적', `${ACH.filter((a) => B.get(a.id).got).length}`, `/ ${ACH.length}`], ['mission', '오늘 할 일 다 함', n2('today'), '번']]],
    ];
    const since = S.created > 1e12 ? `${dexDate(S.created)} 시작 · ${Math.max(1, Math.floor((now() - S.created) / 86400000) + 1)}일째` : '';
    for (const [i, [title, list]] of GRP.entries()) {
      const c0 = card(title, i ? `${list.length}칸` : '처음부터 이제까지'), grid = document.createElement('div'); grid.className = 'rc-grid';
      if (!i && since) { const d = document.createElement('div'); d.className = 'rc-since'; d.textContent = since; c0(d); }
      if (!i) c0(R('무인 그림', '지금 모습과 기록을 그림 한 장으로 — 저장하거나 보낼 수 있어요', [['만들기', () => { play('click'); heroCard(); }]], 'i:job:畵'));   // v782
      grid.innerHTML = list.map(([ic, k, v, sub = '']) => `<div class="rc-t" data-k="${ic}"><span class="ico pic rc-ic"><img src="art/s2/ui/${ic}.webp" alt="" decoding="async" onerror="this.parentNode?.classList.remove('pic');this.remove()"></span><span class="rc-lb">${k}</span><b>${v}${sub && sub.length <= 4 ? ` <small>${sub}</small>` : ''}</b>${sub.length > 4 ? `<small class="rc-s">${sub}</small>` : ''}</div>`).join('');
      c0(grid); grid.parentNode.classList.add('rc-card'); fitNums(grid, '.rc-t > b', 10);   // v832 긴 수(11만 5086 · 1억 2345만)가 …으로 잘리던 칸
      if (!i) stepsCard(card, note);   // v777
      if (i === GRP.length - 1) c0(note('큰 숫자는 업적 마지막 단계까지 세어 「+」면 그 넘어'));
    }
  } else if (key === 'look:0') {
    // v565 외형 — 부위마다 보일 등급(얻어 본 등급까지) · 「장비대로」면 낀 것 그대로. 사냥터 · 얼굴 · 대결에서 보이는 모습만(능력치 그대로)
    // 왼쪽: 크게 움직이는 무인(누른 칸을 바로 입혀 봄) · 「이 외형으로」로 정함 / 오른쪽: 부위마다 얻어 본 등급 칸 · 아직 못 얻은 등급은 흐린 칸(무엇이 있는지 보이게)
    const sn = g.lookSeen(), L = g.S.look || {};
    for (const sl of Object.keys(lkPrev)) if (!(lkPrev[sl] <= (sn[sl] ?? -1)) || lkPrev[sl] === L[sl]) delete lkPrev[sl];
    const c0 = card('외형', '사냥터 · 얼굴 · 대결에서 보이는 모습만 바뀌어요(능력치는 낀 장비대로)');
    const wrap = document.createElement('div'); wrap.className = 'lk-wrap';
    const list = document.createElement('div'); list.className = 'lk-list';
    if (Object.keys(L).length) list.append(R('모두 장비대로', '고른 외형을 모두 풀어요', [['되돌리기', act(() => { for (const sl of Object.keys(L)) g.setLook(sl, null); lkPrev = {}; portraitKey = ''; return true; })]], '原'));
    const stage = document.createElement('div'); stage.className = 'lk-stage';
    const cvs = document.createElement('canvas'); cvs.width = 240; cvs.height = 300; cvs.className = 'lk-cv'; cvs.setAttribute('aria-label', '외형 미리 보기');
    const cap = document.createElement('p'); cap.className = 'lk-cap';
    const acts = document.createElement('div'); acts.className = 'lk-acts';
    const go = document.createElement('button'); go.className = 'btn primary lk-go'; go.textContent = '이 외형으로';
    const undo = document.createElement('button'); undo.className = 'btn lk-undo'; undo.textContent = '그만 보기';
    acts.append(go, undo); stage.append(cvs, cap, acts);
    const pvEq = () => { const E = { ...g.lookEq() }; for (const [sl, gr] of Object.entries(lkPrev)) E[sl] = { ...(E[sl] || { slot: sl, up: 0, subs: [] }), g: gr }; return E; };
    const rows = {};
    const sync = () => {
      const pv = Object.entries(lkPrev);
      cap.innerHTML = pv.length ? `미리 보는 중 · ${pv.map(([sl, gr]) => `<span class="g${gr}t">${SLOT_NAME[sl]} ${GRADES[gr]}</span>`).join(' · ')}` : '칸을 누르면 바로 입혀 봐요';
      go.disabled = undo.disabled = !pv.length;
      for (const sl of SLOTS) { const r = rows[sl], show = sl in lkPrev ? lkPrev[sl] : L[sl];
        r.img.src = eqIcon(sl, show != null ? { g: show } : g.S.gear.eq[sl]);
        for (const t of r.tiles) { const gr = +t.dataset.gr; t.classList.toggle('on', L[sl] === gr); t.classList.toggle('pv', sl in lkPrev && lkPrev[sl] === gr); }
        r.base.classList.toggle('on', show == null); }
    };
    go.onclick = act(() => { let n = 0; for (const [sl, gr] of Object.entries(lkPrev)) if (g.setLook(sl, gr)) n++; lkPrev = {}; portraitKey = ''; if (n) setTimeout(() => toast(`외형을 바꿨어요 · ${n}곳`), 0); return n > 0; });
    undo.onclick = () => { play('click'); lkPrev = {}; sync(); };
    for (const sl of SLOTS) {
      const max = sn[sl] ?? -1, cur = L[sl], row = document.createElement('div'); row.className = 'lk-row'; row.dataset.sl = sl;
      row.innerHTML = `<img src="${eqIcon(sl, cur != null ? { g: cur } : g.S.gear.eq[sl])}" alt=""><b>${SLOT_NAME[sl]}</b>`;
      const seg = document.createElement('div'); seg.className = 'seg lk-seg';
      const base = document.createElement('button'); base.textContent = '장비대로'; base.className = cur == null ? 'on' : '';
      base.onclick = () => { play('click'); delete lkPrev[sl]; g.setLook(sl, null); portraitKey = ''; save(); paintWin(); }; seg.append(base);
      if (max < 0) { const sp = document.createElement('small'); sp.textContent = '아직 얻은 것이 없어요'; seg.append(sp); }
      const tl = document.createElement('div'); tl.className = 'lk-tiles'; const tiles = [];
      for (let gr = 0; gr < GRADES.length; gr++) {
        const has = gr <= max, t = document.createElement(has ? 'button' : 'span');
        t.className = `lk-t${has ? '' : ' no'}`; t.dataset.gr = String(gr); t.style.setProperty('--gc', GX_COL[gr]);
        t.innerHTML = `<img src="${eqIcon(sl, { g: gr })}" alt="${GRADES[gr]}품 ${SLOT_NAME[sl]}${has ? '' : '(아직 못 얻음)'}" loading="lazy" decoding="async"><small>${GRADES[gr]}</small>`;
        if (has) { t.onclick = () => { play('click'); if (lkPrev[sl] === gr || L[sl] === gr) delete lkPrev[sl]; else lkPrev[sl] = gr; sync(); }; tiles.push(t); }
        else t.title = `${GRADES[gr]}품 ${SLOT_NAME[sl]} — 얻으면 고를 수 있어요`;
        tl.append(t);
      }
      rows[sl] = { img: row.querySelector('img'), tiles, base };
      row.append(seg, tl); list.append(row);
    }
    wrap.append(stage, list); c0(wrap); sync();
    // 장비 창과 같은 그리기 — 창이 열려 있는 동안 계속(초당 20번) · 그래픽 낮음이면 멈춘 모습(0.5초마다 · 고르면 바로)
    { let last = -1e9; const paint = (ts) => {
        if (!cvs.isConnected || !open) return;   // 창을 닫거나 다른 칸으로 가면 멈춤
        const low = opt.gfx === 'low', E = pvEq(), sig = SLOTS.map((sl) => (E[sl] ? E[sl].g : '-')).join('');
        if (ts - last > (low ? 500 : 50) || sig !== cvs.dataset.eq) { last = ts; const x = cvs.getContext('2d'); x.clearRect(0, 0, 240, 300); x.save(); x.translate(0, 10); const gr = x.createRadialGradient(120, 190, 10, 120, 190, 130); gr.addColorStop(0, '#e8c26a44'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 240, 300); drawHero(x, 120, 270, g.S.hero.job, g.S.hero.lv, { t: low ? 0 : now() / 1000, scale: 2.2, eq: E }); x.restore(); cvs.dataset.eq = sig; cvs.dataset.n = String((+cvs.dataset.n || 0) + 1); }
        requestAnimationFrame(paint);
      }; requestAnimationFrame(paint); }
  } else if (key === 'dex:0') {
    // v555 두목 도감 — 장 두목 20명(v655): 그림 · 칭호 · 패턴 · 깸 · 토벌 별 · 최고 기록 · 손으로 깸 / ★3 수 보상
    const D = g.dex();
    const c0 = card('두목 도감', `토벌 ★3 ${D.three} / ${D.list.length} · 깬 두목 ${D.list.filter((x) => x.beat).length} / ${D.list.length}`);
    c0(R('도감 보상', D.next ? `★3 두목 ${D.next.n}명 — 장비 뽑기권 ${D.next.tix}${D.next.title ? ` · 칭호 「${D.next.title}」` : ''} (지금 ${D.three})` : '모두 받았어요', [['받기', act(() => { const r = g.claimDex(); if (r) { play('rare', 5); toast(`두목 도감 — 뽑기권 ${r.tix}${r.title ? ` · 칭호 「${r.title}」` : ''}`); } return r; }), !D.can]], '鑑'));
    // v613 도감 카드 — 못 만난 두목은 그림자(진짜 그림을 검게) · 만난 두목은 그림 · 이름 · 장 · 별 · 첫 처치 · 한 줄 이야기 · 패턴. 누르면 자세히
    const grid = document.createElement('div'); grid.className = 'dex-grid';
    grid.innerHTML = D.list.map((x) => {
      const ch = x.ch, art = `<div class="dex-art"><img src="art/s2/chb/chb${ch}.webp" alt="${x.seen || x.beat ? esc(x.name) : `${ch}장 두목 그림자`}" loading="lazy" decoding="async"></div>`;
      if (!(x.seen || x.beat)) return `<button class="dex-c unk" data-ch="${ch}">${art}<div class="dex-t"><b>${ch}장 · ???</b><small>${esc(CHAPTERS[ch - 1])} · ${ch * 10}칸에서 만나요</small></div></button>`;
      return `<button class="dex-c ${x.beat ? 'beat' : 'seen'}" data-ch="${ch}" style="--bc:${CHBOSS[ch].col}">${art}<div class="dex-t"><b>${esc(x.name)}</b><small>${ch}장 ${esc(CHAPTERS[ch - 1])} · ${esc(x.title)}</small>${dexStars(x.star)}<p class="dex-lore">${esc(BOSS_LORE[ch] || '')}</p><em>${x.pats.map((p2) => CB_PATS[p2]?.name).join(' · ')} · 필살</em><small>${x.beat ? `<span>${x.at ? `첫 처치 ${dexDate(x.at)}` : '깸'}</span>${x.best ? ` · <span>최고 ${(x.best / 1000).toFixed(1)}초</span>` : ''}` : '아직 못 깸'}</small></div></button>`;
    }).join('');
    for (const b of grid.querySelectorAll('.dex-c')) b.onclick = () => { const x = D.list[Number(b.dataset.ch) - 1]; play('click'); if (x.seen || x.beat) dexPop(x); else toast(`${x.ch * 10}칸(${CHAPTERS[x.ch - 1]})에서 만나요`); };
    c0(grid);
  } else if (key === 'mx:0') {
    mxWin(B, card, R);   // v636 요괴록
  } else if (key === 'gdx:0') {
    gdxWin(B, card, R);   // v831 장비 도감
  } else if (key === 'rank:0') {
    // v547 서열 — 전투력 · 레벨 · 이번 주 월드보스 위 50명 · 내 등수(서버 · 30초마다 새로)
    // v553 주간 보상 — 지난주 월드보스 순위(서버) · 지난주 대결 최고 등급
    // v6xx 모습(rk-) — 주간 보상은 그림 + 뽑기권 칩 · 1~3위는 단상(작은 무인) · 4위부터 짧은 줄 · 내 줄이 목록 밖이면 아래에 붙어 있다 · 오프라인이면 빈 단상
    { const pr = g.pvpWeekReward(), lastWk = wkStr(Date.now() - 7 * 86400000), wbGot = g.S.wbGot?.[lastWk];
      const cw = card('주간 보상', '월요일마다');
      const chip = (n, got) => `<span class="rk-chip ${got ? 'got' : n ? '' : 'none'}"><img src="art/s2/ui/pull.webp" alt="장비 뽑기권" loading="lazy" decoding="async"><b>${got ? '받음' : n ? `× ${n}` : '—'}</b></span>`;
      const wk = (r, n, got) => { r.classList.add('rk-wk'); if (n || got) r.classList.add(got ? 'got' : 'can'); r.querySelector('.btn').insertAdjacentHTML('beforebegin', chip(n, got)); cw(r); };
      wk(R('지난주 대결', pr ? `<span class="nw1">최고 ${pr.best}점</span> · <span class="nw1">${esc(pr.tier)}</span>` : '받을 것 없음(기록이 없거나 받음)', [['받기', act(() => { const r = g.claimPvpWeek(); if (r) { play('rare', 4); toast(`지난주 대결 ${r.tier} — 뽑기권 ${r.tix}${r.fame ? ` · 명성 ${r.fame}` : ''}`); } return r; }), !pr]], 'i:duel:鬪'), pr?.tix || 0, false);
      const wr = guildState.wbLast;
      wk(R('지난주 월드보스', wbGot ? `${wbGot}위` : !net.online ? '오프라인' : wr == null ? (wbLastRe > Date.now() ? '순위를 못 읽었어요 — 곧 다시' : '순위 불러오는 중…') : wr?.me ? `${wr.me}위` : '지난주에 치지 않았어요',
        [['받기', act(() => { const r = g.claimWbWeek(lastWk, wr?.me); if (r) { play('rare', 4); toast(`지난주 월드보스 ${r.rank}위 — 뽑기권 ${r.tix}${r.blood ? ` · 혈전패 ${r.blood}` : ''}`); } return r; }), !!wbGot || !wr?.me]], 'i:wboss:龍'), !wbGot && wr?.me ? g.wbRankReward(wr.me) : 0, !!wbGot);
      if (!wbGot) wbLastLoad();
    }
    const MODES = [['power', '전투력'], ['lv', '레벨'], ['stage', '최고 칸'], ['wb', '이번 주 월드보스'], ['guild', '문파']];   // v819 최고 칸(가장 멀리 간 칸)   // v561 문파 서열
    const c0 = card('서열', net.online ? `이름 「${esc(g.S.nick || '(아직 없음)')}」 · 설정에서 바꿔요` : '오프라인');
    const seg = document.createElement('div'); seg.className = 'seg rk-seg'; seg.setAttribute('role', 'tablist');
    for (const [m, nm] of MODES) { const b = document.createElement('button'); b.textContent = nm; b.className = m === rankMode ? 'on' : ''; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(m === rankMode)); b.onclick = () => { play('click'); rankMode = m; paintWin(); }; seg.append(b); }
    c0(seg);
    // 단상 — 가운데 1위 · 왼쪽 2위 · 오른쪽 3위(놓는 차례는 CSS order) · 무인은 작은 그림(아래 그리기 고리) · 문파는 깃발 그림 · 비면 그림자
    const SIL = ['sword', 'spear', 'bow'];
    const fig = (i, x) => (x?.guild ? '<img class="rk-gd" src="art/s2/ui/guild.webp" alt="" loading="lazy" decoding="async">'
      : `<canvas width="168" height="150" data-i="${i}" data-job="${esc(x?.job && JOBS[x.job] ? x.job : SIL[i])}" data-lv="${x?.lv || 60 - i * 10}"${x?.lk ? ` data-lk="${esc(JSON.stringify(x.lk))}"` : ''}${!x || !x.job || !JOBS[x.job] ? ` data-sil="${x ? 'row' : '1'}"` : ''} aria-hidden="true"></canvas>`);
    const pod = (top) => `<div class="rk-pod">${[0, 1, 2].map((i) => { const x = top[i];
      if (!x) return `<div class="rk-p top${i + 1} empty"><div class="rk-fig">${fig(i, null)}</div><div class="rk-ped"><i class="rk-md">${i + 1}</i><span class="rk-nm">—</span></div></div>`;
      return `<div class="rk-r rk-p top${i + 1}${x.me ? ' me' : ''}"${x.uid ? ` data-uid="${esc(x.uid)}"` : ''}><div class="rk-fig">${fig(i, x)}</div><div class="rk-ped"><i class="rk-md">${i + 1}</i><span class="rk-nm">${esc(x.name)}</span>${x.sub ? `<small>${x.sub}</small>` : ''}<em>${x.val}</em></div></div>`; }).join('')}</div>`;
    const jobIc = (x) => (x.guild ? '<img class="rk-job" src="art/s2/ui/guild.webp" alt="문파" loading="lazy" decoding="async">' : x.job && JOBS[x.job] ? `<img class="rk-job" src="art/s2/eq/w-${esc(x.job)}-2.webp" alt="${esc(JOBS[x.job].name)}" loading="lazy" decoding="async">` : '<i class="rk-job"></i>');
    const line = (x, n, pin) => `<div class="rk-r rk-l${x.me ? ' me' : ''}${pin ? ' rk-pin' : ''}"${x.uid ? ` data-uid="${esc(x.uid)}"` : ''}><b>${n}</b>${jobIc(x)}<span>${esc(x.name)}${x.me ? ' <i class="rk-you">나</i>' : ''}${x.sub ? ` <small>${x.sub}</small>` : ''}</span><em>${x.val}</em></div>`;
    const board = (list, foot, pin) => pod(list.slice(0, 3)) + `<div class="rk-rows">${list.slice(3).map((x, i) => line(x, i + 4)).join('')}</div>` + (foot ? `<div class="rk-me">${foot}</div>` : '') + (pin ? line(pin.x, pin.n, true) : '');
    const box = document.createElement('div'); box.className = 'rk-list'; c0(box);
    box.innerHTML = `${pod([])}<p class="note rk-wait">불러오는 중…</p>`;
    if (net.online) {
      rankPush();
      const mode = rankMode, fmtV = (v) => (mode === 'lv' ? `Lv ${v}` : mode === 'stage' ? cellName(v || 1) : mode === 'power' ? pwN(v || 0) : unit(v || 0));
      if (mode === 'guild') {   // v561 문파 서열 — 문파 경험치(출석 · 기부) 순
        net.guildTop(g.S.guildId).then((r) => {
          if (!box.isConnected || rankMode !== 'guild') return;
          if (!r.rows.length) { box.innerHTML = `${pod([])}<p class="note rk-wait">아직 문파가 없어요</p>`; return; }
          const list = r.rows.map((x) => ({ guild: true, me: x.id === g.S.guildId, name: x.name || '문파', sub: `${x.n}/10명 · Lv ${1 + Math.floor((x.exp || 0) / 500)}`, val: unit(x.exp || 0) }));
          const pin = g.S.guildId && r.me > r.rows.length ? { n: r.me, x: { guild: true, me: true, name: '내 문파', sub: '', val: unit(r.mine || 0) } } : null;
          box.innerHTML = board(list, g.S.guildId ? (r.me ? (pin ? '' : `내 문파 <b>${r.me}위</b>`) : '내 문파는 아직 목록에 없어요') : '문파에 들면 함께 올라가요', pin);
        }).catch((e) => { if (box.isConnected) box.innerHTML = `${pod([])}<p class="note rk-wait">불러오지 못했어요(${esc(e?.code || '연결')})</p>`; });
      } else rankLoad(mode).then((r) => {
        if (!box.isConnected || mode !== rankMode) return;
        if (!r || !r.rows.length) { box.innerHTML = `${pod([])}<p class="note rk-wait">아직 아무도 없어요 — 처음이 되어 보세요</p>`; return; }
        const list = r.rows.map((x) => ({ uid: x.uid, me: x.uid === net.uid, name: x.nickname || x.name || '무인', job: x.job, lv: x.lv, lk: x.lk, sub: x.job ? `${esc(JOBS[x.job]?.name || '')}${mode !== 'lv' && x.lv ? ` · Lv ${x.lv}` : ''}` : '', val: fmtV(x.v) }));
        const out = r.me > r.rows.length, pin = out ? { n: r.me, x: { uid: net.uid, me: true, name: g.S.nick || '나', job: mode === 'wb' ? null : g.S.hero.job, sub: mode === 'wb' ? '' : `${esc(JOBS[g.S.hero.job]?.name || '')}${mode !== 'lv' ? ` · Lv ${g.S.hero.lv}` : ''}`, val: r.mine != null ? fmtV(r.mine) : '-' } } : null;
        box.innerHTML = board(list, r.me ? `<small>줄을 누르면 무인 정보</small>${out ? '' : ` 내 등수 <b>${r.me}위</b>${r.mine != null ? ` · ${fmtV(r.mine)}` : ''}`}` : mode === 'wb' ? '이번 주 월드보스를 치면 올라가요' : '곧 올라가요(저장할 때)', pin);
      }).catch((e) => { if (box.isConnected) box.innerHTML = `${pod([])}<p class="note rk-wait">불러오지 못했어요(${esc(e?.code || '연결')})</p>`; });
      box.onclick = (e) => { const row = e.target.closest('.rk-r[data-uid]'); if (row) { play('click'); playerCard(row.dataset.uid); } };   // v567
    } else { box.classList.add('rk-off'); box.innerHTML = `${pod([])}<p class="rk-offt"><b>오프라인이에요</b><span>인터넷에 연결되면 보여요</span></p>`; }
    // 작은 무인 그리기 — 초당 15번(그림자만이면 초당 1번 — 그림이 늦게 받아져도 채워지게) · 그래픽 낮음이면 멈춘 모습 · 창을 닫거나 다른 칸으로 가면 멈춤
    { let last = -1e9; const paint = (ts) => {
        if (!box.isConnected || !open) return;
        const cvs = box.querySelectorAll('.rk-pod canvas'), low = opt.gfx === 'low', still = low || [...cvs].every((c) => c.dataset.sil);
        if (ts - last > (still ? 1000 : 66)) { last = ts; const T = low ? 0 : now() / 1000; for (const cv of cvs) rkDraw(cv, T); }
        requestAnimationFrame(paint);
      }; requestAnimationFrame(paint); }
  } else if (key === 'rival:0') {
    // v6xx 월드보스 — 레이드 무대: 큰 그림 · 불티 · 남은 도전 · 이번 주 합 · 한 번 최고 · 공동 토벌 길 · 주간 보상 표
    const Wb = g.S.wb || { used: 0, best: 0, total: 0, day: '' };
    const used = Wb.day === String(dayKey(now())) ? Wb.used : 0, wkOn = Wb.week == null || Wb.week === g.S.qWeek, left = Math.max(0, WBOSS.tries - used);
    const wkTot = wkOn ? Wb.total || 0 : 0, wkBest = wkOn ? Wb.best || 0 : 0;
    const hero = document.createElement('div'); hero.className = `wb-hero${opt.gfx === 'low' ? ' low' : ''}`;
    hero.innerHTML = `<div class="wb-sky"></div><div class="wb-emb">${Array.from({ length: 14 }, (_, i) => `<i style="--x:${(i * 37) % 100}%;--y:${8 + (i * 53) % 80}%;--t:${3 + (i % 5) * 0.7}s;--dl:${-(i * 0.9).toFixed(1)}s;--s:${2 + (i % 3)}px"></i>`).join('')}</div>
      <img class="wb-art" src="art/s2/chb/wb1.webp" alt="${esc(WBF.name)}" decoding="async">
      <div class="wb-info"><small class="wb-tag">WORLD BOSS · ${WBOSS.fightMs / 1000}초</small><h3 class="wb-nm">${esc(WBF.name)}<em>${esc(WBF.title)}</em></h3>
        <div class="wb-tries" data-left="${left}">${Array.from({ length: WBOSS.tries }, (_, i) => `<i class="${i < left ? 'on' : ''}"></i>`).join('')}<span>오늘 남은 도전 <b>${left}</b>/${WBOSS.tries}</span></div>
        <div class="wb-nums"><div><small>이번 주 점수 합</small><b>${fmt(wkTot)}</b></div><div><small>한 번 최고</small><b>${fmt(wkBest)}</b></div></div></div>`;
    const go = rowEl('', g.wbSweepCan() ? `소탕 — 오늘 가장 좋은 점수(${unit(Wb.td.score)})로 바로` : `오늘 ${used}/${WBOSS.tries}번 · 약점이 드러난 10초에 무공을 몰아 쓰세요`, [['도전', () => { play('click'); if (!g.enterDungeon('wboss')) toast(g.canDungeon('wboss') || '들어갈 수 없어요'); }, used >= WBOSS.tries || !!g.canDungeon('wboss')], ...(g.wbSweepCan() ? [[`소탕 ${g.wbSweepCan()}번`, act(() => { const r = g.wbSweep(); if (r) { for (let i = 0; i < r.n; i++) wbPush(r.score); toast(`월드보스 ${r.n}번 소탕 — 점수 +${unit(r.score * r.n)}${r.blood ? ` · 혈전패 ${r.blood}` : ''}`); addLog(`월드보스 소탕 ${r.n}번 · 점수 +${unit(r.score * r.n)}`); } return r; })]] : [])]);
    go.classList.add('wb-go'); hero.querySelector('.wb-info').append(go); B.append(hero);
    // v576 무림 공동 토벌 — 이번 주 모든 무인의 점수 합 · 단계 보상(길 위의 표지 · 받을 수 있으면 빛남)
    { const cc = card('무림 공동 토벌', '단계마다 각자 한 번');
      const T = wbComState, got = g.wbCommunityGot(), tot = T?.sum || 0, top = WB_COMMUNITY.at(-1).at, reach = WB_COMMUNITY.filter((x) => tot >= x.at).length;
      const pos = (v) => Math.min(100, Math.sqrt(v / top) * 100);   // 단계가 5만 · 25만 · 100만이라 제곱근 눈금(앞 단계가 한쪽에 몰리지 않게)
      const tr = document.createElement('div'); tr.className = 'wb-track';
      tr.innerHTML = `<div class="wb-rail"><i style="width:${pos(tot)}%"></i></div>${WB_COMMUNITY.map((x, i) => `<div class="wb-stg ${i < got ? 'got' : i < reach ? 'can' : ''}${i === WB_COMMUNITY.length - 1 ? ' end' : ''}" style="left:${pos(x.at)}%"><b>${i + 1}</b><span>${unit(x.at)}</span><em>뽑기권 ${x.tix}${i < got ? ' ✓' : ''}</em></div>`).join('')}`;
      const ts = document.createElement('div'); ts.className = 'wb-tsum'; ts.innerHTML = `이번 주 모든 무인의 점수 합 · ${T ? `<b>${unit(tot)}</b> · ${T.n}명` : net.online ? '불러오는 중…' : '오프라인'}`;
      cc(ts, tr);
      cc(R('단계 보상', reach > got ? `${reach - got}단계 받을 수 있어요` : reach >= WB_COMMUNITY.length ? '다 받았어요' : `다음 ${unit(WB_COMMUNITY[reach].at)} → 뽑기권 ${WB_COMMUNITY[reach].tix}`, [['받기', act(() => { const r = g.wbCommunityClaim(tot); if (r) { play('rare', 4); toast(`공동 토벌 ${r.n}단계 — 뽑기권 ${r.tix}${r.blood ? ` · 혈전패 ${r.blood}` : ''}`); } return r; }), reach <= got]], '衆'));
      if (net.online && (!T || Date.now() - T.at > 30000)) wbComLoad();
    }
    // 주간 순위 보상 — 지금 내 자리(알면) · 모르면 친 주엔 적어도 맨 아래 칸
    { const cw = card('주간 순위 보상', '월요일에 지난주 순위로 · 서열 칸에서 받기');
      const rk = rankCache[`wb:${wkStr(Date.now())}`]?.r?.me || 0, ti = rk ? WEEK_REW.wb.findIndex(([n]) => rk <= n) : wkTot > 0 ? WEEK_REW.wb.length - 1 : -1;
      const tb = document.createElement('div'); tb.className = 'wb-tiers';
      tb.innerHTML = `<div class="wb-th"><span>순위</span><b>뽑기권</b></div>` + WEEK_REW.wb.map(([n, tix], i) => { const lo = i ? WEEK_REW.wb[i - 1][0] + 1 : 1; return `<div class="${i === ti ? 'on' : ''}"><span>${n === Infinity ? `${lo}위~` : lo === n ? `${n}위` : `${lo}–${n}위`}${i === ti ? `<em>${rk ? `지금 ${rk}위` : '적어도'}</em>` : ''}</span><b>${tix}</b></div>`; }).join('');
      cw(tb);
      if (net.online && !rankCache[`wb:${wkStr(Date.now())}`]) rankLoad('wb').then((r) => { if (r?.me && open === 'social' && keyOf() === 'rival:0') paintWin(); }).catch(() => {});
    }
    B.append(note('주간 점수는 칠 때마다 서버 서열(무림 → 서열 → 이번 주 월드보스)에 올라가요.'));
  } else if (key === 'rival:1') {
    const P = g.S.pvp || { score: 1000, used: 0, day: '', log: [] };
    const used = P.day === String(dayKey(now())) ? P.used : 0, TI = duelTier(P.score);
    // 위 — 내 점수 · 등급 · 다음 등급까지 막대 · 오늘 남은 횟수
    const c0 = card(`<span>대결 점수 ${P.score} <span class="pill duel-tier">${esc(TI.name)}</span></span>`, `내 대결 전투력 ${duelPw(g.power('pvp'))} · 남은 ${Math.max(0, 5 - used)}/5번`);
    { const hd = document.createElement('div'); hd.className = 'duel-head';
      hd.innerHTML = `<div class="duel-tp"><i style="width:${Math.round(TI.p * 100)}%"></i></div><span>${TI.next ? `${esc(TI.next)}까지 ${TI.need}점` : '가장 높은 등급'}</span><span class="duel-tries">${[0, 1, 2, 3, 4].map((k) => `<i class="${k < 5 - used ? 'on' : ''}"></i>`).join('')}</span>`;
      const ab = document.createElement('button'); ab.className = 'btn duel-all'; ab.textContent = '모두 대결'; ab.disabled = used >= 5; ab.onclick = act(duelAll); hd.append(ab);
      c0(hd); }
    pvpFetch(); pvpInbox();
    if ((g.S.favs || []).length) { const cf = card('즐겨찾기 무인', '정보 · 친선 대결(점수와 상관없이)'); for (const f of g.S.favs) cf(R(esc(f.name), '', [['친선', () => { play('click'); friendly(f.uid); }, !net.online], ['정보', () => { play('click'); playerCard(f.uid); }, !net.online]], '友')); }   // v569
    // 상대 카드 — 작은 모습(그 무인의 외형 · 연습 상대는 레벨대로) · 직업 · 레벨 · 전투력 · 쉬움/비슷/어려움 · 이기면/지면 점수
    const myPw = g.power('pvp'), list = document.createElement('div'); list.className = 'duel-list';
    g.pvpOpponents().forEach((o, i) => {
      const edge = pvpEdge(g.S.hero.job, o.f.job), odds = Math.round(g.pvpOdds(o) * 100), [hard, hc] = duelHard(odds), sw = pvpDelta(true, myPw, o.pw).atk, sl = pvpDelta(false, myPw, o.pw).atk;
      const el = document.createElement('div'); el.className = `duel-opp ${hc}`;
      el.innerHTML = `<canvas class="duel-cv" width="180" height="200"></canvas><span class="pill duel-who${o.real ? ' pv-real' : ''}">${o.real ? '무인' : '연습'}</span><div class="duel-oi"><b title="${esc(o.name)}">${esc(o.name)}</b><small>${esc(JOBS[o.f.job].name)} · Lv ${o.f.lv}</small>
        <div class="duel-tags"><span class="duel-chip ${hc}">${hard}</span>${edge ? `<span class="duel-chip ${edge > 0 ? 'easy' : 'hard'} duel-edge">상성 ${edge > 0 ? '유리' : '불리'}</span>` : ''}</div>
        <div class="duel-pw"><span>⚔ ${duelPw(o.pw)}</span>${o.real ? ` <em>${o.score}점</em>` : ''}</div><div class="duel-sd"><span class="w">승 +${sw}</span><span class="l">패 ${sl}</span></div></div>`;
      const cv = el.querySelector('canvas'); cv._d = { job: o.f.job, lv: o.f.lv, eq: lookEqOf(o.lk, o.f.lv), ph: i * 0.7 };
      const bt = document.createElement('div'); bt.className = 'duel-bt';
      [['도전', act(() => duelGo(i)), used >= 5], ...(o.real ? [['정보', () => { play('click'); playerCard(o.uid); }]] : [])].forEach(([lb, fn, dis], k) => { const b = document.createElement('button'); b.className = `btn${k ? '' : ' primary'}`; b.textContent = lb; b.disabled = !!dis; b.onclick = fn; bt.append(b); });   // v568 진짜 상대 정보
      el.append(bt); list.append(el);
    });
    c0(list); duelCvRun();
    c0(note(`병법 상극 — ${['sword', 'spear', 'fist', 'bow', 'mage'].map((j) => JOBS[j].name).join(' → ')} → ${JOBS.sword.name} · 누르는 쪽이 주는 피해 +${PVP_COUNTER_P / 10}% · 나(${JOBS[g.S.hero.job].name})는 ${JOBS[PVP_COUNTER[g.S.hero.job]].name}에게 유리`));
    if (!g.pvpOpponents().some((o) => o.real)) c0(note(net.online ? '점수가 가까운 무인을 찾는 중 — 없으면 연습 상대와 겨뤄요' : '오프라인 — 연습 상대와 겨뤄요'));
    const log = g.S.pvp?.log || [];
    if (log.length) {
      const c1 = card('지난 대결', '방어 = 남이 내 덱에 도전한 것 · 진 방어는 「복수」');
      // v786 내가 건 대결은 같은 상대 · 같은 결과가 잇달으면 한 줄로(「모두 대결」이면 같은 줄이 열 개 쌓였다) · 방어는 하나씩(복수)
      const same = (a, b) => a && b && !a.def && !b.def && a.name === b.name && !!a.win === !!b.win;
      log.forEach((l, li) => {
        if (same(log[li - 1], l)) return;
        let n = 1, sum = l.d; while (same(l, log[li + n])) sum += log[li + n++].d;
        const canRev = l.def && !l.win && l.by && !l.rev && net.online;
        c1(R(`${l.def ? '방어 ' : ''}${l.win ? '승' : '패'} · ${esc(l.name)}${n > 1 ? ` ×${n}` : ''}${l.rev === 1 ? ' <span class="pill pv-real">복수함</span>' : l.rev === 2 ? ' <span class="pill">복수 실패</span>' : ''}`, `${sum >= 0 ? '+' : ''}${sum}`,
          canRev ? [['복수', () => { play('click'); if (used >= 5) { toast('오늘 대결을 다 했어요'); return; } net.pvpDeckOf(l.by).then((opp) => { const r = opp && g.pvpRevenge(li, opp); if (!r) { toast('복수할 수 없어요(상대 덱 없음)'); return; } net.pvpLog(r.oppUid, { name: g.S.nick, win: r.win, d: r.defD, seed: r.d }).catch(() => {}); save(); rankPush(); pvpAt = 0; closeWin(); duelShow(r); }).catch(() => toast('불러오지 못했어요')); }, used >= 5]] : [], l.win ? '승' : '패'));
      });
    }
  } else if (key === 'rival:2') {
    // v549 문파 — 옛 게임과 같은 문파(계정에 하나 · 최대 10명). 만들기 · 코드로 들어가기 · 찾기 · 출석(뽑기권 2 · 은자) · 문파원(서열 프로필)
    // 문파 화면 다시 — 칸 격자(gd-): 없을 때는 문파가 주는 것 · 큰 타일 셋 / 있을 때는 머리(Lv · 경험치) · 토벌 · 수련 · 문파원 카드 · 대화 · 관리
    if (net.online) guildLoad();
    const G = net.online ? guildState.g : null;
    B.classList.add('gd-wb');
    const pic = (n) => `<img src="art/s2/ui/${n}.webp" alt="" loading="lazy" decoding="async">`;
    const box = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };
    const GPER = 500;   // 문파 Lv 하나에 드는 경험치(Game.guildLvOf와 같은 값)
    if (!G) {
      const st = !net.online ? ['off', '오프라인 — 인터넷에 연결되면 열려요'] : guildState.busy ? ['wait', '불러오는 중…'] : ['none', '아직 문파가 없어요 — 계정에 하나(옛 게임 문파도 같아요)'];
      add(box('gd-hero', `<div class="gd-hero-ic">${pic('guild')}</div><div class="gd-hero-t"><h3>문파 <small>최대 10명 · 계정에 하나</small></h3><p>같이 출석하고 · 같이 두목을 깎고 · 같이 수련해요</p><span class="gd-st gd-st-${st[0]}">${st[1]}</span>${net.online ? '' : '<p class="note">문파는 서버에 있어요.</p>'}</div>`));
      const bLv = [2, 3, 4, 5, 6, 7, 8, 9].filter((l) => Game.guildBonus(l) > Game.guildBonus(l - 1)), tix0 = 2 + Game.guildBonus(1), tix1 = 2 + Game.guildBonus(99);
      const perks = [
        ['stamp', '출석', `하루 한 번 · 뽑기권 ${tix0}~${tix1} · 은자 · 문파 경험치 +20`],
        ['raid', '토벌', `주 ${GRAID.weekTries}번 · ${GRAID.fightMs / 1000}초 · 단계마다 뽑기권 ${GRAID.rew.tix} · 은자`],
        ['training', '수련', `오늘 할 일 하나 = 1점 · 한 명당 ${GTRAIN.perMember}점 차면 뽑기권 ${GTRAIN.rew.tix} · 은자`],
        ['letter', '대화', '문파원끼리 실시간 · 토벌 소식도'],
        ['medal', '문파 Lv', `경험치 ${GPER}마다 Lv +1 · 출석 뽑기권 +1(Lv ${bLv.join(' · ')})`],
        ...GD_PERKS(),   // v635
      ];
      add(box('gd-perks', perks.map(([n, t, d]) => `<div class="gd-perk"><i>${pic(n)}</i><b>${t}</b><small>${d}</small></div>`).join('')));
      const shut = !net.online || guildState.busy;
      const tile = (n, name, desc, label, fn) => { const t = box(`gd-tile${shut ? ' off' : ''}`, `<i>${pic(n)}</i><div><b>${name}</b><small>${desc}</small></div>`); const bt = document.createElement('button'); bt.className = 'btn primary'; bt.textContent = label; bt.disabled = shut; bt.onclick = (e) => { e.stopPropagation(); fn(); }; t.append(bt); t.onclick = () => { if (!bt.disabled) fn(); }; return t; };
      const acts = box('gd-acts');
      acts.append(tile('guild', '문파 만들기', '이름 1~16자 · 문주가 돼요', '만들기', () => { play('click'); const n = (prompt('문파 이름(1~16자)') || '').trim(); if (!n) return; ensureNick(); guildDo(() => net.guildCreate(n.slice(0, 16), g.S.nick), '문파를 만들었어요'); }),
        tile('key', '코드로 들어가기', '문파원에게 받은 여섯 자 코드', '들어가기', () => { play('click'); const c = (prompt('문파 코드(6자)') || '').trim(); if (!c) return; ensureNick(); guildDo(() => net.guildJoin(c, g.S.nick), '문파에 들어갔어요'); }),
        tile('map', '문파 찾기', '모집 중 · 자리 남은 문파', '찾기', () => { play('click'); document.querySelector('#gd-find')?.scrollIntoView({ behavior: 'smooth', block: 'start' }); }));
      add(acts);
      if (net.online) {
        const c1 = card('문파 찾기', '모집 중 · 자리 남은 문파'); B.lastElementChild.id = 'gd-find'; B.lastElementChild.classList.add('gd-find');
        if (!guildState.list) c1(note('불러오는 중…'));
        else if (!guildState.list.length) c1(note('지금 모집 중인 문파가 없어요 — 만들어 보세요'));
        else for (const x of guildState.list.slice(0, 20)) c1(R(`${esc(x.name)} <small>${x.n}/10명</small>`, `${esc(x.intro || '')}${x.minLv ? ` · Lv ${x.minLv}부터` : ''} · 경험치 ${unit(x.exp || 0)}`, [['들어가기', () => { play('click'); ensureNick(); guildDo(() => net.guildJoin(x.id, g.S.nick), '문파에 들어갔어요'); }, g.S.hero.lv < (x.minLv || 0)]], '派'));
      }
    } else {
    const dk = S2NetDay(), mine = G.checkins?.[net.uid] === dk, glv = Game.guildLvOf(G.exp), gb = Game.guildBonus(glv), I = guildState.info || {};
    const xpIn = Math.max(0, (G.exp || 0) - (glv - 1) * GPER), isOwner = G.owner === net.uid;
    // 머리 — 이름 · 문파 Lv · 경험치 막대 · 사람 수 · 내 자리 · 출석
    const head = box('card gd-head', `<div class="gd-head-top"><i class="gd-head-ic">${pic('guild')}</i><div class="gd-head-t"><div class="gd-head-n"><b>${esc(G.name)}</b><span class="gd-lv">문파 Lv ${glv}</span><span class="pill ${isOwner ? 'pv-real' : ''}">${isOwner ? '문주' : '문파원'}</span></div><div class="achbar gd-xp"><i style="width:${Math.min(100, (xpIn / GPER) * 100)}%"></i><span>Lv ${glv + 1}까지 ${unit(xpIn)} / ${GPER}</span></div><small>코드 ${G.id} · ${G.memberIds.length}/10명 · 경험치 ${unit(G.exp || 0)}${gb ? ` · 출석 뽑기권 +${gb}` : ''}${I.intro ? ` · 「${esc(I.intro)}」` : ''}</small></div></div>`);
    add(head);
    const chk = R('문파 출석', g.S.gChk === dayKey(now()) ? '오늘은 했어요 · 자정에 새로' : `하루 한 번 — 장비 뽑기권 ${2 + gb}${gb ? `(문파 Lv ${glv} +${gb})` : ''} · 은자 · 문파 경험치 +20${mine ? '(문파 쪽은 오늘 이미)' : ''}`,
      [['출석', () => { play('click'); const r = g.guildCheckin(glv); if (!r) return; save(); play('coin'); toast(`문파 출석 — 뽑기권 ${r.tix} · 은자 ${unit(r.gold)}${r.merit ? ` · 공적 ${r.merit}` : ''}`); sendAdd({ k: 'gchk', gid: g.S.guildId, v: 1, day: S2Net.kstDay() }); paintWin(); paintHud(); }, g.S.gChk === dayKey(now())]], '印');
    chk.classList.add('gd-chk'); if (g.S.gChk === dayKey(now())) chk.classList.add('done'); head.append(chk);
    add(gdSeg());   // v635 본당 · 연공실 · 품앗이 · 겨루기
    if (gdTab !== 'home') gdView(gdTab, G, { add, card, R, note, box, B }); else {
    // v550 문파 토벌 — 이번 주 두목 · 남은 체력 막대 · 내 몫 · 도전 · 단계 보상 · 문파원 피해
    { const ch = g.graidBoss(), D = CHBOSS[ch], RD = guildState.raid || { dmg: {}, names: {}, lv: 0 }, tot = Object.values(RD.dmg || {}).reduce((a, b) => a + b, 0);
      const lvR = RD.lv || Math.max(10, Math.floor(g.S.hero.lv / 10) * 10), ph = raidPhase(tot, graidHp0(lvR)), GS2 = g.graidState(), why = g.canDungeon('graid');
      const rk = Object.entries(RD.dmg || {}).sort((a, b) => b[1] - a[1]), myD = RD.dmg?.[net.uid] || 0, myR = rk.findIndex(([id]) => id === net.uid) + 1, left = Math.max(0, ph.hp - ph.done);
      const cR = card(`문파 토벌 <small>${ch}장 · ${esc(D.name)}</small>`, `${ph.phase}단계 깸 · 토벌 Lv ${lvR}`); B.lastElementChild.classList.add('gd-raid');
      const top = document.createElement('div'); top.className = 'gr-top gd-boss'; top.innerHTML = `<img src="art/s2/chb/chb${ch}.webp" alt="${esc(D.name)}"><div><div class="gd-ph"><b>${ph.phase + 1}단계</b><small>단계마다 체력 ×1.4 · 월요일에 새 두목</small></div><div class="achbar gd-hp"><i style="width:${Math.min(100, (left / ph.hp) * 100)}%"></i><span>${unit(left)} / ${unit(ph.hp)}</span></div><div class="gd-my">내 몫 <b>${unit(myD)}</b>${myD ? ` · ${myR}위 · ${Math.round((myD / Math.max(1, tot)) * 100)}%` : ' · 아직 안 쳤어요'}</div></div>`; cR(top);
      cR(R('도전', `${GRAID.fightMs / 1000}초 · 이번 주 ${GS2.used}/${GRAID.weekTries}번${g.graidSweepCan() ? ` · 소탕 = 이번 주 가장 큰 피해(${unit(GS2.td)})로 바로` : ''}`, [['도전', () => { play('click'); if (!g.enterDungeon('graid')) toast(g.canDungeon('graid') || '들어갈 수 없어요'); }, !!why], ...(g.graidSweepCan() ? [['소탕', act(() => { const r = g.graidSweep(); if (r) { sendAdd({ k: 'graid', gid: g.S.guildId, v: r.dmg, lv: g.S.hero.lv }); addLog(`문파 토벌 소탕 — 피해 ${unit(r.dmg)}`); } return r; })]] : [])], '討'));
      const can = ph.phase - GS2.claimed;
      cR(R('단계 보상', can > 0 ? `${can}단계 받을 수 있어요` : `받은 단계 ${GS2.claimed} · 단계마다 뽑기권 ${GRAID.rew.tix}`, [['받기', act(() => { const r = g.graidClaim(tot, lvR); if (r) { play('coin'); toast(`문파 토벌 ${r.n}단계 — 뽑기권 ${r.tix} · 은자 ${unit(r.gold)}${r.merit ? ` · 공적 ${r.merit}` : ''}`); } return r; }), can <= 0]], '賞'));
      if (rk.length) { const bx = document.createElement('div'); bx.className = 'rk-list gd-rk'; bx.innerHTML = rk.map(([id, v], i) => `<div class="rk-r ${id === net.uid ? 'me' : ''} ${i < 3 ? `top${i + 1}` : ''}" data-uid="${esc(id)}"><b>${i + 1}</b><span>${esc(RD.names?.[id] || '무인')}</span><em>${unit(v)}</em></div>`).join(''); bx.onclick = (e) => { const row = e.target.closest('.rk-r[data-uid]'); if (row) { play('click'); playerCard(row.dataset.uid); } }; cR(bx); }   // v568
    }
    // v552 문파 수련 — 오늘 할 일을 끝낼수록 막대가 찬다 · 다 차면 모두 보상
    { const TR = guildState.train || { pts: {}, names: {} }, tot = Object.values(TR.pts || {}).reduce((a, b) => a + b, 0), goal = GTRAIN.perMember * G.memberIds.length, GT = g.gtrainState(), mineP = g.gtrainPts();
      const cT = card('문파 수련', `내 몫 ${mineP}점 · 월요일에 새로`); B.lastElementChild.classList.add('gd-train');
      const bar = document.createElement('div'); bar.className = 'achbar gd-trbar'; bar.innerHTML = `<i style="width:${Math.min(100, (tot / goal) * 100)}%"></i><span>이번 주 ${unit(tot)} / ${goal}</span>`; cT(bar);
      cT(R('수련 보상', GT.got ? '이번 주는 받았어요' : tot >= goal ? '다 찼어요 — 받기!' : `할 일 하나 = 1점 · 다 차면 뽑기권 ${GTRAIN.rew.tix} · 은자`,
        [['받기', act(() => { const r = g.gtrainClaim(tot, G.memberIds.length); if (r) { play('rare', 4); toast(`문파 수련 — 뽑기권 ${r.tix} · 은자 ${unit(r.gold)}${r.merit ? ` · 공적 ${r.merit}` : ''}`); } return r; }), GT.got || tot < goal]], '修'));
      const rk = Object.entries(TR.pts || {}).sort((a, b) => b[1] - a[1]), mx = Math.max(1, ...rk.map((x) => x[1]));
      if (rk.length) cT(box('gd-trl', rk.map(([id, v]) => `<div class="${id === net.uid ? 'me' : ''}"><span>${esc(TR.names?.[id] || '무인')}</span><i><u style="width:${(v / mx) * 100}%"></u></i><em>${v}</em></div>`).join('')));
    }
    // 문파원 — 카드(직업 · Lv · 전투력 · 오늘 출석) · 누르면 무인 정보(v568)
    const JC = { sword: '#e8c26a', spear: '#e06a5a', fist: '#7cc47a', bow: '#6aa8e0', mage: '#b27ae0' };
    const c1 = card('문파원', `오늘 출석 ${G.memberIds.filter((id) => G.checkins?.[id] === dk).length}/${G.memberIds.length}`); B.lastElementChild.classList.add('gd-mems');
    for (const id of G.memberIds) {
      const p2 = guildState.prof?.[id] || {}, nm = p2.nickname || G.members?.[id] || '무인', jn = JOBS[p2.job]?.name || '', on = G.checkins?.[id] === dk;
      const r = document.createElement('div'); r.className = `row pc-open gd-mem${on ? ' on' : ''}`;
      r.innerHTML = `<i class="gd-av" style="--jc:${JC[p2.job] || '#a8a29e'}">${esc(jn ? jn[0] : nm[0] || '?')}</i><div class="info"><div class="name">${esc(nm)}${id === G.owner ? ' <span class="pill pv-real">문주</span>' : ''}${id === net.uid ? ' <small>(나)</small>' : ''}</div><div class="desc">${p2.lv ? `${esc(jn)} Lv ${p2.lv} · 전투력 ${pwN(p2.power || 0)}` : '새 시즌 기록 없음(옛 게임만)'}</div></div><span class="gd-stamp" title="오늘 출석">${on ? '출석' : '—'}</span>`;
      if (id === net.uid) r.classList.add('gd-me'); r.onclick = (e) => { if (e.target.closest('button')) return; play('click'); playerCard(id); }; c1(r);
    }
    const cc = card('문파 대화', '옛 게임 문파와 같은 방 · 최근 30개'); B.lastElementChild.classList.add('gd-chat');
    { const bx = document.createElement('div'); bx.id = 'gchat'; bx.className = 'gchat'; bx.innerHTML = chatHtml(); bx.onclick = (e) => { talkClick(e, guildState.msgs); }; cc(bx);
      const fm = document.createElement('div'); fm.className = 'gchat-f'; fm.innerHTML = '<input id="gchat-in" maxlength="200" placeholder="문파원에게 한마디(200자)" autocomplete="off"><button class="btn primary" id="gchat-go">보내기</button>'; cc(fm);
      const gin = fm.querySelector('#gchat-in'); gin.value = guildState.draft || ''; gin.oninput = () => { guildState.draft = gin.value; };   // 문파 자료가 와서 창을 다시 그려도 쓰던 글 그대로
      fm.querySelector('#gchat-go').onclick = () => { play('click'); chatSend(); };
      gin.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); chatSend(); } };
      if (gFocus) gin.focus({ preventScroll: true });
      requestAnimationFrame(() => { bx.scrollTop = gAt ?? bx.scrollHeight; bx.dataset.init = 1; chatMarkRead(); }); }
    // 관리 — 부르기 · 코드 · (문주) 소개 · 가입 레벨 · 모집(v573) · 나가기
    const cM = card('문파 관리', isOwner ? '문주만 바꿀 수 있어요' : `코드 ${G.id}`); B.lastElementChild.classList.add('gd-admin');
    cM(R('문파원 부르기', '초대 주소를 보내요 — 그 주소로 들어오면 바로 문파 가입을 물어요', [['공유', () => { play('click'); shareGame(G.id); }]], '招'));   // v596
    cM(R('코드 알려 주기', `문파원을 부를 때 — ${G.id}`, [['복사', () => { play('click'); navigator.clipboard?.writeText(G.id).then(() => toast('코드를 복사했어요'), () => toast(G.id)); }]], '碼'));
    if (isOwner) {
      const set = (o, msg) => { net.guildInfoSet(G, o).then(() => { toast(msg); guildState.at = 0; guildLoad(true); }).catch((e) => toast(e?.code === 'permission-denied' ? '문주만 바꿀 수 있어요' : '바꾸지 못했어요')); };
      cM(R('문파 소개', I.intro ? esc(I.intro) : '찾기 목록에 보일 한 줄(40자)', [['바꾸기', () => { play('click'); const t = prompt('문파 소개(40자)', I.intro || ''); if (t != null) set({ intro: t.trim().slice(0, 40) }, '소개를 바꿨어요'); }]], '介'));
      cM(R('가입 레벨', I.minLv ? `Lv ${I.minLv}부터 들어올 수 있어요` : '누구나', [['바꾸기', () => { play('click'); const t = prompt('가입 레벨(0이면 누구나)', String(I.minLv || 0)); if (t != null) set({ minLv: +t || 0 }, '가입 레벨을 바꿨어요'); }]], '級'));
      cM(R('모집', I.open === false ? '닫힘 — 찾기 목록에 안 보여요(코드로는 들어와요)' : '열림 — 찾기 목록에 보여요', [[I.open === false ? '열기' : '닫기', () => { play('click'); set({ open: I.open === false }, I.open === false ? '모집을 열었어요' : '모집을 닫았어요'); }]], '募'));
    }
    { const lv = R('문파 나가기', '나가면 다시 코드로 들어와야 해요', [['나가기', () => { play('click'); if (!confirm(`「${G.name}」에서 나갈까요?${G.memberIds.length < 2 ? '\n마지막 문파원이라 찾기 목록에서 사라져요.' : isOwner ? '\n문주가 나가면 소개 · 가입 레벨 · 모집은 아무도 못 바꿔요.' : ''}`)) return; guildDo(() => net.guildLeave(G.id).then(() => null), '문파에서 나왔어요'); }]], '出'); lv.classList.add('gd-leave'); cM(lv); }
    }
    }
  } else if (key === 'chat:0') {
    // 전체 대화 — 읽기는 누구나 · 쓰기는 Lv 10부터 · 이름을 누르면 무인 정보
    const cw = card('전체 대화', `모든 무인과 한마디 · 최근 40개 · Lv ${WCHAT.minLv}부터 쓸 수 있어요`);
    const box = document.createElement('div'); box.id = 'wchat'; box.className = 'gchat wchat'; box.innerHTML = worldHtml(); cw(box);
    box.onclick = (e) => { if (talkClick(e, worldState.msgs)) return; const n = e.target.closest('b[data-uid]'); if (n?.dataset.uid && net.online) { play('click'); playerCard(n.dataset.uid); } };
    const can = net.online && g.S.hero.lv >= WCHAT.minLv;
    const fm = document.createElement('div'); fm.className = 'gchat-f'; fm.innerHTML = `<input id="wchat-in" maxlength="${WCHAT.max}" placeholder="${!net.online ? '오프라인' : can ? `모두에게 한마디(${WCHAT.max}자)` : `Lv ${WCHAT.minLv}부터 쓸 수 있어요`}" autocomplete="off"><button class="btn primary" id="wchat-go">보내기</button>`; cw(fm);
    const inp = fm.querySelector('#wchat-in'), go = fm.querySelector('#wchat-go');
    inp.value = worldState.draft; inp.disabled = go.disabled = !can;
    inp.oninput = () => { worldState.draft = inp.value; };
    go.onclick = () => { play('click'); worldSend(); };
    inp.onkeydown = (e) => { e.stopPropagation(); if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); worldSend(); } };
    if (wFocus && can) inp.focus();
    { const nM = Object.keys(muteMap()).length; if (nM) cw(R(`숨긴 무인 ${nM}명`, '이 기기에서만 안 보여요', [['보기', () => { play('click'); mutePop(); }]])); }   // v809
    worldWatch();
    requestAnimationFrame(() => { box.scrollTop = wAt ?? box.scrollHeight; box.dataset.init = 1; });
  } else if (key === 'title:0') {
    // v537 칭호 — 얻은 것 · 못 얻은 것(얻는 법) · 수집 효과 · 하나 달기
    // 칭호마다 카드 — 빛깔 · 작은 무인에 사냥터와 같은 오라(titleAura)를 둘러 미리 보기 · 얻는 법 · 얻음/잠김 · 「달기」
    const own = new Set(g.S.titles || []), n = TITLES.filter((t) => own.has(t.name)).length;
    const c0 = card('칭호 수집 효과', `${n} / ${TITLES.length}개`);
    c0(statGrid(Object.entries(TITLE_EACH).map(([k, v]) => [STATS[k]?.name || k, `+${(v * n / 10).toFixed(0)}%`])));
    c0(note(`칭호 하나마다 ${Object.entries(TITLE_EACH).map(([k, v]) => `${STATS[k]?.name || k} +${v / 10}%`).join(' · ')}`));
    c0(R('다는 칭호', g.S.titleOn ? `「${esc(g.S.titleOn)}」 — 사냥터에서 이름 위에` : '없음', g.S.titleOn ? [['떼기', act(() => g.setTitle(null))]] : [], '稱'));
    const c1 = card('칭호', '장 두목 첫 처치 · 출석 28일');
    const grid = document.createElement('div'); grid.className = 'ttl-grid'; const minis = [];
    for (const t of TITLES) {
      const has = own.has(t.name), on = g.S.titleOn === t.name;
      const el = document.createElement('div'); el.className = `ttl-c${has ? '' : ' no'}${on ? ' on' : ''}`; el.style.setProperty('--tc', t.col); el.dataset.name = t.name;
      const cv = document.createElement('canvas'); cv.width = 120; cv.height = 150; cv.className = 'ttl-cv'; cv.setAttribute('aria-label', `${t.name} 오라 미리 보기`);
      const tx = document.createElement('div'); tx.className = 'ttl-t';
      tx.innerHTML = `<b><i class="ttl-sw"></i><span>${esc(t.name)}</span></b><small>${has ? esc(t.how) : `잠김 — ${esc(t.how)}`}</small><span class="pill ttl-st">${on ? '달고 있음' : has ? '얻음' : '잠김'}</span>`;
      el.append(cv, tx);
      if (has) { const bt = document.createElement('button'); bt.className = 'btn primary ttl-go'; bt.textContent = on ? '달고 있음' : '달기'; bt.disabled = on; bt.onclick = act(() => g.setTitle(t.name)); el.append(bt); }
      grid.append(el); minis.push({ cv, col: t.col, has });
    }
    c1(grid);
    // 작은 무인 + 오라 — 보이는 카드만 초당 15번 · 그래픽 낮음이면 멈춘 모습(1초마다 다시 — 그림이 늦게 받아져도 채워지게) · 창을 닫으면 멈춤
    { const E = g.lookEq(), job = g.S.hero.job, lv = g.S.hero.lv; let last = -1e9;
      const paint = (ts) => {
        if (!grid.isConnected || !open) return;   // 창을 닫거나 다른 칸으로 가면 멈춤
        const low = opt.gfx === 'low';
        if (ts - last > (low ? 1000 : 66)) { last = ts; const T = low ? 0.4 : now() / 1000, vb = PB.getBoundingClientRect();
          for (const m of minis) { const r = m.cv.getBoundingClientRect(); if (document.body.classList.contains('rot') ? r.right < vb.left || r.left > vb.right : r.bottom < vb.top || r.top > vb.bottom) continue;   // v825 돌린 화면은 기기의 좌우가 창의 위아래
            const x = m.cv.getContext('2d'); x.clearRect(0, 0, 120, 150);
            titleAura(x, 60, 140, 1.05, T, m.col);
            drawHero(x, 60, 140, job, lv, { t: low ? 0 : T, scale: 0.95, eq: E });
            m.cv.dataset.n = String((+m.cv.dataset.n || 0) + 1); } }
        requestAnimationFrame(paint);
      }; requestAnimationFrame(paint); }
  } else if (key === 'today:0') {
    // v544 오늘 할 일 — 하루마다 도는 것을 한곳에서: 진행 막대 · 끝남 ✓ · 「가기」로 그 창
    if (g.S.hero.lv >= LEVEL_MAX) { const ce = card('만렙 뒤 할 일', '레벨 뒤에도 강해지는 길 — 누르면 그 창'); for (const [ic, nm, d, go] of egRows()) { const r = R(nm, d, [['가기', () => { play('click'); openKey(go); }]], ic); r.classList.add('eg-row'); ce(r); } }   // v653
    const T = g.today(), open2 = T.filter((x) => x.open), left = open2.filter((x) => !x.done).length;
    const c0 = card('오늘 할 일', left ? `${left}개 남음 · 자정에 새로` : '오늘 할 일을 다 했어요!');
    // v545 하루 상자 — 다 하면 받기(뽑기권 · 은자)
    const TC = g.todayChest(), box = document.createElement('div'), nOpen = open2.length, nDone = nOpen - left;
    box.className = `td-chest ms-tchest ${TC.can ? 'can' : TC.got ? 'got' : 'shut'}`; box.dataset.st = TC.got ? 'opened' : TC.can ? 'ready' : 'closed';   // 상자 그림: 닫힘 · 빛남(열 수 있음) · 열림
    box.innerHTML = `<i class="ms-chest"><img alt="하루 상자" src="art/s2/ui/chest.webp">${TC.got ? '<em>✓</em>' : ''}</i><div class="ms-tc"><b>하루 상자</b><small>${TC.got ? '오늘은 받았어요 · 자정에 새로' : TC.can ? '다 했어요 — 눌러서 열기!' : `${TC.left}개 더 하면 열려요`}</small>${msBar(nOpen ? nDone / nOpen : 1, `${nDone} / ${nOpen}`)}${msChips({ 'ticket:gear': 3, gold: 30 })}</div>`;
    if (TC.can) box.onclick = () => { const r = g.claimToday(); if (!r) return; save(); play('rare', 5); buzz(60); box.classList.add('open'); box.dataset.st = 'opened'; setTimeout(() => { pop('하루 상자', `<div class="td-got"><span><i class="coin t"></i>장비 뽑기권 <b>${r.tix}</b></span><span><i class="coin s"></i>은자 <b>${unit(r.gold)}</b></span></div><p class="note">내일 또 — 자정에 새로</p>`); paintWin(); paintHud(); }, 650); };
    c0(box);
    if (left) {   // v735 지켜볼 싸움이 없는 것은 한 번에
      const ab = R('한 번에 하기', '출석 · 소탕 · 원정 · 동행 · 대결 · 보상 받기 — 싸움을 지켜볼 것만 남겨요', [['모두 하기', act(() => todayDo())]], '全'); ab.classList.add('td-all'); c0(ab);
    }
    const ic = { attend: '印', daily: '日', dungeon: '洞', raid: '討', wboss: '龍', pvp: '鬪', exped: '征', ach: '功' };
    for (const x of T) {
      const prog = x.of ? `<div class="achbar"><i style="width:${(x.n / x.of) * 100}%"></i><span>${x.n} / ${x.of}</span></div>` : x.n ? `받을 것 ${x.n}개` : '받을 것 없음';
      const r = R(x.name, x.open ? prog : `<span class="dn">${esc(x.why)} 열려요</span>`, x.open && !x.done ? [['가기', () => { play('click'); openKey(x.go); }]] : [], x.done ? '✓' : ic[x.id] || '·');
      r.classList.add('td-row', 'ms-row', x.done ? 'ms-done' : 'ms-on'); if (x.done) r.classList.add('td-done'); if (!x.open) r.style.opacity = '.75';
      c0(r);
    }
  } else if (key === 'ach:0') {
    // v538 업적 — 종류마다 지금 단계(진행 막대 · 보상) · 끝난 단계 수 · 모두 받기
    const B = g.books.ach, can = B.claimable();
    const c0 = card('업적', `${ACH.filter((a) => B.get(a.id).got).length} / ${ACH.length} 받음`);
    c0(msAll('ach', can, '받을 업적', '업적'));
    // 종류마다 묶음(작은 제목) · 지금 단계 진행 막대 + 단계 점(●●○○)
    const CATS = [['사냥 · 두목', ['kill', 'combo', 'reach', 'chboss', 'raid', 'wboss']], ['성장', ['level', 'tr', 'stat', 'fate', 'enhance', 'star', 'tower', 'journey']], ['뽑기 · 모음', ['gacha', 'pull', 'coll', 'shard', 'shop']], ['하루 · 함께', ['dungeon', 'today', 'party', 'pass', 'guild', 'graid', 'revenge', 'friendly']]];
    const seen = new Set(CATS.flatMap((x) => x[1])), rest = Object.keys(ACHIEVE).filter((e) => !seen.has(e)); if (rest.length) CATS.push(['그 밖', rest]);
    for (const [cn, evs0] of CATS) {
      const evs = evs0.filter((e) => ACHIEVE[e]), all0 = ACH.filter((a) => evs.includes(a.ev)); if (!evs.length) continue;
      const nCan = all0.filter((a) => B.get(a.id).done && !B.get(a.id).got).length;
      const c1 = card(cn, `${all0.filter((a) => B.get(a.id).got).length} / ${all0.length}단계${nCan ? ` · 받을 ${nCan}` : ''}`);
      for (const ev of evs) {
        const list = ACH.filter((a) => a.ev === ev), cur = list.find((a) => !B.get(a.id).got) || list.at(-1), st = B.get(cur.id), all = list.every((a) => B.get(a.id).got), nGot = list.filter((a) => B.get(a.id).got).length;
        const pr = ev === 'level' ? Math.min(1, g.S.hero.lv / +cur.cond.split('>=')[1]) : cur.best ? (st.done ? 1 : Math.min(1, g.achBest(ev) / +cur.cond.split('>=')[1])) : Math.min(1, (st.p || 0) / cur.need);
        const progTxt = ev === 'level' ? `Lv ${g.S.hero.lv} / ${cur.cond.split('>=')[1].trim()}` : cur.best ? (st.done ? '달성' : `${ev === 'combo' ? '최고 ' : ''}${unit(g.achBest(ev))} / ${cur.cond.split('>=')[1].trim()}`) : `${unit(st.p || 0)} / ${unit(cur.need)}`;   // v571 최고형
        const dots = `<span class="ms-dots" role="img" aria-label="${nGot}/${list.length}단계">${list.map((a) => `<i class="${B.get(a.id).got ? 'on' : B.get(a.id).done ? 'can' : ''}"></i>`).join('')}</span>`;
        const can1 = st.done && !st.got;
        const r = R(`${esc(cur.name)} <small>${nGot}/${list.length}단계</small>`,
          all ? `<div class="ms-prog"><span class="ms-ok">✓ 모두 끝냄</span>${dots}</div>` : `<div class="ms-prog">${msBar(pr, progTxt)}${dots}</div>${msChips(msRew(cur))}`,
          all ? [] : [['받기', act(() => g.claimMission('ach', cur.id)), !can1]], all ? '✓' : can1 ? 'i:medal:★' : 'i:medal:功');
        r.classList.add('ms-row', all ? 'ms-done' : can1 ? 'ms-can' : 'ms-on'); if (can1) r.classList.add('can');
        c1(r);
      }
    }
  } else if (key === 'shop:0') {
    // 상점 — 날마다 은자로 사는 물건(하루 살 수 있는 수 · 자정에 새로) · 맨 위는 값 없는 덤(띠 카드) · 아래는 물건 카드 진열대
    // 카드마다 .row 그대로(.name · .desc · .btn) — 큰 그림 · 양 · 값(은자 동전 · 모자라면 붉게) · 남은 수 점 · 다 사면 「품절」 도장
    const L = g.shopState(), gold = W.gold || 0;
    const c = card('오늘의 상점 · 자정에 새로', `<span class="sh-gold"><img alt="" src="art/s2/ui/silver.webp">${unit(gold)}</span><span class="sh-clock" id="sh-clock">${shopLeftTxt()}</span>`);
    const ic = { free: 'i:chest:덤', gear: 'i:pull:裝', weapon: 'i:pullw:兵', pal: 'i:pullp:友', relic: 'i:pullr:靈', stone: 'i:stone:石', time: 'i:time:時', exped: 'i:exped:征', restore: 'i:reset:復' };
    const gv = (give) => Object.entries(give).map(([k, n]) => `${ATTEND_NAME[k] || (k === 'ticket:exped' ? '원정권' : k)} ${n}`).join(' · ');
    const buy = (x, n) => act(() => { const r = g.shopBuy(x.id, n); if (r) { setTimeout(() => toast(`${gv(r.give)} 받음${r.gold ? ` · 은자 −${unit(r.gold)}` : ''}`), 0); } return r; });
    const grid = document.createElement('div'); grid.className = 'sh-grid';
    for (const x of L) {
      if (x.id === 'free') { const r = R(x.name, x.left ? `${gv(x.give)} · 하루 한 번 그냥 드려요` : '오늘은 받았어요 · 내일 또', [['받기', buy(x, 1), !x.left]], ic.free); r.classList.add('sh-free'); if (x.left) r.classList.add('can'); c(r); continue; }
      if (x.lock) { const r = R(x.name, `<span class="sh-amt" title="${gv(x.give)}">×${unit(Object.values(x.give)[0])}</span><span class="sh-x"> · </span><span class="sh-lockt">${esc(x.lock)} · 하루 ${x.limit}</span>`, [['잠김', () => {}, true]], ic[x.id] || '·'); r.classList.add('sh-card', 'sh-lock'); r.dataset.id = x.id; grid.append(r); continue; }   // v656 레벨이 모자라면 잠긴 채로
      const most = x.cost > 0 ? Math.min(x.left, Math.floor(gold / x.cost)) : x.left, short = x.left > 0 && gold < x.cost;
      const btns = [['사기', buy(x, 1), !x.can]]; if (x.limit > 1) btns.push(['모두', buy(x, Math.max(1, most)), most < 2]);
      const pips = `<i class="sh-pips" aria-hidden="true">${Array.from({ length: x.limit }, (_, i) => `<b class="${i < x.left ? 'on' : ''}"></b>`).join('')}</i>`;
      const desc = x.left
        ? `<span class="sh-amt" title="${gv(x.give)}">×${unit(Object.values(x.give)[0])}</span><span class="sh-x"> · </span><span class="sh-price${short ? ' sh-short' : ''}"><img alt="" src="art/s2/ui/silver.webp">은자 ${unit(x.cost)}</span><span class="sh-x"> · </span><span class="sh-left">${pips}<em>남은 ${x.left}/${x.limit}</em></span>`
        : `<span class="sh-amt" title="${gv(x.give)}">×${unit(Object.values(x.give)[0])}</span><span class="sh-done">오늘은 다 샀어요</span><span class="sh-x"> · </span><span class="sh-left">${pips}<em>남은 0/${x.limit}</em></span>`;
      const r = R(x.name, desc, btns, ic[x.id] || '·'); r.classList.add('sh-card'); r.dataset.id = x.id;
      if (!x.left) { r.classList.add('sh-out'); const st = document.createElement('span'); st.className = 'sh-stamp'; st.textContent = '품절'; r.append(st); }
      else if (short) r.classList.add('sh-poor');
      grid.append(r);
    }
    c(grid);
    c(note('값은 무인 레벨을 따라 올라요. 다 사도 사냥 두 시간 몫쯤이에요.'));
    shopClockOn();
  } else if (key === 'mail:0') {
    // v635 전서구 함(ml-) — 놓친 임무 · 현상수배 · 대결 주간 · 선물 · 14일 지나면 저절로 받는다(v748)
    const ML = g.mailList(), DAYM = 86400000, c = card('우편함', `받을 우편 ${ML.length} · 14일 지나면 저절로 받아요`);
    const take = (fn, what) => { const w0 = { ...g.S.wallet }, r = fn(); if (!r) return false; play('coin');
      const t = [msGot(w0, g.S.wallet), r.rew.exp ? `경험치 +${unit(r.rew.exp)}` : ''].filter(Boolean).join(' · '); setTimeout(() => toast(`${what(r)} 받음${t ? ` — ${t}` : ''}`), 0); return true; };
    if (ML.length) {
      const sum = {}; for (const m of ML) for (const [k, n] of Object.entries(m.rew)) sum[k] = (sum[k] || 0) + n;
      const r = R('모두 받기', `${ML.length}통${msChips(sum, true)}`, [['모두 받기', act(() => take(() => g.mailClaimAll(), (x) => `우편 ${x.n}통`))]], 'i:chest:賞');
      r.classList.add('ms-all', 'ms-can', 'ml-all'); c(r);
    }
    for (const m of ML) {
      const ago = Math.max(0, Math.floor((g.now - m.at) / DAYM)), left = Math.max(1, Math.ceil((m.exp - g.now) / DAYM));
      const r = R(esc(m.title), `<span class="ml-when">${ago ? `${ago}일 전` : '오늘'} · <em class="${left <= 2 ? 'ml-soon' : ''}">${left}일 남음</em></span>${msChips(m.rew, true)}`, [['받기', act(() => take(() => g.mailClaim(m.id), () => '우편'))]], 'i:letter:郵');
      r.classList.add('ml-row'); r.dataset.id = String(m.id); c(r);
    }
    if (!ML.length) { const e = document.createElement('div'); e.className = 'ml-empty'; e.innerHTML = '<img alt="" src="art/s2/ui/letter.webp"><b>우편이 없어요</b>'; c(e); }
    c(note('못 받은 일일 · 주간 임무와 현상수배, 지난 대결 주간 보상, 선물이 여기로 와요.'));
  } else if (key === 'shop:1') {
    // v635 교환소(ex-) — 명성(대결) · 공적(문파) · 혈전패(월드보스)로 바꾸기 · 물건마다 주간 한도(월요일에 새로) · 남은 재화는 넘어간다
    //   위: 세 재화 칸(누르면 그 재화 진열대) · 가운데: 버는 곳 한 줄(가기) · 아래: 상점과 같은 물건 카드(값은 그 재화 그림)
    const C = EX_CUR[exCur] ? exCur : (exCur = 'fame'), CU = EX_CUR[C], have = g.exCoin(C), L = g.exState(C);
    const c = card('교환소 · 월요일에 새로', `<span class="sh-clock" id="ex-clock">${exLeftTxt()}</span>`);
    const seg = document.createElement('div'); seg.className = 'seg rk-seg ex-seg'; seg.setAttribute('role', 'tablist');
    for (const id of EX_IDS) { const X = EX_CUR[id], b = document.createElement('button'); b.className = id === C ? 'on' : ''; b.dataset.cur = id; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(id === C));
      b.innerHTML = `<img alt="" src="art/s2/ui/${X.icon}.webp">${X.name} <b>${unit(g.exCoin(id))}</b>`; b.onclick = () => { play('click'); exCur = id; paintWin(); }; seg.append(b); }
    c(seg);
    const E = EX_EARN[C], how = C === 'fame' ? `대결 이기면 ${E.win} · 지면 ${E.lose} · 지난주 등급 보상 때 ${E.week[0]}~${E.week.at(-1)}`
      : C === 'merit' ? `문파 출석 ${E.checkin} · 토벌 한 번 ${E.graidTry} · 토벌 단계마다 ${E.graidPhase} · 수련 보상 ${E.gtrain}`
      : `월드보스 한 번 ${E.try} · 공동 토벌 단계마다 ${E.community} · 지난주 순위 보상 때 ${E.week.at(-1)[1]}~${E.week[0][1]}`;
    const meNo = C === 'merit' && !g.S.guildId, gv = (give) => Object.entries(give).map(([k, n]) => `${EX_GIVE_NAME[k] || k} ${n}`).join(' · ');
    c(R(`${CU.name} 버는 곳`, meNo ? '문파에 들면 모여요 · 무림 → 문파' : how, [...(L.some((x) => x.can) ? [['모두 바꾸기', act(() => { const r = g.exBuyCur(C); if (r) { play('coin'); setTimeout(() => toast(`${r.n}번 바꿈 — ${gv(r.give)} · ${CU.name} −${unit(r.paid)}`), 0); } return r; })]] : []), ['가기', () => { play('click'); openKey(CU.go); }]], CU.gly));   // v745 모두 바꾸기
    const buy = (x, n) => act(() => { const r = g.exBuy(C, x.id, n); if (r) { play('coin'); setTimeout(() => toast(`${gv(r.give)} 받음 · ${CU.name} −${unit(r.paid)}`), 0); } return r; });
    const EXI = { 'ticket:gear': 'i:pull:裝', 'ticket:weapon': 'i:pullw:兵', 'ticket:pal': 'i:pullp:友', 'ticket:relic': 'i:pullr:靈', 'ticket:time': 'i:time:時', 'ticket:exped': 'i:exped:征', 'item:stone': 'i:stone:石', 'item:restore': 'i:reset:卷', 'item:shard': 'i:shard:片', 'item:heart': 'i:realm:心' };
    const grid = document.createElement('div'); grid.className = 'sh-grid ex-grid';
    for (const x of L) {
      const most = Math.min(x.left, Math.floor(have / x.price)), short = x.left > 0 && have < x.price;
      const btns = [['바꾸기', buy(x, 1), !x.can]]; if (x.limit > 1) btns.push(['모두', buy(x, Math.max(1, most)), most < 2]);
      const pips = `<i class="sh-pips" aria-hidden="true">${Array.from({ length: x.limit }, (_, i) => `<b class="${i < x.left ? 'on' : ''}"></b>`).join('')}</i>`;
      const amt = `<span class="sh-amt" title="${gv(x.give)}">×${unit(Object.values(x.give)[0])}</span><span class="sh-x"> · </span>`;
      const desc = x.left
        ? `${amt}<span class="sh-price${short ? ' sh-short' : ''}"><img alt="" src="art/s2/ui/${CU.icon}.webp">${CU.name} ${unit(x.price)}</span><span class="sh-x"> · </span><span class="sh-left">${pips}<em>이번 주 ${x.left}/${x.limit}</em></span>`
        : `${amt}<span class="sh-done">다 바꿨어요</span><span class="sh-x"> · </span><span class="sh-left">${pips}<em>이번 주 0/${x.limit}</em></span>`;
      const r = R(x.name, desc, btns, EXI[Object.keys(x.give)[0]] || '·'); r.classList.add('sh-card'); r.dataset.id = x.id;
      if (!x.left) { r.classList.add('sh-out'); const sp = document.createElement('span'); sp.className = 'sh-stamp'; sp.textContent = '품절'; r.append(sp); }
      else if (short) r.classList.add('sh-poor');
      grid.append(r);
    }
    c(grid);
    c(note(`${CU.name}은 ${CU.from}에서 모여요. 쓰지 않은 것은 다음 주로 넘어가요.`));
    exClockOn();
  } else if (key === 'bounty:0') {
    // 현상수배 — 날마다 사냥 목표 셋(진행 막대 · 보상 · 받기) · 셋 다 끝내면 상자 · 자정에 새로
    const BS = g.bountyState(), gv = (give) => Object.entries(give).map(([k, n]) => `${ATTEND_NAME[k] || k} ${n}`).join(' · ');
    const c = card('현상수배', BS.left ? `${BS.left}개 남음 · 자정에 새로` : '오늘 셋 다 끝냈어요!');
    const PIC = { 'ticket:gear': 'pull', 'item:stone': 'stone' };
    for (const x of BS.list) {
      const title = x.kind === 'stage' ? `${x.ch}장 ${x.k}칸부터 — ${esc(x.mob)} 무리` : x.kind === 'kill' ? '아무 칸 — 몹 사냥' : '두목 사냥';
      const how = x.kind === 'stage' ? `${x.ch}장 ${x.k}칸이나 그 다음 칸에서 몹 ${x.need}마리` : x.kind === 'kill' ? `어디서든 몹 ${x.need}마리` : `칸 두목 깨기 · 사냥터 두목 처치 ${x.need}번`;
      const art = x.art ? `art/s2/mob/${x.art.split(':')[1]}.webp` : 'art/s2/ui/atk.webp';
      const el = document.createElement('div'); el.className = `bty-card${x.can ? ' can' : ''}${x.got ? ' got' : ''}`; el.dataset.i = String(x.i);
      el.innerHTML = `<div class="bty-pic${x.art ? '' : ' ui'}"><img alt="${esc(x.mob || '몹')}" loading="lazy" src="${art}"><i>懸賞</i></div><div class="bty-mid"><b>${title}</b><small>${how}</small><div class="bty-bar"><i style="width:${Math.round((x.n / x.need) * 100)}%"></i><span>${x.n} / ${x.need}</span></div><em><img alt="" src="art/s2/ui/silver.webp">은자 ${unit(x.gold)} · <img alt="" src="art/s2/ui/${PIC[x.rew.k] || 'chest'}.webp">${gv({ [x.rew.k]: x.rew.n })}</em></div>`;
      const b = document.createElement('button'); b.className = 'btn primary'; b.textContent = x.got ? '받음' : '받기'; b.disabled = !x.can;
      b.onclick = act(() => { const r = g.bountyClaim(x.i); if (r) { play('coin'); setTimeout(() => toast(`현상금 — 은자 ${unit(r.gold)}${Object.keys(r.give).length ? ` · ${gv(r.give)}` : ''}`), 0); } return r; });
      if (x.kind === 'stage' && !x.can && !x.got) { const T = g.stage(), to = x.target; if (T.idx < to && T.top >= to) { b.textContent = '이 칸으로'; b.classList.remove('primary'); b.disabled = false; b.onclick = act(() => goCell(to, `${x.ch}장 ${x.k}칸으로 옮겼어요`)); } }   // v713 그 칸보다 앞에서 사냥하면 안 차는데 가는 길이 없었다
      el.append(b); c(el);
    }
    const CH = BS.chest, box = document.createElement('div'); box.className = `bty-chest td-chest ${CH.can ? 'can' : CH.got ? 'got' : ''}`;
    box.innerHTML = `<img alt="" src="art/s2/ui/chest.webp"><div><b>현상수배 상자</b><small>${CH.got ? '오늘은 받았어요 · 자정에 새로' : CH.can ? '셋 다 끝냈어요 — 눌러서 열기!' : `${BS.left}개 더 끝내면 열려요`}</small><span>${gv(CH.give)}</span></div>`;
    if (CH.can) box.onclick = act(() => { const r = g.bountyChest(); if (r) { play('rare', 5); buzz(60); setTimeout(() => toast(`현상수배 상자 — ${gv(r.give)}`), 0); } return r; });
    c(box);
    c(note('사냥하면 저절로 차요. 목표는 자정(한국 시각)에 새로 나와요 — 안 받은 현상금은 우편으로 가요.'));
  } else if (key === 'pass:0') {
    // 강호 패스 — 4주 시즌 · 놀면 점수 · 100점마다 한 단(값 없이 누구나) · 단 칸을 눌러 받는다
    const P = g.passState(), nCan = P.rewards.filter((x) => x.state === 'can').length, dd = Math.floor(P.endsInMs / 86400000), hh = Math.floor((P.endsInMs % 86400000) / 3600000);
    const PIC = { 'ticket:gear': 'pull', 'ticket:weapon': 'pullw', 'ticket:pal': 'pullp', 'ticket:relic': 'pullr', 'item:stone': 'stone', 'ticket:time': 'time', 'ticket:exped': 'exped', goldMin: 'silver' };
    const rwName = (rw) => Object.entries(rw).map(([k, n]) => (k === 'goldMin' ? `은자 사냥 ${n}분 몫` : `${ATTEND_NAME[k] || (k === 'ticket:exped' ? '원정권' : k)} ${n}`)).join(' · ');
    const gotName = (r) => [Object.keys(r.give).length ? rwName(r.give) : '', r.gold ? `은자 ${unit(r.gold)}` : ''].filter(Boolean).join(' · ');
    const c = card(`강호 패스 ${P.no}시즌`, `${dd ? `${dd}일 ` : ''}${hh}시간 남음`);
    const head = document.createElement('div'); head.className = 'pass-head';
    head.innerHTML = `<div class="pass-tier">${P.tier}<small>/${PASS.tiers}단</small></div><div class="pass-prog"><div class="pass-bar"><i style="width:${P.into}%"></i></div><div class="pass-sub"><span>${P.tier >= PASS.tiers ? '끝까지 올랐어요' : `다음 단까지 ${P.into}/${P.need}`}</span><span>오늘 ${P.dayPts}/${P.dayCap}</span></div></div>`;
    const all = document.createElement('button'); all.className = 'btn primary'; all.textContent = nCan > 1 ? `모두 받기 ${nCan}` : '모두 받기'; all.disabled = !nCan;
    all.onclick = act(() => { const L = g.passClaimAll(); if (L.length) setTimeout(() => toast(L.length === 1 ? `${L[0].tier}단 — ${gotName(L[0])} 받음` : `패스 ${L.length}단 보상 받음`), 0); return L.length > 0; });
    head.append(all); c(head);
    { const p0 = g.passSt().pts; clearInterval(passIv); passIv = setInterval(() => { if (!onKey('pass:0')) { clearInterval(passIv); passIv = 0; return; } if (g.passSt().pts !== p0) paintWin(); }, 1000); }   /* v836 창을 열어 둔 채 사냥으로 점수가 차도 줄 · 단 · 「모두 받기」가 열 때 그대로였다(닫았다 열어야 켜짐) — 길잡이 「강호 패스 보상 받기」로 와서 기다리는 사람이 그랬다 */
    const tr = document.createElement('div'); tr.className = 'pass-track'; tr.id = 'pass-track';
    for (const x of P.rewards) {
      const ks = Object.keys(x.reward), big = ks.length > 1, k0 = ks[0], b = document.createElement('button');
      b.className = `pass-tile ${x.state}${big ? ' big' : ''}${x.tier === P.tier + 1 ? ' next' : ''}`; b.dataset.tier = String(x.tier);
      b.setAttribute('aria-label', `${x.tier}단 ${rwName(x.reward)}${x.state === 'got' ? ' 받음' : x.state === 'can' ? ' 받기' : ' 잠김'}`);
      b.innerHTML = `<i class="pass-n">${x.tier}단</i><img alt="" loading="lazy" src="art/s2/ui/${big ? 'chest' : PIC[k0] || 'chest'}.webp"><b>${big ? '큰 상자' : k0 === 'goldMin' ? `${x.reward[k0]}분` : `×${x.reward[k0]}`}</b>`;
      b.onclick = x.state === 'can' ? act(() => { const r = g.passClaim(x.tier); if (r) setTimeout(() => toast(`${r.tier}단 — ${gotName(r)} 받음`), 0); return r; })
        : () => { play('click'); toast(x.state === 'got' ? `${x.tier}단 — 받았어요` : `${x.tier}단 — ${rwName(x.reward)} · ${x.tier * P.need}점부터`); };
      tr.append(b);
    }
    c(tr);
    requestAnimationFrame(() => { if (passX !== null) { tr.scrollLeft = passX; return; } const t = tr.querySelector('.pass-tile.can') || tr.querySelector('.pass-tile.next') || tr.lastElementChild; if (t) tr.scrollLeft = t.offsetLeft - tr.offsetLeft - (tr.clientWidth - t.offsetWidth) / 2; });
    c(note('시즌이 끝나면 처음부터 다시 — 안 받은 보상은 우편으로 가요(14일).'));
    const c2 = card('점수 모으기', `하루 ${P.dayCap}점까지 · ${P.need}점마다 한 단`);
    const pl = document.createElement('div'); pl.className = 'pass-pts';
    pl.innerHTML = [['일일 임무 받기', PASS_PTS.daily], ['주간 임무 받기', PASS_PTS.weekly], ['출석', PASS_PTS.attend], ['수련동 깨기', PASS_PTS.dungeon], ['스테이지 두목', PASS_PTS.stage], [`사냥 ${g.huntEvery()}마리`, PASS_PTS.hunt], ['월드보스', PASS_PTS.wboss], ['대결', PASS_PTS.duel], ['동행 토벌', PASS_PTS.party]].map(([n, v]) => `<div>${n}<b>+${v}</b></div>`).join('');
    c2(pl);
  } else if (key === 'fest:0') { festPane(card, R, note);   // v636 강호 축제
  } else if (key === 'attend:0') {
    const A = g.attendState(), can = g.canAttend();
    const c = card('출석', `${A.n % ATTEND_DAYS || (A.n ? ATTEND_DAYS : 0)}/${ATTEND_DAYS}일${A.cycle ? ` · ${A.cycle}바퀴 끝` : ''}`);
    c(R(can ? `오늘 출석 — ${g.attendNext()}일째` : '오늘은 출석했어요', can ? attendLabel(ATTEND[g.attendNext()]) : '내일 다시(한국 시각 자정)', [['출석', () => { play('click'); attendPop(); }, !can]], 'i:stamp:出'));
    const box = document.createElement('div'); box.innerHTML = attendGrid(); c(box.firstChild);
  } else if (key === 'mission:0') {
    { const lp = g.loopState();   // v827 잇는 임무 — 길잡이가 기다리는 동안 · 다 끝낸 뒤
      if (lp.on && lp.id) {
        const c2 = card('잇는 임무', `${lp.n + 1}번째 · 끝없이 이어져요`);
        const r2 = R(loopLabel(lp), `${msBar(lp.done ? 1 : lp.p / lp.need, lp.done ? '끝 — 받기' : `${lp.p} / ${lp.need}`)}${msChips({ gold: lp.gold, ...(lp.tixLeft > 0 ? { 'ticket:gear': 1 } : {}) }, true)}`, lp.done ? [['받기', () => loopTake()]] : lp.go ? [['가기', () => loopTap(lp)]] : [], 'i:mission:▶');
        r2.classList.add('quest-row', 'ms-row', lp.done ? 'ms-can' : 'ms-on', 'now', 'lp-row'); c2(r2);
        c2(note(lp.tixLeft > 0 ? `임무 하나마다 은자 · 오늘 처음 ${lp.tixDay}번은 장비 뽑기권도 1장씩(${lp.tixLeft}번 남음)` : `오늘 뽑기권 ${lp.tixDay}장을 다 받았어요 — 내일까지는 은자만`));
      } }
    const cur = guideCurrent(g.S.q.guide), c = card('길잡이', cur ? `지금 ${gdNo(cur.id)} / ${GUIDE.length}` : '다 끝냄');
    const gGot = (q) => (g.S.q.guide[q.id]?.got ? 1 : 0);   // v691 지금 할 것부터 · 끝낸 것은 아래로
    for (const q of [...GUIDE].sort((a, b) => gGot(a) - gGot(b))) {
      const s = g.S.q.guide[q.id], now2 = cur && q.id === cur.id, can1 = !!(now2 && s?.done && !s?.got), lvT = q.ev === 'level' ? +q.cond.split('>=')[1] : 0;
      const prog = s?.got ? '<span class="ms-ok">✓ 받음</span>' : now2 ? msBar(can1 ? 1 : lvT ? g.S.hero.lv / lvT : (s?.p || 0) / q.need, can1 ? '끝 — 받기' : lvT ? `Lv ${g.S.hero.lv} / ${lvT}` : `${s?.p || 0} / ${q.need}`) : '';
      const r = R(`${gdNo(q.id)}. ${guideLabel(q)}`, `${prog}${s?.got ? '' : msChips(msRew(q, 'gold'))}`, can1 ? [['받기', () => onGuide()]] : now2 && q.go && !['hunt', 'fate'].includes(q.go) ? [['가기', () => { play('click'); guideGo(q); }]] : [], s?.got ? '✓' : now2 ? 'i:mission:▶' : '·');
      r.classList.add('quest-row', 'ms-row', s?.got ? 'ms-done' : can1 ? 'ms-can' : now2 ? 'ms-on' : 'ms-lock'); if (now2) r.classList.add('now'); c(r);
    }
  } else if (key === 'mission:1' || key === 'mission:2') {
    const book = key === 'mission:1' ? 'daily' : 'weekly', list = key === 'mission:1' ? DAILY_MISSIONS : WEEKLY_MISSIONS;
    const c = card(key === 'mission:1' ? '일일 임무' : '주간 임무', key === 'mission:1' ? '매일 자정에 새로' : '월요일에 새로');
    const canIds = g.books[book].claimable(); if (canIds.length >= 2) c(msAll(book, canIds, '받을 임무', key === 'mission:1' ? '일일 임무' : '주간 임무'));
    for (const q of list) {
      const s = g.books[book].get(q.id), can1 = s.done && !s.got, p = Math.min(s.p || 0, q.need);
      const r = R(q.id === 'd_star' && g.starHigh() ? '성혼 또는 정예 3번' : guideLabel(q), `${s.got ? '<span class="ms-ok">✓ 받음</span>' : msBar(p / q.need, `${unit(p)} / ${unit(q.need)}`)}${msChips(msRew(q))}`, !s.done && MS_GO[q.id] ? [['가기', () => { play('click'); openKey(MS_GO[q.id]); }]] : [['받기', act(() => g.claimMission(book, q.id)), !s.done || s.got]], s.got ? '✓' : `i:mission:${s.done ? '!' : '·'}`);
      r.classList.add('ms-row', s.got ? 'ms-done' : can1 ? 'ms-can' : 'ms-on'); if (can1) r.classList.add('can'); if (!s.done && MS_GO[q.id]) r.querySelector('.btn').classList.remove('primary'); c(r);
    }
  } else if (key === 'mission:3') {
    // 설정 정리(op-) — 묶음 다섯(방치 · 절전 → 화면 → 진동 → 계정 · 저장 → 알림 · 소식) · 켜고 끄는 줄은 알약 스위치(켜짐 = 금빛, 글 「켜짐/꺼짐」은 그대로) · 맨 아래 판 번호
    const sec = (title, sub, id) => { const c = card(title, sub); const el = B.lastElementChild; el.classList.add('op-sec'); el.dataset.op = id; return c; };
    const sw = (r, on) => { const b = r.querySelector('.btn'); b.classList.add('op-sw'); b.classList.toggle('on', on); b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', String(on)); const t = b.textContent; b.innerHTML = `<i class="op-kn" aria-hidden="true"></i><span class="op-st">${t}</span>`; r.classList.add('op-tg'); return r; };
    const tg = (label, k, desc, ic) => sw(R(label, desc, [[opt[k] ? '켜짐' : '꺼짐', () => { opt[k] = !opt[k]; saveOpt(); if (k === 'big') bigSync(); play('click'); if (k === 'bgm') bgm(chapterOf(g.zoneLv())); paintWin(); paintHud(); }]], ic), !!opt[k]);
    if (net.isAdmin()) { const r = R('신고함', repN ? `확인할 신고 ${repN}건` : '전체 · 문파 대화에서 신고된 말 — 지우기 · 입막음 · 풀기', [['열기', () => { play('click'); repPop(); }]], '告'); r.classList.toggle('can', repN > 0); const cO = sec('운영자', '', 'op'); cO(r); cO(R('익명 기록 요약', '그만둔 기기가 며칠째에 멈췄는지 · 창마다 열어 본 비율', [['보기', () => { play('click'); statPop(); }]], 'i:meter:錄')); }   // v813 · v820
    const cI = sec('방치 · 절전', '', 'idle');
    // v779 하는 일이 여덟 줄이라 안 읽혔다 → 두 줄 + 「하는 일 모두」
    cI(tg('자동 성장(방치)', 'autoGrow', '1분마다 알아서 — 보상 받기 · 소탕 · 뽑기권 · 강화 · 전직까지 <button type="button" class="op-more">하는 일 모두</button>', '育'));
    B.querySelector('.op-more').onclick = (e) => { e.stopPropagation(); play('click'); pop('자동 성장이 하는 일', AG_DO.map(([k, v]) => `<div class="ds-r op-do"><span>${k}</span><b>${v}</b></div>`).join('')); };
    if (opt.autoGrow) cI(tg('단약 자동', 'bfAuto', '자동 성장이 꺼진 단약(청심단 · 재물부 · 혈기단)을 저절로 먹어요 — 하루 3번씩 · 끄면 직접 먹어요', '丹'));   // v634
    if (opt.autoGrow) cI(tg('자동 성장 — 은자 쓰기', 'agGold', '끄면 은자가 드는 무공 올리기 · 강화 · 성혼(잃는 것 없는 것만) · 마스터리 · 경지 · 강호행 열기는 건너뛰어요(보상 · 뽑기권 · 하루 일 · 강호행 두목 도전 · 무한 탑만)', '銀'));
    if (opt.autoGrow) cI(tg('자동 성장 — 쌓인 재화 쓰기', 'agSpend', '교환소(명성 · 공적 · 혈전패) · 축제 교환 · 우편 · 남는 원정권 · 시간 티켓(사냥 몫) · 심법 구슬(경지 · 강호행 줄 — 나아질 때만 바꿈 · 잠근 줄은 그대로)도 저절로 써요 — 끄면 모아 둬요', '兌'));   // v682
    cI(tg('절전', 'saver', `${g.S.hero.lv < SAVER_NEW_LV ? '5분' : '2분'} 동안 손대지 않으면 화면을 어둡게 · 덜 그림(사냥은 그대로)`, '眠'), tg('화면 켜 두기(방치)', 'wake', wakeOK() ? '손전화가 저절로 화면을 끄지 않게 — 켜 두면 계속 사냥(절전과 같이 쓰면 배터리 덜 씀)' : '이 브라우저는 지원하지 않아요 — 꺼져도 돌아오면 방치 보상', '燈'));   // v578 · v586
    const dOn = g.S.dodge !== false;   // v540
    cI(sw(R('두목 패턴 자동 피하기', dOn ? '자동 전투 때 붉은 범위 밖으로 비켜요' : '붉은 범위는 회피 단추(점프 위 · Shift)로 직접 · 터지기 직전에 피하면 완벽 회피(피해 ×1.3) · 장 두목을 처음 깨면 강화석 +50', [[dOn ? '켜짐' : '꺼짐', () => { g.setDodge(g.S.dodge === false); play('click'); save(); paintWin(); }]], '避'), dOn));
    const c1 = sec('화면', '', 'screen');
    c1(R('그래픽', opt.gfx === 'low' ? '낮음(배터리 아낌 · 흙먼지 · 은자 연출 끔)' : '높음', [['바꾸기', () => { opt.gfx = opt.gfx === 'low' ? 'high' : 'low'; saveOpt(); paintWin(); }]], '畵'));
    c1(tg('글자 크게', 'big', '창과 카드의 글자 · 단추를 크게(들판은 그대로)', '大'));   // v762
    c1(R('피해 숫자', { all: '전부', crit: '치명만', off: '끄기' }[opt.nums], [['바꾸기', () => { opt.nums = { all: 'crit', crit: 'off', off: 'all' }[opt.nums]; saveOpt(); paintWin(); }]], '數'));
    c1(tg('화면 흔들림', 'shake', '큰 무공 · 두목 패턴 · 당겨짐', '搖'), tg('피해 측정기', 'dps', '들판 왼쪽 위에 초당 피해 · 분당 처치', '測'), tg('두목전 결과 자동 진행', 'autoNext', '칸 두목은 창 없이 띠로 지나가고 · 다른 결과 창은 3초 뒤 저절로 닫힘', '進'));
    { const ir = installRow(R); if (ir) c1(ir); }   // v808
    if (document.documentElement.requestFullscreen) c1(R('전체 화면', fsEl() ? '켜짐' : '주소창 없이 화면을 다 쓴다(안드로이드 · 컴퓨터)', [[fsEl() ? '끄기' : '켜기', () => { play('click'); goFull(!fsEl()); setTimeout(paintWin, 300); }]], '全'));
    // v629 컴퓨터 화면 고정 — 가로 틀(높이 720)을 창 크기에 맞춰 키움 / 끄면 창 전체를 그대로(예전처럼)
    if (pcFramed || (matchMedia('(pointer: fine)').matches && matchMedia('(hover: hover)').matches)) c1(R('컴퓨터 화면 고정', pcFramed ? '켜짐 — 가로 화면을 창 크기에 맞춰 키워요' : '꺼짐 — 창 전체를 그대로 써요', [[pcFramed ? '끄기' : '켜기', () => { play('click'); save(); try { localStorage.setItem('ifu-s2-pcfix', pcFramed ? '0' : '1'); } catch { /* 저장 못 하면 이번만 */ } (pcFramed ? window.top : window).location.replace(`${pcFramed ? 'index.html' : 'pc.html'}${location.search}`); }]], '屏'));
    const c0 = sec('진동', '', 'vib');
    c0(tg('진동', 'vib', '치명타 · 큰 무공 · 두목 고비 · 맞을 때 · 쓰러질 때(휴대폰)', '震'));
    if (navigator.vibrate) c0(R('진동 세기', `${VIB_K_NAME[opt.vibK] ?? '보통'} — 울리는 길이 ×${VIB_K[opt.vibK] ?? 1}`, [['바꾸기', () => { opt.vibK = ((opt.vibK ?? 1) + 1) % 3; saveOpt(); play('click'); buzz(VIB.sk4); paintWin(); }]], 'i:vib:强'));
    const c3 = sec('계정 · 저장', net.online ? (net.isGoogle() ? `Google · ${esc(net.email())}` : '이 기기만(Google 미연결)') : net.status === 'connecting' ? '연결 중…' : '오프라인 — 이 기기에만 저장', 'acct');
    c3(R('Google 연결', net.isGoogle() ? '연결됨 — 다른 기기에서도 Google로 들어오면 이어서 해요' : '연결해 두면 기기를 바꾸거나 지워도 되살려요', [[net.isGoogle() ? '다른 계정' : '연결', () => { play('click'); if (net.isGoogle()) net.switchTo(null).then((d) => (d ? applyCloud(d) : toast('그 계정에는 새 시즌 진행이 없어요'))).catch((e) => toast(e?.message || '바꾸지 못했어요')); else linkGoogle(); }, !net.online]], 'G'));
    c3(R('저장 코드', '계정 없이 글자 한 줄로 옮기기', [['복사', () => { play('click'); exportCode(); }], ['붙여넣기', () => { play('click'); importCode(); }]], '碼'));
    if (cloudHold && cloudD) c3(R('서버에 더 새 진행이 있어요', '고를 때까지 서버에 올리지 않아요', [['고르기', () => { play('click'); cloudAsk(Number(localStorage.getItem(SAVE_KEY + '.at') || 0)); }]], '雲'));   // v685
    { let bad = null; try { bad = localStorage.getItem(BAD_KEY); } catch { /* 못 씀 */ } if (bad) c3(R('읽지 못한 저장', '열리지 않은 옛 저장을 따로 남겨 뒀어요 — 복사해 두면 살펴볼 수 있어요', [['복사', () => { play('click'); navigator.clipboard.writeText(bad).then(() => toast('복사했어요')).catch(() => toast('복사하지 못했어요')); }], ['지우기', () => { play('click'); localStorage.removeItem(BAD_KEY); paintWin(); }]], '破')); }
    c3(R('서버에 저장', net.cloudAt ? `마지막 ${new Date(net.cloudAt).toLocaleString()} · 3분마다 저절로` : '3분마다 저절로 올려요', [['지금 저장', act(() => { cloudPush(true).then((ok) => toast(ok ? '서버에 저장했어요' : '저장하지 못했어요(오프라인?)')); return true; }), !net.online]], '雲'));
    c3(R('서열 이름', g.S.nick ? esc(g.S.nick) : '아직 없음 — 서버에 올릴 때 정해져요', [['바꾸기', () => { play('click'); const n = prompt('서열에 보일 이름(1~12자)', g.S.nick || ''); if (n == null) return; if (g.setNick(n)) { save(); rankPush(); toast('이름을 바꿨어요'); } else toast('1~12자로 적어 주세요'); paintWin(); }]], '名'));   // v547
    if (g.S.guildId) c3(R('함께 상태', togStateTxt(), [['지금 알리기', () => { play('click'); const t = Date.now(); if (t - togForceAt < 10000) { toast('방금 알렸어요 — 조금 뒤에 다시'); return; } togForceAt = t; togBeat(true); }]], '伴'));   // v649 실서버 점검용
    c3(R('버그 신고', '이상한 것을 적어 보내면 고칠 때 봐요', [['적기', () => { play('click'); bugPop(); }]], 'i:letter:報'));   // v810
    { const on = statOn();   // v820
      c3(sw(R('익명 플레이 기록', on ? '며칠째 · 레벨 · 가장 멀리 간 칸 · 열어 본 창 · 판 번호 · 보낸 날짜와 시각만 보내요 — 이름 · 계정은 담지 않고, 게임을 고치는 데만 써요' : '보내지 않아요 — 보냈던 기록도 지워요', [[on ? '켜짐' : '꺼짐', () => { play('click'); opt.stat = !on; saveOpt(); statKnown(); if (on) statOff(); toast(on ? '익명 기록을 껐어요 — 보냈던 기록도 지워요' : '익명 기록을 켰어요'); paintWin(); }]], 'i:meter:錄'), on)); }
    const rs = R('새로 시작', '새 시즌 진행을 지우고 처음부터', [['처음부터', () => pop('새로 시작할까요?', '<p class="note">새 시즌 진행을 지워요(서버 저장도 새 진행으로 덮여요). 옛 게임 진행은 그대로예요. 남겨 두려면 먼저 「저장 코드 → 복사」.</p>', [['아니요', null], ['예', () => { frozen = true; localStorage.removeItem(SAVE_KEY); localStorage.removeItem(SAVE_KEY + '.at'); localStorage.removeItem(PREV_KEY); location.reload(); }]])]], 'i:reset:新');
    rs.classList.add('op-danger'); c3(rs);
    c3(R('옛 게임(무림방치)', '예전 진행은 그대로 열려요 — 새 기능은 여기 새 시즌에만 들어가요', [['열기', () => { save(); (pcFramed ? window.top : window).location.href = 'classic.html'; }]], '舊'));
    const c4 = sec('알림 · 소식', '', 'news');
    if (updV) c3(R('새 판이 나왔어요', '받으면 잠깐 다시 열려요 — 진행은 그대로', [['지금 받기', () => { play('click'); updGo(); }]], '新'));   // v688
    { const k = noteKind(APPED), v = !!opt.capNote && !noteDenied();   // v854
      if (k) c4(sw(R('방치 보상 알림', noteDenied() ? '이 브라우저에서 알림이 막혀 있어요 — 브라우저(앱) 설정에서 허용하면 켤 수 있어요' : k === 'app' ? '다 차면 알림 하나 — 게임을 꺼 두어도 와요(브라우저가 정하는 때라 늦을 수 있어요)' : '다 차면 알림 하나 — 게임이 다른 탭이나 뒤에 켜져 있는 동안', [[v ? '켜짐' : '꺼짐', () => { play('click'); noteFlip(!v); }]], 'i:chest:報'), v)); }
    c4(R('업데이트 소식', `새로 생긴 것 — 지금 판 v${NEWS_V}`, [['보기', () => { play('click'); newsPop(NEWS, true); }]], 'i:mission:新'));   // v560
    c4(R('친구에게 알리기', '게임 주소를 보내요 — 공유 창이 없으면 주소를 복사', [['공유', () => { play('click'); shareGame(); }]], 'i:letter:友'));   // v595
    if (matchMedia('(hover: hover) and (pointer: fine)').matches) { const cK = sec('자판', '', 'keys'); cK(R('창', '<b>1</b> 캐릭터 · <b>2</b> 장비 · <b>3</b> 무공 · <b>4</b> 동료 · <b>5</b> 던전 · <b>6</b> 지도 · <b>7</b> 임무 · <b>8</b> 무림 · <b>9</b> 설정<br><b>←</b> <b>→</b> 옆 칸 · <b>Esc</b> 닫기', [], '鍵'), R('싸움', '<b>←</b> <b>→</b> 움직이기 · <b>Space</b> 점프 · <b>↓</b> 내려가기 · <b>Shift</b> 회피 · <b>Q</b> 무공 · <b>Del</b> 자동 켜고 끄기', [], '戰')); }   // v736
    const ft = document.createElement('div'); ft.className = 'op-foot';
    ft.innerHTML = `<b class="op-name">${esc(document.title || '방치형키우기')}</b><span class="op-ver">${esc(BUILD)}</span><small>새 시즌은 계속 고쳐 가요 — 숫자 · 화면이 바뀔 수 있어요.</small>`;
    B.append(ft);
  }
  };
  const secs = M[2][tab]?.[3] === 'pick' ? null : M[2][tab]?.[2];   // 고르는 칸은 key(고른 묶음) 하나만 그린다
  if (!secs) paintKey(key);
  else {   // v815 합친 칸 — 맨 위에 묶음 이름 줄(누르면 그 묶음으로 · 점은 묶음마다) · 그 아래 묶음을 차례로
    const jr = document.createElement('nav'); jr.className = 'jump'; jr.setAttribute('aria-label', '이 칸의 묶음'); B.append(jr);   // nav — div면 「둘째 div」 셈에 걸려 카드 하나짜리 칸도 두 단이 된다(v738)
    for (const [nm, k] of secOrder(secs)) {
      const n0 = B.children.length; paintKey(k); const a = B.children[n0]; if (!a) continue;
      for (let i = n0; i < B.children.length; i++) B.children[i].dataset.sk = k;   // 어느 묶음의 것인지(시험 · 꾸밈이 묶음 하나만 고를 때)
      a.dataset.sec = k; const b = document.createElement('button'); b.dataset.sec = k; b.textContent = nm; b.onclick = () => { play('click'); secScroll(k, true); }; jr.append(b);
    }
    { const T = [...B.querySelectorAll(':scope > [data-sec]')]; if (T.length === 2 && Math.abs(T[0].offsetTop - T[1].offsetTop) < 24) jr.remove(); }   // v854 넓은 화면의 상점 · 교환소 — 둘 다 첫 화면에 나란히 보인다(점은 위 칸에 있다)
    navDots();
  }
  rl2Pv(key, B);   // v634 전투력 미리보기
}
// 가방 그림 칸 — 누르면 그 칸에 낌(지금 게임의 .inv-grid · .inv-tile)
// v521 장비 비교 창 — 이 장비 능력치와 지금 낀 것과의 차이(+초록 · −빨강) · 장착 · 잠금 · 분해
// ── v528 강화 창 ── 낀 장비 하나: 오르는 스탯(지금 → 성공하면) · 필요한 것 / 가진 것 · 강화 · 성혼 — 눌러도 창이 닫히지 않는다
const COST_NAME = { gold: '은자', 'item:stone': '강화석', 'item:restore': '복구 주문서' };
const have = (cost) => cost.every((c2) => (g.S.wallet[c2.k] || 0) >= c2.n);
const costTxt = (cost) => cost.map((c2) => { const h = g.S.wallet[c2.k] || 0; return `<span class="ct${h >= c2.n ? '' : ' dn'}">${COST_NAME[c2.k] || c2.k} ${unit(c2.n)}</span>`; }).join(' · ');
const fmtStat = (k, v) => (STATS[k]?.kind === 'rate' ? `${(v / 10).toFixed(1)}%` : unit(v));
function diffTxt(a, b) { return Object.keys(b).filter((k) => (b[k] || 0) !== (a[k] || 0)).map((k) => `${STATS[k]?.name || k} +${fmtStat(k, (b[k] || 0) - (a[k] || 0))}`).join(' · '); }
function statRows(a, b) {
  return Object.keys({ ...a, ...b }).map((k) => { const d = (b[k] || 0) - (a[k] || 0); return `<div class="cmp-r"><span>${STATS[k]?.name || k}</span><b>${fmtStat(k, a[k] || 0)}</b><em class="${d > 0 ? 'up' : ''}">${d > 0 ? `→ ${fmtStat(k, b[k])}` : '–'}</em></div>`; }).join('');
}
const COST_ICO = { gold: 'silver', 'item:stone': 'stone', 'item:restore': 'reset' };   // v626 재료 그림(art/s2/ui)
function needRows(cost) {
  const tight = document.documentElement.classList.contains('h500');   // v836 낮은 화면(가로로 든 손전화)은 한 칸 폭이 209px뿐 — 모자랄 때는 「부족 · 사냥」만(가진 것 = 필요 − 부족) · 넉넉할 때 가진 것은 한 단위로(5.4만 · 1.2억). 그래도 길면 아랫줄로 접힌다(index.html)
  return `<div class="need">${cost.map((c2) => { const h = g.S.wallet[c2.k] || 0, lack = h < c2.n, have = `<i class="nw">가진 것 ${tight ? unitC(h) : unit(h)}</i>`; return `<div class="need-r ${lack ? 'no' : 'ok'}" data-gqmat="${c2.k}" data-gqneed="${c2.n}" role="button" tabindex="0"><span>${COST_ICO[c2.k] ? `<img src="art/s2/ui/${COST_ICO[c2.k]}.webp" alt="">` : ''}${COST_NAME[c2.k] || c2.k}</span><b>${unit(c2.n)}</b><small>${lack ? `${tight ? '' : `${have} · `}<i class="nw">부족 ${unit(c2.n - h)}</i>${c2.k === 'gold' ? `<i class="need-hunt nw">사냥 ${huntFor(c2.n - h)}</i>` : ''}` : have}</small></div>`; }).join('')}</div>`;   // v678 은자는 사냥 몇 분 몫인지도
}
const pctTxt = (pm) => `${(pm / 10).toFixed(pm % 10 ? 1 : 0)}%`;
// v626 ★ — 열까지는 작은 별(한 줄 다섯) · 넘으면 숫자
const starPips = (n) => (n > 10 ? `<span class="en-sn">★${n}</span>` : n > 0 ? `<span class="en-pips" aria-label="★${n}">${[Math.min(5, n), Math.max(0, n - 5)].filter(Boolean).map((k) => `<i>${'★'.repeat(k)}</i>`).join('')}</span>` : '<span class="en-s0">★0</span>');
const enRing = (pm, cls = '') => `<div class="en-ring ${cls}" style="--p:${(pm / 10).toFixed(1)}"><b>${pctTxt(pm)}</b><small>성공</small></div>`;
let enhProt = false, enhScroll = true;   // v652 ★20부터 복구 주문서 보호(기본 켬)
// v531 대장간 연출 — 결과는 먼저 정해 두고(엔진), 화면은 망치질 · 숨 고르기 · 터짐으로 보여 준다. 누르면 건너뜀.
//   kind 'enh' | 'star' · rs: 결과 목록(여러 번이면 차례로) · after: 끝나고
function forgeFx(kind, sl, rs, before, after, done) {
  const sh = $('modal').querySelector('.sheet'), G = g.S.gear, it = G.eq[sl];
  const ov = document.createElement('div'); ov.className = `forge ${kind}`;
  const many = rs.length > 1;
  ov.innerHTML = `<div class="fg-stage"><div class="fg-ring"></div><div class="fg-glow"></div><img class="fg-item" src="${eqIcon(sl, it)}" alt=""><svg class="fg-ham" viewBox="0 0 64 64"><path d="M6 20l14-14 10 10-14 14z" fill="#cbd5e1" stroke="#1f2937" stroke-width="2"/><path d="M22 26l30 30" stroke="#8b5a2b" stroke-width="7" stroke-linecap="round"/></svg><div class="fg-sparks"></div></div>
    <div class="fg-txt"><small>${kind === 'enh' ? `+${before.enh} → +${before.enh + 1}` : `★${before.star} → ★${before.star + 1}`}</small><b>${kind === 'enh' ? '강화 중…' : '성혼 중…'}</b><em></em></div>
    <div class="fg-tally">${many ? rs.map(() => '<i></i>').join('') : ''}</div><div class="fg-skip">누르면 건너뛰기</div>`;
  sh.append(ov);
  const st = ov.querySelector('.fg-stage'), txt = ov.querySelector('.fg-txt b'), sub = ov.querySelector('.fg-txt small'), em = ov.querySelector('.fg-txt em'), sparks = ov.querySelector('.fg-sparks');
  const timers = []; let skipped = false;
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));
  const spark = (n, col) => { for (let i = 0; i < n; i++) { const p = document.createElement('i'); const a = Math.random() * Math.PI * 2, d = 40 + Math.random() * 90; p.style.cssText = `--x:${Math.cos(a) * d}px;--y:${Math.sin(a) * d}px;--c:${col};--t:${0.4 + Math.random() * 0.5}s`; sparks.append(p); setTimeout(() => p.remove(), 1000); } };
  const finish = () => { for (const t of timers) clearTimeout(t); ov.remove(); done(); };
  ov.onclick = () => { if (skipped) return finish(); skipped = true; for (const t of timers) clearTimeout(t); show(rs.length - 1, true); later(900, finish); };
  const per = many ? 520 : 1250;
  let lvl = kind === 'enh' ? before.enh : before.star;
  const show = (i, last) => {
    const r = rs[i], ok = kind === 'enh' ? r === true : r === 'ok';
    if (kind === 'enh') { if (ok) lvl++; } else if (r === 'ok') lvl++; else if (r === 'down') lvl--; else if (r === 'break') lvl = 0;
    ov.classList.remove('ok', 'no', 'down', 'brk', 'big'); void ov.offsetWidth;
    const big = ok && (kind === 'enh' ? lvl >= 10 && lvl % 5 === 0 : lvl >= 15);
    ov.classList.add(ok ? 'ok' : r === 'break' ? 'brk' : r === 'down' ? 'down' : 'no'); if (big) ov.classList.add('big');
    txt.textContent = ok ? (big ? '대성공!' : '성공!') : r === 'break' ? '파괴!' : r === 'down' ? '하락…' : '실패';
    sub.textContent = kind === 'enh' ? `+${lvl}` : r === 'break' ? '★ 파괴됨' : `★${lvl}`;
    if (ok) { spark(big ? 46 : 26, big ? '#fde68a' : '#facc15'); play(big ? 'rare' : 'clear', 5); } else if (r === 'break') { spark(30, '#f87171'); play('burst'); } else play('fail');
    const tl = ov.querySelectorAll('.fg-tally i'); if (tl[i]) tl[i].className = ok ? 'o' : 'x';
    if (last || i === rs.length - 1) { const okN = rs.filter((x) => x === true || x === 'ok').length; em.innerHTML = many ? `${rs.length}번 중 <b>${okN}</b>번 성공` : ok ? after() : ''; }
  };
  const strike = (i) => { st.classList.remove('hit'); void st.offsetWidth; st.classList.add('hit'); spark(6, '#fbbf24'); play('hit'); };
  rs.forEach((_, i) => {
    const t0 = i * per;
    if (!many) { later(t0 + 120, () => strike(i)); later(t0 + 420, () => strike(i)); later(t0 + 720, () => { strike(i); play('tense'); ov.classList.add('hold'); }); later(t0 + 1050, () => { ov.classList.remove('hold'); show(i); }); }
    else { later(t0 + 120, () => strike(i)); later(t0 + 360, () => show(i)); }
  });
  later(rs.length * per + (many ? 900 : 1400), () => { if (!skipped) { ov.classList.add('done'); later(1300, finish); } });   // 결과를 잠깐 보여 주고 강화 창으로
}
// 동행 토벌 — 고른 단계 · 고른 동행(uid) · 받아 둔 덱(uid → 덱)
let partyTier = 0, partySel = [], ptRaf = 0;
const ptStop = () => { cancelAnimationFrame(ptRaf); ptRaf = 0; };
// 동행 자리의 작은 무인들 — 창이 열려 있는 동안만 그린다(닫거나 다른 칸으로 가면 멈춤) · 낮은 그래픽이면 한 번만
function ptRun(box) {
  ptStop();
  const cvs = [...box.querySelectorAll('canvas')], low = opt.gfx === 'low';
  const draw = (ts) => { for (const [i, cv] of cvs.entries()) { const d = cv._d; if (!d || !JOBS[d.job]) continue; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); drawHero(x, cv.width / 2, cv.height - 4, d.job, d.lv || 1, { t: low ? 0 : ts / 1000 + i * 0.4, scale: 0.95, eq: d.eq }); cv.dataset.n = String((+cv.dataset.n || 0) + 1); } };
  draw(0); if (low) { for (const ms of [300, 1000, 2500, 6500]) setTimeout(() => { if (open && box.isConnected) draw(0); }, ms); return; }   // v846 낮은 그래픽은 한 번만 그리므로 — 그림이 늦게 와도 채워지게
  let last = -1e9; const loop = (ts) => { if (!open || !box.isConnected) { ptRaf = 0; return; } if (ts - last > 60) { last = ts; draw(ts); } ptRaf = requestAnimationFrame(loop); }; ptRaf = requestAnimationFrame(loop);
}
const partyDecks = {}, partyPwMemo = new Map(), partyBusy = new Set();
const partyPw = (d) => { if (d.pw) return d.pw; if (!partyPwMemo.has(d)) partyPwMemo.set(d, g.deckPower(d)); return partyPwMemo.get(d); };
// 결과 — 세 무인이 나란히(대결 화면처럼 그 무인의 외형으로) · 피해 몫 막대 · 보상
function partyShow(r) {
  const who = [{ name: '나', job: g.S.hero.job, lv: g.S.hero.lv, eq: g.lookEq() }, ...r.allies.map((a) => ({ ...a, eq: Object.fromEntries(SLOTS.map((sl) => [sl, { slot: sl, g: a.lk && a.lk[sl] != null ? a.lk[sl] : Math.min(6, Math.floor(a.lv / 25)), up: 0, subs: [] }])) }))];
  const bars = who.map((w, i) => `<div class="pty-b"><span>${esc(w.name)} <small>${esc(JOBS[w.job]?.name || '')} Lv ${w.lv}</small></span><div class="pty-bar"><i class="pty-c${i}" style="width:${Math.max(1, r.share[i])}%"></i></div><b>${r.share[i].toFixed(1)}%</b></div>`).join('');
  const RW = r.rewards, left = Math.max(0, 100 - Math.round((r.dmg.reduce((a, b) => a + b, 0) * 100) / r.hp0));
  const html = `<div class="pty-res"><canvas class="pty-cv" width="${who.length * 150}" height="190" style="aspect-ratio:${who.length * 150}/190"></canvas><div class="pty-side">
    <div class="pty-t ${r.cleared ? 'win' : 'lose'}">${r.cleared ? '토벌 성공' : '토벌 실패'} <small>${r.cleared ? `${(r.timeMs / 1000).toFixed(1)}초` : `두목 체력 ${left}% 남음`}</small></div>${bars}
    ${RW ? `<div class="td-got pty-got">${RW.first ? `<span class="pill pv-real">${RW.n > 1 ? `${RW.n}단계` : '처음'}</span>` : ''}<span>뽑기권 <b>${RW.tix}</b></span><span>강화석 <b>${RW.stones}</b></span>${RW.pal ? `<span>동료 뽑기권 <b>${RW.pal}</b></span>` : ''}</div>` : `<p class="note">${r.allies.length < PARTY.allies ? '동행을 더 데려가거나 ' : ''}전투력을 올려 다시 가요 · 오늘 ${r.left}번 남음</p>`}</div></div>`;
  pop(`동행 토벌 · ${r.tier}단계`, html);
  const sh = $('modal').querySelector('.sheet'); sh.classList.add('wide');
  const cv = sh.querySelector('.pty-cv'); if (!cv) return;
  const x = cv.getContext('2d'), t0 = now();
  const tick = () => {
    if (!cv.isConnected || !modalOn()) return;
    x.clearRect(0, 0, cv.width, cv.height);
    who.forEach((w, i) => { if (!JOBS[w.job]) return; x.save(); if (!r.cleared) x.globalAlpha = 0.55; drawHero(x, 75 + i * 150, 178, w.job, w.lv || 1, { t: (now() - t0) / 1000 + i * 0.4, scale: 1.7, eq: w.eq }); x.restore(); });
    requestAnimationFrame(tick);
  };
  tick();
  addLog(`동행 토벌 ${r.tier}단계 ${r.cleared ? '성공' : '실패'}`);
}
// v567 무인 정보 — 서열에서 줄을 누르면: 그 무인의 모습(고른 외형) · 직업 · 레벨 · 전투력 · 대결 점수 · 이번 주 월드보스 · 문파
// 남의 외형 — 부위마다 보이는 등급(lk)이 있으면 그대로, 없으면 레벨로 어림
const lookOf = (lk, lv) => Object.fromEntries(SLOTS.map((sl) => [sl, { slot: sl, g: lk?.[sl] ?? Math.min(6, Math.floor((lv || 1) / 25)), up: 0, subs: [] }]));
// 서열 단상의 작은 무인 하나 — data-job · data-lv · data-lk · data-sil(그림자: 흰 빛 한 겹)
let rkScratch = null;
function rkDraw(cv, T) {
  const x = cv.getContext('2d'), W = cv.width, H = cv.height, d = cv.dataset, i = +d.i || 0, job = JOBS[d.job] ? d.job : 'sword', lv = +d.lv || 1;
  let lk = null; try { lk = d.lk ? JSON.parse(d.lk) : null; } catch { lk = null; }
  x.clearRect(0, 0, W, H);
  const gr = x.createRadialGradient(W / 2, H - 8, 4, W / 2, H - 8, W * 0.46); gr.addColorStop(0, d.sil ? 'rgba(255,255,255,.08)' : ['#fde04766', '#e5e7eb55', '#f0abfc55'][i]); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, W, H);
  const o = { t: d.sil ? 0 : T + i * 0.45, scale: 1.55, eq: lookOf(lk, lv) };
  if (d.sil) { const s = (rkScratch ||= document.createElement('canvas')); s.width = W; s.height = H; const sx = s.getContext('2d'); drawHero(sx, W / 2, H - 6, job, lv, o); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = d.sil === 'row' ? ['rgba(253,224,71,.4)', 'rgba(229,231,235,.34)', 'rgba(240,171,252,.34)'][i] : 'rgba(255,255,255,.2)'; sx.fillRect(0, 0, W, H); x.drawImage(s, 0, 0); }
  else drawHero(x, W / 2, H - 6, job, lv, o);
  // 가장자리를 흐리게 — 경지 기운(옅은 빛 판)이 작은 칸에서 네모로 잘려 보이지 않게
  x.save(); x.globalCompositeOperation = 'destination-in';
  const fx = x.createLinearGradient(0, 0, W, 0); fx.addColorStop(0, 'rgba(0,0,0,0)'); fx.addColorStop(0.24, '#000'); fx.addColorStop(0.76, '#000'); fx.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = fx; x.fillRect(0, 0, W, H);
  const fy = x.createLinearGradient(0, 0, 0, H); fy.addColorStop(0, 'rgba(0,0,0,0)'); fy.addColorStop(0.1, '#000'); x.fillStyle = fy; x.fillRect(0, 0, W, H); x.restore();
  d.n =String((+d.n || 0) + 1);
}
function playerCard(uid) {
  pop('무인 정보', '<p class="note">불러오는 중…</p>');
  const wait = $('modal').querySelector('.sheet .note'), mine = () => wait.isConnected && !$('modal').classList.contains('hidden');   // v684 기다리는 사이 다른 창을 열었으면 덮지도 닫지도 않는다
  net.playerCard(uid).then((p) => {
    const M = $('modal'); if (!mine()) return;
    const body = M.querySelector('.mbody, .body, #modal-body') || M.querySelector('div:last-child');
    if (!p) { toast('기록이 없어요'); closeModal(); return; }
    const eq = lookOf(p.lk, p.lv);
    const html = `<div class="pc"><canvas width="240" height="260"></canvas><div class="pc-i"><b>${esc(p.nickname || '무인')}${uid === net.uid ? ' <small>(나)</small>' : ''}</b><span>${esc(JOBS[p.job]?.name || '')} · Lv ${p.lv}</span>
      <div class="pc-g"><span>전투력</span><em>${pwN(p.power || 0)}</em><span>대결</span><em>${p.pvpScore ?? p.pvp ?? '-'}${p.pvpScore != null ? ` · ${esc(tierName(p.pvpScore))}` : ''}</em><span>월드보스(주)</span><em>${unit(p.wbScore || 0)}</em>${p.stage ? `<span>가장 멀리</span><em>${cellName(p.stage)}</em>` : ''}<span>문파</span><em>${p.guildId ? esc(p.guildId) : '없음'}</em></div></div></div>`;
    closeModal();
    const acts = uid === net.uid ? [['확인', null]] : [[g.isFav(uid) ? '즐겨찾기 빼기' : '즐겨찾기', () => { const r2 = g.toggleFav(uid, p.nickname); save(); toast(r2 === null ? '즐겨찾기는 20명까지' : r2 ? '즐겨찾기에 넣었어요' : '즐겨찾기에서 뺐어요'); }], ['친선 대결', () => friendly(uid)], ['확인', null]];   // v569
    pop('무인 정보', html, acts);
    const cv = $('modal').querySelector('.pc canvas'); if (cv && JOBS[p.job]) { const x = cv.getContext('2d'); let t0 = now(); const tick = () => { if (!cv.isConnected || !modalOn()) return; x.clearRect(0, 0, 240, 260); drawHero(x, 120, 245, p.job, p.lv || 1, { t: (now() - t0) / 1000, scale: 2.5, eq }); requestAnimationFrame(tick); }; tick(); }
  }).catch(() => { if (!mine()) return; toast('불러오지 못했어요'); closeModal(); });
}
const tierName = (sc) => { const T = [[2150, '현경'], [1850, '화경'], [1600, '초절정'], [1400, '절정'], [1250, '고수'], [1100, '중수'], [0, '하수']]; return (T.find(([m]) => sc >= m) || T.at(-1))[1]; };
// v569 친선 대결 — 그 무인의 방어 덱과(점수 · 횟수 그대로 · 기록 남지 않음)
function friendly(uid) {
  net.pvpDeckOf(uid).then((opp) => { const r = opp && g.pvpFriendly(opp); if (!r) { toast('겨룰 수 없어요(방어 덱 없음)'); return; } closeModal(); closeWin(); duelShow(r); }).catch(() => toast('불러오지 못했어요'));
}
// v559 무공 모두 올리기 결과 — 무공마다 Lv 전 → 후 · 쓴 은자 · 전투력
function kitAllPop(r) {
  const rows = r.per.map((x, i) => { const sk = skillById(x.id); return `<div class="ea-r" style="--d:${0.1 + i * 0.06}s"><span style="color:${sk?.col || '#fff'}">${esc(sk?.name || x.id)}</span><b>Lv ${x.from}</b><i>→</i><b class="up">Lv ${x.to}</b></div>`; }).join('');
  pop('무공 모두 올리기', `<div class="ea-sum"><span>올림 <b>${r.n}</b>번</span><span>은자 <b>${unit(r.gold)}</b></span></div><div class="ea-list">${rows}</div><div class="ea-pw">전투력 ${pwN(r.pw0)} → <b>${pwN(r.pw1)}</b>${r.pw1 > r.pw0 ? ` <em>▲ ${unit(r.pw1 - r.pw0)}</em>` : ''}</div>`);
  play('rare', 3); addLog(`무공 모두 올리기 — ${r.n}번 · 은자 ${unit(r.gold)}`);
}
// v543 모두 강화 결과 — 칸마다 +전 → +후가 하나씩 오르고 · 전투력 · 쓴 재료
function enhAllPop(r) {
  const rows = r.per.map((x, i) => `<div class="ea-r" style="--d:${0.1 + i * 0.08}s"><img src="${eqIcon(x.slot, g.S.gear.eq[x.slot])}" alt=""><span>${SLOT_NAME[x.slot]}</span><b>+${x.from}</b><i>→</i><b class="up">+${x.to}</b></div>`).join('');
  pop('모두 강화', `<div class="ea-sum"><span>성공 <b>${r.ok}</b></span><span>실패 <b>${r.fail}</b></span><span>은자 <b>${unit(r.gold)}</b></span><span>강화석 <b>${unit(r.stones)}</b></span></div>
    <div class="ea-list">${rows || '<p class="note">오른 칸이 없어요(모두 실패)</p>'}</div>
    <div class="ea-pw">전투력 ${pwN(r.pw0)} → <b>${pwN(r.pw1)}</b>${r.pw1 > r.pw0 ? ` <em>▲ ${unit(r.pw1 - r.pw0)}</em>` : ''}</div>`);
  play(r.per.length ? 'rare' : 'fail', 3); if (r.per.length) buzz(40);
  addLog(`모두 강화 — 성공 ${r.ok} · 실패 ${r.fail} · 강화석 ${unit(r.stones)}`);
}
function enhPop(sl, fx) {
  const G = g.S.gear, L = g.S.hero.lv, it = G.eq[sl], S2 = G.slots[sl], sh = $('modal').querySelector('.sheet');
  if (!it) { closeModal(); eqSel = sl; openWin('bag', 0); return; }
  sh.classList.add('wide', 'enhs'); gqEnhSl = sl;
  const gdEv = (() => { const c = guideCurrent(g.S.q.guide), lp = g.loopState(); return lp.on && lp.id === 'enh' && !lp.done ? 'enhance' : c && !g.S.q.guide[c.id]?.done && (c.ev === 'enhance' || c.ev === 'star') ? c.ev : ''; })();   // v836
  const gdTag = '<em class="gd-tag">길잡이</em>';
  const now0 = itemStats(it, S2, L);
  // 강화
  const eMax = S2.enh >= enhMax(L), eTr = S2.enh >= ENH_MAX, eCost = eMax ? [] : enhCost(S2.enh, L), eOk = eMax ? 0 : enhOk(S2.enh);
  const eAfter = eMax ? now0 : itemStats(it, { ...S2, enh: S2.enh + 1 }, L);
  // 성혼
  const nScroll = g.S.wallet['item:restore'] || 0, scrollP = !S2.broken && enhScroll && S2.star >= STAR_SCROLL.from && nScroll >= STAR_SCROLL.n;   // v654 주문서가 있을 때만(없으면 은자 파괴 방지)
  const sMax = S2.star >= STAR_MAX || S2.broken, prot = !scrollP && enhProt && S2.star >= PROTECT_FROM && S2.star <= PROTECT_TO;
  const sBase = sMax ? [] : starCost(S2.star, L), sCost = prot ? sBase.map((c2) => ({ k: c2.k, n: c2.n * (1 + PROTECT_BREAK_COST_X) })) : scrollP ? [...sBase, { k: 'item:restore', n: STAR_SCROLL.n }] : sBase;
  const od = sMax ? null : starOdds(S2.star), sAfter = sMax ? now0 : itemStats(it, { ...S2, star: S2.star + 1 }, L);
  const pct = pctTxt;
  // v627 파괴된 칸 복구(복구 주문서 1장 · 엔진 restoreSlot 그대로) — 되살아나는 ★는 사본으로 미리 계산
  const RS_COST = [{ k: 'item:restore', n: 1 }], rsTo = S2.broken ? (() => { const t = { slots: { [sl]: { ...S2 } } }; restoreSlot(t, sl, { 'item:restore': 1 }); return t.slots[sl].star; })() : 0;
  // v626 en- 큰 그림(등급 테) · 지금 → 다음(+강화 · ★) · 칸마다 성공 고리 · 재료 칩(그림)
  sh.innerHTML = `<h2>장비 강화</h2>
    <div class="en-hero"><div class="en-big g${it.g}" style="--gc:${GX_COL[it.g]}"><img src="${eqIcon(sl, it)}" alt="${SLOT_NAME[sl]}">${S2.broken ? '<i class="en-bk">파괴</i>' : ''}</div>
      <div class="en-hi"><div class="en-hn"><b class="g${it.g}t">${GRADES[it.g]}품${it.up ? '上' : ''} ${SLOT_NAME[sl]}</b><small>${S2.broken ? '파괴 — 복구 필요 · ' : ''}전투력 ${pwN(g.power())}</small></div>
        <div class="en-nums"><span><small>강화</small><b class="en-cur">+${S2.enh}</b>${eMax ? '<em>끝</em>' : `<i>→</i><b class="up">+${S2.enh + 1}</b>`}</span><span><small>성혼</small><b class="en-scur${S2.broken ? ' dn' : ''}">★${S2.broken ? `${S2.broken} 파괴` : S2.star}</b>${sMax ? '' : `<i>→</i><b class="up">★${S2.star + 1}</b>`}</span></div></div></div>
    <div class="enh2">
      <section${gdEv === 'enhance' ? ' class="gd-on"' : ''}><div class="en-sh"><h3>${eTr ? '초월 강화' : '강화'}${gdEv === 'enhance' ? gdTag : ''} <span>${eMax ? '끝' : `+${S2.enh} → +${S2.enh + 1} · 성공 ${pct(eOk)}`}</span></h3>${eMax ? '' : enRing(eOk)}</div>
        <div class="cmp">${statRows(now0, eAfter)}</div>
        ${eMax ? `<p class="note">${eTr && L < ENH_TR_LV ? `+20 끝 — Lv ${ENH_TR_LV}이 되면 초월 강화(+21~+30 · 강화석을 많이 씀)가 열려요.` : '강화를 끝까지 했어요.'}</p>` : `<div class="need-h">필요한 것 / 가진 것</div>${needRows(eCost)}<p class="note">실패해도 단계는 그대로 · 재료만 들어요.</p>`}
        <div class="btn-row"><button class="btn primary" id="ep-e1" ${eMax || !have(eCost) ? 'disabled' : ''}>강화</button><button class="btn" id="ep-e5" ${eMax || !have(eCost) ? 'disabled' : ''}>5번 강화</button></div>
      </section>
      <section${gdEv === 'star' ? ' class="gd-on"' : ''}><div class="en-sh"><h3>성혼${gdEv === 'star' ? gdTag : ''} <span>${sMax ? (S2.broken ? '파괴됨' : '끝') : `★${S2.star} → ★${S2.star + 1} · 성공 ${pct(od.ok)}${od.down ? ` · 하락 ${pct(od.down)}` : ''}${od.brk ? ` · 파괴 ${pct(od.brk)}` : ''}`}</span></h3>${sMax ? '' : enRing(od.ok, 'st')}</div>
        <div class="cmp">${statRows(now0, sAfter)}</div>
        ${sMax ? '' : `<div class="need-h">필요한 것 / 가진 것</div>${needRows(sCost)}<p class="note">실패가 쌓이면 다음 한 번은 성공(${S2.pity || 0}/${PITY_POINTS}).${S2.star >= STAR_SCROLL.from && nScroll >= STAR_SCROLL.n ? ` <label class="prot"><input type="checkbox" id="ep-scroll" ${enhScroll ? 'checked' : ''}> 복구 주문서로 보호 — 파괴 · 하락 없음(${STAR_SCROLL.n}장 · 가진 ${nScroll}장)</label>` : ''}${!scrollP && S2.star >= PROTECT_FROM && S2.star <= PROTECT_TO ? ` <label class="prot"><input type="checkbox" id="ep-prot" ${enhProt ? 'checked' : ''}> 파괴 방지(은자 ×${1 + PROTECT_BREAK_COST_X})</label>` : ''}${S2.star < BREAK_FROM ? ' 15성부터 파괴될 수 있어요.' : ''}</p>`}
        ${S2.broken ? `<div class="need-h">복구 — 필요한 것 / 가진 것</div>${needRows(RS_COST)}<p class="note">되살리면 ★${rsTo}부터 다시 성혼할 수 있어요.</p>` : ''}
        <div class="btn-row">${S2.broken ? `<button class="btn primary" id="ep-rs" ${have(RS_COST) ? '' : 'disabled'}>복구</button>` : ''}<button class="btn${S2.broken ? '' : ' primary'}" id="ep-s1" ${sMax || !have(sCost) ? 'disabled' : ''}>성혼</button>${scrollP && !sMax ? `<button class="btn" id="ep-s10" ${have(sCost) ? '' : 'disabled'} title="주문서 보호로 · 성공하거나 재료가 떨어지면 멈춰요">최대 10번</button>` : ''}</div>
      </section>
    </div>
    <div class="btn-row" style="margin-top:10px"><button class="btn" id="ep-swap">장비 바꾸기</button><button class="btn" id="ep-off">해제</button><button class="btn primary" id="ep-close">닫기</button></div>`;
  const again = (r) => { save(); paintHud(); if (open) paintWin(); enhPop(sl, r); };
  const doEnh = (n) => {
    const before = { ...G.slots[sl] }, p0 = itemStats(it, G.slots[sl], L), rs = [];
    for (let i = 0; i < n; i++) { const r = g.enhance(sl); if (r === null) break; rs.push(r); if (G.slots[sl].enh >= enhMax(L)) break; }
    if (!rs.length) { toast('재료가 모자라요'); return; }
    save(); paintHud();
    forgeFx('enh', sl, rs, before, () => diffTxt(p0, itemStats(it, G.slots[sl], L)) || '', () => again(G.slots[sl].enh > before.enh ? 'ok' : 'no'));
  };
  $('ep-e1').onclick = () => doEnh(1);
  $('ep-e5').onclick = () => doEnh(5);
  $('ep-s1').onclick = () => {
    const before = { ...G.slots[sl] }, p0 = itemStats(it, G.slots[sl], L), r = g.star(sl, { noBreak: prot, scroll: scrollP });
    if (!r) { toast('재료가 모자라요'); return; }
    save(); paintHud();
    forgeFx('star', sl, [r], before, () => diffTxt(p0, itemStats(it, G.slots[sl], L)) || '', () => again(r === 'ok' ? 'ok' : 'no'));
    if (r === 'break') setTimeout(() => toast('파괴! 복구 주문서로 되살릴 수 있어요'), 1300);
  };
  const s10 = sh.querySelector('#ep-s10'); if (s10) s10.onclick = () => {   // v659 주문서 보호로 성공까지 최대 10번
    const before = { ...G.slots[sl] }, p0 = itemStats(it, G.slots[sl], L), rs = g.starUntil(sl, 10);
    if (!rs) { toast('재료가 모자라요'); return; }
    save(); paintHud(); const ok = rs[rs.length - 1] === 'ok';
    forgeFx('star', sl, rs, before, () => diffTxt(p0, itemStats(it, G.slots[sl], L)) || '', () => again(ok ? 'ok' : 'no'));
    setTimeout(() => toast(ok ? `${rs.length}번째에 성공 · ★${G.slots[sl].star}` : `${rs.length}번 실패 · 보호로 그대로 ★${G.slots[sl].star}`), 900);
  };
  const pr = $('ep-prot'); if (pr) pr.onchange = (e) => { enhProt = e.target.checked; enhPop(sl); };
  const psc = $('ep-scroll'); if (psc) psc.onchange = (e) => { enhScroll = e.target.checked; enhPop(sl); };   // v652
  const rb = sh.querySelector('#ep-rs'); if (rb) rb.onclick = () => { if (!restoreSlot(G, sl, g.S.wallet)) { toast('복구 주문서가 없어요'); return; } g.dirtyStats = true; play('clear'); toast(`복구 · ★${G.slots[sl].star}`); again('ok'); };
  // 끝난 뒤 큰 그림: 성공이면 금빛 번쩍 · 실패면 짧게 흔들림(그래픽 낮음이면 없음 · 흔들림은 설정 따름)
  if (fx && opt.gfx !== 'low' && (fx === 'ok' || opt.shake)) { const bg = sh.querySelector('.en-big'); if (bg) { bg.classList.add(fx === 'ok' ? 'en-fl' : 'en-sk'); setTimeout(() => bg.classList.remove('en-fl', 'en-sk'), 700); } }
  $('ep-swap').onclick = () => { play('click'); closeModal(); sh.classList.remove('wide', 'enhs'); eqSel = sl; openWin('bag', 0); };
  rl2EnhBtn(sh, sl);   // v634 부옵션 굴리기 단추
  $('ep-off').onclick = () => { play('click'); unequip(G, sl); g.dirtyStats = true; g.emit('equip'); closeModal(); sh.classList.remove('wide', 'enhs'); save(); paintHud(); if (open) paintWin(); };
  $('ep-close').onclick = () => { play('click'); closeModal(); sh.classList.remove('wide', 'enhs'); if (open) paintWin(); };
  $('modal').classList.remove('hidden');
}
function itemPop(c, L) {
  const G = g.S.gear, cur = G.eq[c.slot], a = itemStats(c, newSlot(), L), b = cur ? itemStats(cur, newSlot(), L) : {};
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])];
  const fmt = (k, v) => (STATS[k]?.kind === 'rate' ? `${(v / 10).toFixed(1)}%` : unit(v));
  const rows = keys.map((k) => { const d = (a[k] || 0) - (b[k] || 0); return `<div class="cmp-r"><span>${STATS[k]?.name || k}</span><b>${fmt(k, a[k] || 0)}</b><em class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d ? (d > 0 ? '▲ ' : '▼ ') + fmt(k, Math.abs(d)) : '–'}</em></div>`; }).join('');
  gqReset(); const dp = gqDp(c);   // v631 실제 전투력 차이
  const head = `<div class="gq-top ${dp > 0 ? 'up' : dp < 0 ? 'dn' : ''}"><b>${dp > 0 ? '끼면 더 세져요' : dp < 0 ? '끼면 약해져요' : '끼어도 그대로'}<small>종합 = 전투력 × 보스 피해</small></b><span>종합 ${dp > 0 ? `▲ +${unit(dp)}` : dp < 0 ? `▼ −${unit(-dp)}` : '±0'}</span></div>`
    + `<div class="cmp-h"><img src="${eqIcon(c.slot, c)}" alt=""><div><b class="g${c.g}t">${GRADES[c.g]}품${c.up ? '上' : ''} ${SLOT_NAME[c.slot]}</b><small>${cur ? `지금: ${GRADES[cur.g]}품${cur.up ? '上' : ''}` : '지금 비어 있음'} · ${dp > 0 ? '<span class="up">더 좋음</span>' : dp < 0 ? '<span class="dn">지금 것이 더 좋음</span>' : '같음'}</small></div></div>`;
  const yl = dismantleYield(c.g)[0];
  pop('장비 비교', head + `<div class="cmp">${rows}</div>`, [
    [c.lock ? '잠금 풀기' : '잠그기', () => { c.lock = !c.lock; save(); }],
    ...rl2ItemAct(c),   // v634 부옵션 굴리기
    ...(c.lock ? [] : [[`분해(강화석 ${yl.n})`, () => { if (dismantleItem(G, c.uid, g.S.wallet)) { toast(`분해 · 강화석 +${yl.n} · 뽑기 조각 +${1 + c.g}`); save(); } }]]),
    ['장착', () => { if (equip(G, c.uid)) { g.dirtyStats = true; g.emit('equip'); toast(`${SLOT_NAME[c.slot]} 낌`); save(); } }],
  ]);
}
// o: { pick(c) — 누르면 비교 창 대신 이것 · sel — 고른 uid · nw — 「NEW」 uid 묶음 }
function invGrid(items, cur, L, o = {}) {
  const G = g.S.gear, GC2 = ['#a8a29e', '#7cc47a', '#6aa8e0', '#b27ae0', '#e8c26a', '#e06a5a', '#ffffff'];
  const grid = document.createElement('div'); grid.className = 'inv-grid';
  for (const c of items) {
    const on = G.eq[c.slot] === c, dp = on ? 0 : gqDp(c), better = dp > 0, nw = !!o.nw?.has(c.uid);   // v631 실제 전투력 · 낀 것은 「장착 중」
    const b = document.createElement('button'); b.dataset.uid = String(c.uid); b.className = `inv-tile gr-tile g${c.g}${better ? ' up' : ''}${o.sel === c.uid ? ' gr-pick' : ''}`; b.style.setProperty('--gc', GC2[c.g] || '#fff');
    b.innerHTML = `<img src="${eqIcon(c.slot, c)}" alt="${SLOT_NAME[c.slot]}" loading="lazy" style="width:46px;height:46px;object-fit:contain;filter:drop-shadow(0 2px 2px rgba(0,0,0,.6))"><b>${GRADES[c.g]}품${c.up ? '上' : ''}</b><small>${SLOT_NAME[c.slot]}${better ? ' <em class="gr-tup">▲</em>' : ''}</small>${on ? '<i class="gq-on">장착 중</i>' : gqDpTx(dp)}${nw ? '<i class="gr-new" aria-label="새로 얻음">NEW</i>' : ''}`;
    if (c.lock) b.classList.add('locked');
    if (on) b.classList.add('gq-eqd');
    b.onclick = () => {
      play('click');
      if (on) { enhPop(c.slot); return; }
      if (nw) { o.nw.delete(c.uid); b.querySelector('.gr-new')?.remove(); }
      if (o.pick) o.pick(c); else itemPop(c, L);   // v521 바로 끼지 않고 비교 창부터
    };
    grid.append(b);
  }
  return grid;
}
// 장착 창 비교 — 지금 | 바꾸면 · 스탯마다 차이(초록 ▲ · 빨강 ▼) · 전투력 변화 · 「끼기」(칸 강화 · 성혼은 칸에 붙어 그대로)
function gearCmp(sl, cur, c, L) {
  const G = g.S.gear, S2 = G.slots[sl], a = cur ? itemStats(cur, S2, L) : {}, b = itemStats(c, S2, L);
  const keys = [...new Set([...Object.keys(b), ...Object.keys(a)])];
  const p0 = g.power(), p1 = powerWith(sl, c), dp = g.gearPw(c, sl) - g.gearVal(), pd = Math.round(p1) - Math.round(p0);   // v632 위 띠는 종합(전투력 × 보스 피해) · 아래는 전투력 그대로
  const side = (it, lab) => `<div class="gr-cmp-it${it ? '' : ' none'}" style="--gc:${it ? GX_COL[it.g] : '#555'}"><img src="${eqIcon(sl, it)}" alt=""><div><small>${lab}</small><b class="${it ? `g${it.g}t` : ''}">${it ? `${GRADES[it.g]}품${it.up ? '上' : ''}` : '비어 있음'}</b></div></div>`;
  const rows = keys.map((k) => { const x = a[k] || 0, y = b[k] || 0, d = y - x; return `<div class="gr-cmp-r"><span>${STATS[k]?.name || k}</span><b>${x ? fmtStat(k, x) : '–'}</b><b>${y ? fmtStat(k, y) : '–'}</b><em class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${d ? `${d > 0 ? '▲ +' : '▼ −'}${fmtStat(k, Math.abs(d))}` : '='}</em></div>`; }).join('');
  const d = document.createElement('div'); d.className = 'gr-cmp';
  d.innerHTML = `<div class="gq-top ${dp > 0 ? 'up' : dp < 0 ? 'dn' : ''}"><b>${dp > 0 ? '바꾸면 더 세져요' : dp < 0 ? '바꾸면 약해져요' : '바꿔도 그대로'}<small>종합 = 전투력 × 보스 피해</small></b><span>종합 ${dp > 0 ? `▲ +${unit(dp)}` : dp < 0 ? `▼ −${unit(-dp)}` : '±0'}</span></div>`
    + `<div class="gr-cmp-h">${side(cur, '지금')}<span class="gr-cmp-ar">→</span>${side(c, '바꾸면')}</div>`
    + `<div class="gr-cmp-rows"><div class="gr-cmp-r hd"><span></span><b>지금</b><b>바꾸면</b><em>차이</em></div>${rows}</div>`
    + `<div class="gr-cmp-f"><div class="gr-cmp-pw ${pd > 0 ? 'up' : pd < 0 ? 'dn' : ''}"><small>전투력 ${pwN(p0)} → ${pwN(p1)}</small><b>${pd > 0 ? '▲ +' : pd < 0 ? '▼ −' : ''}${pd ? unit(Math.abs(pd)) : '그대로'}</b></div><button class="btn gr-cmp-more">자세히</button><button class="btn primary gr-cmp-eq">끼기</button></div>`;
  d.querySelector('.gr-cmp-more').onclick = () => { play('click'); itemPop(c, L); };
  d.querySelector('.gr-cmp-eq').onclick = act(() => { const r = equip(G, c.uid); if (r) { g.dirtyStats = true; g.emit('equip'); eqCand = null; setTimeout(() => toast(`${SLOT_NAME[sl]} 낌 · 전투력 ${pwN(p0)} → ${pwN(g.power())}`), 0); } return r; });
  return d;
}

// ── 화면 귀퉁이(HUD) ── 단추는 한 번 만들고 글자만 바꾼다(누르는 사이 다시 그려지면 눌림이 사라진다)
// 큰 수: 만 · 억 · 조 · 경 두 단위까지(예: 307억 7367만)
//   v832 「만」 단위만 아랫자리를 버려 26,935가 「2만」이었다 — 1만~100만은 한두 자리만 남아 올려도 숫자가 그대로였다(「전투력 2만 → 2만」).
//   unit: 100만 아래는 끝자리까지(2만 6935 · 딱 떨어지면 5만) · 그 위는 전처럼(132만 · 1억 2345만)
//   pwN: 1억 아래 전부 끝자리까지(135만 5000) — 전투력처럼 작은 오름이 보여야 하는 수 · unitS: 옛 모양(2만) — 떠오르는 피해 숫자처럼 짧아야 하는 곳
const unitX = (n, mode) => {
  n = Math.floor(n || 0);
  const U = [[1e16, '경'], [1e12, '조'], [1e8, '억'], [1e4, '만']];
  for (let i = 0; i < U.length; i++) if (n >= U[i][0]) {
    const a = Math.floor(n / U[i][0]), lo = U[i + 1], r = lo ? Math.floor((n % U[i][0]) / lo[0]) : mode === 2 || (mode !== 1 && n < 1e6) ? n % 1e4 : 0;
    return `${a}${U[i][1]}${r ? ` ${r}${lo ? lo[1] : ''}` : ''}`;
  }
  return String(n);
};
const unit = (n) => unitX(n, 0), pwN = (n) => unitX(n, 2), unitS = (n) => unitX(n, 1);
// 좁은 화면(폭 720 이하)의 왼쪽 위 은자 칸 — 한 단위만(8만 · 132만 · 1.2억 · 307억). 은자 칸이 길어지면 뽑기권 칸이 가운데 진행 줄 밑으로 들어갔다(「1억 2345만」부터 — 전부터 있던 것)
const unitC = (n) => { n = Math.floor(n || 0); if (n < 1e4) return String(n); const [v, u] = n >= 1e16 ? [1e16, '경'] : n >= 1e12 ? [1e12, '조'] : n >= 1e8 ? [1e8, '억'] : [1e4, '만'], a = n / v; return `${a < 100 ? Math.floor(a * 10) / 10 : Math.floor(a)}${u}`; };   // v836 한 단위 · 100 아래는 소수 한 자리(5.4만 · 16만 · 1.2억 · 9876억) — 좁은 칸의 「가진 것」
const unitD = (n) => { n = Math.floor(n || 0); if (n < 1e4) return String(n); const [v, u] = n >= 1e16 ? [1e16, '경'] : n >= 1e12 ? [1e12, '조'] : n >= 1e8 ? [1e8, '억'] : [1e4, '만'], a = n / v; return `${a < 10 ? Math.floor(a * 10) / 10 : Math.floor(a)}${u}`; };   // v856 떠오르는 피해 숫자 — 한 단위 · 열 아래는 소수 한 자리(1.8만 · 17만 · 1.2억). 전엔 1만과 1만 9999가 같은 「1만」이고 1억부터는 「1억 2345만」으로 길었다
const unitT = (n) => { n = Math.floor(n || 0); if (n < 1e8) return unitS(n); const [v, u] = n >= 1e16 ? [1e16, '경'] : n >= 1e12 ? [1e12, '조'] : [1e8, '억'], a = n / v; return `${a < 100 ? Math.floor(a * 10) / 10 : Math.floor(a)}${u}`; };
let hudNarrow = false;   // fitLand가 정한다(w720과 같은 값)
// 한 줄짜리 큰 숫자 칸 — 넘치면 들어갈 때까지 글자를 줄인다(「87만 6…」처럼 잘리지 않게 · 바로 한 번, 아직 안 붙었으면 다음 틀에 한 번)
function fitNums(root, sel, min = 12) { const run = () => { for (const e of root.querySelectorAll(sel)) { if (!e.clientWidth) continue; let fs = parseFloat(getComputedStyle(e).fontSize) || 16; while (fs > min && e.scrollWidth > e.clientWidth) e.style.fontSize = `${--fs}px`; e.style.textOverflow = e.scrollWidth > e.clientWidth ? '' : 'clip'; } }; run(); requestAnimationFrame(run); }   // 너비는 정수로만 읽혀 반 픽셀 넘침은 못 잰다 — 들어갔으면 「…」 대신 그냥 자르기(안 보인다)
const logLines = [];
let retreatAt = 0;
function addLog(t) { if (logLines[0] === t) return; logLines.unshift(t); logLines.length = Math.min(logLines.length, 4); }   // v520 같은 줄이 잇따라 쌓이지 않게
// v562 칭호 오라 — 발밑 빛 · 기둥 · 오르는 불티 열(사냥터 · 칭호 창 미리 보기가 함께 쓴다) · k = 크기 배율 · ts = 초
// v618 칭호 오라 — 들판과 칭호 창 미리 보기가 함께 쓴다 · 그라디언트는 캔버스 · 빛깔 · 크기마다 한 번만 만들어 무인 자리로 옮겨 그린다(v617)
const auraCache = new WeakMap();
function titleAura(cx, hx, hy, k, ts, col) {
  let A = auraCache.get(cx); if (!A) { A = {}; auraCache.set(cx, A); }
  const ak = `${col}|${k}`;
  if (A.k !== ak) { A.k = ak; A.r = cx.createRadialGradient(0, 0, 2, 0, 0, 60 * k); A.r.addColorStop(0, col); A.r.addColorStop(1, 'rgba(0,0,0,0)'); A.l = cx.createLinearGradient(0, -120 * k, 0, 0); A.l.addColorStop(0, 'rgba(0,0,0,0)'); A.l.addColorStop(1, col); }
  cx.save(); cx.globalCompositeOperation = 'lighter';
  const pulse = 0.75 + 0.25 * Math.sin(ts * 2.4);
  cx.translate(hx, hy);
  cx.globalAlpha = 0.6 * pulse; cx.fillStyle = A.r; cx.beginPath(); cx.ellipse(0, 0, 60 * k, 16 * k, 0, 0, 7); cx.fill();
  cx.globalAlpha = 0.16 * pulse; cx.fillStyle = A.l; cx.fillRect(-26 * k, -120 * k, 52 * k, 120 * k);
  cx.translate(-hx, -hy);
  cx.fillStyle = col;
  for (let i = 0; i < 10; i++) {
    const ph = (ts * 0.55 + i / 10) % 1, px = hx + Math.sin(i * 2.1 + ts * 1.7) * 26 * k * (1 - ph * 0.4), py = hy - ph * 125 * k;
    cx.globalAlpha = (1 - ph) * 0.95 * pulse; cx.beginPath(); cx.arc(px, py, (3.6 - ph * 1.8) * k, 0, 7); cx.fill();
  }
  cx.restore();
}
let portraitKey = '', portraitTop = 0;
function paintPortrait(H) {
  const E = g.lookEq(), key = `${H.job}:${H.lv}:${Object.values(E).map((it) => (it ? it.g : '-')).join('')}:${wearCount()}:${+artReadyNow()}:${mergeGen()}`; if (key === portraitKey) return; portraitKey = key;   // v516 장비가 바뀌면 얼굴도 새로
  const c = $('face'), x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
  x.save(); x.beginPath(); x.arc(52, 52, 50, 0, 7); x.clip();
  const gr = x.createRadialGradient(52, 40, 6, 52, 52, 60); gr.addColorStop(0, '#3a2e22'); gr.addColorStop(1, '#120f0b'); x.fillStyle = gr; x.fillRect(0, 0, 104, 104);
  // 얼굴 · 어깨만 보이게 크게 — 무인 · 모자마다 키가 달라 고정 높이로 그리면 새 무인은 얼굴이 칸 아래로 잘렸다 → 머리 꼭대기를 재서 맞춘다
  const o = document.createElement('canvas'); o.width = 104; o.height = 280; const ox = o.getContext('2d', { willReadFrequently: true });
  drawHero(ox, 52, 250, H.job, H.lv, { t: 0, scale: 1.75, eq: g.lookEq(), me: 1 });
  let top = 66; try { const d = ox.getImageData(38, 0, 28, 200).data; for (let r = 0; r < 200; r++) { let n = 0; for (let k = 0; k < 28; k++) if (d[(r * 28 + k) * 4 + 3] > 200) n++; if (n >= 8) { top = r; break; } } } catch { /* 못 재면 예전 자리 */ }
  portraitTop = top; x.drawImage(o, 0, 16 - top);
  x.restore();
}
// v519 레벨업 — 무인 위에 「LEVEL UP」 · 왼쪽 아래 Lv 상자가 번쩍
let lastLv = 0;
let lvFxAt = -1e9, lvFxLv = 0, lvFxTm = 0, heroAt = null;   // v624 잇따라 오르면 0.6초에 한 번만(마지막 레벨로)
function levelUpFx(lv) {
  const t0 = performance.now();
  if (t0 - lvFxAt < 600) { lvFxLv = Math.max(lvFxLv, lv); if (!lvFxTm) lvFxTm = setTimeout(() => { lvFxTm = 0; levelUpFx(lvFxLv); }, 600 - (t0 - lvFxAt)); return; }
  lvFxAt = t0; lvFxLv = lv;
  play('clear');
  document.documentElement.classList.toggle('hb-low', opt.gfx === 'low');
  const me = $('me'), ml = $('me-lv');
  for (const [el, c] of [[me, 'hb-flash'], [ml, 'hb-pop']]) { el.classList.remove(c); void el.offsetWidth; el.classList.add(c); }
  for (const o of document.querySelectorAll('.hb-fl')) o.remove();
  if (heroAt) { const f = document.createElement('div'); f.className = 'hb-fl'; f.textContent = `Lv ${lv}!`; f.style.left = `${Math.round(heroAt[0])}px`; f.style.top = `${Math.round(Math.max(40, heroAt[1]))}px`; $('battle').append(f); setTimeout(() => f.remove(), 1200); }
  for (const o of document.querySelectorAll('.lvfx')) o.remove();   // 잇따라 오르면 마지막 것만
  const d = document.createElement('div'); d.className = 'lvfx'; d.innerHTML = '<b>LEVEL UP</b>'; $('battle').append(d); setTimeout(() => d.remove(), 1700);   // v624 레벨 숫자는 무인 머리 위 「Lv n!」(.hb-fl)로
}
// ── 곧 열림 — 레벨로 열리는 것의 차례표(숫자는 표에서 그대로: 수련동 DAILY_DUNGEONS.unlockLv · 전직 JOB_LV · 마스터리 MASTERY 첫 노드) ──
//   들판 「다음: ○○ · Lv n」 칩(#nx) · 그 레벨에 닿으면 한 번 「○○ 열림!」. 어디까지 알렸는지는 이 기기에만 적는다(세이브에 넣지 않음)
const UNLOCKS = [
  ...Object.values(DAILY_DUNGEONS).map((D) => ({ lv: D.unlockLv, name: `수련동 ${D.name}`, short: '수련동', key: 'content:0' })),
  ...JOB_LV.slice(1).map((lv, i) => ({ lv, name: `${i + 1}차 전직`, short: `${i + 1}차 전직`, key: 'hero:3' })),
  { lv: Math.min(...MASTERY.map((m) => m.lv)), name: '마스터리', short: '마스터리', key: 'hero:2' },
].map((u, i) => [u, i]).sort((a, b) => a[0].lv - b[0].lv || a[1] - b[1]).map((x) => x[0]);
// v817 처음 화면 — 처음엔 길잡이와 꼭 필요한 단추만 보이고, 레벨이 오르면 칩이 하나씩 나온다(Lv 1에 단추가 서른 개였다)
//   다음 열림 · 단약 · 축제 칩은 Lv 5 · 원정(방치) 칩은 Lv 8(원정 소개 때) · 기연 칩은 처음 찾아왔을 때부터 · 잠긴 무공 칸은 다음에 열릴 하나만
//   자동 시험(webdriver)에서는 window.__s2hud 가 켜져 있을 때만 — 다른 시험 흐름은 Lv 1에서 이 칩들을 누른다
const HUD_LV = { nx: 5, bf: 5, ev: 5, idl: 8 };
const hudGated = () => !navigator.webdriver || !!window.__s2hud;
const hudWait = (k) => hudGated() && g.S.hero.lv < HUD_LV[k];
const UNL_KEY = 'ifu.s2.unl';
const lvHint = (need) => `Lv ${need}부터 · 지금 Lv ${g.S.hero.lv}`;
let unlSeen = null;
function paintUnlock() {
  const L = g.S.hero.lv, nx = $('nx'), n = UNLOCKS.filter((u) => u.lv <= L).length;
  if (unlSeen == null) { try { const t = localStorage.getItem(UNL_KEY); unlSeen = t == null ? n : +t || 0; } catch { unlSeen = n; } }
  if (n !== unlSeen) {
    if (n > unlSeen && !featAllowed()) toastAuto(`${UNLOCKS.slice(unlSeen, n).slice(-3).map((u) => u.name).join(' · ')} 열림!`);   // 새로 시작해 레벨이 내려갔으면 조용히 맞춘다
    unlSeen = n; try { localStorage.setItem(UNL_KEY, String(n)); } catch { /* 저장 못 해도 */ }
  }
  const next0 = UNLOCKS[n], wk = weekGoal(), useWk = !!wk && (!next0 || (L >= 20 && next0.lv - L >= 5)), next = useWk ? null : next0;   // v646 Lv 20부터 다음 열림이 멀거나(5레벨+) 다 열렸으면 이번 주 목표(처음엔 다음 열림이 먼저)
  const nxOff = (!next && !useWk) || hudWait('nx');
  nx.classList.toggle('hidden', nxOff);
  if (nxOff) { $('dpsm').style.top = ''; return; }
  const k = `${n}:${L}:${$('qc').dataset.k || ''}:${$('qc').classList.contains('hidden') ? 0 : 1}:${useWk ? `${wk.id}|${wk.p}|${wk.can}` : ''}`;
  if (nx.dataset.k === k) return;   // v614 바뀐 것이 없으면 자리를 재지 않는다(재면 화면 배치를 억지로 다시 계산 — 0.2초마다)
  if (!$('qc').classList.contains('hidden') && !$('qc').offsetHeight) return;   // 길잡이 카드가 가려진 동안(두목전)엔 자리를 잴 수 없다 — 다시 보일 때 맞춘다
  nx.dataset.k = k;
  if (useWk) {
    nx.dataset.go = 'mission:2'; nx.classList.add('wk');
    nx.innerHTML = `<span class="nxt"><em>주간</em>${wk.can ? `받을 주간 임무 ${wk.can}개` : `${esc(wk.name)} ${unit(wk.p)}/${unit(wk.need)}`}</span><i class="nxb"><i style="width:${wk.can ? 100 : Math.round((wk.p / wk.need) * 100)}%"></i></i>`;
    nx.title = '이번 주 임무 — 누르면 주간 임무 칸';
  } else {
  nx.classList.remove('wk');
  const same = UNLOCKS.filter((u) => u.lv === next.lv), prev = n ? UNLOCKS[n - 1].lv : 1;
  nx.dataset.go = next.key;
  nx.innerHTML = `<span class="nxt"><em>다음</em>${esc(next.short)}${same.length > 1 ? ` 외 ${same.length - 1}` : ''} · Lv ${next.lv} <small>${youngX(L) > 1 ? `경험치 ×${youngX(L)}` : `(지금 Lv ${L})`}</small></span><i class="nxb"><i style="width:${Math.max(0, Math.min(1, (L - prev) / Math.max(1, next.lv - prev))) * 100}%"></i></i>`;
  nx.title = `${same.map((u) => u.name).join(' · ')} — Lv ${next.lv}에 열려요`;
  }
  const qc = $('qc'), qh = qc.classList.contains('hidden'); nx.style.top = qh ? '' : `${qc.offsetTop + qc.offsetHeight + 5}px`;   // 길잡이 카드 바로 아래(카드가 두 줄 · 세 줄이어도)
  $('dpsm').style.top = qh ? '' : `${qc.offsetTop + qc.offsetHeight + 5 + nx.offsetHeight + 7}px`;   // 피해 측정기도 따라 내린다(길잡이 카드가 두 줄이면 칩과 겹쳤다)
}
// v646 주간 목표 한 줄 — 받을 주간 임무가 있으면 그것 · 아니면 아직 못 한 것 가운데 가장 가까운 것(진행 비율이 큰 것)
function weekGoal() {
  const B = g.books.weekly, can = B.claimable().length;
  if (can) return { id: 'can', p: 0, need: 1, can, name: '' };
  let best = null;
  for (const q of WEEKLY_MISSIONS) { const s = B.get(q.id); if (s.done || s.got) continue; const p = Math.min(s.p || 0, q.need), r = p / q.need; if (!best || r > best.r) best = { id: q.id, p, need: q.need, r, can: 0, name: guideLabel(q) }; }
  return best;
}
// ── v646 함께 — 문파에 들었고 접속 중이면 3분마다 품앗이 문서에 「접속 중」 표시를 남기고, 6분 안에 남긴 다른 문파원이 있으면 함께(사냥 은자 · 경험치 +10%) ──
let togAt = 0, togBusy = false, togLast = null, togForceAt = 0;   // v649 togLast: 마지막 알림 { at, ok, n(함께 있는 사람 수) } — 설정 「함께 상태」
function togBeat(force) {
  const t = Date.now();
  if (togBusy || !g || !net.online || !g.S.guildId || document.visibilityState === 'hidden' || (!force && t - togAt < TOGETHER.beatMs)) return;
  togAt = t; togBusy = true;
  net.gseen(g.S.guildId, g.S.nick || '무인', TOGETHER.keepMs).then((L) => {
    const on = L.filter((x) => Date.now() - (x.at || 0) < TOGETHER.ttlMs).sort((a, b) => b.at - a.at);
    if (on.length) { const was = g.togOn(); g.togSet(on.map((x) => x.n), now()); g.dirtyStats = true; if (!was) { addLog(`함께 — ${on.map((x) => x.n).join(' · ')} · 사냥 은자 · 경험치 +${TOGETHER.p / 10}%`); toastAuto(`${on[0].n}${on.length > 1 ? ` 외 ${on.length - 1}` : ''}와 함께 — 사냥 은자 · 경험치 +${TOGETHER.p / 10}%`); } }
    togLast = { at: Date.now(), ok: true, n: on.length };
    cheerRead(); paintTg(true);
  }).catch(() => { togLast = { at: Date.now(), ok: false, n: 0 }; }).finally(() => { togBusy = false; if (open === 'opt') paintWin(); });
}
// v648 응원 — 품앗이 문서의 cheer{ day, by{ uid: { to, n } } }에서 오늘 나에게 온 것
const cheerDay = () => dayKey(now());
function cheerRead() { const C = net.lastHelp?.cheer; guildState.cheerIn = C && C.day === cheerDay() ? Object.entries(C.by || {}).filter(([u, x]) => u !== net.uid && x?.to === net.uid).map(([u, x]) => ({ uid: u, n: x.n })) : []; }
const cheerNew = () => { const got = g.cheerSt().got; return (guildState.cheerIn || []).filter((x) => !got.includes(x.uid)).slice(0, Math.max(0, TOGETHER.cheer.gotMax - got.length)); };
// v649 설정 「함께 상태」 — 마지막 알림 · 지금 함께 · 오늘 응원(보냄 · 받음)
function togStateTxt() {
  const I = g.togInfo(), C = g.cheerSt(), ago = togLast ? Math.max(0, Math.round((Date.now() - togLast.at) / 60000)) : -1;
  const beat = !net.online ? '오프라인 — 알리지 않아요' : !togLast ? '아직 알리지 않음' : `마지막 알림 ${ago ? `${ago}분 전` : '방금'}${togLast.ok ? '' : ' · 실패'}`;
  const with_ = I ? `함께 ${I.names.map(esc).join(' · ')} (+${I.p / 10}%)` : '지금 함께 없음';
  const ch = `오늘 응원 보냄 ${C.sent ? 1 : 0} · 받음 ${C.got.length}/${TOGETHER.cheer.gotMax}`;
  return `${beat} · ${with_} · ${ch}`;
}
let tgAt = 0;
function paintTg(force) {
  const el = $('tg'), t = Date.now(); if (!el) return;
  if (!force && t - tgAt < 1000) return; tgAt = t;
  const I = g.togInfo(), W = g.togWkState(), can = g.togCan() + cheerNew().length;
  el.classList.toggle('hidden', (!I && !(g.S.guildId && (W.min > 0 || can))) || !!g.bossFight || !!g.dg);
  if (!el.onclick) el.onclick = () => { play('click'); togPop(); };
  const txt = I ? `${I.names[0]}${I.names.length > 1 ? ` 외 ${I.names.length - 1}` : ''}` : `이번 주 ${W.min}분`, k = `${txt}|${!!I}|${can}`; if (el.dataset.k === k) return; el.dataset.k = k;
  el.classList.toggle('off', !I); el.classList.toggle('dot', can > 0);
  el.innerHTML = `<i>伴</i><span>${esc(txt)}</span>${I ? `<em>+${I.p / 10}%</em>` : ''}`; el.setAttribute('aria-label', I ? `함께 — ${txt} · 사냥 은자 · 경험치 +${I.p / 10}%` : `함께 — ${txt}${can ? ` · 받을 것 ${can}` : ''}`);
}
// v653 만렙 뒤 할 일 — 줄 여섯(그림 · 이름 · 지금 · 가기 창). 오늘 창 위 카드 · 처음 만렙 때 한 번 뜨는 창이 같이 쓴다
function egRows() {
  const E = g.endgame(), F = E.field;
  return [
    ['i:job:超', '초월', `${E.tr}단계 · 공격 · 체력 +${E.trP}% · 다음 단계 ${E.trPct}%`, 'hero:0'],
    ['i:enhance:鍊', '초월 강화', `칸 평균 +${E.enh} / +${E.enhMax} · 강화석 ${unit(g.S.wallet['item:stone'] || 0)}`, 'gear:2'],
    E.top > STAGE_MAX ? ['i:map:深', ENDLESS_NAME, `${cellName(E.top)}까지 · 끝없이 이어져요 · 16~20장 두목 ${E.deepChb}/5 · 갈수록 은자 · 경험치 더`, 'content:3']   // v819
      : ['i:map:深', '새 사냥터', `${Math.max(0, E.top - LEVEL_MAX)}/${STAGE_MAX - LEVEL_MAX}칸(151~${STAGE_MAX}) · 16~20장 두목 ${E.deepChb}/5 · 갈수록 은자 · 경험치 더 · 그 뒤는 ${ENDLESS_NAME}`, 'content:3'],
    ['i:starsoul:星', '성혼', `평균 ★${E.star} · ★20 넘은 칸 ${E.star20}/10 · 복구 주문서 ${E.restore}장(★${STAR_SCROLL.from}부터 파괴 · 하락 막기)${E.shopRst ? ' · 상점에 오늘 1장' : ''}`, E.shopRst ? 'shop:0' : 'gear:2'],
    ['i:realm:境', '경지 · 강호행', (() => { const lv = g.S.realm.lv, J = g.S.journey, jt = J.step >= JOURNEY_MAX ? `강호행 ${J.step} 끝` : `강호행 ${J.step}/${JOURNEY_MAX}(다음 두목 Lv ${journeyBossLv(J.cleared)})`; return `${lv >= REALM_MAX ? `경지 ${lv} 끝` : (() => { const c = realmCost(lv, goldPerMob(g.S.hero.lv))[0].n, w = g.S.wallet.gold || 0; return `경지 ${lv}/${REALM_MAX} · 다음 은자 ${unit(c)}${w < c ? `(사냥 ${huntFor(c - w)})` : ''}`; })()} · ${jt}`; })(), g.S.realm.lv >= REALM_MAX ? 'grow:4' : 'grow:3'],   // v664 101~150 · v666 강호행(경지가 끝이면 강호행 창)
    ['i:tower:塔', '무한 탑', E.tower >= TOWER_MAX ? `${TOWER_MAX}층 끝` : `${E.tower}/${TOWER_MAX}층${E.towerNext ? ` · 다음 상자 ${E.towerNext}층` : ''}${opt.autoGrow ? ' · 자동 성장이 오르는 중' : ''}`, 'content:1'],   // v681 끝이 보이게
    ['i:starsoul:場', '성혼 필드', F.cur ? `${FIELD.roman[F.idx]} · 경험치 ×${F.cur.expX} · 입장권 ${F.tix}/${STAMINA.field.max}${F.next ? ` · 다음 합 ${F.next.need}` : ''}` : `별 합 ${F.next?.need} · Lv ${F.next?.lv}부터`, 'content:0'],
    ['i:pull:集', '수집', `병기 ${E.colls.weapon}/${COLLECT.weapon.kinds} · 동료 ${E.colls.pal}/${COLLECT.pal.kinds} · 영물 ${E.colls.relic}/${COLLECT.relic.kinds} · 마지막 ${COLLECT_LAST}개는 없는 것 먼저`, 'grow:0'],
  ];
}
let egAt = 0;
function egTick() {
  const t = Date.now(); if (t - egAt < 2500) return; egAt = t;
  if (!g || !last || g.S.hero.lv < LEVEL_MAX || g.S.egSeen || !sumAllowed() || open || g.bossFight || g.dg || !$('modal').classList.contains('hidden') || $('res').classList.contains('open') || document.querySelector('.gx, .duel, #feat, .jb-ban') || coachStep >= 0) return;
  g.S.egSeen = 1; save();
  pop('만렙! 이제부터 이렇게 강해져요', `<div class="eg-l">${egRows().map(([, nm, d]) => `<div class="eg-r"><b>${nm}</b><span>${d}</span></div>`).join('')}</div><p class="note">임무 → 오늘 맨 위에 늘 있어요.</p>`, [['나중에', null], ['오늘 창에서 보기', () => openKey('today:0')]]);
}
// v647 오늘의 요약 → v839 「지난번보다」 한 줄(sumLine)로 돌아온 날 카드에 들어갔다(전에는 창 하나 · 한 번 더 눌렀다). 자세한 것은 기록 → 요즘 걸음
let sumAt = 0;
const sumAllowed = () => !navigator.webdriver || !!window.__s2sum;
// v839 켜 둔 채 날이 바뀌면 — 출석 · 받을 보상 · 지난번보다를 카드 한 장으로(전에는 요약 창만 뜨고 출석은 메뉴에서 찾아야 했다)
//   자리를 비운 사이(1분 넘게 손이 안 닿음)에는 띄우지 않는다 — 열린 창이 절전을 막는다. 손이 닿으면 그때
function dayTick() {
  const t = Date.now(); if (t - sumAt < 2000) return; sumAt = t;
  if (!g || !last || !sumAllowed() || !g.S.daySum || t - lastInput > 60000 || saverOn || open || g.bossFight || g.dg || popBusy() || document.querySelector('#feat') || coachStep >= 0) return;   // v834 !last — 켜는 중(첫 틱 전)에는 띄우지 않는다
  if (g.canAttend()) retOpen(null); else { g.daySumTake(); save(); }   // 이미 출석했으면 창을 띄울 만한 것이 없다
}
// v647 함께 창 — 지금 함께 · 이번 주 함께한 시간 막대 · 이정표 받기(1 · 3 · 6시간)
function togPop() {
  const I = g.togInfo(), W = g.togWkState(), top = W.steps.at(-1).min;
  const rows = W.steps.map((s) => `<div class="tgp-r${s.got ? ' got' : s.can ? ' can' : ''}"><b>${s.min / 60}시간</b><span>장비 뽑기권 ${s.tix}</span><button class="btn${s.can ? ' primary' : ''}" data-i="${s.i}" ${s.can ? '' : 'disabled'}>${s.got ? '받음' : '받기'}</button></div>`).join('');
  pop('함께', `<p class="tgp-now">${I ? `지금 <b>${esc(I.names.join(' · '))}</b>와 함께 — 사냥 은자 · 경험치 +${I.p / 10}%` : '함께 접속한 문파원이 없어요 — 같은 문파원이 접속해 있으면 저절로 켜져요'}</p><div class="tgp-bar"><i style="width:${Math.min(100, (W.min / top) * 100)}%"></i></div><p class="tgp-min">이번 주 함께한 시간 <b>${Math.floor(W.min / 60)}시간 ${W.min % 60}분</b> · 월요일에 새로</p><div class="tgp-l">${rows}</div>`);
  { const box = document.createElement('div'); box.className = 'tgp-ch'; const C = g.cheerSt(), mem = Object.entries(guildState.g?.members || {}).filter(([u]) => u !== net.uid).slice(0, 9), inc = cheerNew();
    box.innerHTML = `<p class="tgp-min">응원 — 하루 한 번 문파원 하나에게(보내면 뽑기권 ${TOGETHER.cheer.sendTix} · 받은 쪽도 ${TOGETHER.cheer.gotTix})</p>`
      + (inc.length ? `<div class="tgp-r can tgp-in"><b>받은 응원</b><span>${esc(inc.map((x) => x.n).join(' · '))}</span><button class="btn primary" data-in="1">받기</button></div>` : '')
      + (C.sent ? `<p class="tgp-min">오늘은 <b>${esc(guildState.g?.members?.[C.sent] || '문파원')}</b>에게 응원했어요</p>` : !g.S.guildId ? '<p class="tgp-min">문파에 들면 응원할 수 있어요</p>' : !net.online ? '<p class="tgp-min">오프라인 — 연결되면 응원할 수 있어요</p>' : mem.length ? `<div class="tgp-mem">${mem.map(([u, n]) => `<button class="btn tgp-c" data-u="${esc(u)}">${esc(n)}</button>`).join('')}</div>` : '<p class="tgp-min">문파 창을 한 번 열면 응원할 문파원이 보여요</p>');
    $('modal').querySelector('.tgp-l').after(box);
    const bi = box.querySelector('[data-in]'); if (bi) bi.onclick = () => { const n = g.cheerTake(inc.map((x) => x.uid)); if (n) { play('coin'); toast(`받은 응원 ${n} — 장비 뽑기권 +${n * TOGETHER.cheer.gotTix}`); save(); navDots(); paintTg(true); togPop(); } };
    for (const b of box.querySelectorAll('.tgp-c')) b.onclick = () => { if (b.disabled) return; for (const x of box.querySelectorAll('.tgp-c')) x.disabled = true; net.gcheer(g.S.guildId, b.dataset.u, g.S.nick || '무인', cheerDay()).then((ok) => { if (ok) { const r = g.cheerSend(b.dataset.u); if (r) { play('coin'); toast(`${b.textContent}에게 응원 — 장비 뽑기권 +${r.tix}`); save(); } } else { g.cheerSend(b.dataset.u); toast('오늘은 이미 응원했어요'); } cheerRead(); paintTg(true); togPop(); }).catch(() => { toast('응원을 못 보냈어요 — 잠시 뒤 다시'); for (const x of box.querySelectorAll('.tgp-c')) x.disabled = false; }); };
    if (!guildState.g && g.S.guildId && net.online) guildLoad(true); }
  for (const b of $('modal').querySelectorAll('.tgp-r .btn:not([data-in])')) b.onclick = () => { const r = g.togClaim(+b.dataset.i); if (r) { play('coin'); toast(`함께 ${TOGETHER.wk[r.i].min / 60}시간 — 장비 뽑기권 +${r.tix}`); save(); navDots(); togPop(); paintTg(true); } };
}
// ── v636 요괴록(mx-) ── 지도 창 셋째 칸: 장 고르기(별 수 · 받을 별 점) · 여섯 칸(그림 · 이름 · 처치 수 · 별 · 다음 별까지 · 새기기) · 장 칭호
let mxCh = 0;   // 보고 있는 장(0 = 지금 사냥하는 장)
const mxPct = (v) => `${(v / 10).toFixed(1).replace(/\.0$/, '')}%`;
function mxPic(c, seen) {
  const key = c.art.split(':')[1];
  return `<div class="mx-art${key[0] === 'z' ? ' bst' : ''}${seen ? '' : ' unk'}"><img src="art/s2/mob/${key}.webp" alt="${seen ? esc(c.name) : '아직 못 잡은 몹 그림자'}" loading="lazy" decoding="async"></div>`;
}
function mxWin(B, card, R) {
  const L = g.mxList(), can = g.mxCan(), got = g.mxGotStars(), all = L.length * MX.slots * 3;
  const cur = chapterOf(g.zoneLv()); if (!mxCh || !L[mxCh - 1]?.seen) mxCh = cur;
  const eff = Object.entries(MX.each).map(([k, v]) => `${k === 'mobDmg' ? '일반 몹 피해' : '은자'} +${mxPct(v * got)}`).join(' · ');
  const c0 = card('요괴록', `별 ${got} / ${all} · ${eff}`);
  const r0 = R('별 새기기', can ? `새길 별 ${can}개 — 별마다 일반 몹 피해 · 은자 +0.1%` : '사냥터에서 몹을 잡으면 쌓여요(방치 보상 · 던전은 빼고)', [['모두 새기기', act(() => { const rs = g.mxClaimAll(); if (!rs.length) return null; const n = rs.reduce((a, x) => a + x.add, 0), t = rs.filter((x) => x.title).map((x) => x.title); play('rare', 4); buzz(40); toast(`요괴록 — 별 ${n}개 새김${t.length ? ` · 칭호 「${t.join('」 「')}」` : ''}`); return rs; }), !can]], 'i:dex:鑑');
  const two = document.createElement('div'); two.className = 'mx-two'; r0.classList.add('mx-all'); two.append(r0); c0(two);   // v854 넓으면 나란히 — 몹 칸이 첫 화면에 한 줄 더 보인다
  // v787 가장 가까운 별 · 그 장으로 바로
  const goCh = (ch) => act(() => { const n = g.mxCell(ch), r = goCell(n, `${ch}장 ${((n - 1) % 10) + 1}칸으로`); if (r) mxCh = ch; return r; }), nr = g.mxNear();
  if (nr) { const here = nr.ch === cur, r1 = R('가장 가까운 별', `${esc(nr.name)} ${unit(nr.left)}마리 더 · ${nr.ch}장${here ? ' · 지금 사냥하는 장' : ''}`, [['가기', goCh(nr.ch), here]], 'i:map:地'); r1.classList.add('mx-near'); two.append(r1); }
  const bar = document.createElement('div'); bar.className = 'mx-chs'; bar.setAttribute('role', 'tablist');
  bar.innerHTML = L.map((x) => { const dot = x.cells.some((c) => c.star > c.got); return `<button class="mx-ch${x.ch === mxCh ? ' on' : ''}${x.full ? ' full' : ''}${dot ? ' dot-on' : ''}" data-ch="${x.ch}" role="tab" aria-selected="${x.ch === mxCh}" ${x.seen ? '' : 'disabled'} aria-label="${x.ch}장 ${x.seen ? `${esc(CHAPTERS[x.ch - 1])} · 별 ${x.stars} / 18` : '· 아직 못 감'}"><b>${x.ch}장</b><small>${x.seen ? `★${x.stars}` : '?'}</small></button>`; }).join('');
  for (const b of bar.querySelectorAll('.mx-ch')) b.onclick = () => { play('click'); mxCh = Number(b.dataset.ch); paintWin(); };
  c0(bar);
  requestAnimationFrame(() => { const o = bar.querySelector('.mx-ch.on'); if (o && (o.offsetLeft + o.offsetWidth > bar.scrollLeft + bar.clientWidth || o.offsetLeft < bar.scrollLeft)) bar.scrollLeft = o.offsetLeft - bar.offsetLeft - 8; });   // 고른 장이 띠 밖이면 보이게
  const X = L[mxCh - 1];
  const c1 = card(`${mxCh}장 ${esc(CHAPTERS[mxCh - 1])}`, `별 ${X.stars} / 18${mxCh === cur ? ' · 지금 사냥하는 장' : ''}`);
  const grid = document.createElement('div'); grid.className = 'mx-grid';
  grid.innerHTML = X.cells.map((c) => {
    const seen = c.n > 0, st = c.star > c.got, prev = c.star ? MX.steps[c.kind][c.star - 1] : 0, p = c.next ? Math.max(0, Math.min(1, (c.n - prev) / (c.next - prev))) : 1;
    const tag = c.kind === 'elite' ? '<i class="mx-k el">정예</i>' : c.kind === 'boss' ? '<i class="mx-k bs">칸 두목</i>' : '';
    return `<div class="mx-c${seen ? '' : ' unk'}${st ? ' can' : ''}${c.got >= 3 ? ' done' : ''}" data-id="${c.id}">${mxPic(c, seen)}<div class="mx-t"><b>${seen ? esc(c.name) : '???'}${tag}</b>${dexStars(c.got)}<small>처치 <u>${c.next ? unit(c.n) : unitS(c.n)}</u>${c.next ? ` / ${unit(c.next)}` : ' · 다 모음'}</small><i class="mx-bar"><i style="width:${(p * 100).toFixed(1)}%"></i></i></div>${st ? `<button class="btn primary mx-b" data-id="${c.id}">새기기 +${c.star - c.got}</button>` : ''}</div>`;
  }).join('');
  for (const b of grid.querySelectorAll('.mx-b')) b.onclick = act(() => { const r = g.mxClaim(b.dataset.id); if (r) { play('rare', 3); buzz(30); toast(`${mxEntryName(r)} — 별 ${r.add}개 새김${r.title ? ` · 칭호 「${r.title}」` : ''}`); } return r; });
  c1(grid); fitNums(grid, '.mx-t > small', 9);   // v834
  if (mxCh !== cur && g.stage().top > (mxCh - 1) * 10) c1(R('이 장에서 사냥', `${mxCh}장 ${((g.mxCell(mxCh) - 1) % 10) + 1}칸으로 가요`, [['가기', goCh(mxCh)]], 'i:map:地'));
  const tl = X.title, has = (g.S.titles || []).includes(tl), n3 = X.cells.filter((c) => c.got >= 3).length;
  c1(R(`칭호 「${esc(tl)}」`, has ? '얻었어요 — 캐릭터 › 기록 › 칭호에서 달 수 있어요' : `여섯 칸 모두 ★3을 새기면(지금 ${n3} / 6) · 칭호 하나마다 공격 · 보스 피해 +1%`, [], 'i:title:稱'));
  // 짐승 그림(선 그림)은 작은 판에 한 번 그린다
}
const mxEntryName = (r) => g.mxList()[r.ch - 1]?.cells[r.slot]?.name || '';
// ── v831 장비 도감(gdx-) ── 지도 › 도감 셋째 묶음: 등급 고르기(그 등급의 별 수) · 열 칸(그림 · 부위 · 별 · 얻은 수 / 다음 별) · 얻는 곳
//   받기 단추가 없다 — 얻는 순간 별이 붙는다(뽑기 결과 창의 「도감 ★ +n」 · 기록 한 줄). 다 모은 칸은 초록 테두리 · 별 다섯 · 「n개」(좁은 칸에서 글이 넘치지 않게 짧게)
let gdxG = -1;   // 보고 있는 등급(-1 = 아직 안 고름 → 다음 별이 가장 가까운 등급)
const gdxStarsHtml = (n) => `<span class="dex-st gdx-st" aria-label="별 ${n} / ${GDX.steps.length}">${GDX.steps.map((_, i) => `<i class="${i < n ? 'on' : ''}">${DEX_STAR}</i>`).join('')}</span>`;
function gdxWin(B, card, R) {
  const L = g.gdxList(), got = g.gdxStarSum(), per = SLOTS.length * GDX.steps.length, nr = g.gdxNear();
  if (gdxG < 0 || !L[gdxG]) gdxG = nr ? nr.g : 0;
  const eff = Object.entries(GDX.each).map(([k, v]) => `${k === 'bossDmg' ? '보스 피해' : '체력'} +${mxPct(v * got)}`).join(' · ');
  const c0 = card('장비 도감', `별 ${got} / ${L.length * per} · ${eff}`);
  const bar = document.createElement('div'); bar.className = 'mx-chs gdx-gs'; bar.setAttribute('role', 'tablist');
  bar.innerHTML = L.map((x) => `<button class="mx-ch gdx-g${x.g === gdxG ? ' on' : ''}${x.full ? ' full' : ''}" data-g="${x.g}" role="tab" aria-selected="${x.g === gdxG}" style="--gc:${GX_COL[x.g]}" aria-label="${x.name}품 · ${x.seen ? `별 ${x.stars} / ${per}` : '아직 못 얻음'}"><b>${x.name}</b><small>★${x.stars}</small></button>`).join('');
  for (const b of bar.querySelectorAll('.gdx-g')) b.onclick = () => { play('click'); gdxG = Number(b.dataset.g); paintWin(); };
  c0(bar);
  const X = L[gdxG], pOf = (c) => { const prev = GDX.steps[c.star - 1] || 0; return c.next ? Math.max(0, Math.min(1, (c.n - prev) / (c.next - prev))) : 1; };
  const near = X.cells.filter((c) => c.n > 0 && c.next).sort((a, b) => pOf(b) - pOf(a))[0] || null;   // 이 등급에서 다음 별이 가장 가까운 칸
  const c1 = card(`${X.name}품 장비`, `별 ${X.stars} / ${per}${near ? ` · 다음 별: ${SLOT_NAME[near.slot]} ${unit(near.next - near.n)}개 더` : X.seen ? (X.full ? ' · 다 모음' : '') : ' · 아직 하나도 못 얻었어요'}`);
  const grid = document.createElement('div'); grid.className = 'gdx-grid';
  grid.innerHTML = X.cells.map((c) => {
    const seen = c.n > 0;
    return `<div class="gdx-c${seen ? '' : ' unk'}${c.next ? '' : ' done'}${c === near ? ' near' : ''}" data-id="${c.id}" style="--gc:${GX_COL[c.g]}"><div class="gdx-art"><img src="${eqIcon(c.slot, { g: c.g })}" alt="${seen ? `${X.name}품 ${SLOT_NAME[c.slot]}` : `아직 못 얻은 ${SLOT_NAME[c.slot]} 그림자`}" loading="lazy" decoding="async"></div><b>${SLOT_NAME[c.slot]}</b>${gdxStarsHtml(c.star)}<small><u>${unit(c.n)}</u>${c.next ? ` / ${unit(c.next)}` : '개'}</small><i class="mx-bar"><i style="width:${(pOf(c) * 100).toFixed(1)}%"></i></i></div>`;
  }).join('');
  c1(grid);
  c1(Object.assign(document.createElement('p'), { className: 'note gdx-note', textContent: `장비를 얻을 때마다 그 칸에 쌓여요(분해해도 그대로). ${GDX.steps.join(' · ')}개째에 별이 저절로 붙고, 별마다 보스 피해 · 체력 +0.1%.` }));
  c1(R('얻는 곳', '장비 뽑기 · 사냥터 정예(뽑기 10번마다 한 마리) · 상자', [['뽑기로', () => { play('click'); openKey('gear:1'); }]], 'i:dex:鑑'));
}
// 받을 보상 칸 — 여러 창에 흩어진 「받기」를 들판에서 한눈에(두목전 · 던전엔 숨김). 은자는 쓰지 않고 뽑지도 않는다
// v743 무림에서 받을 것 — [이름, 갈 곳, 받기]. 서버에서 불러 둔 것만 · 주간 보상은 그 주에 안 받으면 사라진다
function rivalDue() {
  const out = [], lastWk = wkStr(Date.now() - 7 * 86400000), wr = guildState.wbLast, G = g.S.guildId && guildState.g, sum = (o) => Object.values(o || {}).reduce((a, b) => a + b, 0);
  if (g.pvpWeekReward()) out.push(['지난주 대결', 'rival:1', () => g.claimPvpWeek()]);
  if (wr?.me && !g.S.wbGot?.[lastWk]) out.push(['지난주 월드보스', 'rival:0', () => g.claimWbWeek(lastWk, wr.me)]);
  if (wbComState && WB_COMMUNITY.filter((x) => (wbComState.sum || 0) >= x.at).length > g.wbCommunityGot()) out.push(['공동 토벌 단계', 'rival:0', () => g.wbCommunityClaim(wbComState.sum || 0)]);
  const RD = G && guildState.raid; if (RD) { const tot = sum(RD.dmg), lvR = RD.lv || Math.max(10, Math.floor(g.S.hero.lv / 10) * 10); if (raidPhase(tot, graidHp0(lvR)).phase > g.graidState().claimed) out.push(['문파 토벌 단계', 'rival:2', () => g.graidClaim(tot, lvR)]); }
  const TR = G && guildState.train; if (TR && !g.gtrainState().got && sum(TR.pts) >= GTRAIN.perMember * G.memberIds.length) out.push(['문파 수련', 'rival:2', () => g.gtrainClaim(sum(TR.pts), G.memberIds.length)]);
  // v751 지난주에 못 받은 단계 — 그 주에 직접 보탠 사람만(문파를 옮겨 다니며 받지 못하게)
  if (wr?.me && WB_COMMUNITY.filter((x) => (guildState.wbLastSum || 0) >= x.at).length > g.wbCommunityGot(true)) out.push(['지난주 공동 토벌', 'rival:0', () => g.wbCommunityClaim(guildState.wbLastSum, true)]);
  const RL = RD?.last; if (RL?.week === lastWk && RL.dmg?.[net.uid] > 0) { const tot = sum(RL.dmg); if (raidPhase(tot, graidHp0(RL.lv)).phase > g.graidClaimed(true)) out.push(['지난주 문파 토벌', 'rival:2', () => g.graidClaim(tot, RL.lv, true)]); }
  const TL = TR?.last; if (TL?.week === lastWk && TL.pts?.[net.uid] > 0 && !g.gtrainGot(true) && sum(TL.pts) >= GTRAIN.perMember * G.memberIds.length) out.push(['지난주 문파 수련', 'rival:2', () => g.gtrainClaim(sum(TL.pts), G.memberIds.length, true)]);
  if (gdWarCan()) out.push(['문파 겨루기', 'rival:2', () => { const L = guildState.war.last, a = g.gwarClaim(L, net.uid), b = g.gleagueClaim(L, net.uid); return a || b; }]);   // v744 칠파 회전도
  return out;
}
const rivalClaim = () => rivalDue().reduce((n, x) => n + (x[2]() ? 1 : 0), 0);
function rcList() {
  const gc = guideCurrent(g.S.q.guide), lp = g.loopState();
  return [
    ['길잡이', gc && g.S.q.guide[gc.id]?.done ? 1 : 0, 'mission:0'],   // v747 길잡이 · 두목 도감이 빠져 있었다
    ['잇는 임무', lp.on && lp.done ? 1 : 0, 'mission:0'],   // v827
    ['두목 도감', g.dex().can ? 1 : 0, 'dex:0'],
    ['일일 임무', g.books.daily.claimable().length, 'mission:1'],
    ['주간 임무', g.books.weekly.claimable().length, 'mission:2'],
    ['업적', g.books.ach.claimable().length, 'ach:0'],
    ['현상수배', g.bountyCan(), 'bounty:0'],
    ['강호 패스', g.passCan(), 'pass:0'],
    ['무한 탑 이정표', g.towerMsCan(), 'content:1'],
    ['성장 봇짐', g.lvBoxCan(), 'lvbox:0'],   // v634
    ['요괴록 별', g.mxCan(), 'mx:0'],   // v636
    ['축제 임무', g.festCan(), 'fest:0'],   // v636
    ['상점 덤', g.shopFreeCan() ? 1 : 0, 'shop:0'],
    ['방치 보상', g.S.offline.pending ? 1 : 0, 'ret'],   // v740 카드가 뜨지 못한 채 남은 몫
    ['하루 상자', g.todayChest().can ? 1 : 0, 'today:0'],
    ['우편', g.mailCan(), 'mail:0'],
    ...rivalDue().map(([k, go]) => [k, 1, go]),   // v743
  ].filter((x) => x[1] > 0);
}
const rcText = (L) => L.map(([k, n]) => (n > 1 ? `${k} ${n}` : k)).join(' · ');
let rcAt = 0;
function paintRc(force) {
  const el = $('rc'), t = Date.now();
  if (!force && t - rcAt < 1000) return; rcAt = t;   // 1초에 한 번만 센다
  const L = g.bossFight || g.dg ? [] : rcList(), n = L.reduce((a, x) => a + x[1], 0);
  el.classList.toggle('hidden', n <= 0);
  if (el.dataset.n !== String(n)) { el.dataset.n = String(n); $('rc-n').textContent = n > 99 ? '99+' : String(n); el.title = rcText(L); el.setAttribute('aria-label', `받을 보상 ${n}개 모두 받기 — ${el.title}`); }
}
// 받을 수 있는 것을 모두 받고 수를 돌려준다 — 「모두 받기」 · 「모두 하기」(v747)가 함께 쓴다
function rcTake() {
  let n = 0;
  if (g.S.offline.pending && g.claimOffline()) n++;   // v740 · v829 받기는 하나(늘 같은 몫)
  n += rivalClaim();   // v743
  for (let i = 0; i < 20 && g.claimDex(); i++) n++;   // v747
  for (let pass = 0; pass < 2; pass++) {   // 받은 것이 다른 임무를 채울 수 있어 한 번 더
    for (let i = 0; i < 30 && g.claimGuide(); i++) n++;
    if (g.claimLoop()) n++;   // v827 잇는 임무
    for (const b of ['daily', 'weekly', 'ach']) for (const id of g.books[b].claimable()) if (g.claimMission(b, id)) n++;
    n += g.passClaimAll().length;
    const bl = g.bountyState().list.length; for (let i = 0; i < bl; i++) if (g.bountyClaim(i)) n++;
    if (g.bountyChest()) n++;
    n += g.towerMsClaimAll().length;
    n += g.lvBoxClaimAll().length;   // v634 성장 봇짐
    n += g.mxClaimAll().length;   // v636 요괴록 별
    n += g.festClaimAll().length;   // v636 축제 임무
    if (g.shopFreeCan() && g.shopBuy(SHOP_FREE)) n++;   // 덤만 — 은자로는 사지 않는다
    if (g.todayChest().can && g.claimToday()) n++;
    n += g.mailClaimAll()?.n || 0;   // v635 우편도(자동 성장은 받지 않는다)
  }
  for (let i = 0; i < 30 && g.claimGuide(); i++) n++;   // 방금 받은 것으로 끝난 길잡이
  return n;
}
// v839 칩을 누르면 바로 모두 받는다(전에는 목록 창을 열고 「모두 받기」를 한 번 더) — 어디서 받았는지는 기록 줄에
function rcClaimAll() {
  const w0 = { ...g.S.wallet }, from = rcText(rcList()), n = rcTake();
  if (n) { play('coin'); coinFly($('rc'), $('g-gold'), 8); const t = msGot(w0, g.S.wallet); toast(`보상 ${n}개 받음${t ? ` — ${t}` : ''}`); if (from) addLog(`받은 보상 — ${from}`); } else toast('받을 보상이 없어요');
  save(); paintHud(); paintRc(true); paintWin(); return n;
}
// ── v634 단약(무료 시간 버프 셋) — 들판 칩: 링 셋(남은 시간만큼 · 꺼져 있으면 오늘 남은 수) · 누르면 먹기 창 ──
const BF_PIC = { exp: 'pillx', gold: 'pillg', atk: 'pilla' };   // v804 글자 → 단약 그림
const bfMin = (ms) => Math.ceil(ms / 60000);
let bfAt = 0;
function paintBf(force) {
  const el = $('bf'), t = Date.now();
  if (!force && t - bfAt < 1000) return; bfAt = t;
  if (!el.onclick) el.onclick = () => { play('click'); bfPop(); };
  const L = g.bfState(), can = L.some((s) => !s.on && s.uses > 0);
  el.classList.toggle('hidden', !L.some((s) => s.on || s.uses > 0) || !!g.bossFight || !!g.dg || (hudWait('bf') && !L.some((s) => s.on)));
  el.classList.toggle('can', can);
  for (const s of L) {
    const r = el.querySelector(`.bf-r[data-id="${s.id}"]`); if (!r) continue;
    r.classList.toggle('on', s.on); r.style.setProperty('--p', s.on ? Math.min(1, s.leftMs / DANYAK.ms).toFixed(3) : '0');
    const u = r.querySelector('u'), tx = s.on ? String(bfMin(s.leftMs)) : String(s.uses); if (u.textContent !== tx) u.textContent = tx;
  }
  el.setAttribute('aria-label', `단약 — ${L.map((s) => `${s.name} ${s.on ? `${bfMin(s.leftMs)}분 남음` : `오늘 ${s.uses}번`}`).join(' · ')}`);
}
function bfPop() {
  const rows = g.bfState().map((s) => `<div class="bf-row" data-id="${s.id}"><span class="bf-r${s.on ? ' on' : ''}" data-id="${s.id}" style="--p:${s.on ? Math.min(1, s.leftMs / DANYAK.ms).toFixed(3) : 0}"><i><img src="art/s2/ui/${BF_PIC[s.id]}.webp" alt="" decoding="async"></i><u></u></span><div><b>${esc(s.name)} · ${esc(s.what)}</b><small>${s.on ? `${bfMin(s.leftMs)}분 남음 · ` : ''}오늘 ${s.uses}/${s.of}번 남음</small></div><button class="btn" data-bf="${s.id}"${s.uses ? '' : ' disabled'}>${s.on ? '+30분' : '먹기'}</button></div>`).join('');
  pop('단약', `<div class="bf-l">${rows}</div><p class="bf-note">하나에 30분 · 같은 단약을 또 먹으면 시간이 늘어요 · 날마다 ${DANYAK.uses}번씩 무료<br>시간은 절전 · 자리를 비워도 흘러요(방치 보상엔 안 붙어요) · 전투력 숫자엔 안 들어가요${opt.autoGrow ? ` · 단약 자동 ${opt.bfAuto ? '켜짐' : '꺼짐(설정)'}` : ''}</p>`, [['닫기', null], ['모두 먹기', bfEatAllUi]]);
  for (const b of $('modal').querySelectorAll('.bf-row .btn')) b.onclick = () => { const r = g.bfEat(b.dataset.bf); if (r) { play('click'); buzz(15); const d = DANYAK.list.find((x) => x.id === r.id); toast(`${d.name} — ${d.what} · ${bfMin(r.endMs - g.now)}분`); } save(); paintBf(true); paintHud(); bfPop(); };
}
function bfEatAllUi() {
  const rs = g.bfEatAll();
  if (rs.length) { play('coin'); buzz(20); toast(`단약 ${rs.length}개 — ${rs.map((r) => DANYAK.list.find((x) => x.id === r.id).what).join(' · ')} · 30분`); } else toast('지금 먹을 단약이 없어요');
  save(); paintBf(true); return rs.length;
}
// ── v636 방치 쌓임(rd2) — 위 가운데 진행 줄 아래 작은 칩: 원정이 얼마나 찼는지 · 남은 시간 / 도착(빨강 · 누르면 받기) / 보낼 수 있음(금빛) / 아니면 자리 비움 몫(한 번에 최대 12시간) · 누르면 설명 창 ──
const idlHm = (ms) => { const m = Math.ceil(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}` : `${m}분`; };
const idlClock = (ms) => { const d = new Date(Date.now() + ms); return `${d.getDate() !== new Date().getDate() ? '내일 ' : ''}${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`; };
let idlAt = 0;
function paintIdl(force) {
  const el = $('idl'), t = Date.now();
  if (!force && t - idlAt < 1000) return; idlAt = t;
  if (!el.onclick) el.onclick = () => { play('click'); idlTap(); };
  const I = g.idleState(), R = I.run, busy = !!(g.bossFight || g.dg);
  el.classList.toggle('hidden', busy || (!R && hudWait('idl')));
  const st = R ? (R.done ? 'red' : 'run') : I.canSend ? 'can' : 'off';
  const tx = st === 'red' ? '원정 도착 · 받기' : st === 'run' ? `원정 ${idlHm(R.leftMs)}` : st === 'can' ? '원정 보내기' : `방치 최대 ${I.capH}시간`;
  const p = st === 'red' ? 1 : st === 'run' ? R.p : st === 'can' ? 0 : 1;
  if (el.dataset.st !== st) { el.dataset.st = st; el.classList.toggle('red', st === 'red'); el.classList.toggle('can', st === 'can'); $('idl-i').firstElementChild.src = `art/s2/ui/${st === 'off' ? 'rest' : 'exped'}.webp`; }
  if ($('idl-t').textContent !== tx) { $('idl-t').textContent = tx; $('idl-t').dataset.s = st === 'red' ? '받기' : st === 'run' ? idlHm(R.leftMs) : st === 'can' ? '보내기' : `${I.capH}시간`; }   // v853 data-s: 좁은 화면 한 줄용
  $('idl-f').style.width = `${(p * 100).toFixed(1)}%`;
  el.setAttribute('aria-label', st === 'red' ? '원정 도착 — 눌러서 받기' : st === 'run' ? `원정 ${R.hours}시간 — ${idlHm(R.leftMs)} 남음` : st === 'can' ? '원정을 보낼 수 있어요' : `방치 — 자리를 비우면 최대 ${I.capH}시간까지 쌓여요`);
}
function idlClaim() {
  const L0 = g.S.hero.lv, g0 = g.S.wallet.gold || 0, r = g.claimExped();
  if (!r) { toast('아직 도착 전이에요'); return null; }
  play('coin'); buzz(20); const dl = g.S.hero.lv - L0;
  toast(`원정 도착 — 사냥 ${r.huntMin}분 몫 · 은자 +${unit(Math.max(0, (g.S.wallet.gold || 0) - g0))}${dl > 0 ? ` · Lv +${dl}` : ''}`);
  save(); paintIdl(true); paintHud(); if (open) paintWin(); return r;
}
function idlTap() { const R = g.idleState().run; if (R?.done) idlClaim(); else idlPop(); }
function idlPop() {
  const I = g.idleState(), R = I.run, L = g.S.hero.lv, H = 3600e3;
  const gain = (h) => { const min = Math.round(h * 60 * EXPEDITION.rate); return { min, gold: g.goldUp(min * KILLS_PER_MIN * goldPerMob(L)) }; };
  const bar = (p, cls = '') => `<b class="idl-pb${cls}"><u style="width:${(Math.max(0, Math.min(1, p)) * 100).toFixed(1)}%"></u></b>`;
  const ex = R ? `<div class="idl-r${R.done ? ' red' : ''}"><div><b>원정 ${R.hours}시간</b><small>${R.done ? '도착 — 받을 수 있어요' : `${idlHm(R.leftMs)} 남음 · ${idlClock(R.leftMs)}에 도착`} · 사냥 ${gain(R.hours).min}분 몫(은자 약 ${unitS(gain(R.hours).gold)})</small></div>${bar(R.p)}</div>`
    : `<div class="idl-r${I.canSend ? ' can' : ''}"><div><b>원정</b><small>${I.canSend ? `원정권 ${I.tix}장 — 12시간 보내면 사냥 ${gain(12).min}분 몫을 들고 와요` : '원정권이 없어요 — 날마다 1장'}</small></div>${bar(0)}</div>`;
  const off = `<div class="idl-r"><div><b>자리 비움</b><small>1분에 몹 약 ${Math.round(KILLS_PER_MIN * I.rate)}마리 몫의 은자 · 경험치, ${OFFLINE_TIX_MIN}분마다 장비 뽑기권 1장<br>한 번에 최대 ${I.capH}시간 — 지금 떠나면 ${idlClock(I.capH * H)}에 가득 · 몇 번을 비워도 줄지 않아요</small></div></div>`;   // v814 주간 상한이 없어 막대도 없다
  const note = `<p class="bf-note">${opt.autoGrow ? '자동 성장이 켜져 있어 원정은 저절로 받고 12시간으로 다시 보내요' : '자동 성장을 켜면 원정을 저절로 받고 다시 보내요'}</p>`;
  const acts = [['닫기', null]];
  if (R?.done) acts.push(['받기', idlClaim]);
  else if (I.canSend) acts.push(['원정 창', () => openKey('content:2')], ['12시간 보내기', () => { if (g.startExped(12)) { toast(`원정 12시간 — ${idlClock(12 * H)}에 도착`); save(); } paintIdl(true); }]);
  else acts.push(['원정 창', () => openKey('content:2')]);
  pop('방치 쌓임', `<div class="idl-l">${ex}${off}</div>${note}`, acts);
}
// ── v634 성장 봇짐 — Lv · HP 상자 EXP 줄 끝 상자(받을 수 · 없으면 다음 레벨) · 누르면 봇짐 창 ──
let lvbAt = 0, lvbSeen = -1;
const lvbRew = (x) => [`뽑기권 ${x.give['ticket:gear']}`, `강화석 ${x.give['item:stone']}`, x.gear >= 0 && `${GRADES[x.gear]}품 장비`, x.give['ticket:pal'] && '병기 · 동료 · 영물 뽑기권 1씩'].filter(Boolean);
function paintLvb(force) {
  const el = $('lvb'), t = Date.now();
  if (!force && t - lvbAt < 1000) return; lvbAt = t;
  if (!el.onclick) el.onclick = () => { play('click'); lvbPop(); };
  const n = g.lvBoxCan(), nx = g.lvBoxNext();
  el.classList.toggle('can', n > 0); el.classList.toggle('hidden', !n && !nx);
  const tx = n ? String(n) : nx ? `Lv${nx}` : ''; if ($('lvb-n').textContent !== tx) $('lvb-n').textContent = tx;
  el.setAttribute('aria-label', n ? `성장 봇짐 ${n}개 받기` : `성장 봇짐 — 다음은 Lv ${nx}`);
  if (lvbSeen >= 0 && n > lvbSeen && covered()) return;   // v842 알림 창이 닫힌 뒤에 다시(「모두 받기」로 이미 받았으면 안 뜬다)
  if (lvbSeen >= 0 && n > lvbSeen && !g.bossFight && !g.dg) toast(`성장 봇짐이 생겼어요 — 받을 것 ${n}개(EXP 줄 끝 상자)`);
  lvbSeen = n;
}
function lvbPop() {
  const L = g.lvBoxState(), can = L.filter((x) => x.state === 'can'), got = L.filter((x) => x.state === 'got').length, lock = L.filter((x) => x.state === 'lock').slice(0, Math.max(3, 8 - can.length));
  const box = (x) => `<div class="lvbx ${x.state}${x.lv % LVBOX_BIG === 0 ? ' big' : ''}"><b>Lv ${x.lv}${x.lv % LVBOX_BIG === 0 ? ' 큰 봇짐' : ''}</b>${lvbRew(x).map(esc).join('<br>')}${x.state === 'can' ? `<button class="btn primary" data-lv="${x.lv}">받기</button>` : ''}</div>`;
  pop('성장 봇짐', `<p class="bf-note" style="margin:0 0 8px">5레벨마다 작은 봇짐 · 10레벨마다 큰 봇짐(확정 장비) · 받은 봇짐 ${got}개</p><div class="lvbx-l">${[...can, ...lock].map(box).join('')}</div>`, can.length ? [['닫기', null], ['모두 받기', lvbClaimAll]] : [['닫기', null]]);
  for (const b of $('modal').querySelectorAll('.lvbx .btn')) b.onclick = () => { const r = g.lvBoxClaim(Number(b.dataset.lv)); if (r) { play('coin'); toast(`Lv ${r.lv} 봇짐 — ${lvbRew({ give: r.give, gear: r.gear ? r.gear.g : -1 }).join(' · ')}`); } save(); paintLvb(true); paintRc(true); paintHud(); lvbPop(); };
}
function lvbClaimAll() {
  const w0 = { ...g.S.wallet }, rs = g.lvBoxClaimAll();
  if (rs.length) { play('coin'); const t = msGot(w0, g.S.wallet), ng = rs.filter((r) => r.gear).length; toast(`봇짐 ${rs.length}개 받음 — ${t}${ng ? ` · 장비 ${ng}점` : ''}`); } else toast('받을 봇짐이 없어요');
  save(); paintLvb(true); paintRc(true); return rs.length;
}
// ── v636 강호 축제(ev-) ── 임무 창 「축제」 칸 · 들판 오른쪽 위 축제 칩(남은 때 · 받을 것 빨간 점) · 축제 두목 결과
const evLeft = (ms) => { const d = Math.floor(ms / 864e5), h = Math.floor((ms % 864e5) / 36e5), m = Math.floor((ms % 36e5) / 6e4); return d ? `${d}일 ${h}시간` : h ? `${h}시간 ${m}분` : `${Math.max(1, m)}분`; };
const evShort = (ms) => (ms >= 864e5 ? `${Math.floor(ms / 864e5)}일` : ms >= 36e5 ? `${Math.floor(ms / 36e5)}시간` : `${Math.max(1, Math.floor(ms / 6e4))}분`);
const evDate = (dk) => { const d = new Date(dk * 864e5); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}`; };   // dayKey → 한국 날짜
const evPic = (D, cls = 'ev-pic') => `<span class="${cls}" style="--ec:${D.col}"><img src="art/s2/ui/${D.pic}.webp" alt="" decoding="async" onerror="this.remove()"><i>${D.gly}</i></span>`;
const evChips = (rw, D) => { const { fc, ...rest } = rw, more = Object.keys(rest).length ? msChips(rest).replace(/^<span class="ms-rw">|<\/span>$/g, '') : ''; return `<span class="ms-rw">${fc ? `<span class="ms-chip ev-fc" title="${esc(D.item)}" style="--ec:${D.col}"><img alt="${esc(D.item)}" loading="lazy" src="art/s2/ui/${D.pic}.webp"><b>×${fc}</b></span>` : ''}${more}</span>`; };
function festPane(card, R, note) {
  const I = g.festInfo(), D = I.fest, B = g.festBk();
  const c = card(D.name, I.on ? `${evLeft(I.leftMs)} 남음` : `쉬는 주 · 다음 「${I.next.name}」 ${evLeft(I.nextMs)} 뒤`);
  const hd = document.createElement('div'); hd.className = `ev-head${I.on ? '' : ' off'}`; hd.style.setProperty('--ec', D.col);
  hd.innerHTML = `${evPic(D)}<div class="ev-mid"><b>${esc(D.item)} ${unit(I.fc)}개</b><small>${I.on ? `사냥으로 오늘 ${I.huntToday}/${I.huntCap}개 · 몹 ${FEST.dropPer}마리마다 하나` : '축제가 끝났어요 — 교환소는 다음 축제 전까지 열려 있어요'}</small></div>${I.weekend ? '<em class="ev-wk">주말 대란</em>' : ''}`;
  c(hd);
  c(R('강호 대란', `${I.weekend ? '지금 대란 —' : '토 · 일(한국 시각)마다 —'} 사냥 ${esc(D.item)} +${FEST.wkDrop / 10}% · 은자 +${FEST.wkGold / 10}%`, [], '亂'));
  // 축제 두목 — 하루 한 번 · 쓰러지지 않음 · 점수 → 등급
  const why = g.canDungeon('fest'), cb = card('축제 두목', I.on ? `하루 한 번 · ${FEST_BOSS.ms / 1000}초` : '축제 때만');
  cb(R(`${esc(D.boss)} <small class="ev-bt">${esc(D.bossTitle)}</small>`, I.on ? `${I.bossLeft ? '오늘 도전할 수 있어요' : '오늘은 했어요 · 내일 다시'} · 최고 ${I.best ? `${unit(I.best)}점 · ${I.bestG}` : '없음'}` : '다음 축제에 나와요',
    [['도전', () => { play('click'); if (!g.enterDungeon('fest')) toast(g.canDungeon('fest') || '들어갈 수 없어요'); }, !!why]], `i:${D.pic}:${D.gly}`));
  cb(note(`쓰러지지 않는 두목 — 넣은 피해가 점수 · 등급 ${FEST_BOSS.grades.map((x) => `${x.g} ${x.fc}${x.tix ? `+뽑기권 ${x.tix}` : ''}`).join(' · ')}(${D.item})`));
  // 축제 임무 — 오늘(자정에 새로) · 축제 내내
  const can = g.festCan(), cm = card('축제 임무', I.on ? '「오늘」은 자정에 새로' : '축제 때만 올라요 · 끝낸 것은 받을 수 있어요');
  if (can >= 2) { const r = R('받을 임무', `${can}개`, [['모두 받기', act(() => { const L = g.festClaimAll(); if (L.length) { play('coin'); setTimeout(() => toast(`축제 임무 ${L.length}개 받음`), 0); } return L.length > 0; })]], 'i:chest:賞'); r.classList.add('ms-all', 'ms-can'); cm(r); }
  for (const [bk, list, tag] of [['fd', FEST_DAILY, '오늘'], ['ft', FEST_TOTAL, '축제']]) for (const q of list) {
    const s = B[bk].get(q.id), can1 = s.done && !s.got, p = Math.min(s.p || 0, q.need);
    const r = R(`<em class="ev-tag${bk === 'ft' ? ' t' : ''}">${tag}</em>${esc(q.label)}`, `${s.got ? '<span class="ms-ok">✓ 받음</span>' : msBar(p / q.need, `${unit(p)} / ${unit(q.need)}`)}${evChips(q.rew, D)}`,
      [['받기', act(() => { const x = g.festClaim(bk, q.id); if (x) play('coin'); return x; }), !s.done || s.got]], s.got ? '✓' : `i:mission:${s.done ? '!' : '·'}`);
    r.classList.add('ms-row', s.got ? 'ms-done' : can1 ? 'ms-can' : 'ms-on'); if (can1) r.classList.add('can'); cm(r);
  }
  // 교환소 — 축제 한 칸 동안 살 수
  const cx = card('축제 교환소', `가진 ${esc(D.item)} ${unit(I.fc)}개 · 축제마다 새로`);
  if (g.festShopState().some((s) => s.can)) cx(R('살 수 있는 만큼 모두', '진열 순서대로 · 안 바꾸고 다음 축제가 오면 저절로 바꿔 드려요', [['모두 바꾸기', act(() => { const r = g.festBuyAll(); if (r) { play('coin'); setTimeout(() => toast(`${Object.entries(r.give).map(([k, n]) => `${msName(k)} ${n}`).join(' · ')} 받음 · ${D.item} −${r.cost}`), 0); } return r; })]], 'i:chest:換'));   // v746
  for (const s of g.festShopState()) {
    const [k, n] = Object.entries(s.give)[0], nm = `${msName(k)}${n > 1 ? ` ${n}개` : ''}`;
    cx(R(nm, `${esc(D.item)} ${s.cost}개 · 남은 ${s.left}/${s.limit}`, [['바꾸기', act(() => { const r = g.festBuy(s.id); if (r) { play('coin'); setTimeout(() => toast(`${nm} 받음 · ${D.item} −${r.cost}`), 0); } return r; }), !s.can]], `i:${MS_PIC[k] || 'chest'}:換`));
  }
  // 달력 — 지금부터 네 칸
  const cc = card('축제 달력', `${FEST.len}일마다 — ${FEST.on}일 축제 · ${FEST.len - FEST.on}일 쉼`), cal = document.createElement('div'); cal.className = 'ev-cal';
  cal.innerHTML = [0, 1, 2, 3].map((i) => { const A = festAt(I.startDk + i * FEST.len), now0 = i === 0 && I.on; return `<div class="${now0 ? 'on' : ''}" style="--ec:${A.fest.col}">${evPic(A.fest, 'ev-pic s')}<b>${esc(A.fest.name)}</b><small>${evDate(A.startDk)} ~ ${evDate(A.endDk - 1)}${now0 ? ' · 지금' : ''}</small></div>`; }).join('');
  cc(cal);
}
// 들판 축제 칩 — 1초에 한 번 · 두목전 · 던전엔 숨김(CSS body.bossing)
let evAt = 0;
function paintEv(force) {
  togBeat(); paintTg(); dayTick(); egTick();   // v646 함께(1초마다 그리기 · 3분마다 표시) · v839 날이 바뀐 카드 · v653 만렙 뒤 할 일(한 번)
  const el = $('ev'), t = Date.now();
  if (!force && t - evAt < 1000) return; evAt = t;
  if (!el.onclick) el.onclick = () => { play('click'); openKey('fest:0'); };
  const I = g.festInfo(), n = g.festCan(), D = I.on ? I.fest : I.next;
  const txt = I.on ? `${D.short} ${evShort(I.leftMs)}` : `${D.short} ${evShort(I.nextMs)} 뒤`, key = `${D.id}|${txt}|${n > 0}|${I.on}|${I.weekend}`;
  el.classList.toggle('hidden', hudGated() && (g.S.hero.lv < HUD_LV.ev || (!I.on && I.nextMs > 864e5)));   // v817 멀리 남은 축제는 임무 → 행사에서 본다
  if (el.dataset.k === key) return; el.dataset.k = key;
  el.classList.toggle('off', !I.on); el.classList.toggle('dot', n > 0); el.classList.toggle('wk', I.on && I.weekend);
  el.style.setProperty('--ec', D.col);
  el.setAttribute('aria-label', `${I.on ? D.name : `다음 축제 ${D.name}`} — ${txt}${n ? ` · 받을 임무 ${n}` : ''}`);
  el.innerHTML = `${evPic(D, 'ev-pic s')}<span>${esc(txt)}</span>${I.on && I.weekend ? '<em>대란</em>' : ''}`;
}
function showFestResult(f) {
  const R = $('res'), auto = opt.autoNext, D = festAt(dayKey(now())).fest; play('clear');
  R.className = 'open win wbr';
  R.innerHTML = `<div class="rp wb-res ev-res" style="--ec:${D.col}"><div class="wb-rsky"></div><img class="wb-rart" src="art/s2/chb/chb${D.ch}.webp" alt="${esc(D.boss)}">
      <div class="wb-rbody"><div class="rsub">${esc(D.name)} · 축제 두목 ${esc(D.boss)}</div>
      <div class="rtitle">${f.gaveUp ? '물러났어요' : 'FESTIVAL BOSS'}</div>
      <div class="wb-rdmg"><small>넣은 피해</small><b data-n="${f.dmg}">0</b></div>
      <div class="wb-rgrid"><div><small>점수</small><b>${unit(f.score || 0)}</b></div><div><small>등급</small><b class="ev-grade">${esc(f.grade || 'C')}</b></div><div><small>축제 최고</small><b>${unit(f.best || 0)}</b></div><div><small>싸운 시간</small><b>${(f.ms / 1000).toFixed(0)}초${f.deaths ? ` · 쓰러짐 ${f.deaths}` : ''}</b></div></div>
      <div class="wb-rrew"><span>${esc(D.item)} <b>+${f.fc || 0}</b></span>${f.tix ? `<span>장비 뽑기권 <b>+${f.tix}</b></span>` : ''}<span>내일 다시</span></div>
      ${f.newBest ? '<div class="rnew">축제 최고 기록!</div>' : ''}
      <div class="racts"><button class="btn primary rgo" id="rout"><span>사냥터로</span><i class="rbar"></i></button></div>
      <label class="rauto"><input type="checkbox" id="rautochk" ${auto ? 'checked' : ''}> 3초 뒤 자동 진행</label></div></div>`;
  const t0 = now(), b = R.querySelector('.wb-rdmg b'), n = f.dmg || 0;
  const tick = () => { const a = Math.min(1, Math.max(0, (now() - t0 - 250) / 1100)); b.textContent = unit(Math.round(n * (1 - (1 - a) ** 3))); if (a < 1 && R.classList.contains('open')) requestAnimationFrame(tick); }; tick();
  resTimer = auto ? now() + RES_MS + 1500 : 0; R.classList.toggle('timed', auto);
  $('rautochk').onchange = (e) => { opt.autoNext = e.target.checked; saveOpt(); resTimer = opt.autoNext ? now() + RES_MS : 0; };
  $('rout').onclick = () => { play('click'); closeResult(); };
  addLog(`축제 두목 — 피해 ${unit(n)} · 점수 ${unit(f.score || 0)} · ${f.grade} · ${D.item} +${f.fc}`);
}
function paintHud() {
  const S = g.S, H = S.hero, F = g.ensureFight(), T = g.stage(), z = zoneFor(g.zoneLv());
  if (!$('qc').onclick) {
    $('qc').onclick = onGuide;
    $('fc').onclick = () => { if (g.fateState().ready > 0) fatePop(); else { const f = g.fateState(); toast(`기연 — 몹을 ${f.need - f.g}마리 더 잡으면 찾아와요`); } };
    $('nx').onclick = () => { if ($('nx').dataset.go) openKey($('nx').dataset.go); };
    $('rc').onclick = () => { play('click'); rcClaimAll(); };   // v839
    for (const id of ['tl', 'tc', 'panel-head']) { const go = (e) => { const t = e.target.closest?.('[data-key]'); if (!t || !g) return; e.preventDefault(); play('click'); openKey(t.dataset.key); }; $(id).addEventListener('click', go); $(id).addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.tagName !== 'BUTTON') go(e); }); }   // v711 얼굴 → 캐릭터 · 뽑기권 → 뽑기 · 칸 진행 → 지도(은자는 data-gqmat이 재료 창을 연다)
    $('dg-leave').onclick = () => { play('click'); const R = g.bossFight?.def; if (R?.raid) { if (R.practice || confirm('토벌을 그만둘까요? 오늘 횟수는 돌려받지 못해요.')) g.leaveRaid(); return; }   // v712
      if (g.dg && confirm('던전에서 나갈까요? 입장권은 돌려받지 못해요.')) g.leaveDungeon(); };
    $('btn-boss').onclick = () => { play('click'); bossTap(); };
    $('b-opt').onclick = () => { play('click'); openWin('opt', 0); };
    $('b-saver').onclick = (e) => { e.stopPropagation(); play('click'); setTimeout(() => saverStart(), 120); };   // v587 절전 단추(누른 손이 바로 깨우지 않게 조금 뒤)
    for (const b of document.querySelectorAll('.nb[data-tab]')) b.onclick = () => { play('click'); if (open === b.dataset.tab) closeWin(); else openWin(b.dataset.tab); };
    for (const b of document.querySelectorAll('.nb[data-key]')) b.onclick = () => { play('click'); openKey(b.dataset.key); };
    $('panel-close').onclick = closeWin; $('panel-dim').onclick = closeWin; $('panel-grip').onclick = closeWin;
    padHold('pl', -1); padHold('pr', 1);
    $('pd').onpointerdown = (e) => { e.preventDefault(); g.down(); };
    $('jp').onpointerdown = (e) => { e.preventDefault(); g.jump(); };
    $('ds').onpointerdown = (e) => { e.preventDefault(); g.dash(); };   // v546 회피
    $('au').onclick = () => { play('click'); g.setAuto(S.auto === false); toast(g.S.auto === false ? '수동 — ◀ ▶ 로 움직이고 점프 · 무공은 칸을 눌러요' : '자동 사냥'); save(); paintHud(); };
  }
  // 위 상태 줄: 얼굴 · 이름 · 전직 · Lv · 경험치 · 은자 · 뽑기권
  paintPortrait(H);
  const xp = Math.min(100, (H.exp / (H.lv >= LEVEL_MAX ? trNeed(H.tr) : expToNext(H.lv))) * 100), jn = JOBS[H.job].name, rk = H.adv ? `${H.adv}차 전직` : '입문';   // v648 Lv 150이면 다음 초월까지
  $('me-job').textContent = jn; $('me-rank').textContent = rk; $('me-nm').textContent = `${jn} · ${rk}`;
  $('me-lv').textContent = H.tr > 0 ? `Lv.${H.lv} 초월 ${H.tr}` : `Lv.${H.lv}`;
  { const up = lastLv && H.lv > lastLv; lastLv = H.lv; if (up) { levelUpFx(H.lv); if (open && keyOf() === 'hero:0') paintWin(); } }   // 스탯 칸을 연 채 레벨이 오르면 남은 점수 · 단추를 바로 맞춘다
  $('xp-txt').textContent = `EXP ${xp.toFixed(2)}%`; $('xp-fill').style.width = `${xp}%`;
  $('hb-xp-txt').textContent = `${xp.toFixed(2)}%`; $('hb-xp-fill').style.width = `${xp}%`;   // v624 Lv · HP 상자 안 EXP 줄
  $('g-gold').textContent = hudNarrow ? unitT(S.wallet.gold) : unit(S.wallet.gold); $('g-tix').textContent = S.wallet['ticket:gear'] || 0;
  // 위 가운데: 장 이름 · 칸 진행(처치 n/20 → 두목 도전) · 두목전이면 두목 체력
  const ch = Math.ceil(T.idx / 10), st = ((T.idx - 1) % 10) + 1, boss = !!g.bossFight, Hh = F.hero;
  $('chap').textContent = `${ch}. ${chapterName(T.idx)}`;
  const bm0 = boss ? g.bossFight.mobs.find((m) => m.kind === 'boss') : null, spR = boss ? (bm0 ? Math.max(0, bm0.hp / bm0.st.hp) : 0) : Math.min(1, T.kills / STAGE_KILLS);
  $('sp').classList.toggle('boss', boss); $('sp-fill').style.width = `${spR * 100}%`;
  const far = !boss && g.farming(), waiting = !boss && T.auto && T.failIdx === T.idx && (far || g.canChallenge()) && !g.autoReady();   // v526 진 칸: 더 강해질 때까지 반복 사냥 · v838 사냥 칸은 처치 수와 상관없이
  // v832 기다리는 동안 이 줄이 「다시 나아갈 전투력」 게이지 — 진 때 전투력(0%)에서 +5%(100%)까지. 전엔 「반복 사냥」뿐이라 무엇을 채워야 하는지가 설정 창에만 있었다(레벨업이면 바로 풀린다)
  const pwNow = g.power(), wNeed = waiting ? g.autoNeed() : 0; let wR = wNeed ? Math.max(0, Math.min(1, (pwNow - (T.failPw || 0)) / Math.max(1, wNeed - (T.failPw || 0)))) : 0;
  const backMs = wNeed ? g.restMs() : 0; if (backMs) wR = Math.max(wR, 1 - backMs / RETREAT_BACK_MS);   // v840 쓰러져 물러난 것이면 남은 시간으로(전투력이 먼저 차면 그때)
  $('sp').classList.toggle('wait', !!wNeed); if (wNeed) $('sp-fill').style.width = `${wR * 100}%`;
  const dgs = g.dgStatus();   // v531 실제 던전 안
  if (dgs) { $('sp').classList.add('boss'); $('sp-fill').style.width = `${dgs.p * 100}%`; }
  pvSp(dgs ? dgs.p : wNeed ? wR : spR, boss || !!dgs);   // v830 창 머리의 싸움 띠 아래 줄
  $('sp-txt').textContent = dgs ? `던전 · ${dgs.title}` : g.bossFight?.def.raid ? `${g.bossFight.def.practice ? '연습' : '토벌'} · 두목 ${Math.ceil(spR * 100)}%` : boss ? `Stage ${st}/10 · 두목 ${Math.ceil(spR * 100)}%` : backMs ? `${hudNarrow ? '' : `Stage ${st}/10 · `}${Math.floor(backMs / 60000)}:${String(Math.floor(backMs / 1000) % 60).padStart(2, '0')} 뒤 다시 도전` : wNeed ? (hudNarrow ? `전투력 ${unit(Math.max(1, wNeed - pwNow))} 남음` : `Stage ${st}/10 · 도전까지 전투력 ${unit(Math.max(1, wNeed - pwNow))}`) : waiting ? `Stage ${st}/10 · 반복 사냥` : `Stage ${st}/10 · ${Math.min(T.kills, STAGE_KILLS)}/${STAGE_KILLS}`;
  // 왼쪽 아래: 무인 체력
  const hpR = Math.max(0, Hh.hp / Hh.st.hp);
  $('hp-fill').style.width = `${hpR * 100}%`; $('hp-fill').parentNode.classList.toggle('low', hpR > 0 && hpR < 0.3);   // 흰 줄(#hp-trail)은 heroBarFx가 그린다
  document.documentElement.classList.toggle('hb-low', opt.gfx === 'low');
  $('hp-txt').textContent = `HP ${unit(Math.max(0, Hh.hp))} / ${unit(Hh.st.hp)}`;
  // 들판: 전투력 · 길잡이 · 칸 진행(두목전이면 두목 체력 · 남은 시간) · 두목 도전
  { $('pw').textContent = pwN(pwNow); pwWatch(pwNow); }   // v534 전투력이 바뀌면 튀어 오름 · v832 끝자리까지
  const cur = guideCurrent(S.q.guide), cs = cur && S.q.guide[cur.id], qb = $('qc');
  // v584 길잡이를 다 끝내면 같은 칸에 「오늘 할 일」 다음 것(또는 하루 상자) — 누르면 그 창
  // v827 잇는 임무 — 길잡이가 기다리는 단계(레벨 · 수집 · 방치)이거나 다 끝났으면 같은 칸에 끝없이. 끝낸 임무 받기 > 하루 상자 > 하고 있는 임무(오늘 할 일의 다음 것은 「오늘」 창에서)
  const lp = g.loopState(), lq = lp.on && lp.id ? lp : null;
  const td0 = cur ? null : todayNext(), td = lq ? (td0?.ready && !lq.done ? td0 : null) : td0;
  qb.classList.toggle('hidden', !cur && !td && !lq);
  if (!cur && td) { qb.classList.toggle('ready', !!td.ready); const qk = `td:${td.key}`; if (qb.dataset.k !== qk) { qb.dataset.k = qk; qb.innerHTML = `<div class="qh"><em>${td.ready ? '받기' : '오늘'}</em>오늘 할 일</div><div class="qb">${esc(td.label)}<small>${esc(td.sub)}</small></div>`; } }
  else if (lq) { qb.classList.toggle('ready', lq.done); const wn = cur ? guideWait(cur) : '', qk = `lp:${lq.n}:${lq.id}:${lq.p}:${lq.done ? 1 : 0}:${wn}`; if (qb.dataset.k !== qk) { qb.dataset.k = qk; qb.innerHTML = `<div class="qh"><em>${lq.done ? '완료' : '진행'}</em><span class="qt">잇는 임무 ${lq.n + 1}</span>${wn ? `<i class="qw"><b>길잡이 </b>${esc(wn)}</i>` : ''}</div><div class="qb">${esc(loopLabel(lq))}<small>${lq.done ? '받기 ▶' : `${lq.p}/${lq.need}`}</small></div>`; } }
  else if (cur) { qb.classList.toggle('ready', !!cs?.done); const qk = `${cur.id}:${cs?.p || 0}:${cs?.done ? 1 : 0}`; if (qb.dataset.k !== qk) { qb.dataset.k = qk; qb.innerHTML = `<div class="qh"><em>${cs?.done ? '완료' : '진행'}</em>길잡이 ${gdNo(cur.id)}</div><div class="qb">${esc(guideLabel(cur))}<small>${cs?.done ? '받기 ▶' : `${cs?.p || 0}/${cur.need}`}</small></div>`; } }   // 왼쪽 길잡이 카드: 상태 · 할 일 · 진행
  { const f = g.fateState(), fb = $('fc'), fk = f.ready > 0 ? `r${f.ready}` : `${Math.floor((f.g / f.need) * 100)}`;   // 기연 칸
    fb.classList.toggle('hidden', hudGated() && !(f.ready > 0 || g.fate().n > 0)); fb.classList.toggle('ready', f.ready > 0); fb.classList.toggle('fate-solo', !cur && !td && !lq);
    if (fb.dataset.k !== fk) { fb.dataset.k = fk; $('fc-n').textContent = f.ready > 0 ? (f.ready > 1 ? `고르기 ${f.ready}` : '고르기') : `${fk}%`; $('fc-n').dataset.s = f.ready > 0 ? f.ready : `${fk}%`; $('fc-fill').style.width = `${f.ready > 0 ? 100 : fk}%`; } }
  paintRc();
  paintEv();   // v636 축제 칩
  paintBf(); paintLvb();   // v634 단약 · 성장 봇짐
  paintIdl();   // v636 방치 쌓임
  paintUnlock();
  const ready = !boss && !dgs && (g.canChallenge() || far), hop = ready && far && !(T.pin && g.canChallenge());   // v838 hop: 누르면 최고 칸으로(그 밖에는 이 칸 두목)
  { const bb = $('btn-boss'), tx = hop ? '최고 칸 도전' : '두목 도전'; bb.classList.toggle('hidden', !ready); bb.classList.toggle('ready', ready && !waiting); if (bb.textContent !== tx) bb.textContent = tx; }   // 더 강해져야 하는 동안에는 반짝이지 않는다(누르라고 재촉하지 않게)
  const ch2 = $('contest-hud');
  document.body.classList.toggle('indg', !!dgs);
  ch2.classList.toggle('hidden', !boss && !dgs); if (!boss) ch2.classList.remove('chb'); document.body.classList.toggle('bossing', boss || !!dgs); ch2.classList.toggle('dg', !!dgs); $('dg-leave').classList.toggle('hidden', !dgs && !g.bossFight?.def.raid);   // 두목전엔 길잡이 카드를 숨겨 두목 막대에 눈이 가게   // 두목전일 때만(평소 진행은 위 가운데 막대)
  wbHud(dgs?.type === 'wboss');
  if (dgs) {
    $('contest-st').textContent = ''; $('contest-title').classList.remove('ep'); $('contest-title').textContent = dgs.title;
    $('contest-fill').style.width = `${dgs.p * 100}%`; $('contest-pct').textContent = `${Math.floor(dgs.p * 100)}%`;
    $('contest-sub').textContent = dgs.type === 'wboss' ? dgs.label.replace(/^피해 \d+ · /, '') : `${dgs.label.replace(/\d{5,}/g, (n) => unit(+n))} · 남은 ${Math.ceil(dgs.leftMs / 1000)}초`;   // v712 월드보스는 피해(큰 수) · 시간(고리)이 이미 보인다
    sgHud(dgs.sg);   // v636 기세동 기세 막대
  } else if (boss) {
    sgHud(null);
    const B = g.bossFight, bm = B.mobs.find((m) => m.kind === 'boss');
    const bp = bm ? Math.max(0, bm.hp / bm.st.hp) : 0;
    $('contest-st').textContent = B.def.raid ? '' : `${ch}장 ${st}칸`;   // v850 진행 줄이 숨는 동안 몇 칸인지는 여기서
    $('contest-title').classList.toggle('ep', !!bm?.cb); if (!bm?.cb) $('contest-title').textContent = `${bm ? mobName(bm, z, chapterOf(T.idx)) : '두목'}`;
    $('contest-fill').style.width = `${bp * 100}%`; $('contest-pct').textContent = `${Math.ceil(bp * 100)}%`;   // v519 두목 체력 막대
    const cb = bm?.cb; ch2.classList.toggle('chb', !!cb);
    if (cb) {   // v532 장 두목: 막대 세 줄(줄마다 빛깔) · ×남은 줄 · 무력화 게이지 · 국면
      const bars = CB.bars, left = bp * bars, cur = Math.max(1, Math.ceil(left - 1e-9)), part = left - (cur - 1);
      $('contest-fill').style.width = `${Math.max(0, Math.min(1, part)) * 100}%`; ch2.dataset.bar = String(cur);
      $('contest-pct').textContent = `×${cur} · ${Math.ceil(bp * 100)}%`;
      { const D = CHBOSS[cb.ch], e = $('contest-title'); if (e.textContent !== `${D.name} — ${D.title}`) e.innerHTML = `${esc(D.name)}<i> — ${esc(D.title)}</i>`; }
      const stun = bm.stunUntil > B.t;
      $('cb-gg').style.width = `${stun ? 100 : cb.gg / 10}%`; $('cb-gg').parentNode.classList.toggle('stun', stun);
      $('cb-ph').textContent = stun ? '기절!' : ['', '분노', '필살'][cb.phase];
    }
    $('contest-sub').textContent = B.def.raid ? `남은 ${Math.max(0, Math.ceil((B.limitMs - B.t) / 1000))}초 · ${raidAim(B)}` : bm?.cb ? `남은 ${Math.max(0, Math.ceil((B.limitMs - B.t) / 1000))}초 · ${(g.S.chb?.[bm.cb.ch] ? (g.S.chbDay?.[bm.cb.ch] === dayKey(now()) ? '오늘 보상은 받았어요' : '다시 깨면 강화석 · 뽑기권(하루 한 번)') : '첫 처치 — 확정 장비 · 칭호')}` : `남은 ${Math.max(0, Math.ceil((B.limitMs - B.t) / 1000))}초${T.idx < T.top ? ' · 이미 깬 칸 — 보상은 처음 한 번' : ` · 클리어 보상 은자 ${unit(2 * 27 * goldPerMob(T.idx))} · 뽑기권 ${T.idx % 10 === 0 ? 10 : 1}`}`;
    if (B.over) $('contest-sub').textContent = `연장전 · ${$('contest-sub').textContent}`; $('contest-hud').classList.toggle('over', !!B.over);   // v840
  } else {
    $('contest-title').textContent = `Stage ${st}/10`;
    $('contest-sub').textContent = ready ? '두목 준비 — 「두목 도전」' : `처치 ${T.kills} / ${STAGE_KILLS}`;
  }
  // 피해 측정기(설정에서 켬): 최근 10초 초당 피해 · 분당 처치
  const dm = $('dpsm'); dm.style.display = opt.dps ? 'block' : 'none';
  if (opt.dps) { const nowT = now(); while (dmgLog.length && dmgLog[0][0] < nowT - 10000) dmgLog.shift(); const sum = dmgLog.reduce((a, d) => a + d[1], 0); dm.innerHTML = `<b>초당 피해</b>${unit(sum / 10)}<br><b>분당 처치</b>${killRate()}`; }
  $('loglines').innerHTML = logLines.slice(0, 3).map((l) => `<div>${esc(l)}</div>`).join('');
  navDots();
  // 무공 줄: 자동 · 여섯 칸 · 점프 (수동이면 ◀▼▶)
  const au = $('au'); au.classList.toggle('on', S.auto !== false); au.textContent = S.auto === false ? '수동' : '자동';
  $('pad').classList.toggle('hidden', S.auto !== false);
  const sl = $('slots'), kit = Hh.kit || [];
  if (sl.children.length !== SLOT_N) {
    sl.innerHTML = '';
    for (let i = 0; i < SLOT_N; i++) {
      const b = document.createElement('button'); b.className = 'sk'; b.dataset.i = i;
      b.onpointerdown = (e) => { e.preventDefault(); if (!(g.ensureFight().hero.kit || [])[i]) { const lt = +b.dataset.lt; if (!b.classList.contains('locked')) openKey('hero:1'); else if (g.S.hero.lv < JOB_LV[lt]) toast(`${lt}차 전직(Lv ${JOB_LV[lt]})을 하면 열려요 · 지금 Lv ${g.S.hero.lv}`); else { toast(`${lt}차 전직 던전을 깨면 열려요`); openKey('hero:3'); } return; } g.ensureFight().press({ slot: i }); };   // 빈 칸은 무공 창으로 · 잠긴 칸은 언제 열리는지 알림(레벨이 됐으면 전직 창으로)
      sl.append(b);
    }
  }
  // v519 아직 안 열린 칸 — 다음 전직에 열리는 무공의 차수(자물쇠 + n차)
  const lockedT = (KIT[H.job] || []).filter((x) => x.kind !== 'passive' && x.tier > (H.adv || 0)).map((x) => x.tier).sort((a, b) => a - b);
  let emptyN = 0;
  for (const b of sl.children) {
    const i = +b.dataset.i, k = kit[i], sk = k && skillById(k.id);
    const li = sk ? -1 : emptyN++, lt = li < 0 ? null : lockedT[li] ?? null;
    b.classList.toggle('locked', lt != null); b.classList.toggle('far', lt != null && li > 0 && hudGated());   // v817 far: 그다음에 열릴 칸들 — 숨긴다
    b.classList.toggle('ready', !!sk && !(Hh.cds && Hh.cds[i] > F.t));
    b.style.borderColor = sk ? sk.col : '';
    const ltTxt = lt == null ? '' : H.lv < JOB_LV[lt] ? `Lv ${JOB_LV[lt]}` : "전직";   // 언제 열리는지: 레벨이 모자라면 그 레벨 · 됐으면 전직
    if (lt != null) b.dataset.lt = lt; else delete b.dataset.lt;
    const name = sk ? sk.name.slice(0, 2) : lt != null ? `L${lt}:${ltTxt}` : '+';
    b.classList.toggle('empty', !sk); b.title = sk ? sk.name : lt != null ? `${lt}차 전직(Lv ${JOB_LV[lt]})에 열려요` : '무공 끼우기';
    if (b.dataset.n !== name || (b.dataset.k || '') !== (sk ? sk.id : '')) { b.dataset.n = name; b.dataset.k = sk ? sk.id : ''; b.classList.remove('art'); b.innerHTML = lt != null ? `<svg class="ic lk" viewBox="0 0 24 24"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg><span class="lt">${ltTxt}</span>` : `${sk ? `<img class="pic" src="art/s2/skill/${sk.id}.webp" alt="" decoding="async" onload="this.parentNode?.classList.add('art')" onerror="this.remove()">` : ''}<span class="nm" style="color:${sk ? sk.col : ''}">${name}</span><span class="t">${sk ? 'ⅠⅡⅢⅣⅤⅥ'[sk.tier] || '' : ''}</span>${sk && k.auto ? '<i class="ad"></i>' : ''}`; }
    // 쿨: 이름은 그대로 두고 위에 시계 방향으로 걷히는 그늘 + 남은 초
    let cd = b.querySelector('.cdw');
    const remain = sk && Hh.cds ? Hh.cds[i] - F.t : 0, left = Math.ceil(remain / 1000);
    if (left > 0) { if (!cd) { cd = document.createElement('div'); cd.className = 'cdw'; b.append(cd); } cd.style.setProperty('--p', `${Math.min(100, (remain / (k.cdMs || 1)) * 100)}%`); cd.textContent = left; } else if (cd) { cd.remove(); if ((k?.cdMs || 0) >= 8000 && opt.gfx !== 'low') { b.classList.remove('rdy'); void b.offsetWidth; b.classList.add('rdy'); setTimeout(() => b.classList.remove('rdy'), 620); } }   // v798 쿨이 끝난 순간 한 번 반짝
  }
}
function padHold(id, dir) {
  const b = $(id);
  const on = (e) => { e.preventDefault(); b.classList.add('on'); g.hold(dir); };
  const off = () => { if (!b.classList.contains('on')) return; b.classList.remove('on'); g.hold(0); };
  b.onpointerdown = on; b.onpointerup = off; b.onpointerleave = off; b.onpointercancel = off;
}
// v520 보상 연출 — 받은 곳에서 은자 알이 튀어 올라 왼쪽 위 은자 칸으로 빨려 든다
function coinFly(from, to, n) {
  if (!from || !to || opt.gfx === 'low') return;
  const a = from.getBoundingClientRect(), b = to.getBoundingClientRect(), host = $('battle'), H = host.getBoundingClientRect();
  const rot = document.body.classList.contains('rot');
  const loc = (r) => rot ? [r.top + r.height / 2 - H.top, H.right - (r.left + r.width / 2)] : [r.left + r.width / 2 - H.left, r.top + r.height / 2 - H.top];   // 돌린 화면이면 기기 좌표를 게임 좌표로
  const [ax, ay] = loc(a), [bx, by] = loc(b);
  for (let i = 0; i < n; i++) {
    const c = document.createElement('i'); c.className = 'coin s coinfly'; c.style.cssText = `left:${ax}px;top:${ay}px`; host.append(c);
    const sx = (Math.random() - 0.5) * 90, sy = -30 - Math.random() * 50, d = 650 + i * 45;
    c.animate([{ transform: 'translate(-50%,-50%) scale(.6)', opacity: 0 }, { transform: `translate(calc(-50% + ${sx}px), calc(-50% + ${sy}px)) scale(1.1)`, opacity: 1, offset: 0.3 }, { transform: `translate(calc(-50% + ${bx - ax}px), calc(-50% + ${by - ay}px)) scale(.5)`, opacity: 0.9 }], { duration: d, easing: 'cubic-bezier(.3,.7,.4,1)' }).onfinish = () => c.remove();
  }
  setTimeout(() => { to.parentNode?.classList.remove('bump'); void to.offsetWidth; to.parentNode?.classList.add('bump'); }, 640);
}
// v584 오늘 할 일 다음 것 — 열렸고 덜 한 것 중 첫째 · 다 했으면 하루 상자 · 그것도 받았으면 없음
function todayNext() {
  if (!g) return null;
  const TC = g.todayChest();
  if (TC.can) return { key: 'chest', label: '하루 상자 열기', sub: '다 했어요 — 받기 ▶', go: 'today:0', ready: true };
  const x = g.today().find((t) => t.open && !t.done);
  return x ? { key: `${x.id}:${x.n}`, label: x.name, sub: x.of ? `${x.n}/${x.of} ▶` : `받을 것 ${x.n} ▶`, go: x.go } : null;
}
// v838 「두목 도전」 — 이 칸 두목 · 자동으로 사냥 칸에 있으면 최고 칸으로(처치가 차 있으면 바로 두목, 아니면 몹부터)
function bossTap() {
  if (!g.pushNow()) { toast(`몹을 ${STAGE_KILLS}마리 잡으면 도전할 수 있어요`); return; }
  const T = g.stage(); toast(g.bossFight ? '칸 두목 도전!' : `${cellName(T.idx)} 도전 — 몹 ${STAGE_KILLS - T.kills}마리를 잡으면 두목`);
}
// v827 잇는 임무 — 받기 · 가기(칸 두목은 바로 도전 · 사냥은 임무 창)
function loopTake() {
  const r = g.claimLoop();
  if (r) { toast(`잇는 임무 보상 — 은자 +${unit(r.gold)}${r.tix ? ' · 장비 뽑기권 +1' : ''}`); play('loot'); coinFly($('qc'), $('g-gold'), 6); }
  save(); paintHud(); paintRc(true); paintWin(); return r;
}
function loopTap(lp) {
  if (lp.done) { loopTake(); return; }
  play('click');
  if (lp.id === 'stage' && (g.canChallenge() || g.farming())) { bossTap(); return; }
  openKey(lp.go ? goKey(lp.go) : 'mission:0');
}
function onGuide() {
  const cur = guideCurrent(g.S.q.guide), cs = cur && g.S.q.guide[cur.id];
  { const lp = g.loopState();   // v827 칸이 잇는 임무를 보여 줄 때(paintHud와 같은 차례: 끝낸 임무 > 하루 상자 > 하고 있는 임무)
    if (lp.on && lp.id) { const td = cur ? null : todayNext(); if (td?.ready && !lp.done) { play('click'); openKey(td.go); } else loopTap(lp); return; } }
  if (!cur) { const td = todayNext(); if (td) { play('click'); openKey(td.go); } return; }
  if (cs?.done) { const w0 = { ...g.S.wallet }, r = g.claimGuide(); if (r) { const t = msGot(w0, g.S.wallet); toast(`길잡이 ${gdNo(r.id)} 보상${t ? ` · ${t}` : ''}`); play('loot'); coinFly($('qc'), $('g-gold'), 8); } save(); paintHud(); }   // v835 「· 물건」이라고만 했다 → 받은 것의 이름(장비 뽑기권 +10)
  else if (cur.go === 'fate' && g.fateState().ready > 0) { play('click'); fatePop(); }   // 기연 — 카드가 있으면 바로 고르기(없으면 사냥 칸으로)
  else if (cur.go) guideGo(cur);
  else { play('click'); openKey('mission:0'); }   // v770 레벨 · 정예 · 두목 · 방치처럼 사냥이 채우는 단계 — 전엔 눌러도 아무 일이 없었다
}
// v836 길잡이 「가기」 — 성혼은 창(장비 > 강화·성혼)을 연 뒤 칸의 강화 · 성혼 창까지 연다.
//   열린 화면 첫 장에는 재료 · 모두 강화 · 복구 주문서뿐이라(칸 카드는 그 아래 · 단추 이름은 「열기」) 길잡이만 따라온 사람이 「성혼」 앞에서 56분을 멈춰 있었다
const starSlot = () => { const G = g.S.gear, L = g.S.hero.lv, ok = SLOTS.filter((s) => G.eq[s] && !G.slots[s].broken && G.slots[s].star < STAR_MAX); return ok.find((s) => have(starCost(G.slots[s].star, L))) || ok[0] || null; };
function guideGo(q) { openKey(goKey(q.go)); if (q.ev === 'star') { const sl = starSlot(); if (sl) enhPop(sl); } }
const goKey = (go) => ({ gear: 'gear:0', gacha: 'gear:1', skill: 'hero:1', slot: 'gear:2', job: 'hero:3', pal: 'grow:1', weapon: 'grow:0', relic: 'grow:2', daily: 'content:0', realm: 'grow:3', hunt: 'content:3', stat: 'hero:0', fate: 'content:3', shop: 'shop:0', shard: 'gear:3', party: 'party:0', pass: 'pass:0', coll: 'grow:0' }[go] || 'mission:0');

// ── 옆보기 사냥 화면 ──
const cv = $('cv'), cx = cv.getContext('2d');
// v830 창 머리의 싸움 띠 — 창이 사냥 화면을 다 가리니, 무인 둘레(머리 위 ~ 발밑)를 한 줄 띠로 줄여 창 머리에 옮겨 그린다
//   사냥 화면 그림을 그대로 복사한다(1초에 30번쯤 · 가벼운 그래픽은 15번) — 따로 그리는 것이 없어 두목 · 무공 · 쓰러짐이 그대로 보인다
const pvEl = $('pv'), pvCv = pvEl.querySelector('canvas'), pvX = pvCv.getContext('2d');
const PV_BAND = 104, PV_UP = 92;   // 띠에 담는 높이 · 그 가운데 발 위쪽 몫(무인 그림 크기 sc에 곱한다 — 무인이 띠 높이의 2/3쯤)
let pvCam = null, pvW = 0, pvH = 0, pvAt = 0, pvTop = null, pvBasis = 0, pvNil = false, pvN = 0, pvSrc = null;
if (typeof ResizeObserver === 'function') new ResizeObserver(() => { pvW = pvEl.clientWidth; pvH = pvEl.clientHeight; }).observe(pvEl);
function pvPaint(t) {
  if (!open || !pvCam) { pvTop = null; return; }
  const dtp = t - pvAt; if (dtp < (opt.gfx === 'low' ? 62 : 30)) return;
  const nil = pvW < 110 || pvH < 24; if (nil !== pvNil) { pvNil = nil; pvEl.classList.toggle('nil', nil); }
  if (nil || !cv.width || !cv.height) return;   // 빈 그림판은 옮겨 그릴 수 없다(예외)
  pvAt = t; pvN++;
  const [hx, hy, sc, W, Hh, dpr] = pvCam, bandH = Math.min(Hh, PV_BAND * sc), z = pvH / bandH;
  // 위아래: 무인을 천천히 따라간다(0.28초 — 뛸 때마다 배경이 출렁이지 않게). 다만 머리 · 발이 띠 밖으로 나가지는 않게
  const want = hy - PV_UP * sc;
  pvTop = pvTop === null || dtp > 500 ? want : pvTop + (want - pvTop) * (1 - Math.exp(-dtp / 280));
  pvTop = Math.max(hy - bandH + 4 * sc, Math.min(hy - 78 * sc, pvTop));
  const top = Math.max(0, Math.min(Hh - bandH, pvTop));
  const basis = Math.max(160, Math.min(420, Math.round(W * z))); if (basis !== pvBasis) { pvBasis = basis; pvEl.style.setProperty('--pvw', `${basis}px`); }   // 자리가 되면 화면 가로를 다 담는다
  const srcW = Math.min(W, pvW / z), sx = Math.max(0, Math.min(W - srcW, hx - srcW / 2)), dw = srcW * z;   // 자리가 좁으면 무인 둘레만
  const q = Math.max(dpr, Math.sqrt(72000 / (pvW * pvH)));   // 그림판이 아주 작으면 그래픽 가속을 끄는 브라우저가 있어(옮겨 그리기가 느려진다) 넓이를 그 문턱 위로 둔다
  const bw = Math.round(pvW * q), bh = Math.round(pvH * q); if (pvCv.width !== bw || pvCv.height !== bh) { pvCv.width = bw; pvCv.height = bh; }
  pvX.clearRect(0, 0, bw, bh);
  pvX.drawImage(cv, sx * dpr, top * dpr, srcW * dpr, bandH * dpr, ((pvW - dw) / 2) * q, 0, dw * q, bh);
  pvSrc = [sx, top, srcW, bandH, hx, hy, sc];   // 시험용(띠에 담은 자리 · 그때의 무인 자리)
}
function pvSp(r, boss) {   // 띠 아래 끝의 칸 진행 줄 — 들판 위 가운데 줄과 같은 값
  const v = Math.round(Math.max(0, Math.min(1, r)) * 100);
  if (pvSp.v !== v) { pvSp.v = v; $('pv').style.setProperty('--sp', String(v / 100)); }
  if (pvSp.b !== boss) { pvSp.b = boss; $('pv').classList.toggle('boss', boss); }
}
const floats = [];
const mobHit = new Map();   // 몹 id → 맞은 때(번쩍 · 밀림)
// v600 타격감 1 — 치명타 임팩트: 맞는 자리에 충격 고리 + 튀는 불티, 몹이 더 크게 밀리고 눌림, 짧은 흔들림 · 진동. 두목전 · 던전에선 0.03초 멈칫(사냥터는 사냥 속도가 줄지 않게 멈칫 없음)
const mobCrit = new Map();   // 몹 id → 치명타 맞은 때
const impacts = [];          // { x, y, at, crit, dir }
let lastCritStop = 0;
// 두목 타격 — 체력 줄 떨림 · 테두리 번쩍 · 고비(75/50/25%) · 무력화/약점 터짐 · 마지막 일격. 전부 그리기만(엔진은 그대로)
const bossFeel = { F: null, r: 1, trail: 1, hold: 0, dom: false, shakeAt: -1e9, amp: 0, flashAt: -1e9, msAt: -1e9, popAt: -1e9, stFlashAt: -1e9, burstAt: -1e9, whiteAt: -1e9, kill: null, lastR: null, lastF: null };
const BOSS_MS = [0.75, 0.5, 0.25];
// 두목 체력 막대(위 가운데 · DOM) — 깎인 몫은 흰 줄로 0.25초 머물다 금빛으로 줄어들고, 맞을 때마다 0.12초 떨린다
// v624 무인 체력 막대 — 깎인 몫은 흰 줄로 0.4초 머물다 줄어든다(두목 막대와 같은 느낌), 차오르면 바로 맞춘다
const heroFeel = { r: 1, trail: 1, hold: 0, F: null };
function heroBarFx(t, fdt, F) {
  const hf = heroFeel, H = F && F.hero; if (!H) return;
  const r = Math.max(0, Math.min(1, H.hp / H.st.hp));
  if (hf.F !== F || r >= hf.trail) { hf.F = F; hf.trail = r; }
  else if (r < hf.r - 1e-9 && hf.trail - hf.r < 0.004) hf.hold = t + 400;
  if (t >= hf.hold && hf.trail > r) hf.trail = Math.max(r, hf.trail - Math.max(0.004, (hf.trail - r) * 0.008 * fdt));
  hf.r = r; $('hp-trail').style.width = `${hf.trail * 100}%`;
}
function bossBarFx(t, fdt) {
  const bf = bossFeel, B = g.bossFight, bm = B && B.mobs.find((m) => m.kind === 'boss'), bar = $('contest-bar'), tr = $('contest-trail'), pop = $('contest-pop');
  if (!bm || opt.gfx === 'low') { if (bf.dom) { bf.dom = false; bf.F = null; bar.style.transform = ''; bar.className = ''; tr.style.width = '0'; pop.classList.remove('on'); } return; }
  const r = Math.max(0, bm.hp / bm.st.hp);
  if (bf.F !== B) { bf.F = B; bf.r = r; bf.trail = r; bf.hold = 0; }
  if (!bf.dom) { bf.dom = true; bar.classList.add('bf'); }
  if (r < bf.r - 1e-9 && t >= bf.hold && bf.trail - bf.r < 0.004) bf.hold = t + 250;   // 새 덩어리가 깎이면 잠깐 머문다(이미 줄어드는 중이면 그대로 이어서)
  bf.r = r; if (bf.trail < r) bf.trail = r;
  if (t >= bf.hold && bf.trail > r) bf.trail = Math.max(r, bf.trail - Math.max(0.0002, (bf.trail - r) * 0.008) * fdt);
  const cb = bm.cb, bars = cb ? CB.bars : 1, cur = Math.max(1, Math.ceil(r * bars - 1e-9)), part = (v) => Math.max(0, Math.min(1, v * bars - (cur - 1)));
  $('contest-fill').style.width = `${part(r) * 100}%`; tr.style.width = `${part(bf.trail) * 100}%`;
  bar.classList.toggle('go', t >= bf.hold); bar.classList.toggle('nt', !cb);
  const sa = t - bf.shakeAt, q = sa >= 0 && sa < 120 && opt.shake ? bf.amp * (1 - sa / 120) : 0;
  bar.style.transform = q ? `translate(${(Math.sin(sa * 0.16) * q).toFixed(1)}px,${(Math.cos(sa * 0.21) * q * 0.5).toFixed(1)}px)` : '';
  const fa = t - bf.flashAt; bar.classList.toggle('hitf', fa >= 0 && fa < 150);
  const pa = t - bf.popAt, on = pa >= 0 && pa < 420; if (pop.classList.contains('on') !== on) { pop.classList.toggle('on', on); if (on) pop.style.left = `${part(r) * 100}%`; }
}
// 화면 전체 번쩍 · 가장자리 번쩍 · 마지막 일격 파편(화면 자리 — 싸움이 끝나 맵이 바뀌어도 그 자리에 남는다)
function drawBossFeel(cx, W, Hh, k, t) {
  const bf = bossFeel; if (opt.gfx === 'low') { bf.kill = null; return; }
  const ma = (t - bf.msAt) / 260;
  if (ma >= 0 && ma < 1) { const v = cx.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.3, W / 2, Hh / 2, Math.max(W, Hh) * 0.58); v.addColorStop(0, 'rgba(255,236,170,0)'); v.addColorStop(1, `rgba(255,236,170,${0.9 * (1 - ma) * (1 - ma)})`); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = v; cx.fillRect(0, 0, W, Hh); cx.restore(); }
  const sa = (t - bf.stFlashAt) / 120;
  if (sa >= 0 && sa < 1) { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.fillStyle = `rgba(255,240,196,${0.8 * (1 - sa)})`; cx.fillRect(0, 0, W, Hh); cx.restore(); }
  const K = bf.kill;
  if (K) {
    const a = (t - K.at) / 900;
    if (a >= 1) bf.kill = null;
    else if (a >= 0) {
      const e = 1 - Math.pow(1 - a, 3);
      cx.save(); cx.translate(K.x, K.y); cx.globalCompositeOperation = 'lighter';
      // 충격 고리 — 바닥에 납작하게 두 겹 + 몸통 높이에서 둥글게 한 겹
      for (let j = 0; j < 3; j++) { const aj = Math.min(1, a * (1.5 - j * 0.25)); if (aj >= 1) continue; const ej = 1 - (1 - aj) * (1 - aj); cx.globalAlpha = (1 - aj) * (j ? 0.6 : 0.95); cx.strokeStyle = j === 1 ? '#ffd56a' : '#fff6dc'; cx.lineWidth = (1 - aj) * (j ? 5 : 9) * k + 0.5; cx.beginPath(); if (j === 2) cx.arc(0, -34 * k, (24 + ej * 150) * k, 0, 7); else cx.ellipse(0, 0, (30 + ej * (j ? 230 : 170)) * k, (10 + ej * (j ? 62 : 46)) * k, 0, 0, 7); cx.stroke(); }
      if (a < 0.22) { const c = 1 - a / 0.22, gr = cx.createRadialGradient(0, -34 * k, 0, 0, -34 * k, 120 * k); gr.addColorStop(0, `rgba(255,255,255,${c})`); gr.addColorStop(1, 'rgba(255,230,160,0)'); cx.globalAlpha = 1; cx.fillStyle = gr; cx.fillRect(-130 * k, -164 * k, 260 * k, 260 * k); }
      // 빛줄기
      if (a < 0.6) { cx.lineCap = 'round'; cx.strokeStyle = '#fff3c4'; cx.lineWidth = 2.5 * k; cx.globalAlpha = (1 - a / 0.6) * 0.8;
        for (let j = 0; j < 14; j++) { const ang = (j / 14) * Math.PI * 2 + (K.seed % 7) * 0.3, r1 = (20 + e * (120 + (j * 37 % 60))) * k, r0 = r1 - (1 - a) * 46 * k; cx.beginPath(); cx.moveTo(Math.cos(ang) * r0, -34 * k + Math.sin(ang) * r0 * 0.7); cx.lineTo(Math.cos(ang) * r1, -34 * k + Math.sin(ang) * r1 * 0.7); cx.stroke(); } }
      // 파편 — 사방으로 튀어 올랐다 떨어진다(어두운 조각 · 금빛 조각)
      cx.globalCompositeOperation = 'source-over';
      for (let j = 0; j < 26; j++) {
        const s1 = ((K.seed + j * 61) % 97) / 97, s2 = ((K.seed * 3 + j * 29) % 89) / 89, ang = -Math.PI * (0.08 + 0.84 * s1), sp = (150 + s2 * 230) * k, tt = a * 0.9;
        const px = Math.cos(ang) * sp * tt * 1.5, py = -30 * k + Math.sin(ang) * sp * tt * 1.9 + 560 * k * tt * tt, sz = (6 + ((j * 13) % 8)) * k * (1 - a * 0.4), sh = sz * (0.6 + s2 * 0.6);
        cx.save(); cx.globalAlpha = a < 0.7 ? 1 : 1 - (a - 0.7) / 0.3; cx.translate(px, Math.min(py, 6 * k)); cx.rotate(a * (6 + j % 5) * (j % 2 ? 1 : -1)); cx.fillStyle = j % 3 === 0 ? '#ffd56a' : j % 3 === 1 ? '#3a2c26' : '#6b5546'; cx.fillRect(-sz / 2, -sh / 2, sz, sh); if (j % 3) { cx.strokeStyle = '#0008'; cx.lineWidth = 1; cx.strokeRect(-sz / 2, -sh / 2, sz, sh); } cx.restore();
      }
      cx.restore();
    }
  }
  const wa = (t - bf.whiteAt) / 80;
  if (wa >= 0 && wa < 1) { cx.fillStyle = `rgba(255,255,255,${wa < 0.4 ? 1 : 1 - (wa - 0.4) / 0.6})`; cx.fillRect(0, 0, W, Hh); }
}
function drawImpacts(cx, P, k, t, list = impacts) {   // list — 대결 화면은 제 것으로
  for (let i = list.length - 1; i >= 0; i--) {
    const it = list[i], a = (t - it.at) / (it.crit ? 260 : 170); if (a < 0) continue; if (a >= 1) { list.splice(i, 1); continue; }
    const [x, y] = P(it.x, it.y), e = 1 - (1 - a) * (1 - a);
    cx.save(); cx.globalCompositeOperation = 'lighter'; cx.translate(x, y);
    if (it.crit) {
      // 충격 고리(납작한 타원 두 겹) + 가운데 번쩍
      cx.globalAlpha = (1 - a) * 0.9; cx.strokeStyle = '#fff3c4'; cx.lineWidth = (1 - a) * 5 * k + 0.5;
      cx.beginPath(); cx.ellipse(0, 0, (10 + e * 34) * k, (7 + e * 22) * k, 0, 0, 7); cx.stroke();
      cx.globalAlpha = (1 - a) * 0.5; cx.lineWidth = (1 - a) * 2.5 * k + 0.5; cx.beginPath(); cx.ellipse(0, 0, (6 + e * 50) * k, (4 + e * 30) * k, 0, 0, 7); cx.stroke();
      if (a < 0.35) { cx.globalAlpha = (1 - a / 0.35) * 0.85; cx.fillStyle = '#ffffff'; cx.beginPath(); cx.arc(0, 0, (16 - a * 20) * k, 0, 7); cx.fill(); }
    }
    // 불티 — 맞은 쪽으로 쏠려 튄다(치명 9 · 보통 4)
    const n = it.crit ? 9 : 4; cx.strokeStyle = it.crit ? '#ffe28a' : '#fff6d8'; cx.lineCap = 'round';
    for (let j = 0; j < n; j++) {
      const sd = (it.seed + j * 37) % 100 / 100, ang = (it.dir > 0 ? 0 : Math.PI) + (sd - 0.5) * (it.crit ? 2.6 : 1.8) - 0.25, sp = (it.crit ? 46 : 26) * (0.55 + ((it.seed * 7 + j * 53) % 100) / 220) * k;
      const r0 = e * sp, r1 = Math.max(0, r0 - (1 - a) * (it.crit ? 12 : 7) * k), gy = a * a * 10 * k;
      cx.globalAlpha = (1 - a) * (it.crit ? 0.95 : 0.7); cx.lineWidth = (it.crit ? 2.4 : 1.6) * k * (1 - a * 0.6);
      cx.beginPath(); cx.moveTo(Math.cos(ang) * r1, Math.sin(ang) * r1 + gy); cx.lineTo(Math.cos(ang) * r0, Math.sin(ang) * r0 + gy); cx.stroke();
    }
    cx.restore();
  }
}
let freezeUntil = 0;       // 큰 무공 적중 멈칫
// 타격감 2 — 막타 · 무공 임팩트(그리기만 · 엔진 시간은 건드리지 않는다 · 그래픽 낮음이면 모두 끔)
const debris = [];           // 막타 파편 { x, y, vx, vy, at, sz, rot, vr, col, b(튄 횟수), gy(땅 높이) } — 최대 60
const shocks = [];           // 땅 충격 고리 { x, y, at, R(px), dur, col } — 최대 12
const mobSk = new Map();     // 몹 id → [무공에 맞은 때, 차수](더 멀리 밀림)
const DEBRIS_COL = { mob: ['#2b2520', '#efe6d0', '#8a7f70'], elite: ['#2b2520', '#e9d5ff', '#c4a1ff'], boss: ['#2b2520', '#fde68a', '#f59e0b'] };
let punch = { at: -1e9, amp: 0, dur: 160 };   // 무공 당김(차수 1~5 → 2~6%) — 예전 4 · 5차 당김(zoomAt)을 이것 하나로
let vigAt = -1e9, vigLv = 0, vigGr = null, vigKey = '';   // 연속 처치 가장자리 금빛
let hurtGr = null, hurtKey = '';   // v614 칭호 오라 · 맞음 가장자리 그라디언트(한 번 만들어 다시 씀)
let lastCastTier = 0;   // 마지막으로 쓴 무공 차수(무공 타격이 더 밀린다)
const punchNow = (t) => { const p = (t - punch.at) / punch.dur; return p < 0 || p >= 1 ? 0 : punch.amp * (p < 0.2 ? p / 0.2 : (1 - (p - 0.2) / 0.8) ** 2); };
function spawnDebris(m, dir, t) {
  const n = m.kind === 'boss' ? 16 : m.kind === 'elite' ? 12 : 7, cols = DEBRIS_COL[m.kind] || DEBRIS_COL.mob, big = m.kind === 'mob' ? 1 : 1.35;
  for (let j = 0; j < n && debris.length < 60; j++) {
    const tq = Math.floor(t % 1000), r1 = ((m.id * 37 + j * 61 + tq) % 97) / 97, r2 = ((m.id * 13 + j * 29 + tq * 3) % 89) / 89;
    debris.push({ x: m.x + (r2 - 0.5) * 300, y: m.y + 350 + r1 * 700, gy: m.y, vx: dir * (1200 + r1 * 2800) * big + (r2 - 0.5) * 1400, vy: (3400 + r2 * 4600) * big, at: t, sz: (2.8 + r1 * 3.2) * big, rot: r1 * 6.3, vr: (r2 - 0.5) * 26, col: cols[j % cols.length], b: 0 });
  }
}
function drawDebris(cx, P, k, t, dt) {
  const h = dt / 1000;
  for (let i = debris.length - 1; i >= 0; i--) {
    const d = debris[i], a = (t - d.at) / 680; if (a >= 1) { debris.splice(i, 1); continue; } if (a < 0) continue;
    if (d.b < 2) {
      d.x += d.vx * h; d.y += d.vy * h; d.vy -= 30000 * h; d.rot += d.vr * h;
      if (d.y <= d.gy && d.vy < 0) { d.y = d.gy; d.b++; if (d.b === 1) { d.vy = -d.vy * 0.42; d.vx *= 0.55; d.vr *= 0.5; } else { d.vy = 0; d.vx = 0; } }   // 땅에 한 번 튀고 눕는다
    }
    const [x, y] = P(d.x, d.y), r = d.sz * k;
    cx.globalAlpha = a < 0.55 ? 1 : 1 - (a - 0.55) / 0.45; cx.fillStyle = d.col;
    const c = Math.cos(d.rot) * r, s2 = Math.sin(d.rot) * r;
    cx.beginPath(); cx.moveTo(x + c, y - 1.5 * k + s2); cx.lineTo(x - s2 * 0.6, y - 1.5 * k + c * 0.6); cx.lineTo(x - c * 0.8, y - 1.5 * k - s2 * 0.8); cx.fill();
  }
  cx.globalAlpha = 1;
}
function drawShocks(cx, P, k, t) {
  for (let i = shocks.length - 1; i >= 0; i--) {
    const q = shocks[i], a = (t - q.at) / q.dur; if (a >= 1) { shocks.splice(i, 1); continue; } if (a < 0) continue;
    const [x, y] = P(q.x, q.y), e = 1 - (1 - a) ** 3, R = q.R * k * (0.25 + 0.75 * e);
    cx.save(); cx.globalCompositeOperation = 'lighter'; cx.strokeStyle = q.col;
    cx.globalAlpha = (1 - a) * 0.8; cx.lineWidth = (1 - a) * 4 * k + 0.6; cx.beginPath(); cx.ellipse(x, y, R, R * 0.24, 0, 0, 7); cx.stroke();
    cx.globalAlpha = (1 - a) * 0.35; cx.lineWidth = (1 - a) * 9 * k + 0.6; cx.beginPath(); cx.ellipse(x, y, R * 0.7, R * 0.17, 0, 0, 7); cx.stroke();
    cx.restore();
  }
}
let slowUntil = 0;         // v532 느린 화면
// v578 절전
const SAVER_MS = 120000, SAVER_TICK = 250, SAVER_NEW_MS = 300000, SAVER_NEW_LV = 10, SAVER_AFTER = 8000;   // v835 새 무인(Lv 10 아래)은 5분 · 두목 · 던전이 끝나고 8초는 기다린다
const agSum = { claim: 0, pull: 0, kit: 0, enh: 0, daily: 0, train: 0, star: 0, tower: 0, journey: 0, ex: 0, time: 0, wish: 0, tree: 0, job: 0 };   // v674 수련 · 성혼 · 탑 · 강호행도   // v588 자동 성장 합(절전 화면에)
let lastInput = Date.now(), saverOn = false, saverFrame = 0, saverFrom = null, saverForce = false, saverAuto = false, saverHold = 0;   // saverAuto: 시험에서 진짜 손전화처럼 저절로 켜지기를 살림   // 자동 시험(webdriver)에서는 저절로 켜지지 않게(시험이 부를 때만)
// v833 절전을 깨운 누름 — 절전 막은 누르는 순간 걷히는데 손가락은 「뗄 때 그 자리에 있는 것」을 누른다(click). 그래서 깨우는 손가락이 아래 단추(창 · 자동 끄기)와
//   창 바깥(= 안내의 「알겠어요」)을 눌렀다 → 그 누름이 낳은 click은 아래에 닿기 전에 삼킨다(진짜 누름만 · 뗀 뒤 0.4초까지). 자판으로 깨운 글쇠도 거기서 끝.
let wakeEat = 0, wakeKey = '';   // 깨운 누름의 시각(0 = 없음) · 깨운 글쇠(누르고 있는 동안)
const wakeCtl = (el) => !!(el && el.closest && !el.closest('#saver') && el.closest('button, a[href], input, select, [role="button"]'));   // v834 절전 막 위에 보이는 단추
const wake = (e) => {   // v587 고침: 프레임 시각(now = Date.now)과 같은 시계로 — 전엔 performance.now라 깨우자마자 「2분 지남」으로 다시 절전
  const t = Date.now(), was = saverOn; lastInput = t;
  if (e && (e.type === 'pointerdown' || e.type === 'touchstart')) { if (was) { wakeEat = wakeCtl(e.target) ? 0 : t; clearTimeout(wake.t); } else if (wakeEat && t - wakeEat > 80) { wakeEat = 0; clearTimeout(wake.t); } }   /* 한 누름의 pointerdown · touchstart는 잇달아 온다(80ms 안) — 그 뒤의 새 누름은 삼키지 않는다 */
  if (!was) { if (e && e.type === 'keydown') { if (wakeKey && e.repeat && e.code === wakeKey) { e.stopPropagation(); if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); } else wakeKey = ''; } return; }   /* v834 깨운 글쇠의 되풀이 눌림도 거기서 끝 */
  saverOff();
  if (e && e.type === 'keydown') { wakeKey = e.code || ''; e.stopPropagation(); if (e.key === ' ' || e.key === 'Enter') e.preventDefault(); }   /* 깨운 글쇠: Esc가 아래 창을 닫거나 숫자가 창을 열거나 Delete가 자동을 끄지 않게 · 초점 둔 단추도 안 눌리게 */
};
for (const ev of ['pointerdown', 'wheel', 'touchstart']) addEventListener(ev, wake, { capture: true, passive: true });
addEventListener('keydown', wake, true);
for (const ev of ['pointerup', 'pointercancel', 'touchend', 'touchcancel']) addEventListener(ev, () => { if (wakeEat) { clearTimeout(wake.t); wake.t = setTimeout(() => { wakeEat = 0; }, 400); } }, { capture: true, passive: true });
addEventListener('click', (e) => { if (!wakeEat || !e.isTrusted) return; wakeEat = 0; clearTimeout(wake.t); e.stopPropagation(); e.preventDefault(); }, true);   // 코드가 부른 click(단추.click())은 그대로
function saverTick(t) {
  if (!g) return;
  // v835 처음 켠 사람을 지켜보니 2분 24초에 — 첫 두목을 잡는 바로 그 틀에 — 화면이 꺼졌다(싸우는 동안 미뤄 둔 절전이 끝나자마자 켜짐 · 결과를 못 봄).
  //   · 두목 · 던전이 끝나고 8초는 기다린다  · 길 안내가 떠 있으면 기다린다  · 새 무인(Lv 10 아래)은 2분이 아니라 5분(「지켜보기만 해도 강해져요」라 해 놓고 2분 만에 끄지 않게)
  if (g.bossFight || g.dg) saverHold = t;
  if (!saverOn && opt.saver && (!navigator.webdriver || saverForce || saverAuto) && t - lastInput > (g.S.hero.lv < SAVER_NEW_LV ? SAVER_NEW_MS : SAVER_MS) && (saverForce || t - saverHold > SAVER_AFTER) && coachStep < 0 && !open && $('modal').classList.contains('hidden') && !g.bossFight && !g.dg) saverStart(t);
  if (saverOn && t - (saverTick.mv || 0) >= 20000) { saverTick.mv = t; const d = document.querySelector('#saver > div'); if (d) d.style.transform = `translate(${Math.round(Math.sin(t / 37000) * 60)}px, ${Math.round(Math.cos(t / 29000) * 80)}px)`; }   // v586 글자가 천천히 옮겨 다님(화면 자국)
  if (saverOn && t - (saverTick.at || 0) >= 1000) { saverTick.at = t; const sp = document.querySelector('#saver span'); if (sp) { const m = Math.floor((t - saverFrom.at) / 60000); sp.innerHTML = `Lv ${g.S.hero.lv}${g.S.hero.lv > saverFrom.lv ? ` (+${g.S.hero.lv - saverFrom.lv})` : ''} · 처치 +${unit((g.S.kills || 0) - saverFrom.kills)} · 은자 +${unit(Math.max(0, (g.S.wallet.gold || 0) - saverFrom.gold))}<br><small>${m}분째 홀로 사냥 중${(() => { const a = agLine(saverFrom.ag); return a ? ` · 자동 성장 — ${a}` : ''; })()}</small>`; } }
}
// v587 절전 들어가기 — 저절로(2분) 또는 위 「절전」 단추. 사냥 · 두목 도전 · 레벨업 · 은자는 그대로(엔진은 계속), 화면만 덜 쓴다
function saverStart(t = now()) {
  if (saverOn || !g) return;
  if (open) closeWin(); if (!$('modal').classList.contains('hidden')) closeModal();
  if (featCur) { featSeen.delete(featCur.id); featSave(); featEnd(); }   // v835 떠 있던 새 기능 띠는 접어 둔다(안 본 것으로 — 돌아오면 다시 뜬다). 전엔 검은 절전 화면 위에 띠만 떠 있었다
  document.activeElement?.blur?.();   // v834 「절전」 단추에 초점이 남으면 깨우는 Space · Enter가 그 단추를 다시 누른다
  saverOn = true; saverFrom = { kills: g.S.kills || 0, gold: g.S.wallet.gold || 0, lv: g.S.hero.lv, exp: g.S.hero.exp, at: t, ag: { ...agSum } };
  const o = document.createElement('div'); o.id = 'saver'; o.innerHTML = `<div><b>절전 중</b><span>홀로 사냥하는 중…</span><em>누르면 돌아와요${opt.wake && wakeOK() ? ' · 화면은 켜 둔 채 홀로 사냥' : ''}</em></div>`; document.body.append(o);
  save();
}
// v590 절전에서 돌아오면 그동안 얻은 것을 한 줄로(1분 넘게 쉬었을 때) — 알림 + 왼쪽 기록
let saverSum = '';
function saverOff() {
  const F = saverFrom, was = saverOn; saverOn = false; saverForce = false; document.querySelector('#saver')?.remove();
  if (was) featHold = Date.now() + 2500;   // v835 접어 둔 띠는 돌아오고 2.5초 뒤에(깨운 손가락 바로 밑에 뜨지 않게)
  if (was && F && g && now() - F.at >= 60000) {
    const m = Math.floor((now() - F.at) / 60000), dl = g.S.hero.lv - F.lv;
    saverSum = `절전 ${m}분 — ${[dl > 0 && `Lv +${dl}`, `처치 +${unit((g.S.kills || 0) - F.kills)}`, `은자 +${unit(Math.max(0, (g.S.wallet.gold || 0) - F.gold))}`].filter(Boolean).join(' · ')}`;
    addLog(saverSum);
    // 10분 넘게 절전했으면 작은 돌아옴 카드(아니면 알림 한 줄). 깨운 손가락이 카드 단추를 누르지 않게 조금 뒤에
    const ms = now() - F.at, rows = [['silver', '은자', Math.max(0, (g.S.wallet.gold || 0) - F.gold)], ['realm', '레벨', Math.max(0, dl)], ['atk', '처치', Math.max(0, (g.S.kills || 0) - F.kills)]], ag = agLine(F.ag);
    if (ms < 600000) toast(saverSum);
    else setTimeout(() => { if (!$('modal').classList.contains('hidden') || saverOn || open) { toast(saverSum); return; } retCard('절전 끝', { small: true, ms, sub: '동안 화면을 쉬며 사냥했어요', rows, ag }, [['확인', null]]); }, 350);
  }
}
// v586 화면 켜 두기(방치) — 손전화가 저절로 화면을 끄면 브라우저가 게임을 멈춘다 → 화면 꺼짐 막기(Screen Wake Lock).
//   화면이 보이는 동안만 잡고, 앱이 뒤로 가면 브라우저가 풀었다가 돌아오면 다시 잡는다. 못 쓰는 브라우저면 조용히(방치 보상은 그대로).
let wakeLock = null, wakeWant = false;
const wakeOK = () => typeof navigator !== 'undefined' && !!navigator.wakeLock;
async function wakeSync() {
  wakeWant = !!(opt.wake && g);
  try {
    if (wakeWant && !document.hidden && !wakeLock && wakeOK()) { wakeLock = await navigator.wakeLock.request('screen'); wakeLock.addEventListener?.('release', () => { wakeLock = null; }); }
    else if (!wakeWant && wakeLock) { await wakeLock.release(); wakeLock = null; }
  } catch (e) { wakeLock = null; }   // 배터리 절약 모드 · 권한 · 지원 안 함
}
document.addEventListener('visibilitychange', () => { if (!document.hidden) wakeSync(); });
addEventListener('pointerdown', () => { if (wakeWant && !wakeLock) wakeSync(); }, { passive: true });   // 일부 브라우저는 손댄 뒤에만 허락
let dashAt = -1e9, dashTrail = [], perfAt = -1e9;   // v546 회피 잔상 · 완벽 회피
// v564 연속 처치 — 2.5초 안에 이어 잡으면 콤보 · 오른쪽에 「N 연속」 · 10 · 30 · 50 · 100 · 200마다 큰 글자(능력치와 상관없는 연출)
const COMBO_MS = 2500, COMBO_MILES = [10, 30, 50, 100, 200, 500];
let combo = 0, comboAt = -1e9, comboBest = 0;
function comboHit(t) {
  combo = t - comboAt <= COMBO_MS ? combo + 1 : 1; comboAt = t; comboBest = Math.max(comboBest, combo);
  const el = $('combo'); if (!el) return;
  if (combo >= 3) { el.className = `on${combo >= 50 ? ' hot' : combo >= 10 ? ' warm' : ''}`; el.innerHTML = `<b>${combo}</b><span>연속 처치</span><i></i>`; el.style.setProperty('--cm', COMBO_MS + 'ms'); }
  if (combo === 30 || combo === 100 || combo === 300) g.comboMark(combo);   // v571 업적 · 최고 기록
  if (COMBO_MILES.includes(combo)) { chbBanner(`${combo} 연속!`, combo >= 100 ? '멈출 수 없다' : combo >= 50 ? '무아지경' : '기세가 오른다', combo >= 50 ? 'win' : 'stun'); play(combo >= 50 ? 'rare' : 'loot', 4); buzz(30); }
}
function comboTick(t) { const el = $('combo'); if (el && el.classList.contains('on') && t - comboAt > COMBO_MS) { el.className = ''; if (combo >= 10) { addLog(`${combo} 연속 처치`); if (combo > (g.S.comboBest || 0)) g.S.comboBest = combo; } combo = 0; } }
// v628 처치 손맛 — 쓰러진 몹은 무엇에 맞았느냐에 따라 날아간다(그리기만 — 처치 수 · 경험치 · 콤보는 그대로)
//   평타: 짧게 밀려 넘어짐 · 치명: 더 멀리 한 바퀴(옅은 꼬리) · 2차 이상 무공: 높이 멀리 돌다 한 번 튀고 흙먼지 · 넘친 피해(남은 체력보다 훨씬 큰 한 대): 더 멀리.
//   전직이 높을수록 조금 더 멀리(ADV_S) · 꼬리는 전직 빛깔(advPal) — 2차부터 불티 · 4차부터 둘레 빛. 무인 반대쪽으로 · 정예는 무겁게 · 두목은 예전 그대로.
//   한 무공 또는 0.6초 안에(보이게 맞는 때로) 둘 이상 잡으면 무인 뒤쪽 머리 곁에 「n연살」, 다섯부터 「일망타진 ×n」(0.9초 · 새 외침은 0.8초에 하나 · 두목 막대 밑).
//   한 무공이 여섯 이상 잡으면 맞는 순간 0.04초 멈칫 + 가벼운 흔들림. 그래픽 낮음: 주검은 예전처럼 · 외침은 글만 · 멈칫 없음 / 절전: 아무것도 안 함
const KL_CAP = 30;   // 살아 있는 주검 상한(예전과 같음)
// 몫마다 d 거리 · h 높이(px, k 배율 전) · T 나는 시간(ms) · sp 도는 바퀴 · bo 한 번 튐 · st 꼬리 진하기 · w 꼬리 굵기
const KL_CLS = [
  { d: 34, h: 18, T: 300, sp: 0, bo: 0, st: 0, w: 3 },          // 0 평타 · 동료
  { d: 74, h: 34, T: 380, sp: 1, bo: 0, st: 0.36, w: 4.5 },     // 1 치명 · 낮은 무공(0 · 1차)
  { d: 118, h: 72, T: 470, sp: 1.5, bo: 1, st: 0.55, w: 6.5 },  // 2 2차 이상 무공
];
let klClock = 0, klLastT = 0, klHold = 0, klCallEl = null, klCallAt = -1e9, klCallN = 0, klLastTxt = '', klLast = null, klBigN = 0;
const klStat = { peak: 0, launched: 0, motes: 0, calls: 0 };   // 시험용 — 주검 수 최고 · 날기 시작한 수 · 경험치 구슬 수 · 외침 수(klStat(true)로 0)
const klChain = { cast: null, castN: 0, castV: 0 }, KL_P = new Float32Array(3), KL_TR = new Float32Array(8);
// 처치 하나(frame의 'kill') — 주검을 넣고 「날기 시작하는 때」를 돌려준다(파편 · 충격 고리도 그때에 맞춘다).
//   무공 이펙트 · 화살이 늦게 닿으면(엔진 처치보다 최대 0.6초쯤 뒤) 그 몹의 보이는 맞음(mobHit) — 그때 하얗게 번쩍, 0.04초 뒤 날기. 그때까지는 선 채로 움찔(klCorpses)
function klKill(e, m, F, t) {
  if (m.kind === 'boss') { if (corpses.length < KL_CAP) corpses.push({ m: { id: m.id, kind: m.kind }, x: m.x, y: m.y, dir: m.dir || 1, at: t + 40 }); return t + 40; }   // 두목은 예전 그대로(무겁게 무너짐 · 느린 화면과 함께)
  const hm = mobHit.get(m.id), vh = hm > t && hm < t + 1500 ? hm : t, ka = vh + 40;
  const ev = g.lastEvents || []; let hit = null, cast = null;
  for (let i = ev.lastIndexOf(e) - 1; i >= 0; i--) { const x = ev[i]; if (!hit) { if (x[0] === 'hit' && x[2] === m.id) { hit = x; if (x[5] !== 1) break; } } else if (x[0] === 'cast') { cast = x; break; } }   // 막타(그 몹의 마지막 타격) · 무공이면 그 무공
  const src = hit ? hit[5] | 0 : 0, crit = !!(hit && hit[4]), dmg = hit ? hit[3] : 0, tier = src === 1 ? (skillById(cast?.[2])?.tier ?? 1) : 0;
  const r = dmg / Math.max(1, m.hp + dmg, (m.st?.hp || 1) * 0.35), ov = r >= 3 ? Math.min(1, (r - 3) / 9) : -1;   // 넘친 피해: 남은 체력(적어도 최대의 35%)의 세 배 넘는 한 대 — 엔진은 체력을 0 밑으로 그대로 둔다
  const cls = src === 1 ? (tier >= 2 ? 2 : 1) : crit ? 1 : 0, adv = advOf(g.S), ld = Math.sign(m.x - F.hero.x) || -(m.dir || 1), el = m.kind === 'elite', low = opt.gfx === 'low';
  klLast = { cls, ov: ov >= 0 ? Math.round(ov * 100) / 100 : -1, crit, tier, adv, el };
  klCount(t, vh, cast, ld);
  if (corpses.length < KL_CAP) corpses.push({ m: { id: m.id, kind: m.kind }, x: m.x, y: m.y, dir: m.dir || 1, at: ka, L: low ? null : { ra: ka, hn: hit ? hit[6] | 0 : 0, ld, cls, ov, crit, adv, job: g.S.hero.job, el, plat: m.plat } });   // ra: 날기 시작(진짜 시각) · hn: 막타가 몇째 연타였나(앞 연타에 움찔)
  klStat.peak = Math.max(klStat.peak, corpses.length);
  if (!low) for (let j = 0; j < (el ? 2 : 1) && klMo.length < KL_MO; j++) { klMo.push({ x: m.x, y: m.y + 650, at: ka + 90 + j * 80, s: null, hit: 0, sd: ((m.id * 37 + j * 17) % 11) / 10 - 0.5 }); klStat.motes++; }   // 경험치 구슬(sd: 날아가는 굽이를 조금씩 다르게)
  return ka;
}
// 경험치 구슬 — 처치마다 하나(정예 둘)가 맞은 몸에서 떠올라 왼쪽 아래 Lv 상자의 EXP 줄로 빨려 든다(그리기만 · 최대 14 · 그래픽 낮음은 없음).
//   닿으면 EXP 줄이 잠깐 반짝(0.4초에 한 번). 무인 · 몹 위에 그린다(draw 끝 쪽)
const KL_MO = 14, klMo = [];
let klXpAt = -1e9, klXpKey = '', klXpFl = -1e9;
const klXpPt = [0, 0];
function klXp(W, Hh) {   // EXP 줄 채움 끝(캔버스 좌표) — 1초에 한 번만 잰다
  const t = now(), key = `${W}x${Hh}`;
  if (t - klXpAt < 1000 && key === klXpKey) return klXpPt;
  klXpAt = t; klXpKey = key;
  const f = $('hb-xp-fill'), b = f?.parentNode ? klRect(f.parentNode, cv.getBoundingClientRect()) : null;
  if (!b || b.r - b.l < 2) { klXpPt[0] = -1; return klXpPt; }
  klXpPt[0] = b.l + Math.max(4, Math.min(b.r - b.l - 2, f.offsetWidth)); klXpPt[1] = (b.t + b.b) / 2;
  return klXpPt;
}
function klMotes(cx, P, k, t, W, Hh) {
  if (!klMo.length) return;
  const E = opt.gfx === 'low' ? null : klXp(W, Hh); if (!E || E[0] < 0) { klMo.length = 0; return; }
  cx.save(); cx.globalCompositeOperation = 'lighter';
  for (let i = klMo.length - 1; i >= 0; i--) {
    const o = klMo[i], a = (t - o.at) / 560; if (a >= 1) { klMo.splice(i, 1); continue; } if (a < 0) continue;
    if (!o.s) o.s = P(o.x, o.y);   // 떠오르는 자리 — 그 순간의 화면 자리에서 EXP 줄까지 화면 위로 난다
    const [sx, sy] = o.s, qx = sx + (E[0] - sx) * 0.15 + o.sd * 90 * k, qy = Math.min(sy, E[1]) - (70 + Math.abs(o.sd) * 60) * k, al = a > 0.82 ? (1 - a) / 0.18 : Math.min(1, a / 0.1);
    for (let j = 0; j < 2; j++) {   // 0: 꼬리 끝 · 1: 머리
      const u = Math.max(0, a - (j ? 0 : 0.07)) ** 1.7, v = 1 - u, x = v * v * sx + 2 * v * u * qx + u * u * E[0], y = v * v * sy + 2 * v * u * qy + u * u * E[1];
      if (!j) { KL_P[0] = x; KL_P[1] = y; continue; }
      cx.globalAlpha = al * 0.5; cx.strokeStyle = '#ffe7a0'; cx.lineWidth = 1.6 * k; cx.beginPath(); cx.moveTo(KL_P[0], KL_P[1]); cx.lineTo(x, y); cx.stroke();
      cx.globalAlpha = al * 0.32; cx.fillStyle = '#f2c14e'; cx.beginPath(); cx.arc(x, y, 5 * k, 0, 7); cx.fill();
      cx.globalAlpha = al; cx.fillStyle = '#fff6c4'; cx.beginPath(); cx.arc(x, y, 1.9 * k, 0, 7); cx.fill();
    }
    if (a > 0.9 && !o.hit) { o.hit = 1; if (t - klXpFl > 400) { klXpFl = t; $('hb-xp-fill')?.animate?.([{ filter: 'brightness(2.2)' }, { filter: 'brightness(1)' }], { duration: 380, easing: 'ease-out' }); } }
  }
  cx.restore();
}
// 연속 처치 셈 — 「보이는 맞음」 시각으로 센다: 최근 처치(보이는 때 순)를 거슬러 0.6초 안으로 이어지거나 같은 무공이면 한 줄기.
//   외침은 그 몹이 보이게 맞는 때에(같은 때 맞는 것은 한 번에 — 16ms 칸). 한 무공의 여섯째까지 보이게 맞으면 큰 처치
const klVis = [];   // { v: 보이는 맞음(진짜 시각), c: 그 무공('cast' 이벤트) } — 보이는 때 순 · 최대 48
const klPend = new Map();   // 16ms 칸 → 잡은 쪽(외침 예약)
function klCount(t, vh, cast, ld) {
  let i = klVis.length; while (i > 0 && klVis[i - 1].v > vh) i--;
  klVis.splice(i, 0, { v: vh, c: cast }); if (klVis.length > 48) klVis.shift();
  const C = klChain; if (cast && cast === C.cast) C.castN++; else { C.cast = cast; C.castN = cast ? 1 : 0; C.castV = 0; }
  if (cast) C.castV = Math.max(C.castV, vh);
  const key = Math.round(vh / 16);
  if (!klPend.has(key)) setTimeout(() => { const d = klPend.get(key); klPend.delete(key); const n = klChainAt(now()); if (n >= 2) klCallShow(n, d ?? 1); }, Math.max(0, vh - t));
  klPend.set(key, ld);
  if (C.castN === 6) klBig(C.castV + 40 - t);   // 여섯째까지 보이게 맞고 날기 시작하는 때
}
function klChainAt(tn) {   // 지금(tn)까지 보이게 맞은 처치 중 마지막 줄기의 수
  let n = 0, nx = null;
  for (let i = klVis.length - 1; i >= 0; i--) { const r = klVis[i]; if (r.v > tn + 2) continue; if (nx && nx.v - r.v > 600 && !(r.c && r.c === nx.c)) break; n++; nx = r; }
  return n;
}
// 외침 — 무인 뒤쪽 머리 곁 · 0.9초 · 새 외침은 0.8초에 하나. 떠 있는 동안 더 큰 수가 나오면(이어 잡음 · 큰 무공) 그 자리에서 새로 톡 · 두목 체력 막대 밑으로만
function klCallShow(n, ld) {
  if (!g || saverOn || !heroAt || n < 2) return;
  const t = now(), live = !!klCallEl && klCallEl.isConnected && t - klCallAt < 900, txt = n >= 5 ? `일망타진 ×${n}` : `${n}연살`;
  if (live ? n <= klCallN : t - klCallAt < 800) return;
  if (document.querySelector('.jb-ban')) return;   // 전직 띠(화면 가득) 동안은 없음
  const B = $('battle'), bt = B.getBoundingClientRect(), hud = $('contest-hud'), hb = hud && !hud.classList.contains('hidden') ? klRect(hud, bt).b : 0;
  let x = heroAt[0] - ld * 30; x = ld > 0 ? Math.max(150, x) : Math.min(B.clientWidth - 150, x);   // 무인 뒤쪽 머리 곁 — 앞쪽 몹 위로 오르는 피해 숫자와 겹치지 않게
  let y = Math.max(64, hb + 44, heroAt[1] - 4);   // 글 아래 끝 — 위 HUD · 두목 체력 막대 밑
  const w = n >= 5 ? 136 : 64, be = document.querySelector('.cbban'), ban = be ? klRect(be, bt) : null;
  if (ban) {   // 가운데 큰 띠(n 연속! · 국면 …)와 겹치면 그 옆으로 비킨다(못 비키면 띠에 맡긴다)
    const x0 = ld > 0 ? x - w : x;
    if (x0 < ban.r && x0 + w > ban.l && y > ban.t && y - 34 < ban.b) { x = ld > 0 ? ban.l - 8 : ban.r + 8; if (ld > 0 ? x - w < 4 : x + w > B.clientWidth - 4) return; }
  }
  const cbe = $('combo'); if (cbe?.classList.contains('on')) { const q = klRect(cbe, bt), x0 = ld > 0 ? x - w : x; if (x0 < q.r + 4 && x0 + w > q.l - 4 && y > q.t - 4 && y - 36 < q.b + 4) { y = q.b + 40; if (y > B.clientHeight - 118) return; } }   // v848 오른쪽 「n 연속 처치」와 겹치면 그 아래로(자리가 없으면 그 숫자에 맡긴다)
  klCallEl?.remove();
  const inner = n >= 5 ? `<span class="kl-t"><em>일망타진</em><b>×${n}</b></span>` : `<span class="kl-t"><b>${n}</b><em>연살</em></span>`;
  const low = opt.gfx === 'low', d = document.createElement('div');
  d.className = `kl-call${n >= 5 ? ' kl-big' : ''}${low ? ' kl-low' : ''}`; d.style.setProperty('--kl-gl', advPal(g.S.hero.job, advOf(g.S)).glow);   // 둘레 빛은 전직 빛깔
  d.innerHTML = inner + (low ? '' : [-160, -118, -62, -20, 24, 156].map((r) => `<i style="--r:${r}deg"></i>`).join(''));   // 그래픽 낮음은 글만(불티 없음)
  d.style.setProperty('--kl-ax', ld > 0 ? '-100%' : '0%');
  d.style.left = `${Math.round(x)}px`; d.style.top = `${Math.round(y)}px`;
  B.append(d); klCallEl = d; klCallAt = t; klCallN = n; klLastTxt = txt; klStat.calls++;
  setTimeout(() => d.remove(), 900);
}
// 큰 처치(한 무공이 여섯 이상) — 맞는 순간 주검이 0.04초 그 자리에 걸리고(엔진도 함께 멈칫 — 0.15초 안에 다른 멈칫이 있었으면 주검만) 가볍게 흔들린다.
//   흔들림 설정을 끄면 둘 다 없음 · 두목 마지막 일격 · 완벽 회피의 느린 화면 동안은 더하지 않는다 · 그래픽 낮음은 없음
function klBig(delay) {
  if (opt.gfx === 'low' || !opt.shake) return;
  setTimeout(() => {
    const n = now(); if (saverOn || n < slowUntil) return;
    klHold = n + 40; klBigN++;
    if (n >= freezeUntil && n - lastFreeze > 150) { freezeUntil = n + 40; lastFreeze = n; }
    shakeUntil = Math.max(shakeUntil, n + 140); vib('elite');
  }, Math.max(0, delay));
}
// 주검 그리기(draw) — 두목 · 그래픽 낮음은 예전 그대로, 나머지는 날려보내기. 주검 시계는 멈칫 동안 서고 느린 화면엔 느리게 간다
const klShadow = (cx, x, y, h, a) => { cx.save(); cx.globalAlpha = 0.26 * a; cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(x, y + 1, h * 0.26, h * 0.05, 0, 0, 7); cx.fill(); cx.restore(); };   // v800 날아가는 주검의 그림자는 땅에 눕는다
function klCorpses(cx, P, s, k, t, W, Hh, z, ch, sc, ts, F) {
  const d0 = t - klLastT; klLastT = t;
  if (d0 > 0) klClock += d0 >= 250 ? d0 : t < freezeUntil || t < klHold ? 0 : t < slowUntil ? d0 * 0.22 : d0;   // 오래 안 그렸으면(절전 · 숨김) 그만큼 흘러 묵은 주검은 사라진다
  const low = opt.gfx === 'low';
  for (let i = corpses.length - 1; i >= 0; i--) {
    const c = corpses[i], L = c.L;
    if (!L || low) {   // v597 맞은 반대쪽으로 튕겨 올랐다가(포물선) 떨어지며 넘어가고, 끝 0.4에서 흐려진다 — 두목은 뜨지 않고 무겁게 무너진다
      const bossC = c.m.kind === 'boss', a = (t - c.at) / (bossC ? 900 : 560); if (a > 1) { corpses.splice(i, 1); continue; }
      const [x, y] = P(c.x, c.y); if (x < -120 || x > W + 120) continue;
      if (t < c.at - 40) { drawMob(cx, x, y, c.m, z, { t: ts + c.m.id, flip: c.dir < 0, ch, scale: sc * (bossC ? 1.3 : 1) }); continue; }   // 이펙트가 아직 안 닿음 — 선 채로
      const ce = 1 - (1 - a) * (1 - a), fa = a < 0.6 ? 1 : 1 - ((a - 0.6) / 0.4) ** 2;
      klShadow(cx, x - c.dir * ce * (bossC ? 8 : 30) * k, y, mobHeight(c.m, ch) * sc * (bossC ? 1.3 : 1), fa);
      cx.save(); cx.globalAlpha = fa; cx.translate(x - c.dir * ce * (bossC ? 8 : 30) * k, y - (bossC ? 0 : Math.sin(Math.min(1, a * 1.3) * Math.PI) * 16 * k) + (a > 0.75 ? (a - 0.75) * 24 * k : 0)); const M = bossC ? null : mobLie(c.m, ch); if (M && M[0]) { const hh = mobHeight(c.m, ch) * sc * 0.5; cx.translate(0, -hh * (1 - (1 - M[1] / M[2]) * ce)); cx.rotate(-c.dir * ce * Math.PI); cx.translate(-x, -y + hh); } else { cx.rotate(-c.dir * ce * (bossC ? 1.1 : 1.4)); cx.translate(-x, -y); }
      const cf = low ? 99 : t - c.at, filt = cf < -12 ? 'brightness(0) invert(1)' : cf < 50 ? 'brightness(2.4) saturate(0.3)' : '';   // 막타 — 첫 두 프레임은 새하얗게, 이어 밝게
      drawMob(cx, x, y, c.m, z, { t: ts + c.m.id, flip: c.dir < 0, ch, hurt: 1, scale: sc * (bossC ? 1.3 : 1), filt, noSh: 1 });
      cx.restore(); continue;
    }
    if (!L.T) klPlan(c, L, P, s, k, W, Hh, sc, ch, F);
    if (L.at === undefined) {   // 무공 이펙트 · 화살이 아직 안 닿음 — 진짜 시각으로 기다리며 선 채로(막타 앞 연타가 닿을 때마다 움찔)
      const w = t - (L.ra - 40);
      if (w < 0) {
        const [x0, y0] = P(c.x, c.y); if (x0 < -300 || x0 > W + 300) continue;
        const f = w + L.hn * 70, hu = f >= 0 ? 1 - (f % 70) / 70 : 0;   // 앞 연타는 0.07초 간격으로 닿는다(맞을 때 번쩍 · 뒤로 젖힘 · 밀림)
        drawMob(cx, x0 + L.ld * hu * 5 * k, y0, c.m, z, { t: ts + c.m.id, flip: c.dir < 0, ch, scale: sc, hurt: hu, filt: hu > 0.7 ? 'brightness(2.2) saturate(0.4)' : '' });
        continue;
      }
      L.at = klClock + (L.ra - t); klStat.launched++;   // 보이게 맞은 순간부터는 주검 시계(멈칫 동안 서고 느린 화면엔 느리게)
    }
    const u = klClock - L.at; if (u > L.end) { corpses.splice(i, 1); continue; }
    const [x0, y0] = P(c.x, c.y); if (x0 < -300 || x0 > W + 300) continue;
    const ph = klAt(L, u, KL_P, 0), q = Math.min(1, u / L.T), px = x0 + KL_P[0], th = KL_P[2], up = KL_P[1];   // (꼬리가 KL_P를 다시 쓰므로 돌기는 먼저 받아 둔다)
    let fa = L.off ? (u > L.T ? Math.max(0, 1 - (u - L.T) / (L.T * 0.4)) : 1) : u > L.fade ? Math.max(0, 1 - (u - L.fade) / 200) : 1;
    const ex = Math.min(px, W - px); if (ex < 70) fa *= Math.max(0, (ex - 6) / 64);   // 화면 가장자리에 닿기 전에 흐려진다
    if (fa <= 0.02) continue;
    const lw = ph <= 1 ? q * q : 1, py = y0 - KL_P[1] - L.hh * (1 - (1 - L.low) * lw) + (u > L.fade && !L.off ? ((u - L.fade) / 200) * 6 * k : 0);   // 몸 가운데 — 날며 누운 키로 내려앉고 끝에 조금 가라앉는다
    if (L.st && (ph === 1 || ph === 2)) klTrail(cx, L, u, x0, y0, fa * (ph === 2 ? 0.5 : 1));
    if (!L.off || u < L.T) klShadow(cx, px, y0, L.hh * 2, fa * Math.max(0.25, 1 - up / (150 * k)));
    cx.save(); cx.globalAlpha = fa; cx.translate(px, py); if (L.sy < 1) cx.scale(1, 1 - (1 - L.sy) * lw * lw); cx.rotate(th); cx.translate(-px, -py);
    const filt = u < -12 ? 'brightness(0) invert(1)' : u < 50 ? 'brightness(2.4) saturate(0.3)' : '';   // 막타 — 새하얗게 → 밝게(멈칫 동안은 그대로 걸려 있다)
    drawMob(cx, px, py + L.hh, c.m, z, { t: ts + c.m.id, flip: c.dir < 0, ch, hurt: 1, scale: sc, filt, noSh: 1 });
    cx.restore();
    if (L.bo && u >= L.T && !L.du) { L.du = 1; dust.push({ x: c.x + L.d / s, y: c.y, at: t, land: 1 }); }   // 땅에 닿으면 흙먼지 · 한 번 튄 뒤 작게 한 번 더
    else if (L.bo && u >= L.t3 && L.du === 1) { L.du = 2; dust.push({ x: c.x + (L.d + L.d2) / s, y: c.y, at: t }); }
  }
}
// 날아갈 길 — 처음 그릴 때 한 번(화면 크기 · 위 HUD · 떠 있는 발판 끝을 보고 정한다)
function klPlan(c, L, P, s, k, W, Hh, sc, ch, F) {
  const B = KL_CLS[L.cls], A = ADV_S[L.adv] || 1, ov = L.ov;
  let d = B.d, h = B.h, sp = B.sp, bo = B.bo, st = B.st, w = B.w;
  if (ov >= 0) { d *= 1.3 + 0.4 * ov; h *= 1.12 + 0.18 * ov; sp += 0.5; st = Math.max(st, 0.48) + 0.2 * ov; w *= 1.25; if (L.cls) bo = 1; }   // 넘친 피해 — 더 멀리 · 더 돌고 · 진한 꼬리
  if (L.crit && L.cls === 2) d *= 1.1;
  if (!st && L.adv >= 1) st = 0.28;   // 전직하면 평타에도 짧은 꼬리
  d *= A; h *= 1 + (A - 1) * 0.6; w *= A;   // 전직이 높을수록 조금 더(×1 → ×1.62)
  if (L.el) { d *= 0.55; h *= 0.6; sp *= 0.5; st *= 0.7; w *= 0.85; }   // 정예는 무겁다
  const [xs, y0] = P(c.x, c.y), hh = mobHeight(c.m, ch) * sc * 0.5;
  d = Math.min(d * k, W * 0.34);   // 가로는 화면 1/3까지
  const xa = Math.min(xs, xs + d * L.ld) - hh, xb = Math.max(xs, xs + d * L.ld) + hh; let ceil = Hh * 0.24;
  for (const R of klHud(W, Hh)) if (R.r > xa && R.l < xb) ceil = Math.max(ceil, R.b + 6);   // 날아가는 길 위에 HUD(길잡이 · 칩 · 두목 막대 …)가 있으면 그 밑까지만
  h = Math.max(6, Math.min(h * k, y0 - hh * 1.95 - ceil));
  const T = B.T * Math.max(0.75, Math.min(1.35, Math.sqrt(h / (B.h * k))));   // 높이에 맞춘 나는 시간(같은 무게) — 위가 막혀 낮게 날면 짧게
  L.T = T; L.d = d * L.ld; L.h = h; L.hh = hh; [L.lie, L.low, L.sy] = mobLie(c.m, ch);   // v807
  const tn = Math.round(sp * 2); L.rot = L.ld * Math.PI * (L.lie ? tn | 1 : tn + 0.4615);   // 반 바퀴 단위로만 돈다(전엔 정예가 0.75바퀴를 돌아 선 채로 누웠다) — 사람은 83° · 짐승은 등
  L.sw = w * k * 0.5; L.st = st;
  const pl = L.plat > 0 ? F?.def?.map?.plats?.[L.plat] : null, xl = c.x + L.d / s;
  L.off = !!pl && (xl < pl.x0 || xl > pl.x1);   // 떠 있는 발판 끝 너머 — 튀지 않고 아래로 빠지며 흐려진다
  if (L.off) bo = 0;
  L.bo = bo; L.T2 = bo ? T * 0.42 : 0; L.h2 = bo ? Math.max(5 * k, h * 0.22) : 0; L.d2 = bo ? L.d * 0.24 : 0; L.d3 = L.off ? 0 : L.d * (bo ? 0.07 : 0.05);
  if (pl && !L.off) { const xe = c.x + (L.d + L.d2 + L.d3) / s; if (xe < pl.x0 || xe > pl.x1) { L.d2 *= 0.3; L.d3 = 0; } }
  L.t3 = T + L.T2; L.fade = L.t3 + 110; L.end = L.off ? T * 1.4 : L.fade + 200;
  const pa = advPal(L.job, L.adv); L.col = pa.c; L.c2 = pa.c2; L.glow = pa.glow; L.spk = ADV_N[L.adv] >> 2;
}
// 화면 덩어리 자리 — 기준 판(c: getBoundingClientRect) 안 좌표 { l, r, t, b }. 손전화를 세로로 들어 body를 90° 돌린 때(body.rot)도 캔버스 축에 맞게
function klRect(e, c) {
  const r = e.getBoundingClientRect();
  return document.body.classList.contains('rot') ? { l: r.top - c.top, r: r.bottom - c.top, t: c.right - r.right, b: c.right - r.left } : { l: r.left - c.left, r: r.right - c.left, t: r.top - c.top, b: r.bottom - c.top };
}
// v825 창 안 조각(e)의 윗변이 창 본문(box)의 윗변에서 얼마나 아래인지 — 돌린 화면(body.rot)은 기기 좌표의 「오른쪽」이 게임의 「위」다
//   (전엔 기기의 위 · 아래로 재서, 세워 든 손전화에서는 묶음 · 새 기능 카드로 내려가지 못하고 맨 위에 머물렀다)
function topIn(e, box) { const a = e.getBoundingClientRect(), b = box.getBoundingClientRect(); return document.body.classList.contains('rot') ? b.right - a.right : a.top - b.top; }
// 들판 위 HUD 덩어리(캔버스 좌표 { l, r, b }) — 날아가는 주검이 그 밑으로만 가게. 1초에 한 번만 다시 잰다(처치가 있을 때만)
let klHudAt = -1e9, klHudKey = '';
const klHudR = [];
function klHud(W, Hh) {
  const t = now(), key = `${W}x${Hh}`;
  if (t - klHudAt < 1000 && key === klHudKey) return klHudR;
  klHudAt = t; klHudKey = key; klHudR.length = 0;
  const c = cv.getBoundingClientRect();
  for (const id of ['tl', 'tc', 'tr', 'qc', 'nx', 'fc', 'rc', 'btn-boss', 'contest-hud', 'lootbox', 'dpsm', 'combo']) {
    const e = $(id); if (!e || e.classList.contains('hidden') || (id === 'combo' && !e.classList.contains('on'))) continue;
    const R = klRect(e, c); if (R.r - R.l < 2 || R.b - R.t < 2 || R.t > Hh * 0.6) continue;
    klHudR.push(R);
  }
  return klHudR;
}
// 날아가는 자리 — u(날기 시작한 뒤 ms) → o[j] 가로 · o[j+1] 높이(위가 +) · o[j+2] 돌기 / 돌려주는 값: 0 날기 전 · 1 날기 · 2 튐 · 3 누움
function klAt(L, u, o, j) {
  if (u <= 0) { o[j] = 0; o[j + 1] = 0; o[j + 2] = 0; return 0; }
  const T = L.T;
  if (u < T || L.off) {   // 처음이 빠르다(맞아 튕김) · 발판 밖이면 그대로 떨어진다
    const q = u / T, qx = q < 1 ? q * (1.35 - 0.35 * q) : 1 + 0.65 * (q - 1);
    o[j] = L.d * qx; o[j + 1] = 4 * L.h * q * (1 - q); o[j + 2] = L.rot * (q < 1 ? 1 - (1 - q) * (1 - q) : 1); return 1;
  }
  let v = u - T;
  if (L.bo) { if (v < L.T2) { const q = v / L.T2; o[j] = L.d + L.d2 * q * (1.2 - 0.2 * q); o[j + 1] = 4 * L.h2 * q * (1 - q); o[j + 2] = L.rot + L.ld * 0.5 * Math.sin(Math.PI * q); return 2; } v -= L.T2; }
  const q = Math.min(1, v / 110); o[j] = L.d + L.d2 + L.d3 * (1 - (1 - q) * (1 - q)); o[j + 1] = 0; o[j + 2] = L.rot; return 3;
}
// 꼬리 — 지나온 자리 넷(26ms 간격)을 이어 끝이 가늘어지는 띠(전직 빛깔 · 'lighter'). 2차부터 불티(ADV_N/4) · 4차부터 둘레 빛 한 겹
function klTrail(cx, L, u, x0, y0, fa) {
  let m = 0;
  for (let i = 0; i < 4; i++) {
    const ui = Math.max(0, u - i * 26), ph = klAt(L, ui, KL_P, 0), q = Math.min(1, ui / L.T);
    KL_TR[m * 2] = x0 + KL_P[0]; KL_TR[m * 2 + 1] = y0 - KL_P[1] - L.hh * (1 - (1 - L.low) * (ph <= 1 ? q * q : 1)); m++;
    if (ui <= 0) break;
  }
  if (m < 2) return;
  const a0 = L.st * fa, w = L.sw;
  cx.save();
  cx.globalAlpha = a0; cx.fillStyle = L.col; klStrip(cx, m, w);   // 속은 보통 칠(밝은 땅에서도 보이게)
  cx.globalCompositeOperation = 'lighter';
  if (L.adv >= 4) { cx.globalAlpha = a0 * 0.4; cx.fillStyle = L.glow; klStrip(cx, m, w * 2.2); }   // 4차부터 둘레 빛
  if (L.spk) {   // 불티 — 꼬리 마디 가운데에서 양옆으로 하나씩
    cx.fillStyle = L.c2; cx.globalAlpha = Math.min(1, a0 * 1.7);
    for (let j = 0; j < L.spk && j + 1 < m; j++) {
      const ax = KL_TR[j * 2], ay = KL_TR[j * 2 + 1], bx = KL_TR[j * 2 + 2], by = KL_TR[j * 2 + 3], ln = Math.hypot(bx - ax, by - ay) || 1, o = (j % 2 ? 1 : -1) * w * 1.3;
      cx.beginPath(); cx.arc((ax + bx) / 2 - ((by - ay) / ln) * o, (ay + by) / 2 + ((bx - ax) / ln) * o, Math.max(1.2, w * 0.28), 0, 7); cx.fill();
    }
  }
  cx.restore();
}
function klStrip(cx, m, w) {   // KL_TR의 점 m개(머리 → 꼬리) — 머리 너비 w에서 꼬리 0으로
  cx.beginPath();
  for (let pass = 0; pass < 2; pass++) for (let n = 0; n < m; n++) {
    const i = pass ? m - 1 - n : n, a = Math.max(0, i - 1), b = Math.min(m - 1, i + 1);
    const dx = KL_TR[a * 2] - KL_TR[b * 2], dy = KL_TR[a * 2 + 1] - KL_TR[b * 2 + 1], ln = Math.hypot(dx, dy) || 1, ww = w * (1 - i / (m - 1)) * (pass ? -1 : 1);
    const x = KL_TR[i * 2] - (dy / ln) * ww, y = KL_TR[i * 2 + 1] + (dx / ln) * ww;
    if (!pass && !n) cx.moveTo(x, y); else cx.lineTo(x, y);
  }
  cx.closePath(); cx.fill();
}
const pals = [];           // 화면 위 동료(무인 뒤를 따라감)
const JOB_COL = { sword: '#ffe9a8', spear: '#ffb27a', fist: '#ffd56a', bow: '#b6f0ff', mage: '#d4b8ff' };
const PAL_COL = ['#7dd3fc', '#86efac', '#fde68a', '#f9a8d4', '#c4b5fd'];
const rels = [];            // 화면 위 영물(무인 뒤를 따라감)
const palRing = [0, 1, 2, 3, 4].map(() => ({ on: false, x: 0, y: 0, q: 0 }));   // 동료 공격 빛 고리(몹 위에 나중에 그림)
const followerN = { pals: 0, relics: 0 };   // 시험용 — 이 프레임에 그린 수
for (const kk in RELIC_EXTRA) CREATURES[kk] ??= RELIC_EXTRA[kk];
const palLooks = [];
function palLook(kd) {   // 동료 번호 → 무인 모습(한 번 만들어 둔다)
  if (palLooks[kd]) return palLooks[kd];
  const d = PAL_FIELD[kd % PAL_FIELD.length], L = { robe: d.robe, band: d.band, head: d.head || 'topknot' };
  if (d.hair) L.hair = d.hair;
  if (!hasBodyArt(d.robe)) L.robeTint = d.robe;
  if (d.f) { L.female = true; L.fstyle = d.f; L.hairK = d.hk || 'black'; if (artReadyNow() && !artPending(`fh-${d.f}-${L.hairK}`)) L.fhead = femaleHeadKey(d.f, L.hairK, d.band); else return L; }   // 그림이 오기 전엔 다시 만든다
  return (palLooks[kd] = L);
}
function followStep(p, wantX, wantY, fdt, face) {   // 고무줄처럼 붙지 않고 달리듯(최고 속도 · 서서히 섬) · 너무 멀면(장면이 바뀜) 바로 그 자리
  const dx = wantX - p.x;
  if (Math.abs(dx) > 6000) { p.x = wantX; p.y = wantY; p.v = 0; p.mv = false; p.face = face; return; }
  p.mv = Math.abs(dx) > 60; p.v += ((Math.abs(dx) > 120 ? Math.sign(dx) * 4800 : dx * 8) - p.v) * Math.min(1, fdt / 160); p.x += p.v * fdt / 1000; p.y += (wantY - p.y) * Math.min(1, fdt / 90);
  p.face = p.mv ? Math.sign(dx) : face;
}
const PAL_GAP = [650, 1060, 1470, 1880, 2290], PAL_BACK = [0, 150, 40, 190, 80];   // 동료 i: 무인 뒤 거리 · 살짝 뒤(높이) — 느슨한 활 모양
const REL_GAP = [900, 1750, 2600];
let folSide = 0, folAt = 0, folEdge = false;   // v856 동료 · 영물이 서는 쪽(무인의 뒤) · 뒤에 발판이 모자라 앞쪽에 섰는지
function drawFollowers(cx, F, H, k, sc, t, ts, fdt, W, SX, SY, lx, ly) {
  followerN.pals = 0; followerN.relics = 0;
  const low = opt.gfx === 'low', crowd = !!(g.bossFight || g.dg);   // 두목전 · 던전은 예고 범위가 넓어 둘 · 하나만
  const pe = g.S.colls?.pal?.eq || [], re = g.S.colls?.relic?.eq || [];
  const maxP = low || crowd ? 2 : 5, maxR = low || crowd ? 1 : 3, hx0 = lx(H), hy0 = ly(H), now1 = H.face || 1;
  // v856 돌아설 때마다 동료 다섯 · 영물 셋이 우르르 반대쪽으로 뛰던 것 — 0.7초를 넘게 그쪽을 볼 때만 옮긴다. 그사이 무인이 이쪽으로 달려 나가면 저절로 뒤가 된다
  if (!folSide || now1 === folSide || t - folAt > 5000) { folSide = now1; folAt = t; } else if (t - folAt > 700) { folSide = now1; folAt = t; }
  // 위층 발판에선 발판 위에만 — 자리가 모자라면 촘촘히, 뒤가 아주 좁으면 무인 앞쪽에(전엔 발판 밖 허공에 떠 있었다)
  const pf = H.plat > 0 ? F.def.map.plats[H.plat] : null, xl = pf ? pf.x0 + 250 : -1e9, xr = pf ? pf.x1 - 250 : 1e9, rb = folSide > 0 ? hx0 - xl : xr - hx0, ro = folSide > 0 ? xr - hx0 : hx0 - xl;
  folEdge = !!pf && rb < (folEdge ? 1800 : 1000) && ro > rb + 600;
  const hold = now1 !== folSide, face = folSide, sd = folEdge ? -folSide : folSide, gx = Math.min(1, Math.max(300, folEdge ? ro : rb) / 2500);
  const stay = (p, x) => Math.max(xl, Math.min(xr, hold && Math.abs(p.x - hx0) < 2700 ? p.x : hold && !folEdge ? 2 * hx0 - x : x));
  // 영물 — 뒤 판(땅 위 조금 높이) · 나는 것은 공중에서 떠다님
  let nr = 0;
  for (let j = 0; j < re.length && nr < maxR; j++) {
    const kd = re[j]; if (kd === null || kd === undefined) continue;
    const R = RELIC_FIELD[kd % RELIC_FIELD.length], fly = R[2], wantX = hx0 - sd * REL_GAP[nr] * gx, wantY = hy0 + (fly ? 1000 : 260);
    const p = (rels[nr] ??= { x: wantX, y: wantY, v: 0, mv: false, face, o: { t: 0, moving: false, flip: false, scale: 1 } });
    followStep(p, stay(p, wantX), wantY, fdt, face);
    const px = SX(p.x); nr++;
    if (px < -90 || px > W + 90) continue;
    const bob = fly ? Math.sin(ts * 1.7 + j * 2) * 4 * k : p.mv ? -Math.abs(Math.sin(ts * 9 + j)) * 3 * k : 0;
    const o = p.o; o.t = ts + j * 1.3; o.moving = p.mv; o.flip = p.face < 0; o.scale = 0.95 * k * R[1];
    const A = RELIC_ART[kd], ri = A && oldImg(`art/s2/coll/relic-${kd}.webp`);   // v800 영물 창의 그림 그대로
    if (ri) drawBeast(cx, trimmed(ri), `r${kd}`, px, SY(p.y - (fly ? 1000 : 0)), A[0] * k, { t: o.t, moving: p.mv, flip: o.flip, sc: k * 0.8 }, A); else drawCreature(cx, R[0], px, SY(p.y) + bob, o);
    followerN.relics++;
  }
  rels.length = nr;
  // 동료 — 작은 무인(무인의 0.55) · 뒤에 선 것부터
  let np = 0;
  for (let i = 0; i < pe.length && np < maxP; i++) if (pe[i] !== null && pe[i] !== undefined) np++;
  pals.length = np;
  for (let pass = 0; pass < 2; pass++) {
    let n = 0;
    for (let i = 0; i < pe.length && n < np; i++) {
      const kd = pe[i]; if (kd === null || kd === undefined) continue;
      const slot = n++; if ((PAL_BACK[slot] > 100 ? 0 : 1) !== pass) continue;   // 뒤에 선 것(높이 큰 것) 먼저
      const wantX = hx0 - sd * PAL_GAP[slot] * gx, wantY = hy0 + PAL_BACK[slot];
      const look = palLook(kd), d = PAL_FIELD[kd % PAL_FIELD.length];
      const p = (pals[slot] ??= { x: wantX, y: wantY, v: 0, mv: false, face, o: { t: 0, weapon: 'sword', run: false, flip: false, turn: null, lunge: 0, scale: 1, pose: null } });
      followStep(p, stay(p, wantX), wantY, fdt, face);
      // 동료 공격: 표적 쪽으로 튀어 나갔다 돌아옴(0.35초) · 무기를 내지른다 · 표적에 빛 고리
      const pa = palAtk[slot]; let ox = 0, lunge = 0;
      if (pa && t - pa.at < 350) { const pt = F.mobs.find((m) => m.id === pa.mid);
        if (pt) { const q = (t - pa.at) / 350, lg = Math.sin(q * Math.PI), tx = lx(pt); ox = (tx - p.x) * 0.45 * lg; lunge = lg; p.face = Math.sign(tx - p.x) || p.face;
          if (!low) { const Rg = palRing[slot]; Rg.on = true; Rg.q = q; Rg.x = SX(tx); Rg.y = SY(ly(pt) + 700); } } }
      const px = SX(p.x + ox), py = SY(p.y);
      if (px < -60 || px > W + 60) continue;
      const o = p.o; o.t = ts + slot * 0.7; o.weapon = d.w; o.run = p.mv && !lunge; o.flip = p.face < 0; o.lunge = lunge; o.scale = 0.55 * sc;
      const hop = p.mv ? -Math.abs(Math.sin(ts * 9 + slot)) * 3 * k : 0;   // 따라 뛸 때 통통
      const pi = oldImg(`art/s2/pal/p${kd % PAL_FIELD.length}.webp`);   // v801 동료 전신 그림(오기 전엔 붓선 무인)
      if (pi) drawBeast(cx, pi, `p${kd}`, px, py, PAL_DEF[0] * sc, { t: o.t, moving: o.run, flip: o.flip, wind: lunge, atk: lunge ? 0.5 : 0, sc: sc * 0.7 }, PAL_DEF); else drawFighter(cx, px, py + hop, look, o);
      followerN.pals++;
      if (!low && t - lastCastAt < 300) { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.75 * (1 - (t - lastCastAt) / 300); const gw = 62 * sc; cx.drawImage(sk2Dot('#ffe9a8'), px - gw / 2, py - 28 * sc - gw / 2, gw, gw); cx.restore(); }   // v848 테두리가 선 납작한 원 → 번지는 빛
    }
  }
}
let lastCastAt = 0;
const palAtk = [];          // 동료 i → { at, mid } 마지막 공격
const tells = new Map();    // 두목 id → 예고 { pat, x, y, w, at, dur }
const dust = [];   // 발밑 흙먼지
const heroAnim = new PoseAnim();
// v847 쉬는 자세 — 옛 게임의 IDLE은 손이 허리 뒤에 있다(팔을 그리지 않던 때). 새 게임은 앞 소매 끝에 무기를 들고 선다. 달릴 때 무기 각은 RUN_BL
const HERO_WP = { sword: 'sword', spear: 'spear', fist: 'fist', bow: 'bow', mage: 'staff' }, RUN_BL = { sword: -0.3, spear: -0.72, fist: -0.45, bow: 0, mage: -0.86 }, restOf = {};
const heroRest = (job) => (restOf[job] ??= { ...IDLE, ...restPose(HERO_WP[job] || 'sword'), pull: 0 });
// 평타 자세가 끝나면 지금 선 자세로 돌아간다(전엔 손이 허리 뒤로 갔다가 겨눔 자세로 툭 튀었다)
function animPose(A, stand) { const ks = A.keys; if (!ks) return null; const L = ks[ks.length - 1]; if (A.t < L.at) return A.sample(); const k = A.out > 0 ? Math.min(1, (A.t - L.at) / A.out) : 1; return mixPose(L.pose, stand, k * k * (3 - 2 * k)); }
// 활시위 — 겨눌 때 조금 메겨 두었다가, 쏘는 순간 끝까지 당겼다 놓고, 다시 메긴다
let bowAt = -1e9, heroPoseNow = null;   // heroPoseNow: 지금 그린 자세(시험 손잡이)
const bowPull = (t, st) => { const a = t - bowAt; return a < 34 ? 0.72 : a < 190 ? 0 : 0.34 * st * Math.min(1, (a - 190) / 170); };
let lastAtkPose = 0, lastFreeze = 0, stanceMix = 0, runMix = 0, heroHurtAt = -1e9, heroDownAt = -1e9;
// v507 싸우는 중 겨눔 자세(평타 사이에 차렷으로 서 있지 않게) — 직업마다 무기를 겨눈 채 낮게
const STANCE = {
  sword: { lean: 0.1, crouch: 0.24, lift: 0, dx: 0, hand: [1.24, 23.5], blade: -0.28, stretch: 0, alpha: 1, wscale: 1.15 },
  spear: { lean: 0.08, crouch: 0.22, lift: 0, dx: 0, hand: [0.72, 23], blade: -0.14, stretch: 0, alpha: 1, wscale: 1.1 },
  fist: { lean: 0.14, crouch: 0.32, lift: 0, dx: 0, hand: [0.12, 20], blade: -0.95, stretch: 0, alpha: 1, wscale: 1.1 },
  bow: { lean: 0.04, crouch: 0.12, lift: 0, dx: 0, hand: [-0.08, 26], blade: 0, stretch: 0, alpha: 1, wscale: 1 },
  mage: { lean: 0.02, crouch: 0.1, lift: 0, dx: 0, hand: [0.62, 22], blade: -1.08, stretch: 0, alpha: 1, wscale: 1 },
};
// 무인 공격 자세(지금 게임 자세 도감) — 평타는 짧게, 무공은 크게. 권사 평타는 정권 · 훅 · 올려치기를 번갈아
// v597 평타는 직업마다 두세 가지를 번갈아(검: 가로 긋기 · 올려 베기 · 내려 베기) — 예비 동작 → 한 번에 긋기 → 끝동작(조금 더 따라감)까지.
const WS = 1.7;
const COMBO = {
  sword: [
    [[0, '발도준비'], [0.07, '일섬', 'snap'], [0.17, { ...POSES.일섬, lean: 0.26, dx: 8, hand: [0.45, 25], blade: 0.5 }]],
    [[0, { lean: 0.18, crouch: 0.42, hand: [1.2, 22], blade: 1.3, wscale: WS }], [0.07, { lean: 0.2, crouch: 0.1, lift: 3, dx: 8, hand: [-1.0, 29], blade: -1.1, stretch: 0.05, wscale: WS }, 'snap'], [0.17, { lean: 0.1, crouch: 0.08, dx: 6, hand: [-1.35, 27], blade: -1.5, wscale: WS }]],
    [[0, '검거양'], [0.08, '내려베기', 'snap'], [0.18, { ...POSES.내려베기, crouch: 0.52, hand: [1.05, 25], blade: 1.2 }]],
  ],
  spear: [
    [[0, '찌르기준비'], [0.06, '찌르기', 'snap'], [0.16, { ...POSES.찌르기, lean: 0.32, dx: 12, hand: [0.0, 28] }]],
    [[0, { lean: -0.1, crouch: 0.3, dx: -4, hand: [-1.9, 24], blade: -1.2, wscale: WS }], [0.08, { lean: 0.36, crouch: 0.36, dx: 12, hand: [0.5, 30], blade: 0.35, stretch: 0.06, wscale: WS }, 'snap'], [0.18, { lean: 0.3, crouch: 0.4, dx: 10, hand: [0.8, 27], blade: 0.7, wscale: WS }]],
  ],
  fist: [
    [[0, { lean: -0.06, crouch: 0.3, dx: -3, hand: [2.2, 14], blade: 0, wscale: WS }], [0.05, '정권', 'snap'], [0.14, { ...POSES.정권, lean: 0.3, dx: 9, hand: [-0.05, 28] }]],
    [[0, { lean: 0.05, crouch: 0.28, hand: [-2.0, 18], blade: 0.6, wscale: WS }], [0.06, '훅', 'snap'], [0.15, { ...POSES.훅, lean: 0.3, hand: [0.2, 24] }]],
    [[0, { lean: 0.2, crouch: 0.5, hand: [1.3, 16], blade: -1.0, wscale: WS }], [0.06, '올려치기', 'snap'], [0.16, { ...POSES.올려치기, lift: 6, hand: [-1.45, 28] }]],
  ],
  bow: [
    [[0, '투척준비'], [0.08, '투척', 'snap'], [0.16, { lean: 0.1, crouch: 0.14, dx: 2, hand: [-0.5, 26], blade: -0.6, wscale: WS }]],
  ],
  mage: [
    [[0, '펼치기'], [0.08, '휘두르기', 'snap'], [0.17, { ...POSES.휘두르기, lean: 0.18, hand: [0.4, 28], blade: -0.1 }]],
    [[0, { lean: 0.1, crouch: 0.14, hand: [0.6, 26], blade: 0.3, wscale: WS }], [0.08, { lean: 0.2, crouch: 0.12, dx: 5, hand: [-0.9, 30], blade: -1.2, wscale: WS }, 'snap'], [0.17, { lean: 0.12, crouch: 0.1, dx: 4, hand: [-1.2, 28], blade: -1.45, wscale: WS }]],
  ],
};
// v599 평타 궤적 — 무기가 지나간 자리에 초승달 빛(검 · 창 휘두르기 · 권 훅/올려치기) 또는 곧은 줄기(찌르기 · 정권). [시작각, 끝각, 반지름] 또는 ['thrust', 길이]
const SWING = {
  sword: [[-1.15, 0.75, 44], [1.1, -1.25, 44], [-1.5, 1.0, 46]],
  spear: [['thrust', 70], [-1.3, 0.8, 56]],
  fist: [['thrust', 34], [-1.0, 0.7, 28], [1.2, -1.2, 30]],
};
let swing = null;
function drawSwing(cx, hx, hy, k, face, t) {
  if (baSwing(cx, hx, hy, k, face, t)) return;   // v628 1차+ 평타 궤적은 차수 빛깔로(r13-basic)
  if (!swing || opt.gfx === 'low') return;
  const p = (t - swing.at) / 150; if (p < 0) return; if (p >= 1) { swing = null; return; }
  const [a0, a1, R] = swing.a, head = Math.min(1, p / 0.4), tail = Math.max(0, (p - 0.3) / 0.7), al = (1 - p) * 0.85;
  cx.save(); cx.translate(hx, hy - 44 * k); cx.scale(face * k, k); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = al;
  if (a0 === 'thrust') {
    const L = a1, x0 = 14 + L * tail, x1 = 14 + L * head, gr = cx.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, 'rgba(255,247,214,0)'); gr.addColorStop(1, 'rgba(255,255,255,0.95)');
    cx.fillStyle = gr; cx.beginPath(); cx.moveTo(x0, 0); cx.lineTo(x1 - 6, -3.2); cx.lineTo(x1, 0); cx.lineTo(x1 - 6, 3.2); cx.closePath(); cx.fill();
  } else {
    const s0 = a0 + (a1 - a0) * tail, s1 = a0 + (a1 - a0) * head, ccw = a1 < a0;
    const gr = cx.createRadialGradient(0, 0, R * 0.7, 0, 0, R * 1.04); gr.addColorStop(0, 'rgba(255,247,214,0)'); gr.addColorStop(0.75, 'rgba(255,250,225,0.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    cx.fillStyle = gr; cx.beginPath(); cx.arc(4, 0, R * 1.04, s0, s1, ccw); cx.arc(4 + (ccw ? 0 : 0) + 5, 0, R * 0.74, s1, s0, !ccw); cx.closePath(); cx.fill();   // 안쪽 호를 조금 앞으로 밀어 끝이 가늘어지는 초승달
  }
  cx.restore();
}
function heroAttackPose(job, big) {
  if (big) { heroAnim.stop(); return; }   // v628 무공 큰 동작은 poCast가 무공 · 차수마다(r13-pose)
  const C = COMBO[job] || COMBO.sword, vi = fistN++ % C.length;
  heroAnim.play(C[vi], 0.2); bowAt = now();
  swing = SWING[job]?.[vi] ? { at: now() + 55, a: SWING[job][vi] } : null;   // 예비 동작 뒤에 긋는다
}
// ── v628 무공 동작(r13-pose) ── 무공마다 모으기(PRE) → 내지름(REL) → 끝동작(POST). 표 · 계산은 pomove.js(무공 그림도 같은 때 표로 PRE 끝에 터진다)
//   돌진 · 뛰어오름 · 돌기는 그림에만(엔진 자리는 그대로 · 60px 안) · 끝동작 중 평타가 오면 평타가 이긴다 · 무인이 움직이거나 돌아서면 0.09초에 놓는다
//   내지르는 순간: 당김(1차+) · 카메라 툭(3차+) · 멈칫(4 · 5차) · 진동 — 흔들림 설정을 따르고 그래픽 낮음이면 카메라 · 잔상 끔 · 5차는 위쪽 띠 컷인(모으는 동안만)
let poCur = null, poShown = null, poBaseT = null, poCamS = null, poCutS = null;
const poGh = [], poOffNow = [0, 0];   // 잔상 { t, pose, ox, spin, rot, a }(최대 5) · 지금 몸을 옮긴 몫(px — 시험용)
const poLog = { id: '', tier: 0, seen: [], why: '', n: 0 };   // 마지막 무공 · 지나온 단계 · 일찍 놓은 까닭(평타 atk · 달림 run · 뜀 air · 돌아섬 turn · 움직임 move · 쓰러짐 down) · 쓴 횟수
const poPhase = (C) => (!C ? 'idle' : C.el < C.pre ? 'pre' : C.el < C.pre + C.rel ? 'rel' : 'post');
const poKickV = { line: [1, 0.1], arc: [0.7, 0.5], circle: [0, 1], rain: [0, 1], buff: [0, 0.6] };   // 카메라 툭 방향(앞 · 아래)
function poCast(e, t, F0) {
  const sk = skillById(e[2]); if (!sk || !F0?.hero) return;
  const job = e[2].split('_')[0], tier = Math.max(0, Math.min(5, sk.tier || 0)), kind = e[0] === 'buff' ? 'buff' : 'active', H = F0.hero;
  const pre = PO_PRE[tier], rel = PO_REL[tier], post = PO_POST[tier], S = poSeq(job, tier, kind);
  heroAnim.stop();
  poCur = { id: e[2], tier, kind, job, S, shape: kind === 'buff' ? 'buff' : e[6], at: t, lt: t, el: 0, pre, rel, post, total: pre + rel + post, face: (kind === 'active' && e[3]) || H.face || 1, x0: H.x,
    from: poFull(poShown || {}), rel0: false, yield: 0, dust: (S.fx.dust || []).slice(), k2: S.fx.kick2 || null, o: null };
  lastAtkPose = Math.max(lastAtkPose, t + pre + rel - 260);   // 모으고 내지르는 동안은 평타 자세가 끼어들지 않는다(끝동작 중엔 평타가 이긴다)
  poGh.length = 0; poLog.id = e[2]; poLog.tier = tier; poLog.seen = ['pre']; poLog.why = ''; poLog.n++;
  poCamS = { at: t, pre, zin: kind === 'active' && tier >= 4 ? (tier === 5 ? 0.028 : 0.016) : 0, kicks: [] };   // 4 · 5차는 모으는 동안 무인 쪽으로 살짝 당겨 든다
  if (kind === 'active' && tier === 5) poCutS = { at: t, id: e[2], job, pre, face: poCur.face, y0: null };
}
// 내지르는 순간(모으기가 끝난 때) — 당김 · 카메라 툭 · 멈칫 · 진동 · 5차 흔들림. 예전엔 무공을 쓰는 순간(모으기 전)이었다
function poRelease(C, t) {
  C.rel0 = true;
  const tr = C.tier, act = C.kind === 'active', sh = opt.shake, cam = sh && opt.gfx !== 'low';
  if (tr >= 3 && act) vib(`sk${tr}`);
  if (cam && act && tr >= 1) { const amp = 0.01 + 0.01 * tr; if (amp >= punchNow(t)) punch = { at: t, amp, dur: tr >= 4 ? 240 : 160 }; }
  if (cam && tr >= 3 && poCamS) { const v = C.S.fx.kick || poKickV[C.shape] || poKickV.circle, A = [0, 0, 0, 4, 6, 8][tr]; poCamS.kicks.push({ at: t - poCamS.at, x: v[0] * A * C.face, y: v[1] * A }); }
  if (act && tr >= 4 && sh && t >= slowUntil && t - lastFreeze > 700 && !(bossFeel.kill && t - bossFeel.kill.at < 900)) { freezeUntil = Math.max(freezeUntil, t + (tr === 5 ? 55 : 40)); lastFreeze = t; }   // 멈칫 — 두목 막타 느린 화면과 겹치지 않게
  if (act && tr === 5 && sh) shakeUntil = Math.max(shakeUntil, t + 420);
}
// 몸 옮김 — 앞으로(ox px) · 온몸 기울기(rot) · 제자리 돌기(spin 바퀴: 몸이 얇아졌다 뒤집힌다)
function poXf(cx, hx, hy, sc, ox, rot, spin) {
  if (ox) cx.translate(ox, 0);
  if (rot) { const py = hy - 40 * sc; cx.translate(hx, py); cx.rotate(rot); cx.translate(-hx, -py); }
  if (spin) { const c = Math.cos(spin * Math.PI * 2), sx = (c < 0 ? -1 : 1) * Math.max(0.2, Math.abs(c)); cx.translate(hx, 0); cx.scale(sx, 1); cx.translate(-hx, 0); }
}
// 매 프레임(무인 그리기 직전) — 지금 무공 자세를 내고 몸을 옮긴다. live: 원래 자세(겨눔 · 서 있기 · 평타) — 돌아갈 곳
function poHero(cx, live, hx, hy, sc, k, s, t, H, hw) {
  const C = poCur; poOffNow[0] = poOffNow[1] = 0;
  if (!C || t - C.lt > 400) { poCur = null; poShown = live; return live; }   // 한동안 안 그렸으면(창이 뒤로 감 · 절전) 그 무공 동작은 버린다
  const dt = Math.max(0, Math.min(100, t - C.lt)); C.lt = t;
  if (!(t < freezeUntil && C.el >= C.pre)) C.el += dt;   // 내지른 뒤 멈칫 동안은 몸도 멈춘다
  if (!C.rel0 && C.el >= C.pre) poRelease(C, t);
  // 놓기 — 모으고 크게 내지르는 동안은 무공 방향을 지키고(엔진이 돌아서도 그대로) 조금 밀린 것은 견딘다. 그 뒤 버티는 동안 · 끝동작 중엔 평타 · 달림 · 돌아섬이 이긴다
  const u = poU(C.el, C.pre, C.rel, C.post), late = u >= 1.5, mv = Math.abs(H.x - C.x0), turned = (H.face || 1) !== C.face;   // late: 큰 동작이 다 끝나고 버티는 때(엔진이 놓아주는 0.26~0.51초 뒤)
  if (u < 2 && !C.yield) { lastAtkPose = Math.max(lastAtkPose, t - 160); if (heroAnim.active) heroAnim.stop(); }   // 모으고 내지르는 동안은 평타 자세가 끼지 못한다(멈칫으로 늦어진 만큼도) — 끝동작부터 평타가 이긴다
  if (!C.yield) { const why = H.plat < 0 ? 'air' : t - heroDownAt < 1200 ? 'down' : heroAnim.active ? 'atk' : mv > (late ? 150 : 450) ? 'move' : late && hw ? 'run' : late && turned ? 'turn' : ''; if (why) { C.yield = t; poLog.why = why; } }
  let o = poSample(C.S, C.from, u, C.el, live);
  for (let i = C.dust.length - 1; i >= 0; i--) if (u >= C.dust[i]) { C.dust.splice(i, 1); if (opt.gfx !== 'low' && dust.length < 60) dust.push({ x: H.x + C.face * Math.max(-60, Math.min(60, o.ox * k)) / s, y: H.y, at: t, land: 1 }); }   // 내려앉는 자리 흙먼지
  if (C.k2 && u >= C.k2[0]) { if (poCamS && opt.shake && opt.gfx !== 'low') poCamS.kicks.push({ at: t - poCamS.at, x: C.k2[1] * 8 * C.face, y: C.k2[2] }); C.k2 = null; }   // 5차 두 번째 땅 찍기
  let end = C.el >= C.total, yq = 0;
  if (C.yield) { const q = Math.min(1, (t - C.yield) / 90); yq = q * q * (3 - 2 * q); o = poMix(o, poFull(live), yq); if (q >= 1) end = true; }
  const ph = end ? 'idle' : poPhase(C); if (poLog.seen[poLog.seen.length - 1] !== ph) poLog.seen.push(ph);
  if (end) { poCur = null; poGh.length = 0; poShown = live; return live; }
  const lim = Math.max(0, 60 - Math.abs(o.dx * sc)), ox = Math.max(-lim, Math.min(lim, o.ox * k)) * C.face;   // 엔진 자리에서 60px 안
  o.lift = Math.min(o.lift, 54 / sc);
  const spin = o.spin + (turned ? 0.5 * (1 - yq) : 0);   // 엔진이 돌아섰으면 반 바퀴 — 무공 쪽을 보다가, 놓을 때 돌아선다
  poBaseT = cx.getTransform(); poXf(cx, hx, hy, sc, ox, o.rot * C.face, spin);
  poOffNow[0] = ox; poOffNow[1] = -o.lift * sc;
  const body = poBody(o);
  if ((o.trail > 0.05 || o.blur > 0.05) && opt.gfx !== 'low' && (!poGh.length || t - poGh[poGh.length - 1].t >= 26)) { poGh.push({ t, pose: body, ox, spin, rot: o.rot * C.face, a: Math.max(o.trail, o.blur * 0.7) }); if (poGh.length > 5) poGh.shift(); }
  C.o = o; poShown = o;
  return body;
}
// 잔상 · 돌기 빛 — 무인 바로 뒤에(지나온 자세 · 자리 그대로, 흰 그림자). 그래픽 낮음이면 없음
function poGhost(cx, heroF, hx, hy, ts, turn, sc, t) {
  while (poGh.length && t - poGh[0].t > 160) poGh.shift();
  const C = poCur; if (!C || opt.gfx === 'low' || !poBaseT) return;
  const cur = cx.getTransform();
  if (C.o && C.o.blur > 0.05) { cx.setTransform(poBaseT); cx.translate(poOffNow[0], 0); poBlurPaint(cx, hx, hy, sc, advPal(C.job, C.tier).c, C.o, C.face); }
  if (poGh.length) {
    const eq = g.lookEq(), nMax = C.tier >= 4 ? 3 : C.tier >= 2 ? 2 : 1; let n = 0;   // 잦은 0 · 1차는 한 겹(판에 거르기 — 비싸다)
    for (let i = poGh.length - 1; i >= 0 && n < nMax; i--) {
      const q = poGh[i], age = t - q.t; if (age < 20 || age > 140) continue;
      n++; cx.setTransform(poBaseT); poXf(cx, hx, hy, sc, q.ox, q.rot, q.spin); cx.globalAlpha = 0.5 * q.a * (1 - age / 140);
      heroF('brightness(1.8) saturate(0.3)', hx, hy, { t: ts, run: false, turn, pose: q.pose, scale: sc, eq });
    }
    cx.globalAlpha = 1;
  }
  cx.setTransform(cur);
}
// 카메라 — 4 · 5차는 모으는 동안 무인 쪽으로 살짝 당겨 들고, 3차+는 내지를 때 무공 방향으로 툭(잦아드는 물결)
function poCam(cx, P, hxw, hyw, t) {
  const C = poCamS; if (!C) return;
  const ms = t - C.at; if (ms > C.pre + 900) { poCamS = null; return; }
  if (!opt.shake || opt.gfx === 'low') return;
  let z = 0, kx = 0, ky = 0;
  if (C.zin) { const p = Math.min(1, ms / C.pre); z = ms < C.pre ? C.zin * (p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2) : C.zin * Math.max(0, 1 - (ms - C.pre) / 160) ** 2; }
  for (const K of C.kicks) { const tau = ms - K.at; if (tau < 0 || tau > 320) continue; const e = tau < 24 ? Math.sin((tau / 24) * Math.PI / 2) : Math.exp(-(tau - 24) / 60) * Math.cos(((tau - 24) / 110) * Math.PI); kx += K.x * e; ky += K.y * e; }
  if (z > 0) { const [zx, zy] = P(hxw, hyw + 900), zz = 1 + z; cx.translate(zx, zy); cx.scale(zz, zz); cx.translate(-zx, -zy); }
  if (kx || ky) cx.translate(kx, ky);
}
// 5차 컷인 — 위쪽 띠(두목 체력 줄 · 위 창들 아래). 무인 머리와 겹치면 발 아래로. 모으는 동안 들어와 내지르는 순간 접혀 사라진다
function poCutDraw(cx, W, Hh, dpr, t, sc, hy) {
  const C = poCutS; if (!C) return;
  const ms = t - C.at; if (ms > poCutEnd(C.pre)) { poCutS = null; return; }
  if (C.y0 === null) {
    const c0 = cv.getBoundingClientRect(); let top = 0;   // v825 돌린 화면에서도 맞게(klRect) — 전엔 기기 좌표의 아래를 써서 세워 든 손전화에서는 띠가 화면 밖에 그려졌다
    for (const el of [$('tc'), $('tr'), $('contest-hud')]) { if (!el || el.classList.contains('hidden')) continue; const R = klRect(el, c0); if (R.b - R.t > 0) top = Math.max(top, R.b); }
    C.bh = Math.round(Math.max(44, Math.min(64, Hh * 0.165))); C.y0 = Math.round(top + 6);
    const head = hy - 112 * sc; if (C.y0 + C.bh > head - 4 && hy + 16 + C.bh < Hh * 0.74) C.y0 = Math.round(hy + 16);
    C.see = g.bossFight || g.dg ? 0.72 : 1;
  }
  const sk = skillById(C.id);
  cx.save(); cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  poCutPaint(cx, { W, y0: C.y0, bh: C.bh, ms, pre: C.pre, name: sk?.name || '', pal: advPal(C.job, 5), bg: oldImg(CUT_ART[C.job]), dir: C.face, low: opt.gfx === 'low', see: C.see, portrait: poPortrait });
  cx.restore();
}
// 컷인 속 무인 — 모으는 자세 그대로 크게(머리 · 가슴이 띠에 차게) · 이름 쪽을 본다
function poPortrait(cx, x, y0, bh) {
  const o = poCur?.o, pose = o ? { ...poBody(o), lift: 0, dx: 0 } : null, s2 = bh / 30;
  drawHero(cx, x, y0 + bh * 2.9, g.S.hero.job, g.S.hero.lv, { t: now() / 1000, pose, scale: s2, turn: -1, eq: g.lookEq(), me: 1 });
}
let lookDir = 1, lastPoseT = 0, fistN = 0, bodyDx = 0;
const CAM_PAD = { l: 0.5, r: 0.5 };   // v668 사냥터 끝에서 화면이 맵 밖으로 넘어 보는 몫(보는 폭 대비)
const FIELD_ZOOM = 1.22; let fieldZoom = null;   // 낮은 가로 화면 사냥터 당겨 보기(1 = 그대로)
let lastFight = null, lastDraw = 0, lookAhead = 0, levelAt = -1e9, heroAirAt = 0, heroLandAt = -1e9, heroFace = 1, heroTurnFrom = 1, heroTurnAt = -1e9;
const coins = [];
const NUM_HUD = ['tl', 'tc', 'tr', 'qc', 'nx', 'fc', 'rc', 'bf', 'ev', 'tg', 'contest-hud'], numHud = []; let nhAt = -1e9;
// v848 피해 숫자의 진하기 — 위쪽 단추 · 칸과 겹치는 만큼 옅어진다(반투명한 칸 뒤로 큰 숫자가 비쳐 글이 읽히지 않던 것). x: 가운데 · y: 글 아래 · hw: 반폭
function numSee(x, y, hw, fs) { let k = 1; for (const r of numHud) { const ox = Math.min(x + hw, r.r) - Math.max(x - hw, r.l), oy = Math.min(y, r.b) - Math.max(y - fs * 0.8, r.t); if (ox > 0 && oy > 0) k = Math.min(k, 1 - 0.9 * Math.min(1, ox / Math.max(6, hw * 0.5)) * Math.min(1, oy / (fs * 0.55))); } return k; }
// v855 숫자끼리 겹치지 않게 — 처음 보일 때 한 번, 떠 있는 다른 숫자(옆 몹 것도)를 피해 바로 위 자리를 잡는다. 전엔 몹마다 따로 쌓아 옆 몹의 숫자와 겹치면 한 수처럼 읽혔다(「3282」 뒤에 「3290」 → 「32820」)
//   모두 같은 빠르기로 떠오르므로 한 번 잡은 자리는 끝까지 안 겹친다. max보다 더 올라가야 하면 -1(자리 없음)
function numLift(f, x, y, hw, h, max) {
  let up = 0;
  for (let n = 0; n < 12; n++) {
    const b = y - up; let o = null; for (const q of floats) if (q !== f && q.b && q.b[0] < x + hw && q.b[1] > x - hw && q.b[2] < b && q.b[3] > b - h) { o = q.b; break; }
    if (!o) return up <= max ? up : -1; up = y - o[2] + 1;
  }
  return -1;
}
// 피해 숫자 빛깔(위→아래) — 크기마다 한 번만 만든다(매 프레임 새로 만들지 않게)
const NUM_COL = [['#fff6c4', '#ffa31a'], ['#ffd0e8', '#ff3d8b'], ['#e0fbff', '#38bdf8']], numGr = new Map();
function numGrad(kind, fs) { const key = kind * 1000 + fs; let gr = numGr.get(key); if (!gr) { gr = cx.createLinearGradient(0, -fs, 0, 0); gr.addColorStop(0, NUM_COL[kind][0]); gr.addColorStop(1, NUM_COL[kind][1]); numGr.set(key, gr); } return gr; }
// 무공을 쓰면 그 칸이 번쩍
function flashSlot(id) { const kit = g.ensureFight().hero.kit || []; const i = kit.findIndex((k) => k.id === id); const b = $('slots')?.children[i]; if (b) { b.classList.remove('fire'); void b.offsetWidth; b.classList.add('fire'); } }   // 처치하면 은자가 튀어 무인에게 빨려 든다
const corpses = [], firstSeen = new Map(), lastNext = new Map(), atkAt = new Map(), hpLag = new Map();   // 몹 몸짓 기억
const shots = [];  // 날아가는 화살 · 기탄
let lastSwing = 0;
const hexAlpha = (c, a) => { const n = parseInt((c || '#ffffff').slice(1, 7), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
// ── v628 평타가 전직마다 진화한다(r13-basic) ── 평타(src 0) 연출을 전직 차수(advOf)대로. 0차는 예전 그대로, 1차부터 그 차수 빛깔(advPal) · 크기(ADV_S) · 불티(ADV_N)
//   1차: 궤적 · 화살 · 기탄이 차수 빛깔로 조금 크게 / 2차: + 빛무리 · 끝 불티 · 맞은 자리 불티 / 3차: + 잔상(두 겹) · 큰 별 · 작은 충격 고리 · 궁사 세 갈래 화살 · 술사 꼬리 긴 기탄
//   4차: + 근접은 기(氣)가 날아가 닿는다(검기 초승달 · 창기 송곳 · 권풍 주먹 — 맞음 번쩍 · 숫자 · 흔들림은 닿는 때로, 합 ≤ 0.115초) · 궁사 금빛 긴 빛줄기 · 술사 지팡이→기탄 번개 실
//   5차: 신(神) 빛깔 · 더 크게 · 잔상 셋 · 치명이면 직업 마무리(검 X자 베기 · 창 꿰뚫어 터짐 · 권 충격 돔 · 궁 불새 꼬리 터짐 · 술 별 터짐). 치명은 어느 차수든 그 차수 맞은 자리를 크게
//   무기 빛: 2차 희미 · 3차 · 4차 세게 · 5차 불꽃처럼 일렁(battle.js drawFighter가 무기를 그린 그 자리에서 o.wfx로 부른다 — 그림은 그대로 · 빛만 덧그림)
//   그래픽 낮음 → 0차 모양 · 절전 → 사건을 안 받으니 아무것도 없음. 살아 있는 것은 BA_CAP까지(넘치면 오래된 것부터 버림) · 하나하나 0.25초 안에 끝난다
const BA_CAP = 24, BA_LAUNCH = 50;   // 근접 4차+: 휘두른 뒤 0.05초에 기가 떠나 0.035~0.065초 날아 닿는다
const baFx = [];   // { k: 'sw'(앞 빛) | 'imp'(맞은 자리) | 'wv'(날아가는 기) | 'fl'(5차 치명 마무리), at, life, … }
let baLast = 0, baLastAt = -1e9, baFace = 1, baGT = 0, baGNow = 0;   // 마지막 평타 차수 · 때 · 친 쪽 / 무기 빛 차수 · 그리는 때
const baTierNow = () => (opt.gfx === 'low' ? 0 : advOf(g.S));
const baE = (a) => 1 - (1 - a) * (1 - a) * (1 - a);
const baPush = (o) => { if (baFx.length >= BA_CAP) baFx.shift(); baFx.push(o); };
const baTints = new Map();
function baTint(path, col) {   // 흰 그림(art/s2/fx/w-*)을 차수 빛깔로 물들인 작은 판(긴 변 256px) — (그림 · 빛깔)마다 한 번만
  const key = path + col; let c2 = baTints.get(key); if (c2) return c2;
  const im = oldImg(path); if (!im) return null;
  const sc = Math.min(1, 256 / Math.max(im.width, im.height)); c2 = document.createElement('canvas'); c2.width = Math.max(1, Math.round(im.width * sc)); c2.height = Math.max(1, Math.round(im.height * sc));
  const x = c2.getContext('2d'); x.drawImage(im, 0, 0, c2.width, c2.height); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c2.width, c2.height);
  x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.45; x.drawImage(im, 0, 0, c2.width, c2.height);
  baTints.set(key, c2); return c2;
}
// 'hit' 사건 하나(평타만) — 차수를 적고 연출을 넣는다. 돌려주는 값 = 맞는 때를 늦출 몫(근접 4차+ 기가 날아가는 시간)
function baHit(e, m, H0, job, shot, t, fly) {
  if (e[5] !== 0) return 0;
  const T = baTierNow(); baLast = T; baLastAt = t;
  if (!T) return 0;
  const face = Math.sign(m.x - H0.x) || H0.face || 1, crit = !!e[4], seed = (m.id * 31 + Math.floor(t)) % 997;
  let extra = 0;
  if (shot) { const q = shots[shots.length - 1]; if (q && q.x1 === m.x && !q.ba) { q.ba = T; q.seed = seed; } }   // 방금 쏜 화살 · 기탄 — 그리기는 baShot
  else {
    lastSwing = t; baFace = face;   // 예전 근접 평타 앞 빛(skillFx 'swing')은 건너뛴다 — 아래 'sw'가 그 차수 빛깔로 대신 그린다 · 궤적은 친 쪽으로(긋는 사이 돌아서도)
    if (T >= 4) {
      const dx = Math.abs(m.x - H0.x), fd = Math.round(Math.max(35, Math.min(65, dx / 16)));
      extra = BA_LAUNCH + fd;
      baPush({ k: 'wv', at: t + fly + BA_LAUNCH, life: fd + 80, fd, x0: H0.x + face * Math.min(420, dx * 0.35), y0: H0.y + 640, x1: m.x, y1: m.y + 650, job, T, crit, seed });   // 칼끝 앞에서 떠난다(붙어 있으면 그만큼 가까이)
    }
    baPush({ k: 'sw', at: t, life: 220, job, T, x: H0.x, y: H0.y, tx: m.x, ty: m.y, face, seed });
  }
  const at = t + fly + extra;
  baPush({ k: 'imp', at, life: crit ? 250 : 190, x: m.x, y: m.y + 650, crit, T, job, dir: face, seed });
  if (T >= 5 && crit) baPush({ k: 'fl', at, life: 250, x: m.x, y: m.y + 650, job, T, dir: face, seed });
  return extra;
}
// 같은 사건 뒤 — 1차+ 평타는 예전 맞은 자리 불티(impacts) · 그린 맞음 그림(skillFx 'hit')을 빼고 'imp'로 대신
function baPost(e, m, at) {
  if (e[5] !== 0 || !baLast) return;
  const I = impacts[impacts.length - 1]; if (I && I.at === at && I.x === m.x) impacts.pop();
  const S = skillFx[skillFx.length - 1]; if (S && S.shape === 'hit' && S.at === at && S.x === m.x) skillFx.pop();
}
// 불티 — 한 길(path)에 모아 한 번에 긋는다(색 · 굵기 하나)
function baSparks(c, n, seed, ang0, spread, len, w, a, col, k) {
  if (n <= 0 || a >= 1) return;
  const e = baE(a), gy = a * a * 10 * k; c.strokeStyle = col; c.lineWidth = Math.max(0.6, w * k * (1 - a * 0.5)); c.beginPath();
  for (let j = 0; j < n; j++) {
    const s1 = ((seed + j * 37) % 100) / 100, s2 = ((seed * 7 + j * 53) % 100) / 100, an = ang0 + (s1 - 0.5) * spread, sp = len * (0.5 + s2 * 0.7) * k;
    const r0 = e * sp, r1 = Math.max(0, r0 - (1 - a) * sp * 0.4), co = Math.cos(an), si = Math.sin(an);
    c.moveTo(co * r1, si * r1 + gy); c.lineTo(co * r0, si * r0 + gy);
  }
  c.stroke();
}
// 앞으로 볼록한 초승달(오른쪽 = 나아가는 쪽) — ox: 바깥 호 가운데. 앞 끝은 ox + R, 뿔은 ox + 0.45R
const baMoon = (c, ox, R) => { c.beginPath(); c.arc(ox, 0, R, -1.1, 1.1); c.arc(ox - 1.5 * R, 0, 2.147 * R, 0.4278, -0.4278, true); c.closePath(); };
// 무인 손에서 긋는 초승달 한 겹(drawSwing 모양) — p 0→1: 머리가 먼저 가고 꼬리가 따라온다
function baCres(c, a0, a1, R, p, col, col2, w, rim) {   // rim: 바깥 테 빛깔(차수 빛깔이 흰 바탕에 묻히지 않게)
  const head = Math.min(1, p / 0.4), tail = Math.max(0, (p - 0.3) / 0.7); if (p <= 0 || head <= tail) return;
  const s0 = a0 + (a1 - a0) * tail, s1 = a0 + (a1 - a0) * head, ccw = a1 < a0, ri = R * (1 - 0.27 * w);
  const gr = c.createRadialGradient(4, 0, ri * 0.92, 4, 0, R * 1.05); gr.addColorStop(0, hexAlpha(col, 0)); gr.addColorStop(0.45, hexAlpha(col, 0.9)); gr.addColorStop(0.72, col2); if (rim) gr.addColorStop(0.9, rim); gr.addColorStop(1, hexAlpha(rim || col2, 0));
  c.fillStyle = gr; c.beginPath(); c.arc(4, 0, R * 1.05, s0, s1, ccw); c.arc(4 + 5 * w, 0, ri, s1, s0, !ccw); c.closePath(); c.fill();
}
function baSpike(c, L, p, hw, col, col2) {   // 찌르기 줄기 한 겹(drawSwing 'thrust' 모양)
  const head = Math.min(1, p / 0.4), tail = Math.max(0, (p - 0.3) / 0.7); if (p <= 0 || head <= tail) return;
  const x0 = 14 + L * tail, x1 = 14 + L * head, gr = c.createLinearGradient(x0, 0, x1, 0); gr.addColorStop(0, hexAlpha(col, 0)); gr.addColorStop(0.65, hexAlpha(col, 0.9)); gr.addColorStop(1, col2);
  c.fillStyle = gr; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x1 - 2.2 * hw, -hw); c.lineTo(x1, 0); c.lineTo(x1 - 2.2 * hw, hw); c.closePath(); c.fill();
}
// drawSwing 대신(1차+) — 무인 손에서 긋는 궤적을 차수 빛깔로 · 크게 · 2차 빛무리 · 끝 불티 · 3차 잔상 하나 · 5차 둘
function baSwing(c, hx, hy, k, face, t) {
  const T = baLast; if (!swing || !T || opt.gfx === 'low' || t - baLastAt > 600) return false;
  const pal = advPal(g.S.hero.job, T), S = ADV_S[T], dur = 150 + T * 8, p = (t - swing.at) / dur, end = T >= 5 ? 1.3 : T >= 3 ? 1.18 : 1;   // 잔상까지 0.25초 안에 끝난다
  if (p >= end) { swing = null; return true; } if (p < 0) return true;
  const [a0, a1, R0] = swing.a, th = a0 === 'thrust', w = 1 + T * 0.07;
  const lay = (pp, al, rs, col, col2, ww, dy, rim) => { if (pp <= 0 || pp >= 1) return; c.globalAlpha = al * Math.min(1, (1 - pp) * 1.6); if (th) { c.translate(0, dy); baSpike(c, a1 * S * rs, pp, 3.2 * ww * rs, col, col2); c.translate(0, -dy); } else baCres(c, a0, a1, R0 * S * rs, pp, col, col2, ww, rim); };
  c.save(); c.translate(hx, hy - 44 * k); c.scale(baFace * k, k);
  if (T >= 5) lay(p - 0.3, 0.32, 1.2, pal.glow, pal.c, w, 7);
  if (T >= 3) lay(p - 0.18, 0.5, 1.1, pal.c, pal.glow, w, -5);
  if (T >= 2) { c.globalCompositeOperation = 'lighter'; lay(p, 0.42, 1.14, pal.glow, pal.glow, w * 1.7, 0); c.globalCompositeOperation = 'source-over'; }
  lay(p, 1, 1, pal.c, pal.c2, w, 0, pal.glow);
  if (T >= 2 && p < 1) {   // 끝 불티 — 궤적 머리에서 결을 따라 튄다
    const head = Math.min(1, p / 0.4); let x, y, an;
    if (th) { x = 14 + a1 * S * head; y = 0; an = 0; } else { const s1 = a0 + (a1 - a0) * head, R = R0 * S; x = 4 + R * Math.cos(s1); y = R * Math.sin(s1); an = s1 + (a1 < a0 ? -1.57 : 1.57); }
    c.translate(x, y); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round'; c.globalAlpha = 0.9 * (1 - p);
    baSparks(c, ADV_N[T], Math.floor(swing.at) % 997, an, 1.6, 16 + T * 2, 1.4, Math.min(0.99, p * 1.3), pal.c2, 1);
  }
  c.restore(); return true;
}
// 근접 앞 빛('sw' — 예전 skillFx 'swing'을 차수 빛깔로): 검 앞으로 긋는 호 · 창 표적까지 찌르기(3차까지) · 권 맞는 자리 충격(3차까지 — 4차부터는 날아가는 기가 맡는다)
function baSw(c, f, a, P, k) {
  const T = f.T, pal = advPal(f.job, T), S = ADV_S[T], [sx, sy] = P(f.x, f.y), [tx, ty] = P(f.tx, f.ty);
  if (f.job === 'sword') {
    const im = baTint('art/s2/fx/w-slash.webp', pal.c); if (!im) return; const w = 120 * k * (1 + (S - 1) * 0.45);   // 크기는 조금만 키운다(표적이 가리지 않게)
    for (let j = T >= 5 ? 2 : T >= 3 ? 1 : 0; j >= 0; j--) {   // 3차부터 잔상 호(뒤따라 더 돌아감) — 5차는 둘
      const aj = a - j * 0.14; if (aj <= 0 || aj >= 1) continue; const ej = baE(aj), wj = w * (1 + j * 0.1);
      c.save(); c.globalCompositeOperation = j ? 'lighter' : 'source-over'; c.globalAlpha = (1 - aj) * (j ? 0.38 / j : 0.9);
      c.translate(sx + f.face * 34 * k, sy - 40 * k); c.scale(f.face, 1); c.rotate(-0.9 + ej * 1.3 + j * 0.25); c.drawImage(im, -wj * 0.2, -wj / 2, wj, wj); c.restore();
    }
  } else if (f.job === 'spear') {
    if (T >= 4) return;
    const e = baE(a), len = Math.max(60 * k, Math.abs(tx - sx)) * (0.4 + 0.6 * e), hw = (4.5 + T) * k * S;
    c.save();
    for (let j = T >= 3 ? 1 : 0; j >= 0; j--) {   // 3차: 위아래로 갈라진 두 줄기
      const y0 = sy - 42 * k + (j ? -7 * k : 0), aj = Math.max(0, a - j * 0.12), gr = c.createLinearGradient(sx, 0, sx + f.face * len, 0);
      gr.addColorStop(0, hexAlpha(pal.c, 0)); gr.addColorStop(0.65, hexAlpha(pal.c, 0.9)); gr.addColorStop(1, pal.c2);
      c.globalAlpha = (1 - aj) * (j ? 0.55 : 1); c.fillStyle = gr; c.beginPath(); c.moveTo(sx, y0 - hw); c.lineTo(sx + f.face * len, y0); c.lineTo(sx, y0 + hw); c.fill();
      if (!j) { c.globalAlpha = (1 - a) * 0.55; c.beginPath(); c.moveTo(sx + f.face * len * 0.45, y0 - hw * 2.4); c.lineTo(sx + f.face * (len + 16 * k * S), y0); c.lineTo(sx + f.face * len * 0.45, y0 + hw * 2.4); c.fill(); }
    }
    if (T >= 2) { c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - a) * 0.5; c.strokeStyle = pal.glow; c.lineWidth = hw * 1.6; c.lineCap = 'round'; c.beginPath(); c.moveTo(sx + f.face * len * 0.3, sy - 42 * k); c.lineTo(sx + f.face * len, sy - 42 * k); c.stroke(); }
    const ring = baTint('art/s2/fx/w-ring.webp', pal.c); if (ring) { const rw = 46 * k * S * (0.5 + e); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1 - a; c.drawImage(ring, tx - rw / 2, sy - 42 * k - rw / 2, rw, rw); }
    c.restore();
  } else if (T < 4) {
    const im = baTint('art/s2/fx/w-burst.webp', pal.c); if (!im) return;
    c.save();
    for (let j = T >= 3 ? 1 : 0; j >= 0; j--) {   // 3차: 한 박자 늦은 두 번째 충격(조금 작게 · 돌려서) — 빛깔 몸은 그대로 덮고(흰 바탕에 묻히지 않게) 가운데만 더해 밝게
      const aj = a - j * 0.18; if (aj <= 0 || aj >= 1) continue; const w = 96 * k * (1 + (S - 1) * 0.5) * (0.5 + baE(aj)) * (j ? 0.7 : 1);
      c.save(); c.translate(tx + (j ? f.face * 10 * k : 0), ty - 50 * k); c.rotate(j * 0.6);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = (1 - aj) * (j ? 0.5 : 0.85); c.drawImage(im, -w / 2, -w / 2, w, w);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - aj) * 0.5; c.drawImage(im, -w * 0.25, -w * 0.25, w * 0.5, w * 0.5); c.restore();
    }
    c.restore();
  }
}
// 맞은 자리('imp') — 1차 빛깔 불티 · 2차 + 가운데 번쩍 · 3차 + 별 · 충격 고리 · 치명은 한 단계 크게(별 · 고리 두 겹 · 불티 +6)
function baImp(c, f, a, P, k) {
  const T = f.T, pal = advPal(f.job, T), S = ADV_S[T], cr = f.crit, q = cr ? 1.45 : 1, e = baE(a), [x, y] = P(f.x, f.y);
  c.save(); c.translate(x, y); c.globalCompositeOperation = 'lighter';
  if (T >= 2 || cr) { const r = (9 + 3 * T) * k * S * q * (0.6 + 0.6 * e), gr = c.createRadialGradient(0, 0, 0, 0, 0, r); gr.addColorStop(0, pal.c2); gr.addColorStop(0.45, hexAlpha(pal.glow, 0.7)); gr.addColorStop(1, hexAlpha(pal.glow, 0)); c.globalAlpha = (1 - a) * (1 - a) * 0.75; c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); }
  if (T >= 3 || cr) {   // 별 — 빛깔 몸은 덮어 그리고(흰 바탕에 묻히지 않게) 가운데만 더해 밝게
    const im = baTint('art/s2/fx/w-burst.webp', pal.c); if (im) { const w = (24 + 7 * T) * k * S * q * (0.55 + 0.6 * e), rot = (f.seed % 628) / 100 + a * 0.6; c.rotate(rot); c.globalCompositeOperation = 'source-over'; c.globalAlpha = (1 - a) * 0.85; c.drawImage(im, -w / 2, -w / 2, w, w); c.globalCompositeOperation = 'lighter'; c.globalAlpha = (1 - a) * 0.6; c.drawImage(im, -w * 0.22, -w * 0.22, w * 0.44, w * 0.44); c.rotate(-rot); }
  }
  c.lineCap = 'round';
  if (T >= 3 || cr) {   // 충격 고리(납작한 타원) — 치명은 두 겹
    c.globalCompositeOperation = 'source-over'; c.strokeStyle = pal.c;
    for (let j = cr ? 1 : 0; j >= 0; j--) { const aj = Math.min(1, a * (1 + j * 0.3)); c.globalAlpha = (1 - aj) * (j ? 0.55 : 0.9); c.lineWidth = (1 - aj) * (j ? 2.2 : 3.6) * k + 0.6; c.beginPath(); c.ellipse(0, 0, (8 + baE(aj) * (24 + 6 * T) * q * (1 + j * 0.45)) * k, (6 + baE(aj) * (15 + 3 * T) * q * (1 + j * 0.45)) * k, 0, 0, 7); c.stroke(); }
    c.globalCompositeOperation = 'lighter';
  }
  const n = 4 + ADV_N[T] + (cr ? 6 : 0), dir = f.dir > 0 ? 0 : Math.PI, sp = cr ? 2.6 : 1.9, len = (cr ? 46 : 30) * S;
  c.globalAlpha = (1 - a) * 0.95; baSparks(c, n >> 1, f.seed, dir - 0.25, sp, len, cr ? 2.4 : 1.8, a, pal.c2, k);
  c.globalAlpha = (1 - a) * 0.8; baSparks(c, n - (n >> 1), f.seed + 11, dir - 0.25, sp, len * 0.85, cr ? 2 : 1.5, a, pal.c, k);
  c.restore();
}
// 4차+ 근접 기(氣) — 무기 앞에서 떠나 표적에 닿는다(닿는 때 = 'imp' · 맞음 번쩍 · 숫자). 닿은 뒤 조금 더 나아가며 흩어진다
function baWave(c, f, t, P, k) {
  const T = f.T, pal = advPal(f.job, T), S = ADV_S[T], el = t - f.at; if (el < 0) return;
  const u = Math.min(1, el / f.fd), d = el > f.fd ? (el - f.fd) / (f.life - f.fd) : 0, [x0, y0] = P(f.x0, f.y0), [x1, y1] = P(f.x1, f.y1), dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy) || 1;
  const px = x0 + dx * u + (dx / L) * d * 26 * k, py = y0 + dy * u + (dy / L) * d * 26 * k, al = (d ? (1 - d) * (1 - d) : 1) * Math.min(1, 0.45 + u * 2), tl = Math.min(L * u, 64 * k * S) * (1 - d);
  const gs = Math.min(1, 0.4 + u * 1.2);   // 무기 끝에서 작게 나와 날아가며 커진다(무인 몸을 덮지 않게)
  c.save(); c.translate(px, py); c.rotate(Math.atan2(dy, dx)); c.lineCap = 'round';
  if (tl > 2) { const gr = c.createLinearGradient(-tl, 0, 0, 0); gr.addColorStop(0, hexAlpha(pal.glow, 0)); gr.addColorStop(1, hexAlpha(pal.glow, 0.75)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; c.fillStyle = gr; const hw = (f.job === 'spear' ? 5 : 9) * k * S; c.beginPath(); c.moveTo(-tl, 0); c.lineTo(0, -hw); c.lineTo(0, hw); c.closePath(); c.fill(); }   // 지나온 길 빛꼬리
  if (f.job === 'sword') {   // 검기 — 앞으로 볼록한 초승달 + 잔상 둘
    const R = 22 * k * S * gs;
    for (let j = d ? 0 : 2; j >= 0; j--) {
      const ox = -R - j * 12 * k * S, gr = c.createLinearGradient(ox + 0.35 * R, 0, ox + R, 0); gr.addColorStop(0, hexAlpha(pal.c, 0.15)); gr.addColorStop(0.55, hexAlpha(pal.c, 0.95)); gr.addColorStop(1, pal.c2);
      c.globalCompositeOperation = j ? 'lighter' : 'source-over'; c.globalAlpha = al * (j ? 0.45 / j : 1); c.fillStyle = gr; baMoon(c, ox, R * (1 - j * 0.08)); c.fill();
    }
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.5; c.strokeStyle = pal.glow; c.lineWidth = 3 * k; baMoon(c, -R, R * 1.06); c.stroke();
  } else if (f.job === 'spear') {   // 창기 — 길쭉한 송곳 머리가 돌며 뚫고 나간다(뒤에 소용돌이 고리 둘 · 비스듬한 나사 줄이 흐른다)
    const Lh = 30 * k * S * gs, hw = 6 * k * S * gs, ph = (t * 0.012) % 1;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.8; c.strokeStyle = pal.glow; c.lineWidth = 1.8 * k;
    for (let j = 0; j < 2; j++) { const xx = -Lh * (0.52 + j * 0.2), sq = 0.35 + 0.65 * Math.abs(Math.sin((ph + j * 0.5) * Math.PI)); c.beginPath(); c.ellipse(xx, 0, 2.6 * k * sq, hw * (1.5 - j * 0.25), 0, 0, 7); c.stroke(); }
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = al; c.fillStyle = pal.c; c.beginPath(); c.moveTo(Lh * 0.62, 0); c.lineTo(-Lh * 0.05, -hw); c.lineTo(-Lh * 0.5, -hw * 0.45); c.lineTo(-Lh * 0.5, hw * 0.45); c.lineTo(-Lh * 0.05, hw); c.closePath(); c.fill();
    c.strokeStyle = pal.glow; c.lineWidth = 1.5 * k; c.beginPath();
    for (let j = 0; j < 5; j++) { const xx = -Lh * 0.48 + ((j + ph * 2) % 5) * Lh * 0.22, ww = hw * Math.max(0, Math.min(1, xx < -Lh * 0.05 ? 0.45 + 0.55 * (xx + Lh * 0.5) / (Lh * 0.45) : 1 - (xx + Lh * 0.05) / (Lh * 0.67))) * 0.9; if (ww > 0.5) { c.moveTo(xx - 2.5 * k, -ww); c.lineTo(xx + 2.5 * k, ww); } }
    c.stroke();
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.9; c.fillStyle = pal.c2; c.beginPath(); c.moveTo(Lh * 0.62, 0); c.lineTo(Lh * 0.05, -hw * 0.28); c.lineTo(-Lh * 0.45, 0); c.lineTo(Lh * 0.05, hw * 0.28); c.closePath(); c.fill();
  } else {   // 권풍 — 주먹 모양 기(마디 넷 · 엄지) + 앞쪽 충격 물결 둘 + 뒤쪽 바람 줄
    const r = 12 * k * S * gs;
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = al * 0.75; c.strokeStyle = pal.glow; c.lineWidth = 2.6 * k;
    c.beginPath(); for (let j = 0; j < 2; j++) { const cx0 = r * (0.1 + j * 0.55), rr = r * (1.05 + j * 0.3); c.moveTo(cx0 + rr * Math.cos(-0.85), rr * Math.sin(-0.85)); c.arc(cx0, 0, rr, -0.85, 0.85); } c.stroke();
    c.globalAlpha = al * 0.6; c.lineWidth = 1.8 * k; c.beginPath(); for (let j = -1; j <= 1; j++) { c.moveTo(-r * 1.1, j * r * 0.5); c.lineTo(-r * (2.1 + (j & 1) * 0.7), j * r * 0.5); } c.stroke();
    c.globalCompositeOperation = 'source-over'; c.globalAlpha = al * 0.95; c.fillStyle = pal.c; c.strokeStyle = pal.c2; c.lineWidth = 1.4 * k;
    c.beginPath(); c.roundRect ? c.roundRect(-r * 0.95, -r * 0.78, r * 1.45, r * 1.56, r * 0.38) : c.rect(-r * 0.95, -r * 0.78, r * 1.45, r * 1.56); c.fill();   // 주먹 덩이
    c.beginPath(); for (let j = 0; j < 4; j++) { const yy = (j - 1.5) * r * 0.39; c.moveTo(r * 0.5 + r * 0.21, yy); c.arc(r * 0.5, yy, r * 0.21, 0, 7); } c.fill();   // 마디 넷
    c.beginPath(); for (let j = 0; j < 3; j++) { const yy = (j - 1) * r * 0.39; c.moveTo(r * 0.1, yy); c.lineTo(r * 0.62, yy); } c.moveTo(-r * 0.35, r * 0.62); c.lineTo(r * 0.3, r * 0.62); c.stroke();   // 손가락 금 · 엄지
    c.globalCompositeOperation = 'lighter'; const gr = c.createRadialGradient(0, 0, 0, 0, 0, r * 1.2); gr.addColorStop(0, hexAlpha(pal.c2, 0.7)); gr.addColorStop(1, hexAlpha(pal.glow, 0)); c.globalAlpha = al; c.fillStyle = gr; c.beginPath(); c.arc(0, 0, r * 1.2, 0, 7); c.fill();
  }
  c.restore();
}
// 5차 치명 마무리('fl') — 검 X자 베기 · 창 꿰뚫어 뒤에서 터짐 · 권 충격 돔 · 궁 불새 날개 · 술 별 터짐
function baFlourish(c, f, a, P, k) {
  const pal = advPal(f.job, f.T), e = baE(a), [x, y] = P(f.x, f.y), fa = a < 0.55 ? 1 : 1 - (a - 0.55) / 0.45;
  c.save(); c.translate(x, y); c.lineCap = 'round'; c.scale(f.dir, 1);
  if (f.job === 'sword') {
    const L = 40 * k;
    for (let j = 0; j < 2; j++) {
      const g0 = Math.min(1, Math.max(0, (a - j * 0.14) / 0.2)); if (g0 <= 0) continue;
      c.save(); c.rotate(j ? -0.78 : 0.78); c.globalAlpha = fa; c.fillStyle = pal.c; c.beginPath(); c.moveTo(-L * g0, 0); c.lineTo(0, -4.5 * k); c.lineTo(L * g0, 0); c.lineTo(0, 4.5 * k); c.closePath(); c.fill();
      c.globalCompositeOperation = 'lighter'; c.fillStyle = pal.c2; c.beginPath(); c.moveTo(-L * g0 * 0.9, 0); c.lineTo(0, -1.6 * k); c.lineTo(L * g0 * 0.9, 0); c.lineTo(0, 1.6 * k); c.closePath(); c.fill(); c.restore();
    }
  } else if (f.job === 'spear') {
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = fa; c.strokeStyle = pal.c2; c.lineWidth = 4 * k * (1 - a * 0.6); c.beginPath(); c.moveTo(-30 * k, 0); c.lineTo((30 + 90 * e) * k, 0); c.stroke();
    c.translate(46 * k, 0); c.strokeStyle = pal.c; c.lineWidth = 2.4 * k; c.beginPath();
    for (let j = 0; j < 10; j++) { const an = (j / 10) * 6.283 + 0.3, r1 = (8 + 30 * e) * k, r0 = r1 * 0.45; c.moveTo(Math.cos(an) * r0, Math.sin(an) * r0); c.lineTo(Math.cos(an) * r1, Math.sin(an) * r1); }
    c.stroke(); c.globalAlpha = fa * 0.8; c.lineWidth = 2 * k; c.beginPath(); c.arc(0, 0, (6 + 22 * e) * k, 0, 7); c.stroke();
  } else if (f.job === 'fist') {
    const [, fy] = P(f.x, f.y - 650), gy = fy - y, rx = (16 + 50 * e) * k, ry = rx * 0.92;
    c.translate(0, gy); const gr = c.createRadialGradient(0, 0, rx * 0.3, 0, 0, rx); gr.addColorStop(0, hexAlpha(pal.glow, 0)); gr.addColorStop(1, hexAlpha(pal.glow, 0.45));
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = fa; c.fillStyle = gr; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, Math.PI, 2 * Math.PI); c.closePath(); c.fill();
    c.strokeStyle = pal.c2; c.lineWidth = (1 - a) * 4 * k + 0.8; c.beginPath(); c.ellipse(0, 0, rx, ry, 0, Math.PI, 2 * Math.PI); c.stroke();
    c.strokeStyle = pal.c; c.lineWidth = (1 - a) * 3 * k + 0.6; c.beginPath(); c.ellipse(0, 0, rx * 1.1, ry * 0.24, 0, 0, 7); c.stroke();
  } else if (f.job === 'bow') {
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = fa;
    for (const sy of [-1, 1]) {   // 불새 날개 — 맞은 자리에서 위아래로 펼친다
      const sp = (10 + 34 * e) * k; c.fillStyle = sy < 0 ? pal.c : pal.glow; c.beginPath(); c.moveTo(-6 * k, 0);
      c.bezierCurveTo(-sp * 0.2, sy * sp * 0.9, sp * 0.8, sy * sp * 1.1, sp * 1.1, sy * sp * 0.5); c.bezierCurveTo(sp * 0.6, sy * sp * 0.45, sp * 0.3, sy * sp * 0.2, -6 * k, 0); c.fill();
    }
    c.strokeStyle = pal.c2; c.lineWidth = (1 - a) * 3.5 * k + 0.6; c.beginPath(); c.arc(0, 0, (6 + 26 * e) * k, 0, 7); c.stroke();
  } else {
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = fa; c.rotate(a * 0.8);
    for (let j = 0; j < 8; j++) { const L = (j & 1 ? 22 : 40) * k * (0.35 + 0.65 * e), w = (j & 1 ? 2 : 3.2) * k; c.fillStyle = j & 1 ? pal.c : pal.c2; c.beginPath(); c.moveTo(0, -w); c.lineTo(L, 0); c.lineTo(0, w); c.closePath(); c.fill(); c.rotate(Math.PI / 4); }
    c.strokeStyle = pal.glow; c.lineWidth = (1 - a) * 3 * k + 0.5; c.beginPath(); c.arc(0, 0, (8 + 30 * e) * k, 0, 7); c.stroke();
  }
  c.restore();
}
// 그리기 — baDraw: 몹 위 · 무인 아래(앞 빛 · 맞은 자리) / baTop: 무인 위(날아가는 기 · 5차 마무리). 끝난 것은 baDraw가 치운다
function baDraw(c, P, k, t) {
  if (!baFx.length) return; if (opt.gfx === 'low') { baFx.length = 0; return; }
  for (let i = baFx.length - 1; i >= 0; i--) {
    const f = baFx[i], a = (t - f.at) / f.life; if (a >= 1) { baFx.splice(i, 1); continue; } if (a < 0) continue;
    if (f.k === 'imp') baImp(c, f, a, P, k); else if (f.k === 'sw') baSw(c, f, a, P, k);
  }
}
function baTop(c, P, k, t) {
  for (let i = baFx.length - 1; i >= 0; i--) { const f = baFx[i], a = (t - f.at) / f.life; if (a >= 1 || a < 0) continue; if (f.k === 'wv') baWave(c, f, t, P, k); else if (f.k === 'fl') baFlourish(c, f, a, P, k); }
}
// 화살 · 기탄(1차+) — shots 그리기에서 q.ba(차수)가 있으면 이것이 그린다. 궁: 빛깔 화살 · 2차 빛무리 · 3차 세 갈래 · 4차 금빛 긴 빛줄기 · 5차 불새 꼬리 / 술: 빛깔 기탄 · 2차 도는 빛알 · 3차 꼬리 · 4차 번개 실
function baShot(c, q, a, P, k, t) {
  if (opt.gfx === 'low') return false;   // 날아가는 중에 그래픽을 낮추면 예전 화살 · 기탄으로
  const T = q.ba, bow = q.kind === 'arrow', pal = advPal(bow ? 'bow' : 'mage', T), S = ADV_S[T], arc = bow ? 260 : 0;
  const at = (u) => P(q.x0 + (q.x1 - q.x0) * u, q.y0 + (q.y1 - q.y0) * u + arc * 4 * u * (1 - u));
  const [x, y] = at(a), [bx, by] = at(Math.max(0, a - 0.06)), ang = Math.atan2(y - by, x - bx), nx = -Math.sin(ang), ny = Math.cos(ang);
  c.save(); c.lineCap = 'round';
  if (bow) {
    const tr = T >= 5 ? 0.42 : T >= 4 ? 0.5 : T >= 3 ? 0.28 : T >= 2 ? 0.23 : 0.2, [tx, ty] = at(Math.max(0, a - tr));
    if (T >= 5) {   // 불새 꼬리 — 머리로 갈수록 굵어지는 불꽃 띠(바깥 빛 · 속 빛)
      const N = 7, pts = []; for (let j = 0; j <= N; j++) { const v = j / N, u = Math.max(0, a - tr * (1 - v)), [px, py] = at(u); pts.push(px, py, v); }
      for (let L = 0; L < 2; L++) {
        c.globalCompositeOperation = L ? 'lighter' : 'source-over'; c.globalAlpha = L ? 0.85 : 0.55; c.fillStyle = L ? pal.c2 : pal.c; c.beginPath();
        for (let j = 0; j <= N; j++) { const v = pts[j * 3 + 2], hw = (L ? 2.2 : 6.5) * k * S * v ** 1.4 * (1 + 0.25 * Math.sin(t * 0.05 + j * 1.7)); c.lineTo(pts[j * 3] + nx * hw, pts[j * 3 + 1] + ny * hw); }
        for (let j = N; j >= 0; j--) { const v = pts[j * 3 + 2], hw = (L ? 2.2 : 6.5) * k * S * v ** 1.4 * (1 + 0.25 * Math.sin(t * 0.05 + j * 1.7)); c.lineTo(pts[j * 3] - nx * hw, pts[j * 3 + 1] - ny * hw); }
        c.closePath(); c.fill();
      }
      const fl = Math.sin(t * 0.035 + q.seed) * 0.35; c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.75; c.fillStyle = pal.glow;   // 날개 둘(퍼덕임)
      c.save(); c.translate(x, y); c.rotate(ang);
      for (const sy of [-1, 1]) { const sp = 15 * k * S * (1 + sy * fl * 0.5); c.beginPath(); c.moveTo(-4 * k, 0); c.bezierCurveTo(-10 * k, sy * sp * 0.9, -26 * k, sy * sp, -34 * k, sy * sp * 0.55); c.bezierCurveTo(-24 * k, sy * sp * 0.4, -16 * k, sy * sp * 0.15, -4 * k, 0); c.fill(); }
      c.restore();
    } else {
      const gr = c.createLinearGradient(tx, ty, x, y); gr.addColorStop(0, hexAlpha(pal.glow, 0)); gr.addColorStop(1, hexAlpha(T >= 4 ? pal.c2 : pal.c, 0.85));
      c.globalCompositeOperation = 'lighter'; c.strokeStyle = gr; c.lineWidth = (2.6 + T * 0.7) * k * S * (T >= 4 ? 1.5 : 1); c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y); c.stroke();
      if (T >= 4) { c.lineWidth = 1.4 * k; c.strokeStyle = hexAlpha(pal.c2, 0.9); c.beginPath(); c.moveTo((tx + x) / 2, (ty + y) / 2); c.lineTo(x, y); c.stroke(); }
    }
    if (T >= 2) {   // 지나온 길에 떨어지는 불티(ADV_N)
      c.globalCompositeOperation = 'lighter'; c.fillStyle = pal.c2;
      for (let j = 0; j < ADV_N[T]; j++) { const u = a - (j + 1) * 0.035; if (u <= 0) break; const [px, py] = at(u), o = (((q.seed + j * 29) % 11) - 5) * 0.9 * k; c.globalAlpha = 0.85 * (1 - j / ADV_N[T]); c.fillRect(px + nx * o - k, py + ny * o + j * 0.6 * k - k, 2 * k, 2 * k); }
    }
    const arrow = (px, py, an, sc, al, solid) => {   // 화살 한 대 — 살대 · 촉 · 깃(차수 빛깔)
      const L = 42 * k * sc; c.save(); c.translate(px, py); c.rotate(an); c.globalAlpha = al;
      c.globalCompositeOperation = 'lighter'; c.fillStyle = hexAlpha(pal.glow, 0.5); c.beginPath(); c.ellipse(-L * 0.35, 0, L * 0.75, 4 * k * sc, 0, 0, 7); c.fill();
      c.globalCompositeOperation = 'source-over';
      if (solid) { c.strokeStyle = T >= 4 ? pal.c : '#8b6a3a'; c.lineWidth = 2.6 * k * sc; c.beginPath(); c.moveTo(-L, 0); c.lineTo(0, 0); c.stroke(); }
      c.strokeStyle = pal.c2; c.lineWidth = (solid ? 1.1 : 2) * k * sc; c.beginPath(); c.moveTo(-L * (solid ? 0.9 : 1), 0); c.lineTo(0, 0); c.stroke();
      c.fillStyle = pal.c2; c.beginPath(); c.moveTo(8 * k * sc, 0); c.lineTo(-4 * k * sc, -5 * k * sc); c.lineTo(-4 * k * sc, 5 * k * sc); c.fill();
      c.fillStyle = q.crit ? '#ff6b9a' : pal.c; c.beginPath(); c.moveTo(-L, 0); c.lineTo(-L - 7 * k * sc, -4.5 * k * sc); c.lineTo(-L + 6 * k * sc, 0); c.lineTo(-L - 7 * k * sc, 4.5 * k * sc); c.fill();
      c.restore();
    };
    if (T >= 3) for (const sd of [-1, 1]) {   // 세 갈래 — 둘이 바깥으로 벌어졌다가 표적에서 하나로 모인다(숫자는 하나)
      const off = (u) => sd * (16 + T * 2) * k * Math.sin(Math.PI * u), [sx, sy] = at(a), [sx0, sy0] = at(Math.max(0, a - 0.06)), o1 = off(a), o0 = off(Math.max(0, a - 0.06));
      const ax = sx + nx * o1, ay = sy + ny * o1, an2 = Math.atan2(ay - (sy0 + ny * o0), ax - (sx0 + nx * o0));
      c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.55; c.strokeStyle = pal.glow; c.lineWidth = 2 * k; c.beginPath();
      for (let j = 0; j <= 4; j++) { const u = Math.max(0, a - 0.2 + j * 0.05), [px, py] = at(u), o = off(u); c.lineTo(px + nx * o, py + ny * o); } c.stroke(); c.restore();
      arrow(ax, ay, an2, S * 0.8, 0.75, false);
    }
    if (T >= 2) { const gr = c.createRadialGradient(x, y, 0, x, y, 12 * k * S); gr.addColorStop(0, hexAlpha(pal.c2, 0.9)); gr.addColorStop(1, hexAlpha(pal.glow, 0)); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.fillStyle = gr; c.beginPath(); c.arc(x, y, 12 * k * S, 0, 7); c.fill(); }
    arrow(x, y, ang, S, 1, true);
  } else {
    const r = 9 * k * S;
    if (T >= 4) {   // 번개 실 — 지팡이 끝(쏜 자리)에서 기탄까지, 0.04초마다 다시 꺾인다
      const [sx, sy] = P(q.x0, q.y0), seg = 7, sd = ((t / 40) | 0) * 13 + q.seed, al = a < 0.8 ? 1 : (1 - a) / 0.2;
      c.globalCompositeOperation = 'lighter';
      for (let L = 0; L < 2; L++) {
        c.globalAlpha = al * (L ? 0.95 : 0.45); c.strokeStyle = L ? pal.c2 : pal.glow; c.lineWidth = (L ? 1.3 : 4) * k; c.beginPath(); c.moveTo(sx, sy);
        for (let j = 1; j < seg; j++) { const v = j / seg, o = ((((sd + j * 47) % 97) / 97) - 0.5) * 16 * k; c.lineTo(sx + (x - sx) * v + nx * o, sy + (y - sy) * v + ny * o); }
        c.lineTo(x, y); c.stroke();
      }
    }
    const tr = T >= 3 ? 0.32 : 0.18;
    if (T >= 3) {   // 혜성 꼬리 — 뒤로 갈수록 작아지는 빛알
      c.globalCompositeOperation = 'lighter'; c.fillStyle = pal.c;
      for (let j = 6; j >= 1; j--) { const u = a - (j / 6) * tr; if (u <= 0) continue; const [px, py] = at(u); c.globalAlpha = 0.55 * (1 - j / 7); c.beginPath(); c.arc(px, py, r * (1.1 - j * 0.13), 0, 7); c.fill(); }
    } else { const [tx, ty] = at(Math.max(0, a - tr)), gr = c.createLinearGradient(tx, ty, x, y); gr.addColorStop(0, hexAlpha(pal.c, 0)); gr.addColorStop(1, hexAlpha(pal.c, 0.85)); c.globalCompositeOperation = 'lighter'; c.strokeStyle = gr; c.lineWidth = 7 * k * S; c.beginPath(); c.moveTo(tx, ty); c.lineTo(x, y); c.stroke(); }
    const og = c.createRadialGradient(x, y, 1, x, y, r * 2); og.addColorStop(0, pal.c2); og.addColorStop(0.35, hexAlpha(pal.c, 0.95)); og.addColorStop(1, hexAlpha(pal.glow, 0));
    c.globalCompositeOperation = 'lighter'; c.globalAlpha = 1; c.fillStyle = og; c.beginPath(); c.arc(x, y, r * 2, 0, 7); c.fill();
    c.globalCompositeOperation = 'source-over'; c.fillStyle = pal.c; c.globalAlpha = 0.85; c.beginPath(); c.arc(x, y, r * 0.55, 0, 7); c.fill(); c.fillStyle = pal.c2; c.globalAlpha = 1; c.beginPath(); c.arc(x - r * 0.15, y - r * 0.15, r * 0.25, 0, 7); c.fill();
    if (T >= 2) {   // 도는 빛알(2차 둘 · 3차 셋 · 5차 넷)
      const n = T >= 5 ? 4 : T >= 3 ? 3 : 2; c.globalCompositeOperation = 'lighter'; c.fillStyle = pal.c2;
      for (let j = 0; j < n; j++) { const an = t * 0.014 + (j / n) * 6.283, rr = r * 1.6; c.globalAlpha = 0.9; c.beginPath(); c.arc(x + Math.cos(an) * rr, y + Math.sin(an) * rr * 0.55, 2.2 * k, 0, 7); c.fill(); }
    }
  }
  c.restore(); return true;
}
// 무기 빛 — 2차 희미 · 3차 · 4차 세게 · 5차 불꽃처럼 일렁. 평타를 휘두르는 0.26초는 더 밝게. 무기마다 빛 자리(손 = 0,0 · 날 = -y): [가운데 x, y, 반지름 가로, 세로]
//   [가운데 x, y, 반지름 가로, 세로, 날 줄 시작 y, 끝 y(없으면 0)]
const BA_WG = { sword: [0, -20, 8, 24, -3, -38], spear: [0, -47, 7, 11, -36, -53], fist: [0, -4, 12, 12, 0, 0], staff: [1, -46, 11, 11, 0, 0], bow: [0, 2, 25, 7, 0, 0] };
function baWeaponFx(t) { const T = baTierNow(); if (T < 2) return null; baGT = T; baGNow = t; return baGlow; }
function baGlow(c, weapon, ts) {
  const T = baGT, pal = advPal(g.S.hero.job, T), G = BA_WG[weapon] || BA_WG.sword, sw = Math.max(0, 1 - (baGNow - baLastAt) / 260);
  const fl = T >= 5 ? 0.78 + 0.22 * Math.sin(ts * 23) * Math.sin(ts * 7.3 + 1) : 1, al = Math.min(1, ((T >= 5 ? 0.9 : T >= 4 ? 0.85 : T >= 3 ? 0.6 : 0.4) + sw * 0.3) * fl), R = G[3] * (1.15 + 0.15 * sw);
  c.save(); c.translate(G[0], G[1]);
  c.save(); c.scale(G[2] / G[3], 1);
  const ha = c.createRadialGradient(0, 0, R * 0.3, 0, 0, R * 1.35); ha.addColorStop(0, hexAlpha(pal.glow, 0.55)); ha.addColorStop(1, hexAlpha(pal.glow, 0));   // 둘레 빛 — 덮어 그려 밝은 바탕에서도 빛깔이 보이게
  c.globalAlpha = al * (T >= 4 ? 0.7 : 0.45); c.fillStyle = ha; c.beginPath(); c.arc(0, 0, R * 1.35, 0, 7); c.fill();
  const gr = c.createRadialGradient(0, 0, 0, 0, 0, R); gr.addColorStop(0, hexAlpha(pal.c2, 0.9)); gr.addColorStop(0.4, hexAlpha(pal.c, 0.6)); gr.addColorStop(1, hexAlpha(pal.glow, 0));
  c.globalCompositeOperation = 'lighter'; c.globalAlpha = al; c.fillStyle = gr; c.beginPath(); c.arc(0, 0, R, 0, 7); c.fill(); c.restore();
  if (T >= 3 && G[5]) { c.globalCompositeOperation = 'source-over'; c.globalAlpha = al * 0.85; c.strokeStyle = pal.c2; c.lineWidth = T >= 4 ? 1.8 : 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, G[4] - G[1]); c.lineTo(0, G[5] - G[1]); c.stroke(); c.globalCompositeOperation = 'lighter'; }   // 날 줄(3차+) — 날이 빛을 머금은 듯
  if (T >= 5) {   // 불꽃 혀 — 날을 따라 셋이 일렁이며 날 끝 쪽으로 솟는다
    const n = 3, long = G[3] > G[2], ax = long ? 0 : G[2], ay = long ? G[3] : 0;
    c.globalCompositeOperation = 'lighter';
    for (let L = 0; L < 2; L++) {
      c.fillStyle = L ? pal.c2 : pal.glow; c.globalAlpha = al * (L ? 0.75 : 0.65); c.beginPath();
      for (let j = 0; j < n; j++) {
        const v = (j / (n - 1) - 0.5) * 1.5, bx = ax * v, by = ay * v, fh = (10 + 5 * Math.sin(ts * (11 + j * 3) + j * 2)) * (L ? 0.55 : 1), fw = (L ? 2 : 3.6);
        const tipX = bx + (j % 2 ? 1 : -1) * fh * 0.35, tipY = by - fh;
        c.moveTo(bx - fw, by); c.quadraticCurveTo(bx - fw * 1.2, (by + tipY) / 2, tipX, tipY); c.quadraticCurveTo(bx + fw * 1.2, (by + tipY) / 2, bx + fw, by); c.closePath();
      }
      c.fill();
    }
  }
  c.restore();
}
let footY = 0, stageFadeAt = -1e9, stageBanner = '', stageSub = '', stageBoss = false;
let heroScrR = 0.5, lastDust = 0, wasAir = false, hurtFlash = -1e9, lastHitAt = 0, heroRun = 0, heroTs = 0, lastHx = 0, skillFx = [], camSm = null, camSy = null, shakeUntil = 0;
const mobPrev = new Map();
// 그린 무공 효과 — 모양마다 놓는 자리 · 크기 · 움직임
function drawFxImage(cx, im, f, a, ease, fade, x, y, Rpx, k, big) {
  const ar = im.height / im.width;
  cx.save(); cx.globalCompositeOperation = f.soft ? 'screen' : 'lighter'; cx.globalAlpha = Math.max(0, fade) * (f.soft || 1);
  if (f.shape === 'line') {
    const w = Rpx * (0.35 + 0.75 * ease), h = Math.max(70 * k, w * ar * 0.55) * big;
    cx.translate(x, y - 34 * k); cx.scale(f.face, 1); cx.drawImage(im, -w * 0.08, -h / 2, w * 1.08, h);
  } else if (f.shape === 'arc') {
    const w = Rpx * 1.15 * (0.75 + 0.25 * ease) * big, h = w * ar;
    cx.translate(x, y - 34 * k); cx.scale(f.face, 1); cx.rotate(-0.35 + ease * 0.5); cx.drawImage(im, -w * 0.25, -h / 2, w, h);
  } else if (f.shape === 'circle') {
    const w = Rpx * 2.2 * (0.4 + 0.6 * ease) * big, h = w * ar;
    cx.translate(x, y); cx.drawImage(im, -w / 2, -h * 0.78, w, h);   // 바닥 고리가 발 높이에(살짝 묻힘)
  } else if (f.shape === 'rain') {
    const n = 5, colW = 150 * k * big;
    for (let j = 0; j < n; j++) {
      const ph = Math.min(1, Math.max(0, (a * 1.6 - j * 0.12))); if (ph <= 0) continue;
      const sx = x + f.face * ((j + 0.6) / n) * Rpx, hh = colW * 1.7;
      cx.globalAlpha = Math.max(0, fade) * (ph < 0.85 ? 1 : (1 - ph) / 0.15);
      cx.drawImage(im, sx - colW / 2, y - hh * (0.25 + 0.75 * ph) + 6 * k, colW, hh);   // 끝은 땅에 꽂힌다
    }
  } else if (f.shape === 'buff') {
    const w = 230 * k * (0.8 + 0.3 * ease), h = w * ar;
    cx.globalAlpha = (1 - a) * 0.95; cx.drawImage(im, x - w / 2, y - h * 0.72, w, h);
  } else if (f.shape === 'hit') {
    const w = (f.crit ? 110 : 70) * k * (0.6 + 0.6 * ease);
    cx.translate(x, y); cx.rotate(f.rot || 0); cx.drawImage(im, -w / 2, -w / 2, w, w);
  }
  cx.restore();
}
function drawSkillFx(cx, f, a, [x, y], Rpx, k, col, tier) {
  const ease = 1 - Math.pow(1 - a, 3), fade = a < 0.7 ? 1 : (1 - a) / 0.3, big = 1 + tier * 0.12;
  const job = f.job || g.S.hero.job;
  // 발밑 진(2차 이상 무공 · 버프) — 납작하게 돌며 사라진다
  if ((tier >= 2 || f.shape === 'buff') && f.shape !== 'hit' && f.shape !== 'ring' && a < 0.85 && !f.noSeal) {
    const seal = oldImg(SEAL_ART[job]);
    if (seal) { const w = (110 + tier * 14) * k * (0.7 + 0.3 * ease), hx = f.hx ?? x, hy = f.hy ?? y; cx.save(); cx.globalAlpha = (1 - a / 0.85) * 0.8; cx.translate(hx, hy); cx.scale(1, 0.32); cx.rotate(a * 2.4); cx.drawImage(seal, -w / 2, -w / 2, w, w); cx.restore(); }
  }
  // 5차 궁극기 — 지금 게임의 큰 이펙트를 앞쪽에 크게(검비 · 화염 기둥 · 장풍 · 얼음 · 벼락)
  if (tier === 5 && f.shape !== 'hit' && f.shape !== 'buff') {
    const u = oldImg(ULT_ART[job]);
    if (u) { const w = Rpx * 1.3 * (0.6 + 0.4 * ease); cx.save(); cx.globalCompositeOperation = f.soft ? 'screen' : 'lighter'; cx.globalAlpha = Math.max(0, fade) * 0.95 * (f.soft || 1); cx.drawImage(u, x + f.face * Rpx * 0.45 - w / 2, y - w * 0.82, w, w); cx.restore(); }
  }
  // 처치 고리(흰 고리를 직업 빛깔로)
  if (f.shape === 'ring') { const r = tintImg('art/s2/fx/w-ring.webp', col); if (r) { const w = 90 * k * (0.4 + ease); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 1 - a; cx.translate(x, y - 2 * k); cx.scale(1, 0.4); cx.drawImage(r, -w / 2, -w / 2, w, w); cx.restore(); } return; }
  // 권사 버프는 금종(金鐘)이 씌워진다
  if (f.shape === 'buff' && BUFF_ART[job]) { const b = oldImg(BUFF_ART[job]); if (b) { const w = 120 * k, h = w * b.height / b.width; cx.save(); cx.globalAlpha = (1 - a) * 0.75; cx.drawImage(b, x - w / 2, y - h * (0.9 + 0.1 * ease), w, h); cx.restore(); } }
  const im = fxImg(job, f.shape);
  if (im) { drawFxImage(cx, im, f, a, ease, fade, x, y, Rpx, k, big); return; }
  cx.save(); cx.globalCompositeOperation = 'lighter';
  if (f.shape === 'line') {
    const len = Rpx * ease, h = (18 + tier * 6) * k;
    cx.translate(x, y - 34 * k); cx.scale(f.face, 1);
    const g2 = cx.createLinearGradient(0, 0, len, 0); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.2, col); g2.addColorStop(1, 'rgba(255,255,255,.95)');
    cx.globalAlpha = 0.9 * fade; cx.fillStyle = g2; cx.beginPath(); cx.moveTo(0, -h / 2); cx.lineTo(len, -h * 0.15); cx.lineTo(len + h, 0); cx.lineTo(len, h * 0.15); cx.lineTo(0, h / 2); cx.fill();
    cx.globalAlpha = 0.5 * fade; cx.fillStyle = '#fff'; cx.fillRect(0, -2 * k, len, 4 * k);
  } else if (f.shape === 'arc') {
    cx.translate(x, y - 34 * k); cx.scale(f.face, 1);
    for (let j = 0; j < 2; j++) {
      const rr = (Rpx * 0.55 + j * 18 * k) * (0.6 + 0.4 * ease), rot = (j ? 0.5 : -0.4) + ease * 0.6;
      cx.save(); cx.rotate(rot); cx.globalAlpha = 0.85 * fade;
      const g2 = cx.createRadialGradient(0, 0, rr * 0.5, 0, 0, rr); g2.addColorStop(0, 'rgba(255,255,255,0)'); g2.addColorStop(0.8, col); g2.addColorStop(1, 'rgba(255,255,255,0)');
      cx.fillStyle = g2; cx.beginPath(); cx.arc(0, 0, rr, -1.3, 1.3); cx.arc(rr * 0.15, 0, rr * 0.72, 1.2, -1.2, true); cx.fill(); cx.restore();
    }
  } else if (f.shape === 'circle') {
    cx.translate(x, y - 20 * k);
    const rr = Rpx * (0.3 + 0.7 * ease);
    cx.globalAlpha = 0.8 * fade; cx.strokeStyle = col; cx.lineWidth = (10 - 7 * a) * k * big; cx.beginPath(); cx.ellipse(0, 0, rr, rr * 0.38, 0, 0, 7); cx.stroke();
    const g2 = cx.createRadialGradient(0, -10 * k, 0, 0, -10 * k, rr * 0.6); g2.addColorStop(0, 'rgba(255,255,255,.9)'); g2.addColorStop(0.4, col); g2.addColorStop(1, 'rgba(0,0,0,0)');
    cx.globalAlpha = 0.6 * (1 - a); cx.fillStyle = g2; cx.beginPath(); cx.arc(0, -10 * k, rr * 0.6, 0, 7); cx.fill();
    for (let j = 0; j < 10; j++) { const an = j * 0.628 + a * 2; cx.globalAlpha = fade; cx.fillStyle = '#fff'; cx.fillRect(Math.cos(an) * rr, Math.sin(an) * rr * 0.38 - 4 * k, 4 * k, 4 * k); }
  } else if (f.shape === 'rain') {
    cx.translate(x, y);
    for (let j = 0; j < 14; j++) {
      const sx = f.face * ((j * 0.071 + 0.05) % 1) * Rpx, ph = ((a * 2.2 + j * 0.13) % 1), yy = -260 * k + ph * 260 * k;
      cx.globalAlpha = fade * 0.9; cx.strokeStyle = col; cx.lineWidth = 4 * k; cx.beginPath(); cx.moveTo(sx - 18 * k, yy - 46 * k); cx.lineTo(sx, yy); cx.stroke();
      if (ph > 0.85) { cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(sx, -6 * k, 9 * k * (1 - (ph - 0.85) * 6), 0, 7); cx.fill(); }
    }
  } else if (f.shape === 'buff') {
    cx.translate(x, y - 40 * k);
    cx.globalAlpha = (1 - a) * 0.9; cx.strokeStyle = col; cx.lineWidth = 4 * k;
    for (let j = 0; j < 3; j++) { cx.beginPath(); cx.arc(0, 0, (20 + j * 16 + ease * 30) * k, 0, 7); cx.stroke(); }
    for (let j = 0; j < 12; j++) { cx.fillStyle = col; cx.fillRect(Math.cos(j) * 30 * k, 40 * k - ease * 90 * k - (j % 4) * 10 * k, 3 * k, 10 * k); }
  }
  cx.restore();
}
// ── v628 무공 — 차수마다 빛깔 · 움직임 · 전직하면 더 세게(sk2) ──
// 시간(무공 차수 0~5): PRE 기 모음 → REL 본 움직임 → POST 여운. 무인 무공 자세와 같은 숫자 · 무공 그림 수명 = 셋의 합(높은 차수일수록 길다)
// 빛깔 = advPal(직업, 무공 차수): 0차 흰 쇠빛 · 1~3차 차수마다 다른 빛 · 4차 금빛 · 5차 직업마다 신빛. 맞는 자리(모양)는 그대로, 움직임만:
//   line   — 손에서 사거리 끝까지 달려가는 빛 머리(궁사는 화살) · 줄기를 따라 흐르는 불티 → 남는 칼금이 가늘어지며 사라짐(4차: 넓은 겹 줄기 + 금빛 베기 + 비스듬한 칼금 셋)
//   arc    — 초승달이 제 각도를 실제로 휘둘러 지나감 · 잔상 둘 · 지나간 호
//   circle — 무인을 도는 베기 초승달 + 땅을 따라 번지는 충격 고리 · 먼지 → 땅 금(5차: 큰 빛 반구 + 파편 + 물든 궁극 그림 · 그을음 · 불씨)
//   rain   — 하나씩 차례로 떨어진다(검객 검 · 창수 창 · 권사 주먹 · 궁사 화살 · 술사 벼락) · 땅에 불꽃 · 먼지 · 꽂힌 채 사라짐(화면을 덮는 빛 기둥 없음)
//   buff   — 몸을 조이는 고리가 몸에 닿으면 확 타오르고 글자가 오른다(4차: 금빛 불꽃 · 솟는 빛줄기)
// 맞는 숫자 · 번쩍 · 몹 움찔은 그림이 그 몹에 닿는 때(sk2HitMs) · 더하기 빛은 0.6 아래(화면이 하얗게 날지 않게)
// 무인 전직(0~5차): 크기 ×√ADV_S · 불티 +ADV_N · 속 빛 밝게. 그래픽 낮음 = 선 · 고리 하나씩(때는 같다) · 절전 = 안 그림
const SK2_PRE = [40, 60, 90, 130, 180, 240], SK2_REL = [260, 320, 420, 600, 560, 820], SK2_POST = [160, 200, 260, 320, 420, 600];
const SK2_SLASH = 'art/bfx/slash-gold.jpg', SK2_CRACK = 'art/jfx/crack.png', SK2_FIST = 'art/jfx/fist-gold.png', SK2_FLAME = 'art/jfx/gold-aura.png', SK2_RN = 8, SK2_RUNE = '氣力心剛武道金火';
const sk2Pics = new Map(), sk2Dots = new Map();   // 물들인 그림 판 · 둥근 빛 점(한 번만 굽는다)
let sk2Budget = 64, sk2Last = null, sk2CastN = 0, sk2Cur = null;   // 이 프레임 불티 수(겹쳐도 64) · 시험용(마지막 무공 · 쓴 수) · 지금 이벤트 묶음의 무공(맞는 때 맞추기)
function sk2Recol(im, key, col, keepA) {   // 빛깔은 col · 밝기는 그림 그대로(검은 바탕은 검게) — 3/4 크기로 한 번 굽는다
  const kk = `${key}|${col}`; let c = sk2Pics.get(kk);
  if (c !== undefined) return c;
  try {
    c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.width * 0.75)); c.height = Math.max(1, Math.round(im.height * 0.75));
    const x = c.getContext('2d'); x.fillStyle = col; x.fillRect(0, 0, c.width, c.height);
    x.globalCompositeOperation = 'luminosity'; x.drawImage(im, 0, 0, c.width, c.height);   // 섞기를 모르는 브라우저면 그림 그대로
    if (keepA) { x.globalCompositeOperation = 'destination-in'; x.drawImage(im, 0, 0, c.width, c.height); }   // 투명 바탕 그림(진 · 금종 · 주먹)은 모양대로
  } catch { c = null; }
  if (sk2Pics.size >= 48) sk2Pics.clear();
  sk2Pics.set(kk, c); return c;
}
function sk2Mask(path, col) {   // 투명 바탕 그림을 한 빛깔 그림자로(땅 금 · 그을음)
  const im = oldImg(path); if (!im) return null;
  return auSp(`mk|${path}|${col}`, im.width >> 1, im.height >> 1, (x, w, h) => { x.drawImage(im, 0, 0, w, h); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, w, h); return true; });
}
function sk2Dot(col) {   // 둥근 빛 한 점(가운데 col → 둘레 투명)
  let c = sk2Dots.get(col); if (c) return c;
  c = document.createElement('canvas'); c.width = c.height = 64;
  const x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, col); gr.addColorStop(0.3, hexAlpha(col, 0.6)); gr.addColorStop(1, hexAlpha(col, 0)); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
  if (sk2Dots.size >= 48) sk2Dots.clear();
  sk2Dots.set(col, c); return c;
}
const sk2Rune = (ch, col) => auSp(`rn|${ch}|${col}`, 40, 40, (x) => { x.font = '900 27px serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.shadowColor = col; x.shadowBlur = 9; x.fillStyle = col; x.fillText(ch, 20, 21); x.shadowBlur = 0; x.globalAlpha = 0.75; x.fillStyle = '#ffffff'; x.fillText(ch, 20, 21); return true; });
const sk2Pal = (sk) => advPal(sk?.id ? sk.id.split('_')[0] : g.S.hero.job, sk?.tier || 0);
const sk2Col = (id) => { const sk = skillById(id); return sk ? sk2Pal(sk).c : '#ffe9a8'; };
const sk2Life = (f) => { const n = skillById(f.id)?.tier || 0; return SK2_PRE[n] + SK2_REL[n] + SK2_POST[n] + sk2VarMs(f.vr, n); };
// v632 변형이 더 그리는 때(ms) — 엔진에서 뒤에 오는 연타(spin 0.3초 × 3 · wave 0.7초)와 맞춘다 · back · twin은 두 번째 지나감
const sk2VarMs = (vr, n) => (vr === 'spin' ? 900 : vr === 'wave' ? 700 : vr === 'back' || vr === 'twin' ? Math.round(SK2_REL[n] * 0.5) : vr === 'calm' ? SK2_POST[n] : 0);
const sk2E = (u) => 1 - (1 - u) * (1 - u);
const sk2RainX = (j, seed) => 0.12 + 0.9 * j / (SK2_RN - 1) + ((((seed * 7 + j * 13) % 9) - 4) * 0.008);   // 떨어지는 자리(사거리 몫) — 가까운 데서 먼 데로
const sk2RainFall = (job) => (job === 'mage' ? 70 : 170);
// 전직 불티 — 한 점에서 위 · 옆으로 튀며 꼬리를 남긴다(한 번에 긋는다)
function sk2Sparks(cx, n, x, y, spread, up, a, seed, col, k) {
  n = Math.min(n, sk2Budget); if (n <= 0 || a >= 1 || a < 0) return; sk2Budget -= n;
  const e = 1 - (1 - a) * (1 - a), tl = 9 * k * (1 - a);
  cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = (1 - a) * 0.6; cx.strokeStyle = col; cx.lineWidth = 1.7 * k; cx.lineCap = 'round'; cx.beginPath();
  for (let j = 0; j < n; j++) {
    const h1 = ((seed * 37 + j * 101) % 211) / 211, h2 = ((seed * 53 + j * 67 + 11) % 197) / 197;
    const an = -Math.PI / 2 + (h1 - 0.5) * 2.9, d = spread * (0.3 + 0.7 * h2) * e, dx = Math.cos(an), dy = Math.sin(an) * up;
    const px = x + dx * d, py = y + dy * d + a * a * 26 * k;   // 끝에는 조금 떨어지며 사라진다
    cx.moveTo(px, py); cx.lineTo(px - dx * tl, py - dy * tl);
  }
  cx.stroke(); cx.restore();
}
// 떨어지는 것 하나 — 끝이 (0,0) · 몸은 −y 쪽(먼저 돌려 놓고 부른다) · s: 크기
function sk2Proj(cx, job, p, s) {
  if (job === 'spear') {
    cx.fillStyle = '#5b3d22'; cx.fillRect(-1.3 * s, -68 * s, 2.6 * s, 54 * s);   // 자루
    cx.fillStyle = '#c0392b'; cx.beginPath(); cx.arc(0, -17 * s, 3.2 * s, 0, 7); cx.fill();   // 술
    cx.fillStyle = p.c2; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(4.4 * s, -9 * s); cx.lineTo(0, -17 * s); cx.lineTo(-4.4 * s, -9 * s); cx.closePath(); cx.fill();   // 창날
    cx.strokeStyle = p.c; cx.lineWidth = 1.2 * s; cx.stroke();
  } else if (job === 'bow') {
    cx.strokeStyle = '#8b6a3a'; cx.lineWidth = 2.2 * s; cx.beginPath(); cx.moveTo(0, -6 * s); cx.lineTo(0, -46 * s); cx.stroke();   // 살대
    cx.fillStyle = p.c2; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(3.8 * s, -9 * s); cx.lineTo(-3.8 * s, -9 * s); cx.closePath(); cx.fill();   // 촉
    cx.fillStyle = p.c; cx.beginPath(); cx.moveTo(0, -38 * s); cx.lineTo(4.2 * s, -49 * s); cx.lineTo(0, -45 * s); cx.lineTo(-4.2 * s, -49 * s); cx.closePath(); cx.fill();   // 깃
  } else {   // 검(검객 · 기본)
    cx.fillStyle = p.c2; cx.beginPath(); cx.moveTo(0, 0); cx.lineTo(3.4 * s, -9 * s); cx.lineTo(3 * s, -40 * s); cx.lineTo(-3 * s, -40 * s); cx.lineTo(-3.4 * s, -9 * s); cx.closePath(); cx.fill();
    cx.fillStyle = p.c; cx.fillRect(-0.7 * s, -37 * s, 1.4 * s, 28 * s);   // 피 홈
    cx.fillRect(-9 * s, -43.4 * s, 18 * s, 3.4 * s);   // 코등이
    cx.fillStyle = '#2b2118'; cx.fillRect(-1.8 * s, -56 * s, 3.6 * s, 13 * s);   // 손잡이
  }
}
// 무공을 쓴 순간(frame 'cast') — 맞는 때를 맞추려 기억 · 위에서 넣은 땅 충격 고리를 그 차수 빛깔 · 터지는 때(PRE 끝)로
function sk2Cast(e, t) {
  const sk = skillById(e[2]); if (!sk) return;
  sk2CastN++;
  sk2Cur = { tier: sk.tier, shape: e[6], x: e[4], R: e[7] || 2000, hits: sk.hits || 1, job: sk.id.split('_')[0], seed: Math.floor(t) % 997 };
  if (e[8] === 'focus') { sk2Cur.x = e[9] - e[3] * SK2_FOC * 0.57; sk2Cur.R = SK2_FOC; }   // v632 한 점에 모음 — 표적 둘레 1.2m에 떨어진다
  const q = shocks[shocks.length - 1];
  if (q && q.at === t + 60 && q.col === sk.col) { q.col = sk2Pal(sk).glow; q.at = t + SK2_PRE[sk.tier]; }
}
// 무공 한 대가 몹 m에 닿는 때(쓴 때부터 ms) — 빛 머리 · 휘두름 · 고리 · 떨어진 것이 그 몹 자리에 닿는 순간 · h: 연타 번호
const sk2HitLog = [];   // 시험용 — 마지막 무공 타격들 { ms, tier, shape }
function sk2HitMs(m, h) {
  const c = sk2Cur; if (!c) return h * 70 + 90;
  const n = c.tier, pre = SK2_PRE[n], rel = SK2_REL[n], d = Math.min(1, Math.abs(m.x - c.x) / Math.max(1, c.R)), gap = rel * 0.4 / Math.max(1, c.hits);
  let at = pre + h * gap;
  if (c.shape === 'line') at += rel * 0.55 * (1 - Math.sqrt(Math.max(0, 1 - d / 1.1)));
  else if (c.shape === 'arc') at += rel * 0.24;
  else if (c.shape === 'circle') at += rel * 0.75 * (1 - Math.sqrt(Math.max(0, 1 - Math.max(0, d - 0.15) / 0.95)));
  else if (c.shape === 'rain') { let j = 0; for (let i = 1; i < SK2_RN; i++) if (Math.abs(sk2RainX(i, c.seed) - d) < Math.abs(sk2RainX(j, c.seed) - d)) j = i; const stg = rel * 0.55 / (SK2_RN - 1); at = pre + j * stg + sk2RainFall(c.job) + h * Math.max(60, stg); }
  at = Math.round(at); sk2HitLog.push({ ms: at, tier: n, shape: c.shape }); if (sk2HitLog.length > 16) sk2HitLog.shift();
  return at;
}
// 기 모음(PRE) — 손에 빛이 모이고 둘레에서 알갱이가 빨려 든다
function sk2Gather(cx, x, y, k, B, q, p, n, face, seed) {
  const hx = x + face * 14 * k, hy = y - 46 * k, w = (14 + (24 + 4 * n) * q) * k * B, d = sk2Dot(p.c2), m = 4 + n;
  cx.save(); cx.globalCompositeOperation = 'lighter';
  cx.globalAlpha = 0.55 * q; cx.drawImage(sk2Dot(p.glow), hx - w / 2, hy - w / 2, w, w);
  for (let j = 0; j < m; j++) { const an = j * 2.399 + seed, r = (50 - 44 * q) * k * B, s = 4.5 * k; cx.globalAlpha = 0.75 * Math.min(1, q * 2); cx.drawImage(d, hx + Math.cos(an) * r - s, hy + Math.sin(an) * r * 0.7 - s, s * 2, s * 2); }
  cx.restore();
}
// 발밑 진(2차 이상 · 버프) — 기 모을 때 피어나 돌고, 여운에서 사라진다
function sk2Seal(cx, T, x, y, k, n, p, job, Bv) {
  const s0 = oldImg(SEAL_ART[job]); if (!s0) return;
  const a = T.ms < T.pre ? T.ms / T.pre : T.r < 1 ? 1 : 1 - T.o; if (a <= 0) return;
  const seal = sk2Recol(s0, SEAL_ART[job], p.c, true) || s0, w = (100 + n * 14) * k * Bv * (0.75 + 0.25 * Math.min(1, T.ms / (T.pre + 150)));
  cx.save(); cx.globalAlpha = 0.65 * a; cx.translate(x, y); cx.scale(1, 0.3); cx.rotate(T.ms * 0.004); cx.drawImage(seal, -w / 2, -w / 2, w, w); cx.restore();
}
// line — 달려가는 빛 머리 → 남는 칼금
function sk2Line(cx, T, x, y, Rpx, k, n, p, pic, adv, B, Bv, face, seed, job) {
  const L = Rpx * 1.1, r = T.r, o = T.o; if (r < 0 || o >= 1) return;
  cx.save(); cx.translate(x + face * 8 * k, y - 34 * k); cx.scale(face, 1); cx.globalCompositeOperation = 'lighter';
  if (r < 1) {
    const u = r < 0.55 ? sk2E(r / 0.55) : 1, xf = L * u, thin = r < 0.55 ? 1 : 1 - 0.6 * (r - 0.55) / 0.45, h = (n >= 4 ? 70 : 36) * k * Bv * thin;
    if (pic && xf > 2) {
      if (n >= 4) { cx.globalAlpha = 0.22; cx.drawImage(pic, -xf * 0.04, -h * 0.85, xf * 1.04, h * 1.7); }   // 겹친 넓은 줄기(4차)
      cx.globalAlpha = 0.55; cx.drawImage(pic, -xf * 0.04, -h / 2, xf * 1.04, h);
    }
    const th = (1.3 + 0.4 * adv + (n >= 4 ? 1.5 : 0)) * k * thin;   // 속 빛 — 전직할수록 굵고 밝게
    cx.globalAlpha = Math.min(0.85, 0.5 + 0.07 * adv); cx.fillStyle = p.c2; cx.fillRect(0, -th / 2, xf, th);
    const d = sk2Dot(p.c2), m = 5 + (adv >> 1);   // 줄기를 따라 흐르는 불티
    for (let j = 0; j < m; j++) { const ph = (r * 2.4 + j / m) % 1, s2 = (3 + (j % 2) * 2) * k; cx.globalAlpha = 0.5 * (1 - ph * 0.5); cx.drawImage(d, ph * xf - s2, (((j * 37) % 7) - 3) * k - s2, s2 * 2, s2 * 2); }
    if (r < 0.62) {   // 달려가는 빛 머리(궁사는 화살)
      const w = (26 + 5 * adv + (n >= 4 ? 18 : 0)) * k; cx.globalAlpha = 0.6; cx.drawImage(sk2Dot(p.glow), xf - w / 2, -w / 2, w, w); cx.globalAlpha = 0.5; cx.drawImage(sk2Dot('#ffffff'), xf - w / 4, -w / 4, w / 2, w / 2);
      if (job === 'bow') { cx.save(); cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.translate(xf, 0); cx.rotate(-Math.PI / 2); sk2Proj(cx, 'bow', p, k * Bv * 1.15); cx.restore(); }
    }
    if (n >= 4 && r > 0.35 && r < 0.9) { const sl = oldImg(SK2_SLASH); if (sl) { const q = (r - 0.35) / 0.55, w = Rpx * 0.9 * Bv; cx.save(); cx.globalAlpha = 0.6 * Math.sin(q * Math.PI); cx.translate(L * 0.55, 0); cx.rotate(-0.3 + q * 0.4); cx.drawImage(sl, -w / 2, -w / 2, w, w); cx.restore(); } }   // 4차 금빛 베기
    if (r > 0.45) sk2Sparks(cx, ADV_N[adv], L, 0, 70 * k * B, 1, (r - 0.45) / 0.55, seed, p.c2, k);   // 끝에 닿을 때 전직 불티
  } else {   // 여운 — 칼금이 가늘어지며 사라진다(4차는 비스듬한 칼금 셋 더)
    const fo = 1 - o, th = (1.6 + (n >= 4 ? 1.4 : 0)) * k * fo;
    cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 0.45 * fo; cx.fillStyle = p.c; cx.fillRect(0, -th * 1.4, L, th * 2.8);
    cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.6 * fo; cx.fillStyle = p.c2; cx.fillRect(0, -th / 2, L, th);
    if (n >= 2) { const d = sk2Dot(p.c2); for (let j = 0; j < 5; j++) { const s2 = (3 - 2 * o) * k; cx.globalAlpha = 0.5 * fo; cx.drawImage(d, L * (0.15 + 0.17 * j) - s2, -o * (10 + 6 * (j % 3)) * k - s2, s2 * 2, s2 * 2); } }   // 불씨가 오른다
    if (n >= 4) { cx.strokeStyle = p.c2; cx.lineCap = 'round'; cx.lineWidth = (1 + 1.4 * fo) * k; cx.globalAlpha = 0.7 * fo; cx.beginPath();
      for (let j = 0; j < 3; j++) { const hh = ((seed * 7 + j * 31) % 100) / 100, tl = (hh - 0.5) * 26 * k; cx.moveTo(L * (0.16 + 0.1 * j), (j - 1) * 10 * k - tl); cx.lineTo(L * (0.8 + 0.2 * hh), (j - 1) * 7 * k + tl); }
      cx.stroke(); }
  }
  cx.restore();
}
// arc — 초승달이 위 뒤에서 앞 아래로 실제로 휘둘러 지나간다 · 잔상 둘
function sk2Arc(cx, T, x, y, Rpx, k, n, p, pic, adv, B, face, seed) {
  const r = T.r, o = T.o; if (r < 0 || o >= 1) return;
  const rr = Rpx * 0.6 * B, a0 = -1.25, a1 = 0.95;
  cx.save(); cx.translate(x, y - 34 * k); cx.scale(face, 1); cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
  if (r < 1) {
    const s = sk2E(Math.min(1, r / 0.7)), ang = a0 + (a1 - a0) * s, fa = r < 0.7 ? 1 : 1 - (r - 0.7) / 0.3;
    cx.globalAlpha = 0.4 * fa; cx.strokeStyle = p.glow; cx.lineWidth = 8 * k * B; cx.beginPath(); cx.arc(0, 0, rr, Math.max(a0, ang - 1.3), ang); cx.stroke();
    cx.globalAlpha = Math.min(0.85, 0.6 + 0.05 * adv) * fa; cx.strokeStyle = p.c2; cx.lineWidth = (2 + 0.3 * adv) * k; cx.stroke();
    if (pic) { const w = Rpx * 0.85 * B, h = w * pic.height / pic.width; for (let j = 2; j >= 0; j--) { cx.save(); cx.rotate(ang - j * 0.3); cx.globalAlpha = (j ? 0.26 / j : 0.6) * fa; cx.drawImage(pic, rr - w * 0.42, -h / 2, w * 0.84, h); cx.restore(); } }
    if (r > 0.2) sk2Sparks(cx, ADV_N[adv], Math.cos(ang) * rr, Math.sin(ang) * rr, 60 * k * B, 1, Math.min(1, (r - 0.2) / 0.8), seed, p.c2, k);
  } else { const fo = 1 - o; cx.globalAlpha = 0.5 * fo; cx.strokeStyle = p.c2; cx.lineWidth = 2 * k * fo; cx.beginPath(); cx.arc(0, 0, rr, a0 + 0.3, a1); cx.stroke(); }   // 여운 — 휘두른 호가 가늘어지며
  cx.restore();
}
// circle — 무인을 도는 베기 초승달 + 땅 충격 고리 · 먼지 → 땅 금(5차: 빛 반구 · 파편 · 궁극 그림 · 그을음 · 불씨)
function sk2Circle(cx, T, x, y, Rpx, k, n, p, pic, adv, B, Bv, face, seed, job) {
  const r = T.r, o = T.o; if (r < 0 || o >= 1) return;
  const big = n >= 5, du = sk2Dot('#d8cbb0');
  cx.save(); cx.lineCap = 'round';
  if (r < 1) {
    const e = sk2E(Math.min(1, r / 0.75)), R = Rpx * (0.15 + 0.95 * e) * Bv, fr = 1 - r;
    if (big) {   // 빛 반구 — 무인을 덮으며 커진다(가장자리 밝게 · 안은 옅게) + 물든 궁극 그림(옅게)
      const Rd = Rpx * 1.05 * Bv * sk2E(Math.min(1, r / 0.6)), da = r < 0.6 ? 1 : 1 - (r - 0.6) / 0.4;
      cx.globalAlpha = 0.16 * da; cx.fillStyle = p.c; cx.beginPath(); cx.ellipse(x, y, Rd, Rd * 0.78, 0, Math.PI, Math.PI * 2); cx.fill();
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.3 * da; cx.strokeStyle = p.glow; cx.lineWidth = 9 * k; cx.stroke(); cx.globalAlpha = 0.55 * da; cx.strokeStyle = p.c2; cx.lineWidth = 2.4 * k; cx.stroke();
      const u0 = oldImg(ULT_ART[job]); if (u0) { const u = sk2Recol(u0, ULT_ART[job], p.c) || u0, w = Rd * 0.95; cx.globalAlpha = 0.42 * da; cx.drawImage(u, x - w / 2, y - w * 0.92, w, w); }
      cx.globalCompositeOperation = 'source-over';
    }
    // 땅 충격 고리(빛깔 몸 + 빛)
    cx.globalAlpha = 0.55 * fr; cx.strokeStyle = p.c; cx.lineWidth = (2 + 6 * fr) * k; cx.beginPath(); cx.ellipse(x, y, R, R * 0.27, 0, 0, 7); cx.stroke();
    cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5 * fr; cx.strokeStyle = p.c2; cx.lineWidth = 1.6 * k; cx.stroke();
    if (pic && r < 0.55) { const w = R * 2.1, h = w * pic.height / pic.width; cx.globalAlpha = 0.32 * (1 - r / 0.55); cx.drawImage(pic, x - w / 2, y - h * 0.78, w, h); }   // 땅 터짐 그림은 옅게 잠깐
    // 무인을 도는 베기 초승달 셋(5차 넷)
    const spin = face * sk2E(r) * Math.PI * (big ? 3.2 : 2.6), rx = Rpx * (big ? 0.6 : 0.5) * Bv * (0.65 + 0.35 * e), ry = rx * 0.34, yc = y - 30 * k, m = big ? 4 : 3, wa = 0.55 + 0.25 * fr;
    for (let j = 0; j < m; j++) { const th = seed + j * Math.PI * 2 / m + spin, a0 = face > 0 ? th - wa : th, a1 = face > 0 ? th : th + wa;
      cx.globalAlpha = 0.3 * fr + 0.1; cx.strokeStyle = p.glow; cx.lineWidth = 7 * k * Bv; cx.beginPath(); cx.ellipse(x, yc, rx, ry, 0, a0, a1); cx.stroke();
      cx.globalAlpha = Math.min(0.85, 0.55 * fr + 0.15 + 0.04 * adv); cx.strokeStyle = p.c2; cx.lineWidth = (2 + 0.3 * adv) * k; cx.stroke(); }
    if (big) {   // 파편 — 가운데서 사방으로 튀어 떨어진다
      const q = Math.min(1, r * 1.3); cx.globalCompositeOperation = 'source-over';
      for (let j = 0; j < 14; j++) { const h1 = ((seed * 31 + j * 57) % 101) / 101, h2 = ((seed * 17 + j * 43) % 89) / 89, dir = j % 2 ? 1 : -1, px = x + dir * (0.2 + 0.8 * h1) * Rpx * q, py = y - ((1.6 + 2.2 * h2) * q - 3.2 * q * q) * 60 * k, s2 = (2.4 + 3 * h2) * k;
        if (py > y + 2) continue; cx.globalAlpha = 0.9 * (1 - q * 0.6); cx.fillStyle = j % 3 ? '#3a2e24' : p.c; cx.fillRect(px - s2, py - s2, s2 * 2, s2 * 1.6); }
    }
    cx.globalCompositeOperation = 'source-over';   // 먼지 — 고리 가장자리에서 피어오른다
    for (let j = 0; j < 8; j++) { const an = j * 0.785 + seed, s2 = (10 + 14 * e) * k; cx.globalAlpha = 0.3 * fr; cx.drawImage(du, x + Math.cos(an) * R - s2, y + Math.sin(an) * R * 0.27 - s2 * 0.9 - e * 6 * k, s2 * 2, s2 * 1.2); }
    if (r > 0.15) sk2Sparks(cx, ADV_N[adv], x, y - 18 * k, Rpx * 0.55 * B, 0.7, Math.min(1, (r - 0.15) / 0.85), seed, p.c2, k);
  } else {   // 여운 — 땅 금 · (5차) 그을음 · 불씨 · 가라앉는 먼지
    const fo = 1 - o, w = Rpx * (big ? 1.5 : 1.0) * Bv, dk = sk2Mask(SK2_CRACK, '#1e140c'), gl = sk2Mask(SK2_CRACK, p.glow);
    if (big) { cx.globalAlpha = 0.3 * fo; cx.drawImage(sk2Dot('#1a120c'), x - w * 0.55, y - w * 0.09, w * 1.1, w * 0.18); }
    if (dk) { cx.globalAlpha = 0.55 * fo; cx.drawImage(dk, x - w / 2, y - w * 0.13, w, w * 0.26); }
    if (gl) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.4 * fo * fo; cx.drawImage(gl, x - w / 2, y - w * 0.13, w, w * 0.26); cx.globalCompositeOperation = 'source-over'; }
    for (let j = 0; j < 6; j++) { const an = j * 1.05 + seed, s2 = (22 - 6 * o) * k; cx.globalAlpha = 0.18 * fo; cx.drawImage(du, x + Math.cos(an) * w * 0.48 - s2, y + Math.sin(an) * w * 0.13 - s2 * 0.6 + o * 5 * k, s2 * 2, s2 * 1.1); }
    if (big) { const d = sk2Dot(p.c2); cx.globalCompositeOperation = 'lighter'; for (let j = 0; j < 8; j++) { const hh = ((seed * 13 + j * 29) % 97) / 97, ph = (o * 1.4 + hh) % 1, s2 = (4.5 - 3 * ph) * k; cx.globalAlpha = 0.55 * fo * (1 - ph); cx.drawImage(d, x + (hh - 0.5) * w * 0.9 - s2, y - ph * 80 * k - s2, s2 * 2, s2 * 2); } }
  }
  cx.restore();
}
// rain — 하나씩 차례로 떨어져 땅에 꽂힌다(직업마다 다른 것) · 땅에 불꽃 · 먼지 · 꽂힌 채 사라짐
function sk2Rain(cx, T, x, y, Rpx, k, n, p, adv, B, face, seed, job) {
  const ms = T.ms - T.pre; if (ms < 0 || T.o >= 1) return;
  const stg = T.rel * 0.55 / (SK2_RN - 1), fall = sk2RainFall(job), s = k * B, fo = ms > T.rel ? Math.max(0, 1 - (ms - T.rel) / T.post) : 1, du = sk2Dot('#d8cbb0');
  const fist = job === 'fist' ? oldImg(SK2_FIST) : null, fp = fist && (sk2Recol(fist, SK2_FIST, p.c, true) || fist), bolt = job === 'mage' ? tintImg('art/s2/fx/w-bolt.webp', p.c) : null;
  const vx = face * 70 * k, vy = 320 * k, ang = Math.atan2(-vx, vy);   // 비스듬히 앞으로(끝이 아래 앞)
  cx.save(); cx.lineCap = 'round';
  for (let j = 0; j < SK2_RN; j++) {
    const lx = x + face * Rpx * sk2RainX(j, seed), q = (ms - j * stg) / fall; if (q < 0) continue;
    if (q < 1) {   // 떨어지는 중(점점 빠르게)
      if (job === 'mage') { if (bolt) { const hh = vy * 1.15 * Math.min(1, q * 1.6), ww = 40 * s; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.6; cx.drawImage(bolt, lx - ww / 2, y - hh, ww, hh); } continue; }
      const e = q * q, px = lx - vx * (1 - e), py = y - vy * (1 - e);
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.45; cx.strokeStyle = p.glow; cx.lineWidth = 5 * s; cx.beginPath(); cx.moveTo(px, py); cx.lineTo(px - vx * 0.22, py - vy * 0.22); cx.stroke();   // 꼬리
      cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1;
      if (fp) { const w = 38 * s, h = w * fp.height / fp.width; cx.drawImage(fp, px - w / 2, py - h, w, h); }
      else { cx.save(); cx.translate(px, py); cx.rotate(ang); sk2Proj(cx, job, p, s); cx.restore(); }
    } else {   // 닿음 — 불꽃 · 땅 고리 · 먼지(0.18초) → 꽂힌 채 / 그을음으로 남았다 사라진다
      const age = ms - j * stg - fall, iq = age / 180;
      if (iq < 1) {
        cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.6 * (1 - iq); cx.strokeStyle = p.c2; cx.lineWidth = 1.8 * k; cx.beginPath();
        for (let i = 0; i < 6; i++) { const an = -Math.PI / 2 + (i - 2.5) * 0.42, r0 = (4 + 10 * iq) * s, r1 = (12 + 26 * iq) * s; cx.moveTo(lx + Math.cos(an) * r0, y + Math.sin(an) * r0); cx.lineTo(lx + Math.cos(an) * r1, y + Math.sin(an) * r1); }
        cx.stroke();
        cx.globalAlpha = 0.5 * (1 - iq); cx.strokeStyle = p.glow; cx.lineWidth = 2 * k; cx.beginPath(); cx.ellipse(lx, y, (8 + 30 * iq) * s, (8 + 30 * iq) * s * 0.3, 0, 0, 7); cx.stroke();
        cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 0.3 * (1 - iq); const s2 = (12 + 18 * iq) * s; cx.drawImage(du, lx - s2, y - s2 * 0.9, s2 * 2, s2 * 1.1);
        if (j === SK2_RN - 1) sk2Sparks(cx, ADV_N[adv], lx, y, 60 * k * B, 1, iq, seed, p.c2, k);
      }
      cx.globalCompositeOperation = 'source-over';
      if (job === 'fist' || job === 'mage') { cx.globalAlpha = 0.32 * fo; cx.drawImage(sk2Dot('#1a120c'), lx - 18 * s, y - 4 * s, 36 * s, 9 * s); }   // 그을음
      else if (fo > 0) { cx.globalAlpha = fo; cx.save(); cx.translate(lx, y + 9 * s); cx.rotate(ang); sk2Proj(cx, job, p, s); cx.restore(); }   // 꽂힌 채
    }
  }
  cx.restore();
}
// buff — 몸을 조이는 고리 → 몸에 닿으면 확 타오른다 · 오르는 글자(4차: 금빛 불꽃 · 솟는 빛줄기)
// v797 시각에서 씨앗 — 「| 0」은 32비트로 잘라 25일마다 음수가 된다(글자표의 없는 자리를 읽어 버프 무공에 「undefined」가 떠올랐다)
const seedOf = (at) => ((Math.floor(at) % 997) + 997) % 997;
const runeAt = (seed, j) => SK2_RUNE[(((seed + j * 3) % SK2_RUNE.length) + SK2_RUNE.length) % SK2_RUNE.length];
function sk2Buff(cx, T, x, y, k, n, p, pic, adv, B, seed) {
  const r = T.r, o = T.o; if (o >= 1) return;
  const strong = n >= 4, pre = T.ms < T.pre;
  cx.save(); cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round';
  const cq = pre ? 0 : Math.min(1, r / 0.4), R = (92 - 80 * sk2E(cq)) * k * B, ra = pre ? T.ms / T.pre : 1;
  if (cq < 1) {   // 조여 드는 고리(땅 · 몸 둘레)
    cx.globalAlpha = 0.6 * ra; cx.strokeStyle = p.c2; cx.lineWidth = (2 + 3 * cq) * k; cx.beginPath(); cx.ellipse(x, y, R, R * 0.3, 0, 0, 7); cx.stroke();
    cx.globalAlpha = 0.45 * ra; cx.strokeStyle = p.glow; cx.beginPath(); cx.arc(x, y - 46 * k, R * 0.72, 0, 7); cx.stroke();
  }
  if (!pre && r >= 0.4) {   // 몸 불꽃 — 고리가 닿는 순간
    const q = r < 1 ? (r - 0.4) / 0.6 : 1, fl = r < 1 ? Math.sin(Math.min(1, q * 1.7) * Math.PI / 2) * (1 - 0.45 * q) : (1 - o) * 0.55, w = (strong ? 150 : 104) * k * B * (0.8 + 0.3 * q);
    cx.globalAlpha = 0.55 * fl; cx.drawImage(sk2Dot(p.glow), x - w / 2, y - 46 * k - w / 2, w, w);
    if (pic && r < 1) { const pw = 200 * k * B, ph = pw * pic.height / pic.width; cx.globalAlpha = 0.4 * (1 - q); cx.drawImage(pic, x - pw / 2, y - ph * 0.72, pw, ph); }
    if (strong && r < 1) {
      const fm = oldImg(SK2_FLAME); if (fm) { const hh = 150 * k * B * (0.9 + 0.15 * q), ww = hh * fm.width / fm.height; cx.globalAlpha = 0.5 * fl; cx.drawImage(fm, x - ww / 2, y - hh * 0.95, ww, hh); }
      cx.strokeStyle = p.c2; cx.lineWidth = 2 * k; cx.globalAlpha = 0.6 * (1 - q); cx.beginPath();
      for (let j = 0; j < 8; j++) { const ox = (((j * 37) % 17) - 8) * 4.4 * k, yy = y - q * (60 + (j % 3) * 22) * k; cx.moveTo(x + ox, yy); cx.lineTo(x + ox, yy - 30 * k); }
      cx.stroke();
    }
    if (r < 1 && r > 0.45) sk2Sparks(cx, ADV_N[adv], x, y - 40 * k, 55 * k * B, 1.3, (r - 0.45) / 0.55, seed, p.c2, k);
  }
  if (!pre) {   // 오르는 글자
    const m = strong ? 6 : 4; cx.globalCompositeOperation = 'source-over';
    for (let j = 0; j < m; j++) { const t0 = j * 0.09, q = (r - 0.3 - t0) / 0.9; if (q <= 0 || q >= 1) continue; const g2 = sk2Rune(runeAt(seed, j), p.c), sz = 15 * k * B; if (!g2) continue; cx.globalAlpha = Math.sin(q * Math.PI) * 0.9; cx.drawImage(g2, x + (((j * 29) % 5) - 2) * 13 * k - sz / 2, y - 18 * k - q * 96 * k - sz / 2, sz, sz); }
  }
  cx.restore();
}
// 그래픽 낮음 — 선 하나 · 고리 하나(움직임 · 때는 같다)
function sk2Low(cx, sh, T, x, y, Rpx, k, p, face) {
  const r = T.r; if (r < 0 || r >= 1) return;
  cx.save(); cx.globalAlpha = 0.85 * (1 - r * 0.6); cx.strokeStyle = p.c; cx.fillStyle = p.c; cx.lineWidth = 3 * k;
  if (sh === 'line') { const xf = Rpx * 1.1 * (r < 0.55 ? sk2E(r / 0.55) : 1); cx.fillRect(face > 0 ? x : x - xf, y - 35.5 * k, xf, 3 * k); }
  else if (sh === 'arc') { const a1 = -1.25 + 2.2 * sk2E(Math.min(1, r / 0.7)); cx.beginPath(); cx.arc(x, y - 34 * k, Rpx * 0.6, face > 0 ? -1.25 : Math.PI - a1, face > 0 ? a1 : Math.PI + 1.25); cx.stroke(); }
  else if (sh === 'circle') { const R = Rpx * (0.15 + 0.95 * sk2E(Math.min(1, r / 0.75))); cx.beginPath(); cx.ellipse(x, y, R, R * 0.27, 0, 0, 7); cx.stroke(); }
  else if (sh === 'rain') { const stg = T.rel * 0.55 / (SK2_RN - 1), ms = T.ms - T.pre; cx.beginPath(); for (let j = 0; j < SK2_RN; j += 2) { const q = Math.min(1, (ms - j * stg) / 170); if (q <= 0) continue; const lx = x + face * Rpx * (0.12 + 0.9 * j / (SK2_RN - 1)); cx.moveTo(lx, y - 320 * k * (1 - q * q) - 30 * k); cx.lineTo(lx, y - 320 * k * (1 - q * q)); } cx.stroke(); }
  else { const R = (92 - 80 * sk2E(Math.min(1, Math.max(0, r) / 0.4))) * k; cx.beginPath(); cx.ellipse(x, y, R, R * 0.3, 0, 0, 7); cx.stroke(); }
  cx.restore();
}
// v851 지금 쓰는 무공의 그림을 미리 — 그림은 처음 그리는 순간에야 받기 시작해서, 처음 들어온 날의 첫 시전과 새로 배운 무공의 첫 시전은 그림이 빠진 채 지나갔다
//   (5차 궁극기는 장면 그림 · 진 · 큰 그림을 합쳐 300KB쯤이라 첫 한 방이 통째로 비었다). 무공 구성이나 두목이 바뀔 때 한 번만 셈하고, 0.15초에 하나씩 받는다
let warmKey = '';
function warmList(J, ids, pats) {
  const L = new Set();
  for (const s of ids.map(skillById)) { if (!s || s.kind === 'passive') continue;
    const buff = s.kind === 'buff'; L.add(`art/s2/fx/${J}_hit.webp`); L.add(`art/s2/fx/${J}_${buff ? 'buff' : s.shape}.webp`);
    if (buff || s.tier >= 2) L.add(SEAL_ART[J]); if (buff) { L.add(SK2_FLAME); if (BUFF_ART[J]) L.add(BUFF_ART[J]); }
    if (s.shape === 'circle') L.add(SK2_CRACK); if (s.shape === 'line' && s.tier >= 4) L.add(SK2_SLASH);
    if (s.shape === 'rain') { if (J === 'fist') L.add(SK2_FIST); if (J === 'mage') L.add('art/s2/fx/w-bolt.webp'); }
    if (s.tier === 5) { L.add(CUT_ART[J]); L.add(ULT_ART[J]); } }
  for (const id of pats) { const A = BOSS_ART[id] || BOSS_ART[CB_PATS[id]?.art]; if (A) { L.add(A.tell); L.add(A.burst); } }
  return [...L];
}
function warmArt() {
  if (opt.gfx === 'low' || performance.now() < 5000) return;   // 들어온 첫 5초는 무인 · 사냥터 그림부터
  const H = g.S.hero, J = H.job, ids = (H.kit?.slots || []).filter((id) => id && H.kit.lv[id]), B = (g.bossFight || g.dg) && g.ensureFight().mobs.find((m) => m.kind === 'boss'), pats = B ? B.cb?.pats || BOSS_PATS.map((x) => x.id) : [];
  const key = `${J}|${ids.join()}|${pats.join()}`; if (key === warmKey) return; warmKey = key;
  const fx = new RegExp(`^art/s2/fx/${J}_(\\w+)\\.webp$`);
  warmList(J, ids, pats).forEach((u, i) => setTimeout(() => { const m = fx.exec(u); if (m) fxImg(J, m[1]); else oldImg(u); }, i * 150));
}
// 무공 그림 하나 — ms: 쓴 때부터 · [wx, wy]: 쓴 자리(화면) · [hx, hy]: 지금 무인 자리(버프 · 기 모음) · 그렸으면 true
function sk2Fx(cx, f, ms, [wx, wy], [hx, hy], Rpx, k, tier) {
  const sh = f.shape; if (sh !== 'line' && sh !== 'arc' && sh !== 'circle' && sh !== 'rain' && sh !== 'buff') return false;
  const n = Math.max(0, Math.min(5, tier | 0)), job = String(f.id).split('_')[0], low = opt.gfx === 'low';
  const p = advPal(job, n), adv = low ? 0 : advOf(g.S), B = Math.sqrt(ADV_S[adv]), Bv = n >= 4 ? Math.min(B, 1.1) : B;   // 4 · 5차 그림은 이미 크다 — 전직 키움은 1.1배까지(대신 불티 · 속 빛)
  const T = { ms, pre: SK2_PRE[n], rel: SK2_REL[n], post: SK2_POST[n] }; T.r = (ms - T.pre) / T.rel; T.o = (ms - T.pre - T.rel) / T.post;
  const face = f.face || 1, seed = seedOf(f.at), buff = sh === 'buff', x = buff || !isFinite(wx) ? hx : wx, y = buff || !isFinite(wy) ? hy : wy;
  if (!sk2Last || f.at >= sk2Last.at) sk2Last = { id: f.id, tier: n, adv, col: p.c, size: Math.round((1 + n * 0.12) * Bv * 1000) / 1000, sparks: low ? 0 : ADV_N[adv], at: f.at, life: T.pre + T.rel + T.post };
  if (low) { sk2Low(cx, sh, T, x, y, Rpx, k, p, face); return true; }
  const im = sh === 'rain' ? null : fxImg(job, sh), pic = im && (sk2Recol(im, `${job}_${sh}`, p.c) || im);
  if (n >= 2 || buff) sk2Seal(cx, T, x, y, k, n, p, job, Bv);
  if (ms < T.pre) sk2Gather(cx, buff ? x : hx, buff ? y : hy, k, B, ms / T.pre, p, n, face, seed);
  if (f.vr && sk2Var(cx, f, T, x, y, Rpx, k, n, p, pic, adv, B, Bv, face, seed, job, wx, hx, hy)) return true;   // v632 무공 변형
  if (sh === 'line') sk2Line(cx, T, x, y, Rpx, k, n, p, pic, adv, B, Bv, face, seed, job);
  else if (sh === 'arc') sk2Arc(cx, T, x, y, Rpx, k, n, p, pic, adv, B, face, seed);
  else if (sh === 'circle') sk2Circle(cx, T, x, y, Rpx, k, n, p, pic, adv, B, Bv, face, seed, job);
  else if (sh === 'rain') sk2Rain(cx, T, x, y, Rpx, k, n, p, adv, B, face, seed, job);
  else sk2Buff(cx, T, x, y, k, n, p, pic, adv, B, seed);
  sk2Paint(cx, f, T, x, y, Rpx, k, n, Bv, p);
  return true;
}
// v637 그린 무공 그림(art/s2/fx · 5차 궁극 그림)을 다시 크게 · 밝게 — v631에서 물들여 작고 흐리게 바뀌었던 것을 되돌리고, 움직임(sk2) 위에 겹친다. 터질 때(PRE 뒤)부터 REL + POST 절반 동안
let sk2PaintLast = null;
function sk2Paint(cx, f, T, x, y, Rpx, k, n, Bv, p) {
  const a = (T.ms - T.pre) / (T.rel + T.post * 0.5); if (a < 0 || a >= 1) return;
  // v638 고차 무공은 범위가 넓어 그림이 화면을 다 덮고 하얗게 날아갔다 — 그림 너비를 화면의 절반쯤까지로 묶고(무공 차수가 높을수록 조금 더), 더하기 빛 대신 screen으로 겹쳐 그림 결이 보이게
  const W = cx.canvas.clientWidth || 844, big = 1 + n * 0.12, sh = f.shape;
  const cap = W * (0.34 + n * 0.03) / (sh === 'circle' ? 2.2 * big : sh === 'arc' ? 1.15 * big : 1.1);
  sk2PaintLast = { R: Math.min(Rpx * Bv, cap), cap, W, n };
  drawSkillFx(cx, { ...f, job: String(f.id).split('_')[0], noSeal: 1, soft: n >= 4 ? 0.7 : n >= 2 ? 0.8 : 0.9 }, a, [x, y], Math.min(Rpx * Bv, cap), k, p.c, n);
}
// ── v632 무공 변형 그림 — 같은 무공 그림(sk2Line · Arc · Circle · Rain · Buff)을 변형대로 겹치고 · 돌리고 · 늦춰 그린다(빛깔 · PRE/REL/POST는 그대로)
//   fork 세 줄기(위 · 아래로 비스듬히 · 가늘게) · back 끝에서 되돌아오는 두 번째 줄기 · wide 넓은 부채 셋 겹 · twin 뒤로 한 번 더 · pull 조여 드는 고리와 화살표 → 터짐
//   spin 0.3초마다 네 번 돈다(두 번째부터는 지금 무인 자리 — 엔진도 그때 무인 둘레를 다시 고른다) · wave 0.7초 뒤 한 번 더 · focus 표적 둘레 1.2m에 몰아 떨어짐 + 표적 고리 · burst 크고 빠르게 · calm 작고 오래 남는 고리
const SK2_FOC = 1200, sk2VarSeen = [];   // 시험용 — 그린 변형 { vr, at }
const sk2Shift = (T, d) => { const ms = T.ms - d, o = { ...T, ms }; o.r = (ms - T.pre) / T.rel; o.o = (ms - T.pre - T.rel) / T.post; return o; };
function sk2Var(cx, f, T, x, y, Rpx, k, n, p, pic, adv, B, Bv, face, seed, job, wx, hx, hy) {
  const vr = f.vr; let drew = true;
  if (!sk2VarSeen.some((q) => q.at === f.at)) { sk2VarSeen.push({ vr, at: f.at, id: f.id }); if (sk2VarSeen.length > 12) sk2VarSeen.shift(); }
  const rot = (a, ox, oy, fn) => { cx.save(); cx.translate(ox, oy); cx.rotate(a); cx.translate(-ox, -oy); fn(); cx.restore(); };
  if (vr === 'fork') for (const a of [-0.3, 0, 0.3]) rot(a * face, x, y - 34 * k, () => sk2Line(cx, T, x, y, Rpx * (a ? 0.92 : 1), k, n, p, pic, adv, B * 0.75, Bv * 0.55, face, seed + (a > 0 ? 3 : a < 0 ? 7 : 0), job));
  else if (vr === 'back') { sk2Line(cx, T, x, y, Rpx, k, n, p, pic, adv, B, Bv, face, seed, job); const T2 = sk2Shift(T, SK2_REL[n] * 0.5); if (T2.ms > T2.pre) sk2Line(cx, T2, x + face * (Rpx * 1.1 + 16 * k), y, Rpx, k, n, p, pic, adv, B * 0.9, Bv * 0.85, -face, seed + 5, job); }
  else if (vr === 'wide') { for (const a of [-0.32, 0.32]) rot(a * face, x, y - 34 * k, () => sk2Arc(cx, sk2Shift(T, 40), x, y, Rpx * 0.9, k, n, p, pic, adv, B * 0.8, face, seed + 1)); sk2Arc(cx, T, x, y, Rpx, k, n, p, pic, adv, B * 1.1, face, seed); }
  else if (vr === 'twin') { sk2Arc(cx, T, x, y, Rpx, k, n, p, pic, adv, B, face, seed); const T2 = sk2Shift(T, SK2_REL[n] * 0.5); if (T2.ms > 0) sk2Arc(cx, T2, x, y, Rpx, k, n, p, pic, adv, B, -face, seed + 9); }
  else if (vr === 'pull') { sk2Pull(cx, T, x, y, Rpx, k, p); sk2Circle(cx, sk2Shift(T, SK2_REL[n] * 0.2), x, y, Rpx, k, n, p, pic, adv, B, Bv, face, seed, job); }
  else if (vr === 'spin') { for (let j = 3; j >= 0; j--) { const Tj = sk2Shift(T, j * 300); if (Tj.ms >= 0) sk2Circle(cx, Tj, j ? hx : x, j ? hy : y, Rpx * (1 - j * 0.06), k, j ? Math.min(n, 4) : n, p, pic, adv, B, Bv, j % 2 ? -face : face, seed + j * 11, job); } }
  else if (vr === 'wave') { sk2Rain(cx, T, x, y, Rpx, k, n, p, adv, B, face, seed, job); const T2 = sk2Shift(T, 700); if (T2.ms >= 0) sk2Rain(cx, T2, x, y, Rpx, k, n, p, adv, B, face, seed + 13, job); }
  else if (vr === 'focus') {
    const pmm = Rpx / Math.max(1, f.R || 2000), tx = isFinite(f.tx) ? wx + (f.tx - f.x) * pmm : x + face * Rpx * 0.5, Rf = SK2_FOC * pmm, x0 = tx - face * Rf * 0.57;
    const a = T.ms < T.pre ? T.ms / T.pre : T.o > 0 ? Math.max(0, 1 - T.o) : 1;   // 표적 고리 — 모일 때 조여 들고 끝나면 사라진다
    cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.7 * a; cx.strokeStyle = p.c2; cx.lineWidth = 2 * k; cx.beginPath(); const rr = (Rf * 0.6) * (1.6 - 0.6 * Math.min(1, T.ms / (T.pre + 120))); cx.ellipse(tx, y, rr, rr * 0.28, 0, 0, 7); cx.stroke(); cx.restore();
    sk2Rain(cx, T, x0, y, Rf, k, n, p, adv, B, face, seed, job); sk2Rain(cx, sk2Shift(T, 90), x0, y, Rf, k, n, p, adv, B * 0.85, -face, seed + 3, job);
  }
  else if (vr === 'burst') sk2Buff(cx, sk2Shift({ ...T, ms: T.ms * 1.35 }, 0), x, y, k, n, p, pic, adv, B * 1.3, seed);
  else if (vr === 'calm') { sk2Buff(cx, T, x, y, k, n, p, pic, adv, B * 0.85, seed); const q = T.ms / (T.pre + T.rel + T.post * 2); if (q < 1) { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.5 * Math.sin(q * Math.PI); cx.strokeStyle = p.glow; cx.lineWidth = 2.4 * k; cx.beginPath(); const R = (40 + 50 * q) * k * B; cx.ellipse(x, y, R, R * 0.3, 0, 0, 7); cx.stroke(); cx.restore(); } }
  else drew = false;
  return drew;
}
// 끌어당김 — 둘레 1.3배에서 조여 드는 고리 + 안쪽을 가리키는 꺾쇠(기 모음 ~ 터지기 전)
function sk2Pull(cx, T, x, y, Rpx, k, p) {
  const end = T.pre + T.rel * 0.3, q = T.ms / end; if (q >= 1) return;
  const R = Rpx * (1.3 - 0.95 * sk2E(q)), a = q < 0.15 ? q / 0.15 : 1 - (q - 0.15) / 0.85 * 0.6;
  cx.save(); cx.globalCompositeOperation = 'lighter'; cx.lineCap = 'round'; cx.lineJoin = 'round';
  cx.globalAlpha = 0.75 * a; cx.strokeStyle = p.c2; cx.lineWidth = 2.2 * k; cx.beginPath(); cx.ellipse(x, y, R, R * 0.27, 0, 0, 7); cx.stroke();
  cx.globalAlpha = 0.4 * a; cx.strokeStyle = p.glow; cx.lineWidth = 7 * k; cx.stroke();
  cx.globalAlpha = 0.85 * a; cx.strokeStyle = p.c2; cx.lineWidth = 2.6 * k; cx.beginPath();
  for (const s of [-1, 1]) for (let j = 0; j < 2; j++) { const ax = x + s * (R * (0.98 - j * 0.16)), ay = y - 22 * k, w = 9 * k; cx.moveTo(ax, ay - w); cx.lineTo(ax - s * w, ay); cx.lineTo(ax, ay + w); }
  cx.stroke(); cx.restore();
}
// ── v628 무인 오라(au) — 전직 차수만큼 겹이 는다 · 무인 뒤 · 무인 크기를 따른다 ──
//   1 발밑 빛 · 2 + 오르는 빛 알갱이 · 3 + 몸을 감아 오르는 기운 띠 둘 · 4 + 불꽃 같은 기운(금빛) · 5 + 등 뒤에 천천히 도는 빛 진 · 가끔 작은 번개(직업 신빛)
//   달릴 땐 옅게 · 싸우면 짙게 · 무공을 쓰면 잠깐 더. 그래픽 낮음 · 절전은 끔(전직 창 미리 보기는 따로)
let auNow = { tier: 0, I: 0, parts: 0 }, auTr = null, auSeen = null, auHeld = null, auPrev = null;   // 지금 오라 · 전직 순간 { n, at, job, low, T } · 본 차수 { g, adv } · 붙잡아 둔 전직 던전 결과 · 전직 창 미리 보기
const AU_MS = 2200, AU_BAN = 600;   // 전직 순간 길이 · 띠가 뜨는 때
const auSprites = new Map();
function auSp(key, w, h, paint) {   // 오라 판 — 한 번 굽고 다시 쓴다(큰 그림을 매 프레임 줄이거나 돌려 그리지 않게) · 그림이 아직이면 다음 프레임에 다시
  let c = auSprites.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = w; c.height = h;
  if (!paint(c.getContext('2d'), w, h)) return null;
  if (auSprites.size >= 64) auSprites.clear();
  auSprites.set(key, c); return c;
}
// 불꽃 판은 무인 크기 1당 AU_R px · 발 = (AU_FX, AU_FY) 단위 · 판 크기 AU_W × AU_H 단위 · 빛은 I=1.25 기준으로 구워 그릴 때 I/1.25
const AU_R = 1.5, AU_W = 128, AU_H = 146, AU_FX = 64, AU_FY = 140, AU_IB = 1.25;
function auBody(p, n, v) {   // 4차부터 — 몸 뒤 빛깔 안개 + 불꽃 세 갈래 한 장(갈래 모양이 조금씩 다른 넷을 번갈아 · 일렁임)
  return auSp(`bd|${p.c}|${v}`, AU_W * AU_R, AU_H * AU_R, (x) => {
    const fl = tintImg('art/s2/fx/w-aura.webp', p.c); if (!fl) return false;
    x.scale(AU_R, AU_R);
    const hw = 112; x.globalAlpha = Math.min(1, 0.3 * AU_IB); x.drawImage(sk2Dot(p.glow), AU_FX - hw / 2, AU_FY - 60 - hw * 0.55, hw, hw * 1.1);
    for (let j = 0; j < 3; j++) {
      const sd = j - 1, ph = v * 1.9 + j * 2.1, hh = (j === 1 ? 124 : 96) * (1 + 0.06 * Math.sin(ph)), ww = hh * 0.6 * (1 + 0.06 * Math.sin(ph * 1.4));
      x.save(); x.translate(AU_FX + sd * 13, AU_FY + 2); x.rotate(sd * 0.2 + 0.05 * Math.sin(ph * 0.7));
      x.globalAlpha = Math.min(1, (j === 1 ? 0.5 : 0.42) * AU_IB); x.drawImage(fl, -ww / 2, -hh, ww, hh);
      if (j === 1) { x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35 * AU_IB; x.drawImage(fl, -ww / 2, -hh, ww, hh); }
      x.restore();
    }
    return true;
  });
}
const AU_HN = 16;   // 빛 진은 여덟 겹 무늬 — 45°를 16번에 나눠 돌린 판
const auHalo = (p, f) => auSp(`hl|${p.c}|${f}`, 126, 126, (x, w) => { const im = tintImg('art/s2/fx/w-field.webp', p.c); if (!im) return false; x.translate(w / 2, w / 2); x.rotate((f / AU_HN) * Math.PI / 4); x.drawImage(im, -w / 2, -w / 2, w, w); x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.6; x.drawImage(im, -w / 2, -w / 2, w, w); return true; });
const auMote = (p) => auSp(`mt|${p.c}`, 24, 24, (x) => { const gr = x.createRadialGradient(12, 12, 0, 12, 12, 12); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.22, p.c2); gr.addColorStop(0.42, p.c); gr.addColorStop(1, hexAlpha(p.c, 0)); x.fillStyle = gr; x.fillRect(0, 0, 24, 24); return true; });
// v848 몸을 감아 오르는 띠 둘 — 양 끝이 가늘게 사라지는 부드러운 띠. 앞(front 1)과 뒤(0)를 나눠 그려 정말로 몸을 감는다(전엔 굵기가 같은 꺾은선이 뒤에만 있어 머리 위에 뭉툭한 X로 남았다)
const AB_N = 22, abX = new Float32Array(AB_N + 1), abY = new Float32Array(AB_N + 1), abW = new Float32Array(AB_N + 1), abZ = new Float32Array(AB_N + 1);
function auBand(cx, x, y, u, ts, p, I, front) {
  cx.save();
  for (let j = 0; j < 2; j++) {
    for (let i = 0; i <= AB_N; i++) { const v = i / AB_N, an = v * 5.6 + ts * 2.3 + j * Math.PI, z = Math.cos(an); abX[i] = x + Math.sin(an) * (16 + 9 * v) * u; abY[i] = y - (3 + v * 106 - z * 3) * u; abZ[i] = z; abW[i] = Math.sin(Math.PI * v) ** 0.85 * (1.7 + 0.9 * z) * u; }
    for (let q = 0; q < 2; q++) {   // 빛깔 몸 → 밝은 속
      const k = q ? 0.38 : 1; cx.globalCompositeOperation = q ? 'lighter' : 'source-over'; cx.fillStyle = q ? p.c2 : p.c; cx.globalAlpha = Math.min(1, I * (q ? (front ? 0.4 : 0.55) : front ? 0.46 : 0.72));
      for (let a = 0; a < AB_N;) {
        if ((abZ[a] + abZ[a + 1] > 0) !== !!front) { a++; continue; }
        let e = a + 1; while (e < AB_N && (abZ[e] + abZ[e + 1] > 0) === !!front) e++;
        cx.beginPath();
        for (let s = 1; s > -2; s -= 2) for (let n = 0; n <= e - a; n++) { const i = s > 0 ? a + n : e - n, i0 = Math.max(0, i - 1), i1 = Math.min(AB_N, i + 1), dx = abX[i1] - abX[i0], dy = abY[i1] - abY[i0], d = Math.hypot(dx, dy) || 1, w = abW[i] * k * s; cx.lineTo(abX[i] - dy / d * w, abY[i] + dx / d * w); }
        cx.closePath(); cx.fill(); a = e;
      }
    }
  }
  cx.restore();
}
function auPaint(cx, x, y, u, n, job, I, ts, fy = y, fa = 1) {   // fy · fa — 발밑 빛을 그릴 땅 높이 · 진하기(v796 공중이면 아래 땅에 옅게)
    // u — 무인 크기(사냥터 sc · 전직 창 2.1) · 그린 겹 수
  if (n <= 0 || I <= 0) return 0;
  // 밝은 그림 바탕에서도 빛깔이 보이게 빛깔 몸(보통 그리기)을 깔고 빛(더하기)을 얹는다 · 큰 겹은 구운 판 한 장(돌리지 않고 그대로)
  const p = advPal(job, n), A = (v) => Math.min(1, v * I), pul = 0.85 + 0.15 * Math.sin(ts * 2.6); let parts = 1;
  cx.save();
  // 2 · 3 몸 뒤 빛깔 안개 / 4 · 5 안개 + 불꽃(구운 한 장 · 발을 축으로 살짝 늘었다 줄었다)
  if (n >= 4) { const bd = auBody(p, n, Math.floor(ts * 8) % 4);
    if (bd) { const sy = 1 + 0.035 * Math.sin(ts * 9.3); cx.globalAlpha = Math.min(1, I / AU_IB); cx.drawImage(bd, x - AU_FX * u, y - AU_FY * u * sy, AU_W * u, AU_H * u * sy); parts += 4; } }
  else if (n >= 2) { const w = (80 + 8 * n) * u; cx.globalAlpha = A(0.14 + 0.05 * n); cx.drawImage(sk2Dot(p.glow), x - w / 2, y - 52 * u - w * 0.58, w, w * 1.16); parts++; }
  // 5 등 뒤 빛 진 — 천천히 돈다
  if (n >= 5) { const hl = auHalo(p, Math.floor((ts * 0.3) / (Math.PI / 4) * AU_HN) % AU_HN); if (hl) { const w = 78 * u; cx.globalAlpha = A(0.62); cx.drawImage(hl, x - w / 2, y - 64 * u - w / 2, w, w); parts++; } }
  // 1 발밑 빛 + 가는 고리
  const gw = (92 + 10 * n) * u, rr = (30 + 3 * n) * u;
  cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = A((0.5 + 0.06 * n) * pul * fa); cx.drawImage(sk2Dot(p.glow), x - gw / 2, fy - gw * 0.15, gw, gw * 0.3);
  cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = A(0.6 * pul * fa); cx.strokeStyle = p.c; cx.lineWidth = 1.8 * u; cx.beginPath(); cx.ellipse(x, fy, rr, rr * 0.28, 0, 0, 7); cx.stroke();
  // 3 기운 띠 둘 — 발에서 머리 위로 몸을 감아 오른다(무인 뒤에 그려 몸 앞을 지나는 몫은 가려진다)
  if (n >= 3) {
    auBand(cx, x, y, u, ts, p, A(1), 0); parts += 2;   // 몸 앞을 지나는 몫은 무인을 그린 뒤 auFront가
  }
  // 2 오르는 빛 알갱이 — 빛깔 알 + 밝은 속(한 판)
  if (n >= 2) { const d = auMote(p), m = 2 + n; cx.globalCompositeOperation = 'source-over';
    for (let i = 0; i < m; i++) { const ph = (ts * 0.42 + i / m) % 1, r = (8.5 - 4 * ph) * u; cx.globalAlpha = A(1 - ph); cx.drawImage(d, x + Math.sin(i * 2.4 + ts * 1.5) * (16 + 11 * (i % 3)) * u * (1 - ph * 0.3) - r, y - 6 * u - ph * 110 * u - r, r * 2, r * 2); }
    parts += m; }
  // 5 가끔 작은 번개 — 1.3초마다 0.14초
  if (n >= 5) { const sl = Math.floor(ts / 1.3), fr = ts - sl * 1.3;
    if (fr < 0.14) { const bl = tintImg('art/s2/fx/w-bolt.webp', p.c2); if (bl) { const h = ((sl * 7919) % 100) / 100, sd = h < 0.5 ? -1 : 1, hh = 52 * u, ww = hh * bl.width / bl.height; cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = A(1 - fr / 0.14); cx.translate(x + sd * (22 + 10 * h) * u, y - (40 + 40 * h) * u); cx.rotate(sd * (0.5 + h)); cx.drawImage(bl, -ww / 2, -hh / 2, ww, hh); cx.restore(); parts++; } } }
  cx.restore();
  return parts;
}
// 사냥터 오라 — draw()에서 무인 바로 앞에(무인 뒤에 깔린다) · 차수가 오르면 여기서 알아채 전직 순간을 튼다
function auDraw(cx, hx, hy, sc, t, ts, H, fy = hy, fa = 1) {
  sk2Budget = 64;   // 무공 불티 — 프레임마다 다시(무공 그림 다음에 불린다)
  const a0 = advOf(g.S);
  if (!auSeen || auSeen.g !== g) auSeen = { g, adv: a0 };
  else if (a0 > auSeen.adv) { auSeen.adv = a0; auAdvance(a0); }
  else if (a0 < auSeen.adv) auSeen.adv = a0;
  if (opt.gfx === 'low') { auNow = { tier: 0, I: 0, parts: 0 }; return; }
  const cast = Math.max(0, 1 - (t - lastCastAt) / 700), tr = auTr && !auTr.low ? Math.max(0, 1 - (t - auTr.at) / 1800) : 0;
  const I = (0.62 + 0.23 * (1 - runMix) + 0.28 * stanceMix) * (1 + 0.4 * cast) * (1 + 1.2 * tr);   // 달림 0.62 · 섬 0.85 · 싸움 1.13 · 무공 ×1.4 · 전직 순간 ×2.2
  cx.save(); cx.globalCompositeOperation = 'lighter';
  // 버프 중 몸 빛 — 버프 차수 빛깔(2차 옅게 · 4차 짙게)
  if (H.buffs?.length) { let bt = 0; for (const b of H.buffs) bt = Math.max(bt, skillById(b.id)?.tier || 0); const bp = advPal(g.S.hero.job, bt), w = (bt >= 4 ? 125 : 92) * sc; cx.globalAlpha = (bt >= 4 ? 0.45 : 0.3) * (0.8 + 0.2 * Math.sin(ts * 5)); cx.drawImage(sk2Dot(bp.glow), hx - w / 2, hy - 46 * sc - w / 2, w, w); }
  // 전직 순간 뒤 빛 — 새 빛깔로 무인 뒤가 환해진다
  if (tr > 0) { const p = advPal(auTr.job, auTr.n), q = (t - auTr.at) / 1000, w = 230 * sc * (0.55 + 0.45 * Math.min(1, q / 0.3)); cx.globalAlpha = Math.min(1, q / 0.15) * tr * 0.9; cx.drawImage(sk2Dot(p.glow), hx - w / 2, hy - 55 * sc - w / 2, w, w); }
  cx.restore();
  auNow = { tier: a0, I, parts: auPaint(cx, hx, hy, sc, a0, g.S.hero.job, I, ts, fy, fa) };
}
// 전직 순간 앞 그림 — 하늘에서 무인 발밑까지 빛기둥 · 새 빛깔 고리 셋 · 무인 번쩍 · 기둥을 오르는 불티(1.4초)
function auFront(cx, hx, hy, sc, t) {
  if (auNow.tier >= 3 && auNow.I > 0 && opt.gfx !== 'low') auBand(cx, hx, hy, sc, t / 1000, advPal(g.S.hero.job, auNow.tier), auNow.I, 1);   // v848 몸 앞을 지나는 띠
  if (!auTr || auTr.low || opt.gfx === 'low') return;
  const q = (t - auTr.at) / 1000; if (q < 0 || q > 1.4) return;
  const p = advPal(auTr.job, auTr.n), k1 = Math.min(1, q / 0.12), out = q < 0.7 ? 1 : Math.max(0, 1 - (q - 0.7) / 0.5), bw = 44 * sc * (0.4 + 0.6 * k1) * (1 + 0.06 * Math.sin(q * 40));
  cx.save(); cx.globalCompositeOperation = 'lighter';
  if (out > 0) {
    const gr = cx.createLinearGradient(hx - bw, 0, hx + bw, 0); gr.addColorStop(0, hexAlpha(p.glow, 0)); gr.addColorStop(0.3, hexAlpha(p.glow, 0.55)); gr.addColorStop(0.5, p.c2); gr.addColorStop(0.7, hexAlpha(p.glow, 0.55)); gr.addColorStop(1, hexAlpha(p.glow, 0));
    cx.globalAlpha = 0.85 * out * k1; cx.fillStyle = gr; cx.fillRect(hx - bw, -60, bw * 2, hy + 60 + 4 * sc);
    cx.globalAlpha = 0.7 * out * k1; cx.fillStyle = '#ffffff'; cx.fillRect(hx - bw * 0.1, -60, bw * 0.2, hy + 60);
    const d = sk2Dot(p.c2); for (let j = 0; j < 14; j++) { const ph = (q * 1.8 + j / 14) % 1, r = (3 + (j % 3)) * sc; cx.globalAlpha = out * (1 - ph) * 0.9; cx.drawImage(d, hx + Math.sin(j * 3.1) * bw * 0.6 - r, hy - ph * hy * 1.05 - r, r * 2, r * 2); }
  }
  for (let j = 0; j < 3; j++) { const r0 = (q - 0.12 - j * 0.17) / 0.6; if (r0 <= 0 || r0 >= 1) continue; const e = 1 - (1 - r0) ** 3, R = (18 + 150 * e) * sc;
    cx.globalAlpha = (1 - r0) * 0.95; cx.strokeStyle = [p.c2, p.glow, p.c][j]; cx.lineWidth = ((1 - r0) * 6 + 0.8) * sc; cx.beginPath(); cx.ellipse(hx, hy, R, R * 0.27, 0, 0, 7); cx.stroke();
    if (!j) { cx.globalAlpha = (1 - r0) * 0.7; cx.lineWidth = ((1 - r0) * 4 + 0.6) * sc; cx.beginPath(); cx.arc(hx, hy - 48 * sc, (12 + 110 * e) * sc, 0, 7); cx.stroke(); } }
  if (q > 0.08 && q < 0.45) { const w = 120 * sc; cx.globalAlpha = Math.sin(((q - 0.08) / 0.37) * Math.PI) * 0.65; cx.drawImage(sk2Dot('#ffffff'), hx - w / 2, hy - 50 * sc - w / 2, w, w); }
  cx.restore();
}
// 전직 순간 시작 — 엔진 알림(advance)이나 화면이 본 차수 변화에서. 같은 전직을 두 번 틀지 않는다.
//   누르면 넘김(덮개 · 띠) · 그래픽 낮음 · 절전이면 띠만 · 흔들림을 끄면 느린 화면 · 흔들림 없음 · 끝나거나 넘기면 붙잡아 둔 전직 던전 결과 창을 바로
function auAdvance(n) {
  if (!g || !(n >= 1 && n <= ADV_MAX)) return;
  const t = now();
  if (auTr && auTr.n === n && t - auTr.at < AU_MS) return;
  auEnd();
  auSeen = { g, adv: Math.max(advOf(g.S), n) };
  const low = opt.gfx === 'low' || saverOn, T = [];
  auTr = { n, at: t, job: g.S.hero.job, low, T };
  const d = document.createElement('div'); d.id = 'au-skip'; d.className = 'au-skip'; d.innerHTML = '<span>누르면 넘기기</span>';
  d.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); }; d.onclick = (e) => { e.preventDefault(); e.stopPropagation(); auEnd(); };
  $('battle').append(d);
  if (low) jbBanner(n);
  else {
    if (opt.shake) { slowUntil = Math.max(slowUntil, t + 700); T.push(setTimeout(() => { shakeUntil = Math.max(shakeUntil, now() + 260); }, 220)); }
    T.push(setTimeout(() => { if (auTr && auTr.T === T) jbBanner(n); }, AU_BAN));
  }
  T.push(setTimeout(() => { if (auTr && auTr.T === T) auEnd(); }, low ? 1600 : AU_MS));
}
function auEnd() {
  if (auTr) { for (const id of auTr.T) clearTimeout(id); auTr = null; for (const o of document.querySelectorAll('.jb-ban')) o.remove(); }
  document.querySelector('#au-skip')?.remove();
  const R = auHeld; auHeld = null; if (R) setTimeout(() => showDgResult(R), 0);
}
const auHold = (f) => { if (!auTr || f.type !== 'job' || !f.cleared) return false; auHeld = f; return true; };   // 전직 순간 동안 전직 던전 결과 창은 잠깐 미룬다
const auSw = (job, n, cls = '') => { const p = advPal(job, n); return `<i class="au-sw au-t${n}${cls}" style="--c:${p.c};--c2:${p.c2};--g:${p.glow}" aria-hidden="true"></i>`; };   // 전직 창 차수 빛깔 동그라미
// ── v628 원거리(궁사 · 술사) 연출 ── 엔진(battle/side.js)이 정한 때 · 자리를 그대로 읽는다
//   뒤로 뛰기: H.hopAt · hopDir · hopLen(웅크림 RANGED.hop.wind → 공중 ms) — 무인 가로 자리는 엔진 틱 보간 그대로, 여기선 웅크림 · 위로 뜨는 호 · 뒤로 젖힘 · 잔상 · 흙먼지만 더한다
//   화살 밀림: m.kbAt(닿는 때) · kbX(남은 밀림) — 뒤로 바람결 · 탁 불꽃 · 발밑 흙(번쩍은 원래 맞음 번쩍이 그 순간에) / 기탄 서리: m.slowAt~slowUntil — 보랏빛 · 발밑 서리
//   몹을 filter로 다시 그리는 건 「그림 일반 몹」만(구운 판 · 0.2ms) — 선 그림 짐승 · 정예는 그릴 때마다 filter가 걸려 한 번에 10ms 넘게 들어 빛 · 고리로만
//   전직(advfx)마다 호 높이 · 잔상 수 · 빛깔 · 불티가 오르고 4차부터 궁사는 뒤로 한 바퀴. 그래픽 낮음 = 몸짓(웅크림 · 호 · 젖힘)만 · 절전 = draw()를 안 부름 · 흔들림은 더하지 않음
const RG_T = [   // 전직 0~5 — 호 높이(mm) · 뒤로 젖힘(pose.lean) · 잔상 수
  { arc: 400, lean: 0.55, ghosts: 1 }, { arc: 450, lean: 0.62, ghosts: 2 }, { arc: 500, lean: 0.68, ghosts: 2 },
  { arc: 560, lean: 0.74, ghosts: 3 }, { arc: 620, lean: 0.8, ghosts: 3 }, { arc: 700, lean: 0.86, ghosts: 4 },
];
const RG_FROST = 'grayscale(1) sepia(1) hue-rotate(215deg) saturate(2.6) brightness(1.2)', RG_GW = 240, RG_GH = 300;
const rgSt = { hops: 0, last: null, thunks: 0, frost: 0, flips: 0, ghosts: 0, tier: 0, dirFix: 0, dpx: null };   // 시험 손잡이(__s2.rgState)가 읽는다
const rgFx = [], rgGh = [], rgPool = [];   // 터지는 것(엔진 mm · 화면 시각) · 잔상(미리 물들여 그린 판) · 잔상 판 모음
let rgPh = null, rgPrev = { ph: '', at: -1 }, rgSnapAt = -1e9, rgPoolI = 0;
const rgRanged = (F) => !!F && (JOBS[F.hero?.job]?.range || 0) >= RANGED.minRange;
// 지금 그려지는 엔진 시각 · 자리 — draw()가 틱 사이를 잇는 몫(acc)과 같게(뛰기 단계가 무인 자리와 어긋나지 않게)
const rgAl = () => Math.max(0, Math.min(1, acc / 50)), rgTau = (F) => F.t - 50 + 50 * rgAl();
const rgLx = (o) => (o.px === undefined ? o.x : o.px + (o.x - o.px) * rgAl());
// 빛 방울 — 빛깔마다 작은 판 하나(가운데 빛깔 → 둘레 투명)를 한 번 구워 다시 쓴다(그릴 때마다 그라디언트를 만들지 않게)
const rgDots = new Map();
function rgDot(col) {
  let c = rgDots.get(col); if (c !== undefined || typeof document === 'undefined') return c || null;
  c = document.createElement('canvas'); c.width = c.height = 32; const x = c.getContext('2d');
  if (x) { const gr = x.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, col); gr.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gr; x.fillRect(0, 0, 32, 32); } else c = null;
  rgDots.set(col, c); return c;
}
// 프레임마다 한 번(draw 앞쪽) — 전직 단계 · 뛰기 단계(웅크림 w · 공중 p · 내려섬 land 0~1). 뛰는 중이면 true(달리기 몸짓을 끈다)
function rgFrame(F) {
  rgSt.tier = advOf(g.S); rgPh = null;
  const H = F.hero, R = RANGED.hop;
  if (!rgRanged(F) || !(H.hopUntil > 0) || H.hopAt == null) return false;
  const d = rgTau(F) - H.hopAt, end = R.wind + R.ms;
  if (d < -40 || d > end + 160) return false;
  rgPh = { w: d < R.wind ? Math.max(0, d) / R.wind : null, p: d >= R.wind && d < end ? (d - R.wind) / R.ms : null, land: d >= end ? (d - end) / 160 : null, face: H.face || 1, dir: H.hopDir, flip: H.job === 'bow' && rgSt.tier >= 4 && opt.gfx !== 'low' };
  const ph = rgPh.w !== null ? 'w' : rgPh.p !== null ? 'p' : 'l';
  if (ph !== rgPrev.ph || H.hopAt !== rgPrev.at) {
    if (ph === 'p' && !(rgPrev.at === H.hopAt && rgPrev.ph === 'p')) rgBurst(F, H, H.hopX0, 0);   // 박차고 오름
    if (ph === 'l' && rgPrev.at === H.hopAt && rgPrev.ph === 'p') rgBurst(F, H, H.hopX0 + H.hopDir * H.hopLen, 1);   // 내려섬
    rgPrev = { ph, at: H.hopAt };
  }
  return true;
}
// 박차고 오를 때 · 내려설 때 — 흙먼지(전직이 오를수록 많이) · 2차+ 발밑 고리 · 4차+ 불티(ADV_N)
function rgBurst(F, H, x, landed) {
  if (!landed && rgPh?.flip) rgSt.flips++;
  if (opt.gfx === 'low') return;
  const tr = rgSt.tier, pal = advPal(H.job, tr), back = -H.hopDir;
  dust.push({ x, y: H.y, at: now(), land: 1 });
  for (let i = 1; i <= Math.min(2, tr >> 1); i++) dust.push({ x: x + back * 260 * i * (landed ? -1 : 1), y: H.y, at: now() });
  if (rgFx.length > 40) return;
  if (tr >= 2) rgFx.push({ k: 'ring', x, y: H.y, at: now(), col: pal.c, big: tr >= 4 ? 1 : 0 });
  if (tr >= 4 && !landed) for (let i = 0; i < ADV_N[tr]; i++) rgFx.push({ k: 'spark', x: x + back * (i % 4) * 90, y: H.y + 300 + ((i * 137) % 700), at: now() + (i % 3) * 25, dir: H.hopDir, col: i % 2 ? pal.c2 : pal.glow, sd: i });
}
// 'hop' 사건(frame) — 세기 · 마지막 뛰기
function rgOnHop(F, e) { rgSt.hops++; rgSt.last = { at: now(), dir: e[2], len: F.hero.hopLen || 0, tier: advOf(g.S), job: F.hero.job }; }
// 화살 밀림(엔진이 이 타격으로 몹을 밀었으면 m.kbHit === 그 타격 시각) — 화살이 닿는 때에 탁 불꽃 · 발밑 흙
function rgKb(m, H0, at, src) {
  rgSt.thunks++;
  if (opt.gfx === 'low' || rgFx.length > 40) return;
  const dir = Math.sign(m.x - H0.x) || 1, tr = rgSt.tier, pal = advPal('bow', tr);
  rgFx.push({ k: 'thunk', x: m.x - dir * 110, y: m.y + 760, at, dir, big: src === 1 ? 1 : 0, col: tr ? pal.c : '#ffffff', col2: tr ? pal.c2 : '#fff6dc' });
  rgFx.push({ k: 'kick', x: m.x - dir * 160, y: m.y, at: at + 40, dir, big: src === 1 ? 1 : 0 });
}
// 무인 몸짓 — 웅크림 → 공중: 몸을 말고 뒤로 젖힘 · 발이 뜬다(그림자는 땅에) → 내려서며 무릎을 굽힌다
function rgPose(pose, s, sc) {
  const ph = rgPh; if (!ph) return pose;
  const b = pose || IDLE, T = RG_T[rgSt.tier];
  if (ph.w !== null) { const e = ph.w * ph.w * (3 - 2 * ph.w); return { ...b, crouch: b.crouch + (0.6 - b.crouch) * e, lean: b.lean + (-0.18 - b.lean) * e, lift: 0, swing: 0, stretch: 0 }; }
  if (ph.p !== null) { const p = ph.p, up = 4 * p * (1 - p); return { ...b, crouch: 0.16 + 0.24 * up, lift: ph.flip ? 0 : (T.arc * s / sc) * up, lean: ph.flip ? 0 : -T.lean * Math.sin(Math.PI * Math.min(1, p * 1.15)), swing: 5 * up, stretch: 0 }; }
  const q = 1 - ph.land; return { ...b, crouch: b.crouch + 0.42 * q * q, lean: b.lean + 0.08 * q };
}
// 무인 판(발 자리 기준) — 웅크림 · 내려섬은 눌림 · 4차+ 궁사는 호만큼 떠서 몸 가운데를 축으로 뒤로 한 바퀴
function rgXf(cx, sc, s) {
  const ph = rgPh; if (!ph) return;
  if (ph.w !== null) { cx.scale(1 + 0.07 * ph.w, 1 - 0.09 * ph.w); return; }
  if (ph.p !== null) {
    if (!ph.flip) return;
    const p = ph.p, c = 50 * sc, a = Math.max(0, Math.min(1, (p - 0.08) / 0.8)), e = a * a * (3 - 2 * a);
    cx.translate(0, -RG_T[rgSt.tier].arc * s * 4 * p * (1 - p) - c); cx.rotate(-ph.face * Math.PI * 2 * e); cx.translate(0, c); return;
  }
  const q = (1 - ph.land) ** 2; cx.scale(1 + 0.11 * q, 1 - 0.11 * q);
}
// 잔상 — 공중에 있는 동안 잔상 수만큼 간격을 두고 그 순간 몸을 작은 판에 한 번 그려 전직 빛깔로 물들여 둔다(다음 프레임들은 찍기만)
function rgSnap(F, t, sc, s, turn, pose) {
  const ph = rgPh; if (!ph || ph.p === null || opt.gfx === 'low' || typeof document === 'undefined') return;
  const T = RG_T[rgSt.tier]; if (t - rgSnapAt < RANGED.hop.ms / (T.ghosts + 1)) return;
  rgSnapAt = t;
  const dp = Math.min(2, window.devicePixelRatio || 1), i = rgPoolI++ % 6;
  let c = rgPool[i]; if (!c) c = rgPool[i] = document.createElement('canvas');
  if (c.width !== RG_GW * dp) { c.width = RG_GW * dp; c.height = RG_GH * dp; }
  const x = c.getContext('2d'); if (!x) return;
  const ax = RG_GW / 2, ay = RG_GH - 40, col = rgSt.tier ? advPal(F.hero.job, rgSt.tier).c : '#f3efe4';
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, c.width, c.height);
  x.setTransform(dp, 0, 0, dp, 0, 0); x.translate(ax, ay); rgXf(x, sc, s); x.translate(-ax, -ay);
  drawHero(x, ax, ay, g.S.hero.job, g.S.hero.lv, { t: t / 1000, run: false, turn, pose, scale: sc, eq: g.lookEq(), me: 1 });
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = col; x.fillRect(0, 0, c.width, c.height); x.globalCompositeOperation = 'source-over';
  rgGh.push({ c, x: rgLx(F.hero), y: F.hero.y, at: t }); rgSt.ghosts++;
  if (rgGh.length > 5) rgGh.shift();
}
// 잔상 찍기(무인보다 먼저 = 뒤에) — 0.3초에 걸쳐 옅어진다(0차는 더 옅게 · 4차+는 진하게) · 판 하나를 한 번만 찍는다
function rgGhostDraw(cx, P, t) {
  for (let i = rgGh.length - 1; i >= 0; i--) {
    const q = rgGh[i], a = (t - q.at) / 300; if (a >= 1 || a < 0) { if (a >= 1) rgGh.splice(i, 1); continue; }
    const [x, y] = P(q.x, q.y);
    cx.save(); cx.globalAlpha = (rgSt.tier >= 4 ? 0.62 : rgSt.tier ? 0.5 : 0.36) * (1 - a); cx.drawImage(q.c, x - RG_GW / 2, y - (RG_GH - 40), RG_GW, RG_GH); cx.restore();
  }
}
// 몹 위 한 겹(몹 그리기 판 안에서) — 밀림: 미끄러지는 동안 뒤로 바람결 / 서리: 보랏빛(그림 일반 몹은 몸을 물들이고 · 짐승 · 정예는 둘레 빛) · 발밑 서리
function rgMobFx(cx, F, m, x, y, z, ts, ch, atk, hurt, sc) {
  if (opt.gfx === 'low' || (m.kbAt === undefined && m.slowAt === undefined)) return;
  const tau = rgTau(F), sz = sc * (m.kind === 'boss' ? 1.3 : 1);
  if (m.kbAt !== undefined) {
    const d = tau - m.kbAt;
    if (d >= 0 && d < 220) {   // 바람결 — 밀려나는 반대쪽(무인 쪽)으로 짧은 줄 셋
      const dir = Math.sign(m.x - F.hero.x) || 1, fa = 1 - d / 220, h = mobHeight(m, ch) * sz, col = rgSt.tier ? advPal('bow', rgSt.tier).c2 : '#ffffff';
      cx.save(); cx.globalAlpha *= 0.65 * fa; cx.strokeStyle = col; cx.lineWidth = 2 * sc; cx.lineCap = 'round';
      for (let j = 0; j < 3; j++) { const yy = y - h * (0.3 + j * 0.2), x0 = x - dir * (h * 0.22 + j * 5 * sc), len = (16 + 10 * ((j + 1) % 2)) * sc * (0.6 + fa); cx.beginPath(); cx.moveTo(x0, yy); cx.lineTo(x0 - dir * len, yy); cx.stroke(); }
      cx.restore();
    }
  }
  if (m.slowAt !== undefined) {
    const a0 = tau - m.slowAt, a1 = m.slowUntil - tau, v = a0 < 0 || a1 < -220 ? 0 : Math.min(1, a0 / 80) * Math.min(1, (a1 + 220) / 220);
    if (v > 0) {
      rgSt.frost++;
      if (m.kind === 'mob') { cx.save(); cx.globalAlpha *= 0.55 * v; drawMob(cx, x, y, m, z, { t: ts + m.id, flip: m.dir < 0, moving: !!m.moving, ch, atk, hurt, scale: sz, filt: RG_FROST }); cx.restore(); }
      else { const h = mobHeight(m, ch) * sz, dot = rgDot('rgba(196,170,255,0.5)'); if (dot) { cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha *= v; cx.drawImage(dot, x - h * 0.6, y - h * 1.05, h * 1.2, h * 1.2); cx.restore(); } }
      const w = 30 * sz; cx.save(); cx.globalAlpha *= 0.7 * v; cx.strokeStyle = '#e9d5ff'; cx.lineWidth = 1.6 * sc; cx.beginPath(); cx.ellipse(x, y, w, w * 0.28, 0, 0, 7); cx.stroke();
      cx.fillStyle = '#f5f3ff'; cx.beginPath(); for (let j = 0; j < 5; j++) { const an = j * 1.257 + ts * 0.8, rx = x + Math.cos(an) * w * 0.9, ry = y - Math.abs(Math.sin(an * 1.7)) * 26 * sz - 4; cx.moveTo(rx, ry - 3 * sc); cx.lineTo(rx + 2 * sc, ry); cx.lineTo(rx, ry + 3 * sc); cx.lineTo(rx - 2 * sc, ry); cx.closePath(); } cx.fill();
      cx.restore();
    }
  }
}
// v632 자동 사냥 — 멀리 있는 몹을 새로 고르면 그 발밑에 옅은 꺾쇠가 0.9초 떴다 사라진다(어디로 가는지 보이게).
//   바로 앞 몹 · 수동 · 그래픽 낮음 · 절전이면 안 그림. amSt: 시험 손잡이(고른 수 · 그린 수 · 돌아섬)
let amT = { id: -1, at: -1e9, far: false }, amFace = 0;
const amSt = { picks: 0, marks: 0, turns: 0, dashes: 0 };
function amMark(cx, F, P, lx, ly, k, t) {
  const H = F.hero;
  if ((H.face || 1) !== amFace) { if (amFace) amSt.turns++; amFace = H.face || 1; }
  if (H.target !== amT.id) {
    const m0 = F.mobs.find((o) => o.id === H.target);
    amT = { id: H.target, at: t, far: !!m0 && (Math.abs(m0.x - H.x) > JOBS[H.job].range * 1.2 || Math.abs(m0.y - H.y) > 500) };
    if (m0) { amSt.picks++; if (amT.far && F.auto && opt.gfx !== 'low' && !saverOn) amSt.marks++; }
  }
  if (!F.auto || !amT.far || opt.gfx === 'low' || saverOn) return;
  const a = (t - amT.at) / 900; if (a < 0 || a >= 1) return;
  const m = F.mobs.find((o) => o.id === amT.id); if (!m) return;
  const [x, y] = P(lx(m), ly(m)), w = 30 * k * (1.3 - 0.3 * Math.min(1, a * 4)), h = w * 0.32;
  cx.save(); cx.globalAlpha = 0.6 * (a < 0.15 ? a / 0.15 : (1 - a) / 0.85); cx.strokeStyle = '#fde68a'; cx.lineWidth = 2 * k; cx.lineCap = 'round';
  for (const s0 of [0.12, 1.12]) { cx.beginPath(); cx.ellipse(x, y, w, h, 0, Math.PI * s0, Math.PI * (s0 + 0.76)); cx.stroke(); }
  cx.restore();
}
// 원거리면 카메라가 표적 쪽을 내다본다(뒤로 뛰면 걷는 방향이 반대라 화면이 표적 반대쪽으로 쏠리던 것)
function rgLookDir(F, d) {
  if (!rgRanged(F)) return d;
  const H = F.hero, tg = F.mobs.find((m) => m.id === H.target);
  if (!tg || Math.abs(tg.y - H.y) > 500 || Math.abs(tg.x - H.x) < 300 || Math.abs(tg.x - H.x) > JOBS[H.job].range * 1.3) return d;
  const s2 = Math.sign(tg.x - H.x); if (s2 !== d) rgSt.dirFix++;
  return s2;
}
// 무인 · 몹 위에 한 번(drawImpacts 뒤) — 탁 불꽃 · 흙 · 발밑 고리 · 불티 / 시험용 표적과의 화면 거리
function rgDraw(cx, F, P, k, s, t) {
  { const H = F.hero, tg = rgRanged(F) ? F.mobs.find((m) => m.id === H.target) : null; rgSt.dpx = tg && Math.abs(tg.y - H.y) <= 500 ? Math.abs(rgLx(tg) - rgLx(H)) * s : null; }
  for (let i = rgFx.length - 1; i >= 0; i--) {
    const f = rgFx[i], life = f.k === 'thunk' ? 150 : f.k === 'kick' ? 300 : f.k === 'ring' ? 320 : 420, a = (t - f.at) / life;
    if (a >= 1) { rgFx.splice(i, 1); continue; }
    if (a < 0 || opt.gfx === 'low') continue;
    const [x, y] = P(f.x, f.y);
    cx.save();
    if (f.k === 'thunk') {   // 탁 — 작은 흰 속(번지는 빛) · 짧은 살 여섯(전직 빛깔) · 화살이 박힌 쪽으로 조금 쏠림
      const z = k * (f.big ? 1.2 : 1) * (1 + (ADV_S[rgSt.tier] - 1) * 0.5), fa = 1 - a, rc = (5 + 3 * fa) * z, dot = rgDot(f.col2);
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.9 * fa;
      if (dot) cx.drawImage(dot, x - rc, y - rc, rc * 2, rc * 2);
      cx.strokeStyle = f.col; cx.lineWidth = 1.8 * k; cx.lineCap = 'round'; cx.beginPath();
      for (let j = 0; j < 6; j++) { const an = (j / 6) * Math.PI * 2 + (f.dir > 0 ? 0.26 : -0.26), r0 = (3 + 4 * a) * z, r1 = (9 + 9 * a + (j % 2) * 4) * z; cx.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); cx.lineTo(x + Math.cos(an) * r1 - f.dir * 2 * k, y + Math.sin(an) * r1); }
      cx.stroke();
    } else if (f.k === 'kick') {   // 발밑 흙 — 밀려나는 쪽 반대로 두세 줌 튄다
      cx.fillStyle = '#d8cbb0'; cx.globalAlpha = 0.5 * (1 - a); cx.beginPath();
      for (let j = 0; j < (f.big ? 4 : 3); j++) { const dx = -f.dir * (8 + j * 7) * k * a, dy = -(10 + j * 4) * k * Math.sin(Math.PI * Math.min(1, a * 1.2)), rr = (2.2 + j * 0.6) * k * (1 - a * 0.4); cx.moveTo(x + dx + rr, y + dy); cx.arc(x + dx, y + dy, rr, 0, 7); }
      cx.fill();
    } else if (f.k === 'ring') {   // 발밑 고리(2차+) — 납작하게 퍼진다
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.8 * (1 - a); cx.strokeStyle = f.col; cx.lineWidth = (f.big ? 3 : 2) * k * (1 - a * 0.5); cx.beginPath(); cx.ellipse(x, y, (18 + 46 * a) * k * (f.big ? 1.3 : 1), (5 + 12 * a) * k, 0, 0, 7); cx.stroke();
    } else if (f.k === 'spark') {   // 불티(4차+) — 뛰는 쪽으로 흩날리며 사라진다
      cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 1 - a; cx.fillStyle = f.col; const dx = f.dir * (14 + (f.sd % 5) * 9) * k * a, dy = -(8 + (f.sd % 3) * 10) * k * a; cx.beginPath(); cx.arc(x + dx, y + dy, 2.2 * k * (1 - a * 0.6), 0, 7); cx.fill();
    }
    cx.restore();
  }
}
// v795 큰 무공(3차부터)이 터지는 동안 배경만 어둡게 — 빠르게 깔리고(0.07초) 천천히 걷힌다(0.45초). 그래픽 낮음 · 움직임 줄이기면 없음
let fxDim = 0;
function fxDimStep(t, fdt, ch) {
  let w = 0; if (opt.gfx !== 'low' && !RM?.matches) for (const f of skillFx) { const a = t - f.at; if (f.id && f.shape !== 'buff' && a >= 0 && a < 620) w = Math.max(w, dimFor(skillById(f.id)?.tier || 0, ch)); }
  fxDim += (w - fxDim) * (1 - Math.exp(-fdt / (w > fxDim ? 70 : 450))); return fxDim < 0.006 ? (fxDim = 0) : fxDim;
}
// v791 풍경 알갱이의 양 — 그래픽 낮음 · 움직임 줄이기면 0. 화면이 느려지면(평균 30ms 넘게) 절반, 그래도 느리면(45ms) 끈다. 빨라지면 6초 뒤 한 단씩 되돌린다
const RM = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null, scSt = { ema: 16, lv: 2, at: 0, up: 0, wait: 6000, force: null };
function sceneQ(fdt, t) {
  if (scSt.force !== null) return scSt.force;
  if (opt.gfx === 'low' || RM?.matches) return 0;
  scSt.ema += (fdt - scSt.ema) * 0.04;
  if (t - scSt.at > 1500 && scSt.ema > (scSt.lv === 2 ? 30 : 45) && scSt.lv > 0) { if (scSt.up && t - scSt.up < 20000) scSt.wait = Math.min(600000, scSt.wait * 4); scSt.lv--; scSt.at = t; scSt.ema = 24; }   // 되살렸다가 또 느려지면 다음엔 네 배 더 기다린다 — 알갱이가 생겼다 없어졌다 하지 않게
  else if (t - scSt.at > scSt.wait && scSt.ema < 21 && scSt.lv < 2) { scSt.lv++; scSt.at = scSt.up = t; }
  return scSt.lv / 2;
}
function draw() {
  const r = { width: cv.clientWidth, height: cv.clientHeight }, dpr = opt.gfx === 'low' ? 1 : Math.min(2, pxr());
  if (opt.gfx === 'low') { dust.length = 0; coins.length = 0; }
  if (cv.width !== Math.round(r.width * dpr)) { cv.width = Math.round(r.width * dpr); cv.height = Math.round(r.height * dpr); }
  const t = now(), KH = bossFeel.kill, held = !!(KH && KH.F && t - KH.at < 560);   // 두목 마지막 일격: 0.56초 동안은 끝난 두목전 장면을 그대로 둔다(바로 사냥터로 넘어가면 쓰러지는 모습 · 파편이 안 보인다) — 엔진은 그대로 다음 싸움을 돈다
  const F = held ? KH.F : g.ensureFight(); if (!F) return;
  const W = r.width, Hh = r.height, ts = t / 1000, map = F.def.map;
  const fdt = Math.min(100, Math.max(1, t - (lastDraw || t - 16))); lastDraw = t;
  const zLv = held && F.def.boss && !F.def.raid ? F.def.lv : g.zoneLv();   // 붙잡아 둔 두목전 장면은 그 칸의 배경 · 몹 그림으로(장 두목을 잡으면 칸이 먼저 다음 장으로 넘어가 있다)
  const z = zoneFor(zLv);
  // 가까이 당겨 본다: 화면 너비에 약 15미터 — 무인을 가로 · 세로로 따라감(맵은 화면보다 넓고 높다)
  // 세로 화면이면 아래 조작 받침(168px)을 빼고, 가로로 너무 당겨지지 않게 넓게 본다
  const port = Hh > W * 1.1, dock = port ? 150 : 0;   // 아래 창 단추 줄 · 무공 줄
  const s0 = port ? Math.max(W / 8500, (Hh - dock) / 13000) : Math.max(W / 15000, Hh / 9000);
  // 낮은 가로 화면(폰)에서는 사냥터를 더 당겨 본다 — 무인 · 몹 · 발판이 같은 비율로 커진다(거리는 그대로, 보이는 폭만 줄어듦).
  // 두목 · 던전은 예고 범위가 넓어 그대로 두고, 오갈 때는 0.3초쯤 걸쳐 부드럽게 바뀐다
  const zWant = !port && Hh < 450 && !g.bossFight && !g.dg ? Math.max(0.85, Math.min(FIELD_ZOOM, Hh / 5400 / s0)) : 1;   // v853 아주 납작한 화면(주소창이 뜬 가로 손전화)은 높이에 맞춰 덜 당긴다 — 무인 키가 화면의 4분의 1을 넘어 머리가 위쪽 줄 뒤로 갔다
  if (fieldZoom === null) fieldZoom = zWant; else fieldZoom += (zWant - fieldZoom) * (1 - Math.exp(-fdt / 90));
  if (Math.abs(zWant - fieldZoom) < 0.002) fieldZoom = zWant;
  const s = s0 * fieldZoom, k = Math.min(1.25, Math.max(0.7, s0 / 0.05)) * fieldZoom;
  const viewW = W / s, viewH = Hh / s;
  const al = held ? 1 : Math.max(0, Math.min(1, acc / 50));
  const lx = (o) => (o.px === undefined ? o.x : o.px + (o.x - o.px) * al), ly = (o) => (o.py === undefined ? o.y : o.py + (o.y - o.py) * al);
  // 보는 쪽을 조금 더 넓게(앞을 내다봄) — 돌아서면 천천히 넘어간다
  // v506 앞을 내다보는 몫은 「걸어가는 쪽」으로만, 천천히(1초) — 제자리에서 몹 따라 돌아설 때마다 화면이 출렁이지 않게
  const hvx = F.hero.px === undefined ? 0 : F.hero.x - F.hero.px;
  if (Math.abs(hvx) > 20) lookDir = Math.sign(hvx);
  lookDir = rgLookDir(F, lookDir);   // v628 원거리는 표적 쪽을 내다본다
  const lowH = !port && Hh < 450;   // v853 낮은 가로 화면(손전화)
  lookAhead += (lookDir * viewW * (lowH ? 0.05 : 0.1) - lookAhead) * (1 - Math.exp(-fdt / 1000));
  const camLo = -viewW * CAM_PAD.l, camHi = Math.max(camLo, map.w - viewW + viewW * CAM_PAD.r);   // v668 끝에서도 무인이 왼쪽 아래 카드 · 오른쪽 아래 무공 단추 뒤로 숨지 않게 조금 넘어 본다
  const wantX = Math.max(camLo, Math.min(camHi, lx(F.hero) - viewW / 2 + lookAhead));
  const baseY = port ? Hh - dock - 36 : Hh * 0.8;   // 가로: 아래 20%는 무공 덩어리 · 조작 자리   // 바닥(높이 0)이 그려질 화면 높이 — 아래 패널 위
  // v512 위아래는 「서 있는 발판」만 따라간다 — 뛰는 동안엔 그대로, 내려선 뒤 천천히(0.35초). 무인이 화면 위 15% 밖으로 나가면 그때만 바로 따라감
  if (F.hero.plat >= 0) footY = map.plats[F.hero.plat]?.y ?? F.hero.y;
  // v805 무인의 머리가 위쪽 줄(칸 · 두목 띠) 뒤로 숨기 전에 따라 올라간다 — 그 선을 넘은 만큼만(뛸 때마다 출렁이지 않게)
  const topY = port ? Hh * 0.15 : (lowH ? Math.min(Hh * 0.47, 72 + 84 * k) : Math.min(Hh * 0.36, 60 + 84 * k)), hold = ly(F.hero) - (baseY - topY) / s, outTop = (camSy ?? 0) < hold;
  // v853 뛰어내릴 때도 — 발이 화면 68% 선 아래로 가면 바로 따라 내려간다(전엔 내려선 뒤에야 움직여서 무인이 아래 메뉴 뒤 · 화면 밖으로 떨어졌다 올라왔다)
  const sink = Math.max(0, ly(F.hero) - (Hh * 0.12) / s), outBot = !port && (camSy ?? 0) > sink;
  const wantY = Math.max(0, Math.min(Math.max(0, map.h - baseY / s), port ? Infinity : sink, Math.max(footY - viewH * 0.3, hold)));
  // 살짝 늦게 따라감 — 프레임 수와 상관없이 같은 빠르기(60·120Hz 모두)
  if (camSm === null || Math.abs(camSm - wantX) > viewW) camSm = wantX; else camSm += (wantX - camSm) * (1 - Math.exp(-fdt / 95));
  // 무인은 늘 화면 가로 20~80% 안(달리면 끝으로 밀려나던 것)
  { const hxw = lx(F.hero), lo = hxw - viewW * 0.8, hi = hxw - viewW * 0.2; camSm = Math.max(Math.max(camLo, lo), Math.min(Math.min(camHi, hi), camSm)); }
  if (camSy === null || Math.abs(camSy - wantY) > viewH) camSy = wantY; else camSy += (wantY - camSy) * (1 - Math.exp(-fdt / (outTop ? 70 : outBot ? 80 : 350)));
  const camX = camSm, camY = camSy; heroScrR = (lx(F.hero) - camSm) / viewW;   // v668 시험 손잡이(화면 가로 몇 % 자리)
  const P = (x, y) => [(x - camX) * s, baseY - (y - camY) * s];
  cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  // 흔들림: 마구잡이가 아니라 잦아드는 물결(눈이 덜 피곤하다)
  if (opt.shake && t < shakeUntil) { const q = ((shakeUntil - t) / 450) * 6; cx.translate(Math.sin(t * 0.09) * q, Math.cos(t * 0.113) * q * 0.7); }
  // 큰 무공(4 · 5차)이 터지면 무인 쪽으로 살짝 당겨졌다 돌아온다
  // 차수가 높을수록 크게(1차 2% … 5차 6%) — 빠르게 당겼다(0.2) 느리게 풀린다. 0.16초(4 · 5차 0.24초)
  const zp = punchNow(t);
  if (opt.shake && zp > 0) { const [zx, zy] = P(lx(F.hero), ly(F.hero) + 900), zz = 1 + zp; cx.translate(zx, zy); cx.scale(zz, zz); cx.translate(-zx, -zy); }
  poCam(cx, P, lx(F.hero), ly(F.hero), t);   // v628 무공 카메라 — 4 · 5차 모으며 당김 · 3차+ 내지를 때 툭(r13-pose)
  const ch = chapterOf(zLv); preloadChapter(ch, performance.now() > 20000); preloadMobs(ch);   // v846 들어온 첫 20초는 지금 장의 그림부터(다음 장은 그 뒤)
  { const T = g.stage(); for (const n of [T.idx, T.top]) if (n % 10 === 9 || n % 10 === 0) chbImg(chapterOf(n)); }   // v850 장 두목 등장 그림 — 9칸부터 미리(전엔 싸움이 시작돼야 불러서 처음 만날 땐 그림 없이 이름만 떴다)
  if (g.farming()) { const c3 = chapterOf(g.stage().top); if (c3 !== ch) { preloadChapter(c3); preloadMobs(c3); } }   // v838 사냥 칸 → 최고 칸은 한 번에 여러 칸 — 장이 바뀌어도 그림이 먼저 와 있게
  if (held) { const c2 = chapterOf(g.zoneLv()); if (c2 !== ch) { preloadChapter(c2); preloadMobs(c2); } }   // 넘어갈 장 그림은 붙잡아 둔 동안 미리 불러 둔다
  drawPaintedBack(cx, W, Hh, ch, camX * s, z, camY * s);
  const scQ = scSt.q = sceneQ(fdt, t); if (scQ > 0) sceneBack(cx, W, Hh, P(0, 0)[1], ch, ts, camX * s, k, scQ);   // v791
  { const dv = fxDimStep(t, fdt, ch); if (dv > 0.01) { cx.fillStyle = `rgba(12,14,34,${dv.toFixed(3)})`; cx.fillRect(-20, -20, W + 40, Hh + 40); } }   // v795 큰 무공 동안 배경만 어둡게
  // 바닥 아래는 어둡게 채우고, 발판은 장마다 그린 그림
  const [, gy] = P(0, 0);
  drawEarth(cx, W, gy, Hh, ch, 62 * k, camX * s);
  map.plats.forEach((p, i) => { const [x0, y] = P(p.x0, p.y), [x1] = P(p.x1, p.y); if (x1 < -20 || x0 > W + 20) return; drawPaintedLedge(cx, x0, x1, y, ch, z, (i === 0 ? 62 : 46) * k, i === 0, W); });
  // 두목 예고 — 땅에 붉은 범위가 차오르고(다 차면 터짐) 패턴 그림이 희미하게 · 이름
  for (const [id, q] of tells) {
    if (!F.mobs.some((m) => m.id === id) || t - q.at > q.dur + 200) { tells.delete(id); continue; }
    const A = BOSS_ART[q.pat] || BOSS_ART[CB_PATS[q.pat]?.art] || BOSS_ART.orb, pr = Math.min(1, (t - q.at) / q.dur);
    if (q.pat === 'summon') continue;
    const gx = 'low' !== opt.gfx, nm = BOSS_PATS.find((b) => b.id === q.pat)?.name || CB_PATS[q.pat]?.name || '';
    if (q.safe) { tellUlt(cx, { s0: P(q.safe[0], 0)[0], s1: P(q.safe[1], 0)[0], W, H: Hh, gy, p: pr, t: ts, k, left: Math.max(0, (q.dur - (t - q.at)) / 1000), minY: Math.min(Hh * 0.4, 158) }); continue; }   // v532 필살 · v793 그림
    const [x0, y0] = P(q.x - q.w / 2, q.y), [x1] = P(q.x + q.w / 2, q.y);
    tellZone(cx, { x0, x1, y: y0, hh: 150 * k, p: pr, t: ts, k, col: A.col, im: gx ? oldImg(A.tell) : null, name: nm && `${nm}!`, minY: Math.min(Hh * 0.4, 158) });   // v793
  }
  const H = F.hero, sc = 0.8 * k;
  { const ds = $('ds'); if (ds) { const on = !!(g.bossFight || g.dg); if (ds.classList.contains('hidden') === on) ds.classList.toggle('hidden', !on); if (on) ds.style.setProperty('--cd', Math.max(0, ((H.dashReady || 0) - F.t) / DASH.cdMs).toFixed(3)); }
    const pb = $('pbuf'), left2 = (H.perfUntil || 0) - F.t; if (pb) { const v = left2 > 0 && (g.bossFight || g.dg); pb.classList.toggle('hidden', !v); if (v) pb.textContent = `피해 ×${DASH.buffX} · ${(left2 / 1000).toFixed(1)}초`; } }   // v546 회피 단추 — 두목 · 던전 싸움에서만 · 쿨타임 그늘
  heroRun = H.act === 'run' || (H.px !== undefined && H.px !== H.x && H.plat >= 0) ? 6 : Math.max(0, heroRun - 1);
  heroTs += (fdt / 1000) * (H.act === 'run' && H.plat >= 0 ? Math.max(0.42, Math.min(1, (H.spd || 0) / 1000)) : 1);   // v856 발놀림은 몸이 간 만큼 — 걸을 때 다리만 빨리 돌아 미끄러지지 않게
  if (rgFrame(F)) heroRun = 0;   // v628 뒤로 뛰는 동안은 달리기 몸짓 없음
  if (F !== lastFight) { if (lastFight) { stageFadeAt = t; const T2 = g.stage(); stageBoss = !!g.bossFight; stageBanner = g.dg || g.bossFight?.def?.chb ? '' : g.bossFight ? '두목전' : `Stage ${((T2.idx - 1) % 10) + 1}/10`; const bm = stageBoss && F.mobs.find((m) => m.kind === 'boss'); stageSub = bm ? mobName(bm, z, ch) : document.getElementById('chap')?.textContent || ''; } lastFight = F; firstSeen.clear(); lastNext.clear(); atkAt.clear(); hpLag.clear(); corpses.length = 0; mobHit.clear(); mobCrit.clear(); impacts.length = 0; debris.length = 0; shocks.length = 0; mobSk.clear(); }   // 싸움이 바뀌면(두목전 · 칸 이동) 몹 번호가 새로 시작
  // 쓰러지는 몹(처치된 뒤 0.5초) — 뒤로 넘어가며 흐려지고 가라앉는다
  drawShocks(cx, P, k, t);
  klCorpses(cx, P, s, k, t, W, Hh, z, ch, sc, ts, F);   // v628 날려보내기(두목 · 그래픽 낮음은 예전처럼 넘어지며 흐려짐)
  // v6xx 따르는 무리 — 동료(사람)는 작은 무인으로 무인 뒤 땅에, 영물(짐승)은 그 뒤 조금 높이(나는 것은 공중에). 몹 · 무인보다 먼저 그려 체력 줄 · 무인을 가리지 않는다
  drawFollowers(cx, F, H, k, sc, t, ts, fdt, W, (x) => (x - camX) * s, (y) => baseY - (y - camY) * s, lx, ly);
  amMark(cx, F, P, lx, ly, k, t);   // v632 자동 표적 꺾쇠(몹 발밑 · 몹보다 먼저)
  for (const m of F.mobs) {
    const [x, y] = P(lx(m), ly(m)); if (x < -120 || x > W + 120) continue;   // 화면 밖은 안 그린다
    // 나타남: 0.3초 동안 흐릿하게 내려앉음(먼지)
    let seen = firstSeen.get(m.id); if (seen === undefined) { seen = m.bornAt > 0 ? t : t - 1000; firstSeen.set(m.id, seen); if (m.bornAt > 0) dust.push({ x: m.x, y: m.y, at: t, land: 1 }); }
    const sa = Math.min(1, (t - seen) / 300);
    // 공격 몸짓: 엔진이 다음 공격 시각을 미루는 순간 = 방금 쳤다
    const pn = lastNext.get(m.id); if (pn !== undefined && m.nextAtk > pn) atkAt.set(m.id, t); lastNext.set(m.id, m.nextAtk);
    const aa = (t - (atkAt.get(m.id) ?? -1e9)) / 380, atk = aa >= 0 && aa < 1 ? aa : 0;
    // 맞음: 번쩍(0.07초) · 뒤로 젖혀짐 · 반대쪽으로 밀림
    const ha = t - (mobHit.get(m.id) || -1e9), crq = Math.abs(t - (mobCrit.get(m.id) || -1e9) - Math.max(0, ha)) < 60 ? 1.7 : 1, hurt = ha >= 0 && ha < 200 ? Math.min(1.6, (1 - ha / 200) * crq) : 0, skv = mobSk.get(m.id), skT = skv && Math.abs(skv[0] - (t - ha)) < 60 ? skv[1] : 0, kd = 140 + skT * 16, kx = ha >= 0 && ha < kd ? Math.sign(m.x - H.x || 1) * (m.kind === 'boss' ? 2 : m.kind === 'elite' ? 4 : 7) * Math.min(3.4, crq * (1 + skT * 0.35)) * k * (1 - ha / kd) ** (skT ? 2 : 1) : 0;   // 두목 · 정예는 덜 밀린다 · 무공은 차수만큼 더 멀리(1차 ×1.35 … 5차 ×2.75), 튕겼다 서서히 돌아온다
    const mw = m.moving && m.plat >= 0 && !(m.vy);
    cx.save();
    if (sa < 1) { cx.globalAlpha = sa; cx.translate(0, -(1 - sa) * 14 * k); }
    else { const ls = t - seen - 300; if (ls >= 0 && ls < 170) { const q = Math.sin((ls / 170) * Math.PI) * 0.1; cx.translate(x, y); cx.scale(1 + q * 0.8, 1 - q); cx.translate(-x, -y); } }   // v597 내려앉으며 한 번 납작
    if (mw) { cx.translate(x + kx, y); cx.rotate(Math.sin((ts + m.id) * 11) * 0.05); cx.translate(-(x + kx), -y); }   // 걸음마다 발을 축으로 몸이 좌우로 실린다
    if (opt.gfx !== 'low') { const bh = mobHeight(m, ch) * sc * (m.kind === 'boss' ? 1.3 : 1); backShade(cx, x + kx, y - bh * 0.48, bh * 1.15, bh * 1.35, ch, sa); }   // v795 밝은 장에서 몹이 배경에 묻히지 않게
    const flash = ha >= 0 && ha < 70;
    drawMob(cx, x + kx, y, m, z, { t: ts + m.id, flip: m.dir < 0, moving: !!m.moving, ch, atk, hurt, scale: sc * (m.kind === 'boss' ? 1.3 : 1), filt: flash ? 'brightness(2.2) saturate(0.4)' : '' });
    // 무력화 · 약점 노출 동안 두목 몸에 흰 금빛 기운이 맥동한다(상태가 끝나면 사라짐)
    const bst = m.kind === 'boss' && opt.gfx !== 'low' && (m.stunUntil > F.t || !!(F.def.wb && F.wbW));
    if (bst) { cx.globalCompositeOperation = 'lighter'; cx.globalAlpha *= 0.3 + 0.22 * Math.sin(t * 0.012); drawMob(cx, x + kx, y, m, z, { t: ts + m.id, flip: m.dir < 0, moving: !!m.moving, ch, atk, hurt, scale: sc * 1.3, filt: 'sepia(1) saturate(2.4) brightness(1.5)' }); }
    rgMobFx(cx, F, m, x + kx, y, z, ts, ch, atk, hurt, sc);   // v628 화살 밀림 · 기탄 서리
    cx.restore();
    if (m.kind === 'boss' && opt.gfx !== 'low') {
      const hh = mobHeight(m, ch) * sc * 1.3 * 0.5;
      if (bst) { const pu = (t % 900) / 900; cx.save(); cx.globalCompositeOperation = 'lighter'; cx.strokeStyle = '#ffe9a8'; cx.globalAlpha = (1 - pu) * 0.7; cx.lineWidth = 2.5 * k; cx.beginPath(); cx.ellipse(x, y, (30 + pu * 46) * k, (9 + pu * 14) * k, 0, 0, 7); cx.stroke(); cx.restore(); }
      const ba = (t - bossFeel.burstAt) / 380;
      if (ba >= 0 && ba < 1) {   // 터지는 순간 — 두목에게서 사방으로 빛줄기
        const e = 1 - Math.pow(1 - ba, 3); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.translate(x, y - hh); cx.lineCap = 'round';
        for (let j = 0; j < 18; j++) { const ang = (j / 18) * Math.PI * 2 + 0.17, r1 = (26 + e * (150 + (j * 53 % 70))) * k, r0 = Math.max(18 * k, r1 - (1 - ba) * 70 * k); cx.globalAlpha = (1 - ba) * (j % 2 ? 0.95 : 0.6); cx.strokeStyle = j % 2 ? '#ffffff' : '#ffd56a'; cx.lineWidth = (j % 2 ? 3.2 : 2) * k * (1 - ba * 0.5); cx.beginPath(); cx.moveTo(Math.cos(ang) * r0, Math.sin(ang) * r0); cx.lineTo(Math.cos(ang) * r1, Math.sin(ang) * r1); cx.stroke(); }
        cx.globalAlpha = (1 - ba) * 0.8; cx.strokeStyle = '#fff6dc'; cx.lineWidth = (1 - ba) * 6 * k + 0.5; cx.beginPath(); cx.arc(0, 0, (20 + e * 90) * k, 0, 7); cx.stroke(); cx.restore();
      }
    }
    if (mw && m.kind !== 'mob' && t - (m.dustAt || 0) > 260) { m.dustAt = t; dust.push({ x: lx(m) - (m.dir || 1) * 250, y: ly(m), at: t, dir: m.dir || 1 }); }
    const top = (mobHeight(m, ch) + 10) * sc * (m.kind === 'boss' ? 1.3 : 1), bw = (m.kind === 'boss' ? 90 : 34) * k;
    if (m.hp < m.st.hp || m.kind !== 'mob') {
      // 체력 줄: 잃은 몫은 흰 줄로 남았다가 천천히 따라 줄어든다
      // 깎인 몫은 흰 줄로 0.25초 머물다(그래픽 낮음이면 바로) 금빛으로 바뀌며 따라 줄어든다. 두목 줄은 맞을 때 떨리고 큰 타격엔 테두리가 번쩍
      const r = Math.max(0, m.hp / m.st.hp), low = opt.gfx === 'low', isB = m.kind === 'boss' && !low;
      let L = hpLag.get(m.id); if (!L) hpLag.set(m.id, L = { v: 1, r: 1, hold: 0 });
      if (r < L.r - 1e-9 && t >= L.hold && L.v - L.r < 0.004 && !low) L.hold = t + 250;
      L.r = r; if (L.v < r) L.v = r; const held = t < L.hold;
      if (!held) L.v = Math.max(r, L.v - Math.max(0.012, (L.v - r) * 0.1) * (fdt / 16));
      const sa = isB ? t - bossFeel.shakeAt : -1, q = sa >= 0 && sa < 120 && opt.shake ? bossFeel.amp * (1 - sa / 120) : 0, bx = x - bw / 2 + (q ? Math.sin(sa * 0.16) * q : 0), by = y - top + (q ? Math.cos(sa * 0.21) * q * 0.5 : 0), bh = isB ? 5 : 4;
      cx.fillStyle = '#000a'; cx.fillRect(bx, by, bw, bh); cx.fillStyle = low ? '#fff8' : held ? '#ffffff' : '#ffd56ad0'; cx.fillRect(bx, by, bw * L.v, bh);
      cx.fillStyle = m.kind === 'boss' ? '#f59e0b' : '#e0436a'; cx.fillRect(bx, by, bw * r, bh);
      if (isB) { const fa = (t - bossFeel.flashAt) / 150; if (fa >= 0 && fa < 1) { cx.save(); cx.globalAlpha = 1 - fa; cx.strokeStyle = '#fff'; cx.lineWidth = 2; cx.strokeRect(bx - 1.5, by - 1.5, bw + 3, bh + 3); cx.restore(); } }
    }
    if (m.kind !== 'mob' && !(m.kind === 'boss' && (g.bossFight || g.dg))) { const nm = mobName(m, z, ch); cx.font = 'bold 11px system-ui'; cx.textAlign = 'center'; cx.fillStyle = m.kind === 'boss' ? '#fde68a' : '#e9d5ff'; cx.strokeStyle = '#000'; cx.lineWidth = 3; cx.strokeText(nm, x, y - top - 4); cx.fillText(nm, x, y - top - 4); }
  }
  // 무공 연출 — 모양마다(일직선 검기 · 부채꼴 베기 · 주변 폭발 · 하늘에서 쏟아짐 · 버프 기운)
  const [hx, hy] = P(lx(H), ly(H));
  window.__cam = [camX, camY, hx, hy, t, s, H.plat, H.face || 1];   // 시험용(모션 측정)
  pvCam = [hx, hy, sc, W, Hh, dpr];   // v830 창 머리의 싸움 띠가 읽는다
  heroAt = [hx + cv.offsetLeft, hy - 100 * sc + cv.offsetTop];   // v624 레벨 업 「Lv n!」 자리(머리 위)
  for (let i = skillFx.length - 1; i >= 0; i--) {
    const f = skillFx[i], sk = skillById(f.id), col = sk?.col || '#ffe9a8';
    const life = f.id ? sk2Life(f) : f.shape === 'rain' ? 800 : f.shape === 'circle' ? 560 : f.shape === 'buff' ? 900 : f.shape === 'hit' ? 240 : f.shape === 'ring' ? 380 : f.shape === 'boss' ? 700 : f.shape === 'swing' ? 220 : 440, a = (t - f.at) / life;
    if (a > 1) { skillFx.splice(i, 1); continue; }
    if (a < 0) continue;
    if (f.shape === 'swing') {
      const [sx, sy] = P(f.x, f.y), [tx, ty] = P(f.tx, f.ty), jc = JOB_COL[f.job] || '#fff', ease = 1 - Math.pow(1 - a, 3);
      cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 1 - a;
      if (f.job === 'sword') {   // 앞으로 크게 긋는 호
        const im = tintImg('art/s2/fx/w-slash.webp', jc), w = 120 * k;
        cx.translate(sx + f.face * 34 * k, sy - 40 * k); cx.scale(f.face, 1); cx.rotate(-0.9 + ease * 1.3);
        if (im) cx.drawImage(im, -w * 0.2, -w / 2, w, w); else { cx.strokeStyle = jc; cx.lineWidth = 5 * k; cx.beginPath(); cx.arc(0, 0, 40 * k, -1, 1); cx.stroke(); }
      } else if (f.job === 'spear') {   // 창끝에서 표적까지 곧게 뻗는 찌르기
        const len = Math.max(60 * k, Math.abs(tx - sx)) * (0.4 + 0.6 * ease), y0 = sy - 42 * k;
        const gr = cx.createLinearGradient(sx, 0, sx + f.face * len, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.7, hexAlpha(jc, 0.8)); gr.addColorStop(1, '#fff');
        cx.fillStyle = gr; cx.beginPath(); cx.moveTo(sx, y0 - 4.5 * k); cx.lineTo(sx + f.face * len, y0); cx.lineTo(sx, y0 + 4.5 * k); cx.fill();
        cx.beginPath(); cx.moveTo(sx + f.face * len * 0.45, y0 - 11 * k); cx.lineTo(sx + f.face * (len + 16 * k), y0); cx.lineTo(sx + f.face * len * 0.45, y0 + 11 * k); cx.globalAlpha = (1 - a) * 0.6; cx.fill();
        const ring = tintImg('art/s2/fx/w-ring.webp', jc); if (ring) { const rw = 46 * k * (0.5 + ease); cx.globalAlpha = 1 - a; cx.drawImage(ring, tx - rw / 2, y0 - rw / 2, rw, rw); }   // 창끝이 닿는 자리
      } else {   // 권: 맞는 자리에 동그랗게 터지는 충격
        const im = tintImg('art/s2/fx/w-burst.webp', jc), w = 110 * k * (0.5 + ease);
        if (im) cx.drawImage(im, tx - w / 2, ty - 50 * k - w / 2, w, w); else { cx.fillStyle = jc; cx.beginPath(); cx.arc(tx, ty - 50 * k, w / 3, 0, 7); cx.fill(); }
      }
      cx.restore(); continue;
    }
    if (f.shape === 'boss') {   // 두목 패턴 터짐 — 지금 게임의 큰 그림(태극 · 꽃잎 폭풍 · 핏빛 · 흑구)을 범위 위에
      const A = BOSS_ART[f.pat] || BOSS_ART.orb, im = oldImg(A.burst), [bx, by] = P(f.x, f.y), w = Math.max(160 * k, f.w * s) * (0.7 + 0.4 * (1 - Math.pow(1 - a, 3)));
      cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a < 0.6 ? 1 : (1 - a) / 0.4;
      if (im) cx.drawImage(im, bx - w / 2, by - w * 0.75, w, w); else { cx.fillStyle = A.col; cx.beginPath(); cx.arc(bx, by - w * 0.3, w / 2, 0, 7); cx.fill(); }
      cx.restore(); continue;
    }
    if (f.shape === 'hit' && !fxImg(g.S.hero.job, 'hit')) continue;
    // 무인이 쓴 베기 · 부채꼴 · 주변 폭발 · 버프는 무인을 따라간다(쓴 자리에 남아 허공에 떠 보이지 않게). 하늘에서 쏟아지는 것과 맞은 불꽃은 땅 · 몹 자리에
    if (f.id && sk2Fx(cx, f, t - f.at, P(f.x ?? lx(H), f.y ?? ly(H)), [hx, hy], (f.R || 2000) * s, k, sk?.tier || 0)) continue;   // v628 무공 — 차수마다 PRE · REL · POST 움직임(쓴 자리 · 지금 무인 자리)
    const follow = f.hero && (f.shape === 'line' || f.shape === 'arc' || f.shape === 'circle' || f.shape === 'buff');
    drawSkillFx(cx, follow ? { ...f, hx: undefined, hy: undefined } : f, a, follow ? [hx, hy] : P(f.x, f.y), (f.R || 2000) * s, k, col, sk?.tier || 0);
  }
  // 버프 중이면 발밑 기운
  if (H.buffs?.length) { cx.save(); cx.globalAlpha = 0.35 + 0.15 * Math.sin(ts * 6); cx.strokeStyle = sk2Col(H.buffs[0].id); cx.lineWidth = 3 * k; cx.beginPath(); cx.ellipse(hx, hy, 34 * k, 10 * k, 0, 0, 7); cx.stroke(); cx.restore(); }
  // 동료 공격 빛 고리 — 몹 위에(따르는 무리는 몹 뒤에 그렸다)
  if (opt.gfx !== 'low') for (let i = 0; i < 5; i++) { const R = palRing[i]; if (!R.on) continue; R.on = false; const ring = tintImg('art/s2/fx/w-burst.webp', PAL_COL[i]); if (!ring) continue; const w = 90 * k * (0.6 + R.q); cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 1 - R.q; cx.drawImage(ring, R.x - w / 2, R.y - w / 2, w, w); cx.restore(); }
  drawImpacts(cx, P, k, t);   // v600
  baDraw(cx, P, k, t);   // v628 평타 진화 — 앞 빛 · 맞은 자리(r13-basic)
  rgDraw(cx, F, P, k, s, t);   // v628
  if (debris.length) drawDebris(cx, P, k, t, fdt);
  const hw = heroRun > 0 && H.plat >= 0;
  if (hw && t - lastDust > 230) { lastDust = t; dust.push({ x: lx(H) - H.face * 250, y: ly(H), at: t, dir: H.face }); }
  if (H.plat >= 0 && wasAir) dust.push({ x: lx(H), y: ly(H), at: t, land: 1 });   // 내려앉으면 흙먼지
  wasAir = H.plat < 0;
  // 흙먼지 — 발 뒤에서 피어 퍼지며 사라진다
  for (let i = dust.length - 1; i >= 0; i--) {
    const d = dust[i], a = (t - d.at) / DUST_MS[d.land ? 1 : 0]; if (a > 1) { dust.splice(i, 1); continue; }
    const [dx, dy] = P(d.x, d.y); if (dx < -60 || dx > W + 60) continue;
    cx.save(); puff(cx, dx, dy, Math.max(0, a), k, ch, d.land, d.at % 997, d.dir ?? H.face); cx.restore();   // v796
  }
  // 뛰어오름은 길게 늘였다가, 내려앉으면 납작하게 눌렸다 편다 · 돌아설 때는 몸이 얇아졌다 펴진다
  if (H.plat < 0 && !heroAirAt) heroAirAt = t; if (H.plat >= 0 && heroAirAt) { heroAirAt = 0; heroLandAt = t; }
  const land = Math.max(0, 1 - (t - heroLandAt) / 170), air = H.plat < 0 ? Math.min(1, Math.abs(H.vy || 0) / 11000) : 0;
  const sqx = 1 + land * 0.12 - air * 0.06, sqy = 1 - land * 0.12 + air * 0.08;
  if ((H.face || 1) !== heroFace) { heroTurnFrom = heroFace; heroFace = H.face || 1; heroTurnAt = t; }
  const tp = Math.min(1, (t - heroTurnAt) / 90), tv = heroTurnFrom + (heroFace - heroTurnFrom) * (tp * tp * (3 - 2 * tp)), turn = Math.sign(tv || heroFace) * Math.max(0.55, Math.abs(tv));   // v506 돌아설 때 종잇장처럼 얇아지지 않게(최소 55%)
  // v796 공중에 떠 있으면 그림자와 발밑 빛은 아래 땅에(높을수록 작고 옅게) — 전엔 발에 붙어 따라다녀 떠 있는 느낌이 없었다
  const wy = ly(H), wx = lx(H), under = H.plat >= 0 ? wy : map.plats.reduce((m, p) => (p.x0 <= wx && wx <= p.x1 && p.y <= wy + 60 && p.y > m ? p.y : m), 0), gapY = Math.max(0, wy - under), airOn = gapY > 130, shA = Math.max(0.3, 1 - gapY / 7000), shY = airOn ? P(0, under)[1] : hy;
  if (airOn) { cx.save(); cx.globalAlpha = 0.3 * shA; cx.fillStyle = '#000'; cx.beginPath(); cx.ellipse(hx + bodyDx + poOffNow[0], shY + 2 * sc, 24 * sc * (0.55 + 0.45 * shA), 6 * sc * (0.55 + 0.45 * shA), 0, 0, 7); cx.fill(); cx.restore(); }
  auDraw(cx, hx + bodyDx + poOffNow[0], hy, sc, t, ts, H, shY, airOn ? shA * 0.7 : 1);   // v628 무인 오라(전직 차수 · 무인 뒤 · 흔들림 변환 밖에서 — 돌린 그리기는 비싸다) · 차수가 오르면 전직 순간
  rgGhostDraw(cx, P, t);   // v628 뛰기 잔상(무인 뒤)
  cx.save(); cx.translate(hx, hy);
  rgXf(cx, sc, s);   // v628 웅크림 · 내려섬 · 4차+ 궁사 공중제비
  if (hw) cx.rotate(Math.sin(ts * 14) * 0.06);
  cx.scale(sqx, sqy); cx.translate(-hx, -hy);
  heroAnim.tick(Math.max(0, (t - (lastPoseT || t)) / 1000)); lastPoseT = t;
  // 겨눔: 표적이 사거리 안이면 0.25초에 걸쳐 자세를 낮춘다 · 숨 쉬듯 살짝 오르내림
  const tgM = F.mobs.find((m) => m.id === H.target), inFight = !!tgM && Math.abs(tgM.y - H.y) <= 500 && Math.abs(tgM.x - H.x) <= (JOBS[g.S.hero.job].range || 1400) * 1.1 && H.plat >= 0 && !hw;
  stanceMix = Math.max(0, Math.min(1, stanceMix + (inFight ? 1 : -1) * fdt / 250));
  const hj = g.S.hero.job, rest = heroRest(hj), st = STANCE[hj] || STANCE.sword, sq = stanceMix * stanceMix * (3 - 2 * stanceMix), long = hj === 'spear' || hj === 'mage';
  const stand = mixPose({ ...rest, crouch: 0.02 + Math.sin(ts * 2.2) * 0.02, hand: [rest.hand[0] + Math.sin(ts * 1.7) * 0.02, rest.hand[1]], blade: rest.blade + Math.sin(ts * 1.7 + 0.8) * 0.04 }, { ...st, crouch: st.crouch + Math.sin(ts * 3) * 0.025 }, sq);   // v847 선 자세 — 쉼(숨 쉬며 팔 · 무기가 느리게 흔들림) ↔ 겨눔
  let pose = animPose(heroAnim, stand); if (!pose && H.plat >= 0 && !hw) pose = stand;
  if (!pose && H.plat < 0) pose = (H.vy || 0) > 0 ? { ...POSES.기모으기, crouch: 0, lift: 2, hand: [-1.1, 22], blade: -1.2, lean: -0.08, wscale: 1 } : { ...POSES.착지, ...(long ? { hand: rest.hand, blade: -0.9 } : {}), crouch: 0.15, lift: 0, wscale: 1 };   // 오를 때 · 떨어질 때 자세가 다르다
  // v597 달리기 — 걸음마다 다리가 벌어졌다 모이고(swing) · 벌어질 때 살짝 뜨고 · 팔과 무기가 걸음에 맞춰 흔들린다. 서고 달리는 사이는 0.12초에 걸쳐 잇는다
  runMix = Math.max(0, Math.min(1, runMix + (hw ? 1 : -1) * fdt / 120));
  if (!heroAnim.active && H.plat >= 0) {
    // 서 있기(겨누지 않을 때) — 숨 쉬며 팔 · 무기가 느리게 흔들린다
    if (!pose) pose = stand;
    if (runMix > 0) {
      const ph = Math.sin(ts * 14), ab = Math.abs(ph);
      const run = { lean: 0.2, crouch: 0.06 + (1 - ab) * 0.1, lift: ab * 2.6, dx: 0, hand: [rest.hand[0] - ph * 0.13, rest.hand[1] - 0.6], blade: (RUN_BL[hj] ?? -0.4) + ph * 0.07, stretch: 0.03, alpha: 1, wscale: 1, swing: ph * 8 };
      pose = runMix >= 1 ? run : mixPose(pose, run, runMix * runMix * (3 - 2 * runMix));
    }
  }
  if (hj === 'bow' && pose) pose = { ...pose, pull: bowPull(t, H.plat >= 0 && !hw ? sq : 0) };   // v847
  pose = poHero(cx, pose, hx, hy, sc, k, s, t, H, hw);   // v628 무공 동작(r13-pose) — 모으기 · 내지름 · 끝동작 · 돌진 · 뛰어오름 · 돌기
  // v598 맞으면 움찔(0.18초 — 뒤로 젖혀지고 살짝 밀림) · 쓰러지면 무릎을 꿇고 칼을 짚는다(1.2초)
  const hurtF = Math.max(0, 1 - (t - heroHurtAt) / 180), downA = (t - heroDownAt) / 1200;
  if (downA >= 0 && downA < 1 && H.plat >= 0) { const kq = Math.min(1, downA / 0.2), ke = 1 - (1 - kq) ** 3; pose = mixPose(pose || IDLE, { lean: 0.34, crouch: 0.9, lift: 0, dx: 2, hand: [1.45, 20], blade: 1.57, stretch: 0, alpha: 1, wscale: 1.2, swing: 0 }, ke); }
  else if (hurtF > 0 && pose) pose = { ...pose, lean: pose.lean - hurtF * 0.16, dx: pose.dx - hurtF * 4, crouch: pose.crouch + hurtF * 0.08 };
  pose = rgPose(pose, s, sc); bodyDx = (pose?.dx || 0) * turn * sc; rgSnap(F, t, sc, s, turn, pose);   // v628 뒤로 뛰는 몸짓 · 잔상 판
  if (t - pillarAt < 1500) {   // v534 좋은 장비를 주웠을 때 무인 자리에 빛기둥
    const a2 = (t - pillarAt) / 1500, al = a2 < 0.15 ? a2 / 0.15 : 1 - (a2 - 0.15) / 0.85, bw = 46 * k * (1 + a2 * 0.4);
    cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.75 * al;
    const gr = cx.createLinearGradient(hx - bw, 0, hx + bw, 0); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(0.5, pillarCol); gr.addColorStop(1, 'rgba(0,0,0,0)');
    cx.fillStyle = gr; cx.fillRect(hx - bw, 0, bw * 2, hy + 6 * k);
    cx.globalAlpha = 0.5 * al; cx.fillStyle = '#fff'; cx.fillRect(hx - bw * 0.12, 0, bw * 0.24, hy);
    cx.restore();
  }
  // v562 칭호 오라 — 단 칭호의 빛깔로 발밑에 은은한 빛 · 위로 오르는 불티(그래픽 낮음이면 끔) · 그리기는 titleAura(칭호 창 미리 보기와 같은 것)
  if (g.S.titleOn && opt.gfx !== 'low') titleAura(cx, hx + bodyDx, hy, k, ts, titleByName(g.S.titleOn)?.col || '#fde68a');
  // v546 회피 잔상 — 대시하는 0.3초 동안 지나온 자리에 옅은 그림자
  if (t - dashAt < 300) dashTrail.push({ x: hx, y: hy, at: t });
  dashTrail = dashTrail.filter((d) => t - d.at < 240);
  // v614 filter 건 무인은 작은 판에 그려 filter를 한 번만(선마다 걸면 폰이 뜨거워진다)
  const heroF = (filt, x, y, o) => { if (filtered(cx, filt, x, y, 150 * sc, 240 * sc, 40 * sc, (c) => drawHero(c, x, y, g.S.hero.job, g.S.hero.lv, o))) return; cx.save(); cx.filter = filt; drawHero(cx, x, y, g.S.hero.job, g.S.hero.lv, o); cx.restore(); };
  for (const d of dashTrail) { cx.save(); cx.globalAlpha = 0.35 * (1 - (t - d.at) / 240); heroF('brightness(1.8) saturate(0.3)', d.x, d.y, { t: ts, run: true, turn, pose, scale: sc, eq: g.lookEq(), me: 1 }); cx.restore(); }
  poGhost(cx, heroF, hx, hy, ts, turn, sc, t);   // v628 무공 잔상 · 돌기 빛(r13-pose) — 지나온 자세 · 자리 그대로(예전 ghostAt 잔상을 대신)
  const hflash = t - heroHurtAt < 60 && opt.gfx !== 'low', heroO = { t: heroTs, run: heroRun > 0, turn, pose, lunge: pose ? 0 : Math.max(0, 1 - (t - lastHitAt) / 160), scale: sc, eq: g.lookEq(), me: 1, air: airOn };   // v598 맞는 순간 번쩍
  if (bodyDx) heroO.pose = { ...pose, dx: 0 };   // v855 내지르며 앞으로 나간 몸 — 자리를 옮겨 그린다(전엔 몸만 나가고 발밑 그림자 · 고리 · 기운 띠는 제자리에 남았다). 무공 동작이 옮긴 몫은 poOffNow
  heroPoseNow = pose; heroO.wfx = baWeaponFx(t);   // v628 전직 무기 빛(r13-basic)
  if (hflash) heroF('brightness(1.9) saturate(0.5)', hx + bodyDx, hy, heroO); else drawHero(cx, hx + bodyDx, hy, g.S.hero.job, g.S.hero.lv, heroO);
  drawSwing(cx, hx, hy, sc, heroFace, t);   // v599
  cx.restore();
  // 레벨 업: 무인 위로 빛기둥과 고리(0.9초)
  const lu = (t - levelAt) / 900;
  if (lu >= 0 && lu < 1) {
    cx.save(); cx.globalCompositeOperation = 'lighter';
    const pg = cx.createLinearGradient(0, hy - 260 * k, 0, hy); pg.addColorStop(0, 'rgba(255,233,168,0)'); pg.addColorStop(1, `rgba(255,233,168,${0.55 * (1 - lu)})`);
    cx.fillStyle = pg; const pw = 46 * k * (1 - lu * 0.4); cx.fillRect(hx - pw / 2, hy - 260 * k, pw, 260 * k);
    cx.strokeStyle = `rgba(255,214,120,${1 - lu})`; cx.lineWidth = 3 * k; cx.beginPath(); cx.ellipse(hx, hy, 30 * k + lu * 70 * k, 9 * k + lu * 20 * k, 0, 0, 7); cx.stroke();
    cx.restore();
  }
  auFront(cx, hx + bodyDx + poOffNow[0], hy, sc, t);   // v628 전직 순간 빛기둥 · 고리(무인 위)
  cx.textAlign = 'center';   // v716 발밑 직업 이름은 뺐다 — 아래 메뉴 판에 덮여 까맣게 보였고, 왼쪽 위 · 아래에 이미 있다
  if (g.S.titleOn) {   // v537 단 칭호 — 머리 위에 빛깔 글
    const T = titleByName(g.S.titleOn), tx = `「${g.S.titleOn}」`;
    cx.font = `800 ${10.5}px system-ui`; const tw = cx.measureText(tx).width + 10;
    const ty = hy - 86 * sc;   // 머리 위(아래 메뉴에 가리지 않게)
    cx.save(); cx.globalAlpha = 0.85; cx.fillStyle = 'rgba(0,0,0,.6)'; cx.fillRect(hx - tw / 2, ty - 11, tw, 14); cx.restore();
    cx.fillStyle = T?.col || '#fde68a'; cx.strokeStyle = '#000'; cx.lineWidth = 3; cx.strokeText(tx, hx, ty); cx.fillText(tx, hx, ty);
  }
  // 화살 · 기탄 — 무인 손에서 표적까지(살짝 포물선) · 빛 꼬리
  for (let i = shots.length - 1; i >= 0; i--) {
    const q = shots[i], a = (t - q.at) / q.dur;
    if (a > 1) { shots.splice(i, 1); continue; }
    if (a < 0) continue;
    if (q.ba && baShot(cx, q, a, P, k, t)) continue;   // v628 1차+ 평타 화살 · 기탄(r13-basic)
    const arc = q.kind === 'arrow' ? 260 : 0, px = (u) => q.x0 + (q.x1 - q.x0) * u, py = (u) => q.y0 + (q.y1 - q.y0) * u + arc * 4 * u * (1 - u);
    const [x, y] = P(px(a), py(a)), [bx, by] = P(px(Math.max(0, a - 0.18)), py(Math.max(0, a - 0.18))), ang = Math.atan2(y - by, x - bx);
    cx.save(); cx.globalCompositeOperation = 'lighter';
    const tr = cx.createLinearGradient(bx, by, x, y); tr.addColorStop(0, 'rgba(255,255,255,0)'); tr.addColorStop(1, q.kind === 'arrow' ? hexAlpha(q.col, 0.7) : 'rgba(110,231,183,0.8)');
    cx.strokeStyle = tr; cx.lineWidth = (q.kind === 'arrow' ? 3 : 7) * k; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(bx, by); cx.lineTo(x, y); cx.stroke();
    cx.restore();
    cx.save(); cx.translate(x, y); cx.rotate(ang);
    if (q.kind === 'arrow') {
      const L = 42 * k;
      cx.strokeStyle = '#8b6a3a'; cx.lineWidth = 2.6 * k; cx.beginPath(); cx.moveTo(-L, 0); cx.lineTo(0, 0); cx.stroke();          // 살대
      cx.fillStyle = '#f3f4f6'; cx.beginPath(); cx.moveTo(7 * k, 0); cx.lineTo(-4 * k, -4.5 * k); cx.lineTo(-4 * k, 4.5 * k); cx.fill();   // 촉
      cx.fillStyle = q.crit ? '#ff6b9a' : '#f5f0e1'; cx.beginPath(); cx.moveTo(-L, 0); cx.lineTo(-L - 6 * k, -4 * k); cx.lineTo(-L + 5 * k, 0); cx.lineTo(-L - 6 * k, 4 * k); cx.fill();   // 깃
    } else {
      const r = 9 * k, og = cx.createRadialGradient(0, 0, 1, 0, 0, r * 2);
      og.addColorStop(0, '#ecfdf5'); og.addColorStop(0.35, 'rgba(52,211,153,0.9)'); og.addColorStop(1, 'rgba(52,211,153,0)');
      cx.globalCompositeOperation = 'lighter'; cx.fillStyle = og; cx.beginPath(); cx.arc(0, 0, r * 2, 0, 7); cx.fill();
    }
    cx.restore();
  }
  baTop(cx, P, k, t);   // v628 평타 진화 — 날아가는 기 · 5차 치명 마무리(r13-basic)
  // 은자: 튀어 올랐다 떨어진 뒤(0.35초) 무인에게 빨려 든다(0.3초)
  for (let i = coins.length - 1; i >= 0; i--) {
    const c = coins[i], a = (t - c.at) / 1000; if (a > 0.7) { coins.splice(i, 1); if (c.j === 0) play('coin'); continue; }
    let wx, wy;
    if (a < 0.35) { wx = c.x + c.vx * a; wy = Math.max(c.y - 600, c.y + c.vy * a - 22000 * a * a); }
    else { const q = (a - 0.35) / 0.35, e = q * q, bx = c.x + c.vx * 0.35, by = Math.max(c.y - 600, c.y + c.vy * 0.35 - 22000 * 0.1225); wx = bx + (lx(H) - bx) * e; wy = by + (ly(H) + 900 - by) * e; }
    const [cxp, cyp] = P(wx, wy), im = oldImg('art/s2/ui/ingot.webp'), sn = Math.sin(c.j * 2.4 + c.x * 0.01), q = a < 0.35 ? 0 : (a - 0.35) / 0.35, w = 17 * k * (1 - 0.45 * q * q);   // v848 노란 동그라미 → 그린 원보(구르며 떨어졌다 무인에게 빨려 들며 작아진다)
    if (!im) { cx.fillStyle = '#ffd75e'; cx.beginPath(); cx.ellipse(cxp, cyp, 4.2 * k, 4.2 * k, 0, 0, 7); cx.fill(); continue; }
    cx.save(); cx.translate(cxp, cyp); cx.rotate(sn * 0.5 + (sn < 0 ? -1 : 1) * a * 5.5 * (1 - q)); cx.drawImage(im, -w / 2, -w * 0.323, w, w * 0.646);
    const gl = Math.sin(a * 13 + c.j * 1.9); if (gl > 0.55) { const gw = w * 0.95; cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = (gl - 0.55) * 1.6; cx.drawImage(sk2Dot('#fff3c4'), -gw * 0.62, -gw * 0.62, gw, gw); }
    cx.restore();
  }
  if (scQ > 0) sceneFront(cx, W, Hh, P(0, 0)[1], ch, ts, camX * s, k, scQ);   // v791 앞쪽 흐린 잎 · 꽃잎(글자보다 뒤)
  // 큰 피해 숫자 — 위로 쌓이며 떠오름
  if (t - nhAt > 900) { nhAt = t; numHud.length = 0; const bt = $('battle').getBoundingClientRect(), be = document.querySelector('.cbban'); if (be) { const X = cv.clientWidth / 2, Y = cv.clientHeight * 0.46, w = be.offsetWidth / 2, h = be.offsetHeight / 2; numHud.push({ l: X - w, r: X + w, t: Y - h, b: Y + h }); } for (const id of NUM_HUD) { const e = $(id); if (e && e.offsetParent !== null && !e.classList.contains('hidden')) numHud.push(klRect(e, bt)); } }   // v848 화면 위쪽 칸들의 자리 — 1초에 한 번
  for (let i = floats.length - 1; i >= 0; i--) {
    const f = floats[i], a = (t - f.at) / 1000;
    if (a > 1) { floats.splice(i, 1); continue; }
    if (a < 0) continue;   // 화살 · 기탄이 아직 날아가는 중
    if (opt.nums === 'off' || (opt.nums === 'crit' && !f.crit)) continue;
    // 튀어나오듯 커졌다 줄고(과하게 한 번 넘침) · 옆으로 살짝 흘러가며 · 치명은 처음에 떨린다
    const [x0, y] = P(f.x, f.y), rest = (f.pal ? 14 : f.crit ? 24 : 18) * k, txt = f.txt ??= unitD(f.d) + (f.hits > 1 ? ` ×${f.hits}` : ''), hw = txt.length * rest * 0.31 + 5 * k, y0 = y - 95 * sc - a * 22 * k;
    if (f.up == null) { const mx = (f.crit ? 190 : 120) * k, u = numLift(f, x0, y0, hw, rest * 0.86, mx); f.up = u >= 0 ? u : f.crit ? mx : NaN; }   // 치명은 더 높이까지 · 자리가 없으면 치명만 겹쳐 그린다
    if (Number.isNaN(f.up)) continue;
    const yy = y0 - f.up; f.b = [x0 - hw, x0 + hw, yy - rest * 0.86, yy];
    const pop = a < 0.12 ? 0.6 + (a / 0.12) * 0.75 : a < 0.22 ? 1.35 - ((a - 0.12) / 0.1) * 0.35 : 1;
    const x = x0 + (f.crit && a < 0.18 ? Math.sin(a * 220) * 2.5 * k : 0);
    const fs = Math.round((f.pal ? 14 : f.crit ? 24 : 18) * k * pop);
    if (f.crit && !f.pal && a < 0.24 && opt.gfx !== 'low') { const im = tintImg('art/s2/fx/w-burst.webp', '#ff7ab4'); if (im) { const q = a / 0.24, w = (62 + 58 * (1 - (1 - q) ** 3)) * k; cx.save(); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.85 * (1 - q) ** 1.2; cx.drawImage(im, x - w * 0.75, yy - fs * 0.36 - w * 0.36, w * 1.5, w * 0.72); cx.restore(); } }   // v798 치명 숫자 뒤로 빛이 터진다
    const see = numSee(x, yy, txt.length * fs * 0.3, fs);
    cx.globalAlpha = (a > 0.75 ? (1 - a) * 4 : 1) * see; cx.textAlign = 'center';
    cx.font = `900 ${fs}px system-ui`; cx.lineWidth = 5; cx.strokeStyle = f.pal ? '#06323f' : f.crit ? '#5a0a2a' : '#3a2200';
    cx.save(); cx.translate(x, yy); if (a > 0.75) { const q = 1 - (a - 0.75) * 1.1; cx.scale(q, q); } cx.strokeText(txt, 0, 0);
    cx.fillStyle = numGrad(f.pal ? 2 : f.crit ? 1 : 0, fs); cx.fillText(txt, 0, 0); cx.restore();
    cx.globalAlpha = 1;
  }
  klMotes(cx, P, k, t, W, Hh);   // v628 경험치 구슬(무인 · 몹 위)
  drawBossFeel(cx, W, Hh, k, t); bossBarFx(t, fdt); heroBarFx(t, fdt, F);
  // 연속 처치 10+ — 잡을 때마다 가장자리가 금빛으로 0.2초 숨 쉰다(30 · 50부터 조금 더). 그라디언트는 화면 크기마다 한 번만
  if (t - vigAt < 200 && opt.gfx !== 'low') {
    const key = W + 'x' + Hh; if (vigKey !== key) { vigKey = key; vigGr = cx.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.42, W / 2, Hh / 2, Math.max(W, Hh) * 0.72); vigGr.addColorStop(0, 'rgba(255,200,90,0)'); vigGr.addColorStop(1, 'rgba(255,200,90,1)'); }
    const va = (t - vigAt) / 200; cx.save(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = [0, 0.14, 0.2, 0.27][vigLv] * (va < 0.2 ? va / 0.2 : 1 - (va - 0.2) / 0.8); cx.fillStyle = vigGr; cx.fillRect(0, 0, W, Hh); cx.restore();
  }
  // 두목 패턴에 맞음 — 화면 가장자리 붉게(0.4초)
  if (t - hurtFlash < 400) { const key = W + 'x' + Hh; if (hurtKey !== key) { hurtKey = key; hurtGr = cx.createRadialGradient(W / 2, Hh / 2, Math.min(W, Hh) * 0.3, W / 2, Hh / 2, Math.max(W, Hh) * 0.7); hurtGr.addColorStop(0, 'rgba(220,20,20,0)'); hurtGr.addColorStop(1, 'rgba(220,20,20,0.45)'); } cx.save(); cx.globalAlpha = 1 - (t - hurtFlash) / 400; cx.fillStyle = hurtGr; cx.fillRect(0, 0, W, Hh); cx.restore(); }   // v614 그라디언트는 화면 크기마다 한 번 · 옅어짐은 globalAlpha로
  poCutDraw(cx, W, Hh, dpr, t, sc, hy);   // v628 궁극기(5차) 컷인(r13-pose) — 위쪽 띠 · 모으는 동안만(무공 그림을 가리지 않게)
  // v512 칸이 바뀌면(20마리 · 두목전 · 장 이동) 화면이 툭 끊기지 않게 · v794 무인 자리부터 둥글게 열리고, 먹붓 띠 위에 「Stage n/10」이 한 자씩 앉는다
  { const fa = (t - stageFadeAt) / 1000; if (fa >= 0 && fa < WIPE_S) { cx.save(); cx.setTransform(dpr, 0, 0, dpr, 0, 0); stageWipe(cx, W, Hh, fa, { title: stageBanner, sub: stageSub, boss: stageBoss, x: hx, y: hy - 40 * sc, calm: opt.gfx === 'low' || RM?.matches }); cx.restore(); } }
  if (mobPrev.size > 300) mobPrev.clear();
  if (mobHit.size > 300) mobHit.clear();
  if (mobSk.size > 300) mobSk.clear();
  pvPaint(t);   // v830 다 그린 뒤 — 창이 열려 있을 때만 옮겨 그린다
}

// ── 돌리기 ──
let last = 0, lastMin = 0, lastSave = 0, lastHud = 0, acc = 0, resTimer = 0;
// v687 한 프레임이 실패해도 멈추지 않는다 — 다음 프레임 예약이 맨 끝에 있어, 그리다 예외가 한 번 나면 사냥 · 저장까지 조용히 멈췄다
const frErr = { n: 0, run: 0, msg: '', at: 0, told: false };
function frameFail(e, where) {
  frErr.n++; const t = Date.now(), msg = `${where}: ${e?.message || e}`;
  try { cv.width = cv.width; } catch { /* 없음 */ }   // 그리다 만 상태(save · 잘라내기 · 투명도)를 처음으로
  if (msg !== frErr.msg || t - frErr.at > 60000) { frErr.msg = msg; frErr.at = t; setTimeout(() => { throw e; }, 0); }   // 같은 것은 1분에 한 번만 알린다(시험 · 콘솔이 보게 밖으로 던진다)
  if (++frErr.run >= 120 && !frErr.told) { frErr.told = true; toast('화면에 문제가 생겼어요 — 사냥과 저장은 계속돼요 · 새로 열면 나아질 수 있어요'); }
}
// v834 느린 기기 — 그래픽 「높음」에서 20초 내내 초당 24장을 못 내는 일이 두 번 잇달으면 「낮음」을 권한다(기기에 한 번만 묻는다).
//   재 본 것(CPU를 4배 느리게): 높음 초당 7장 → 낮음 21장. 낮음은 화면 점을 1/4만 그리고 흙먼지 · 은자 연출을 끈다.
//   세지 않는 것: 절전(일부러 초당 4장) · 가려진 탭 · 0.5초 넘는 끊김(탭을 바꿨다 옴). 초당 30장으로 묶는 기기(저전력 모드)는 느린 것이 아니다.
const SLOW_KEY = 'ifu.s2.slow', SLOW_WIN = 20000, SLOW_FPS = 24;
let slowAsked = false, slowAt = 0, slowMs = 0, slowN = 0, slowBad = 0, slowForce = false;
try { slowAsked = !!localStorage.getItem(SLOW_KEY); } catch { /* 못 읽으면 이번 판에서 한 번 */ }
const slowAllowed = () => !navigator.webdriver || slowForce;   // 시험 기계는 여러 판을 한꺼번에 돌려 늘 느리다 — 시험은 손잡이(slowT.feed)로만
function slowTick(t) {
  if (slowAsked || !g || opt.gfx === 'low' || saverOn || document.hidden || !slowAllowed()) { slowAt = 0; return; }
  const d = t - slowAt; slowAt = t; if (!(d > 0 && d < 500)) return;   /* 첫 프레임 · 끊김(탭을 바꿨다 옴 · 뒤에 깔려 초당 1장으로 묶인 창)은 버린다 */
  slowMs += d; slowN++;
  if (slowBad >= 2 && slowN % 20 === 0) slowAsk();   /* 느리다고 본 뒤 — 한가해질 때 묻는다 */
  if (slowMs < SLOW_WIN) return;
  const fps = slowN * 1000 / slowMs; slowMs = 0; slowN = 0;
  slowBad = fps < SLOW_FPS ? slowBad + 1 : 0;
}
function slowAsk() {
  if (slowAsked || coachStep >= 0 || g.bossFight || g.dg || open || popBusy() || document.querySelector('#feat') || document.body.classList.contains('bossing')) return;
  slowAsked = true; try { localStorage.setItem(SLOW_KEY, '1'); } catch { /* 못 써도 이번 판에선 다시 안 묻는다 */ }
  pop('화면이 느려 보여요', '<p class="note">이 기기에서는 그래픽 「높음」이 버거워 보여요. 「낮음」으로 바꾸면 한결 부드럽고 배터리도 덜 써요.<br>설정 → 그래픽에서 언제든 되돌릴 수 있어요.</p>',
    [['그대로 두기', null], ['낮음으로 바꾸기', () => { opt.gfx = 'low'; saveOpt(); toast('그래픽을 「낮음」으로 바꿨어요 — 설정에서 되돌릴 수 있어요'); }]]);
}
function frame() {
  slowTick(performance.now());
  let ok = true; try { ok = frameDo(); } catch (e) { ok = false; frameFail(e, 'frame'); if (now() - lastSave > 10000) { lastSave = now(); try { save(); } catch { /* 다음에 */ } } }
  if (ok) frErr.run = 0;
  if (saverOn) setTimeout(frame, SAVER_TICK); else requestAnimationFrame(frame);   // v587 절전: 초당 4번만(엔진은 50ms 틱으로 따라잡는다 — 한 번에 최대 1초)
}
const HID_GAP = 5000;   // v837 가려진 탭 — 이보다 벌어진 틈은 「비운 시간」(방치 보상)으로
function frameDo() {
  let ok = true; const t = now();
  // v689 화면이 「보이는 채로」 멎었다 깨어남(노트북 덮기 · 잠자기) — visibilitychange가 안 와서 그 시간이 1초로 잘렸다 → 돌아온 것으로 셈(1분 넘을 때)
  if (last && t - last > 60000 && !document.hidden) { returnQueue(); last = t; }
  // v837 가려진 탭에서 벌어진 틈 — 절전 중엔 이 루프가 타이머로 도는데, 브라우저는 가려진 탭의 타이머를 묶는다(크롬: 1초에 한 번 · 5분 뒤부터는 1분에 한 번).
  //   전엔 그 1분을 1초로 자르고 lastSeen까지 지금으로 옮겨서, 절전을 켠 채 다른 탭에서 두 시간을 보내면 사냥 2분 몫만 받고 방치 보상도 없었다(흉내로 잼: 120분 → 2.0분 몫).
  //   → 틈이 HID_GAP을 넘으면 엔진도 lastSeen도 그대로 둔다(last도 안 옮긴다 — 다음 틀도 건너뛴다). 돌아오면 visibilitychange가 그때부터를 방치 보상으로 센다. HID_GAP까지의 틈은 그만큼 다 따라잡는다
  if (last && document.hidden && t - last > HID_GAP) return true;
  if (t < freezeUntil) { last = t; } else acc = Math.min(document.hidden ? HID_GAP : 1000, acc + (t - last) * (t < slowUntil ? 0.22 : 1)); last = t;   // v532 장 두목 마지막 일격은 느린 화면   // 멈칫 동안은 엔진 시간을 쌓지 않는다
  const dt = acc - (acc % 50); acc -= dt;   // 엔진은 50ms 틱 — 남는 몫은 다음 프레임으로
  g.tick(t);
  { const pt = g.S.hero.adv >= 3 ? g.S.hero.path || null : null; if (pt !== pathTintOf()) setPathTint(pt); }   // v646 갈래 빛깔
  if (dt > 0) {
    const F0 = g.ensureFight();
    const mobs = new Map(F0.mobs.map((m) => [m.id, m]));
    g.hunt(dt);
    let castShape = null, castCol = null, castTier = 0, skRings = 0;
    for (const e of (saverOn ? [] : g.lastEvents || [])) {   // v587 절전 중엔 타격 연출 · 소리 건너뜀
      if (e[0] === 'hit') {
        const m = mobs.get(e[2]); if (!m) continue; lastHitAt = t;
        if (dmgLog.length < 600) dmgLog.push([t, e[3]]);
        // 궁사는 화살(평타 · 일직선 · 부채꼴 무공), 술사 평타는 옥빛 기탄 — 날아가 닿을 때 맞는다(번쩍 · 숫자도 그때)
        const job = g.S.hero.job, H0 = F0.hero;
        const shot = e[5] === 0 && (job === 'bow' || job === 'mage');   // v628 궁사 무공은 무공 그림이 화살을 그린다(맞는 때도 그 그림에)
        let fly = 0;
        if (shot && shots.length < 40) {
          const x0 = H0.x + (H0.face || 1) * 350, y0 = H0.y + 950, x1 = m.x, y1 = m.y + 750;
          fly = Math.min(260, Math.max(80, Math.hypot(x1 - x0, y1 - y0) / (job === 'bow' ? 30 : 20)));
          const lag = (e[6] || 0) * 70 + (e[5] ? (shots.length % 3) * 30 : 0);
          shots.push({ x0, y0, x1, y1, at: t + lag, dur: fly, kind: job === 'bow' ? 'arrow' : 'orb', crit: e[4], col: castCol || '#ffe9a8' });
          play(job === 'bow' ? 'arrow' : 'orb');
          fly += lag;
        } else fly = e[5] === 1 ? sk2HitMs(m, e[6] || 0) : (e[6] || 0) * 70;   // v628 무공 타격은 그림이 그 몹에 닿는 때(PRE + 빛 머리 · 고리 · 떨어진 것)
        fly += baHit(e, m, H0, job, shot, t, fly);   // v628 평타 진화 — 근접 4차+는 기가 닿는 때에 맞는다(r13-basic)
        mobHit.set(m.id, t + fly);
        if (m.kbHit === e[1] && e[5] !== 2 && !e[6]) rgKb(m, H0, t + fly, e[5]);   // v628 화살 밀림
        if (m.kind === 'boss' && e[5] !== 2) { const sh = e[3] / Math.max(1, m.st.hp), bf = bossFeel; bf.shakeAt = t + fly; bf.amp = Math.min(5, 1.2 + sh * 90); if (sh >= 0.03 || e[4]) bf.flashAt = t + fly; }   // 두목 체력 줄: 피해 몫만큼 떨리고(최대 5px), 큰 타격(한 번에 3% 이상) · 치명타엔 테두리 번쩍
        const skT = e[5] === 1 && opt.gfx !== 'low' ? (castTier || (t - lastCastAt < 900 ? lastCastTier : 0) || 1) : 0;   // 무공 타격 — 차수만큼 더 밀리고, 3차부터는 충격 고리(한 번 쓸 때 여섯까지)
        if (skT) mobSk.set(m.id, [t + fly, skT]);
        const skRing = skT >= 3 && !e[4] && skRings < 6; if (skRing) skRings++;
        if (e[5] !== 2 && opt.gfx !== 'low' && impacts.length < 40 && (e[4] || e[5] === 0 || skRing)) impacts.push({ x: m.x, y: m.y + 650, at: t + fly, crit: !!e[4] || skRing, dir: Math.sign(m.x - H0.x) || 1, seed: (m.id * 31 + (e[6] || 0) * 17 + Math.floor(t)) % 1000 });
        if (e[4] && e[5] !== 2) {
          mobCrit.set(m.id, t + fly);
          setTimeout(() => { const n2 = now(); shakeUntil = Math.max(shakeUntil, n2 + 110); vib('crit'); if ((g.bossFight || g.dg) && n2 - lastCritStop > 500) { lastCritStop = n2; freezeUntil = Math.max(freezeUntil, n2 + 30); } }, fly);
        }
        if (e[5] === 0 && t - lastAtkPose > 260) { lastAtkPose = t; heroAttackPose(job, false); }
        if (e[5] !== 2) { if (e[5] === 0 && !shot) play('swish'); setTimeout(() => play('hit', e[4]), fly); }
        // 근접 평타 — 검은 베기 호, 창은 찌르기 줄기, 권사는 맞는 자리에 충격(무기마다 다르게). 한 번 휘두를 때 한 번만
        if (e[5] === 0 && !shot && t - lastSwing > 120 && skillFx.length < 90) { lastSwing = t; skillFx.push({ at: t, shape: 'swing', job, x: H0.x, y: H0.y, tx: m.x, ty: m.y, face: Math.sign(m.x - H0.x) || H0.face || 1 }); }
        if ((e[5] || shot) && skillFx.length < 80) skillFx.push({ at: t + fly, shape: 'hit', x: m.x, y: m.y + 650, crit: e[4], rot: (m.x >= H0.x ? 0 : Math.PI) + (((m.id * 13 + (e[6] || 0) * 7) % 10) - 5) * 0.09 });
        baPost(e, m, t + fly);   // v628 1차+ 평타 — 예전 맞은 자리 불티 · 그림은 차수 연출로 대신(r13-basic)
        // v520 같은 몹에 0.35초 안에 이어진 보통(치명 아님) 타격은 숫자 하나로 합쳐 올라간다(×n) — 여러 대가 한 자리에 겹쳐 읽히지 않던 것
        const mf = !e[4] && e[5] !== 2 ? floats.find((f) => f.mid === m.id && !f.crit && !f.pal && Math.abs(t + fly - f.at) < 350) : null;
        if (mf) { mf.d += e[3]; mf.hits = (mf.hits || 1) + 1; mf.txt = null; mf.at = Math.max(mf.at, t + fly - 60); continue; }
        if (floats.length < 60) floats.push({ x: m.x, y: m.y, d: e[3], crit: e[4], pal: e[5] === 2, at: t + fly, mid: m.id });
      }
      else if (e[0] === 'cast') { castShape = e[6]; castCol = sk2Col(e[2]); castTier = skillById(e[2])?.tier || 1; skRings = 0; skillFx.push({ at: t, id: e[2], face: e[3], x: e[4], y: e[5], shape: e[6], R: e[7], hero: 1, vr: e[8], tx: e[9] }); }   // v628 쓴 순간부터 — 기 모음(PRE) 뒤에 터진다(sk2Fx)
      else if (e[0] === 'buff') { skillFx.push({ at: t, id: e[2], shape: 'buff', hero: 1, vr: e[3] }); play('loot'); }
      else if (e[0] === 'pal') palAtk[e[2]] = { at: t, mid: e[3] };
      else if (e[0] === 'tell') { tells.set(e[2], { pat: e[3], x: e[4], y: e[5], w: e[6], at: t, dur: e[7], safe: e[8] != null ? [e[8], e[9]] : null }); play('tell'); }
      else if (e[0] === 'phase') { shakeUntil = t + 500; play('tense'); chbBanner(e[3] === 2 ? '필살 국면' : '분노', e[3] === 2 ? '붉은 땅 밖 — 빛나는 자리로 피하라!' : '두목이 빨라졌다', e[3] === 2 ? 'ult' : 'rage'); buzz(80); }
      else if (e[0] === 'stun') { play('rare', 4); bossFeel.stFlashAt = bossFeel.burstAt = t; shakeUntil = Math.max(shakeUntil, t + 260); chbBanner('무력화!', `${Math.round(e[3] / 1000)}초 기절 · 받는 피해 ×${CB.stunDmgX}`, 'stun'); }
      else if (e[0] === 'summon') addLog('두목이 졸개를 불렀다');
      else if (e[0] === 'sg-boss') sgBossFx();   // v636 기세동 두목
      else if (e[0] === 'wbw') { if (e[2]) { chbBanner('약점 노출!', `10초 · 받는 피해 ×${WBF.weakX} — 무공을 몰아 쓰세요`, 'stun'); play('rare', 4); shakeUntil = Math.max(shakeUntil, t + 300); bossFeel.stFlashAt = bossFeel.burstAt = t; } else chbBanner('방어 자세', `받는 피해 ×${WBF.guardX}`, 'rage'); }
      else if (e[0] === 'hurt') { play('hurt'); if (t - heroHurtAt > 260) heroHurtAt = t; }   // v598 맞으면 움찔
      else if (e[0] === 'dash') { dashAt = t; play('swish'); if (F0.auto && !g.bossFight && !g.dg) amSt.dashes++; }
      else if (e[0] === 'hop') rgOnHop(F0, e);   // v628
      else if (e[0] === 'perfect') { perfAt = t; slowUntil = t + 650; shakeUntil = t + 160; play('rare', 5); buzz([30, 40, 30]); chbBanner('완벽 회피!', `${DASH.buffMs / 1000}초 동안 주는 피해 ×${DASH.buffX}`, 'stun'); addLog('완벽 회피!'); }
      else if (e[0] === 'die') { play('down'); vib('die'); heroDownAt = t; }   // v598 쓰러지면 무릎을 꿇는다
      else if (e[0] === 'burst') { tells.delete(e[2]); skillFx.push({ at: t, shape: 'boss', pat: e[3], x: e[4], y: e[5], w: e[6] }); shakeUntil = t + (e[7] ? 420 : 220); if (e[7]) { hurtFlash = t; vib('bossHurt'); } play('burst'); }
      else if (e[0] === 'kill') {
        comboHit(t);
        if (e[3] === 'boss') {   // 마지막 일격 — 흰 번쩍(0.08초) → 느린 화면(0.5초 · 장 두목은 0.9초, 더하지 않고 긴 쪽) → 파편 · 충격 고리
          const chb = !!g.lastFight?.def?.chb, bm = mobs.get(e[2]), c = window.__cam;
          slowUntil = Math.max(slowUntil, t + (chb ? 900 : 500)); shakeUntil = Math.max(shakeUntil, t + (chb ? 700 : 420));
          if (chb) chbBanner('BOSS DEFEATED', '', 'win');
          if (opt.gfx !== 'low') { bossFeel.whiteAt = t; if (bm && c) bossFeel.kill = { at: t + 40, F: F0, x: c[2] + (bm.x - F0.hero.x) * c[5], y: c[3] - (bm.y - F0.hero.y) * c[5], seed: (bm.id * 31 + Math.floor(t)) % 1000 }; }
          vib('bossKill');
        } else if (e[3] === 'elite') vib('elite');
        play('kill'); if (killLog.length < 500) killLog.push(t); const m = mobs.get(e[2]); if (m && coins.length < 40) { const cw = m.kind === 'boss' ? 1.7 : m.kind === 'elite' ? 1.4 : 1, ch2 = m.kind === 'boss' ? 1.55 : m.kind === 'elite' ? 1.3 : 1; for (let j = 0; j < (m.kind === 'mob' ? 2 : 6); j++) coins.push({ x: m.x, y: m.y + 600, vx: (((j % 3) - 1) * 900 + ((m.id * 7 + j * 13) % 9 - 4) * 120) * cw, vy: (5200 + (j % 2) * 1500) * ch2, at: t, j }); }   // 정예 · 두목은 은자가 더 높이 · 넓게 튄다
        const ka = m ? klKill(e, m, F0, t) : t + 40;   // v628 처치 손맛 — 주검 날려보내기(맞는 순간에 · 상한 30) · 연속 처치 외침 · 큰 처치 멈칫
        if (m && opt.gfx !== 'low') {   // 막타 — 파편이 맞은 쪽으로 튀고, 정예 · 두목은 땅 고리 + 흔들림(장 두목은 제 느린 화면이 있어 흔들림을 더하지 않는다)
          spawnDebris(m, Math.sign(m.x - F0.hero.x) || 1, ka);
          if (m.kind !== 'mob') { if (shocks.length < 12) shocks.push({ x: m.x, y: m.y, at: ka, R: m.kind === 'boss' ? 120 : 78, dur: m.kind === 'boss' ? 420 : 320, col: m.kind === 'boss' ? '#fde68a' : '#e9d5ff' }); if (!(m.kind === 'boss' && g.lastFight?.def?.chb)) shakeUntil = Math.max(shakeUntil, t + (m.kind === 'boss' ? 260 : 180)); }
          if (combo >= 10) { vigAt = t; vigLv = combo >= 50 ? 3 : combo >= 30 ? 2 : 1; }
        } firstSeen.delete(e[2]); lastNext.delete(e[2]); atkAt.delete(e[2]); hpLag.delete(e[2]); if (m && skillFx.length < 90) skillFx.push({ at: ka - 40, shape: 'ring', x: m.x, y: m.y });   // v628 처치 고리도 보이게 맞는 때에
      }
      if (e[0] === 'cast') { heroAttackPose(g.S.hero.job, true); lastAtkPose = t; play('skill'); lastCastAt = t; const tr = skillById(e[2])?.tier || 0; lastCastTier = tr;   // v628 멈칫 · 진동 · 당김은 내지르는 때로(poRelease)
        if (opt.gfx !== 'low') { if (tr >= 2 && shocks.length < 12) shocks.push({ x: F0.hero.x, y: F0.hero.y, at: t + 60, R: 44 + tr * 16, dur: 250, col: skillById(e[2])?.col || '#ffe9a8' }); }
        flashSlot(e[2]); }   // 큰 무공은 맞는 순간 0.06초 멈칫
      if (e[0] === 'cast' || e[0] === 'buff') poCast(e, t, F0);   // v628 무공 동작(r13-pose) — 직업 × 차수마다 모으기 → 내지름 → 끝동작 · 5차 컷인
      if (e[0] === 'cast') sk2Cast(e, t);   // v628 차수 덧그림(칼자국 · 충격파 · 남는 빛)
    }
    // 두목 고비 — 체력이 75 · 50 · 25%를 넘어 내려가는 순간: 가장자리 번쩍 + 흔들림 +0.2초 + 막대 눈금 튐 + 진동
    { const bf = bossFeel, bm = F0.mobs.find((m) => m.kind === 'boss'), r = bm ? Math.max(0, bm.hp / bm.st.hp) : null;
      if (bf.lastF === F0 && r !== null && bf.lastR !== null && r > 0 && !saverOn && BOSS_MS.some((th) => bf.lastR > th && r <= th)) { if (opt.gfx !== 'low') { bf.msAt = bf.popAt = t; } shakeUntil = Math.max(shakeUntil, t) + 200; vib('bossMs'); }
      bf.lastF = F0; bf.lastR = r; }
  }
  if (t - lastMin >= 60000) { lastMin = t; g.minute(); }
  autoT = true; try {
  for (const f of g.feed.splice(0)) {
    if (f.k === 'level') { play('level'); levelAt = now(); addLog(`레벨 업 — Lv ${f.lv}`); if (f.lv === YOUNG.from) { addLog(`초심자의 깨달음 — Lv ${YOUNG.to + 1}까지 사냥 경험치 ×${YOUNG.x}`); toast(`초심자의 깨달음 — Lv ${YOUNG.to + 1}까지 사냥 경험치 ×${YOUNG.x}`); } }   // v520 알림 대신 무인 위 LEVEL UP(v519)
    else if (f.k === 'guide') addLog('길잡이 완료 — 왼쪽 위에서 받기');
    else if (f.k === 'advance') { auAdvance(f.n); addLog(`${f.n}차 전직 — ${jbTitle(g.S.hero.job, f.n)}`); }
    else if (f.k === 'boss') addLog('사냥터 두목 처치!');
    else if (f.k === 'bounty') { toast(f.all ? '현상수배 완료! — 셋 다 끝, 상자를 열어요' : '현상수배 완료!'); addLog('현상수배 하나 끝 — 임무 창 「현상수배」에서 받기'); navDots(); }
    else if (f.k === 'retreat') {   // v759 까닭대로 — 처치가 느려 옮긴 것은 벌이가 나은 자리로 간 것이다(칸마다 재 보면 경험치 1.5배) · 잇따라 물러나면 한 줄 · 알림 한 번
      const at = cellName(f.idx), again = now() - (retreatAt || -1e9) < 600000; if (/ 돌아왔어요 — |에서 사냥해요(?: — |$)/.test(logLines[0] || '')) logLines.shift();
      addLog(f.farm ? `${at}에서 사냥해요 — 더 잘 잡히는 칸이에요` : `${f.slow ? '몹이 더디게 잡혀' : '몹이 세서'} ${at}으로 돌아왔어요 — 5분 뒤나 더 강해지면 다시 도전해요`);
      if (!f.farm) { retreatAt = now(); if (!again) toast('잘 잡히는 칸으로 돌아왔어요 — 5분 뒤 다시 도전해요'); } }   // v838 사냥 칸을 하나 내린 것은 기록만(알림 없음)
    else if (f.k === 'farm') { const at = cellName(f.idx); if (/에서 사냥해요(?: — |$)/.test(logLines[0] || '')) logLines.shift(); addLog(f.idx > f.from ? `더 강해져서 ${at}에서 사냥해요` : `${at}에서 사냥해요 — 더 잘 잡히는 칸이에요`); }   // v841 사냥 칸을 다시 고름 — 기록만
    else if (f.k === 'push') { const why = f.rest ? '숨을 골랐어요' : '더 강해졌어요'; addLog(`${f.hand ? '' : `${why} — `}${cellName(f.idx)}에 ${f.hand ? '' : '다시 '}도전`); if (!f.hand) toast(`${why} — ${cellName(f.idx)}에 다시 도전!`); }   // v838
    else if (f.k === 'hunt-pack') addLog(`사냥 꾸러미 — 뽑기권 +${f.tix} · 은자 +${unit(f.gold)}`);   // v838
    else if (f.k === 'fest-left') { const t = `지난 축제에서 남은 물건 ${f.cost}개를 바꿨어요 — ${Object.entries(f.give).map(([k, n]) => `${msName(k)} ${n}`).join(' · ')}`; if (covered()) toastLate(t, true); else toast(t); addLog(t); }   // v746 · v842 물건이 들어온 알림이라 오래 밀려도 버리지 않는다
    else if (f.k === 'fate') { if (!opt.autoGrow) toast('기연이 찾아왔어요 — 왼쪽 위 「기연」을 눌러요'); addLog('기연이 찾아왔어요'); }
    else if (f.k === 'sudden') toast(`돌발 미션: 10분 안에 ${f.need}마리`);
    else if (f.k === 'realm') addLog(f.n > 1 ? `경지 ${f.lv - f.n} → ${f.lv}` : `경지 ${f.lv}`);
    else if (f.k === 'bag-trim') { addLog(`가방이 가득 차 안 쓰는 장비 ${f.n}개를 분해`); toast(`가방이 가득 차 안 쓰는 장비 ${f.n}개를 분해했어요`); }   // v781
    else if (f.k === 'gacha-lv') addLog(`뽑기 레벨 ${f.lv}`);
    else if (f.k === 'gdx') addLog(`장비 도감 별 +${f.add} — 모두 ${f.stars}개`);   // v831
    else if (f.k === 'tree') { const sk = skillById(f.id); toast(`${sk?.name} 강화 완료`); }
    else if (f.k === 'overtime') { const sec = Math.round(f.ms / 1000); play('boss'); buzz(40); chbBanner('연장전!', `두목 체력 ${f.left}% — ${sec}초 더`, 'over'); addLog(`연장전 — 두목 체력 ${f.left}% 남아 ${sec}초 더`); }   // v840
    else if (f.k === 'challenge') { play('boss'); addLog(f.practice ? `연습 — ${CHBOSS[f.chb].name}` : f.raid ? `토벌 — ${CHBOSS[f.chb].name} · Lv ${f.idx}` : `${Math.ceil(f.idx / 10)}장 ${((f.idx - 1) % 10) + 1}칸 ${f.chb ? '장 두목' : '두목'} 도전`); if (f.chb) chbIntro(f.chb); }
    else if (f.k === 'raid-end') showRaidResult(f);
    else if (f.k === 'shelve') toast('들판 두목은 미뤄 뒀어요 — 끝나면 다시 도전해요');   // v852
    else if (f.k === 'stage-clear' || f.k === 'stage-fail') { const K = bossFeel.kill; if (f.k === 'stage-clear' && K && K.F === g.lastFight && now() - K.at < 200) setTimeout(() => showResult(f), g.lastFight?.def?.chb ? 850 : 600); else showResult(f); }   // 마지막 일격 연출(파편 · 느린 화면)이 보이도록 결과 창은 그 뒤에
    else if (f.k === 'dungeon-start') { closeWin(); play('tense'); if (f.type === 'wboss') wbIntro(); else if (f.type === 'graid') chbIntro(g.graidBoss()); else dgBanner(f.title, g.dgStatus()); addLog(`${f.title} 입장`); }
    else if (f.k === 'dungeon-end') {
      // v616 탑을 깨면 들판에 「n층 돌파!」 · 이정표면 「n층 상자!」 — 결과 창은 그 뒤에
      if (f.type === 'tower' && f.cleared) { chbBanner(`${f.floor}층 돌파!`, '영구 보너스', 'win'); buzz(40); if (f.chest) setTimeout(() => { chbBanner(`${f.chest}층 상자!`, '이정표 상자', 'win'); play('rare', 4); }, 1000); setTimeout(() => showDgResult(f), f.chest ? 2300 : 1300); }
      else showDgResult(f);
      if (f.type === 'wboss') wbPush(f.score);
      if (f.type === 'graid' && g.S.guildId && f.dmg > 0) sendAdd({ k: 'graid', gid: g.S.guildId, v: Math.round(f.dmg), lv: g.S.hero.lv });   // v550
    }
    else if (f.k === 'loot') lootFx(f);
    else if (f.k === 'tr') { toast(`초월 ${f.tr}단계 — 공격 · 체력 +${TR_EACH.atkP / 10}%씩 · 지금 +${(f.tr * TR_EACH.atkP) / 10}%`); addLog(`초월 ${f.tr}단계`); }   // v648
    else if (f.k === 'gear-eq') gqEqFeed(f);   // v631
    else if (f.k === 'ach') achFx(achById.get(f.id));
  }
  } finally { autoT = false; }
  lateTick(t);
  // v578 절전 — 2분 동안 손대지 않으면 어둡게 · 다섯 번에 한 번만 그림(엔진은 그대로) · 누르면 돌아옴
  saverTick(t);
  if (!document.hidden && !saverOn) { try { draw(); } catch (e) { ok = false; frameFail(e, 'draw'); } }   // 안 보이는 동안 · 절전 중엔 그리지 않는다(엔진은 돈다) — v587 절전은 아예 안 그림(발열)
  if (dust.length > 60) dust.splice(0, dust.length - 60);
  if (!saverOn && t - lastHud > 200) { lastHud = t; paintHud(); warmArt(); }
  if (t - lastSave > 10000) { lastSave = t; save(); cloudPush(false); sendFlush(); srvWeek(); if (net.online && socialPre) wbLastLoad(); }
  if (resTimer && t > resTimer) closeResult();
  comboTick(t);   // v564
  // v588 자동 성장 — 켜 두면 1분마다(두목전 · 던전 · 창이 열려 있을 땐 쉼)
  if (opt.autoGrow && g && t - (frame.ag || 0) > 60000 && !g.bossFight && !g.dg && !open) agRun(t);
  return ok;
}
// v588 자동 성장 한 번 — 1분마다(frame) · 돌아왔을 때 카드 앞에서도 한 번(returnQueue)
function agRun(t) {
  frame.ag = t; const r = g.autoGrow({ ...(opt.agGold ? {} : { kit: false, enh: false, train: false }), buff: !!opt.bfAuto, spend: !!opt.agSpend });   // v682 쌓인 재화 쓰기도 켤 때만   // v634 단약 자동은 설정을 켤 때만
  r.claim += rivalClaim();   // v743 주간 보상을 놓치지 않게
  if (r.buff) { addLog(`자동 성장 — 단약 ${r.buff}개 먹음`); paintBf(true); }   // v593 은자 아끼기
  // v589 문파 출석(서버) — 문파에 들었고 오늘 안 했으면
  if (net.online && g.S.guildId && guildState.war?.last) { const wr = g.gwarClaim(guildState.war.last, net.uid); if (wr) r.daily.push(`겨루기 보상 뽑기권 ${wr.tix}`); const lr = g.gleagueClaim(guildState.war.last, net.uid); if (lr) r.daily.push(`칠파 회전 ${lr.rank}위 뽑기권 ${lr.tix}`); }   // v635
  if (net.online && g.S.guildId && guildState.g && g.S.gChk !== dayKey(now())) { const G = guildState.g, gr = g.guildCheckin(Game.guildLvOf(G.exp)); if (gr) { r.daily.push('문파 출석'); sendAdd({ k: 'gchk', gid: g.S.guildId, v: 1, day: S2Net.kstDay() }); } }
  if (r.daily.length) agSum.daily += r.daily.length;
  if (r.claim || r.pull || r.coll || r.equip || r.kit || r.enh || r.train || r.restore || r.trade || r.journey || r.star || r.tower || r.ex || r.time || r.wish || r.tree || r.job || r.daily.length) {
    agSum.claim += r.claim; agSum.pull += r.pull + r.coll; agSum.kit += r.kit; agSum.enh += r.enh; agSum.train += r.train || 0; agSum.star += r.star || 0; agSum.tower += r.tower || 0; agSum.journey += r.journey || 0; agSum.ex += r.ex || 0; agSum.time += r.time || 0; agSum.wish += r.wish || 0; agSum.tree += r.tree || 0; agSum.job += r.job ? 1 : 0; save();
    addLog(`자동 성장 — ${[r.job && `${r.job}차 전직`, r.daily.length && r.daily.join(' · '), r.claim && `보상 ${r.claim}`, r.pull && `뽑기 ${r.pull}`, r.coll && `병기·동료·영물 ${r.coll}`, r.equip && '장비 바꿈', r.kit && `무공 +${r.kit}`, r.tree && `무공 강화 ${r.tree}점`, r.enh && `강화 +${r.enh}`, r.train && `수련 +${r.train}`, r.restore && `파괴된 칸 복구 ${r.restore}`, r.trade && `복구 주문서 ${r.trade}장 → 강화석`, r.journey && `강호행 ${g.S.journey.step}단계`, r.star && `성혼 +${r.star}`, r.tower && `무한 탑 ${g.towerSt().best}층`, r.ex && `교환 ${r.ex}`, r.time && `시간 티켓 ${r.time}장`, r.wish && `심법 · 강호행 줄 ${r.wish}번 나아짐`].filter(Boolean).join(' · ')}`);
  }
}
// v513 두목전 결과 — 이기면 「STAGE CLEAR」 + 실제 보상 · 걸린 시간 · 다음 칸, 3초 막대가 차면 저절로 다음으로(설정에서 끔)
//   지면 까닭(시간 초과 · 두목 남은 체력 · 쓰러짐) + 강해지기 · 다시 도전 · 사냥 계속(3초)
const RES_MS = 3000;
function showResult(f) {
  const ch = Math.ceil(f.idx / 10), st = ((f.idx - 1) % 10) + 1, win = f.k === 'stage-clear', auto = opt.autoNext;
  if (win && auto && !f.chb?.first && !f.chb?.manual) {   // v826 자동 진행이면 창 대신 지나가는 띠 — 싸움을 덮지도 어둡게 하지도 않는다(창은 장 두목 첫 처치 · 자동 피하기 없이 첫 처치 · 진 때 · 자동 진행을 끈 때만) · v638 창을 보는 중이면 한 줄 알림
    if (document.body.classList.contains('winopen')) toast(`${ch}장 ${st}칸 클리어${f.gold ? ` — 은자 +${unit(f.gold)}` : ''}`); else { play('clear'); bgm(chapterOf(g.zoneLv())); stageBand(f, ch, st); }
    addLog(`${ch}장 ${st}칸 클리어 · ${(f.ms / 1000).toFixed(1)}초`); return;
  }
  // v837 창을 보는 중에 진 것도 이긴 것처럼 한 줄 알림 — 진 뒤엔 전투력이 5% 오르면 저절로 다시 도전하는데, 그 5%는 거의 장비 · 무공 창에서 오른다. 전엔 지면 「도전 실패」 창이 강화하던 창을 3초 덮었다
  const more = !win && f.prevLeft > f.bossLeft ? f.prevLeft - f.bossLeft : 0;   // v840 지난번 도전보다 더 깎은 몫(%p)
  const lost = () => addLog(`${ch}장 ${st}칸 두목에게 졌어요(${f.bossLeft}% 남음${more ? ` · 지난번보다 ${more}%p 더` : ''})`);
  if (!win && auto && document.body.classList.contains('winopen')) { toast(`${ch}장 ${st}칸 두목에게 졌어요 — 두목 체력 ${f.bossLeft}% 남음${more ? ` · 지난번보다 ${more}%p 더 깎았어요` : ''}`); lost(); return; }
  if (resWait(() => showResult(f), win ? null : lost)) return;   // v837
  play(win ? 'clear' : 'fail'); bgm(chapterOf(g.zoneLv()));
  const sec = (f.ms / 1000).toFixed(1), nch = Math.ceil(f.next / 10), nst = ((f.next - 1) % 10) + 1, newCh = win && nch !== ch;
  const tile = (cls, n, label, i) => `<div class="rt" style="--d:${0.35 + i * 0.12}s"><i class="coin ${cls}"></i><b data-n="${n}">0</b><small>${label}</small></div>`;
  const R = $('res');
  R.className = `open ${win ? 'win' : 'lose'}`;
  R.innerHTML = win
    ? `<div class="rp"><div class="rays"></div>
        <div class="rsub">${ch}장 ${esc(chapterName(f.idx))} · Stage ${st}/10</div>
        <div class="rtitle">${f.chb ? 'BOSS DEFEATED' : 'STAGE CLEAR'}</div>
        <div class="rmeta"><span>걸린 시간 <b>${sec}초</b></span>${f.deaths ? `<span>쓰러짐 <b>${f.deaths}</b></span>` : ''}</div>
        ${f.clean ? `<div class="rnew rclean">무상처 — 두목 패턴 ${f.clean.pats}번을 직접 모두 피함 · 은자 +${unit(f.clean.gold)}${f.clean.stones ? ` · 강화석 +${f.clean.stones}` : ''}</div>` : ''}
        ${f.chb?.first ? `<div class="rnew cbfirst"><img src="art/s2/chb/chb${f.chb.ch}.webp" alt=""><div><small>첫 처치 · 칭호</small><b>「${esc(f.chb.name)} 격파」</b><span class="g${f.chb.gear?.g}t">확정 장비 — ${GRADES[f.chb.gear?.g] || ''}품${f.chb.gear?.up ? '上' : ''} ${SLOT_NAME[f.chb.gear?.slot] || ''}</span></div></div>` : ''}
        ${f.again ? '<div class="rnew">이미 깬 칸 — 칸 보상은 처음 깰 때 한 번이에요</div>' : ''}
        <div class="rtiles">${f.gold ? tile('s', f.gold, '은자', 0) : ''}${f.tix + (f.chb?.tix2 || 0) ? tile('t', f.tix + (f.chb?.tix2 || 0), '뽑기권', 1) : ''}${f.chb?.stones || f.chb?.manual ? tile('st', (f.chb.stones || 0) + (f.chb.manual || 0), '강화석', 2) : ''}</div>${f.chb?.manual ? `<div class="rnew">자동 피하기 없이 첫 처치 — 강화석 +${f.chb.manual}</div>` : ''}
        <div class="rnext">${f.again && f.next !== f.idx + 1 ? `${cellName(f.next)}으로 돌아왔어요` : newCh ? `<em>새 장</em> ${nch}장 ${esc(chapterName(f.next))}` : `다음 · Stage ${nst}/10`}</div>
        <div class="racts"><button class="btn primary rgo" id="rout"><span>${f.again && f.next !== f.idx + 1 ? '사냥 계속' : '다음 스테이지 ▶'}</span><i class="rbar"></i></button></div>
        <label class="rauto"><input type="checkbox" id="rautochk" ${auto ? 'checked' : ''}> 3초 뒤 자동 진행</label></div>`
    : `<div class="rp">
        <div class="rsub">${ch}장 ${esc(chapterName(f.idx))} · Stage ${st}/10</div>
        <div class="rtitle">도전 실패</div>
        <div class="rmeta"><span>시간 초과 <b>${Math.round((f.limitMs || 0) / 1000)}초</b></span><span>두목 남은 체력 <b>${f.bossLeft}%</b></span>${more ? `<span class="rmore">지난번보다 <b>${more}%p</b> 더</span>` : ''}${f.deaths ? `<span>쓰러짐 <b>${f.deaths}</b></span>` : ''}</div>
        <div class="rtip">${ofTip() || pulseTip()}${g.stage().auto ? '<br>자동 도전은 더 강해지면(레벨업 · 전투력 +5%) 다시 해요 — 그동안은 ' + (f.next === f.idx ? '이 칸' : cellName(f.next)) + '에서 사냥' : ''}</div>
        <div class="racts"><button class="btn" id="rgrow">강해지기</button><button class="btn" id="ragain">다시 도전</button><button class="btn primary rgo" id="rout"><span>사냥 계속</span><i class="rbar"></i></button></div>
        <label class="rauto"><input type="checkbox" id="rautochk" ${auto ? 'checked' : ''}> 3초 뒤 자동 진행</label></div>`;
  // 보상 숫자가 0에서 차오른다
  const t0 = now();
  for (const b of R.querySelectorAll('.rt b')) { const n = +b.dataset.n, d = parseFloat(b.parentNode.style.getPropertyValue('--d')) * 1000; const tick = () => { const a = Math.min(1, Math.max(0, (now() - t0 - d) / 500)); b.textContent = unit(Math.round(n * (1 - (1 - a) ** 3))); if (a < 1 && R.classList.contains('open')) requestAnimationFrame(tick); }; tick(); }
  const arm = (on) => { resTimer = on ? now() + RES_MS : 0; R.classList.toggle('timed', on); const bar = R.querySelector('.rbar'); if (bar) { bar.style.animation = 'none'; void bar.offsetWidth; bar.style.animation = ''; } };
  arm(auto);
  $('rautochk').onchange = (e) => { opt.autoNext = e.target.checked; saveOpt(); arm(opt.autoNext); };
  $('rout').onclick = () => { play('click'); closeResult(); };
  if (!win) {
    $('ragain').onclick = () => { play('click'); closeResult(); g.retryBoss(f.idx); };   // v838 사냥하던 칸으로 돌아와 있어도 진 칸으로
    $('rgrow').onclick = () => { play('click'); closeResult(); if (growList().length) growGo(() => g.retryBoss(f.idx)); else openWin('char', 0); };   // v843 올릴 것이 있으면 창을 돌지 않고 그 자리에서
    pulseTipWire(); ofTipWire();   // v634 가장 뒤처진 것 「가기」 · v821 낡은 두목 차림 「차림」
  }
  if (win) addLog(`${ch}장 ${st}칸 클리어 · ${sec}초`); else lost();
}
// v826 칸 클리어 띠 — Stage 줄(#tc) 바로 아래 한 덩어리 · 누를 수 없고 2.4초 뒤 사라진다 · 잇따라 깨면 앞의 것을 갈아 끼운다
function stageBand(f, ch, st) {
  for (const o of document.querySelectorAll('.sband')) o.remove();
  const nch = Math.ceil(f.next / 10), tix = f.tix + (f.chb?.tix2 || 0), stn = f.chb?.stones || 0;
  const d = document.createElement('div'); d.className = `sband${f.chb ? ' chb' : ''}`;
  d.innerHTML = `<b>${f.chb ? `${ch}장 두목 격파` : `${ch}장 ${st}칸 클리어`}</b><span><em>${(f.ms / 1000).toFixed(1)}초</em>${f.gold ? `<i class="coin s"></i>+${fmt(f.gold)}` : f.again && !tix && !stn ? '이미 깬 칸' : ''}${tix ? `<i class="coin t"></i>+${tix}` : ''}${stn ? `<i class="coin st"></i>+${stn}` : ''}</span>${f.clean ? `<small>무상처 +${fmt(f.clean.gold)}${f.clean.stones ? ` · 강화석 +${f.clean.stones}` : ''}</small>` : nch !== ch && !f.chb ? `<small>새 장 — ${nch}장 ${esc(chapterName(f.next))}</small>` : ''}`;   // 은자는 짧게(fmt) — 띠가 길어지면 옆 칩을 덮는다 · 장 두목은 받는 것이 많아 「새 장」 줄을 뺀다(위 사냥터 이름이 바로 바뀐다)
  $('tc').append(d); setTimeout(() => d.remove(), 2400);
}
// v534 전투력 오름 — 0.5초 안에 바뀐 만큼 모아 「전투력 ▲ +N」 · 위 전투력 숫자가 번쩍(내려가면 붉게)
let pwLast = 0, pwAcc = 0, pwAt = 0, pwStart = 0;
function pwFit(d) {   // v840 사냥터 이름 · Stage 줄 앞에서 멈추게 — 수가 길면 백분율을 빼고, 그래도 길면 줄인다. 창 · 뽑기 화면이 떠 있으면 자리가 다르니 그대로(돌린 화면도 같은 셈 — offset은 돌리기 전 좌표)
  const tc = $('tc'); if (document.body.classList.contains('winopen') || document.querySelector('.gx') || !tc.offsetWidth) return;
  const room = tc.offsetLeft - (getComputedStyle(tc).transform === 'none' ? 0 : tc.offsetWidth / 2) - d.offsetLeft - 4, w = () => d.offsetWidth * 1.05;
  if (w() > room) d.classList.add('xs');
  if (w() > room && room > 40) d.style.scale = (room / w()).toFixed(3);
}
function pwWatch(pw) {
  const t = now();
  if (!pwLast) { pwLast = pw; return; }
  if (pw !== pwLast) { if (!pwAcc) pwStart = pwLast; pwAcc += pw - pwLast; pwAt = t; pwLast = pw; }
  if (pwAcc && t - pwAt > 450 && pwStart && Math.abs(pwAcc) / pwStart < 0.01) pwAcc = 0;   // 1% 안 되는 오르내림(레벨업 등)은 조용히
  if (pwAcc && t - pwAt > 450) {
    const up = pwAcc > 0, d = document.createElement('div'); d.className = `pwpop ${up ? 'up' : 'dn'}`;
    const pct = pwStart ? Math.abs(pwAcc) / pwStart : 0;
    d.innerHTML = `<small>전투력</small><b>${up ? '▲' : '▼'} ${unit(Math.abs(pwAcc))}</b>${pct >= 0.002 ? `<em>${up ? '+' : '-'}${(pct * 100).toFixed(pct >= 0.1 ? 0 : 1)}%</em>` : ''}`;
    for (const o of document.querySelectorAll('.pwpop')) o.remove();
    document.body.append(d); setTimeout(() => d.remove(), 1800); pwFit(d);
    const el = $('pw'); el.classList.remove('pwup', 'pwdn'); void el.offsetWidth; el.classList.add(up ? 'pwup' : 'pwdn');
    if (up && pct >= 0.03) play('coin');
    pwAcc = 0;
  }
}
// v539 대결 화면 — 대결은 능력치로 공정하게 정해지고(엔진) 화면은 그 기록을 그대로 다시 보여 준다.
//   지금 장 배경(어둡게) 위에 내 무인(왼쪽) · 상대(오른쪽) · 위에 이름판 + 체력 막대 · 3·2·1 비무 시작!(0.9초) · 피해 숫자 · 충격 고리 · 막타는 0.4초 느리게
//   → 결과 카드(승/패 · 점수 · 등급 막대 · 다시/닫기) · 누르면 건너뛰기. 그래픽 낮음이면 3·2·1 · 느린 막타 · 고리 없이
const lookEqOf = (lk, lv) => Object.fromEntries(SLOTS.map((sl) => [sl, { slot: sl, g: lk && lk[sl] != null ? lk[sl] : Math.min(6, Math.floor((lv || 1) / 25)), up: 0, subs: [] }]));
const duelHard = (p) => [`승률 ${p}%`, p >= 70 ? 'easy' : p < 35 ? 'hard' : 'even'];   // v731 전투력 비 → 실제 이길 확률
function duelTier(sc) {   // 엔진 등급표(하수 → 현경) — 지금 등급 · 다음 등급까지 몇 점 · 막대 비율
  const i = Math.max(0, PVP_TIERS.filter((t) => sc >= t.min).length - 1), cur = PVP_TIERS[i], nx = PVP_TIERS[i + 1];
  return { name: cur.name, next: nx ? nx.name : '', need: nx ? nx.min - sc : 0, p: nx ? Math.max(0, Math.min(1, (sc - cur.min) / (nx.min - cur.min))) : 1 };
}
// 대결 칸의 작은 모습들 — 창이 열려 있는 동안만 초당 열다섯 번쯤(창을 닫으면 저절로 멈춤)
let duelCvLoop = 0;
function duelCvRun() {
  if (duelCvLoop) return;
  let last = 0;
  const step = (ts) => {
    const cvs = document.querySelectorAll('#wb canvas.duel-cv'); if (!cvs.length) { duelCvLoop = 0; return; }
    if (ts - last > 66) {
      last = ts;
      for (const cv of cvs) { const d = cv._d; if (!d || !JOBS[d.job]) continue; const x = cv.getContext('2d'); x.clearRect(0, 0, cv.width, cv.height); drawHero(x, cv.width / 2, cv.height - 10, d.job, d.lv || 1, { t: (opt.gfx === 'low' ? 0 : ts / 1000) + d.ph, scale: 2.05, eq: d.eq, flip: true }); }
    }
    duelCvLoop = requestAnimationFrame(step);
  };
  duelCvLoop = requestAnimationFrame(step);
}
// 상대 하나와 겨루기(대결 칸 「도전」 · 결과 카드 「다시」)
function duelGo(i) {
  const r = g.pvpFight(i);
  if (r) { if (r.oppUid) net.pvpLog(r.oppUid, { name: g.S.nick, win: r.win, d: r.defD, seed: r.d }).catch(() => {}); rankPush(); closeWin(); duelShow(r, i); }
  return r;
}
// ── v843 한 번에 키우기 ── 받은 것으로 무인을 키우려면 창을 여덟아홉 곳 돌아야 했다(자동 성장은 처음에 꺼져 있다) → 자동 성장이 1분마다 하는 일을 단추로 한 번(engine growAll)
//   「은자 쓰기」를 껐으면 그대로 따른다 · 처음 한 번만 무엇을 쓰는지 묻는다 · 자동 성장을 켰으면 저절로 되니 단추를 보이지 않는다
const gwTry = (ok, bad) => `+${ok || 0}${bad ? ` · 실패 ${bad}` : ''}`;   // v849
const growOpt = () => (opt.agGold ? {} : { kit: false, enh: false, train: false });
const growList = () => (opt.autoGrow ? [] : g.growCan(growOpt()));
function growGo(again) {   // again = 진 창에서 눌렀으면 「다시 도전」
  if (!opt.growOk) {
    const L = [['뽑기권', '장비 · 병기 · 동료 · 영물 뽑기'], ['은자', opt.agGold ? '무공 · 강화 · 성혼(별이 떨어지지 않는 것만) · 마스터리 · 경지' : '쓰지 않아요 — 설정에서 껐어요'], ['그 밖', '스탯 · 무공 강화 점수 · 좋은 장비 끼기 · 전직 · 무한 탑 · 강호행 · 보상 받기']];
    pop('한 번에 키우기', `<p class="note gw-q">가진 것으로 지금 할 수 있는 것을 모두 해요</p>${L.map(([k, v]) => `<div class="ds-r op-do"><span>${k}</span><b>${v}</b></div>`).join('')}`, [['취소', null], ['키우기', () => { opt.growOk = true; saveOpt(); growGo(again); }]]); return undefined;
  }
  const r = g.growAll(growOpt());
  if (!r) { toast('지금은 올릴 것이 없어요 — 사냥으로 은자를 모아요'); return undefined; }
  for (let i = g.feed.length - 1; i >= 0; i--) if (g.feed[i].k === 'realm' || g.feed[i].k === 'gear-eq') g.feed.splice(i, 1);   // 결과 창에 있는 것은 들판 알림으로 또 띄우지 않는다(창 위를 덮었다)
  pwLast = r.pw1; pwAcc = 0; for (const o of document.querySelectorAll('.pwpop')) o.remove();   // 전투력 알림도 — 누르기 직전에 뜬 옛 알림까지
  const W = g.S.wallet, n = (r.pull || 0) + (r.coll || 0), pct = (r.pw1 / Math.max(1, r.pw0) - 1) * 100;
  const L = [r.job && ['전직', `${r.job}차`], n && ['뽑기', `${n}번`], r.equip && ['새 장비', `${r.equip}칸`], r.kit && ['무공', `+${r.kit}`], (r.enh || r.enhF) && ['강화', gwTry(r.enh, r.enhF)], (r.star || r.starF) && ['성혼', gwTry(r.star, r.starF)], r.stat && ['스탯', `${r.stat}점`], r.tree && ['무공 강화', `${r.tree}점`], r.mastery && ['마스터리', `${r.mastery}개`], r.realm && ['경지', `+${r.realm}`], r.tower && ['무한 탑', `${r.tower}층`], r.journey && ['강호행', `${g.S.journey.step}단계`], r.restore && ['칸 복구', `${r.restore}칸`], r.trade && ['강화석으로', `주문서 ${r.trade}`], r.claim && ['받은 보상', `${r.claim}개`]].filter(Boolean);
  save(); play('rare', 5); buzz(40); addLog(`한 번에 키우기 — ${L.map((x) => x.join(' ')).join(' · ')}${pct >= 0.05 ? ` · 전투력 +${pct.toFixed(1)}%` : ''}`);
  const show = () => {
    pop('한 번에 키우기', `<div class="gw-pw"><b>${pct >= 0.05 ? `전투력 +${pct.toFixed(1)}%` : '전투력은 그대로예요'}</b>${pct >= 0.05 ? `<small>${pwN(r.pw0)} → ${pwN(r.pw1)}</small>` : ''}</div><div class="duel-sum td-sum gw-sum">${L.map(([k, v]) => `<div><b>${k}</b><i>${v}</i></div>`).join('')}</div>${opt.autoGrow ? '' : '<div class="ret-ag ret-agask"><img alt="" src="art/s2/ui/auto.webp"><span>자동 성장을 켜면 1분마다 알아서 해요</span><button class="ret-agbtn" id="gw-agon">켜기</button></div>'}<p class="note gw-n">남은 은자 ${unit(W.gold || 0)} · 뽑기권 ${W['ticket:gear'] || 0} · 강화석 ${unit(W['item:stone'] || 0)}</p>`, again ? [['닫기', null], ['다시 도전', again]] : [['확인', null]]);
    const on = $('modal').querySelector('#gw-agon'); if (on) on.onclick = (e) => { e.stopPropagation(); play('click'); opt.autoGrow = true; saveOpt(); toast('자동 성장을 켰어요 — 설정에서 끌 수 있어요'); on.closest('.ret-agask').remove(); };
  };
  if (!r.job) { show(); return undefined; }
  closeWin(); setTimeout(function wait() { if (auTr || popBusy()) setTimeout(wait, 200); else show(); }, 300);   // 전직 순간(들판 연출)을 가리지 않게 — 끝난 뒤에
  return undefined;
}
// v735 오늘 할 일 한 번에 — 무엇을 했고 무엇이 남았는지 한 장으로
function todayDo(wait = false) {
  if (g.busy()) { if (!wait) { if ('today' in freeQ) return undefined; toast('싸움이 끝나면 바로 할게요'); } whenFree('today', () => { if (todayDo(true)) { save(); paintWin(); paintHud(); } }, 600); return undefined; }   // v739 기다렸다가
  const G = net.online && g.S.guildId && guildState.g, r0 = g.todayAll({ guildLv: G ? Game.guildLvOf(G.exp) : 0 }), more = rcTake(), r = r0 || (more ? { done: [] } : null); if (r && more) { r.done.push(['받을 보상', `${more}개`]); r.left = g.today().filter((x) => x.open && !x.done).map((x) => x.name); }   // v747 패스 · 축제 · 우편 · 도감도
  if (!r) { toast('지금 한 번에 할 것이 없어요 — 남은 것은 「가기」로'); return undefined; }
  if (r.duel) duelSend(r.duel);
  if (r.guild) sendAdd({ k: 'gchk', gid: g.S.guildId, v: 1, day: S2Net.kstDay() });
  if (r.wb) for (let i = 0; i < r.wb.n; i++) wbPush(r.wb.score);
  play('rare', 4); addLog(`오늘 할 일 — ${r.done.map((x) => x.join(' ')).join(' · ')}`);
  pop('오늘 할 일', `<div class="duel-sum td-sum">${r.done.map(([n, v]) => `<div><b>${esc(n)}</b><i>${esc(v)}</i></div>`).join('')}</div><p class="note">${r.left.length ? `남은 것 — ${r.left.map(esc).join(' · ')}` : '오늘 할 일을 다 했어요!'}</p>`, growList().length ? [['한 번에 키우기', () => growGo()], ['확인', null]] : [['확인', null]]);   // v843 받은 것으로 바로
  return r;
}
function duelSend(r) {
  (async () => { for (const x of r.list) if (x.oppUid) await net.pvpLog(x.oppUid, { name: g.S.nick, win: x.win, d: x.defD, seed: x.d }).catch(() => {}); })(); rankPush();
}
// v731 남은 대결을 한꺼번에 — 다시 보기 없이 결과만
function duelAll() {
  const T0 = duelTier(g.S.pvp?.score ?? 1000).name, r = g.pvpAll(); if (!r) return null;
  duelSend(r);
  const T1 = duelTier(r.score).name;
  pop(`대결 ${r.n}번 — ${r.win}승 ${r.n - r.win}패`, `<div class="duel-sum"><p><b class="${r.d >= 0 ? 'w' : 'l'}">${r.d >= 0 ? '+' : ''}${r.d}</b> 점수 → <b>${r.score}</b> · ${esc(T1)}${T1 !== T0 ? ` <em>${r.d >= 0 ? '오름!' : '내림'}</em>` : ''}${r.fame ? ` · 명성 +${r.fame}` : ''}</p>${r.list.map((x) => `<div><span class="${x.win ? 'w' : 'l'}">${x.win ? '승' : '패'}</span><b>${esc(x.name)}</b><i>${x.d >= 0 ? '+' : ''}${x.d}</i></div>`).join('')}</div>`, [['확인', null]]);
  return r;
}
function duelShow(r, again = -1) {
  for (const o of document.querySelectorAll('.duel')) o.remove();
  const low = opt.gfx === 'low', me = { name: g.S.nick || '나', job: g.S.hero.job, lv: g.S.hero.lv };
  const ov = document.createElement('div'); ov.className = `duel${low ? ' duel-low' : ''}`;
  const plate = (cls, w) => `<div class="dl-side ${cls}"><div class="duel-nm"><b>${esc(w.name)}</b><small>${esc(JOBS[w.job]?.name || '')} · Lv ${w.lv}</small></div><div class="dl-bar"><em></em><i></i></div><small class="duel-hp"></small></div>`;
  ov.innerHTML = `<canvas></canvas><div class="dl-top">${plate('me', me)}<div class="dl-vs">VS</div>${plate('op', r.opp)}</div><div class="dl-mid"></div><div class="duel-res"></div><div class="dl-skip">누르면 건너뛰기</div>`;
  $('battle').append(ov);
  const cv = ov.querySelector('canvas'), cx = cv.getContext('2d'), mid = ov.querySelector('.dl-mid'), res = ov.querySelector('.duel-res');
  const bars = ov.querySelectorAll('.dl-bar i'), trails = ov.querySelectorAll('.dl-bar em'), txt = ov.querySelectorAll('.duel-hp');
  const DPR = low ? 1 : Math.min(2, pxr()), speed = Math.max(1, r.ms / 9000), lead = low ? 0 : 900, SLOW = 400, SLOW_X = 0.22;
  const hp = [r.myHp, r.opp.hp], left = [r.myHp, r.opp.hp], floats = [], imps = [], atk = [-1e9, -1e9], hurt = [-1e9, -1e9];
  const opEq = lookEqOf(r.opp.lk, r.opp.lv), myEq = g.lookEq(), ch = chapterOf(g.zoneLv()), z = zoneFor(g.zoneLv());
  // 막타 — 진 쪽 체력이 처음 0이 되는 공격(시간이 다 되면 마지막 공격)
  let fin = r.log.length - 1;
  { const L = [...hp]; for (let j = 0; j < r.log.length; j++) { const e = r.log[j]; L[e[1]] -= e[2]; if (L[e[1]] <= 0) { fin = j; break; } } }
  let i = 0, done = false, t0 = now(), last = t0, debt = 0, vt = 0, pt = 0, slowAt = -1, shakeT = -1e9, shakeA = 0, flashT = -1e9, phase = low ? 'fight' : 'intro', introStep = -1;
  ov.dataset.phase = phase;
  const setPhase = (p) => { phase = p; ov.dataset.phase = p; };
  const say = (h, cls) => { mid.className = `dl-mid ${cls || ''}`; mid.innerHTML = h; };
  if (!low) { say('<b>3</b>'); play('tense'); }
  const close = () => { ov.remove(); paintHud(); };
  const showRes = () => {
    const P = g.S.pvp || {}, used = P.day === String(dayKey(now())) ? P.used || 0 : 0, can = again >= 0 && !r.friendly && used < 5;
    const s0 = r.score - (r.d || 0), T0 = duelTier(s0), T1 = duelTier(r.score), up = T1.name !== T0.name;
    res.className = `duel-res on ${r.win ? 'win' : 'lose'}`;
    res.innerHTML = `<div class="duel-wl">${r.win ? '승' : '패'}<small>${r.win ? 'WIN' : 'LOSE'}</small></div>
      <div class="duel-vs">${esc(me.name)} <i>vs</i> ${esc(r.opp.name)}</div>
      ${r.friendly ? '<div class="duel-dd">친선 대결 — 점수 그대로</div>' : `<div class="duel-dd"><b class="${r.d >= 0 ? 'w' : 'l'}">${r.d >= 0 ? '+' : ''}${r.d}</b> 점수 ${s0} → <b>${r.score}</b>${r.fame ? ` · 명성 <b class="w">+${r.fame}</b>` : ''}</div>`}
      <div class="duel-tr"><span>${esc(T1.name)}${up ? ` <em>${r.d >= 0 ? '오름!' : '내림'}</em>` : ''}</span><div class="duel-tp"><i style="width:${Math.round((up ? (r.d >= 0 ? 0 : 1) : T0.p) * 100)}%"></i></div><span>${T1.next ? `${esc(T1.next)}까지 ${T1.need}` : '최고 등급'}</span></div>
      <div class="duel-acts">${can ? `<button class="btn primary duel-again">다시 <small>${5 - used}번 남음</small></button>` : ''}<button class="btn duel-close">닫기</button></div>`;
    requestAnimationFrame(() => { const b = res.querySelector('.duel-tp i'); if (b) b.style.width = `${Math.round(T1.p * 100)}%`; });
    res.onclick = (ev) => ev.stopPropagation();
    res.querySelector('.duel-close').onclick = (ev) => { ev.stopPropagation(); play('click'); close(); };
    const ag = res.querySelector('.duel-again'); if (ag) ag.onclick = (ev) => { ev.stopPropagation(); play('click'); if (!duelGo(again)) toast('할 수 없어요'); save(); paintHud(); };
  };
  const finish = () => {
    if (done) return; done = true; setPhase('result');
    while (i < r.log.length) { const e = r.log[i++]; left[e[1]] -= e[2]; }
    say(''); showRes();
    play(r.win ? 'clear' : 'fail'); if (r.win) buzz(80);
    addLog(r.friendly ? `친선 대결 ${r.win ? '승리' : '패배'} — ${r.opp.name}` : `대결 ${r.win ? '승리' : '패배'} — ${r.opp.name} · 점수 ${r.d >= 0 ? '+' : ''}${r.d}`);
  };
  ov.onclick = () => { if (!done) finish(); else close(); };
  ov._st = () => ({ pt: Math.round(pt), ms: r.ms, phase, el: Math.round(now() - t0), i, n: r.log.length, fin });   // 시험이 보는 진행
  const tick = () => {
    if (!ov.isConnected) return;
    const n = now(), dt = n - last; last = n;
    const W = ov.clientWidth, H = ov.clientHeight; if (cv.width !== Math.round(W * DPR) || cv.height !== Math.round(H * DPR)) { cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
    const gy = H * 0.8, k = Math.min(1.5, H / 330), pos = [W * 0.37, W * 0.63];
    // 시계 — vt: 그리는 시계(느린 막타에 함께 느려짐) · pt: 기록 시계(대결 ms)
    const slowing = slowAt >= 0 && n - slowAt < SLOW, rate = slowing ? SLOW_X : 1;
    debt += dt * (1 - rate); vt = n - t0 - debt;   // 실제 시각에 묶는다(틀이 늦어도 길어지지 않게) — 느린 막타 동안 덜 간 만큼만 빼고
    if (phase === 'intro') {
      const el = n - t0, st = el < 220 ? 0 : el < 440 ? 1 : el < 660 ? 2 : 3;
      if (st !== introStep) { introStep = st; if (st === 1) say('<b>2</b>'); else if (st === 2) say('<b>1</b>'); else if (st === 3) { say('<b>비무 시작!</b>', 'go'); play('boss'); } }
      if (el >= lead) setPhase('fight');
    } else if (!done) {
      if (introStep === 3 && n - t0 > lead + 350) { introStep = 4; say(''); }
      pt = Math.max(pt, (n - t0 - lead - debt) * speed);
      while (i < r.log.length && r.log[i][0] <= pt) {
        const e = r.log[i], who = e[1];   // who = 맞는 쪽(0 나 · 1 상대)
        left[who] -= e[2]; atk[1 - who] = vt; hurt[who] = vt;
        const big = i === fin; i++;
        floats.push({ who, d: e[2], crit: e[3], big: e[4] || big, at: vt });
        if (!low && imps.length < 24 && (e[3] || e[4] || big)) imps.push({ x: pos[who], y: gy - 55 * k, at: vt, crit: !!(e[3] || big), dir: who ? 1 : -1, seed: (i * 37) % 1000 });
        play(e[4] ? 'skill' : 'hit');
        if (opt.shake && (e[3] || e[4] || big)) { shakeT = vt; shakeA = big ? 7 : e[3] ? 4 : 2.5; }
        if (big) { flashT = vt; if (!low && slowAt < 0) { slowAt = n; setPhase('final'); } vib('crit'); }
      }
      const slow2 = slowAt >= 0 && n - slowAt < SLOW;   // 막 느려지기 시작한 틀에서 바로 끝내지 않게
      if (phase === 'final' && !slow2) setPhase('fight');
      if (pt > r.ms + 300 && !slow2) finish();
    }
    // 그리기 — 배경(지금 장 · 어둡게) · 흔들림 · 막타 당김
    cx.setTransform(DPR, 0, 0, DPR, 0, 0); cx.clearRect(0, 0, W, H);
    const sa = vt - shakeT, q = opt.shake && sa < 160 ? shakeA * (1 - sa / 160) : 0;
    const fz = !low && slowAt >= 0 ? Math.max(0, 1 - Math.abs(n - slowAt - SLOW * 0.45) / (SLOW * 0.9)) * 0.1 : 0;   // 막타 — 맞는 쪽으로 살짝 당겼다 풂
    cx.save();
    if (q) cx.translate(Math.sin(vt * 0.09) * q, Math.cos(vt * 0.113) * q * 0.7);
    drawPaintedBack(cx, W, H, ch, 0, z, 0); const dq = low || RM?.matches ? 0 : scSt.q ?? 1; if (dq > 0) sceneBack(cx, W, H, gy, ch, vt / 1000, 0, k, dq);   // v800 비무대에도 날씨
    cx.fillStyle = 'rgba(6,4,2,.58)'; cx.fillRect(-10, -10, W + 20, H + 20);
    const vg = cx.createRadialGradient(W / 2, gy - 40, 20, W / 2, gy - 40, W * 0.6); vg.addColorStop(0, 'rgba(255,214,140,.10)'); vg.addColorStop(1, 'rgba(0,0,0,.55)'); cx.fillStyle = vg; cx.fillRect(-10, -10, W + 20, H + 20);
    const grd = cx.createLinearGradient(0, gy - 40, 0, H); grd.addColorStop(0, 'rgba(30,20,10,0)'); grd.addColorStop(1, 'rgba(30,20,10,.9)'); cx.fillStyle = grd; cx.fillRect(-10, gy - 40, W + 20, H);
    cx.strokeStyle = 'rgba(253,230,138,.18)'; cx.lineWidth = 1; cx.beginPath(); cx.ellipse(W / 2, gy + 2, W * 0.3, 10 * k, 0, 0, 7); cx.stroke();   // 비무대 테두리
    const tw = fin >= 0 && r.log[fin] ? r.log[fin][1] : 1;
    if (fz) { const zx = pos[tw], zy = gy - 50 * k, zz = 1 + fz; cx.translate(zx, zy); cx.scale(zz, zz); cx.translate(-zx, -zy); }
    for (const side of [0, 1]) {
      const a = Math.max(0, 1 - (vt - atk[side]) / 260), lunge = a > 0 ? Math.sin((1 - a) * Math.PI) : 0;
      const ha = Math.max(0, 1 - (vt - hurt[side]) / 180), dead = done && ((side === 0 && !r.win) || (side === 1 && r.win));
      const x = pos[side] + (side ? -1 : 1) * lunge * 26 * k - (side ? -1 : 1) * ha * 5 * k;
      cx.save(); if (dead) cx.globalAlpha = 0.45; else if (ha > 0.6 && !low) cx.filter = 'brightness(1.8) saturate(0.5)';
      cx.fillStyle = 'rgba(0,0,0,.35)'; cx.beginPath(); cx.ellipse(x, gy + 2, 22 * k, 5 * k, 0, 0, 7); cx.fill();
      drawHero(cx, x, gy + (dead ? 4 * k : 0), side ? r.opp.job : me.job, side ? r.opp.lv : me.lv, { t: vt / 1000, scale: 1.25 * k, eq: side ? opEq : myEq, flip: side === 1, lunge: lunge * 0.8 });
      cx.restore();
    }
    if (!low) drawImpacts(cx, (x, y) => [x, y], k, vt, imps);
    if (dq > 0) sceneFront(cx, W, H, gy, ch, vt / 1000, 0, k, dq);
    // 피해 숫자
    for (let j = floats.length - 1; j >= 0; j--) {
      const f = floats[j], a = (vt - f.at) / 900; if (a > 1) { floats.splice(j, 1); continue; }
      const x = pos[f.who] + (f.who ? 1 : -1) * 6, y = gy - 120 * k - a * 40 * k, pop = a < 0.12 ? 1 + (0.12 - a) * 4 : 1;
      cx.save(); cx.globalAlpha = 1 - a * a; cx.font = `900 ${(f.big ? 22 : 16) * k * (f.crit ? 1.2 : 1) * pop}px system-ui`; cx.textAlign = 'center'; cx.lineWidth = 4; cx.strokeStyle = '#000';
      cx.fillStyle = f.who ? (f.crit ? '#fde047' : '#fff') : '#fca5a5'; const s2 = unitD(f.d); cx.strokeText(s2, x, y); cx.fillText(s2, x, y); cx.restore();
    }
    cx.restore();
    const fa = (vt - flashT) / 140; if (!low && fa >= 0 && fa < 1) { cx.fillStyle = `rgba(255,248,225,${(1 - fa) * 0.45})`; cx.fillRect(0, 0, W, H); }   // 막타 번쩍
    if (phase === 'final') { cx.fillStyle = 'rgba(0,0,0,.28)'; cx.fillRect(0, 0, W, 22 * k); cx.fillRect(0, H - 22 * k, W, 22 * k); }   // 느린 막타 — 위아래 검은 띠
    for (const side of [0, 1]) { const rr = Math.max(0, left[side] / hp[side]); bars[side].style.width = trails[side].style.width = `${rr * 100}%`; txt[side].textContent = `${unit(Math.max(0, left[side]))} / ${unit(hp[side])}`; }
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
// v538 업적 달성 — 맨 위 가운데 금빛 띠(트로피 · 이름) · 소리. 결과 창 · 뽑기 · 대결 화면이 떠 있으면 닫힌 뒤에, 여럿이면 차례로(결과 창 단추를 가렸다)
const achQ = []; let achBusy = false, achWait = 0;
function achFx(a) {
  if (!a) return;
  addLog(`업적 달성 — ${a.name}`);
  achQ.push(a); if (achQ.length > 3) achQ.shift();
  setTimeout(achPump, 250);   // 같은 순간에 뜨는 뽑기 · 결과 화면이 먼저 자리 잡게
}
function achPump() {
  if (achBusy || !achQ.length) return;
  const cov = covered() || document.body.classList.contains('bossing'); if (cov) achHold = 0;
  const wait = cov || ($('toast').childElementCount > 0 && now() - (achHold ||= now()) < 6000);   // v842 알림 창 · 기능 소개 · 다른 알림이 끝난 뒤에(알림은 6초까지만 기다린다)
  if (wait) { if (!achWait) achWait = setTimeout(() => { achWait = 0; achPump(); }, 400); return; }
  achHold = 0; const a = achQ.shift(), ms = achQ.length ? 1500 : 2600; achBusy = true;
  const d = document.createElement('div'); d.className = 'achpop'; d.style.animationDuration = `${ms}ms`;
  d.innerHTML = `<i>🏆</i><div><small>업적 달성!</small><b>${esc(a.name)}</b><span>임무 → 업적에서 받기</span></div>`;
  document.body.append(d); play('rare', 4);
  setTimeout(() => { d.remove(); achBusy = false; achPump(); }, ms);
}
// v534 좋은 장비 줍기 — 오른쪽에 카드가 미끄러져 들어오고, 보품(4) 이상은 무인 자리에 빛기둥 · 소리
const LOOT_COL = ['#a8a29e', '#7cc47a', '#6aa8e0', '#b27ae0', '#e8c26a', '#e06a5a', '#ffffff'];
function lootFx(f) {
  const box = $('lootbox');
  const d = document.createElement('div'); d.className = `loot g${f.g}`; d.style.setProperty('--c', LOOT_COL[f.g] || '#fff');
  const pq = f.equipped ? gqPend.get(f.slot) : null; if (pq) gqPend.delete(f.slot);   // v631 같은 칸 장착 알림은 이 카드에 합침
  d.innerHTML = `<img src="${eqIcon(f.slot, { g: f.g, up: f.up, slot: f.slot })}" alt=""><div><b>${GRADES[f.g]}품${f.up ? '上' : ''} ${SLOT_NAME[f.slot]}</b><small>${f.equipped ? `획득 · 바로 낌!${pq && pq.dp > 0 ? ` <em>▲종합 +${unit(pq.dp)}</em>` : ''}` : '획득 · 가방으로'}</small></div>`;
  box.prepend(d); while (box.children.length > 3) box.lastChild.remove();
  setTimeout(() => d.classList.add('out'), 2600); setTimeout(() => d.remove(), 3100);
  if (f.g >= 4) { pillarAt = now(); pillarCol = LOOT_COL[f.g]; play('rare', f.g); buzz(60); }
  addLog(`${GRADES[f.g]}품${f.up ? '上' : ''} ${SLOT_NAME[f.slot]} 획득${f.equipped ? ' — 바로 낌' : ''}`);
}
let pillarAt = 0, pillarCol = '#e8c26a';
// v532 장 두목 등장 컷 — 그림이 밀려 들어오고 이름 · 칭호(1.8초)
function chbIntro(ch) {
  const D = CHBOSS[ch]; if (!D) return;
  for (const o of document.querySelectorAll('.chbin')) o.remove();
  const d = document.createElement('div'); d.className = 'chbin'; d.style.setProperty('--c', D.col);
  d.innerHTML = `<div class="cb-bg"></div><img src="art/s2/chb/chb${ch}.webp" alt="${esc(D.name)}"><div class="cb-t"><small>${ch}장 · 장 두목</small><b>${esc(D.name)}</b><span>${esc(D.title)}</span></div>`;
  d.querySelector('img').onerror = (e) => e.target.remove();   // 그림이 늦게 오면 오는 대로 뜬다(v850)
  $('battle').append(d); freezeUntil = now() + 1500; setTimeout(() => d.remove(), 2000); play('rare', 5); buzz(120);
}
function wbIntro() {
  for (const o of document.querySelectorAll('.chbin')) o.remove();
  const d = document.createElement('div'); d.className = 'chbin wb'; d.style.setProperty('--c', WBF.col);
  d.innerHTML = `<div class="cb-bg"></div><img src="art/s2/chb/wb1.webp" alt="${esc(WBF.name)}"><div class="cb-t"><small>WORLD BOSS</small><b>${esc(WBF.name)}</b><span>${esc(WBF.title)} · 90초</span></div>`;
  $('battle').append(d); freezeUntil = now() + 1500; setTimeout(() => d.remove(), 2000); play('rare', 6); buzz(160);
}
// v6xx 월드보스 위 띠 — 넣은 피해가 굴러 올라가는 큰 수 · 90초 시계 고리(싸움의 제한 시간) · 약점이면 빛남
const wbHudSt = { on: false, shown: 0, raf: 0 };
function wbHud(on) {
  const H = $('contest-hud'); H.classList.toggle('wbf', on);
  if (!on) { wbHudSt.on = false; return; }
  if (!document.querySelector('#wb-ring')) {
    const ring = document.createElement('div'); ring.id = 'wb-ring'; ring.className = 'wb-ring';
    ring.innerHTML = '<svg viewBox="0 0 40 40"><circle class="wb-rbg" cx="20" cy="20" r="17"/><circle class="wb-rfg" cx="20" cy="20" r="17" pathLength="100"/></svg><b>90</b>';
    const dm = document.createElement('div'); dm.id = 'wb-dmg'; dm.className = 'wb-dmg'; dm.innerHTML = '<small>넣은 피해</small><b>0</b>';
    H.prepend(ring); H.querySelector('.ch-h').after(dm);
  }
  if (!wbHudSt.on) { wbHudSt.on = true; wbHudSt.shown = 0; cancelAnimationFrame(wbHudSt.raf); wbHudSt.raf = requestAnimationFrame(wbHudTick); }
}
function wbHudTick() {
  const d = g?.dg; if (!wbHudSt.on || !d || d.type !== 'wboss') { wbHudSt.on = false; return; }
  const F = d.F, dmg = Math.round(F.dmgOut * WBF.sideX), lim = d.limitMs || F.limitMs || WBOSS.fightMs, left = Math.max(0, lim - F.t);
  const S = wbHudSt; S.shown = opt.gfx === 'low' ? dmg : S.shown + Math.max(1, (dmg - S.shown) * 0.18); if (S.shown > dmg) S.shown = dmg;
  const ring = document.querySelector('#wb-ring'), dm = document.querySelector('#wb-dmg');
  if (ring && dm) {
    ring.querySelector('.wb-rfg').style.strokeDashoffset = String(100 - (left / lim) * 100);
    ring.querySelector('b').textContent = String(Math.ceil(left / 1000)); ring.classList.toggle('late', left < 10000);
    dm.querySelector('b').textContent = unit(Math.round(S.shown)); dm.classList.toggle('weak', !!F.wbW);
  }
  S.raf = requestAnimationFrame(wbHudTick);
}
// 전직 이름 — 무리마다 차수 이름(화면에만 쓰는 이름)
const JB_TITLE = { sword: ['검사', '검협', '검호', '검성', '검신'], spear: ['창객', '창협', '창호', '창성', '창신'], fist: ['권객', '권협', '권호', '권성', '권신'], bow: ['궁객', '궁협', '궁호', '신궁', '궁신'], mage: ['방사', '도사', '진인', '선인', '천존'] };
const jbTitle = (job, n) => (JB_TITLE[job] || [])[n - 1] || `${n}차`;
// 전직 순간 — 화면 가득 「n차 전직 — 이름」 + 빛 터짐(1.6초 · 누르면 바로 닫힘 · 낮은 그래픽은 움직임 없이)
// v628 전직 순간(auAdvance) 끝에 뜬다 — 새 차수 빛깔 · 「평타 · 무공 빛깔이 바뀌었어요」 · 1.6초 뒤 저절로 닫힘(전엔 투명해진 채 남아 다음 한 번 누름을 먹었다)
function jbBanner(n) {
  for (const o of document.querySelectorAll('.jb-ban')) o.remove();
  const d = document.createElement('div'); d.className = `jb-ban${opt.gfx === 'low' ? ' jb-low' : ''}${auTr ? ' au-on' : ''}`;
  const p = advPal(g.S.hero.job, n); d.style.cssText = `--au-c:${p.c};--au-c2:${p.c2};--au-g:${p.glow}`;
  d.innerHTML = `<i class="jb-burst"></i><small>JOB ADVANCE</small><b>${n}차 전직 — ${esc(jbTitle(g.S.hero.job, n))}</b><span>${esc(JOBS[g.S.hero.job].name)} · 공격 · 체력 +${JOB_ADV[n].atkP / 10}% · 새 무공이 열렸어요</span><em class="au-ln">평타 · 무공 빛깔이 바뀌었어요</em>`;
  const off = () => { d.remove(); if (auTr) auEnd(); };   // 누르면 전직 순간도 같이 끝(붙잡아 둔 결과 창이 바로)
  d.onpointerdown = (e) => { e.preventDefault(); e.stopPropagation(); }; d.onclick = (e) => { e.preventDefault(); e.stopPropagation(); off(); }; $('battle').append(d);   // 누른 손이 아래 결과 창 단추로 새지 않게(누름은 막고 뗄 때 닫기)
  setTimeout(() => d.remove(), 1600); buzz([30, 40, 60]);
}
function chbBanner(big, small, kind) {
  for (const o of document.querySelectorAll('.cbban')) o.remove();
  const d = document.createElement('div'); d.className = `cbban ${kind}`; d.innerHTML = `<b>${esc(big)}</b>${small ? `<span>${esc(small)}</span>` : ''}`;
  $('battle').append(d); nhAt = -1e9; setTimeout(() => d.remove(), kind === 'win' ? 1600 : 1300);   // nhAt: 이 글 뒤로 지나는 피해 숫자를 바로 옅게(v850)
}
function dgBanner(title, st) {
  for (const o of document.querySelectorAll('.dgban')) o.remove();
  const d = document.createElement('div'); d.className = 'dgban';
  d.innerHTML = `<small>DUNGEON</small><b>${esc(title)}</b><span>${st ? `${DG_GOAL[st.clear]} · ${Math.round(st.leftMs / 1000)}초` : ''}</span>`;
  $('battle').append(d); setTimeout(() => d.remove(), 2200);
}
// v531 던전 결과 — 단계 결과 창과 같은 틀(#res)
const DG_GOAL = { kills: '몰려오는 적을 정해진 수만큼', boss: '두목 처치', wipe: '모든 적 처치', survive: '쓰러지지 않고 버티기', score: '30초 기세 쌓기 → 두목' };
// ── v636 기세동 ── 수련동 카드 보상 · 최고 기록 칩 · 들판 기세 막대 · 두목 등장 · 결과 별
const sgStars = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function sgRewardTxt(L) { const gm = (i) => unitS(Math.round(SURGE.goldMin[i] * KILLS_PER_MIN * goldPerMob(L))); return `은자 ~${gm(2)}</span><span class="sg-hrt">구슬 ~${SURGE.heart[2]}`; }   // 칩 둘(좁은 카드)
function sgBestChip() { const T = g.surgeSt(); return T.best ? `<span class="sg-best" title="최고 기록">${sgStars(T.star)} ${(T.best / 1000).toFixed(1)}초</span>` : `<span class="sg-best">${SURGE.starMs[0] / 1000}초 안 ★3</span>`; }
function sgHud(v) {
  const H = $('contest-hud'); H.classList.toggle('sg', !!v); if (!v) return;
  $('sg-n').textContent = v.phase ? `기세 ${v.stack}단` : `기세 ${v.stack}/${v.cap}`;
  $('sg-fill').style.width = `${(v.stack / v.cap) * 100}%`; $('sg-row').classList.toggle('full', v.stack >= v.cap);
  if (v.phase) { const i = SURGE.starMs.findIndex((t2) => v.bossMs <= t2); $('sg-p').textContent = `피해 +${v.dmgP}% · ${i < 0 ? '☆☆☆' : `${sgStars(3 - i)}까지 ${Math.max(0, (SURGE.starMs[i] - v.bossMs) / 1000).toFixed(1)}초`}`; }
  else $('sg-p').textContent = `피해 +${v.dmgP}% · 두목까지 ${Math.ceil(v.leftMs / 1000)}초`;
}
function sgBossFx() { const v = g.dgStatus()?.sg; chbBanner('두목 등장', v ? `기세 ${v.stack}단 · 피해 +${v.dmgP}%` : '', 'ult'); play('tense'); buzz(30); addLog(`기세동 두목 — 기세 ${v?.stack || 0}단`); }
function sgResultTxt(f) { return `<div class="rnew sg-res"><b>${sgStars(f.star || 0)}</b> 두목 ${((f.bossMs || 0) / 1000).toFixed(1)}초 · 기세 ${f.stack || 0}단${f.record ? ' · 최고 기록!' : ''}</div>`; }
function showWbResult(f) {
  // v6xx 월드보스 결과 카드 — 붉은 판 · 보스 그림 · 넣은 피해 큰 수 · 점수 · 이번 주 서열(알면) · 받는 것(패스 점수 · 공동 토벌 몫 · 주간 보상 예상)
  const R = $('res'), auto = opt.autoNext; play('clear');
  const rkKey = `wb:${wkStr(Date.now())}`, rkOf = () => rankCache[rkKey]?.r?.me || 0;
  const rkTxt = () => { const rk = rkOf(); return rk ? `${rk}위 · 주간 보상 뽑기권 ${g.wbRankReward(rk)}` : net.online ? '불러오는 중…' : '오프라인 — 주간 보상 적어도 뽑기권 ' + WEEK_REW.wb.at(-1)[1]; };
  R.className = 'open win wbr';
  R.innerHTML = `<div class="rp wb-res"><div class="wb-rsky"></div><img class="wb-rart" src="art/s2/chb/wb1.webp" alt="${esc(WBF.name)}">
      <div class="wb-rbody"><div class="rsub">월드보스 · ${esc(WBF.name)}</div>
      <div class="rtitle">${f.gaveUp ? '물러났어요' : 'WORLD BOSS'}</div>
      <div class="wb-rdmg"><small>넣은 피해</small><b data-n="${f.dmg}">0</b></div>
      <div class="wb-rgrid"><div><small>보스 점수</small><b>${unit(f.score)}</b></div><div><small>한 번 최고</small><b>${fmt(f.best)}</b></div><div><small>이번 주 합</small><b>${fmt(f.total)}</b></div><div><small>싸운 시간</small><b>${(f.ms / 1000).toFixed(0)}초${f.deaths ? ` · 쓰러짐 ${f.deaths}` : ''}</b></div></div>
      <div class="wb-rrew"><span>강호 패스 <b>+${PASS_PTS.wboss}</b></span><span>공동 토벌 <b>+${unit(f.score)}</b></span><span>이번 주 서열 <b id="wb-rrk">${rkTxt()}</b></span>${f.blood ? `<span>혈전패 <b>+${f.blood}</b></span>` : ''}</div>
      ${f.score >= f.best && f.score > 0 ? '<div class="rnew">이번 주 최고 기록!</div>' : ''}
      <div class="racts"><button class="btn primary rgo" id="rout"><span>사냥터로</span><i class="rbar"></i></button></div>
      <label class="rauto"><input type="checkbox" id="rautochk" ${auto ? 'checked' : ''}> 3초 뒤 자동 진행</label></div></div>`;
  const t0 = now(), b = R.querySelector('.wb-rdmg b'), n = f.dmg;
  const tick = () => { const a = Math.min(1, Math.max(0, (now() - t0 - 250) / 1100)); b.textContent = unit(Math.round(n * (1 - (1 - a) ** 3))); if (a < 1 && R.classList.contains('open')) requestAnimationFrame(tick); }; tick();
  if (net.online) { delete rankCache[rkKey]; setTimeout(() => rankLoad('wb').then(() => { const e = document.querySelector('#wb-rrk'); if (e) e.textContent = rkTxt(); }).catch(() => { const e = document.querySelector('#wb-rrk'); if (e) e.textContent = '불러오지 못했어요'; }), 1500); }   // 점수가 서버에 올라간 뒤에 센다
  resTimer = auto ? now() + RES_MS + 1500 : 0; R.classList.toggle('timed', auto);
  $('rautochk').onchange = (e) => { opt.autoNext = e.target.checked; saveOpt(); resTimer = opt.autoNext ? now() + RES_MS : 0; };
  $('rout').onclick = () => { play('click'); closeResult(); };
  addLog(`월드보스 — 피해 ${unit(f.dmg)} · 점수 ${unit(f.score)}`);
}
function showDgResult(f) {
  if (auHold(f)) return;   // v628 전직 순간이 도는 동안은 붙잡았다가 끝나면(넘기면) 바로
  if (resWait(() => showDgResult(f))) return;   // v837
  const win = f.cleared, auto = opt.autoNext, R = $('res');
  play(win ? 'clear' : 'fail');
  const tile = (cls, n, label, i) => `<div class="rt" style="--d:${0.35 + i * 0.12}s"><i class="coin ${cls}"></i><b data-n="${n}">0</b><small>${label}</small></div>`;
  const tiles = [f.gold && tile('s', f.gold, '은자', 0), f.exp && tile('x', f.exp, '경험치', 1), f.tix && tile('t', f.tix, '뽑기권', 2), f.stones && tile('st', f.stones, '강화석', 3), f.heart && tile('x', f.heart, '심법 구슬', 4), f.restore && tile('st', f.restore, '복구 주문서', 5)].filter(Boolean).join('');
  if (f.type === 'wboss') return showWbResult(f);
  if (f.type === 'fest') return showFestResult(f);   // v636
  const chestCan = f.type === 'tower' && win && f.chest && g.towerMsState().find((m) => m.floor === f.chest)?.state === 'can';
  const extra = f.type === 'tower' && win ? `<div class="rnew">무한의 탑 ${f.floor}층 돌파 — 영구 보너스</div>${f.chest ? `<div class="rnew">${f.chest}층 상자${chestCan ? '' : ' — 받았어요'}</div>` : ''}` : f.type === 'field' && win ? `<div class="rnew">경험치 ×${f.fx} · 처치 ${f.kills}마리 구간 ×${f.band}</div>` : f.type === 'job' && win ? `<div class="rnew">${f.n}차 전직!</div>` : f.star != null ? sgResultTxt(f) : '';
  R.className = `open ${win ? 'win' : 'lose'}`;
  R.innerHTML = `<div class="rp">${win ? '<div class="rays"></div>' : ''}
      <div class="rsub">${esc(f.title)}</div>
      <div class="rtitle">${win ? 'DUNGEON CLEAR' : f.gaveUp ? '나왔어요' : '던전 실패'}</div>
      <div class="rmeta"><span>걸린 시간 <b>${(f.ms / 1000).toFixed(1)}초</b></span><span>처치 <b>${f.kills}</b></span>${f.deaths ? `<span>쓰러짐 <b>${f.deaths}</b></span>` : ''}${f.merit ? `<span>공적 <b>+${f.merit}</b></span>` : ''}</div>
      ${win ? `${extra}<div class="rtiles">${tiles}</div>` : `<div class="rtip">${f.gaveUp ? '입장권은 이미 썼어요.' : '전투력을 올리고 다시 — 장비 강화 · 무공 · 동료'}</div>`}
      <div class="racts">${win ? '' : '<button class="btn" id="rgrow">강해지기</button>'}${chestCan ? '<button class="btn" id="rchest">상자 받기</button>' : ''}<button class="btn primary rgo" id="rout"><span>사냥터로</span><i class="rbar"></i></button></div>
      <label class="rauto"><input type="checkbox" id="rautochk" ${auto ? 'checked' : ''}> 3초 뒤 자동 진행</label></div>`;
  const t0 = now();
  for (const b of R.querySelectorAll('.rt b')) { const n = +b.dataset.n, d = parseFloat(b.parentNode.style.getPropertyValue('--d')) * 1000; const tick = () => { const a = Math.min(1, Math.max(0, (now() - t0 - d) / 500)); b.textContent = unit(Math.round(n * (1 - (1 - a) ** 3))); if (a < 1 && R.classList.contains('open')) requestAnimationFrame(tick); }; tick(); }
  const arm = (on) => { resTimer = on ? now() + RES_MS : 0; R.classList.toggle('timed', on); };
  arm(auto);
  $('rautochk').onchange = (e) => { opt.autoNext = e.target.checked; saveOpt(); arm(opt.autoNext); };
  $('rout').onclick = () => { play('click'); closeResult(); };
  if (!win) $('rgrow').onclick = () => { play('click'); closeResult(); if (growList().length) growGo(); else openWin('char', 0); };
  if (chestCan) document.querySelector('#rchest').onclick = (e) => { const r = g.towerMsClaim(f.chest); if (r) { play('coin'); toast(`${f.chest}층 상자 — 뽑기권 ${r.give['ticket:gear']} · 강화석 ${r.give['item:stone']}${r.give['ticket:pal'] ? ' · 병기 · 동료 · 영물 뽑기권 1씩' : ''}`); save(); paintHud(); } e.currentTarget.disabled = true; e.currentTarget.textContent = '받았어요'; };
  addLog(`${f.title} ${win ? '클리어' : '실패'} · ${(f.ms / 1000).toFixed(0)}초`);
}
// v541 토벌 결과 — 별이 하나씩 박힌다(새로 딴 별은 번쩍) · 최고 기록 · 보상
function showRaidResult(f) {
  if (resWait(() => showRaidResult(f))) return;   // v837
  const win = f.win, auto = opt.autoNext, R = $('res');
  play(win ? 'clear' : 'fail');
  const NM = { 'ticket:gear': ['t', '뽑기권'], 'item:stone': ['st', '강화석'] };
  const tiles = Object.entries(f.rew).map(([k, n], i) => `<div class="rt" style="--d:${1.2 + i * 0.12}s"><i class="coin ${NM[k]?.[0] || 's'}"></i><b data-n="${n}">0</b><small>${NM[k]?.[1] || k}</small></div>`).join('');
  const stars = [0, 1, 2].map((i) => `<i class="${i < f.stars ? 'on' : ''} ${i >= f.stars - f.newStars && i < f.stars ? 'new' : ''}" style="--d:${0.3 + i * 0.25}s">★</i>`).join('');
  R.className = `open ${win ? 'win' : 'lose'}`;
  R.innerHTML = `<div class="rp">${win ? '<div class="rays"></div>' : ''}
      <div class="rsub">${f.practice ? '두목 연습' : '장 두목 토벌'} · ${f.ch}장 ${esc(f.name)} · Lv ${f.lv}</div>
      <div class="rtitle">${win ? 'BOSS DEFEATED' : '토벌 실패'}</div>
      ${win ? `<div class="rdstars">${stars}</div>` : ''}
      <div class="rmeta"><span>걸린 시간 <b>${(f.ms / 1000).toFixed(1)}초</b></span>${win ? `<span>최고 <b>${(f.best / 1000).toFixed(1)}초</b>${f.best === f.ms ? ' <em class="rdnew">새 기록</em>' : ''}</span>` : `<span>두목 남은 체력 <b>${f.bossLeft}%</b></span>`}${f.deaths ? `<span>쓰러짐 <b>${f.deaths}</b></span>` : ''}</div>
      ${f.practice ? `<div class="rtip">연습이라 보상 · 기록은 없어요${f.perfects ? ` · 완벽 회피 ${f.perfects}번` : ''}</div>` : win ? `${f.newStars ? `<div class="rnew">새 별 ${f.newStars}개 — 별 보상</div>` : ''}<div class="rtiles">${tiles}</div>` : '<div class="rtip">토벌은 지금 칸 강함으로 나와요 — 전투력을 올리고 다시</div>'}
      <div class="racts"><button class="btn" id="rmore">토벌 목록 (${f.left}번 남음)</button><button class="btn primary rgo" id="rout"><span>사냥터로</span><i class="rbar"></i></button></div>
      <label class="rauto"><input type="checkbox" id="rautochk" ${auto ? 'checked' : ''}> 3초 뒤 자동 진행</label></div>`;
  const t0 = now();
  for (const b of R.querySelectorAll('.rt b')) { const n = +b.dataset.n, d = parseFloat(b.parentNode.style.getPropertyValue('--d')) * 1000; const tick = () => { const a = Math.min(1, Math.max(0, (now() - t0 - d) / 500)); b.textContent = unit(Math.round(n * (1 - (1 - a) ** 3))); if (a < 1 && R.classList.contains('open')) requestAnimationFrame(tick); }; tick(); }
  if (win) for (let i = 0; i < f.stars; i++) setTimeout(() => { if (R.classList.contains('open')) { play(i >= f.stars - f.newStars ? 'rare' : 'coin', 4); if (i >= f.stars - f.newStars) buzz(40); } }, 300 + i * 250 + 200);
  const arm = (on) => { resTimer = on ? now() + RES_MS + 1000 : 0; R.classList.toggle('timed', on); };
  arm(auto);
  $('rautochk').onchange = (e) => { opt.autoNext = e.target.checked; saveOpt(); arm(opt.autoNext); };
  $('rout').onclick = () => { play('click'); closeResult(); };
  $('rmore').onclick = () => { play('click'); closeResult(); openWin('dgn', 1); };
  addLog(`토벌 ${win ? `★${f.stars}` : '실패'} — ${f.name} · ${(f.ms / 1000).toFixed(0)}초`);
}
function closeResult() { resTimer = 0; $('res').className = ''; }
// 돌아왔을 때 대기열 — 방치 보상부터 하나씩
// v523 무인 고르기 — 직업마다 카드(무기 든 전신 · 이름 · 싸움 방식 · 거리 · 주 능력치). 누르면 시작
// v614 첫 화면 — 게임 이름 · 한 줄 소개 · 큰 무인 그림 · 역할 꼬리표 · 「추천」 하나(궁사: 다섯 직업 체력 · 방어는 같고 사거리가 가장 길어, 처음 30분 쓰러짐이 가장 적은 쪽)
const JOB_INFO = {
  sword: ['곧은 검으로 앞의 적을 벤다', '근접 · 고르게 센 기본형', '근접 · 균형'],
  spear: ['긴 창으로 멀찍이 찌르고 쓸어낸다', '근접 · 사거리 길고 여럿을 친다', '근접 · 여럿 베기'],
  fist: ['맨주먹 연타로 몰아친다', '근접 · 가장 빠른 연타', '근접 · 연타'],
  bow: ['멀리서 화살을 쏜다', '원거리 · 안전하게 먼저 친다', '원거리 · 선공'],
  mage: ['지팡이로 기운을 날린다', '원거리 · 넓은 무공', '원거리 · 광역'],
};
const JOB_REC = 'bow';
const STAT_KO = { str: '힘', agi: '민첩', ene: '기운' };
function pickJob() {
  const cards = Object.entries(JOBS).map(([k, j]) => `<button class="btn jobcard${k === JOB_REC ? ' rec' : ''}" data-job="${k}">${k === JOB_REC ? '<i class="jrec">추천</i>' : ''}<canvas width="160" height="200"></canvas><b>${j.name}</b><span class="jtag">${JOB_INFO[k]?.[2] || ''}</span><small>${JOB_INFO[k]?.[0] || ''}</small><em>주 능력치 ${STAT_KO[j.main] || j.main}</em></button>`).join('');
  pop(document.title || '무인 고르기', `<p class="jp-lead">무인 하나를 골라 강호로 — 싸움은 저절로, 키우기만 하면 돼요</p><div class="jobgrid">${cards}</div><p class="note jp-note">직업은 고른 뒤 바꿀 수 없어요(「설정 → 새로 시작」은 진행을 지워요) · 다른 기기 진행은 <a href="#" id="pj-g" class="pj-g">Google로 이어하기</a></p>`, []);
  const sh = $('modal').querySelector('.sheet'); sh.classList.add('wide', 'jobpick'); $('modal').classList.add('first'); modalOne = () => {};   // v736 고르기 전에는 닫히지 않는다(Esc · 바깥 누름 — 닫히면 빈 화면에 갇혔다)
 
  for (const b of sh.querySelectorAll('.jobcard')) b.onclick = () => { play('click'); closeModal(); sh.classList.remove('wide', 'enhs', 'jobpick'); start(b.dataset.job); };
  const pg = sh.querySelector('#pj-g');
  if (pg) pg.onclick = async (e) => { e.preventDefault(); play('click'); try { await net.init(); if (!net.online) { toast('인터넷에 연결되면 다시 눌러 주세요'); return; } const d = await net.switchTo(null); if (d) applyCloud(d); else toast('그 계정에는 새 시즌 진행이 없어요 — 무인을 골라 시작하세요(그 계정에 저장돼요)'); } catch (err) { toast(err?.code === 'auth/popup-closed-by-user' ? '취소했어요' : (err?.message || '이어하지 못했어요')); } };
  const t0 = now(); preloadHero(1); setTimeout(() => { preloadChapter(1, false); preloadMobs(1); }, 1200);   // v846 카드의 무인 그림부터 · 읽는 사이에 첫 사냥터 그림을
  const paint = () => {
    if (!sh.querySelector('.jobcard') || !modalOn()) return;   // v846 고른 뒤에도 1분 동안 닫힌 창에 다섯을 계속 그렸다
    for (const b of sh.querySelectorAll('.jobcard')) { const c = b.querySelector('canvas'), x = c.getContext('2d'); x.clearRect(0, 0, 160, 200); drawHero(x, 80, 194, b.dataset.job, 1, { t: (now() - t0) / 1000, scale: 2.05 }); }
    if (now() - t0 < 60000) requestAnimationFrame(paint);   // 그림이 늦게 오면 받는 대로 · 숨 쉬는 움직임
  };
  paint();
}
// v614 첫 판 길 안내 — 무인을 고른 바로 그 판에 세 걸음(들판 · 길잡이 · 장비). 어둡게 깔고 그 자리만 구멍(box-shadow) · 말풍선 · 「다음」/「건너뛰기」 · 밝힌 곳을 눌러도 다음.
//   끝내거나 건너뛰면 이 기기에 적어(ifu.s2.coach = done) 다시 안 띄운다. 이미 하던 세이브(Lv 2 이상 · 처치 1 이상)로 열면 보이지 않고 끝낸 것으로.
//   자동 시험(webdriver)에서는 window.__s2coach 가 켜져 있을 때만(다른 시험 흐름을 막지 않게)
const COACH_KEY = 'ifu.s2.coach';
let firstRun = false, coachStep = -1;
const coachDone = () => { try { return localStorage.getItem(COACH_KEY) === 'done'; } catch { return true; } };
const coachMark = () => { try { localStorage.setItem(COACH_KEY, 'done'); } catch { /* 저장 못 해도 이 판에선 끝 */ } };
const COACH = [
  { t: '싸움은 저절로 — 지켜보기만 해도 강해져요', el: () => $('cv'), field: true },
  { t: '길잡이를 따라가면 보상', el: () => $('qc') },
  { t: '장비 뽑기로 전투력을 올려요', el: () => document.querySelector('#mb .nb[data-tab="bag"]'), go: 'gear:1', goT: '뽑으러 가기' },   // v835 말로 끝내지 않고 뽑기 화면으로
];
const coachAllowed = () => !navigator.webdriver || !!window.__s2coach;
// v851 「지켜보기만 해도 강해져요」라 해 놓고, 정말 지켜보기만 하면 화면이 끝없이 어두웠다(3분 넘게 1/3에 멈춘 채 첫 두목까지 지나감) → 손대지 않고 이만큼 지나면
//   앞 두 걸음은 저절로 다음으로, 마지막 걸음은 접어 둔다(어둠을 걷고 싸움을 그대로 보여 준다)
const COACH_MS = [9000, 11000, 20000]; let coachAt = 0;
function coachMaybe() {
  if (coachDone() || !coachAllowed()) return;
  if (!firstRun && (g.S.hero.lv > 1 || (g.S.kills || 0) > 0)) { coachMark(); return; }   // 이미 하던 세이브
  // v835 그때 무엇이 열려 있으면 닫힐 때까지 기다린다 — 전엔 0.7초 뒤 한 번 보고 말아, 시작하자마자 「받을 보상」을 누른 사람은 길 안내를 영영 못 봤다(2분이 지나도록 못 띄우면 그만둔다)
  let n = 0; const go = () => { if (coachStep >= 0 || coachDone()) return; if (coachBusy()) { if (++n < 170) setTimeout(go, 700); return; } coachShow(0); };
  setTimeout(go, 700);
}
// 화면 위 사각형 — 손전화를 세로로 들어 body가 90° 돌았으면 body 안 좌표로 바꾼다
function coachRect(st) {
  const el = st.el(); if (!el || !el.offsetHeight) return null;
  // v825 먼저 body 안 좌표로 바꾼 다음에 들판 띠를 셈한다 — 전엔 기기 좌표로 셈한 뒤에 돌려서, 세워 든 손전화에서는 무인이 없는 곳이 밝았다
  const B = document.body, rot = B.classList.contains('rot'), hb = B.offsetHeight;
  const inB = (q) => (rot ? { left: q.top, top: hb - q.right, right: q.bottom, bottom: hb - q.left } : { left: q.left, top: q.top, right: q.right, bottom: q.bottom });
  let r = inB(el.getBoundingClientRect());
  if (st.field) {   // 들판 — 무인이 서 있는 곳(가로 20~80%는 늘 무인이 있는 띠) · 위 진행 줄 아래부터 발밑까지
    const tc = inB($('tc').getBoundingClientRect()), cam = window.__cam, w = r.right - r.left, hy = r.top + (cam ? cam[3] : (r.bottom - r.top) * 0.75);
    const top = Math.max(tc.bottom + 8, hy - 150), bot = Math.max(top + 60, Math.min(r.bottom - 8, hy + 16));
    r = { left: r.left + w * 0.2, top, right: r.right - w * 0.2, bottom: bot };
  }
  return { l: r.left, t: r.top, w: r.right - r.left, h: r.bottom - r.top };
}
function coachShow(i) {
  let box = document.querySelector('#coach');
  while (i < COACH.length && !coachRect(COACH[i])) i++;   // 숨은 것(길잡이 다 끝냄 등)은 건너뜀
  if (i >= COACH.length) { coachEnd(); return; }
  coachStep = i;
  if (!box) {
    box = document.createElement('div'); box.id = 'coach';
    box.innerHTML = '<div class="co-hole"></div><div class="co-bub"><span class="co-n"></span><p class="co-t"></p><div class="co-acts"><button class="btn co-skip">건너뛰기</button><button class="btn primary co-next">다음</button></div></div>';
    document.body.append(box);
    box.querySelector('.co-next').onclick = (e) => { e.stopPropagation(); play('click'); coachNext(); };
    box.querySelector('.co-skip').onclick = (e) => { e.stopPropagation(); play('click'); coachEnd(); };
    box.addEventListener('click', (e) => {   // 밝힌 곳을 누르면 다음 · 어두운 곳은 그냥 막는다
      if (e.target.closest('.co-bub')) return;
      const r = box.querySelector('.co-hole').getBoundingClientRect();
      if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) { play('click'); coachNext(); }
    });
    addEventListener('resize', coachPlace);
  }
  box.querySelector('.co-n').textContent = `${i + 1} / ${COACH.length}`;
  box.querySelector('.co-t').textContent = COACH[i].t;
  box.querySelector('.co-next').textContent = COACH[i].go ? COACH[i].goT : '다음'; box.querySelector('.co-skip').textContent = COACH[i].go ? '나중에' : '건너뛰기';
  box.dataset.step = String(i + 1); box.querySelector('.co-bub').classList.remove('wide');
  coachPlace(); coachAt = Date.now();
  clearInterval(coachShow.iv); coachShow.iv = setInterval(coachTick, 400);
}
function coachTick() {
  if (coachStep < 0) return;
  if (COACH[coachStep].field) coachPlace();   // 무인이 발판을 오르내리면 따라감
  if (Date.now() - Math.max(coachAt, lastInput) < COACH_MS[coachStep]) return;
  if (coachStep < COACH.length - 1) coachShow(coachStep + 1); else coachRest();
}
// 접어 둠 — 끝낸 것으로 적지는 않는다. 다음에 화면에 손을 대면(열린 창이 없을 때) 마지막 걸음 「뽑으러 가기」만 다시 보인다 · 그 사이 장비를 뽑아 봤으면 끝
function coachRest() {
  const t0 = Date.now(); coachOff();
  coachShow.iv = setInterval(() => {
    if (coachDone() || (g.S.gacha?.pulls || 0) > 0) { clearInterval(coachShow.iv); coachMark(); return; }
    if (lastInput > t0 && !coachBusy() && !document.querySelector('#feat')) coachShow(COACH.length - 1);
  }, 700);
}
function coachPlace() {
  const box = document.querySelector('#coach'); if (!box || coachStep < 0) return;
  coachPut(box, COACH[coachStep]);
}
// 구멍 · 말풍선 자리 — 길 안내(v614)와 기능 열림(v634)이 같이 쓴다
function coachPut(box, st) {
  const r = coachRect(st); if (!r) return;
  const pad = 6, h = box.querySelector('.co-hole'), b = box.querySelector('.co-bub');
  const H = { l: r.l - pad, t: r.t - pad, w: r.w + pad * 2, h: r.h + pad * 2 };
  Object.assign(h.style, { left: `${H.l}px`, top: `${H.t}px`, width: `${H.w}px`, height: `${H.h}px` });
  const VW = box.clientWidth, VH = box.clientHeight, gap = 10; let bw = b.offsetWidth, bh = b.offsetHeight;
  // v856 「지켜보기만 해도 강해져요」 상자가 낮은 화면(세로 390 아래)에선 싸우는 무인을 덮고 있었다 — 구멍 위에 못 들어가면 글과 단추를 한 줄로 납작하게 눕혀 위에 둔다(그 걸음 동안 그대로)
  if (st.field && (b.classList.contains('wide') || H.t < bh + gap + 8)) { b.classList.add('wide'); bw = b.offsetWidth; bh = b.offsetHeight; if (H.t < bh + gap + 4) { b.classList.remove('wide'); bw = b.offsetWidth; bh = b.offsetHeight; } }
  let x, y;
  if (st.field && H.t >= bh + gap + 4) { y = H.t - bh - gap; x = H.l + H.w / 2 - bw / 2; }   // 들판 — 구멍 위(무인이 가려지지 않게)
  else if (st.field) { const cam = window.__cam, hx = (cam ? cam[2] : 0) + ($('cv').getBoundingClientRect().left); x = hx < H.l + H.w / 2 ? H.l + H.w - bw - 8 : H.l + 8; y = H.t + 8; }   // 위에 자리가 없으면 구멍 안 위쪽 — 무인 반대편
  else if (VH - (H.t + H.h) >= bh + gap + 8) { y = H.t + H.h + gap; x = H.l + H.w / 2 - bw / 2; }   // 아래
  else if (H.t >= bh + gap + 8) { y = H.t - bh - gap; x = H.l + H.w / 2 - bw / 2; }   // 위
  else if (VW - (H.l + H.w) >= bw + gap + 8) { x = H.l + H.w + gap; y = H.t + H.h / 2 - bh / 2; }   // 오른쪽
  else { x = H.l - bw - gap; y = H.t + H.h / 2 - bh / 2; }   // 왼쪽
  b.style.left = `${Math.round(Math.max(8, Math.min(VW - bw - 8, x)))}px`; b.style.top = `${Math.round(Math.max(8, Math.min(VH - bh - 8, y)))}px`;
}
const coachBusy = () => !$('modal').classList.contains('hidden') || !!open || saverOn || !!g.bossFight || !!g.dg || $('res').classList.contains('open') || !!document.querySelector('.gx, .duel');
// v835 마지막 걸음(장비)은 닫히기만 했다 — 밝힌 「장비」 단추를 눌러도 아무 창도 안 열렸고, 뽑기권 150장을 든 채 한 시간을 그냥 사냥하는 사람이 나왔다(전투력 7배 차이) → 뽑기 화면으로 데려간다
function coachNext() { const go = COACH[coachStep]?.go; if (!go) { coachShow(coachStep + 1); return; } coachEnd(); openKey(go); }
function coachOff() { clearInterval(coachShow.iv); coachStep = -1; document.querySelector('#coach')?.remove(); removeEventListener('resize', coachPlace); }
function coachEnd() { coachOff(); coachMark(); }
// v634 기능 열림 띠 — 레벨로 열리는(또는 해 볼 만해지는) 것: 위에 「새로 열림 · ○○」 띠 · 그 창 단추에 구멍 뚫린 어둠(길 안내와 같은 자리 셈) · 「가 보기」.
//   한 번씩만(이 기기 ifu.s2.feat) · 처음 켤 때 이미 지난 것은 조용히 본 것으로 · 두목전 · 던전 · 결과 창 · 알림 · 창 · 절전 · 길 안내 중엔 기다린다.
//   자동 시험(webdriver)에서는 window.__s2feat 이 켜져 있을 때만(다른 시험 흐름을 막지 않게 — 그땐 옛 알림 「○○ 열림!」 그대로)
const FEAT_KEY = 'ifu.s2.feat';
const FEAT = [
  { id: 'exped', lv: 8, name: '원정', t: '원정권으로 떠나면 몇 시간 뒤 사냥 보상을 들고 와요', key: 'content:2', tab: 'dgn' },
  { id: 'tower', lv: 12, name: '무한 탑', t: '층을 오를수록 영구 보너스 · 10층마다 상자', key: 'content:1', tab: 'dgn' },
  { id: 'dg', lv: Math.min(...Object.values(DAILY_DUNGEONS).map((D) => D.unlockLv)), name: '수련동', t: '하루 세 번 — 은자 · 장비 · 강화석 · 경험치 · 기세 던전', key: 'content:0', tab: 'dgn', gate: true },
  ...JOB_LV.slice(1).map((lv, i) => ({ id: `adv${i + 1}`, lv, name: `${i + 1}차 전직`, t: i + 1 === 3 ? '전직 던전을 깨면 새 무공 칸 · 전직 갈래(둘 가운데 하나)도 골라요' : '전직 던전을 깨면 새 무공 칸이 열려요', key: 'hero:3', tab: 'char', gate: true, ...(i + 1 === 3 ? { at: '.pt-grid' } : {}) })),
  { id: 'mastery', lv: Math.max(21, Math.min(...MASTERY.map((m) => m.lv))), name: '마스터리',   // v644 Lv 20에 띠 셋(1차 전직 · 수련동 · 마스터리)이 몰려 — 한 레벨 뒤로
    t: '은자로 익히면 최종 피해가 붙어요', key: 'hero:2', tab: 'char' },   // 열린 때(Lv 20)가 아니라 「이제 가 볼 곳」으로
  { id: 'realm', lv: 22, name: '경지', t: '은자로 올리는 영구 공격 · 체력', key: 'grow:3', tab: 'char' },
  { id: 'party', lv: PARTY.openLv, name: '동행 토벌', t: '다른 무인 둘과 함께 두목 하나', key: 'party:0', tab: 'dgn' },
  { id: 'pvp', lv: 32, name: '대결', t: '다른 무인의 덱과 겨뤄 점수를 올려요', key: 'rival:1', tab: 'social' },
  // v644 v634~v642에 새로 생긴 것 — 소개가 없어 창 깊숙이 묻혀 있었다(at: 열고 나서 그 카드까지 내려 줌)
  { id: 'sp2', lv: 14, name: '내공 단계', t: `스탯을 ${SP2_EVERY}점 찍을 때마다 1단 — 특수점으로 두목 · 치명 피해 · 무공`, key: 'hero:0', tab: 'char', at: '.sp2-row' },
  { id: 'mx', lv: 16, name: '요괴록', t: '사냥한 몹이 쌓이면 별 — 별마다 몹 피해 · 은자', key: 'mx:0', tab: 'map' },
  { id: 'gdx', lv: 18, name: '장비 도감', t: '얻은 장비가 쌓이면 별이 저절로 — 별마다 보스 피해 · 체력', key: 'gdx:0', tab: 'map' },   // v831
  { id: 'reso', lv: 26, name: '영물 공명', t: `같은 무리 영물 ${RESO_NEED}마리를 함께 끼면 공명 효과`, key: 'grow:2', tab: 'comp', at: '.rs-grid' },
  { id: 'outfit', lv: OUTFIT_LV, name: '차림', t: '사냥용 · 두목용 한 벌씩 적어 두면 두목 싸움에 저절로 갈아입어요', key: 'gear:0', tab: 'bag', at: '#of-card' },   // v821 — 기능은 v634부터 있었는데 소개가 없었다
  { id: 'ex', lv: 34, name: '교환소', t: '대결 명성 · 문파 공적 · 월드보스 혈전패로 고르는 상점', key: 'shop:1', tab: 'town' },
].sort((a, b) => a.lv - b.lv);
const featAllowed = () => !navigator.webdriver || !!window.__s2feat;
let featSeen = null, featCur = null, featAt = 0, featHold = 0;   // v835 featAt: 띠가 뜬 시각 · featHold: 이때까지는 띠를 띄우지 않는다(절전에서 막 돌아옴)
const featSave = () => { try { localStorage.setItem(FEAT_KEY, JSON.stringify([...featSeen])); } catch { /* 저장 못 해도 이 판에선 본 것 */ } };
function featTick() {
  if (!g || !featAllowed()) return false;
  const L = g.S.hero.lv, due = FEAT.filter((f) => f.lv <= L);
  if (featSeen == null) {   // 처음 — 이미 지난 것은 조용히 본 것으로(하던 세이브)
    let t = null; try { t = localStorage.getItem(FEAT_KEY); } catch { /* 없음 */ }
    try { featSeen = new Set(t ? JSON.parse(t) : due.map((f) => f.id)); } catch { featSeen = new Set(due.map((f) => f.id)); }
    featSave();
  }
  if (featCur) { featPlace(); return false; }
  const wait = due.filter((f) => !featSeen.has(f.id));
  if (!wait.length) return false;
  if (wait.length > 3) { for (const f of wait.slice(0, -3)) featSeen.add(f.id); featSave(); }   // 한꺼번에 많이 오르면(돌아온 날) 마지막 셋만
  const busy = Date.now() < featHold || coachStep >= 0 || saverOn || g.bossFight || g.dg || open || !$('modal').classList.contains('hidden') || $('res').classList.contains('open') || document.querySelector('.gx, .duel') || document.body.classList.contains('bossing');
  if (busy) return false;
  const rdy = wait.filter((x) => !featSeen.has(x.id) && featEl(x));
  if (!rdy.length) return false;
  if (rdy.length > 1) featMany(rdy); else featShow(rdy[0]);
  return true;
}
// v837 둘 넘게 밀렸으면(돌아온 날 방치 보상으로 레벨이 한꺼번에 오름 · Lv 20처럼 둘이 같이 열림) 띠를 잇달아 띄우지 않고 한 장으로 — 전엔 어둠 + 띠가 세 번 연달아 떠 세 번 닫아야 했다.
//   「닫기」 = 다 본 것 · 「가 보기」 = 그것만 본 것(나머지는 그 창을 닫은 뒤 다시 — 하나 남으면 띠로)
function featMany(L) {
  for (const f of L) featSeen.add(f.id); featSave();
  pop('새로 가 볼 곳', `<div class="ftl">${L.map((f, i) => `<div class="ftl-r"><small>Lv ${f.lv}</small><div><b>${esc(f.name)}</b><span>${esc(f.t)}</span></div><button class="btn" data-i="${i}">가 보기</button></div>`).join('')}</div>`, [['닫기', null]]);
  for (const b of $('modal').querySelectorAll('.ftl-r .btn')) b.onclick = () => { const f = L[+b.dataset.i]; play('click'); for (const o of L) if (o !== f) featSeen.delete(o.id); featSave(); closeModal(); openKey(f.key); if (f.at) featScroll(f.at); };
  buzz(30);
}
const featEl = (f) => document.querySelector(`.nb[data-tab="${f.tab}"]`);
function featShow(f) {
  featSeen.add(f.id); featSave(); featCur = f; featAt = Date.now();
  document.querySelector('#feat')?.remove();
  const box = document.createElement('div'); box.id = 'feat'; box.dataset.id = f.id;
  box.innerHTML = `<div class="ft-ban"><small>${f.gate ? '새로 열림' : '이제 가 볼 곳'}</small><b>${esc(f.name)}</b></div><div class="co-hole"></div><div class="co-bub"><span class="co-n">Lv ${f.lv}</span><p class="co-t">${esc(f.t)}</p><div class="co-acts"><button class="btn co-skip">닫기</button><button class="btn primary co-next">가 보기</button></div></div>`;
  document.body.append(box);
  const go = (e) => { e?.stopPropagation(); play('click'); featEnd(); openKey(f.key); if (f.at) featScroll(f.at); };
  box.querySelector('.co-next').onclick = go;
  box.querySelector('.co-skip').onclick = (e) => { e.stopPropagation(); play('click'); featEnd(); };
  box.addEventListener('click', (e) => {   // 밝힌 단추를 누르면 그 창 · 어두운 곳은 닫기
    if (e.target.closest('.co-bub') || Date.now() - featAt < 600) return;   // v835 띠가 뜨는 순간에 닿은 손가락(다른 것을 누르려던)은 띠를 닫지 않는다 — 0.6초 뒤부터
    const r = box.querySelector('.co-hole').getBoundingClientRect();
    if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) go(e); else { play('click'); featEnd(); }
  });
  addEventListener('resize', featPlace);
  featPlace(); buzz(30);
}
// v644 그 카드까지 내려 준다(창이 그려진 다음 틀에서 · 카드 머리가 칸 줄 바로 아래로)
function featScroll(sel) {   // 창이 곧바로 한 번 더 그려지면(1초 시계 · 점) 맨 위로 돌아가므로 — 잠깐 뒤에 두 번 더 맞춘다(이미 그 자리면 그대로)
  const go1 = () => { const el = document.querySelector(`#panel-body ${sel}`), pb = $('panel-body'); if (!el || !pb) return; const c = el.closest('.card') || el, st = pb.querySelector('.subtabs'); pb.scrollTop += topIn(c, pb) - (st ? st.offsetHeight : 0) - 6; };
  requestAnimationFrame(go1); setTimeout(go1, 160); setTimeout(go1, 420);
}
function featPlace() { const box = document.querySelector('#feat'); if (box && featCur) coachPut(box, { el: () => featEl(featCur) }); }
function featEnd() { featCur = null; document.querySelector('#feat')?.remove(); removeEventListener('resize', featPlace); }
// v634 강함 진맥 — 캐릭터 → 스탯 칸 카드 하나: 층마다 「기준의 n%」 막대(100%가 금 선) · 가장 뒤처진 줄에 「여기부터」 · 「가기」
const pulsePct = (p) => `${Math.min(999, p)}%`;
function pulseCard(card) {
  const P = pulse(g), c = card('강함 진맥', `Stage ${P.L} 기준 무인과 견줌`);
  const box = document.createElement('div'); box.className = 'pz';
  box.innerHTML = (P.low ? `<div class="pz-top">가장 뒤처진 것 <b>${esc(P.low.name)}</b> · 기준의 ${pulsePct(P.low.pct)}</div>` : '<div class="pz-top ok">모든 층이 기준 이상이에요</div>')
    + P.rows.map((r) => { const low = P.low && r.k === P.low.k, w = Math.min(150, r.pct) / 1.5;
      return `<div class="pz-row${low ? ' low' : ''}${r.pct >= 100 ? ' over' : ''}" data-k="${r.k}"><span class="pz-n">${esc(r.name)}${low ? '<em class="pz-tag">여기부터</em>' : ''}</span><span class="pz-bar"><i style="width:${w.toFixed(1)}%"></i></span><b class="pz-p">${pulsePct(r.pct)}</b><small class="pz-d">${esc(r.desc)}</small>${low ? '<button class="btn primary pz-go">가기</button>' : ''}</div>`; }).join('');
  const go = box.querySelector('.pz-go'); if (go) go.onclick = () => { play('click'); if (P.low.go === 'hero:0' && box.isConnected && $('panel-body').contains(box)) { [...document.querySelectorAll('#wb > .card')].find((x) => /^스탯 배분/.test(x.querySelector('h3')?.textContent || ''))?.scrollIntoView({ block: 'center' }); return; } openKey(P.low.go); };   // v706 이미 이 창 — 배분 칸으로 내려간다(전엔 눌러도 그대로였다)
  c(box); box.parentNode.classList.add('pz-card');
}
// 두목에게 졌을 때 결과 창 한 줄 — 가장 뒤처진 것 · 「가기」(없으면 옛 문구)
let pulseLow = null;
function pulseTip() {
  try { pulseLow = pulse(g).low; } catch { pulseLow = null; }
  return pulseLow ? `<span class="rpz">가장 뒤처진 것 <b>${esc(pulseLow.name)}</b> · 기준의 ${pulsePct(pulseLow.pct)} <button class="btn rpz-go" id="rpz">가기</button></span>` : '전투력을 올려 보세요 — 장비 뽑기 · 무공 강화 · 동료';
}
function pulseTipWire() { const b = document.querySelector('#rpz'), L = pulseLow; if (b && L) b.onclick = () => { play('click'); closeResult(); openKey(L.go); }; }
window.__s2pz = { featTick, featScroll, featList: () => FEAT.map((f) => ({ id: f.id, lv: f.lv, key: f.key, tab: f.tab, at: f.at || '' })), featCur: () => featCur, featReset: () => { featSeen = null; featEnd(); if ($('modal').querySelector('.ftl')) closeModal(); }, pulse: () => pulse(g), pulseLow: () => pulseLow };   // v634 시험 손잡이
// v614 처음 몇 걸음(길잡이 1~5) — 20초 동안 아무것도 안 누르면 길잡이 칸이 살짝 빛난다(20초마다). 절전 · 두목전 · 던전 · 창 · 알림 · 그래픽 낮음이면 안 함
const NUDGE_MS = 20000;
let nudgeAt = 0;
function nudgeTick() {
  const qc = $('qc');
  if (!g || coachStep >= 0 || opt.gfx === 'low' || saverOn || g.bossFight || g.dg || open || !$('modal').classList.contains('hidden') || qc.classList.contains('hidden')) return false;
  const cur = guideCurrent(g.S.q.guide), i = cur ? GUIDE.indexOf(cur) : -1;
  if (i < 0 || i >= 5) return false;
  const t = Date.now(); if (t - lastInput < NUDGE_MS || t - nudgeAt < NUDGE_MS) return false;
  nudgeAt = t; qc.classList.remove('nudge'); void qc.offsetWidth; qc.classList.add('nudge');
  setTimeout(() => qc.classList.remove('nudge'), 2600);
  return true;
}
// v536 출석 — 28칸 달력. 오늘 칸이 두근거리고 「출석」을 누르면 붉은 도장이 쾅 · 보상이 날아오른다
const attendLabel = (R) => {
  if (R.gear) return `${GRADES[R.gear.g]}품${R.gear.up ? '上' : ''} 장비`;
  if (R.goldMin) return `은자 ${unitS(R.goldMin * 27 * goldPerMob(g.S.hero.lv))}`;   // 달력 칸은 좁다 — 짧게
  const k = Object.keys(R).find((x) => x.includes(':'));
  return k ? `${(ATTEND_NAME[k] || k).replace(' 뽑기권', '권')} ${R[k]}` : '';
};
const ATT_PIC = [['goldMin', 'silver'], ['item:stone', 'stone'], ['ticket:gear', 'pull'], ['ticket:weapon', 'pullw'], ['ticket:pal', 'pullp'], ['ticket:relic', 'pullr'], ['ticket:time', 'time'], ['item:restore', 'reset']];   // v700 다른 화면과 같은 그림(전엔 공 · 네모)
const attendIcon = (R) => `<img src="${R.gear ? eqIcon(['weapon', 'top', 'neck'][R.gear.g % 3], { g: R.gear.g }) : `art/s2/ui/${(ATT_PIC.find(([k]) => R[k]) || [0, 'chest'])[1]}.webp`}" alt="">`;
function attendGrid(stampDay) {
  const A = g.attendState(), done = A.n % ATTEND_DAYS, today = g.canAttend() ? done + 1 : 0;
  let h = '<div class="attg">';
  for (let d = 1; d <= ATTEND_DAYS; d++) {
    const R = ATTEND[d], got = d <= done && d !== stampDay, isT = d === today;
    h += `<div class="att${R.big ? ' big' : ''}${got ? ' got' : ''}${isT ? ' today' : ''}" data-d="${d}"><small>${d}일</small>${attendIcon(R)}<b>${attendLabel(R)}</b>${got ? '<span class="seal">받음</span>' : ''}</div>`;
  }
  return h + '</div>';
}
function attendPop() {
  if (!g || !g.canAttend()) return;
  const A = g.attendState(), day = g.attendNext(), sh = $('modal').querySelector('.sheet');
  pop('출석', `<p class="note">하루 한 번 · ${A.cycle ? `${A.cycle + 1}바퀴째 · ` : ''}오늘은 <b>${day}일째</b> — 7 · 14 · 21 · 28일은 큰 보상</p>${attendGrid()}`, [['나중에', null], ['출석', () => doAttend()]]);
  sh.classList.add('wide', 'attw');
}
function doAttend() {
  const r = g.attend(); if (!r) return;
  save(); paintHud();
  const sh = $('modal').querySelector('.sheet');
  sh.innerHTML = `<h2>출석 ${r.day}일째</h2>${attendGrid(r.day)}<div class="btn-row" style="margin-top:10px">${g.S.hero.lv >= 32 && g.todayChest().left ? '<button class="btn" id="att-all">오늘 할 일 모두 하기</button>' : ''}<button class="btn primary" id="att-ok">받기 완료</button></div>`;
  sh.classList.add('wide', 'attw'); $('modal').classList.remove('hidden');
  const cell = sh.querySelector(`.att[data-d="${r.day}"]`);
  setTimeout(() => { cell.classList.add('got', 'stamp'); cell.insertAdjacentHTML('beforeend', '<span class="seal">받음</span>'); play('burst'); buzz(80); shakeUntil = now() + 250; }, 250);
  setTimeout(() => { play(ATTEND[r.day].big ? 'rare' : 'coin', 5); const parts = [r.gold ? `은자 ${unit(r.gold)}` : '', ...Object.entries(r.items).map(([k, n]) => `${ATTEND_NAME[k] || k} ${n}`), r.gear ? `${GRADES[r.gear.g]}품${r.gear.up ? '上' : ''} ${SLOT_NAME[r.gear.slot]}` : '', r.title ? `칭호 「${r.title}」` : ''].filter(Boolean); toast(`출석 보상 — ${parts.join(' · ')}`); }, 700);
  const end = () => { play('click'); closeModal(); sh.classList.remove('wide', 'attw'); if (open) paintWin(); };
  $('att-ok').onclick = end; if ($('att-all')) $('att-all').onclick = () => { end(); todayDo(); save(); paintHud(); };   // v739 출석한 김에
}
// 돌아왔을 때 카드(ret-) — 비운 시간 · 얻은 것을 크게 세어 올림(0.8초 · 누르면 바로) · 무인이 칼을 들어 올림. 그래픽 낮음이면 움직임 없이
let retAg = { ...agSum };   // 자리를 비울 때(앱이 뒤로 갈 때)의 자동 성장 합 — 돌아와서 그 뒤로 한 일만 보인다
const hmm = (ms) => { const m = Math.floor(ms / 60000); return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`; };
function agLine(base) {
  if (!opt.autoGrow) return '';
  const d = (k) => Math.max(0, (agSum[k] || 0) - (base?.[k] || 0));
  return [d('job') && `${g.S.hero.adv}차 전직`, d('pull') && `뽑기 ${d('pull')}`, d('enh') && `강화 +${d('enh')}`, d('star') && `성혼 +${d('star')}`, d('kit') && `무공 +${d('kit')}`, d('tree') && `무공 강화 ${d('tree')}점`, d('train') && `수련 +${d('train')}`, d('tower') && `탑 ${d('tower')}층`, d('journey') && `강호행 ${d('journey')}단계`, d('wish') && `줄 굴림 ${d('wish')}`, d('time') && `시간 티켓 ${d('time')}장`, d('ex') && `교환 ${d('ex')}`, d('claim') && `보상 ${d('claim')}`, d('daily') && `하루 일 ${d('daily')}`].filter(Boolean).join(' · ');
}
function lvGain(exp) {   // 받으면 오를 레벨(경험치 덤까지 — 엔진 addExp와 같은 셈)
  const st = g.fighter(false).st, n = Math.floor(Math.round(exp * (1000 + (st.expP || 0)) / 1000));
  let lv = g.S.hero.lv, e = g.S.hero.exp + n, ups = 0;
  while (lv < LEVEL_MAX && e >= expToNext(lv)) { e -= expToNext(lv); lv++; ups++; }
  return ups;
}
// v839 카드 속 출석 줄 — 오늘 보상은 글로 · 이번 주 일곱 칸(28칸 가운데 오늘이 든 줄)은 그림으로. 28칸 달력은 메뉴의 「출석」에 그대로
const attendFull = (R) => [...Object.keys(R).filter((k) => k.includes(':')).map((k) => `${ATTEND_NAME[k] || k} ${R[k]}`), R.goldMin || R.gear ? attendLabel(R) : '', R.title ? '칭호' : ''].filter(Boolean).join(' · ');   // 칭호 이름은 받은 뒤 알림에
function retAttend() {
  const d = g.attendNext(), w0 = Math.floor((d - 1) / 7) * 7;
  return `<div class="ret-at"><div class="ra-t"><b>출석 ${d}일째</b><small>${attendFull(ATTEND[d])}</small></div><div class="ra-g" aria-hidden="true">${[1, 2, 3, 4, 5, 6, 7].map((i) => { const k = w0 + i; return `<i class="${ATTEND[k].big ? 'big ' : ''}${k < d ? 'got' : k === d ? 'today' : ''}">${attendIcon(ATTEND[k])}</i>`; }).join('')}</div></div>`;
}
const retLn = (k, ic, b, t) => `<div class="ret-ln ln-${k}"><img alt="" src="art/s2/ui/${ic}.webp"><b>${b}</b><span>${t}</span></div>`;
function sumLine(D) {   // 지난 접속 날의 첫 모습(engine daySnapTick)과 견줘 오른 것만
  if (!D) return ''; const a = D.from, b = D.to, gap = b.day - a.day, pw = a.pw > 0 ? Math.round((b.pw / a.pw - 1) * 1000) / 10 : 0;
  const L = [b.lv > a.lv && `레벨 +${b.lv - a.lv}`, pw > 0 && `전투력 +${pw}%`, b.top > a.top && `${b.top - a.top}칸 더 멀리`].filter(Boolean);
  return L.length ? retLn('sum', 'meter', gap <= 1 ? '어제보다' : `${gap}일 전보다`, L.join(' · ')) : '';
}
// rows: [[그림, 이름, 수, 앞글자]] — 0인 것은 빼고 보인다 · v839 ms가 없으면(방치 보상 없이 출석만) 시간 · 보상 칸은 그리지 않는다 · at 출석 줄 · more 받을 보상 · 지난번보다 줄
// v680 자동 성장이 꺼져 있으면 돌아왔을 때 카드에서 한 번에 켜게 — Lv 10부터 · 세 번까지만 묻는다
const AG_ASK = 'ifu-s2-agAsk';
function agAskNow() {
  if (opt.autoGrow || g.S.hero.lv < 10) return false;   // v744 20 → 10 — 손을 안 댄 무인은 두 시간에 Lv 13이라 정작 필요한 사람이 못 봤다
  let n = 0; try { n = +(localStorage.getItem(AG_ASK) || 0); } catch { /* 못 읽음 */ }
  if (n >= 3) return false;
  try { localStorage.setItem(AG_ASK, String(n + 1)); } catch { /* 못 씀 */ }
  return true;
}
function retCard(title, o, acts) {
  const rows = o.rows.filter((r) => r[2] > 0);
  const tile = ([ic, name, n, pre = '+']) => `<div class="ret-i"><img alt="" src="art/s2/ui/${ic}.webp"><b class="ret-n" data-n="${n}" data-p="${pre}">${pre}${opt.gfx === 'low' ? unit(n) : 0}</b><small>${name}</small></div>`;
  pop(title, `<div class="ret${o.small ? ' ret-s' : ''}"><canvas class="ret-hero" aria-hidden="true"></canvas><div class="ret-m">${o.ms != null ? `<div class="ret-t"><img alt="" src="art/s2/ui/time.webp"><b>${hmm(o.ms)}</b><span>${o.sub}</span></div>` : ''}${o.bar != null ? `<div class="ret-bar"><i style="width:${o.bar}%"></i></div>` : ''}${rows.length ? `<div class="ret-g">${rows.map(tile).join('')}</div>` : ''}${o.at || ''}${o.back ? `<div class="ret-back"><b>${o.back.d}일 만에 돌아온 선물</b> — 뽑기권 ${o.back.rew['ticket:gear']} · 시간 티켓 ${o.back.rew['ticket:time']} · 강화석 ${o.back.rew['item:stone']}</div>` : ''}${o.more || ''}${o.ag ? `<div class="ret-ag"><img alt="" src="art/s2/ui/auto.webp"><b>자동 성장</b><span>${o.ag}</span></div>` : ''}${o.agAsk ? '<div class="ret-ag ret-agask"><img alt="" src="art/s2/ui/auto.webp"><span>자동 성장을 켜면 비운 동안에도 알아서 강해져요</span><button class="ret-agbtn" id="ret-agon">켜기</button></div>' : ''}${o.note && !o.agAsk ? `<p class="ret-note">${o.note}</p>` : ''}</div></div>`, acts);
  const sh = $('modal').querySelector('.sheet'), box = sh.querySelector('.ret');
  sh.classList.add('rets'); sh.classList.toggle('retsm', !!o.small); box.classList.toggle('ret-still', opt.gfx === 'low');
  retHero(box.querySelector('.ret-hero'), o.small);
  retCount(box);
  const on = box.querySelector('#ret-agon'); if (on) on.onclick = (e) => { e.stopPropagation(); play('click'); opt.autoGrow = true; saveOpt(); toast('자동 성장을 켰어요 — 설정에서 끌 수 있어요'); on.closest('.ret-agask').remove(); };   // v680
}
function retCount(box) {
  const els = [...box.querySelectorAll('.ret-n')];
  const fin = () => { stop = true; for (const e of els) e.textContent = e.dataset.p + unit(+e.dataset.n); box.classList.add('ret-done'); };
  let stop = false;
  for (const e of els) { const t = e.textContent; e.textContent = e.dataset.p + unit(+e.dataset.n); let fs = parseFloat(getComputedStyle(e).fontSize) || 16; while (fs > 11 && e.scrollWidth > e.clientWidth) e.style.fontSize = `${--fs}px`; e.textContent = t; }   // v834 끝 값이 칸보다 길면 글자를 줄여 둔다(세는 동안의 수는 그보다 짧다)
  if (opt.gfx === 'low' || !els.length) return fin();
  const t0 = performance.now(), D = 800;
  const step = (t) => {
    if (stop || !box.isConnected) return;
    const a = Math.min(1, (t - t0) / D), e = 1 - (1 - a) ** 3;
    for (const el of els) el.textContent = el.dataset.p + unit(Math.round(+el.dataset.n * e));
    if (a < 1) requestAnimationFrame(step); else fin();
  };
  requestAnimationFrame(step);
  box.addEventListener('pointerdown', fin, { once: true });   // 누르면 바로 다 보임
}
function retHero(cv, small) {
  const D = Math.min(2, pxr()), w = small ? 84 : 110, h = small ? 100 : 132, x = cv.getContext('2d');
  cv.width = w * D; cv.height = h * D; cv.style.width = `${w}px`; cv.style.height = `${h}px`;
  const job = g.S.hero.job, lv = g.S.hero.lv, eq = g.lookEq(), to = POSES[job === 'fist' ? '올려치기' : '검거양'], t0 = performance.now(), low = opt.gfx === 'low';
  const paint = (t) => {
    const s = (t - t0) / 1000, k = low ? 1 : Math.min(1, s / 0.45), pose = mixPose(POSES.기모으기, to, 1 - (1 - k) ** 3);
    if (k >= 1 && !low) pose.lift += Math.sin(s * 3) * 1.6;
    x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); x.setTransform(D, 0, 0, D, 0, 0);
    const gr = x.createRadialGradient(w / 2, h * 0.55, 4, w / 2, h * 0.55, w * 0.62); gr.addColorStop(0, `rgba(232,194,106,${0.42 * k})`); gr.addColorStop(1, 'rgba(232,194,106,0)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    if (!low) for (let i = 0; i < 5; i++) { const a = (s * 0.9 + i / 5) % 1, px = w / 2 + Math.sin(i * 2.4) * w * 0.34, py = h * 0.8 - a * h * 0.6; x.globalAlpha = Math.sin(a * Math.PI) * 0.8; x.fillStyle = '#ffe6a0'; x.beginPath(); x.arc(px, py, 1.6, 0, 7); x.fill(); }
    x.globalAlpha = 1;
    drawHero(x, w / 2, h - 6, job, lv, { t: s, scale: small ? 0.88 : 1.12, eq, pose, me: 1 });
  };
  if (low) { paint(t0); setTimeout(() => cv.isConnected && paint(t0), 400); return; }   // 그림이 늦게 오면 한 번 더
  const loop = (t) => { if (!cv.isConnected || $('modal').classList.contains('hidden')) return; paint(t); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
// v829 「두 배로 받기」를 써 본 세이브(adDay가 남아 있다)에는 받기 하나로 합친 것을 세 번까지 알린다 — 단추가 왜 없어졌는지
const RET_X = 'ifu-s2-retx';
function retXNote() {
  if (!g.S.offline.adDay) return '';
  let n = 0; try { n = +(localStorage.getItem(RET_X) || 0); } catch { /* 못 읽음 */ }
  if (n >= 3) return '';
  try { localStorage.setItem(RET_X, String(n + 1)); } catch { /* 못 씀 */ }
  return '「두 배로 받기」는 받기에 합쳤어요 · 이제 늘 두 배';
}
// 돌아온 날 카드 — v839 방치 보상 · 출석 · 받을 보상 · 지난번보다를 한 장에 모아 「모두 받기」 한 번에.
//   전에는 창 넷(방치 보상 → 출석 → 도장 찍힌 달력 → 오늘의 요약)에 「받을 보상 → 모두 받기」까지 일곱 번 눌렀다.
//   p2(방치 몫)가 없으면 출석만 — 잠깐 비웠다 온 첫 접속 · 켜 둔 채 날이 바뀐 때. 같은 날 다시 오면 출석 줄 없이 방치 보상(과 받을 보상)만
function retOpen(p2, ag = '') {
  const at = g.canAttend(); if (p2 ? g.S.offline.pending !== p2 : !at) return;
  retShown = p2 || null; g.daySnapTick();   // 켜자마자 뜨는 카드에도 「지난번보다」가 있게(첫 틱보다 먼저일 수 있다)
  const L = rcList().filter((x) => x[2] !== 'ret'), n = L.reduce((a, x) => a + x[1], 0), ask = !!p2 && agAskNow();
  const todo = at && g.S.hero.lv >= 32 && g.todayChest().left > 0;   // v739 출석한 김에 — 오늘 할 일도
  const grow = !todo && !!p2 && !opt.autoGrow && g.S.hero.lv >= 10 && (p2.tix > 0 || growList().length > 0);   // v858 그날 두 번째부터는 받은 것으로 바로 키우기 — 전엔 받고 나서 창을 열어 세 번 더 눌렀다
  retCard(p2 ? '돌아오셨군요' : '오늘의 출석', { ...(p2 ? { ms: p2.ms, sub: `동안 홀로 ${unitD(p2.kills)}${p2.kills >= 10000 ? ' ' : ''}마리를 잡았어요${p2.capped ? ' · 최대 12시간' : ''}`, bar: Math.min(100, (p2.ms / (12 * 3600000)) * 100), back: p2.back,
    rows: [['silver', '은자', p2.gold], ['mastery', '경험치', p2.exp], ['realm', '레벨', lvGain(p2.exp)], ['pull', '뽑기권', p2.tix || 0]] } : { rows: [] }),
    ag, agAsk: ask, note: ask || !p2 ? '' : retXNote() || noteHint(p2), at: at ? retAttend() : '', more: (n ? retLn('rc', 'chest', `받을 보상 ${n}개`, rcText(L)) : '') + (p2?.back && n && (ask || ag) ? '' : sumLine(g.S.daySum)) },   // 줄이 넷을 넘으면 「지난번보다」는 뺀다(낮은 화면에서 단추를 밀어낸다)
  [...(todo ? [['받고 오늘 할 일까지', null]] : grow ? [['받고 한 번에 키우기', null]] : []), [at || n ? '모두 받기' : '받기', null]]);
  const box = $('modal').querySelector('.ret'), bs = [...$('modal').querySelectorAll('.btn-row .btn')], main = bs.at(-1);
  let took = false, timer = 0, say = '', want = false;   // want: 「받고 오늘 할 일까지」를 누른 뒤 급히 한 번 더(어디든) 눌러도 할 일은 그대로 한다
  const shut = () => {
    clearTimeout(timer); if (!box.isConnected || $('modal').classList.contains('hidden')) return;
    coinFly(box.querySelector('.ret-i img, .ra-g .stamp') || main, $('g-gold'), 8); closeModal(); if (say) toast(say); paintHud(); paintRc(true); paintWin();
    if (want) { if (todo) todayDo(); else growGo(); save(); paintHud(); }
  };
  const take = (go) => {   // 받기는 누르는 순간 한 번 — 도장이 찍히는 0.7초 뒤 저절로 닫힌다(한 번 더 누르면 바로)
    want ||= go; if (took) { shut(); return; } took = true;
    const w0 = { ...g.S.wallet }, from = rcText(L); if (p2 && g.S.offline.pending === p2) g.claimOffline();
    const r = g.attend(); if (at || n) rcTake(); g.daySumTake(); save();
    if (at || n) { const t = [msGot(w0, g.S.wallet), r?.gear && `${GRADES[r.gear.g]}품${r.gear.up ? '上' : ''} ${SLOT_NAME[r.gear.slot]}`, r?.title && `칭호 「${r.title}」`].filter(Boolean).join(' · '); say = `모두 받았어요${t ? ` — ${t}` : ''}`; addLog(`받은 보상 — ${[r && `출석 ${r.day}일째`, from].filter(Boolean).join(' · ')}`); }
    play(r && ATTEND[r.day].big ? 'rare' : 'coin', 5);
    const c = r && box.querySelector('.ra-g .today'); if (c) { c.classList.remove('today'); c.classList.add('stamp'); c.insertAdjacentHTML('beforeend', '<span class="seal">받음</span>'); buzz(60); }
    if (c && opt.gfx !== 'low') { main.textContent = '받았어요'; timer = setTimeout(shut, 700); } else shut();
  };
  main.onclick = () => take(false); if (todo || grow) bs[0].onclick = () => take(true);
  modalOne = () => main.click();   // 단추가 둘이어도 바깥 누름 · Esc는 받기
}
let retShown = null;   // 지금 카드가 보여 주는 방치 몫
function returnQueue() {
  if (tabLost) return;
  const p = g.returnCheck(now());
  const q = buildQueue([...(p ? [{ kind: 'offline', p }] : [])]);
  if (!q.length && g.canAttend() && !firstRun) whenFree('attend', () => retOpen(null), 600);   // v536 방치 보상이 없으면 바로 출석(v839 같은 카드) · v616 무인을 막 고른 판은 띄우지 않음(임무 → 출석 · 빨간 점으로)
  if (p && opt.autoGrow && !g.bossFight && !g.dg && !open && now() - (frame.ag || 0) > 60000) agRun(now());   // 돌아오자마자 자동 성장 한 번 — 카드에 함께 보인다
  for (const it of q) if (it.kind === 'offline') {
    const p2 = it.p, ag = agLine(retAg), openRet = (() => { const sh = $('modal').querySelector('.sheet'); return !$('modal').classList.contains('hidden') && sh.classList.contains('rets') && !sh.classList.contains('retsm'); })();
    if (openRet) { if (retShown === p2) continue; closeModal(); }   // 카드가 열린 채 또 비웠다 — 새 몫으로 다시(앞 몫은 엔진이 이미 넣음)
    if (p2.prev) toastLate(`앞서 안 받은 방치 보상도 넣었어요 · 은자 +${unit(p2.prev.gold)}${p2.prev.tix ? ` · 뽑기권 +${p2.prev.tix}` : ''}`, true);   // v842 곧 뜨는 카드가 닫힌 뒤에
    whenFree('ret', () => retOpen(p2, ag));
    retAg = { ...agSum };
  }
}
// v560 업데이트 소식 — 들어올 때 다른 창(방치 보상 · 출석)이 다 닫힌 뒤 한 번 · 설정에서 다시
function newsPop(list = NEWS.slice(0, 8), all = false) {
  if (!list.length) return;
  pop(all ? '업데이트 소식' : '새로 생긴 것', `<div class="news">${list.map((n) => `<div class="news-i"><b>${esc(n.title)}</b>${n.lines.map((l) => `<span>${esc(l)}</span>`).join('')}</div>`).join('')}</div>`);
}
// v688 새 판 알림 — 켜 둔 채 며칠 방치하면 옛 판 그대로였다. 20분마다 · 돌아왔을 때 sw.js의 판 번호를 보고, 새것이면 한가할 때 한 번 묻는다(설정에도 줄)
// v813 운영자 신고함 — 목록은 옛 게임과 함께 쓴다(js/operator.js). 기다리는 신고가 있으면 설정 단추에 빨간 점(운영자 계정에서만 · 들어올 때와 5분마다 · 창을 닫을 때 센다)
let repN = 0;
async function repCheck() {
  let n; try { n = await net.reportCount(); } catch { return; /* 못 셌으면 그대로 */ }
  if (n === repN) return;
  repN = n; navDots(); if (open === 'opt') paintWin();
}
function repPop() {
  pop('신고함', '', [['닫기', repCheck]]);
  const sh = $('modal').querySelector('.sheet'); sh.classList.add('wide'); sh.children[1].append(reportList(net, toast));
}
let updV = 0, updAt = 0;
const updAsked = () => { try { return Number(sessionStorage.getItem('ifu.s2.upd') || 0); } catch { return 0; } };
async function updCheck(force = false) {
  if (!g || (!force && Date.now() - updAt < 300000)) return; updAt = Date.now();
  try { const r = await fetch(`sw.js?ts=${Date.now()}`, { cache: 'no-store' }); if (!r.ok) return; const m = /ifu-v(\d+)/.exec(await r.text()); if (m && +m[1] > NEWS_V) updV = +m[1]; } catch { return; /* 오프라인 */ }
  updAsk();
}
function updAsk() {
  if (!updV || updAsked() >= updV) return;
  if (saverOn || document.hidden || open || g.bossFight || g.dg || popBusy()) { clearTimeout(updAsk.t); updAsk.t = setTimeout(updAsk, 5000); return; }   // 싸움 · 창 · 절전 중엔 기다린다
  try { sessionStorage.setItem('ifu.s2.upd', String(updV)); } catch { /* 못 씀 */ }
  pop('새 판이 나왔어요', '<p class="note">받으면 잠깐 다시 열려요. 진행은 저장해 두고 이어서 해요.</p>', [['나중에', null], ['지금 받기', updGo]]);
}
async function updGo() { save(); await Promise.race([cloudPush(true), new Promise((r) => setTimeout(r, 2500))]).catch(() => {}); location.reload(); }
function newsCheck() {
  if (!g) return;
  const list = newsSince(g.S.newsV ?? 0);
  if (!list.length) { g.S.newsV = NEWS_V; return; }
  const t0 = now(), iv = setInterval(() => {
    const busy = covered() || open || saverOn || talking() || lateT.length > 0;   // v842 기능 소개 · 다른 알림 뒤에
    if (busy && now() - t0 < 120000) return;
    clearInterval(iv); if (busy) return;
    // v839 새 판마다 글로 가득한 창이 떠서 돌아온 사람이 한 번 더 눌러야 했다 → 알림 한 줄(8초 · 누르면 그 창). 설정 「업데이트 소식」에서도 볼 수 있다
    g.S.newsV = NEWS_V; save(); const top = list.slice(0, 8);
    toast(`새로 생긴 것 ${list.length}가지 — 눌러서 보기`, () => { newsPop(top); if (top.some((n) => STAT_NEWS.includes(n.v))) statKnown(); });   // v822 익명 기록 소식을 봤다
  }, 800);
}
// v810 버그 신고 — 최근 오류 열 개를 이 화면이 열린 동안만 적어 두었다가, 신고를 보낼 때 함께 보낸다(저절로 보내지 않는다)
const bugErrs = [];
const bugNote = (m, st) => { const t = String(m || '').slice(0, 300); if (!t || bugErrs.at(-1)?.m === t) return; bugErrs.push({ at: Date.now(), m: t, st: String(st || '').slice(0, 800) }); if (bugErrs.length > 10) bugErrs.shift(); };
window.addEventListener('error', (e) => bugNote(e.message || e.error?.message, e.error?.stack));
window.addEventListener('unhandledrejection', (e) => bugNote(e.reason?.message || e.reason, e.reason?.stack));
let bugDraft = '';
function bugPop(withSave = true) {
  pop('버그 신고', `<textarea class="bug-t" rows="4" maxlength="2000" aria-label="버그 내용" placeholder="무엇이 이상했나요? (어디서 · 무엇을 했더니 · 어떻게 됐나)"></textarea><label class="bug-c"><input type="checkbox"${withSave ? ' checked' : ''}><span>지금 진행도 함께 보내기 — 같은 상황을 다시 열어 고칠 수 있어요</span></label><p class="note">글 · 판 번호 · 기기 종류 · 레벨 · 지금 칸 · 최근 오류가 운영자에게만 가요</p>`, [['닫기', null], ['보내기', () => {
    const text = bugDraft.trim(), inc = chk.checked; if (text.length < 4) { toast('무엇이 이상했는지 조금만 적어 주세요'); bugPop(inc); return; }
    if (Date.now() - bugAt < 20000) { toast('방금 보냈어요 — 조금 뒤에 다시'); return; }
    net.bugReport({ text, build: BUILD, ua: navigator.userAgent, lv: g.S.hero.lv, map: g.stage().idx, save: inc ? g.save() : '', errs: JSON.stringify(bugErrs) })
      .then(() => { bugAt = Date.now(); bugDraft = ''; toast('보냈어요 — 고마워요!'); }).catch((e) => toast(e?.code ? '보내지 못했어요 — 글은 남겨 뒀어요' : e.message)); }]]);
  const sh = $('modal').querySelector('.sheet'), ta = sh.querySelector('.bug-t'), chk = sh.querySelector('.bug-c input'); ta.value = bugDraft; ta.oninput = () => { bugDraft = ta.value; };
}
let bugAt = 0;
// v808 앱으로 설치 — 켤 때 이미 앱인지 적어 둔다(브라우저에서 전체 화면으로 바꾸면 display-mode가 앱과 같아진다)
const APPED = isStandalone();
function outside() {
  play('click'); save(); if (openExternal()) return;
  pop('바깥 브라우저로 열기', '<p class="note">화면의 「⋯」이나 공유 단추에서 「Safari로 열기」(또는 「다른 브라우저로 열기」)를 눌러 주세요.</p>', [['닫기', null]]);
}
// v854 방치 보상 알림 켜기 · 끄기 — 허락은 누른 바로 그때만 묻는다
async function noteFlip(v) {
  const r = await noteSet(v).catch(() => 'denied'); opt.capNote = r === 'on' || r === 'page'; saveOpt(); if (open === 'opt') paintWin();
  toast({ on: '방치 보상이 다 차면 알려 드려요', page: noteKind(APPED) === 'app' ? '켰어요 — 지금은 게임이 뒤에 켜져 있는 동안만 와요. 앱을 더 자주 열면 꺼 두어도 와요' : '켰어요 — 게임이 뒤에 켜져 있는 동안 알려 드려요', denied: '알림이 막혀 있어요 — 브라우저(앱) 설정에서 허용해 주세요', off: '방치 보상 알림을 껐어요' }[r]);
}
// 12시간이 다 차 멈췄던 날 카드에 두 번까지 — 켤 수 있는 기기에서만
function noteHint(p2) {
  if (!p2?.capped || opt.capNote || !noteKind(APPED) || noteDenied()) return '';
  let n = 0; try { n = +(localStorage.getItem('ifu.s2.notehint') || 0); } catch { /* 못 읽음 */ }
  if (n >= 2) return ''; try { localStorage.setItem('ifu.s2.notehint', String(n + 1)); } catch { /* 못 씀 */ }
  return '설정에서 「방치 보상 알림」을 켜면 다 찼을 때 알려 드려요';
}
function installHow() {
  const L = isIOS() ? ['Safari 아래쪽(또는 위쪽)의 공유 단추를 누르고', '「홈 화면에 추가」를 고른 뒤', '홈 화면에 생긴 아이콘으로 열어요'] : ['브라우저 메뉴(⋮)를 누르고', '「앱 설치」나 「홈 화면에 추가」를 고른 뒤', '홈 화면에 생긴 아이콘으로 열어요'];
  pop('앱으로 설치', `<div class="ds-list">${L.map((t, i) => `<div class="ds-r op-do ih"><span>${i + 1}</span><b>${t}</b></div>`).join('')}</div>${isIOS() ? `<p class="note">아이폰은 홈 화면 앱의 저장이 Safari와 따로예요. ${net.isGoogle() ? '앱에서 같은 Google로 들어오면 이어서 해요.' : '먼저 설정에서 「Google 연결」을 하거나 「저장 코드 → 복사」를 해 두면 앱에서 이어서 해요.'}</p>` : ''}`, [['닫기', null]]);
}
function installRow(R) {
  if (APPED || pcFramed) return null;
  const ia = inAppName(); if (ia) return R('바깥 브라우저로 열기', `${ia} 안에서는 Google 연결과 설치가 안 돼요`, [['열기', outside]], 'i:gate:出');
  if (canInstall()) return R('앱으로 설치', '홈 화면 아이콘으로 주소창 없이 바로 열려요', [['설치', () => { play('click'); install().then((ok) => { if (ok) toast('설치했어요 — 홈 화면 아이콘으로 열어요'); paintWin(); }); }]], 'i:screen:設');
  return matchMedia('(pointer: coarse)').matches ? R('앱으로 설치', '홈 화면 아이콘으로 주소창 없이 바로 열려요', [['방법', () => { play('click'); installHow(); }]], 'i:screen:設') : null;
}
// 카카오톡 · 인스타 … 안에서 열렸으면 위에 띠 하나 — 거기서 시작하면 저장이 그 앱 안에만 남는다
{ const ia = inAppName(); if (ia) { const d = document.createElement('div'); d.className = 'inapp'; d.setAttribute('role', 'status'); d.innerHTML = `<span>${ia} 안에서 열렸어요 — 여기서 한 진행은 다른 브라우저로 이어지지 않아요</span>`;
  const mk = (t, fn, c = '') => { const b = document.createElement('button'); b.className = `btn ${c}`; b.textContent = t; b.onclick = fn; d.append(b); }; mk('바깥으로 열기', () => outside(), 'primary'); mk('닫기', () => d.remove()); document.body.append(d); } }
function boot() {
  closeModal();
  // v778 출석 · 돌아옴 카드보다 먼저 알린다
  if (saveBack) pop('저장이 깨져 있었어요', `<p class="note">${saveBack > 1e12 ? `${dexDate(saveBack)} ${new Date(saveBack).toTimeString().slice(0, 5)}에 남겨 둔 저장으로` : '따로 남겨 둔 저장으로'} 이어 해요.<br>깨진 저장은 설정 「읽지 못한 저장」에 있어요.</p>`);
  setTimeout(() => net.init(), 1500);   // v525 계정 연결은 화면이 뜬 뒤
  paintNav(); paintHud();
  returnQueue();
  setTimeout(newsCheck, 1500);   // v560
  inviteCheck();   // v596
  coachMaybe();   // v614 첫 판 길 안내
  g.achSync();   // v704 길잡이 · 업적을 들어오자마자 맞춘다 — 전엔 첫 1분 동안 이미 한 단계가 0/1로 보였다
  setInterval(nudgeTick, 1000);   // v614 길잡이 살짝 빛남
  setInterval(updCheck, 1200000);   // v688
  setInterval(repCheck, 300000);   // v813
  noteBack(opt.capNote); setInterval(noteTick, 60000);   // v854
  setInterval(statTick, 60000);   // v820 익명 플레이 기록(바뀐 것이 있을 때 · 같은 날에는 30분에 한 번)
  setInterval(() => { if (talking() && Date.now() - (featTalk ||= Date.now()) < 8000) return; featTalk = 0; featTick(); }, 1000);   // v634 기능 열림 띠 · v842 떠 있는 알림이 끝난 뒤에(8초까지만 기다린다)
  wakeSync();   // v586 화면 켜 두기
  last = now(); lastMin = now();
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (!g) return; if (!document.hidden && !tabCheck()) return; if (document.hidden) { save(); cloudPush(true); retAg = { ...agSum }; statTick(true); noteAway(); } else { noteBack(opt.capNote); returnQueue(); last = now(); updCheck(); } });
window.addEventListener('pagehide', () => g && save());
// 컴퓨터: ← → 움직이기 · Space/↑ 점프 · ↓ 내려가기 · Shift/E 회피 · Q 무공 · Del 자동
const keyDir = { ArrowLeft: -1, ArrowRight: 1 };
const KEY_NB = ['.nb[data-tab="char"]', '.nb[data-tab="bag"]', '.nb[data-key="hero:1"]', '.nb[data-tab="comp"]', '.nb[data-tab="dgn"]', '.nb[data-tab="map"]', '.nb[data-tab="town"]', '.nb[data-tab="social"]', '#b-opt'];
const keyNb = (n) => document.querySelector(KEY_NB[n - 1]);
KEY_NB.forEach((q, i) => { const b = document.querySelector(q); if (b) b.dataset.k = i + 1; });   // 마우스 쓰는 기기에서만 작은 숫자로 보인다(index.html)
document.addEventListener('keydown', (e) => {
  const inM = !$('modal').classList.contains('hidden');
  if (e.key === 'Escape') { if (inM) modalOut(); else closeWin(); return; }
  if (!g || inM || e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target?.tagName || '')) return;
  if (/^[1-9]$/.test(e.key) && !e.repeat && !$('res').classList.contains('open')) { if (document.querySelector('#coach, #feat, #au-skip, .gx, .duel')) return; const b = keyNb(+e.key); if (b) { e.preventDefault(); b.click(); } return; }   // v736 숫자 = 창
  if (open) {   // v736 창 안 ← → = 옆 칸
    if (!keyDir[e.key]) return;
    const L = [...document.querySelectorAll('#panel-body .subtabs .seg.wide > button')], i = L.findIndex((b) => b.classList.contains('on') || b.classList.contains('active')); if (i < 0) return;
    e.preventDefault(); L[(i + keyDir[e.key] + L.length) % L.length].click(); return;
  }
  if (keyDir[e.key] && !e.repeat) g.hold(keyDir[e.key]);
  else if ((e.key === ' ' || e.key === 'ArrowUp') && !e.repeat) { e.preventDefault(); g.jump(); }
  else if (e.key === 'ArrowDown' && !e.repeat) g.down();
  else if ((e.key === 'Shift' || e.key === 'e' || e.key === 'E') && !e.repeat) g.dash();   // v546 회피
  else if (e.key === 'q' || e.key === 'Q') g.ensureFight().press('skill');
  else if (e.key === 'Delete' && !e.repeat) { g.setAuto(g.S.auto === false); paintHud(); }   // v834 누르고 있어도 한 번만
});
document.addEventListener('pointerdown', () => { unlock(); bgm(chapterOf(g?.zoneLv?.() || 1)); }, { once: false, passive: true });
document.addEventListener('keyup', (e) => { if (g && keyDir[e.key]) g.hold(0); });

// v514 가로 전용 — 늘 가로 배치(body.land). 손전화를 세로로 들면 body를 90° 돌려 가로로 보이게(세로 배치는 없앴다)
const bigSync = () => document.documentElement.classList.toggle('big', !!opt.big);   // v762
// v774 노치 · 둥근 모서리 여백(--sl · --sr)이 기본 10px보다 얼마나 더 큰지 — 변수는 env()라 재 봐야 안다
function safeExtra() {
  const e = document.createElement('i'); e.style.cssText = 'position:absolute;visibility:hidden;height:0;padding:0;border:0;box-sizing:content-box;width:calc(var(--sl) + var(--sr) - 20px)';
  document.body.append(e); const w = e.offsetWidth; e.remove(); return w || 0;
}
function fitLand() {
  const W = innerWidth, H = innerHeight, rot = H > W && matchMedia('(pointer: coarse)').matches, B = document.body;
  B.classList.add('land');
  B.classList.toggle('rot', rot); document.documentElement.classList.toggle('rot', rot);
  B.style.width = rot ? `${H}px` : ''; B.style.height = rot ? `${W}px` : '';
  // 돌린 뒤의 실제 가로 · 세로로 크기 반(media query는 기기 기준이라 돌린 화면에서 뒤바뀐다)
  //   v774 폭은 여백을 뺀 몫으로 — 852 아이폰은 양옆 59px씩 빼면 754라 좁은 화면 배치여야 한다(전엔 넓은 배치로 그려 「자동」이 무공 칸에 깔리고 칩끼리 겹쳤다)
  const ew = (rot ? H : W) - safeExtra(), eh = rot ? W : H, D = document.documentElement.classList;
  D.toggle('w800', ew <= 800); D.toggle('w760', ew <= 760); D.toggle('w720', ew <= 720); hudNarrow = ew <= 720; D.toggle('w600', ew <= 600); D.toggle('w560', ew <= 560); D.toggle('w640up', ew >= 640); D.toggle('h500', eh <= 500); D.toggle('h420', eh <= 420); D.toggle('h340', eh <= 340);
  { const id = $('idl'), to = $(ew <= 760 ? 'hchips' : 'tc'); if (id && to && id.parentNode !== to) to.append(id); }   // v853 좁으면 원정 칩도 칩 줄로
}
addEventListener('resize', fitLand); addEventListener('orientationchange', () => setTimeout(fitLand, 120));
fitLand(); bigSync(); setTimeout(fitLand, 500);   // v774 여백이 첫 그림 뒤에야 정해지는 전화기도 있다
// v519 전체 화면 — 손전화는 첫 터치에 저절로(주소창이 사라져 가로 화면이 더 넓다) · 가로 잠금은 전체 화면이어야 되는 브라우저가 많다
function goFull(on) {
  try {
    if (pcFramed) { window.parent.postMessage({ ifu: 'full', on: !!on }, location.origin); return; }   // v629 틀 안: 틀 바깥(pc.html)을 전체 화면으로
    if (!on) { document.exitFullscreen?.(); return; }
    const p = document.documentElement.requestFullscreen?.({ navigationUI: 'hide' });
    (p || Promise.resolve()).then(() => screen.orientation?.lock?.('landscape')).catch(() => {});
  } catch { /* 안 되는 브라우저 */ }
}
document.addEventListener('pointerdown', () => { if (matchMedia('(pointer: coarse)').matches && !matchMedia('(display-mode: standalone)').matches) goFull(true); }, { once: true });
// v524 첫 화면이 되었으니 서비스워커(새 판 받기 · 오프라인)
//   v846 처음 온 사람은 30초 뒤에 — 미리 받기가 첫 싸움의 그림과 같은 줄에 서지 않게(다시 온 사람은 지금처럼 바로)
try { if ('serviceWorker' in navigator && location.protocol === 'https:') setTimeout(() => { navigator.serviceWorker.register('sw.js').catch(() => {}); }, navigator.serviceWorker.controller ? 0 : 30000); } catch { /* 없음 */ }
loadLooks();
tabClaim();   // v685
load();
if (saveBad && !saveBack) setTimeout(() => toast('이 기기의 저장을 읽지 못했어요 — 설정 「읽지 못한 저장」에 남겨 뒀어요'), 1500);
if (g) boot();
else pickJob();
{ const B = $('boot'); if (B) { B.classList.add('off'); setTimeout(() => B.remove(), 300); } }   // v755 불러오는 화면 걷기
// 시험용 손잡이
window.__s2 = { get g() { return g; }, heroT: () => heroTs, bodyDx: () => bodyDx + poOffNow[0], nums: (L) => { for (const o of L || []) floats.push({ at: now(), ...o }); return floats.map((f) => ({ d: f.d, b: f.b, up: f.up, crit: f.crit, txt: f.txt })); }, late: () => lateT, warm: (J, ids, pats) => warmList(J, ids, pats || []), coachIdle: (ms) => { coachAt -= ms; lastInput -= ms; }, pwT: (from, to) => { const L = pwLast; pwLast = to; pwStart = from; pwAcc = to - from; pwAt = now() - 1000; pwWatch(to); pwLast = L; return document.querySelector('.pwpop'); }, numT: { unit, pwN, unitS, unitT, narrow: () => hudNarrow }, wakeT: () => wakeEat, retCardT: (rows) => retCard('돌아오셨군요', { ms: 3 * 3600000, sub: '동안 홀로 사냥했어요', bar: 25, rows }, [['받기', null]]), slowT: { feed: (ms, sec) => { slowForce = true; try { let t = slowAt || performance.now(); slowAt = t; for (let i = 0, n = Math.round(sec * 1000 / ms); i < n; i++) slowTick(t += ms); } finally { slowForce = false; } }, st: () => ({ asked: slowAsked, bad: slowBad, n: slowN, ms: Math.round(slowMs) }), reset: () => { slowAsked = false; slowBad = 0; slowMs = 0; slowN = 0; slowAt = 0; } }, pvT: () => ({ w: pvW, h: pvH, n: pvN, nil: pvNil, cw: pvCv.width, ch: pvCv.height, basis: pvBasis, src: pvSrc, cam: pvCam, sp: pvSp.v, boss: pvSp.b }), statT: { tick: (lv) => statTick(lv), st: () => ST, age: (ms) => { ST.at -= ms; }, sum: statSummary, html: statHtml, busy: () => statBusy }, dots: () => dotSubs(), tabKeys: () => TABS.flatMap(([id, , subs]) => subs.flatMap((s) => (s[3] === 'pick' ? s[2].map((x) => [id, x[1]]) : [[id, s[1]]]))), collPop, agRun, faceTop: () => portraitTop, srvT: { week: srvWeek, com: () => wbComState, comLoad: wbComLoad, last: () => guildState.wbLast, lastLoad: wbLastLoad, re: () => { wbLastRe = 0; } }, sendT: { add: sendAdd, flush: () => sendFlush(true), gap: () => { wbSentAt = 0; }, q: sendRead, put: sendWrite }, cloudT: { check: () => cloudCheck(), push: (f) => cloudPush(f), ok: () => cloudOk }, heroScr: () => heroScrR, lowGfx: () => opt.gfx === 'low', dgIv: () => dgIv, ptRaf: () => ptRaf, followers: () => ({ ...followerN, at: pals.map((p) => p.x), y: pals.map((p) => p.y), side: folSide }), agTest: () => { frame.ag = 0; }, saverStart, saverOff, saverOn: () => saverOn, saverAge: (ms) => { if (saverFrom) saverFrom.at -= ms; }, saverSum: () => saverSum, retTest: (ms) => { const O = g.S.offline; O.lastSeen -= ms; O.clockMax -= ms; returnQueue(); }, impacts: () => impacts.length, motion: () => ({ hurt: heroHurtAt, down: heroDownAt, run: runMix, anim: heroAnim.active }), inviteTest: (c) => { inviteCode = c; inviteCheck(); }, shareGame, shareLast: () => shareLast, saverAutoTest: (on) => { saverAuto = !!on; }, wake: () => ({ lock: !!wakeLock, want: wakeWant, ok: wakeOK() }), wakeSync, wakeOpt: (on) => { opt.wake = !!on; return wakeSync(); }, saverTest: () => { saverForce = true; lastInput = -1e9; }, saverIdleT: (ms) => { lastInput -= ms; saverHold -= ms; }, newsCheck, coachStep: () => coachStep, coachRect: () => (coachStep >= 0 ? coachRect(COACH[coachStep]) : null), nudgeTest: () => { lastInput = -1e9; nudgeAt = 0; return nudgeTick(); }, guildState, guildLoad, chatSend, worldSend, worldMsgs: () => worldState.msgs.map((m) => ({ uid: m.uid, nick: m.nick, text: m.text, lv: m.lv, job: m.job })), worldOn: () => !!worldState.unsub, worldReset: () => { worldState.lastAt = 0; worldState.lastText = ''; }, save, dayKey, attendPop, freeze: () => { frozen = true; }, net, cloudPush, rankPush, wbPush, wkStr, pvpInbox, pvpFetch, resetNetTimers: () => { pvpAt = 0; inboxAt = 0; },
  // v525 팝업 대신 에뮬레이터용 가짜 Google 토큰으로 잇기 · 겹치면 그 계정으로
  linkTest: async (tok) => { const r = await net.linkGoogle(tok); if (r.conflict) { const d = await net.switchTo(r.cred); if (d) applyCloud(d); return 'switched'; } await cloudPush(true); return 'linked'; } };
Object.assign(window.__s2, { toast, logTest: addLog });   // v630 시험용 — 알림을 바로 띄워 결과 창 단추와 겹치는지 본다
Object.assign(window.__s2, { bfPop, lvbPop, paintBf, paintLvb, opt });   // v634 단약 · 성장 봇짐 시험 손잡이
Object.assign(window.__s2, { idlPop, paintIdl, navDots });   // v636 방치 쌓임 · 점 셋 시험 손잡이
Object.assign(window.__s2, { bannerT: () => ({ title: stageBanner, sub: stageSub, at: stageFadeAt }), runeT: (at, j) => runeAt(seedOf(at), j), wipeT: (title, sub, boss) => { stageFadeAt = now(); stageBanner = title; stageSub = sub; stageBoss = !!boss; }, scSt, tellT: (id, q) => tells.set(id, { at: now(), ...q }) });   // v791
Object.assign(window.__s2, { talkT: { world: (l) => { worldState.msgs = l; worldPaint(); }, guild: (l) => { guildState.msgs = l; }, gHtml: () => chatHtml() } });   // v809
Object.assign(window.__s2, { bugNote, bugErrs });   // v810
Object.assign(window.__s2, { repCheck });   // v813
Object.assign(window.__s2, { rl2Open, openKey, frErr, updCheck, sleepTest: (ms) => { last -= ms; const O = g.S.offline; O.lastSeen -= ms; O.clockMax -= ms; } });
Object.assign(window.__s2, { winPressState: () => ({ press: winPress, pend: winPend }), paintWinNow: () => paintWin() });
Object.assign(window.__s2, { cheerRead, cheerNew });
Object.assign(window.__s2, { heroPose: () => heroPoseNow });   // v847
Object.assign(window.__s2, { numSee, numHud, auBand, klCallT: klCallShow });   // v848
Object.assign(window.__s2, { togBeat, paintTg, weekGoal, togPop, dayTick: () => { sumAt = 0; dayTick(); }, rcNames: () => rcList().map((x) => x[0]), dayKeyT: () => dayKey(now()), egTick: () => { egAt = 0; egTick(); } });   // v646 시험 손잡이 · v653
Object.assign(window.__s2, { showResult, skPaint: () => sk2PaintLast, skPaintTest: (n, R, sh) => { const c = document.createElement('canvas'); c.width = 844; c.height = 390; Object.defineProperty(c, 'clientWidth', { value: 844 }); sk2Paint(c.getContext('2d'), { id: 'sword_9', shape: sh, face: 1, at: 0 }, { ms: SK2_PRE[n] + 10, pre: SK2_PRE[n], rel: SK2_REL[n], post: SK2_POST[n] }, 400, 300, R, 1, n, 1, advPal('sword', n)); return sk2PaintLast; } });   // v638 시험 손잡이   // v634 시험용 — 뜻대로 굴리기 창 · 창 바로 열기
Object.assign(window.__s2, { baTier: () => baLast, baLive: () => baFx.length, baCap: () => BA_CAP, baAt: () => baLastAt, baShots: () => shots.filter((q) => q.ba).length, baWaves: () => baFx.filter((f) => f.k === 'wv').length });   // v628 평타 진화 시험 손잡이(r13-basic)
// v628 처치 손맛 시험 손잡이 — 살아 있는 주검 수 · 마지막 외침 글 · 마지막 처치(몫 · 넘친 피해 · 전직 차수) · 날고 있는 주검 · 큰 처치 수 · 경험치 구슬 수 · 셈(최고 주검 수 · 날기 시작 · 구슬 — true면 0으로)
Object.assign(window.__s2, { klLive: () => corpses.length, klLast: () => klLastTxt, klInfo: () => (klLast ? { ...klLast } : null), klFly: () => corpses.filter((c) => c.L && c.L.T && klClock - c.L.at >= 0 && klClock - c.L.at < c.L.T).length, klBig: () => klBigN, klRot: () => corpses.filter((c) => c.L?.T).map((c) => [c.L.lie, c.L.rot, c.L.el ? 1 : 0, klClock - c.L.at >= c.L.t3 ? 1 : 0]), klMotes: () => klMo.length, klStat: (reset) => { const r = { ...klStat }; if (reset) { klStat.peak = corpses.length; klStat.launched = 0; klStat.motes = 0; klStat.calls = 0; } return r; } });
// v628 무공 · 오라 시험 손잡이 — skTier: 마지막에 그린 무공(차수 · 빛깔 · 크기 · 불티) · auTier: 이 프레임 오라 차수(끔이면 0) · auLive: 오라 겹 · 전직 순간 · 붙잡은 결과 창
Object.assign(window.__s2, { skTier: () => ({ adv: g ? advOf(g.S) : 0, last: sk2Last && { ...sk2Last }, cur: sk2Cur && { ...sk2Cur }, casts: sk2CastN, pre: SK2_PRE, rel: SK2_REL, post: SK2_POST, hits: sk2HitLog.slice() }), skVar: () => sk2VarSeen.slice(), auTier: () => auNow.tier, auLive: () => ({ ...auNow, I: Math.round(auNow.I * 100) / 100, trans: auTr ? { n: auTr.n, ms: Math.round(now() - auTr.at), low: auTr.low } : null, held: !!auHeld, skip: !!document.querySelector('#au-skip') }) });
Object.assign(window.__s2, { poLast: () => ({ n: poLog.n, id: poLog.id, tier: poLog.tier, phase: poPhase(poCur), seen: poLog.seen.slice(), why: poLog.why, off: poOffNow.slice(), cut: !!poCutS, cutY: poCutS ? poCutS.y0 : null, cam: !!poCamS, ghosts: poGh.length }) });   // v628 무공 동작(r13-pose) — 마지막 무공 · 지금 단계(pre → rel → post → idle) · 몸을 옮긴 몫(px)
Object.assign(window.__s2, { amState: () => ({ ...amSt, auto: !!g?.ensureFight().auto }) });   // v632 자동 움직임 시험 손잡이
Object.assign(window.__s2, { rgState: () => ({ ...rgSt, adv: g ? advOf(g.S) : 0, cfg: RG_T[rgSt.tier], ranged: !!g && rgRanged(g.ensureFight()), hopping: !!rgPh, ph: rgPh ? (rgPh.w !== null ? 'w' : rgPh.p !== null ? 'p' : 'l') : '', p: rgPh?.p ?? null, flip: !!rgPh?.flip, fx: rgFx.length, gh: rgGh.length }) });   // v628 원거리 시험 손잡이
