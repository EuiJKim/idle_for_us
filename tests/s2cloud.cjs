// v525 새 시즌 서버 저장 — 두 기기 시험 (에뮬레이터 필요, tests/cloud.cjs와 같은 준비)
//   기기 A: 무인 고르기 → 익명 연결 → 레벨 올림 → Google 잇기(가짜 토큰) → 서버에 올림
//   기기 B: 새 기기(빈 저장) → 무인 고르기 → 같은 Google 잇기 → 겹침 → 그 계정으로 → A의 진행을 받아 다시 열림
//   + 저장 코드: A에서 복사한 코드를 C(빈 기기)에 붙여 넣으면 같은 진행
const path = require('path'); const fs = require('fs');
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const PKG = process.env.FIREBASE_PKG; const BASE = (process.env.BASE || 'http://localhost:8123/') + 'index.html?emu=1';
const assert = (c, m) => { if (!c) throw new Error('ASSERT: ' + m); console.log('  ✓', m); };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const RUN = Date.now();
const TOKEN = JSON.stringify({ sub: 'g-s2-' + RUN, email: `s2t${RUN}@example.com`, email_verified: true });
// v536 다시 들어오면 출석 카드가 뜬다 — v839 「모두 받기」로 닫는다(「나중에」가 없다)
async function skipAttend(pg) { try { await pg.waitForSelector('#modal:not(.hidden) .ret-at', { timeout: 3000 }); await pg.click('#modal .btn-row .btn.primary'); await pg.waitForSelector('#modal', { state: 'hidden', timeout: 4000 }); } catch { /* 안 뜸 */ } }
async function device(b) {
  const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block', permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.route('https://www.gstatic.com/firebasejs/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(PKG, path.basename(new URL(r.request().url()).pathname))) }));
  const page = await ctx.newPage(); const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(BASE, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#modal .jobcard');
  await page.click('#modal .jobcard >> nth=0');
  await skipAttend(page);
  await page.waitForFunction(() => window.__s2?.net?.online, null, { timeout: 20000 });
  return { ctx, page, errs };
}
// 운영자 계정으로 들어가는 토큰 — 에뮬레이터는 서명 없는 것을 받는다
function adminToken() {
  const uid = /ADMIN_UID = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../js/firebase-config.js'), 'utf8'))[1], b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url'), now = Math.floor(Date.now() / 1000);
  return `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, iss: 'x@x', sub: 'x@x', uid })}.`;
}
// 신고함에서 그 말의 줄을 찾아 단추를 누른다 → [누르기 전 줄, 누른 뒤 줄(사라졌으면 null)]
const presser = (page) => (t, btn) => page.evaluate(async ([t, btn]) => { const Z = (m) => new Promise((r) => setTimeout(r, m)), row = () => [...document.querySelectorAll('#modal .report-row')].find((x) => x.querySelector('.report-text').textContent === t && [...x.querySelectorAll('.btn')].some((y) => y.textContent === btn)) || [...document.querySelectorAll('#modal .report-row:not(.held)')].find((x) => x.querySelector('.report-text').textContent === t), look = () => row()?.innerText.replace(/\s+/g, ' ').trim() || null;
  for (let i = 0; i < 100 && !row(); i++) { if (i % 25 === 0) window.__test_reports(); await Z(100); } const a = look(); [...(row()?.querySelectorAll('.btn') || [])].find((x) => x.textContent === btn)?.click(); for (let i = 0; i < 80 && look() === a; i++) await Z(100); return [a, look()]; }, [t, btn]);
// v812 운영자 — 옛 게임(classic.html)에 운영자 계정으로 들어간 화면
async function operator(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' });
  await ctx.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await ctx.route('https://www.gstatic.com/firebasejs/**', (r) => r.fulfill({ status: 200, contentType: 'text/javascript', body: fs.readFileSync(path.join(PKG, path.basename(new URL(r.request().url()).pathname))) }));
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(BASE.replace('index.html', 'classic.html'), { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__app?.net?.online && window.__test_reports, null, { timeout: 30000 });
  await page.evaluate(async (t) => { const n = window.__app.net; n.uid = (await n.authM.signInWithCustomToken(n.auth, t)).user.uid; }, adminToken());
  return { page, errs, press: presser(page) };
}
// v813 운영자 — 새 게임. 로그인은 브라우저에 남으므로 운영자로 들어간 뒤 다시 열면 이어진다 · 신고함은 설정의 「열기」로
async function operatorNew(b) {
  const O = await device(b);
  await O.page.evaluate(async (t) => { const n = window.__s2.net; await n.A.signInWithCustomToken(n.auth, t); }, adminToken());
  await O.page.reload(); await O.page.waitForFunction(() => window.__s2?.net?.online && window.__s2.net.isAdmin(), null, { timeout: 30000 }); await skipAttend(O.page);
  await O.page.evaluate(() => { window.__test_reports = () => { window.__s2.openKey('mission:3'); document.querySelector('#wb [data-op="op"] .btn').click(); }; });
  const mark = () => O.page.evaluate(() => { window.__s2.openKey('mission:3'); return [document.querySelector('#b-opt').dataset.dot || '', +(/확인할 신고 (\d+)건/.exec(document.querySelector('#wb [data-op="op"]').textContent)?.[1] || 0)]; });
  return { ...O, press: presser(O.page), mark };
}
(async () => {
  if (!PKG) throw new Error('FIREBASE_PKG 필요');
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  const A = await device(b);
  assert(await A.page.evaluate(() => !!window.__s2.net.uid), 'A: 익명 계정으로 연결');
  await A.page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 37; g.S.wallet.gold = 123456; });
  await A.page.waitForFunction(() => window.__s2.cloudT.ok(), null, { timeout: 20000 });
  assert(await A.page.evaluate((t) => window.__s2.linkTest(t), TOKEN) === 'linked', 'A: Google 잇기 → 서버에 올림');
  const at = await A.page.evaluate(() => window.__s2.net.cloudAt);
  assert(at > 0, 'A: 서버 저장 시각');
  // v547 서열 — 프로필 · 월드보스 주간 점수가 서버에 올라가고 위 몇 명에 보인다 · 화면
  await A.page.evaluate(() => { window.__s2.g.setNick('시험무인'); window.__s2.g.stage().top = 47; window.__s2.net.lastProfile = null; window.__s2.rankPush(); window.__s2.wbPush(12345); });
  await sleep(1500);
  const rk = await A.page.evaluate(async () => { const n = window.__s2.net, wk = window.__s2.wkStr(Date.now()); const p = await n.top('power', wk, 50), w = await n.top('wb', wk, 50), s = await n.top('stage', wk, 50); return { p: p.rows.find((r) => r.uid === n.uid), w: w.rows.find((r) => r.uid === n.uid), me: p.me, s: s.rows.find((r) => r.uid === n.uid), sme: s.me }; });
  assert(rk.p && rk.p.nickname === '시험무인' && rk.p.lv === 37 && rk.me >= 1, 'A: 서열 프로필이 올라가 위 목록에 보임');
  assert(rk.w && rk.w.score === 12345 && rk.w.tries === 1, 'A: 월드보스 주간 점수 올라감');
  assert(rk.s && rk.s.stage === 47 && rk.s.v === 47 && rk.sme >= 1, 'v819 A: 최고 칸이 올라가 「최고 칸」 서열에 보임');
  const wt = await A.page.evaluate(async () => window.__s2.net.wbTotal(window.__s2.wkStr(Date.now())));
  assert(wt.sum >= 12345 && wt.n >= 1, `v576 이번 주 모든 무인 점수 합(${wt.sum} · ${wt.n}명)`);
  await A.page.click('[data-tab="social"] >> nth=0'); await A.page.click('#panel-body .subtabs button:has-text("서열")'); await sleep(1500);
  assert(await A.page.isVisible('#wb .rk-r.me') && /내 등수|시험무인/.test(await A.page.textContent('#wb')), 'A: 무림 → 서열 화면(내 줄)');
  await A.page.click('#wb .rk-r.me'); await sleep(1500);   // v567 줄을 누르면 무인 정보
  assert(/무인 정보/.test(await A.page.textContent('#modal')) && /전투력/.test(await A.page.textContent('#modal')) && await A.page.isVisible('#modal .pc canvas'), 'A: 서열 줄 → 무인 정보(모습 · 전투력)');
  // v569 내 줄이라 즐겨찾기 · 친선 단추는 없다
  assert(!(await A.page.isVisible('#modal .btn:has-text("친선 대결")')), 'A: 내 정보에는 친선 대결 없음');
  await A.page.click('#modal .btn:has-text("확인")'); await sleep(200);
  await A.page.click('#panel-close');
  await A.page.click('#b-opt');
  assert(/Google · s2t\d+@example\.com/.test(await A.page.textContent('#wb')), 'A: 설정 「계정 · 저장」에 Google 표시');
  await A.page.click('#panel-close');
  // 저장 코드 복사
  await A.page.evaluate(() => navigator.clipboard.writeText(''));
  await A.page.click('#b-opt'); await A.page.click('#wb .row:has-text("저장 코드") .btn:has-text("복사")'); await sleep(400);
  const code = await A.page.evaluate(() => navigator.clipboard.readText());
  assert(/^IFU1\./.test(code), 'A: 저장 코드 복사');

  const B = await device(b);
  const uidB = await B.page.evaluate(() => window.__s2.net.uid);
  assert(uidB && uidB !== (await A.page.evaluate(() => window.__s2.net.uid)), 'B: 새 기기는 다른 익명 계정');
  const nav = B.page.waitForNavigation({ timeout: 20000 });
  // v682 답이 돌아오기 전에 새로고침이 먼저 되면 답이 끊긴다 — 바뀌었는지는 바로 아래(Lv 37 · 은자)에서 확인
  const swB = await B.page.evaluate((t) => window.__s2.linkTest(t), TOKEN).catch((e) => { if (/context was destroyed/.test(e.message)) return 'switched'; throw e; });
  assert(swB === 'switched', 'B: 같은 Google → 그 계정으로 바꿈');
  await nav; await B.page.waitForFunction(() => window.__s2?.g, null, { timeout: 20000 });
  assert(await B.page.evaluate(() => window.__s2.g.S.hero.lv) === 37 && await B.page.evaluate(() => window.__s2.g.S.wallet.gold) >= 123456, 'B: A의 진행(Lv.37 · 은자)을 받아 다시 열림');

  // C: 저장 코드로
  const ctxC = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
  await ctxC.route(/gstatic\.com/, (r) => r.abort());
  const C = await ctxC.newPage(); const errC = []; C.on('pageerror', (e) => errC.push(e.message));
  await C.goto(BASE.replace('?emu=1', ''), { waitUntil: 'domcontentloaded' }); await C.waitForSelector('#modal .jobcard'); await C.click('#modal .jobcard >> nth=1'); await skipAttend(C);
  await C.click('#b-opt'); await C.click('#wb .row:has-text("저장 코드") .btn:has-text("붙여넣기")');
  await C.fill('#codein', code);
  const navC = C.waitForNavigation({ timeout: 10000 });
  await C.click('#modal .btn:has-text("불러오기")'); await navC; await C.waitForFunction(() => window.__s2?.g); await skipAttend(C);
  assert(await C.evaluate(() => window.__s2.g.S.hero.lv) === 37, 'C: 저장 코드 붙여넣기 → 같은 진행');
  // 망가진 코드는 그대로
  await C.click('#b-opt'); await C.click('#wb .row:has-text("저장 코드") .btn:has-text("붙여넣기")');
  await C.fill('#codein', 'IFU1.garbage'); await C.click('#modal .btn:has-text("불러오기")'); await sleep(300);
  assert(await C.evaluate(() => window.__s2.g.S.hero.lv) === 37, 'C: 망가진 코드는 받지 않음');

  // v548 진짜 대결 — A가 방어 덱을 올리고, 새 기기 D가 점수가 가까운 무인으로 A를 찾아 겨룬다 → A 우편함 → A 점수에
  const PS = 20000 + (RUN % 50000);   // 이 시험만의 점수대(에뮬레이터에 지난 시험 덱이 쌓여 있다)
  await A.page.evaluate((ps) => { const g = window.__s2.g; (g.S.pvp ??= { score: 1000, day: '', used: 0, log: [] }).score = ps; window.__s2.net.lastDeck = null; window.__s2.rankPush(); }, PS);
  await sleep(1200);
  const D = await device(b);
  const uidA = await A.page.evaluate(() => window.__s2.net.uid);
  const fr = await D.page.evaluate(async ([ua, ps]) => { (window.__s2.g.S.pvp ??= { score: 1000, day: '', used: 0, log: [] }).score = ps; window.__s2.resetNetTimers(); window.__s2.pvpFetch(); for (let i = 0; i < 40 && !(window.__s2.g.pvpReal || []).length; i++) await new Promise((r) => setTimeout(r, 200)); const os = window.__s2.g.pvpOpponents(); return { found: os.some((o) => o.uid === ua), i: os.findIndex((o) => o.uid === ua) }; }, [uidA, PS]);
  assert(fr.found, 'D: 점수가 가까운 진짜 무인(A)을 찾음');
  await D.page.evaluate(async () => { const g = window.__s2.g; for (let i = 0; i < 60; i++) g.addExp(1e9); g.dirtyStats = true; window.__s2.net.lastDeck = null; window.__s2.rankPush(); await new Promise((r) => setTimeout(r, 800)); });   // v563 D를 세게(이겨야 A가 복수할 기록이 생긴다) · 덱 올림
  const fight = await D.page.evaluate(async (i) => { const r = window.__s2.g.pvpFight(i); await window.__s2.net.pvpLog(r.oppUid, { name: 'D무인', win: r.win, d: r.defD, seed: 1 }); return { win: r.win, defD: r.defD }; }, fr.i);
  const sA0 = await A.page.evaluate(() => window.__s2.g.S.pvp?.score ?? 1000);
  await A.page.evaluate(() => { window.__s2.resetNetTimers(); window.__s2.pvpInbox(); });
  await A.page.waitForFunction(() => window.__s2.g.S.pvp?.log?.[0]?.name === 'D무인', null, { timeout: 20000 }).catch(() => {});   // v697 받을 때까지(안 오면 아래에서 떨어진다)
  const sA1 = await A.page.evaluate(() => ({ s: window.__s2.g.S.pvp?.score, l: window.__s2.g.S.pvp?.log?.[0] }));
  assert(sA1.s === Math.max(0, sA0 + fight.defD) && sA1.l?.def === 1 && sA1.l?.name === 'D무인', `A: 받은 공격이 점수에(${sA0} → ${sA1.s}) · 지난 대결에 방어`);
  // v563 복수 — A의 방어 기록(D가 이겼다면)에서 D 덱을 받아 겨룸
  if (fight.win) {
    const rv = await A.page.evaluate(async () => { const g = window.__s2.g, li = g.S.pvp.log.findIndex((l) => l.def && !l.win && l.by); const L = g.S.pvp.log[li]; const opp = await window.__s2.net.pvpDeckOf(L.by); const r = g.pvpRevenge(li, opp); return { ok: !!r, rev: L.rev }; });
    assert(rv.ok && rv.rev, 'A: 진 방어 → D 덱을 받아 복수');
  } else assert(false, 'D가 져서 복수 시험을 못 함(D를 더 세게)');
  const left = await A.page.evaluate(async () => (await window.__s2.net.pvpInbox()).length);
  assert(left === 0, 'A: 우편함은 받으면 비움');
  // v549 문파 — A가 만들고 D가 코드로 들어와 출석 · 명단에 둘 · 찾기 목록에 보임 · D 나가기
  const gcode = await A.page.evaluate(async () => { const c = await window.__s2.net.guildCreate('시험문파', '시험무인'); window.__s2.g.setGuild(c); return c; });
  assert(/^[A-Z2-9]{6}$/.test(gcode), `A: 문파 만들기 → 코드 ${gcode}`);
  // v554 무림 빨간 점 — 문파에 들었는데 오늘 문파 출석 전
  await A.page.evaluate(() => window.__s2.guildLoad(true)); await A.page.waitForFunction(() => window.__s2.guildState.g && !window.__s2.guildState.busy, null, { timeout: 20000 }); await sleep(1500);   // v692 다 불러온 뒤에 본다(기계가 바쁘면 1.5초로 모자랐다)
  assert(await A.page.evaluate(() => document.querySelector('.nb[data-tab="social"]').classList.contains('dot-on')), 'A: 문파 출석 전 → 무림에 빨간 점');
  const listed = await D.page.evaluate(async (c) => (await window.__s2.net.guildList()).some((x) => x.id === c), gcode);
  // v573 문주 설정 — 소개 · 가입 레벨(문주만) · 모집 닫으면 찾기 목록에서 빠짐
  const inf = await A.page.evaluate(async (c) => { const n = window.__s2.net, G = await n.guildGet(c); await n.guildInfoSet(G, { intro: '함께 강해져요', minLv: 5 }); const i1 = await n.guildInfoGet(c); await n.guildInfoSet(G, { open: false }); const hidden = !(await n.guildList()).some((x) => x.id === c); await n.guildInfoSet(G, { open: true }); return { intro: i1.intro, minLv: i1.minLv, hidden }; }, gcode);
  assert(inf.intro === '함께 강해져요' && inf.minLv === 5 && inf.hidden, '문주 설정: 소개 · 가입 레벨 · 모집 닫으면 목록에서 빠짐');
  const notOwner = await D.page.evaluate(async (c) => { const n = window.__s2.net, G = await n.guildGet(c); try { await n.guildInfoSet(G, { intro: '몰래' }); return false; } catch (e) { return e?.code === 'permission-denied'; } }, gcode);
  assert(notOwner, '문주가 아니면 소개를 못 바꿈(규칙)');
  assert(listed, 'D: 문파 찾기 목록에 보임');
  const gd = await D.page.evaluate(async (c) => { const n = window.__s2.net; await n.guildJoin(c, 'D무인'); window.__s2.g.setGuild(c); const G = await n.guildGet(c); const ok = await n.guildCheckin(G); const r = window.__s2.g.guildCheckin(); const G2 = await n.guildGet(c); return { n: G2.memberIds.length, exp: G2.exp, chk: G2.checkins[n.uid], ok, r: !!r }; }, gcode);
  assert(gd.n === 2 && gd.exp === 20 && gd.chk && gd.ok && gd.r, 'D: 코드로 들어가 출석 → 문파 경험치 +20 · 보상');
  await D.page.click('[data-tab="social"] >> nth=0'); await D.page.click('#panel-body .subtabs button:has-text("문파")');
  { const t0 = Date.now(); await D.page.waitForFunction(() => /시험문파/.test(document.getElementById('panel-body').textContent) && [...document.querySelectorAll('#wb .row')].filter((x) => x.textContent.includes('전투력')).length === 2, null, { timeout: 20000 }).catch(() => {}); console.log(`    문파 화면까지 ${Date.now() - t0}ms`); await sleep(500); }   // v697 다 그려진 뒤에 본다(기계가 바쁘면 2초로 모자랐다)
  { const tx = await D.page.textContent('#panel-body'); assert(/시험문파/.test(tx) && (await D.page.$$('#wb .row:has-text("전투력")')).length === 2, 'D: 무림 → 문파 화면(이름 · 문파원 둘) ' + tx.slice(0, 120)); }
  await D.page.click('#wb .row.pc-open >> nth=0'); await sleep(1500);   // v568 문파원을 누르면 무인 정보
  assert(/무인 정보/.test(await D.page.textContent('#modal')) && await D.page.isVisible('#modal .pc canvas'), 'D: 문파원 줄 → 무인 정보');
  if (await D.page.isVisible('#modal .btn:has-text("친선 대결")')) {   // v569 남의 정보면 친선 대결 → 대결 화면(점수 그대로)
    const sc0 = await D.page.evaluate(() => window.__s2.g.S.pvp?.score);
    await D.page.click('#modal .btn:has-text("친선 대결")'); await sleep(1500);
    assert(await D.page.isVisible('.duel') && await D.page.evaluate(() => window.__s2.g.S.pvp?.score) === sc0, 'D: 친선 대결 → 대결 화면 · 점수 그대로');
    await D.page.click('.duel'); await sleep(200); await D.page.click('.duel').catch(() => {}); await sleep(200);
    await D.page.evaluate(() => document.querySelectorAll('.duel').forEach((o) => o.remove()));
    await D.page.click('[data-tab="social"] >> nth=0'); await D.page.click('#panel-body .subtabs button:has-text("문파")'); await sleep(800);
  } else { await D.page.click('#modal .btn:has-text("확인")'); await sleep(200); }
  await D.page.click('#panel-close');
  // v550 문파 토벌 — 둘이 피해를 보태면 합 · 이름이 문파 문서에
  const gr = await D.page.evaluate(async (c) => { const n = window.__s2.net, wk = window.__s2.wkStr(Date.now()); await n.graidHit(c, wk, 'D무인', 1000, 37); return n.graidGet(c, wk); }, gcode);
  const gr2 = await A.page.evaluate(async (c) => { const n = window.__s2.net, wk = window.__s2.wkStr(Date.now()); await n.graidHit(c, wk, '시험무인', 500, 40); return n.graidGet(c, wk); }, gcode);
  assert(Object.values(gr2.dmg).reduce((a, b) => a + b, 0) === 1500 && gr2.names && Object.keys(gr2.dmg).length === 2 && gr2.lv === 30 && gr.lv === 30, '문파 토벌: 둘의 피해가 모임(그 주 토벌 레벨은 첫 사람)');
  // v561 문파 서열 — 출석으로 경험치가 오른 문파가 경험치 순 목록에 · 내 문파 등수
  const gt = await D.page.evaluate(async (c) => { const r = await window.__s2.net.guildTop(c); return { has: r.rows.some((x) => x.id === c && x.exp >= 20), me: r.me }; }, gcode);
  assert(gt.has && gt.me >= 1, `문파 서열: 출석한 문파가 경험치 순 목록에(${gt.me}위)`);
  // v552 문파 수련 — 둘의 점수가 모이고 내 점수는 내려가지 않음
  const tr = await A.page.evaluate(async (c) => { const n = window.__s2.net, wk = window.__s2.wkStr(Date.now()); await n.gtrainSet(c, wk, '시험무인', 5); await n.gtrainSet(c, wk, '시험무인', 3); return n.gtrainGet(c, wk); }, gcode);
  const tr2 = await D.page.evaluate(async (c) => { const n = window.__s2.net, wk = window.__s2.wkStr(Date.now()); await n.gtrainSet(c, wk, 'D무인', 4); return n.gtrainGet(c, wk); }, gcode);
  assert(Object.values(tr2.pts).reduce((a, b) => a + b, 0) === 9 && Object.values(tr.pts).includes(5), '문파 수련: 둘의 점수가 모임 · 내 점수는 줄지 않음');
  // v751 주가 바뀌어 새 문서가 되어도 바로 지난주 것은 그 안에 남는다(못 받은 단계를 받게) · 규칙도 지난다. 끝나면 되돌린다
  const lw = await A.page.evaluate(async (c) => { const S = window.__s2, n = S.net, wk = S.wkStr(Date.now()), nx = S.wkStr(Date.now() + 7 * 864e5), n2 = S.wkStr(Date.now() + 21 * 864e5), fs = n.fs, refs = ['raid', 'train'].map((k) => fs.doc(n.db, 'guilds', c, 's2', k)), keep = await Promise.all(refs.map(async (r) => (await fs.getDoc(r)).data().data));
    const sum = (o) => Object.values(o || {}).reduce((x, y) => x + y, 0), peek = await n.graidGet(c, nx); await n.graidHit(c, nx, '시험무인', 7, 40); await n.gtrainSet(c, nx, '시험무인', 1); const r = await n.graidGet(c, nx), t = await n.gtrainGet(c, nx), far = await n.graidGet(c, n2);
    for (let i = 0; i < 2; i++) await fs.setDoc(refs[i], { data: keep[i], at: fs.serverTimestamp() }); return { p: sum(peek.last?.dmg), r: [r.week === nx, r.last?.week === wk, sum(r.last?.dmg), sum(r.dmg), 'last' in (r.last || {})], t: [t.last?.week === wk, sum(t.last?.pts), sum(t.pts)], far: far.last }; }, gcode);
  assert(lw.p === 1500 && JSON.stringify(lw.r) === '[true,true,1500,7,false]' && JSON.stringify(lw.t) === '[true,9,1]' && lw.far === null, `문파 토벌 · 수련: 주가 바뀌어도 바로 지난주 기록이 남는다 ${JSON.stringify(lw)}`);
  // v551 문파 대화 — D가 화면에서 보내면 A가 받는다 · 문파원 아니면 못 씀(규칙)
  await D.page.click('[data-tab="social"] >> nth=0'); await D.page.click('#panel-body .subtabs button:has-text("문파")'); await sleep(1500);
  await D.page.fill('#gchat-in', '안녕하세요 <b>반가워요</b>'); await D.page.press('#gchat-in', 'Enter'); await sleep(1200);
  const msgs = await A.page.evaluate(async (c) => (await window.__s2.net.guildChatGet(c)).map((m) => `${m.type}:${m.name}:${m.text}`), gcode);
  assert(msgs.some((m) => /^chat:[^:]+:안녕하세요 <b>반가워요<\/b>$/.test(m)), 'D: 문파 대화 보내기 → A가 받음 ' + msgs.slice(-3).join(' / '));
  // v811 운영자 입막음 — D가 막히면 문파 대화를 서버가 받지 않는다 · 언제 풀리는지 알려 주고 쓰던 글은 남는다 · 풀리면 다시
  { const url = `http://127.0.0.1:8080/v1/projects/idle-69772/databases/(default)/documents/mutes/${await D.page.evaluate(() => window.__s2.net.uid)}`, H = { 'Content-Type': 'application/json', Authorization: 'Bearer owner' };
    await fetch(url, { method: 'PATCH', headers: H, body: JSON.stringify({ fields: { until: { timestampValue: new Date(Date.now() + 90 * 60e3).toISOString() }, by: { stringValue: 'x' }, reason: { stringValue: '시험' }, name: { stringValue: 'D무인' } } }) });
    await D.page.fill('#gchat-in', '막힌 말'); await D.page.press('#gchat-in', 'Enter');
    const say = await D.page.waitForFunction(() => /운영자가 입을 막았어요 — 1시간 (29|30)분 뒤에 말할 수 있어요/.exec(document.querySelector('#toast').textContent)?.[0], null, { timeout: 8000 }).then((x) => x.jsonValue(), () => null), left = await D.page.inputValue('#gchat-in');
    const sys = await D.page.evaluate(async (c) => { try { await window.__s2.net.guildSay(c, 'D', '돌아서 말하기', 'system'); return 'sent'; } catch (e) { return e?.code; } }, gcode);
    const texts = () => A.page.evaluate(async (c) => (await window.__s2.net.guildChatGet(c)).map((m) => m.text).filter((t) => /막힌 말|돌아서/.test(t)), gcode), none = await texts();
    await fetch(url, { method: 'DELETE', headers: H }); await D.page.press('#gchat-in', 'Enter'); await sleep(1200); const back = await texts();
    assert(say && left === '막힌 말' && sys === 'permission-denied' && !none.length && back.join() === '막힌 말', `D: 입막음 — 문파 대화도 막히고 풀리면 다시 ${JSON.stringify([say, left, sys, none, back])}`); }
  // v812 문파 대화에서 신고된 말 — 운영자가 지우면 보고 있던 문파원 화면에서도 사라진다 · 이어서 입막음까지 하면 신고가 끝난다 · 풀기
  const O = await operator(b), GM = `지울 문파 말 ${RUN}`;
  await A.page.evaluate(([c, t]) => window.__s2.net.guildSay(c, '시험무인', t), [gcode, GM]);
  await D.page.click(`#gchat .gc-m:has-text("${GM}") .gc-x`); await D.page.click('#modal .btn:has-text("신고")'); await D.page.waitForFunction(() => /신고했어요/.test(document.querySelector('#toast').textContent), null, { timeout: 8000 });
  { const cut = await O.press(GM, '말 지우기'), gone = await D.page.waitForFunction((t) => !document.querySelector('#gchat').textContent.includes(t), GM, { timeout: 8000 }).then(() => true, () => false), rest = await D.page.evaluate(() => document.querySelector('#gchat').textContent.includes('안녕하세요'));
    const hush = await O.press(GM, '1시간'), say = () => A.page.evaluate(async (c) => { try { await window.__s2.net.guildSay(c, '시험무인', '다시 말하기'); return 'ok'; } catch (e) { return e?.code; } }, gcode), shut = await say(), free = await O.press(GM, '풀기'), open = await say();
    assert(/· 새 게임 문파 ·/.test(cut[0]) && /말 지우기/.test(cut[0]) && /지워진 말/.test(cut[1]) && !/말 지우기/.test(cut[1]) && gone && rest && /입막음 중 1명|1시간/.test(hush[0]) && shut === 'permission-denied' && free[0] && open === 'ok' && !O.errs.length, `운영자: 신고된 문파 말을 지우고 이어서 입막음 · 풀기 ${JSON.stringify([cut, gone, rest, hush, shut, free, open, O.errs])}`); }
  // v574 A: 안 읽은 문파 대화 → 무림 빨간 점 · 문파 창을 열면 꺼짐
  await A.page.evaluate(() => { window.__s2.g.S.gChk = window.__s2.dayKey(Date.now()); window.__s2.guildLoad(true); }); await sleep(2000);
  const dot1 = await A.page.evaluate(() => document.querySelector('.nb[data-tab="social"]').classList.contains('dot-on'));
  await A.page.evaluate(() => { if (document.getElementById('res').classList.contains('open')) document.getElementById('rout')?.click(); if (document.getElementById('panel').classList.contains('open')) document.getElementById('panel-close').click(); }); await sleep(300);   // 결과 창 · 열린 창 닫고
  await A.page.click('[data-tab="social"] >> nth=0'); await A.page.click('#panel-body .subtabs button:has-text("문파")'); await sleep(1500); await A.page.click('#panel-close'); await sleep(400);
  const dot2 = await A.page.evaluate(() => document.querySelector('.nb[data-tab="social"]').classList.contains('dot-on'));
  assert(dot1 && !dot2, `A: 안 읽은 문파 대화 → 빨간 점 · 열면 꺼짐 (${dot1} → ${dot2})`);
  assert(await D.page.evaluate(() => /안녕하세요/.test(document.getElementById('gchat')?.textContent || '') && !document.querySelector('#gchat b b')), 'D: 대화 목록에 실시간 · 글은 글자 그대로(꺾쇠 안 먹힘)');
  await D.page.click('#panel-close');
  const E = await device(b);
  const denied = await E.page.evaluate(async (c) => { try { await window.__s2.net.guildSay(c, 'E', '몰래'); return false; } catch (e) { return e?.code === 'permission-denied'; } }, gcode);
  assert(denied, 'E(문파원 아님): 문파 대화 못 씀');
  const after = await D.page.evaluate(async (c) => { const N = window.__s2.net, b = (await N.guildInfoGet(c)).n; await N.guildLeave(c); return { n: (await N.guildGet(c)).memberIds.length, b, l: (await N.guildInfoGet(c)).n }; }, gcode);
  assert(after.n === 1, 'D: 문파 나가기'); assert(after.b === 2 && after.l === 1, `D: 나가면 찾기 목록의 인원도 바로 준다 (${after.b} → ${after.l})`);   // v700
  { const solo = await D.page.evaluate(async () => { const N = window.__s2.net, c = await N.guildCreate('혼자문파', '무인'), has = async () => (await N.guildList()).some((x) => x.id === c), a = await has(); await N.guildLeave(c); return [a, await has()]; }); assert(solo[0] && !solo[1], `D: 혼자인 문파에서 나가면 찾기 목록에서 사라진다 ${solo}`); }
  // v596 문파 초대 주소 — ?g=코드로 들어오면 가입을 묻고, 들어가기를 누르면 들어간다
  await D.page.evaluate((c) => { const g = window.__s2.g; g.setGuild(null); if (g.bossFight) g.endChallenge(false); window.__s2.inviteTest(c); }, gcode);
  await D.page.waitForSelector('#modal:not(.hidden) .btn:has-text("들어가기")', { timeout: 20000 }).catch(() => {});
  assert(/문파 초대/.test(await D.page.textContent('#modal')), 'D: 초대 주소 → 문파 초대 창');
  await sleep(400); await D.page.click('#modal .btn:has-text("들어가기")'); await sleep(2500);
  const inv = await D.page.evaluate(async (c) => ({ id: window.__s2.g.S.guildId, n: (await window.__s2.net.guildGet(c)).memberIds.length }), gcode);
  assert(inv.id === gcode && inv.n === 2, `D: 초대로 문파 가입 ${JSON.stringify(inv)}`);
  await D.page.evaluate(async (c) => { await window.__s2.shareGame(c); }, gcode);
  assert(await D.page.evaluate((c) => window.__s2.shareLast().endsWith('?g=' + c), gcode), 'D: 문파원 부르기 → 초대 주소');
  await D.page.evaluate(async (c) => { await window.__s2.net.guildLeave(c); window.__s2.g.setGuild(null); }, gcode);
  // 전체 대화 — D가 대화 칸을 열어 둔 동안 A가 보내면 바로 보인다 · 글은 글자 그대로 · 긴 글 · 빠른 연속 · 낮은 레벨은 막힘 · 남의 이름으로는 못 씀(규칙)
  await D.page.evaluate(() => { if (document.getElementById('res').classList.contains('open')) document.getElementById('rout')?.click(); if (document.getElementById('panel').classList.contains('open')) document.getElementById('panel-close').click(); }); await sleep(300);
  await D.page.click('[data-tab="social"] >> nth=0'); await D.page.click('#panel-body .subtabs button:has-text("대화")'); await sleep(1500);
  assert(await D.page.isVisible('#wchat') && await D.page.isVisible('#wchat-in') && await D.page.evaluate(() => window.__s2.worldOn()), 'D: 무림 → 대화 칸(목록 · 입력 줄 · 실시간 구독)');
  const WM = `모두 <b>반가워요</b> ${RUN}`;
  const sent = await A.page.evaluate((t) => { window.__s2.worldReset(); return window.__s2.worldSend(t); }, WM);
  assert(sent === true, `A: 전체 대화 보내기 ${sent}`);
  const fast = await A.page.evaluate(() => window.__s2.worldSend('한마디 더'));
  assert(fast === 'fast', `A: 5초 안에 또 보내면 막힘 ${fast}`);
  const long = await A.page.evaluate(() => { window.__s2.worldReset(); return window.__s2.worldSend('가'.repeat(81)); });
  assert(long === 'long', `A: 80자를 넘으면 안 보냄 ${long}`);
  await sleep(2000);
  const seen = await D.page.evaluate(([t, ua]) => ({ dom: (document.querySelector('#wchat')?.textContent || '').includes(t), tag: !!document.querySelector('#wchat span b'), msg: window.__s2.worldMsgs().some((m) => m.text === t && m.uid === ua && m.lv >= 10), over: window.__s2.worldMsgs().some((m) => m.text.length > 80) }), [WM, uidA]);
  assert(seen.dom && seen.msg && !seen.over, `D: A의 말이 실시간으로 보임 ${JSON.stringify(seen)}`);
  assert(!seen.tag, 'D: 전체 대화 글은 글자 그대로(꺾쇠 안 먹힘)');
  // v809 신고 — D가 A의 말을 신고(규칙 통과) · 한 말은 한 번만 · 제 말은 못 함
  const rp = await D.page.evaluate(async ([t]) => { const n = window.__s2.net, add = n.fs.addDoc, sent = [], Z = (m) => new Promise((r) => setTimeout(r, m)); n.fs = { ...n.fs, addDoc: (c, d) => { sent.push(d); return add(c, d); } };
    const T = () => document.querySelector('#toast').textContent, press = async (want) => { const b = [...document.querySelectorAll('#wchat .gc-m')].find((x) => x.textContent.includes(t))?.querySelector('.gc-x'); b?.click(); await Z(120); [...document.querySelectorAll('#modal:not(.hidden) .btn')].find((x) => x.textContent === '신고')?.click(); for (let i = 0; i < 60 && !T().includes(want); i++) await Z(100); return [b?.dataset.mid || '', T().includes(want)]; };
    const one = await press('신고했어요'), two = await press('이미 신고한'); return { one, two, n: sent.length, mid: sent[0]?.mid, uid: sent[0]?.uid, text: sent[0]?.text === t, own: await n.reportTalk({ id: 'x', uid: n.uid, nick: 'x', text: 'x' }) }; }, [WM]);
  assert(rp.one[0] && rp.one[1] && rp.two[1] && rp.n === 1 && rp.mid === `s2:${rp.one[0]}` && rp.uid === uidA && rp.text && rp.own === false, `D: 대화 신고 ${JSON.stringify(rp)}`);
  { const N = await operatorNew(b), m0 = await N.page.waitForFunction(() => document.querySelector('#b-opt').dataset.dot === 'red', null, { timeout: 8000 }).then(N.mark, () => null);   // v813 새 게임 설정의 신고함으로
    const cut = await N.press(WM, '말 지우기'), gone = await D.page.waitForFunction((t) => !document.querySelector('#wchat').textContent.includes(t), WM, { timeout: 8000 }).then(() => true, () => false), skip = await N.press(WM, '넘기기'); await N.page.click('#modal .btn:text-is("닫기")'); await sleep(1200); const m1 = await N.mark(), other = await D.page.evaluate(async () => { const S = window.__s2, n = S.net; let asked = 0; const c = n.fs.getCountFromServer; n.fs = { ...n.fs, getCountFromServer: (...a) => { asked++; return c(...a); } }; await S.repCheck(); S.openKey('mission:3'); const r = [asked, !!document.querySelector('#wb [data-op="op"]'), document.querySelector('#b-opt').dataset.dot || '']; S.openKey('chat:0'); return r; });
    assert(/· 새 게임 ·/.test(cut[0]) && /지워진 말/.test(cut[1]) && gone && skip[1] === null, `운영자: 신고된 전체 대화의 말을 지우면 보던 화면에서 사라짐 ${JSON.stringify([cut, gone, skip])}`);
    assert(m0 && m0[1] >= 1 && m1[1] === m0[1] - 1 && m1[0] === (m1[1] ? 'red' : '') && other.join() === '0,false,' && !N.errs.length, `v813 운영자: 새 게임 설정의 신고함 — 빨간 점과 신고 수 · 처리하면 줄어듦 · 보통 무인은 묻지도 보이지도 않음 ${JSON.stringify([m0, m1, other, N.errs])}`); await N.ctx.close(); }
  // v810 버그 신고 — 규칙 통과 · 보낸 사람은 읽지 못한다(운영자만)
  const bug = await D.page.evaluate(async () => { const n = window.__s2.net, add = n.fs.addDoc; let sent = null; n.fs = { ...n.fs, addDoc: (c, d) => { sent = d; return add(c, d); } }; const id = await n.bugReport({ text: '시험 신고', build: 'ifu-test', ua: navigator.userAgent, lv: 12.7, map: 3, save: window.__s2.g.save(), errs: '[]' }); let read = 'ok'; try { await n.fs.getDoc(n.fs.doc(n.db, 'bugs', id)); } catch (e) { read = e?.code; } return [!!id, read, sent?.build, typeof sent?.save === 'string' && !!JSON.parse(sent.save).body?.hero]; });
  assert(bug[0] && bug[1] === 'permission-denied' && bug[2] === 'ifu-test 새 게임' && bug[3] === true, `D: 버그 신고 ${JSON.stringify(bug)}`);
  await D.page.click('#panel-close'); await sleep(300);
  assert(await D.page.evaluate(() => !window.__s2.worldOn()), 'D: 창을 닫으면 구독 끊김');
  const lowLv = await E.page.evaluate(() => window.__s2.worldSend('안녕하세요'));
  assert(lowLv === 'lv', `E(Lv 10 아래): 전체 대화 못 씀 ${lowLv}`);
  const forged = await E.page.evaluate(async (ua) => {
    const n = window.__s2.net, fs = n.fs;
    const tryMsg = async (m) => { const b = fs.writeBatch(n.db); b.set(fs.doc(n.db, 's2_chatlimit', n.uid), { at: fs.serverTimestamp() }); b.set(fs.doc(fs.collection(n.db, 's2_chat', 'world', 'msgs')), { nick: 'E무인', lv: 37, job: '', at: fs.serverTimestamp(), ...m }); try { await b.commit(); return 'ok'; } catch (e) { return e?.code || 'err'; } };
    return { uid: await tryMsg({ uid: ua, text: '몰래' }), long: await tryMsg({ uid: n.uid, text: '가'.repeat(81) }), key: await tryMsg({ uid: n.uid, text: '몰래', type: 'system' }) };
  }, uidA);
  assert(forged.uid === 'permission-denied' && forged.long === 'permission-denied' && forged.key === 'permission-denied', `규칙: 남의 이름 · 긴 글 · 없는 칸은 못 씀 ${JSON.stringify(forged)}`);
  // 서버 화면 점검 — 출석 창을 닫은 뒤 뜨는 알림 창도 안내 글이 보인다(낮은 화면에서 출석 창 꾸밈이 남아 숨던 것)
  await D.page.evaluate((c) => { if (document.getElementById('panel').classList.contains('open')) document.getElementById('panel-close').click(); window.__s2.inviteTest(c); }, gcode);
  await D.page.waitForSelector('#modal:not(.hidden) .btn:has-text("들어가기")', { timeout: 20000 }).catch(() => {});
  assert(await D.page.isVisible('#modal .sheet .note') && !(await D.page.evaluate(() => document.querySelector('#modal .sheet').classList.contains('attw'))), 'D: 문파 초대 창에 안내 글(코드)이 보임');
  await sleep(400); await D.page.click('#modal .btn:has-text("나중에")'); await sleep(200);
  // 동행 칸을 열어 둔 채 대결 상대 자료가 오면 다시 열지 않아도 줄이 생긴다
  await D.page.evaluate((ps) => { const s = window.__s2; s.g.S.pvp.score = ps; s.g.setPvpReal([]); s.resetNetTimers(); }, PS);
  await D.page.click('[data-tab="dgn"] >> nth=0'); await D.page.click('#panel-body .subtabs button:has-text("동행")');
  const partyReal = await D.page.waitForSelector('#wb .row .pill.pv-real', { timeout: 10000 }).then(() => true, () => false);
  assert(partyReal, 'D: 동행 칸 — 자료가 오면 바로 진짜 무인 줄');
  await D.page.click('#panel-close'); await sleep(200);
  // 옛 저장이 남은 기기 — 서버 것이 더 새로우면 묻고, 고르기 전에는 서버를 덮지 않는다(열자마자 한 저장이 시각을 지금으로 바꿔 묻지도 않고 덮던 것)
  await E.page.evaluate(async () => { const s = window.__s2; s.g.S.wallet.gold = 777777; s.save(); await s.cloudPush(true); s.g.S.wallet.gold = 5; s.save(); s.freeze(); localStorage.setItem('ifu.s2.save.at', '1000'); });
  await E.page.reload({ waitUntil: 'domcontentloaded' });
  const asked = await E.page.waitForSelector('#modal:not(.hidden) .btn:has-text("서버 것 받기")', { timeout: 30000 }).then(() => true, () => false);
  assert(asked && /서버에 더 새 진행/.test(await E.page.textContent('#modal')), 'E: 옛 저장으로 열면 「서버에 더 새 진행」을 물음');
  const held = await E.page.evaluate(async () => { const s = window.__s2; s.save(); const pushed = await s.cloudPush(true); const d = await s.net.fetch(); return { pushed, at: localStorage.getItem('ifu.s2.save.at'), srv: JSON.parse(d.data).body.wallet.gold }; });
  assert(held.pushed === false && held.at === '1000' && Number(held.srv) >= 777777, `E: 고르기 전에는 서버를 덮지 않음 ${JSON.stringify(held)}`);
  { const navE = E.page.waitForNavigation({ timeout: 20000 }); await E.page.click('#modal .btn:has-text("서버 것 받기")'); await navE; }
  await E.page.waitForFunction(() => window.__s2?.g && window.__s2.net?.online, null, { timeout: 20000 });
  assert(await E.page.evaluate(() => window.__s2.g.S.wallet.gold) >= 777777, 'E: 서버 것 받기 → 서버 진행으로 다시 열림');
  const errs = [...A.errs, ...B.errs, ...errC, ...D.errs, ...E.errs];
  assert(errs.length === 0, '페이지 오류 없음 ' + errs.join(' | '));
  await b.close();
  console.log('✓ 새 시즌 서버 저장');
})().catch((e) => { console.error(e); process.exit(1); });
