// v487 새 시즌 미리보기 화면 점검 — s2.html: 무인 고르기 → 사냥 → 창·탭 전부 열기 → 뽑기 → 방치 보상 · 콘솔 오류 0 · 단추 화면 안
//   NO_PROXY=127.0.0.1,localhost node tests/s2ui.cjs   (tests/all.sh가 http 서버를 띄운다)
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const path = require('path'); const fs = require('fs');
const BASE = (process.env.BASE || 'http://127.0.0.1:8123/') + 'index.html';   // v524 새 시즌이 첫 화면
const OUT = path.join(__dirname, 'shots'); fs.mkdirSync(OUT, { recursive: true });
let fails = 0;
const ok = (c, m, x = '') => { console.log(`  ${c ? '✓' : '✗ !!'} ${m}${x !== '' ? ` (${x})` : ''}`); if (!c) fails++; };
// v645 그 엔진 함수 안에서만 장비 뽑기권이 얼마나 바뀌었나 — 사냥(칸 클리어 · 정예 · 봇짐)이 계속되는 동안 지갑 총량을 견주면 그 사이 수입이 섞여 가끔 걸렸다(서열 주간 보상 +10 · +24)
const tixSpy = (pg, name) => pg.evaluate((n) => { const G = window.__s2.g, f0 = G[n]; window.__tixSpy = []; G[n] = function (...a) { const w = this.S.wallet['ticket:gear'] || 0, r = f0.apply(this, a); window.__tixSpy.push((this.S.wallet['ticket:gear'] || 0) - w); return r; }; }, name);
const tixGot = (pg, name) => pg.evaluate((n) => { delete window.__s2.g[n]; return window.__tixSpy; }, name);
(async () => {
  const b = await chromium.launch(process.env.CHROMIUM ? { executablePath: process.env.CHROMIUM } : {});
  for (const [W, H] of [[844, 390], [740, 360], [1280, 720], [390, 664]]) {
    if (process.env.ONLY && !process.env.ONLY.split(',').some((x) => x === String(W) || x === `m${W}`)) continue;   // 시험을 고칠 때 화면 하나만: ONLY=844
    // v514 가로 전용 — 세로(390×664)는 손전화(터치)로 열어 화면이 90° 돌아가는지 본다
    const ctx = await b.newContext({ viewport: { width: W, height: H }, ...(W < H ? { isMobile: true, hasTouch: true } : {}) });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());   // v525 계정 연결은 오프라인으로(실제 서버에 손대지 않는다)
    const page = await ctx.newPage();
    page.setDefaultTimeout(8000);
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    const badArt = [];   // v610 못 불러온 그림(창 줄 아이콘 · 모음 그림 · 장비 그림)
    page.on('response', (r) => { if (r.status() >= 400 && /\/art\/s2\//.test(r.url())) badArt.push(r.url().replace(/^.*\/art\//, '')); });
    // 새 기능 시험 도우미 — until: 조건이 될 때까지 다시 읽기(정해 둔 시간 쉬기 대신) · hold: 두목전을 끝내고 저절로 도전하지 않게(돌려줄 값 = 전 설정) · free: 되돌림
    const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
    const hold = async () => { const r = await page.evaluate(() => { const g = window.__s2.g, was = !!g.bossFight; if (was) g.endChallenge(false); const T = g.stage(), a = T.auto; T.auto = false; return { was, a }; }); if (r.was) await page.waitForTimeout(500); if (await page.isVisible('#res.open')) await page.click('#rout').catch(() => {}); return r.a; };
    const free = (a) => page.evaluate((x) => { window.__s2.g.stage().auto = x; }, a);
    // v815 임무 창은 묶음을 합친 다섯 칸 — 옛 칸 이름으로 부르면 그 칸을 열고 묶음 단추를 눌러 그 묶음까지 내려간다
    const SUBSEC = { 출석: ['오늘', 'attend:0'], 일일: ['오늘', 'mission:1'], 현상수배: ['오늘', 'bounty:0'], 길잡이: ['목표', 'mission:0'], 주간: ['목표', 'mission:2'], 업적: ['목표', 'ach:0'], 패스: ['행사', 'pass:0'], 축제: ['행사', 'fest:0'], 교환소: ['상점', 'shop:1'],
      무공: ['무공', 'hero:1'], '무공 강화': ['무공', 'hero:4'], 마스터리: ['무공', 'hero:2'], 경지: ['경지', 'grow:3'], 강호행: ['경지', 'grow:4'], 기록: ['기록', 'rec:0'], 칭호: ['기록', 'title:0'], '두목 도감': ['도감', 'dex:0'], 요괴록: ['도감', 'mx:0'], '장비 도감': ['도감', 'gdx:0'] };   // v818 성장 창의 묶은 칸 — 열면 칸 줄 안에서 펼쳐진다
    const sub = async (name) => { const [tn, sec] = SUBSEC[name] || [name], SB = '#panel-body .subtabs button';
      if (sec && await page.$(`${SB}[data-sec="${sec}"]`)) { await page.click(`${SB}[data-sec="${sec}"]`); await page.waitForFunction((k) => document.querySelector('#panel-body .subtabs button.on')?.dataset.sec === k, sec); return; }   // 이미 펼쳐진 묶음
      await page.click(`${SB}:text-is("${tn}")`);
      if (!sec) { await page.waitForFunction((n) => document.querySelector('#panel-body .subtabs button.on')?.textContent === n, tn); return; }
      await page.waitForSelector(`#panel-body [data-sec="${sec}"]`, { state: 'attached' }); if (await page.$(`#panel-body button[data-sec="${sec}"]`)) await page.click(`#panel-body button[data-sec="${sec}"]`);   // v854 나란히 다 보이는 상점에는 묶음 줄이 없다
      if (await page.$(`${SB}[data-sec="${sec}"]`)) await page.waitForFunction((k) => document.querySelector('#panel-body .subtabs button.on')?.dataset.sec === k, sec); else await page.waitForTimeout(450); };
    // v645 창 안 단추 — 그 순간의 것을 직접 누르고(DOM click) 결과가 안 보이면 한 번 더. 장비 창에서 누른 뒤 비교 · 강화 창이 8초 넘게 안 뜬 일이 두 번(따로 20번 되풀이하면 재현 안 됨 — 사냥 중 창이 다시 그려지는 때와 겹친 것으로 본다)
    const tap = async (sel, want) => { for (let k = 0; k < 3 && !(await page.isVisible(want)); k++) { if (k && /^#wb/.test(want)) { const mt = await page.evaluate(() => { const m = document.getElementById('modal'); if (m.classList.contains('hidden')) return ''; const t = m.querySelector('h2')?.textContent || '?'; m.classList.add('hidden'); return t; }); if (mt) console.log('    tap: 저절로 뜬 창을 닫음 —', mt); }   // v666 창 뒤 칸을 누르려는데 저절로 뜬 창(출석 · 봇짐 …)이 가리던 흔들림
      await page.evaluate((x) => document.querySelector(x)?.click(), sel); await page.waitForSelector(want, { timeout: 3000 }).catch(() => {}); } if (!(await page.isVisible(want))) console.log('    tap 실패 상태', JSON.stringify(await page.evaluate(() => ({ key: document.getElementById('panel-body')?.dataset.key, modal: !document.getElementById('modal').classList.contains('hidden'), res: document.getElementById('res').className, boss: !!window.__s2.g.bossFight, gx: !!document.querySelector('.gx') })))); await page.waitForSelector(want); };
    // 지금 열린 창 훑기 — 이상한 글자 · 줄 그림 아이콘(뜬 것 · 깨진 것)
    const scan = () => page.evaluate(async () => {
      const first = document.querySelector('#wb .ico.pic img'), t = Date.now();
      while (first && first.isConnected && !first.complete && Date.now() - t < 2000) await new Promise((r) => setTimeout(r, 40));
      const pics = [...document.querySelectorAll('#wb .ico.pic img')], all = [...document.querySelectorAll('#wb img')];
      return { txt: (/undefined|NaN|null|\[object Object\]/.exec(document.getElementById('wb').textContent) || [''])[0], n: pics.length, up: pics.filter((i) => i.complete && i.naturalWidth > 0).length, bad: all.filter((i) => i.getAttribute('src') && i.complete && i.naturalWidth === 0).map((i) => i.getAttribute('src')) };
    });
    console.log(`— ${W}×${H}`);
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden)');
    ok((await page.$$('#modal .btn')).length === 5, '무인 고르기 — 직업 다섯');
    { const jp = await page.evaluate(() => ({ h: document.querySelector('#modal h2')?.textContent, title: document.title, tags: [...document.querySelectorAll('#modal .jobcard .jtag')].map((x) => x.textContent), rec: [...document.querySelectorAll('#modal .jobcard .jrec')].map((x) => x.closest('.jobcard').dataset.job), note: document.querySelector('#modal .jp-note')?.textContent || '' }));
      ok(jp.h === jp.title && jp.tags.length === 5 && jp.tags.every((t) => /^(근접|원거리) · \S/.test(t)) && jp.rec.length === 1 && /바꿀 수 없어요/.test(jp.note), 'v614 첫 화면 — 게임 이름 · 역할 꼬리표 다섯 · 추천 하나 · 직업 못 바꿈 안내', `${jp.h} · ${jp.rec} · ${jp.tags.join('/')}`); }
    await page.click('#modal .btn >> nth=0');
    // v614 무인을 막 고른 판은 출석 창을 띄우지 않는다(임무 빨간 점 · 출석 칸으로) · 길 안내는 자동 시험에선 안 뜸(아래 따로)
    await page.waitForTimeout(1500);
    ok(await page.evaluate(() => document.getElementById('modal').classList.contains('hidden') && !document.querySelector('#coach') && window.__s2.g.canAttend() && document.querySelector('.nb[data-tab="town"]').classList.contains('dot-on')), 'v614 첫 판 — 출석 창 없이 바로 들판 · 임무에 빨간 점');
    // v536 출석 창 — 출석 → 도장 → 받기 완료(v614 첫 판은 저절로 안 뜨니 직접 연다)
    await page.evaluate(() => window.__s2.attendPop());
    await page.waitForSelector('#modal:not(.hidden) .attg', { timeout: 4000 });
    ok((await page.$$('#modal .att')).length === 28 && await page.isVisible('#modal .att.today'), 'v536 출석 창: 28칸 · 오늘 칸');
    await page.click('#modal .btn:has-text("출석")'); await page.waitForTimeout(500);
    ok(await page.isVisible('#modal .att.stamp .seal') && await page.evaluate(() => !window.__s2.g.canAttend()), 'v536 출석 → 도장 · 오늘은 끝');
    await page.click('#att-ok');
    await page.waitForTimeout(6000);
    const g0 = await page.evaluate(() => ({ kills: window.__s2.g.S.kills, lv: window.__s2.g.S.hero.lv }));
    ok(g0.kills > 0, '저절로 사냥한다', `처치 ${g0.kills}`);
    ok(/Lv.\d+/.test(await page.textContent('#me-lv')) && /^[\d.,]+[만억]?$/.test(await page.textContent('#pw')) && /HP \S+ \/ \S+/.test(await page.textContent('#hp-txt')) && /EXP [\d.]+%/.test(await page.textContent('#xp-txt')), 'v510 HUD: 위 왼쪽 전투력 · 왼쪽 아래 Lv · HP · 맨 아래 EXP');
    // v624 Lv · HP 상자 — 안쪽 EXP 줄(엔진 % ±2) · 흰 줄(깎인 몫) · 레벨 업: 숫자 톡 · 상자 번쩍 · 머리 위 「Lv n!」 · 스킬 줄 · 메뉴와 안 겹침
    { await page.waitForTimeout(300);
      const hbGet = () => page.evaluate(async () => { const { expToNext } = await import(new URL('js/s2/tables/exp.js', location.href).href), H = window.__s2.g.S.hero, f = document.getElementById('hb-xp-fill');
        const eng = Math.min(100, H.exp / expToNext(H.lv) * 100), bar = f.offsetWidth / f.parentNode.clientWidth * 100, r = (s) => document.querySelector(s).getBoundingClientRect(), me = r('#me');
        const hit = (a, c) => a.width && c.width && a.left < c.right && c.left < a.right && a.top < c.bottom && c.top < a.bottom;
        return { eng, bar, txt: document.getElementById('hb-xp-txt').textContent, trail: !!document.getElementById('hp-trail'), lap: ['#sk', '#mb', '#jp', '#au'].filter((s) => hit(me, r(s))), inView: me.bottom <= innerHeight && me.left >= 0 }; });
      let hb = await hbGet(); for (let t = 0; t < 20 && Math.abs(hb.eng - hb.bar) > 2; t++) { await page.waitForTimeout(100); hb = await hbGet(); }   // v644 막대가 늘어나는 움직임 중이면 자리 잡을 때까지
      ok(Math.abs(hb.eng - hb.bar) <= 2 && /^[\d.]+%$/.test(hb.txt) && hb.trail, 'v624 Lv · HP 상자 안 EXP 줄 = 엔진 %(±2) · 흰 줄 있음', `엔진 ${hb.eng.toFixed(2)} · 줄 ${hb.bar.toFixed(2)} · ${hb.txt}`);
      ok(!hb.lap.length && hb.inView, 'v624 Lv · HP 상자는 무공 줄 · 아래 메뉴와 안 겹친다', hb.lap.join(','));
      await page.evaluate(() => { window.__s2.g.S.hero.lv += 1; });
      const lu = await until(() => page.evaluate(() => ({ pop: document.getElementById('me-lv').classList.contains('hb-pop'), flash: document.getElementById('me').classList.contains('hb-flash'), fl: document.querySelector('.hb-fl')?.textContent || '', lv: window.__s2.g.S.hero.lv })), (v) => v.pop && v.fl);
      ok(lu.pop && lu.flash && lu.fl === `Lv ${lu.lv}!`, 'v624 레벨 업 → 숫자 톡 · 상자 번쩍 · 머리 위 「Lv n!」', JSON.stringify(lu));
      await page.evaluate(() => { window.__s2.g.S.hero.lv -= 1; }); }
    ok(/길잡이 1/.test(await page.textContent('#qc')) && /진행|완료/.test(await page.textContent('#qc .qh')), '왼쪽 길잡이 카드(상태 · 할 일)');
    ok(!(await page.$$eval('.nb i, .ib i', (a) => a.length)) && (await page.$$('.nb .ic')).length === 5 + 3, '메뉴는 그림 아이콘 + 글(한 글자 한자 없음)');
    // v604 「다음에 열리는 것」 칩(#nx) — 낮은 레벨이면 보이고 「다음 ○○ · Lv n (지금 Lv m)」 · 누르면 그 창
    { const a0 = await hold();
      const nx = await until(() => page.evaluate(() => { const e = document.getElementById('nx'), lv = window.__s2.g.S.hero.lv; return { vis: !e.classList.contains('hidden') && e.offsetHeight > 0, t: e.textContent, go: e.dataset.go || '', lv, now: e.textContent.includes(`지금 Lv ${lv})`), bar: parseFloat(e.querySelector('.nxb i')?.style.width || '-1') }; }), (v) => v.vis && !!v.go && v.now);
      const need = +(/· Lv (\d+)/.exec(nx.t) || [])[1] || 0;
      ok(nx.vis && /^다음/.test(nx.t) && need > nx.lv && nx.now && nx.bar >= 0 && nx.bar <= 100, 'v604 다음에 열리는 것 칩 — 보임 · 「다음 ○○ · Lv n (지금 Lv m)」 · 진행 막대', `${nx.t} · 막대 ${nx.bar}%`);
      await page.click('#nx');
      const want = { 'content:0': 'dgn:0', 'hero:3': 'char:4', 'hero:2': 'char:3' }[nx.go];
      const at = await until(() => page.evaluate(() => ({ open: document.getElementById('panel').classList.contains('open'), key: document.getElementById('panel-body').dataset.key, title: document.getElementById('panel-title').textContent, on: document.querySelector('#panel-body .subtabs button.on')?.textContent })), (v) => v.open);
      ok(at.open && !!want && at.key === want, 'v604 칩을 누르면 그것이 열리는 창', `${nx.go} → ${at.title}/${at.on}`);
      await page.click('#panel-close'); await free(a0); }
    if (W < H) ok(await page.evaluate(() => document.body.classList.contains('rot') && document.body.classList.contains('land') && document.getElementById('cv').clientWidth > document.getElementById('cv').clientHeight && !document.getElementById('rot')), '세로로 든 손전화 — 화면 전체가 90° 돌아 가로로(세로 배치 없음)');
    if (W > H) {
      // v509 가로 화면: 위 세 덩어리(무인 · 진행 줄 · 창 단추)와 아래 무공 덩어리가 서로 겹치지 않고 화면 안
      const L = await page.evaluate(() => {
        const r = (s) => { const b = document.querySelector(s).getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
        return { land: document.body.classList.contains('land'), top: r('#tl'), bar: r('#tc'), tabs: r('#tr'), skill: r('#sk'), quest: r('#qc'), me: r('#me'), mb: r('#mb'), W: innerWidth, H: innerHeight };
      });
      const hit = (a, c) => a[0] < c[2] - 1 && c[0] < a[2] - 1 && a[1] < c[3] - 1 && c[1] < a[3] - 1;
      const inside = (a) => a[0] >= 0 && a[1] >= 0 && a[2] <= L.W && a[3] <= L.H;
      ok(L.land && !hit(L.top, L.bar) && !hit(L.bar, L.tabs) && !hit(L.top, L.tabs) && !hit(L.quest, L.top) && !hit(L.me, L.mb) && !hit(L.mb, L.skill) && [L.top, L.bar, L.tabs, L.skill, L.me, L.mb].every(inside), '가로 화면 — 위: 나 · 사냥터 · 아이콘 / 아래: Lv·HP · 메뉴 · 무공 (겹침 없음)', JSON.stringify([L.me, L.mb, L.skill].map((a) => a.map(Math.round))));
    }
    // v6xx 받을 보상 칸(#rc) — 받을 것이 없으면 숨김 · 둘이면 2 · 「모두 받기」로 받고 숨김 · 길잡이 · 기연 · 다음 칸과 안 겹침
    { const a0 = await hold();
      const rcVis = () => page.evaluate(() => { const e = document.getElementById('rc'); return !e.classList.contains('hidden') && e.offsetHeight > 0; });
      if (await rcVis()) { await page.click('#rc'); await page.waitForTimeout(150); }
      const z = await page.evaluate(() => { const g = window.__s2.g; return { n: g.books.daily.claimable().length + g.books.weekly.claimable().length + g.books.ach.claimable().length + g.bountyCan() + g.passCan() + g.towerMsCan() + (g.shopFreeCan() ? 1 : 0) + (g.todayChest().can ? 1 : 0) }; });
      ok(z.n === 0 && !(await rcVis()), 'v6xx 받을 보상 칸 — 받을 것이 없으면 숨김', `남은 ${z.n}`);
      const tw = await page.evaluate(() => { const g = window.__s2.g, T = g.towerSt(), f0 = g.towerMsState()[0].floor; g.S.shop.bought = {}; T.ms = T.ms.filter((f) => f !== f0); T.best = Math.max(T.best || 0, f0); return { tw: g.towerMsCan(), sh: g.shopFreeCan() }; });
      // v747 길잡이도 목록에 든다 — 그 사이 다음 길잡이가 끝나면 하나 더 셀 수 있어 받아 두고, 그 줄은 빼고 본다
      const c2 = await until(() => page.evaluate(() => { while (window.__s2.g.claimGuide()); return { vis: !document.getElementById('rc').classList.contains('hidden'), n: document.getElementById('rc-n').textContent }; }), (v) => v.vis && v.n === '2', 4000);
      ok(tw.tw === 1 && tw.sh && c2.vis && c2.n === '2', 'v6xx 받을 보상 칸 — 탑 이정표 · 상점 덤 둘이면 「받을 보상 2」', JSON.stringify(c2));
      const R = await page.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e || e.classList.contains('hidden') || !e.offsetHeight) return null; const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }; return { rc: r('#rc'), o: ['#qc', '#fc', '#nx', '#me', '#tr', '#sk', '#mb', '#tl', '#tc'].map(r).filter(Boolean), W: innerWidth, H: innerHeight }; });
      const hit2 = (a, c) => a[0] < c[2] - 1 && c[0] < a[2] - 1 && a[1] < c[3] - 1 && c[1] < a[3] - 1;
      ok(R.rc && !R.o.some((o) => hit2(R.rc, o)) && R.rc[0] >= 0 && R.rc[3] <= Math.max(R.W, R.H), 'v6xx 받을 보상 칸 — 길잡이 · 기연 · 다음 · 위 · 아래 HUD와 안 겹침', JSON.stringify(R.rc?.map(Math.round)));
      const rows = (await page.evaluate(() => window.__s2.rcNames())).filter((t) => !/^길잡이/.test(t)), tip = await page.evaluate(() => [document.getElementById('rc').title, document.getElementById('rc').getAttribute('aria-label')]);
      ok(rows.length === 2 && rows.some((t) => /무한 탑/.test(t)) && rows.some((t) => /상점 덤/.test(t)) && tip.every((t) => /무한 탑/.test(t) && /상점 덤/.test(t)), 'v839 받을 보상 — 받을 곳은 칩의 설명 글에(목록 창 없음)', JSON.stringify([rows, tip]));
      const w0 = await page.evaluate(() => ({ gold: window.__s2.g.S.wallet.gold, tix: window.__s2.g.S.wallet['ticket:gear'] || 0 }));
      await page.click('#rc'); await page.waitForTimeout(150);
      const af = await page.evaluate(() => { const g = window.__s2.g; return { win: !document.getElementById('modal').classList.contains('hidden'), tw: g.towerMsCan(), sh: g.shopFreeCan(), gold: g.S.wallet.gold, tix: g.S.wallet['ticket:gear'] || 0, toast: document.getElementById('toast').textContent }; });
      ok(!af.win && af.tw === 0 && !af.sh && !(await rcVis()) && af.gold >= w0.gold && /보상 \d+개 받음/.test(af.toast), 'v839 칩을 한 번 누르면 — 창 없이 다 받고(은자 안 씀) 칸이 숨는다', af.toast);
      await free(a0); }
    // 손 조작: 수동으로 바꾸고 ◀ 를 누르고 있으면 왼쪽으로 달린다 · 점프 단추
    await page.click('#au');
    ok(await page.evaluate(() => window.__s2.g.S.auto === false), '자동/수동 단추 — 수동으로');
    const h0 = await page.evaluate(() => { const F = window.__s2.g.ensureFight(); F.hero.x = Math.max(F.hero.x, Math.round(F.def.map.w / 2)); return F.hero.x; });   // v569 왼쪽 벽 가까이서 시작하면 덜 달려 흔들렸다 → 가운데 넘어서 시작
    const pl = await page.$('#pl'); const bb = await pl.boundingBox();
    await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down(); await page.waitForTimeout(1000); await page.mouse.up();
    const h1 = await page.evaluate(() => window.__s2.g.ensureFight().hero.x);
    ok(h0 - h1 > 1500, '◀ 누르고 있으면 왼쪽으로 달린다', `${h0} → ${h1}`);
    // v645 고정 0.15초 뒤 한 번만 보던 것 → 공중에 뜰 때까지(1.5초) · 안 뜨면 그때 상태를 남긴다
    await page.click('#jp');
    const jpOk = await page.waitForFunction(() => { const H = window.__s2.g.ensureFight().hero; return H.vy !== 0 || H.plat !== 0; }, null, { timeout: 1500 }).then(() => true).catch(() => false);
    ok(jpOk, '점프 단추', jpOk ? '' : JSON.stringify(await page.evaluate(() => { const g = window.__s2.g, F = g.ensureFight(), H = F.hero; return { plat: H.plat, vy: H.vy, auto: F.auto, boss: !!g.bossFight, saver: window.__s2.saverOn(), lock: (H.lockUntil || 0) - F.t, hop: H.hopUntil || 0 }; })));
    ok(/Stage \d+\/10/.test(await page.textContent('#sp-txt')) && /\d+\. /.test(await page.textContent('#chap')), '위 가운데: 장 이름 · Stage n/10 진행 막대');
    await page.click('#au');
    ok(await page.evaluate(() => window.__s2.g.S.auto !== false), '다시 자동으로');
    // v528 낀 장비를 누르면 강화 창 — 오르는 스탯(지금 → 성공하면) · 필요한 것 / 가진 것 · 눌러도 창이 남는다
    // v653 ▲(가방에 더 좋은 것)인 칸은 강화 창 대신 비교가 뜬다(v631) — 사냥 중 떨어진 장비를 자동 장착이 아직 안 끼었으면 흔들렸다 → 먼저 다 끼고 ▲ 없는 칸을
    await page.evaluate(() => { const g = window.__s2.g; g.S.wallet.gold += 1e8; g.S.wallet['item:stone'] = 5000; if (!g.S.gear.eq.weapon) { g.pullGear(10); } g.equipBest(); });
    await page.click('#mb .nb[data-tab="bag"]'); await page.waitForTimeout(300);
    const cell = await page.$('.eqcell:not(.empty):not(.gr-has-up)');
    if (cell) {
      await cell.click(); await page.waitForSelector('#modal:not(.hidden) .enh2');
      ok((await page.$$('#modal .enh2 .need-r')).length >= 2 && /가진 것/.test(await page.textContent('#modal .enh2')) && (await page.$$('#modal .enh2 .cmp-r')).length > 0, 'v528 낀 장비 누르면 강화 창: 오르는 스탯 · 필요한 것/가진 것(은자 · 강화석)');
      const e0 = await page.evaluate(() => { const g = window.__s2.g; return Object.values(g.S.gear.slots).reduce((a, s) => a + s.enh, 0); });
      await page.click('#ep-e5'); await page.waitForTimeout(200);
      const e1 = await page.evaluate(() => { const g = window.__s2.g; return Object.values(g.S.gear.slots).reduce((a, s) => a + s.enh, 0); });
      ok(e1 > e0 && await page.isVisible('#modal .enh2'), 'v528 5번 강화 → 단계가 오르고 창은 그대로', `${e0} → ${e1}`);
      ok(await page.isVisible('#modal .forge'), 'v531 강화 연출(대장간)이 뜬다');
      const skipFx = () => page.evaluate(() => document.querySelector('#modal .forge')?.click());   // 움직이는 연출이라 바로 누른다
      await skipFx(); await page.waitForTimeout(150); await skipFx(); await page.waitForTimeout(100);
      ok(!(await page.isVisible('#modal .forge')) && await page.isVisible('#modal .enh2'), 'v531 연출은 눌러 건너뛰고 강화 창으로');
      await page.click('#ep-close'); ok(await page.isHidden('#modal'), '닫기');
      await page.click('#panel-close');
    }
    // 장비 창 다듬기(gr-) — 가방에 더 좋은 모자를 넣으면 ▲ → 누르면 비교(전투력 +) → 「끼기」 → ▲ 사라짐 · 가방 NEW 점은 한 번 보고 나면 꺼진다
    { if (await page.evaluate(() => document.getElementById('panel').classList.contains('open'))) await page.click('#panel-close');
      await page.click('#mb .nb[data-tab="bag"]'); await sub('가방'); await sub('장착');   // 가방을 한 번 열어 「본 것」을 남겨 둔다
      const U = await page.evaluate(() => { const G = window.__s2.g.S.gear, u = 9e8 + Math.floor(Math.random() * 1e6);
        G.eq.hat = { uid: u - 5, slot: 'hat', g: 0, up: 0, subs: [], rr: 0, lock: false }; window.__s2.g.dirtyStats = true;   /* v681 앞 단계 뽑기로 이미 좋은 모자를 끼고 있으면 ▲가 안 떠 강화 창이 열리던 흔들림 — 낀 모자를 약하게 */
        G.bag.push({ uid: u, slot: 'hat', g: 6, up: 1, subs: [{ k: 'crit', v: 60 }], rr: 0, lock: false }, { uid: u + 1, slot: 'ring', g: 0, up: 0, subs: [], rr: 0, lock: false }); return u; });
      await sub('장착');   // 다시 그리기(가방은 아직 안 봄)
      const HC = '#wb .eqcell:has(img[alt="모자"])';
      await page.waitForSelector(`${HC} .gr-up`, { timeout: 5000 }).catch(() => {});   // v672 ▲가 그려지기 전에 누르면 비교 대신 강화 창이 뜨던 흔들림
      const a0 = await page.evaluate((s) => !!document.querySelector(s)?.querySelector('.gr-up') && document.querySelector(s).classList.contains('gr-has-up'), HC);
      await tap(HC, '#wb .gr-cmp');
      const c1 = await page.evaluate(() => { const p = document.querySelector('#wb .gr-cmp-pw'); return { up: p.classList.contains('up'), t: p.textContent, ups: document.querySelectorAll('#wb .gr-cmp-r em.up').length, pick: !!document.querySelector('#wb .inv-tile.gr-pick') }; });
      ok(a0 && c1.up && /▲ \+/.test(c1.t) && c1.ups > 0 && c1.pick, '장착 — 가방에 더 좋은 모자 ▲ · 누르면 비교(지금 | 바꾸면 · 전투력 ▲)', `${c1.t} · ▲ ${c1.ups}줄`);
      await page.evaluate(() => document.querySelector('#wb .gr-cmp-eq')?.click());   // v645 그 순간의 단추를 직접
      const c2 = await until(() => page.evaluate(({ s, u }) => ({ on: window.__s2.g.S.gear.eq.hat?.uid === u, arrow: !!document.querySelector(s)?.classList.contains('gr-has-up'), cmp: !!document.querySelector('#wb .gr-cmp') }), { s: HC, u: U }), (v) => v.on && !v.arrow);
      ok(c2.on && !c2.arrow && !c2.cmp, '「끼기」 → 모자가 바뀌고 ▲ · 비교가 사라진다', JSON.stringify(c2));
      await sub('가방');
      await page.click('#wb .gr-so:text-is("새로 얻은 순")');
      const n1 = await page.evaluate((u) => ({ dot: !!document.querySelector(`#wb .inv-tile[data-uid="${u + 1}"] .gr-new`), first: document.querySelector('#wb .inv-tile')?.dataset.uid === String(u + 1), bar: /\d+개 · 강화석 \+\S+ · 조각 \+\S+|없어요/.test(document.querySelector('#wb .gr-dis')?.textContent || '') }), U);
      await sub('장착'); await sub('가방');
      const n2 = await page.evaluate((u) => !!document.querySelector(`#wb .inv-tile[data-uid="${u + 1}"]`) && !document.querySelector(`#wb .inv-tile[data-uid="${u + 1}"] .gr-new`), U);
      ok(n1.dot && n1.first && n1.bar && n2, '가방 — 새로 얻은 반지에 NEW · 「새로 얻은 순」 맨 앞 · 일괄 분해 띠(n개 · 강화석 · 조각) · 다시 열면 NEW 꺼짐', JSON.stringify({ ...n1, gone: n2 }));
      await page.click('#wb .gr-so:text-is("등급순")'); await page.click('#panel-close'); }
    // v531 실제 던전 — 수련동 「입장」 → 사냥터 대신 던전(위에 목표 · 남은 시간 · 나가기) → 나가기 → 결과 창
    await page.evaluate(() => { const g = window.__s2.g; for (let i = 0; i < 400 && g.S.hero.lv < 35; i++) g.addExp(Math.max(2e4, (window.__s2.need?.(g.S.hero.lv)) || 2e5)); if (g.bossFight) g.endChallenge(false); g.dirtyStats = true; });
    await page.click('#mb .nb[data-tab="dgn"]'); await page.waitForTimeout(200);
    await page.click('#wb .row:has-text("수련장") .btn:has-text("입장")'); await page.waitForTimeout(600);
    ok(await page.evaluate(() => !!window.__s2.g.dg) && await page.isVisible('#contest-hud.dg') && /남은 \d+초/.test(await page.textContent('#contest-sub')) && /던전/.test(await page.textContent('#sp-txt')), 'v531 던전 입장: 위에 목표 · 남은 시간', await page.textContent('#contest-sub'));
    page.once('dialog', (d) => d.accept());
    await page.click('#dg-leave'); await page.waitForTimeout(400);
    ok(await page.evaluate(() => !window.__s2.g.dg) && await page.isVisible('#res.open'), 'v531 나가기 → 결과 창');
    await page.click('#rout'); await page.waitForTimeout(200);
    // v532 장 두목 — 10칸 두목 도전: 등장 컷(그림 · 이름 · 칭호) · 위 막대 세 줄(×3) · 무력화 게이지
    await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); T.idx = 10; T.top = Math.max(T.top, 10); T.kills = 20; T.auto = false; g.challenge(); });
    await page.waitForTimeout(400);
    ok(await page.isVisible('.chbin') && /장 두목/.test(await page.textContent('.chbin')), 'v532 장 두목 등장 컷');
    await page.waitForTimeout(1900);
    ok(await page.isVisible('#contest-hud.chb') && /×3/.test(await page.textContent('#contest-pct')) && await page.isVisible('#cb-ggb'), 'v532 장 두목 막대 세 줄 · 무력화 게이지', await page.textContent('#contest-pct'));
    { const h = await page.evaluate(() => ({ boss: document.body.classList.contains('bossing'), nx: getComputedStyle(document.getElementById('nx')).display, fc: getComputedStyle(document.getElementById('fc')).display }));
      ok(h.boss && h.nx === 'none' && h.fc === 'none', 'v604 두목전에서는 다음 칩 · 기연 칩이 숨는다', JSON.stringify(h)); }
    { const vis = await page.isVisible('#ds'), d = await page.evaluate(() => { const F = window.__s2.g.bossFight, H = F.hero; F.press({ auto: false }); H.x = 6000; const x0 = H.x; window.__s2.g.dash(); for (let i = 0; i < 8; i++) F.step(); F.press({ auto: true }); return Math.abs(H.x - x0); });
      ok(vis && d >= 2500, 'v546 두목전: 회피 단추 · 누르면 3미터', `보임 ${vis} · ${d}mm`); }
    await page.evaluate(() => { const g = window.__s2.g; g.endChallenge(false); g.stage().auto = true; });
    await page.waitForTimeout(500); if (await page.isVisible('#res.open')) await page.click('#rout');
    { const h = await until(() => page.evaluate(() => { const nx = document.getElementById('nx'); return { boss: document.body.classList.contains('bossing'), fc: getComputedStyle(document.getElementById('fc')).display, nx: getComputedStyle(nx).display, nxOff: nx.classList.contains('hidden') }; }), (v) => !v.boss && v.fc !== 'none' && (v.nxOff || v.nx !== 'none'));
      ok(!h.boss && h.fc !== 'none' && (h.nxOff || h.nx !== 'none'), 'v604 두목전이 끝나면 두 칩이 돌아온다', JSON.stringify(h)); }
    // v541 장 두목 토벌 — 던전 → 토벌 「토벌」 → 장 두목 싸움(칸 진행 그대로) → 이기면 별 결과
    await page.evaluate(() => { const g = window.__s2.g; g.S.chb = { ...(g.S.chb || {}), 1: 1 }; g.stage().auto = false; });
    await page.click('#mb .nb[data-tab="dgn"]'); await page.waitForTimeout(200);
    await page.click('#panel-body .subtabs button:has-text("토벌")'); await page.waitForTimeout(200);
    ok(/오늘 2 \/ 2번/.test(await page.textContent('#panel-body')) && await page.isVisible('#wb .rdrow'), 'v541 토벌 목록(남은 횟수 · 깬 두목)');
    { // 토벌 화면(rd-) — 남은 횟수 점 = 엔진 · 별 칩 셋 · 깬 두목 수만큼 카드 · 그림이 뜬다 · 별 셋이면 금테(색칠한 별 셋)
      const r0 = await page.evaluate(() => JSON.stringify(window.__s2.g.S.raid ?? null));
      await page.evaluate(() => { const g = window.__s2.g; g.S.raid ??= { star: {}, best: {} }; g.S.raid.star = { ...(g.S.raid.star || {}), 1: 3 }; });
      await page.click('#panel-body .subtabs button:has-text("수련동")'); await page.waitForTimeout(150);
      await page.click('#panel-body .subtabs button:has-text("토벌")'); await page.waitForTimeout(200);
      const im = await until(() => page.evaluate(() => [...document.querySelectorAll('#wb .rd-card .rdimg')].map((i) => i.complete && i.naturalWidth > 0)), (v) => v.length && v.every(Boolean));
      const rd = await page.evaluate(() => { const g = window.__s2.g, q = (s) => document.querySelectorAll(s); const g1 = document.querySelector('#wb .rd-card.rd-gold');
        return { pips: q('#wb .rd-pips i').length, on: q('#wb .rd-pips i.on').length, left: g.raidLeft(), chips: q('#wb .rd-chip').length, cards: q('#wb .rd-card').length, beat: Object.keys(g.S.chb || {}).filter((c) => +c >= 1 && +c <= 15).length,
          gold: q('#wb .rd-gold').length, goldSt: g1 ? g1.querySelectorAll('.rd-st i.on').length : 0, btns: q('#wb .rd-card .rd-btns .btn').length, empty: q('#wb .rd-empty').length, over: document.querySelector('#wb').scrollWidth - document.querySelector('#wb').clientWidth }; });
      ok(rd.pips === 2 && rd.on === rd.left && rd.chips === 3 && rd.cards === rd.beat && rd.cards >= 1 && im.every(Boolean) && rd.gold === 1 && rd.goldSt === 3 && rd.btns === rd.cards * 2 + rd.gold && !rd.empty && rd.over <= 0, '토벌 화면: 횟수 점 · 별 칩 셋 · 깬 두목 카드(그림) · 별 셋 금테', JSON.stringify(rd));
      await page.evaluate((s) => { const g = window.__s2.g, v = JSON.parse(s); if (v) g.S.raid = v; else delete g.S.raid; }, r0);
      await page.click('#panel-body .subtabs button:has-text("수련동")'); await page.waitForTimeout(150);
      await page.click('#panel-body .subtabs button:has-text("토벌")'); await page.waitForTimeout(200); }
    await page.click('#wb .rdrow .btn:has-text("토벌")'); await page.waitForTimeout(400);
    ok(await page.evaluate(() => !!window.__s2.g.bossFight?.def.raid) && await page.isVisible('.chbin'), 'v541 토벌 시작 — 등장 컷');
    await page.evaluate(() => { window.__s2.g.endChallenge(true); });
    await page.waitForTimeout(1600);
    ok(await page.isVisible('#res.open .rdstars') && (await page.$$('#res .rdstars i.on')).length === 3, 'v541 토벌 결과 — 별 셋');
    await page.click('#rout'); await page.waitForTimeout(200);
    await page.evaluate(() => { window.__s2.g.stage().auto = true; });
    // v558 동료 뽑기 — 카드 뒤집기 창
    await page.evaluate(() => { window.__s2.g.S.wallet['ticket:pal'] = 20; });
    await page.click('#mb .nb[data-tab="comp"]'); await page.waitForTimeout(200);
    await page.click('#panel-body .subtabs button:has-text("동료")'); await page.waitForTimeout(200);
    await page.click('#wb .row .btn:has-text("10번")'); await page.waitForTimeout(400);
    ok(await page.isVisible('.gx') && (await page.$$('.gx .gc')).length === 10 && /동료 뽑기 10번/.test(await page.textContent('.gx .gxt')), 'v558 동료 뽑기 10번 → 카드 뒤집기 창');
    await page.click('.gx .skip'); await page.waitForTimeout(200); await page.click('.gx .skip'); await page.waitForTimeout(200);
    await page.click('#panel-close').catch(() => {});
    // v560 업데이트 소식 — 새로 시작한 무인은 볼 것 없음 · 옛 판 세이브면 들어올 때 한 번
    ok(await page.evaluate(() => window.__s2.g.S.newsV >= 560), 'v560 새로 시작하면 소식 없음(지금 판)');
    await page.evaluate(() => { window.__s2.g.S.newsV = 540; window.__s2.newsCheck(); }); await page.waitForSelector('#toast .toast.act', { timeout: 15000 }).catch(() => {});
    const nt = await page.evaluate(() => ({ t: document.querySelector('#toast .toast.act')?.textContent || '', win: !document.getElementById('modal').classList.contains('hidden'), v: window.__s2.g.S.newsV }));
    ok(/^새로 생긴 것 \d+가지 — 눌러서 보기$/.test(nt.t) && !nt.win && nt.v >= 560, 'v839 옛 판이면 소식은 알림 한 줄(창이 뜨지 않는다) · 지금 판으로', JSON.stringify(nt));
    await page.click('#toast .toast.act'); await page.waitForSelector('#modal:not(.hidden) .news-i', { timeout: 4000 }).catch(() => {});
    ok(/새로 생긴 것/.test(await page.textContent('#modal')) && (await page.$$('#modal .news-i')).length >= 5 && !(await page.$('#toast .toast.act')), 'v560 알림을 누르면 새로 생긴 것 창');
    await page.click('#modal .btn:has-text("확인")'); await page.waitForTimeout(200);
    // v586 화면 켜 두기 — 지원하는 브라우저면 화면 꺼짐 막기를 잡는다(설정에서 끄면 놓음)
    { const w = await page.evaluate(async () => {   // 헤드리스는 진짜 잠금을 거절 — 가짜로 바꿔 잡고 놓는지만 본다
        let rel = 0; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => ({ release: async () => { rel++; }, addEventListener() {} }) } });
        await window.__s2.wakeSync(); const a = window.__s2.wake(); await window.__s2.wakeOpt(false); const b = window.__s2.wake(); await window.__s2.wakeOpt(true);
        return { a, b, rel, c: window.__s2.wake() }; });
      ok(w.a.lock && w.a.want && !w.b.lock && w.rel === 1 && w.c.lock, 'v586 화면 켜 두기 — 잡고 · 설정에서 끄면 놓고 · 켜면 다시', JSON.stringify(w)); }
    // v587 위 「절전」 단추 → 바로 절전 · 절전 중에도 처치 · 은자 · 경험치가 오른다(초당 4번 · 안 그림)
    { await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); if (g.bossFight) g.endChallenge(false); window.__au587 = T.auto; T.auto = false; });   // v840 재는 6초 동안 두목 도전이 시작되면 처치가 그대로다 — 그동안만 자동 도전을 끈다
      const b0 = await page.evaluate(() => { const g = window.__s2.g; return { k: g.S.kills, gold: g.S.wallet.gold, x: g.S.hero.exp + g.S.hero.lv * 1e15 }; });
      await page.click('#b-saver'); await page.waitForTimeout(500);
      ok(await page.isVisible('#saver') && await page.evaluate(() => window.__s2.saverOn()), 'v587 위 절전 단추 → 바로 절전');
      await page.waitForTimeout(6000);
      const b1 = await page.evaluate(() => { const g = window.__s2.g; return { k: g.S.kills, gold: g.S.wallet.gold, x: g.S.hero.exp + g.S.hero.lv * 1e15, txt: document.querySelector('#saver span')?.textContent }; });
      ok(b1.k > b0.k && b1.gold > b0.gold && b1.x > b0.x && /처치 \+/.test(b1.txt || ''), 'v587 절전 중에도 처치 · 은자 · 경험치', JSON.stringify({ b0, b1 })); await page.evaluate(() => { window.__s2.g.stage().auto = window.__au587; });
      await page.evaluate(() => window.__s2.saverAutoTest(true));   // 진짜 손전화처럼(저절로 켜지기 살림) — 깨운 뒤 바로 다시 절전되던 고장(v586)
      await page.mouse.click(5, 200); await page.waitForTimeout(1800);
      ok(!(await page.isVisible('#saver')) && !(await page.evaluate(() => window.__s2.saverOn())), 'v587 누르면 돌아옴 · 다시 바로 절전되지 않음');
      await page.evaluate(() => window.__s2.saverAutoTest(false)); }
    // v628 처치 — 약해진 무리(여섯)에 넓은 무공(이 싸움에만 칸 하나 더 · 세이브 무공은 그대로) → 여섯이 날아가고 「일망타진 ×6」 외침 · 큰 처치 멈칫
    //   전직 0 → 5차로 바꾸면(그리기만) 손잡이가 그 차수를 알림 · 한꺼번에 40마리 → 주검은 30을 넘지 않음 · 콘솔 오류 0 · 칸 처치 수 · 기연은 되돌림
    { const a0 = await hold(), e0 = errs.length;
      const sv = await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); return { adv: g.S.hero.adv | 0, kills: T.kills, ksb: g.S.killsSinceBoss, fate: JSON.stringify(g.fate()), big: window.__s2.klBig() }; });
      const burst = (adv, n = 6, maxT = 6) => page.evaluate(([adv, n, maxT]) => {
        const g = window.__s2.g, F = g.ensureFight(), H = F.hero; g.S.hero.adv = adv;
        H.y = 0; H.vy = 0; H.plat = 0; H.drop = -1; H.target = -1; F.mobs.length = 0;
        for (let j = 0; j < n; j++) F.spawn('a', F.def.map.spots[j % F.def.map.spots.length]);
        F.mobs.forEach((m, i) => { m.x = H.x + (H.face || 1) * (240 + (i % 8) * 110); m.y = 0; m.plat = 0; m.hp = 1; });
        window.__klKit0 ??= H.kit; H.kit = [...(window.__klKit0 || []), { id: `${g.S.hero.job}_3`, kind: 'active', shape: 'circle', range: 1.4, maxT, hits: 1, coef: 900, cdMs: 9000, auto: true, crit: 0 }];
        // v645 넓은 무공 하나로만 잡게 — 평타 · 동료 · 다른 무공이 먼저 한 마리(체력 1)를 잡으면 그 무공으로 잡은 수가 다섯이라 「일망타진 ×5」 · 큰 처치 없음으로 걸렸다(4초 멈춤 · 끝에서 쿨은 되돌린다)
        H.cds = H.kit.map((_, j) => (j === H.kit.length - 1 ? 0 : F.t + 1e9)); H.gcd = 0; H.nextAtk = F.t + 4000; H.palCd = (H.pals || []).map(() => F.t + 4000); F.press({ slot: H.kit.length - 1 }); window.__s2.klStat(true);
      }, [adv, n, maxT]);
      // 셈(klStat)으로 본다 — 바쁜 기계에서 화면이 잠깐 멈춰도(주검은 1초 남짓 산다) 놓치지 않게
      const info = () => page.evaluate(() => ({ i: window.__s2.klInfo(), call: window.__s2.klLast(), live: window.__s2.klLive(), big: window.__s2.klBig(), st: window.__s2.klStat() }));
      await burst(0);
      // v653 외침은 보이게 맞는 때마다 다시 센다 — 먼저 「4연살」이 뜨고 나머지가 보이면 그 자리에서 「일망타진 ×6」으로 바뀐다(바쁜 기계에선 타이머가 늦어 중간 외침을 읽었다) → 끝 외침까지 기다림
      const want0 = (v) => v.i?.adv === 0 && v.i?.cls === 2 && v.st.launched >= 6 && v.st.calls > 0 && /^일망타진/.test(v.call || '');
      let k0 = await until(info, want0, 4000);
      // v659 그래도 가끔 다른 것이 먼저 잡아 「2연살」(cls 0)로 끝났다(전체 묶음에서 세 번 중 한 번 · 따로 돌리면 통과) → 한 번 더 터뜨려 본다
      for (let t = 0; t < 3 && !want0(k0); t++) { await page.waitForTimeout(1200); await burst(0); k0 = await until(info, want0, 5000); }   // v665 바쁜 기계에선 외침이 「4연살」에 머문 채 끝나기도(세 번까지)
      ok(k0.i?.adv === 0 && k0.i?.cls === 2 && k0.st.launched >= 6 && k0.st.calls > 0 && /^일망타진 ×([5-9]|\d\d)$/.test(k0.call) && k0.st.peak >= 6 && k0.st.peak <= 30, 'v628 처치 — 넓은 무공으로 여섯 → 날려보내기(2차 무공 몫) · 「일망타진 ×6」 외침 · 0차', JSON.stringify(k0));
      await page.waitForTimeout(1000);
      await page.evaluate(() => { window.__s2.g.S.hero.adv = 5; });   // 전직 차수를 먼저 올리고 전직 순간(느린 화면)이 끝난 뒤에 — 큰 처치 멈칫은 느린 화면과 겹치지 않는다
      await page.waitForTimeout(400); await until(() => page.evaluate(() => !document.querySelector('#au-skip, .jb-ban')), (v) => v, 6000); await page.waitForTimeout(800);
      const b5 = (await info()).big; await burst(5);
      const k5 = await until(info, (v) => v.i?.adv === 5 && v.st.launched >= 6 && v.st.calls > 0 && v.big > b5, 4000);
      ok(k5.i?.adv === 5 && k5.st.launched >= 6 && k5.st.calls > 0 && k5.big > b5 && k5.st.motes >= 6, 'v628 처치 — 5차로 바꾸면 손잡이가 5차 · 날려보내기 · 외침 · 큰 처치 멈칫 · 경험치 구슬', JSON.stringify(k5));
      await page.waitForTimeout(1000);
      await burst(5, 40, 40);   // 한 무공에 마흔
      const c1 = await until(info, (v) => v.st.launched >= 20 && /일망타진 ×\d\d/.test(v.call), 4000);
      ok(c1.st.peak <= 30 && c1.st.peak >= 25 && c1.live <= 30 && /일망타진 ×\d\d/.test(c1.call), 'v628 처치 — 한꺼번에 40마리여도 주검은 30을 넘지 않음', JSON.stringify({ peak: c1.st.peak, live: c1.live, call: c1.call }));
      await page.evaluate((sv) => { const g = window.__s2.g, T = g.stage(), H = g.ensureFight().hero; g.S.hero.adv = sv.adv; T.kills = sv.kills; g.S.killsSinceBoss = sv.ksb; Object.assign(g.fate(), JSON.parse(sv.fate)); if (window.__klKit0) { H.kit = window.__klKit0; H.cds = undefined; delete window.__klKit0; } }, sv);
      await page.waitForTimeout(1200);
      ok(errs.length === e0 && await page.evaluate(() => window.__s2.klLive() <= 30), 'v628 처치 — 콘솔 오류 없음', errs.slice(e0).join(' | '));
      await free(a0); }
    // v602 창 빈 자리 채우기 — 가로 화면이면 카드 둘이 좌우로 나뉜다(전엔 왼쪽에만 쌓임)
    { await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); });
      await page.click('.nb[data-tab="comp"]'); await page.waitForTimeout(500);
      const lay = await page.evaluate(() => ({ wide: document.documentElement.classList.contains('w640up') && document.body.classList.contains('land'), xs: [...document.querySelectorAll('#wb > .card')].map((k) => k.offsetLeft) }));   // 돌린 화면(세로 폰)에서도 맞게 배치 좌표로
      ok(!lay.wide || (lay.xs.length >= 2 && lay.xs[1] > lay.xs[0] + 50), 'v602 가로 화면 — 카드 둘이 좌우로', JSON.stringify(lay));
      const cg = await page.evaluate(() => ({ n: document.querySelectorAll('#wb .coll-tile').length, no: document.querySelectorAll('#wb .coll-tile.no').length, t: document.querySelector('#wb .coll-tile b')?.textContent, own: Object.keys(window.__s2.g.S.colls.weapon.own).length }));
      ok(cg.n === 20 && cg.no === 20 - cg.own && cg.t === '천뢰신검', 'v603 병기 모음 격자 — 스무 칸 · 없는 것은 흐리게 · 이름', JSON.stringify(cg));
      await page.click('#panel-close'); await page.waitForTimeout(200); }
    // ── v604~v610 새 기능 화면 시험 — 칸마다 손댄 것(지갑 · 기연 · 스탯 점수 · 상점 · 동행)은 되돌리고 창을 닫는다 ──
    // v604 기연 — 칩(#fc)은 찬 만큼 % · 차면 「고르기」 → 카드 셋 · 닫았다 열어도 같은 카드 · 고르면 받고 닫힘 · 남은 것이 있으면 다음 카드
    { const a0 = await hold(); const got = [];
      const sv = await page.evaluate(() => { const g = window.__s2.g, s = JSON.stringify(g.fate()); Object.assign(g.fate(), { g: Math.floor(g.fateState().need / 2), ready: 0, cards: null }); return s; });
      const chip = () => page.evaluate(() => { const g = window.__s2.g, f = g.fateState(), fc = document.getElementById('fc'); return { t: document.getElementById('fc-n').textContent, w: parseFloat(document.getElementById('fc-fill').style.width), pct: Math.floor((f.g / f.need) * 100), ready: f.ready, on: fc.classList.contains('ready'), vis: fc.offsetHeight > 0 && getComputedStyle(fc).display !== 'none', modal: !document.getElementById('modal').classList.contains('hidden'), cards: [...document.querySelectorAll('#modal .fate-card')].map((b) => b.textContent), left: document.querySelector('#modal .fate-left')?.textContent || '', st: (f.cards || []).map((c) => c.k), n: g.fate().n }; });
      const c0 = await until(chip, (v) => v.vis && !v.on && v.t === `${v.pct}%`);
      ok(c0.vis && !c0.on && c0.t === `${c0.pct}%` && c0.pct >= 50 && c0.pct < 100 && Math.abs(c0.w - c0.pct) <= 1, 'v604 기연 칩 — 찬 만큼 %(막대도)', JSON.stringify({ t: c0.t, w: c0.w }));
      await page.evaluate(() => { const g = window.__s2.g; g.fateKill(g.fateState().need); });
      const c1 = await until(chip, (v) => v.on && v.t === '고르기');
      ok(c1.on && c1.t === '고르기' && c1.ready === 1 && c1.w === 100, 'v604 기연이 차면 칩이 「고르기」', JSON.stringify({ t: c1.t, ready: c1.ready }));
      await page.click('#fc'); await page.waitForSelector('#modal:not(.hidden) .fate-card');
      const c2 = await chip();
      ok(c2.cards.length === 3 && c2.st.length === 3 && new Set(c2.st).size === 3 && c2.left === '' && c2.cards.every((t) => /[+×]/.test(t)), 'v604 칩을 누르면 카드 셋(서로 다른 것 · 양이 적힘)', c2.cards.join(' | '));
      await page.waitForTimeout(400); await page.mouse.click(4, 4);   // 고르지 않고 바깥을 눌러 닫기
      const c3 = await until(chip, (v) => !v.modal);
      await page.click('#fc'); await page.waitForSelector('#modal:not(.hidden) .fate-card');
      const c4 = await chip();
      ok(!c3.modal && c3.ready === 1 && c3.on && c4.cards.join('|') === c2.cards.join('|'), 'v604 닫았다 다시 열어도 같은 카드(다시 굴리지 않음)', c4.cards.join(' | '));
      // v6xx 기연 카드 — 뒷면(緣)으로 깔리고 뒤집힘 · 앞면 그림이 뜬다 · 깔리는 중에 누르면 고르지 않고 바로 앞면
      { const fv = () => page.evaluate(() => { const r = document.querySelector('#modal .fate-row'); return { deal: r.classList.contains('fate-deal'), up: r.classList.contains('fate-up'), backs: r.querySelectorAll('.fate-back em').length, imgs: [...r.querySelectorAll('.fate-ic img')].map((im) => im.complete && im.naturalWidth > 0), tiers: [...r.querySelectorAll('.fate-card')].map((b) => [...b.classList].find((c) => /^fate-t[cbp]$/.test(c))), ready: window.__s2.g.fateState().ready, modal: !document.getElementById('modal').classList.contains('hidden') }; });
        const f0 = await fv();
        await page.evaluate(() => { const b = document.querySelectorAll('#modal .fate-card')[1]; b.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); b.click(); });   // 깔리는 중(0.9초 안)에 바로 — 손가락 탭과 같은 순서
        const f1 = await fv();
        ok(f0.deal && !f0.up && f0.backs === 3 && f1.up && !f1.deal && f1.ready === 1 && f1.modal, 'v6xx 기연 카드 — 뒷면으로 깔림 · 깔리는 중에 누르면 고르지 않고 앞면으로', JSON.stringify({ f0: [f0.deal, f0.up, f0.backs], f1: [f1.up, f1.ready, f1.modal] }));
        const f2 = await until(fv, (v) => v.imgs.length === 3 && v.imgs.every(Boolean));
        ok(f2.imgs.length === 3 && f2.imgs.every(Boolean) && f2.tiers.every(Boolean), 'v6xx 기연 카드 앞면 그림 셋이 뜬다 · 등급 테두리', JSON.stringify({ imgs: f2.imgs, tiers: f2.tiers })); }
      // 고르기 — 경험치가 아닌 카드(지갑으로 바로 셀 수 있는 것)
      const pick = async () => {
        const p = await page.evaluate(() => { const g = window.__s2.g, cs = g.fateState().cards, i = cs.findIndex((c) => c.k !== 'exp'); return { i, k: cs[i].k, n: cs[i].n, w: g.S.wallet[cs[i].k] || 0 }; });
        await page.waitForSelector('#modal .fate-row.fate-up'); await page.click(`#modal .fate-card >> nth=${p.i}`);
        return { ...p, toast: await until(() => page.evaluate(() => [...document.querySelectorAll('#toast .toast')].map((x) => x.textContent).filter((x) => x.startsWith('기연 — ')).pop() || ''), (v) => !!v, 2000), w1: await page.evaluate((k) => window.__s2.g.S.wallet[k] || 0, p.k) };
      };
      const p1 = await pick(); got.push(p1);
      const c5 = await until(chip, (v) => !v.modal && !v.on);
      ok(p1.w1 - p1.w >= p1.n && (p1.k === 'gold' || p1.w1 - p1.w === p1.n) && !c5.modal && c5.ready === 0 && !c5.on && /^\d+%$/.test(c5.t) && c5.n === c4.n + 1 && !!p1.toast, 'v604 카드를 고르면 그만큼 받고 창이 닫힌다 · 칩은 다시 %', `${p1.k} +${p1.n} · ${p1.toast}`);
      // 둘이 쌓였으면 — 「고르기 2」 · 창에 「남은 기연 1번」 · 하나 고르면 다음 카드가 바로
      await page.evaluate(() => { Object.assign(window.__s2.g.fate(), { ready: 2, cards: null }); });
      const c6 = await until(chip, (v) => v.t === '고르기 2');
      await page.click('#fc'); await page.waitForSelector('#modal:not(.hidden) .fate-left');
      const c7 = await chip();
      const p2 = await pick(); got.push(p2);
      const c8 = await until(chip, (v) => v.modal && v.ready === 1 && v.cards.length === 3 && v.left === '' && v.st.length === 3);
      ok(c6.t === '고르기 2' && /남은 기연 1번/.test(c7.left) && c8.modal && c8.ready === 1 && c8.cards.length === 3 && c8.left === '' && p2.w1 - p2.w >= p2.n, 'v604 둘이 쌓이면 「고르기 2」 · 하나 고르면 다음 카드 창', `${c6.t} · ${c7.left} → ${c8.cards.join(' | ')}`);
      const p3 = await pick(); got.push(p3);
      const c9 = await until(chip, (v) => !v.modal && v.ready === 0);
      ok(!c9.modal && c9.ready === 0 && !c9.on && p3.w1 - p3.w >= p3.n, 'v604 마지막 것을 고르면 닫히고 칩은 %로', c9.t);
      await page.evaluate(([s, G]) => { const g = window.__s2.g, W = g.S.wallet; g.S.fate = JSON.parse(s); for (const x of G) W[x.k] = Math.max(0, (W[x.k] || 0) - x.n); }, [sv, got.map((x) => ({ k: x.k, n: x.n }))]);
      await free(a0); }
    // v604 스탯 배분 — 캐릭터 → 스탯: 남은 점수 = 레벨 − 1 · 「+1」 한 점 · 「고르게 찍기」 전부 · 「되돌리기」 처음으로
    { const a0 = await hold();
      const sv = await page.evaluate(() => { const g = window.__s2.g, s = JSON.stringify(g.hero.spState()); g.statReset(); g.dirtyStats = true; return s; });
      await page.click('#mb .nb[data-tab="char"]'); await page.waitForSelector('#wb .card:has-text("스탯 배분")');
      const SC = '#wb .card:has-text("스탯 배분")', rowOf = (n) => `${SC} .row:has(.name:text-is("${n}"))`;
      const st = () => page.evaluate(() => { const g = window.__s2.g, c = [...document.querySelectorAll('#wb .card')].find((x) => /스탯 배분/.test(x.querySelector('h3')?.textContent || '')), rows = [...(c?.querySelectorAll('.row') || [])], row = (n) => rows.find((r) => r.querySelector('.name')?.textContent === n), btn = (n, i = 0) => row(n)?.querySelectorAll('.btn')[i];
        return { free: +(/남은 점수 (\d+)/.exec(c?.querySelector('h3')?.textContent || '') || [])[1], lv: g.S.hero.lv, pts: g.statPts(), used: g.hero.spUsed(), atk: row('공격')?.querySelector('.desc')?.textContent || '', sum: ['공격', '체력', '방어', '치명 확률'].reduce((a, n) => a + (+(/^(\d+)\//.exec(row(n)?.querySelector('.desc')?.textContent || '') || [])[1] || 0), 0), rows: rows.length, plusOff: !!btn('공격')?.disabled, autoOff: !!btn('고르게 찍기')?.disabled, backOff: !!btn('되돌리기')?.disabled }; });
      const sync = (v) => v.free === v.pts && v.pts + v.used === Math.min(160, v.lv - 1);   // 화면 = 엔진(시험 중에 레벨이 올라도)
      const s0 = await until(st, (v) => sync(v) && v.used === 0);
      ok(sync(s0) && s0.used === 0 && s0.free === s0.lv - 1 && s0.free >= 30 && s0.rows === 6 && /^0\/40점 · \+0\.00%/.test(s0.atk) && !s0.plusOff && !s0.autoOff && s0.backOff, 'v604 스탯 배분 — 남은 점수 = 레벨 − 1 · 찍은 것이 없으면 되돌리기 잠김', `Lv ${s0.lv} · 남은 ${s0.free}`);
      await page.click(`${rowOf('공격')} .btn:text-is("+1")`);
      const s1 = await until(st, (v) => sync(v) && v.used === 1);
      ok(sync(s1) && s1.used === 1 && s1.free === s1.lv - 2 && /^1\/40점 · \+0\.10%/.test(s1.atk) && !s1.backOff, 'v604 「+1」 → 한 점 쓰고 공격 +0.10%', s1.atk);
      await page.click(`${rowOf('고르게 찍기')} .btn`);
      const s2 = await until(st, (v) => sync(v) && v.free === 0);
      ok(sync(s2) && s2.free === 0 && s2.used === s2.lv - 1 && s2.sum === s2.used && s2.autoOff && !s2.backOff, 'v604 「고르게 찍기」 → 남은 점수 0 · 네 스탯 합 = 레벨 − 1', `합 ${s2.sum} · ${s2.atk}`);
      await page.click(`${rowOf('되돌리기')} .btn`);
      const s3 = await until(st, (v) => sync(v) && v.used === 0);
      ok(sync(s3) && s3.used === 0 && s3.free === s3.lv - 1 && s3.sum === 0 && /^0\/40점 · \+0\.00%/.test(s3.atk) && s3.backOff && !s3.autoOff, 'v604 「되돌리기」 → 모두 돌려받음', `남은 ${s3.free}`);
      await page.evaluate((s) => { const g = window.__s2.g; Object.assign(g.hero.spState(), JSON.parse(s)); g.dirtyStats = true; }, sv);
      await page.click('#panel-close'); await free(a0); }
    // v6xx 캐릭터 화면 — 스탯(st-: 전투력 띠 · 능력치 네 칸 그림 · 최종 피해 네 칸과 출처 · 작은 모습은 창을 닫으면 멈춤) · 기록(rc-: 묶음 · 그림 칸 · 시작한 날) · 마스터리(ma-: 단마다 노드 · 선 · 「배우기」 → 익힘)
    { const a0 = await hold();
      const pics = (sel) => page.evaluate(async (s) => { const ims = [...document.querySelectorAll(s)], t = Date.now(); while (ims.some((i) => !i.complete) && Date.now() - t < 3000) await new Promise((r) => setTimeout(r, 50)); return { n: ims.length, up: ims.filter((i) => i.complete && i.naturalWidth > 0).length }; }, sel);
      const over = () => page.evaluate(() => { const pb = document.getElementById('panel-body'); return pb.scrollWidth - pb.clientWidth; });
      await page.click('#mb .nb[data-tab="char"]'); await sub('스탯'); await page.waitForSelector('#wb .st-hero canvas');
      const s0 = await page.evaluate(() => ({ heads: [...document.querySelectorAll('#wb .card h3')].map((h) => h.firstChild.textContent.trim()), pw: document.querySelector('#wb .st-pw b')?.textContent || '', split: [...document.querySelectorAll('#wb .st-split span')].map((x) => x.textContent), hunt: document.querySelector('#wb .st-split b')?.textContent || '',
        tiles: [...document.querySelectorAll('#wb .st-tiles:not(.st-fin) .st-t')].map((t) => t.dataset.k).join(), fin: [...document.querySelectorAll('#wb .st-fin .st-f')].map((t) => t.dataset.k).join(), why: [...document.querySelectorAll('#wb .st-fin .st-w')].map((x) => x.textContent) }));
      const sp = await pics('#wb .st-ic img');
      ok(['전투력', '능력치', '최종 피해', '스탯 배분'].every((h) => s0.heads.includes(h)) && !!s0.pw && s0.pw.startsWith(s0.hunt) && s0.split.join() === '사냥,대결', 'v6xx 스탯 — 전투력 띠(큰 수 = 사냥 · 대결) · 능력치 · 최종 피해 · 스탯 배분 카드', `${s0.pw} · ${s0.heads.join('/')}`);
      ok(s0.tiles === 'atk,hp,def,crit' && sp.n === 4 && sp.up === 4 && s0.fin === 'final1,final2,final3,final4' && s0.why.length === 4 && /마스터리/.test(s0.why[0]) && /영물/.test(s0.why[1]) && /강호행/.test(s0.why[2]) && /동료/.test(s0.why[3]) && (await over()) <= 1, 'v6xx 스탯 — 능력치 네 칸 그림이 뜬다 · 최종 피해 ①~④ 칸마다 출처 한 줄 · 넘침 없음', `${sp.up}/${sp.n} · ${s0.why.join(' | ')}`);
      const cvN = () => page.evaluate(() => +(document.querySelector('.st-cv')?.dataset.n || 0));
      const n1 = await until(cvN, (v) => v >= 2);
      await page.click('#panel-close'); await page.waitForTimeout(250);
      const n2 = await cvN(); await page.waitForTimeout(600); const n3 = await cvN();
      ok(n1 >= 2 && n2 === n3, 'v6xx 스탯 — 작은 모습이 그려지고 창을 닫으면 멈춤', `${n1} → 닫음 ${n2}/${n3}`);
      // 기록 — 묶음 넷 · 열여덟 칸(그림) · 시작한 날
      await page.click('#mb .nb[data-tab="char"]'); await sub('기록'); await page.waitForSelector('#wb .rc-t');
      const r0 = await page.evaluate(() => { const c = window.__s2.g.S.created, d = new Date(c); return { cards: [...document.querySelectorAll('#wb .rc-card h3')].map((h) => h.firstChild.textContent.trim()).join('/'), tiles: document.querySelectorAll('#wb .rc-t').length, big: [...document.querySelectorAll('#wb .rc-t b')].filter((b) => b.textContent.trim()).length, since: document.querySelector('#wb .rc-since')?.textContent || '', day: `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} 시작` }; });
      const rp = await pics('#wb .rc-ic img');
      ok(r0.cards === '무인 기록/전투/뽑기 · 강화/모음' && r0.tiles === 18 && r0.big === 18 && rp.n === 18 && rp.up === 18 && (await over()) <= 1, 'v6xx 기록 — 묶음 넷 · 칸 열여덟(그림 · 큰 숫자) · 넘침 없음', `${r0.cards} · 그림 ${rp.up}/${rp.n}`);
      ok(r0.since.startsWith(r0.day) && /· \d+일째$/.test(r0.since), 'v6xx 기록 — 세이브를 시작한 날 · 며칠째', r0.since);
      // 마스터리 — 노드 = 표 · 단 머리 · 「먼저」 선 · 배울 수 있는 노드 「배우기」 → 익힘(✓) · 다음 노드로 가는 선이 금빛
      await sub('마스터리'); await page.waitForSelector('#wb .ma-node');
      const sv = await page.evaluate(() => { const g = window.__s2.g, H = g.S.hero, s = JSON.stringify({ done: H.mastery.done, lv: H.lv, gold: g.S.wallet.gold || 0 }); H.mastery.done = []; H.lv = Math.max(H.lv, 30); g.S.wallet.gold = Math.max(g.S.wallet.gold || 0, 1e7); document.querySelector('#panel-body .subtabs button.on').click(); return s; });
      const mz = () => page.evaluate(async () => { const u = (p) => new URL(p, location.href).href, { MASTERY } = await import(u('js/s2/tables/skills.js')), q = (s) => [...document.querySelectorAll(s)];
        return { nodes: q('#wb .ma-node').length, want: MASTERY.length, heads: q('#wb .ma-dh').length, deep: Math.max(...MASTERY.map((m) => m.depth)), links: q('#wb .ma-node.ma-link').length, needs: MASTERY.filter((m) => m.need).length, can: q('#wb .ma-node.ma-can').map((n) => n.dataset.id), canBtn: q('#wb .ma-node.ma-can .ma-btn').map((b) => b.textContent),
          lock: q('#wb .ma-node.ma-lock em').map((e) => e.textContent), done: q('#wb .ma-node.ma-done').map((n) => n.dataset.id), on: q('#wb .ma-node.ma-on').map((n) => n.dataset.id), eng: window.__s2.g.S.hero.mastery.done.slice(), lv: window.__s2.g.S.hero.lv }; });
      const m0 = await until(mz, (v) => v.done.length === 0 && v.can.length > 0);
      const mp = await pics('#wb .ma-ic img');
      ok(m0.nodes === m0.want && m0.heads === m0.deep && m0.links === m0.needs && m0.done.length === 0 && m0.can.length >= 1 && m0.canBtn.every((t) => t === '배우기') && m0.lock.length === m0.want - m0.can.length && m0.lock.every((t) => /^Lv \d+부터 · 지금 Lv \d+$|먼저$/.test(t)) && mp.up === mp.n && mp.n === m0.want && (await over()) <= 1,
        'v6xx 마스터리 — 노드 = 표 · 단 머리 · 「먼저」 선 · 배울 수 있는 것만 「배우기」 · 잠김은 Lv n부터 · 지금 Lv m', `노드 ${m0.nodes} · 선 ${m0.links} · 배울 ${m0.can.join()} · ${m0.lock[m0.lock.length - 1]}`);
      const id = m0.can[0];
      await page.click(`#wb .ma-node[data-id="${id}"] .ma-btn`);
      const m1 = await until(mz, (v) => v.done.includes(id));
      const kid = await page.evaluate(async (x) => { const { MASTERY } = await import(new URL('js/s2/tables/skills.js', location.href).href); return MASTERY.find((m) => m.need === x)?.id || ''; }, id);
      ok(m1.done.includes(id) && m1.eng.includes(id) && !m1.can.includes(id) && (!kid || m1.on.includes(kid)) && /✓/.test(await page.textContent(`#wb .ma-node[data-id="${id}"]`)), 'v6xx 마스터리 — 「배우기」 → 그 노드 익힘(✓) · 다음 노드로 가는 선이 켜짐', `${id} → ${kid} · ${m1.on.join()}`);
      await page.evaluate((s) => { const g = window.__s2.g, H = g.S.hero, o = JSON.parse(s); H.mastery.done = o.done; H.lv = o.lv; g.S.wallet.gold = o.gold; g.dirtyStats = true; }, sv);
      await page.click('#panel-close'); await free(a0); }
    // v604 장비 뽑기 화면 — 등급 확률 칩(합 100%) · 천장 막대 · 뽑기 칸 셋 / 가방 → 뽑기 조각 45개 「바꾸기」 → 뽑기권 2장 · 5개 남음
    { const a0 = await hold();
      await page.click('#mb .nb[data-tab="bag"]'); await sub('뽑기'); await page.waitForSelector('#wb .gch-tile');
      const gc = await until(() => page.evaluate(() => { const g = window.__s2.g, q = (s) => [...document.querySelectorAll(s)];
        return { odds: q('#wb .gch-odds span').map((x) => x.textContent), sum: q('#wb .gch-odds span').reduce((a, x) => a + parseFloat((/([\d.]+)%/.exec(x.textContent) || [])[1] || 0), 0), pity: document.querySelector('#wb .gch-pl b')?.textContent || '', want: g.S.gacha.pity || 0, bar: parseFloat(document.querySelector('#wb .gch-pity .achbar i')?.style.width || '-1'), sure: document.querySelector('#wb .gch-pl small')?.textContent || '',
          tiles: q('#wb .gch-tile .name').map((x) => x.textContent), main: q('#wb .gch-tile.main .name').map((x) => x.textContent).join(), btns: q('#wb .gch-tile .btn').filter((x) => !x.disabled && x.textContent === '뽑기').length, head: document.querySelector('#wb .gch-hero h3')?.textContent || '', lv: g.S.gacha.lv, imgs: q('#wb .gch-show img').map((i) => i.complete && i.naturalWidth > 0) }; }), (v) => v.imgs.length === 5 && v.imgs.every(Boolean));
      const pm = /^(\d+) \/ (\d+)$/.exec(gc.pity) || [];
      ok(gc.odds.length >= 2 && gc.odds.every((t) => /^\S+[\d.]+%$/.test(t)) && Math.abs(gc.sum - 100) < 0.3, 'v604 장비 뽑기 — 등급 확률 칩(합 100%)', `${gc.odds.join(' ')} = ${gc.sum.toFixed(1)}`);
      ok(+pm[1] === gc.want && +pm[2] > 0 && Math.abs(gc.bar - Math.min(100, (gc.want / +pm[2]) * 100)) < 0.01 && /품 이상 확정/.test(gc.sure), 'v604 장비 뽑기 — 천장 막대(지금 / 끝 · 확정 등급)', `${gc.pity} · ${gc.bar}% · ${gc.sure}`);
      ok(gc.tiles.join() === '1번 뽑기,10번 뽑기,30번 뽑기' && gc.main === '10번 뽑기' && gc.btns === 3 && gc.head.includes(`장비 뽑기 Lv ${gc.lv}`) && gc.imgs.length === 5 && gc.imgs.every(Boolean), 'v604 장비 뽑기 — 뽑기 칸 셋(가운데 10번) · 위 장비 그림 다섯', gc.head);
      const w0 = await page.evaluate(() => { const W = window.__s2.g.S.wallet, o = { sh: W['item:shard'] || 0, tk: W['ticket:gear'] || 0 }; W['item:shard'] = 45; return o; });
      await sub('가방'); const SR = '#wb .row:has(.name:has-text("뽑기 조각"))';
      const sh = () => page.evaluate(() => { const W = window.__s2.g.S.wallet, r = [...document.querySelectorAll('#wb .row')].find((x) => /^뽑기 조각/.test(x.querySelector('.name')?.textContent || '')); return { name: r?.querySelector('.name')?.textContent || '', off: !!r?.querySelector('.btn')?.disabled, sh: W['item:shard'] || 0, tk: W['ticket:gear'] || 0 }; });
      const h0 = await until(sh, (v) => v.name === '뽑기 조각 45개');
      await page.click(`${SR} .btn:text-is("뽑기권으로")`);
      const h1 = await until(sh, (v) => v.name === '뽑기 조각 5개');
      ok(h0.name === '뽑기 조각 45개' && !h0.off && h1.name === '뽑기 조각 5개' && h1.sh === 5 && h1.tk - w0.tk === 2 && h1.off, 'v604 뽑기 조각 45개 「뽑기권으로」 → 뽑기권 +2 · 5개 남음(단추 잠김)', `${h0.name} → ${h1.name} · 뽑기권 ${w0.tk} → ${h1.tk}`);
      await page.evaluate((w) => { const W = window.__s2.g.S.wallet; W['item:shard'] = w.sh; W['ticket:gear'] = w.tk; }, w0);
      await page.click('#panel-close'); await free(a0); }
    // v604 상점 — 임무 → 상점: 덤은 하루 한 번 · 사면 은자가 줄고 남은 수가 줄어든다 · 덤을 받으면 임무 빨간 점이 꺼진다
    { const a0 = await hold();
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { wallet: JSON.stringify(g.S.wallet), shop: JSON.stringify(g.S.shop || null), guide: JSON.stringify(g.S.q.guide) };
        g.S.shop = null; g.S.wallet.gold = 1e12;
        // 임무 빨간 점의 다른 까닭(하루 상자 · 길잡이 받기 · 업적 받기)은 잠깐 꺼 둔다 — 덤 하나만 남게
        const tc = g.todayChest.bind(g); g.todayChest = () => ({ ...tc(), can: false }); g.books.ach.claimable = () => []; g.bountyCan = () => 0;   // 현상수배도 g.mailCan = () => 0; g.festCan = () => 0; g.mxCan = () => 0; g.books.daily.claimable = () => []; g.books.weekly.claimable = () => []; g.canAttend = () => false; g.passCan = () => 0;   // v637 우편 · 축제 · 요괴록 · 임무 점도
        const G = g.S.q.guide; for (const k of Object.keys(G)) { G[k].done = true; G[k].got = true; } for (let i = 1; i <= 40; i++) G[`g${i}`] = { p: 99, done: true, got: true }; });
      await page.click('.nb[data-tab="town"]'); await sub('상점'); await page.waitForSelector('#wb .row:has(.name:text-is("오늘의 덤"))');
      const shop = () => page.evaluate(() => { const g = window.__s2.g, W = g.S.wallet, rows = [...document.querySelectorAll('#wb > [data-sk="shop:0"] .row')], row = (n) => rows.find((r) => r.querySelector('.name')?.textContent === n), d = (n) => row(n)?.querySelector('.desc')?.textContent || '', b = (n, i = 0) => row(n)?.querySelectorAll('.btn')[i];
        return { rows: rows.length, list: g.shopState().length, free: d('오늘의 덤'), freeOff: !!b('오늘의 덤')?.disabled, can: g.shopFreeCan(), dot: document.querySelector('.nb[data-tab="town"]').classList.contains('dot-on'), dot2: !!document.querySelector('#ptabs button[data-tab="town"]')?.classList.contains('dot-on'), tk: W['ticket:gear'] || 0, gold: W.gold, stone: W['item:stone'] || 0, st: d('강화석 꾸러미'), stOff: !!b('강화석 꾸러미')?.disabled, allOff: !!b('강화석 꾸러미', 1)?.disabled, cost: g.shopState().find((x) => x.id === 'stone').cost, bought: g.shopSt().bought.stone || 0, head: document.querySelector('#wb .card h3')?.textContent || '' }; });
      const f0 = await until(shop, (v) => v.dot && !v.freeOff);
      ok(f0.rows === f0.list && f0.rows === 9 && /하루 한 번/.test(f0.free) && !f0.freeOff && f0.can && /오늘의 상점/.test(f0.head), 'v604 상점 — 물건 아홉 줄(v656 만렙 주문서 잠김 포함) · 맨 위는 덤(받기)', f0.free);
      ok(f0.dot && f0.dot2, 'v604 덤을 받을 수 있으면 임무에 빨간 점(아래 단추 · 창 머리)');
      await page.click('#wb .row:has(.name:text-is("오늘의 덤")) .btn');
      const f1 = await until(shop, (v) => v.freeOff && !v.dot);
      ok(f1.freeOff && !f1.can && /오늘은 받았어요/.test(f1.free) && f1.tk - f0.tk === 1 && await page.evaluate(() => window.__s2.g.shopBuy('free') === null), 'v604 덤 받기 — 뽑기권 1장 · 하루 한 번(다시는 못 받음)', f1.free);
      { const ds = await page.evaluate(() => [...document.querySelectorAll('#panel-body .seg.wide button.dot-on')].map((x) => x.textContent));   // v637 점이 칸마다 — 덤을 받으면 「상점」 칸 점이 꺼지고, 임무 창 점은 다른 칸(축제 등) 때문에만 남는다
        ok(!ds.includes('상점') && (!f1.dot || ds.length > 0), 'v604 덤을 받으면 상점 칸 빨간 점이 꺼진다(임무 창 점은 다른 칸 몫만)', JSON.stringify(ds)); }
      const lim = +(/남은 (\d+)\/(\d+)/.exec(f1.st) || [])[2];
      await page.click('#wb .row:has(.name:text-is("강화석 꾸러미")) .btn:text-is("사기")');
      const b1 = await until(shop, (v) => v.bought === 1 && v.st.includes(`남은 ${lim - 1}/${lim}`));
      ok(lim === 3 && f1.st.includes(`남은 ${lim}/${lim}`) && b1.bought === 1 && b1.st.includes(`남은 ${lim - 1}/${lim}`) && b1.stone - f1.stone === 20 && f1.gold - b1.gold > b1.cost * 0.8 && f1.gold - b1.gold <= b1.cost && b1.cost > 0, 'v604 사기 — 은자가 값만큼 줄고 남은 수가 하나 줄어든다', `${f1.st} → ${b1.st} · 은자 −${Math.round(f1.gold - b1.gold)}(값 ${b1.cost})`);
      await page.click('#wb .row:has(.name:text-is("강화석 꾸러미")) .btn:text-is("모두")');
      const b2 = await until(shop, (v) => v.bought === lim);
      ok(b2.bought === lim && /오늘은 다 샀어요 · 남은 0\/3/.test(b2.st) && b2.stOff && b2.allOff && b2.stone - f1.stone === 20 * lim, 'v604 「모두」 — 남은 것을 다 사면 단추가 잠긴다', b2.st);
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet; delete g.todayChest; delete g.books.ach.claimable; delete g.bountyCan; g.S.q.guide = JSON.parse(T.guide); g.S.shop = JSON.parse(T.shop) || undefined;
        for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); delete window.__t; });
      await page.click('#panel-close'); await free(a0); }
    // 상점 진열대(sh-) — 물건 카드 일곱(그림 · 값 · 남은 수 점) · 덤 띠 · 머리의 자정까지 시계(1초마다) · 「모두」 → 품절 도장 · 은자가 모자라면 값이 붉게 · 가로 넘침 없음
    { const a0 = await hold();
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { wallet: JSON.stringify(g.S.wallet), shop: JSON.stringify(g.S.shop || null) }; g.S.shop = null; g.S.wallet.gold = 1e12; });
      await page.click('.nb[data-tab="town"]'); await sub('상점'); await page.waitForSelector('#wb .sh-grid .row.sh-card');
      const sh = () => page.evaluate(() => { const PB = document.getElementById('panel-body'), card = (n) => [...document.querySelectorAll('#wb .sh-card')].find((r) => r.querySelector('.name')?.textContent === n);
        const st = card('강화석 꾸러미'), gr = card('장비 뽑기권'), pr = gr?.querySelector('.sh-price');
        return { cards: document.querySelectorAll('#wb > [data-sk="shop:0"] .sh-grid .row.sh-card').length, pics: document.querySelectorAll('#wb > [data-sk="shop:0"] .sh-card .ico.pic img').length, free: !!document.querySelector('#wb .row.sh-free .ico.pic'), clock: document.querySelector('#sh-clock')?.textContent || '',
          pips: st?.querySelectorAll('.sh-pips b.on').length ?? -1, stamp: st?.querySelector('.sh-stamp')?.textContent || '', out: !!st?.classList.contains('sh-out'), short: !!pr?.classList.contains('sh-short'), col: pr ? getComputedStyle(pr).color : '', sw: PB.scrollWidth - PB.clientWidth }; });
      const s0 = await sh();
      ok(s0.cards === 8 && s0.pics === 8 && s0.free && s0.pips === 3 && !s0.stamp && !s0.short && /^\d\d:\d\d:\d\d 남음$/.test(s0.clock) && s0.sw <= 1, `상점 진열대 — 카드 여덟(v656) · 그림 · 점 3 · 자정까지 시계 · 넘침 없음 @${W}`, `${s0.clock} sw ${s0.sw}`);
      const s1 = await until(sh, (v) => v.clock !== s0.clock, 2500);
      ok(s1.clock !== s0.clock, '상점 시계 — 1초마다 줄어든다', `${s0.clock} → ${s1.clock}`);
      await page.click('#wb .row:has(.name:text-is("강화석 꾸러미")) .btn:text-is("모두")');
      const s2 = await until(sh, (v) => v.out);
      ok(s2.out && s2.stamp === '품절' && s2.pips === 0, '「모두」 → 카드에 품절 도장 · 점이 다 꺼진다', s2.stamp);
      await page.evaluate(() => { window.__s2.g.S.wallet.gold = 1; }); await sub('패스'); await sub('상점');
      const s3 = await until(sh, (v) => v.short);
      const [rr, gg] = (/rgba?\((\d+), (\d+)/.exec(s3.col) || []).slice(1).map(Number);
      ok(s3.short && rr > 180 && gg < 140 && s3.out, '은자가 모자라면 값이 붉게(품절은 그대로)', s3.col);
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet; g.S.shop = JSON.parse(T.shop) || undefined; for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); delete window.__t; });
      await page.click('#panel-close');
      const ck = await page.evaluate(() => new Promise((r) => { const t0 = document.querySelector('#sh-clock')?.textContent ?? ''; setTimeout(() => r([t0, document.querySelector('#sh-clock')?.textContent ?? '']), 1600); }));
      ok(ck[0] === ck[1], '창을 닫으면 상점 시계도 멈춘다(더 고치지 않음)', ck.join(' → '));
      await free(a0); }
    // v635 교환소(ex-) — 임무 → 교환소: 재화 알약 셋(그림 · 가진 수) · 버는 곳 줄(가기) · 물건 카드(그림 · 재화 값 · 이번 주 점) · 바꾸면 재화가 줄고 뽑기권이 는다 · 모자라면 값이 붉게 · 문파 없으면 공적 안내 · 넘침 없음
    { const a0 = await hold();
      console.log('— v635 교환소');
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { wallet: JSON.stringify(g.S.wallet), ex: JSON.stringify(g.S.ex || null), gid: g.S.guildId || null }; g.S.ex = null; g.S.guildId = null; Object.assign(g.S.wallet, { 'coin:fame': 100, 'coin:merit': 0, 'coin:blood': 0 }); });
      await page.click('.nb[data-tab="town"]'); await sub('교환소'); await page.waitForSelector('#wb .ex-grid .row.sh-card');
      const ex = () => page.evaluate(() => { const g = window.__s2.g, W = g.S.wallet, PB = document.getElementById('panel-body'), seg = [...document.querySelectorAll('#wb .ex-seg button')], cards = [...document.querySelectorAll('#wb .ex-grid .row.sh-card')], card = (n) => cards.find((r) => r.querySelector('.name')?.textContent === n);
        const gr = card('장비 뽑기권'), earn = [...document.querySelectorAll('#wb .row')].find((r) => /버는 곳$/.test(r.querySelector('.name')?.textContent || ''));
        return { seg: seg.map((b) => b.textContent.trim()), on: document.querySelector('#wb .ex-seg button.on')?.dataset.cur || '', segImg: seg.filter((b) => { const i = b.querySelector('img'); return i && i.complete && i.naturalWidth > 0; }).length,
          n: cards.length, pics: cards.filter((r) => r.querySelector('.ico.pic img')).length, gr: gr?.querySelector('.desc')?.textContent || '', grOff: !!gr?.querySelector('.btn')?.disabled, priceImg: !!cards[0]?.querySelector('.sh-price img'),
          short: cards.filter((r) => r.querySelector('.sh-price.sh-short')).length, earn: earn?.querySelector('.desc')?.textContent || '', earnName: earn?.querySelector('.name')?.textContent || '', clock: document.querySelector('#ex-clock')?.textContent || '',
          fame: W['coin:fame'] || 0, tk: W['ticket:gear'] || 0, key: PB.dataset.key, sw: PB.scrollWidth - PB.clientWidth, txt: (/undefined|NaN|null|\[object Object\]/.exec(document.getElementById('wb').textContent) || [''])[0] }; });
      const e0 = await until(ex, (v) => v.segImg === 3);
      ok(e0.seg.length === 3 && /^명성 100$/.test(e0.seg[0]) && /^공적 0$/.test(e0.seg[1]) && /^혈전패 0$/.test(e0.seg[2]) && e0.on === 'fame' && e0.segImg === 3, `v635 교환소 — 재화 알약 셋(그림 · 가진 수) · 처음은 명성 @${W}`, e0.seg.join(' / '));
      ok(e0.n === 4 && e0.pics === 4 && e0.priceImg && /명성 40/.test(e0.gr) && /이번 주 5\/5/.test(e0.gr) && /^\d+일 \d+시간 남음$|^\d+시간 \d+분 남음$/.test(e0.clock) && e0.sw <= 1 && !e0.txt, 'v635 명성 진열대 — 카드 넷(그림 · 명성 값 · 이번 주 점) · 월요일까지 시계 · 넘침 없음', `${e0.gr} · ${e0.clock} · sw ${e0.sw}`);
      ok(e0.earnName === '명성 버는 곳' && /대결 이기면 12 · 지면 5/.test(e0.earn), 'v635 버는 곳 줄 — 대결 이기면 12 · 지면 5', e0.earn);
      await page.click('#wb .ex-grid .row:has(.name:text-is("장비 뽑기권")) .btn:text-is("바꾸기")');
      const e1 = await until(ex, (v) => v.fame === 60);
      ok(e1.fame === 60 && e1.tk - e0.tk === 1 && /이번 주 4\/5/.test(e1.gr) && /^명성 60$/.test(e1.seg[0]), 'v635 바꾸기 — 명성 −40 · 장비 뽑기권 +1 · 이번 주 4/5 · 알약 수도 줄어든다', `${e0.fame} → ${e1.fame} · ${e1.gr}`);
      await page.click('#wb .ex-seg button[data-cur="blood"]');
      const e2 = await until(ex, (v) => v.on === 'blood');
      ok(e2.on === 'blood' && e2.n === 5 && e2.short === 5 && e2.grOff && /월드보스 한 번 8/.test(e2.earn), 'v635 혈전패 — 카드 다섯 · 없으면 값이 붉고 단추 잠김 · 버는 곳(월드보스 한 번 8)', e2.earn);
      await page.click('#wb .ex-seg button[data-cur="merit"]');
      const e3 = await until(ex, (v) => v.on === 'merit');
      ok(e3.on === 'merit' && e3.n === 5 && /문파에 들면/.test(e3.earn), 'v635 공적 — 문파가 없으면 「문파에 들면 모여요」', e3.earn);
      await page.click('#wb .row:has(.name:text-is("공적 버는 곳")) .btn:text-is("가기")');
      const e4 = await until(ex, (v) => v.key === 'social:3');
      ok(e4.key === 'social:3', 'v635 「가기」 → 무림 · 문파', e4.key);
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet; g.S.ex = JSON.parse(T.ex) || undefined; g.S.guildId = T.gid; for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); delete window.__t; });
      await page.click('#panel-close');
      ok(await page.evaluate(() => !document.querySelector('#ex-clock')), 'v635 창을 닫으면 교환소 시계도 없다');
      await free(a0); }
    // 현상수배 — 임무 → 현상수배: 카드 셋(그림 · 막대 · 받기) · 하나 끝내면 받기 → 은자가 늘고 「받음」 · 셋 다면 상자 · 빨간 점 · 들판 알림
    { const a0 = await hold();
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { wallet: JSON.stringify(g.S.wallet), bounty: JSON.stringify(g.S.bounty || null) }; g.S.bounty = null; });
      await page.click('.nb[data-tab="town"]'); await sub('현상수배'); await page.waitForSelector('#wb .bty-card');
      const bt = () => page.evaluate(() => { const g = window.__s2.g, cs = [...document.querySelectorAll('#wb .bty-card')];
        return { n: cs.length, imgs: cs.filter((c) => { const i = c.querySelector('.bty-pic img'); return i && i.complete && i.naturalWidth > 0; }).length, bars: cs.map((c) => c.querySelector('.bty-bar span')?.textContent), btn: cs.map((c) => `${c.querySelector('.btn').textContent}${c.querySelector('.btn').disabled ? '(잠김)' : ''}`), chest: document.querySelector('#wb .bty-chest')?.className || '', chestTxt: document.querySelector('#wb .bty-chest')?.textContent || '', note: [...document.querySelectorAll('#wb .note')].map((x) => x.textContent).join(' '), gold: g.S.wallet.gold, dot: document.querySelector('.nb[data-tab="town"]').classList.contains('dot-on'), can: g.bountyCan(), toast: document.getElementById('toast')?.textContent || '' }; });
      const v0 = await until(bt, (v) => v.imgs === 3);
      ok(v0.n === 3 && v0.imgs === 3 && v0.bars.every((x) => /^\d+ \/ \d+$/.test(x)) && v0.btn.every((x) => x === '받기(잠김)' || x === '이 칸으로') && /3개 더 끝내면/.test(v0.chestTxt) && /자정/.test(v0.note), '현상수배 — 카드 셋(그림 · 막대) · 받기 잠김 · 상자 · 자정에 새로', JSON.stringify(v0.bars));
      await page.evaluate(() => { const g = window.__s2.g, x = g.bountySt().list[1]; x.n = x.need - 1; });
      await page.click('#panel-close'); await free(a0);
      await page.evaluate(() => { const g = window.__s2.g; for (let i = 0; i < 120 && !g.bountySt().list[1].done; i++) g.hunt(500); });   // 사냥을 몇 초 당겨서(알림은 들판이 feed에서 꺼내 띄운다)
      const tz = await until(() => page.evaluate(() => ({ done: window.__s2.g.bountySt().list[1].done, n: window.__s2.g.bountySt().list[1].n, k: window.__s2.g.S.kills, open: !!document.querySelector('#panel.open'), t: document.getElementById('toast')?.textContent || '' })), (v) => v.done && /현상수배 완료/.test(v.t), 8000);
      ok(tz.done && /현상수배 완료/.test(tz.t), '사냥으로 하나 끝나면 들판에 「현상수배 완료!」', JSON.stringify(tz));
      const a1 = await hold();
      await page.click('.nb[data-tab="town"]'); await sub('현상수배');
      const v1 = await until(bt, (v) => v.btn[1] === '받기');
      ok(v1.btn[1] === '받기' && v1.can >= 1 && await page.evaluate(() => document.querySelector('#ptabs button[data-tab="town"]')?.classList.contains('dot-on')), '끝난 목표는 받기가 열리고 임무에 빨간 점', JSON.stringify(v1.btn));
      await page.click('#wb .bty-card[data-i="1"] .btn');
      const v2 = await until(bt, (v) => v.btn[1] === '받음(잠김)');
      ok(v2.btn[1] === '받음(잠김)' && v2.gold > v1.gold, '받기 → 은자가 늘고 「받음」', `${Math.round(v1.gold)} → ${Math.round(v2.gold)}`);
      await page.evaluate(() => { const g = window.__s2.g; for (const x of g.bountySt().list) { x.n = x.need; x.done = true; } }); await sub('현상수배');
      const v3 = await until(bt, (v) => /can/.test(v.chest));
      ok(/can/.test(v3.chest) && /눌러서 열기/.test(v3.chestTxt), '셋 다 끝내면 상자가 열린다', v3.chestTxt);
      await page.screenshot({ path: path.join(OUT, `s2-bounty-${W}.png`) });
      const tk0 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'] || 0);
      await page.click('#wb .bty-chest');
      const v4 = await until(bt, (v) => /got/.test(v.chest));
      ok(/got/.test(v4.chest) && await page.evaluate((t) => (window.__s2.g.S.wallet['ticket:gear'] || 0) - t === 3, tk0), '상자 열기 → 장비 뽑기권 3 · 오늘은 받음', v4.chestTxt);
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet; g.S.bounty = JSON.parse(T.bounty) || undefined; for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); delete window.__t; });
      await page.click('#panel-close'); await free(a1); }
    // v635 우편 — 임무 → 우편: 환영 선물 · 놓친 보상(곧 사라짐 붉게) · 받기 → 지갑 · 모두 받기 → 빈 함 · 빨간 점 · 받을 보상 칸
    { const a0 = await hold();
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { wallet: JSON.stringify(g.S.wallet), mail: JSON.stringify(g.S.mail || null) }; g.S.mail = undefined;
        const m = g.mailPush('missed', '어제 일일 임무 — 못 받은 보상 2개', { exp: 1234, gold: 5678, 'ticket:time': 4 }); m.at = g.now - 12.5 * 86400000; m.exp = g.now + 1.5 * 86400000; });
      await page.click('.nb[data-tab="town"]');
      const tabs = await page.evaluate(() => [...document.querySelectorAll('#panel-body .subtabs button')].map((b) => b.textContent).join(','));
      ok(tabs === '오늘,목표,행사,상점,우편', 'v815 임무 칸 다섯 — 오늘 · 목표 · 행사 · 상점 · 우편', tabs);
      await sub('우편'); await page.waitForSelector('#wb .row.ml-row');
      const ml = () => page.evaluate(() => { const g = window.__s2.g, rs = [...document.querySelectorAll('#wb .row.ml-row')], W = g.S.wallet;
        return { n: rs.length, head: document.querySelector('#wb .card h3')?.textContent || '', all: !!document.querySelector('#wb .row.ml-all'), names: rs.map((r) => r.querySelector('.name').textContent), when: rs.map((r) => r.querySelector('.ml-when')?.textContent || ''),
          soon: rs.map((r) => !!r.querySelector('.ml-soon')), chips: rs.map((r) => r.querySelectorAll('.ms-chip').length), gold: rs.map((r) => r.querySelector('.ms-chip[data-k="gold"] b')?.textContent || ''),
          icons: rs.filter((r) => r.querySelector('.ico img')).length, empty: document.querySelector('#wb .ml-empty')?.textContent || '', emptyImg: !!document.querySelector('#wb .ml-empty img'),
          tk: W['ticket:gear'] || 0, st: W['item:stone'] || 0, can: g.mailCan(), dot: !!document.querySelector('.nb[data-tab="town"]')?.classList.contains('dot-on'), rc: !document.getElementById('rc').classList.contains('hidden'),
          toast: document.getElementById('toast')?.textContent || '', bad: (/undefined|NaN|null|\[object Object\]/.exec(document.getElementById('wb').textContent) || [''])[0] }; });
      const v0 = await until(ml, (v) => v.n === 2 && v.icons === 2);
      ok(v0.n === 2 && v0.all && /받을 우편 2/.test(v0.head) && /14일/.test(v0.head) && v0.names[0] === '어제 일일 임무 — 못 받은 보상 2개' && v0.names[1] === '우편함이 생겼어요' && v0.icons === 2 && !v0.bad, '우편 — 두 통(나중 것부터) · 모두 받기 줄 · 편지 그림', JSON.stringify(v0));
      ok(/^오늘 · 14일 남음$/.test(v0.when[1]) && /^12일 전 · 2일 남음$/.test(v0.when[0]) && !v0.soon[1] && v0.soon[0] && v0.chips[1] === 2 && v0.chips[0] === 3 && v0.gold[0] === '5678', '우편 — 언제 · 남은 날(이틀 이하 붉게) · 보상 칩(은자 그대로)', JSON.stringify([v0.when, v0.soon, v0.chips, v0.gold]));
      ok(v0.dot && v0.rc, '우편이 있으면 임무에 빨간 점 · 받을 보상 칸', `${v0.dot} ${v0.rc}`);
      await page.screenshot({ path: path.join(OUT, `s2-mail-${W}.png`) });
      await page.click('#wb .row.ml-row:has(.name:text-is("우편함이 생겼어요")) .btn');
      const v1 = await until(ml, (v) => v.n === 1);
      ok(v1.n === 1 && v1.tk === v0.tk + 5 && v1.st === v0.st + 30 && /우편 받음/.test(v1.toast) && /장비 뽑기권 \+5/.test(v1.toast), '받기 → 장비 뽑기권 5 · 강화석 30 · 알림', `${v0.tk}→${v1.tk} · ${v1.toast}`);
      await page.click('#wb .row.ml-all .btn');
      const v2 = await until(ml, (v) => v.n === 0 && !!v.empty && /우편 1통 받음/.test(v.toast));   // v661 알림이 늦게 바뀌던 것(흔들림)
      ok(v2.n === 0 && !v2.all && /우편이 없어요/.test(v2.empty) && v2.emptyImg && v2.can === 0 && /받을 우편 0/.test(v2.head) && /우편 1통 받음 — 은자 \+5678 · 시간 티켓 \+4 · 경험치 \+1234/.test(v2.toast), '모두 받기 → 빈 함(흐린 편지) · 알림에 경험치', `${v2.empty} · ${v2.toast}`);
      await page.screenshot({ path: path.join(OUT, `s2-mail-empty-${W}.png`) });
      // 받을 보상 → 모두 받기도 우편을 받는다
      await page.evaluate(() => { window.__s2.g.mailPush('gift', '시험 선물', { 'item:stone': 7 }); });
      await page.click('#panel-close'); await page.waitForTimeout(1100);
      const rc = await page.evaluate(() => window.__s2.rcNames());
      const s0 = await page.evaluate(() => window.__s2.g.S.wallet['item:stone'] || 0);
      await page.click('#rc'); await page.waitForTimeout(200);
      const s1 = await page.evaluate(() => ({ st: window.__s2.g.S.wallet['item:stone'] || 0, can: window.__s2.g.mailCan() }));
      ok(rc.includes('우편') && s1.can === 0 && s1.st >= s0 + 7, '받을 보상에 「우편」 · 칩을 누르면 우편도 받는다', `${rc.join(',')} · 돌 ${s0}→${s1.st}`);
      if (await page.isVisible('#modal:not(.hidden)')) await page.click('#modal .btn:text-is("닫기")').catch(() => {});
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, Wl = g.S.wallet; g.S.mail = JSON.parse(T.mail) || undefined; for (const k of Object.keys(Wl)) delete Wl[k]; Object.assign(Wl, JSON.parse(T.wallet)); delete window.__t; });
      await free(a0); }
    // v616 무한 탑 — 던전 → 무한 탑: 탑 그림(지금 층 금빛 · 깬 층 · 위 다섯 층 · 10층마다 상자) · 지금 층 · 단추 둘 · 이정표 상자 받기
    { const a0 = await hold();
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { wallet: JSON.stringify(g.S.wallet), tower: JSON.stringify(g.S.tower) }; g.S.tower = { best: 18 }; });
      await page.click('#mb .nb[data-tab="dgn"]'); await sub('무한 탑'); await page.waitForSelector('#wb .tw-tower .tw-fl');
      const tw = () => page.evaluate(() => { const g = window.__s2.g, fl = [...document.querySelectorAll('#wb .tw-fl')], cur = document.querySelector('#wb .tw-fl.tw-cur'), tower = { width: document.querySelector('#wb .tw-tower').offsetWidth };   // 돌린 화면(세로 폰)에서도 놓인 너비로
        return { n: fl.length, top: fl[0]?.dataset.f, cur: cur?.dataset.f, curGlow: cur ? getComputedStyle(cur.querySelector('.tw-body')).boxShadow !== 'none' : false, curW: cur ? cur.querySelector('.tw-body').offsetWidth : 0, towerW: Math.round(tower.width),
          done: fl.filter((e) => e.classList.contains('tw-done')).length, next: document.querySelector('#wb .tw-fl.tw-next')?.dataset.f, chest: fl.filter((e) => e.querySelector('img')).map((e) => e.dataset.f).join(),
          big: document.querySelector('#wb .tw-now b')?.textContent, btns: [...document.querySelectorAll('#wb .tw-side .btn')].map((b) => b.textContent).join(','),
          ms: [...document.querySelectorAll('#wb .row.tw-ms')].map((r) => `${r.dataset.f}:${r.querySelector('.btn').textContent}${r.querySelector('.btn').disabled ? '(잠김)' : ''}`).join(' '),
          tix: g.S.wallet['ticket:gear'] || 0, got: (g.S.tower.ms || []).join(), dot: document.querySelector('.nb[data-tab="dgn"]').dataset.dot === 'red' }; });   // v636 빨강 = 받을 것(금빛 · 파랑은 다른 점)
      const v0 = await until(tw, (v) => v.n === 8);
      ok(v0.n === 8 && v0.top === '23' && v0.cur === '18' && v0.next === '19' && v0.done === 2 && v0.chest === '20', 'v616 탑 그림 — 위 다섯 층(23층까지) · 지금 18층 · 깬 층 둘 · 20층에 상자', JSON.stringify(v0));
      ok(v0.curGlow && v0.curW > v0.towerW * 0.6 && /^18층$/.test(v0.big) && v0.btns === '오르기,도전', '지금 층은 금빛(넓게) · 큰 숫자 · 「오르기」 「도전」', `${v0.curW}/${v0.towerW} ${v0.big} ${v0.btns}`);
      ok(v0.ms === '10:받기 20:20층부터(잠김) 30:30층부터(잠김)' && v0.dot, '이정표 — 10층 받기 · 다음 둘 잠김 · 던전에 빨간 점', `${v0.ms} dot ${v0.dot}`);
      await page.screenshot({ path: path.join(OUT, `s2-tower-${W}.png`) });
      await page.click('#wb .row.tw-ms[data-f="10"] .btn');
      const v1 = await until(tw, (v) => v.got === '10');
      ok(v1.got === '10' && v1.tix - v0.tix === 3 && /^20:20층부터\(잠김\)/.test(v1.ms) && !v1.dot, '받기 → 뽑기권 +3 · 받은 층 기록 · 빨간 점 꺼짐', `${v1.ms} · ${v0.tix}→${v1.tix}`);
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet; g.S.tower = JSON.parse(T.tower); for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); delete window.__t; });
      await page.click('#panel-close'); await free(a0); }
    // 임무 창 보상 보기(ms-) — 일일 줄마다 진행 막대 · 보상 칩(그림) · 받을 수 있는 줄은 ms-can · 「모두 받기」 → 다 받고 알림(종류마다 합) · 하루 상자 그림 닫힘 → 빛남 → 열림
    { const a2 = await hold();
      await page.evaluate(() => { const g = window.__s2.g, D = g.books.daily; window.__t = { wallet: JSON.stringify(g.S.wallet), daily: JSON.stringify(D.st), tg: g.S.todayGot ?? null };
        for (const id of Object.keys(D.st)) delete D.st[id];
        for (const id of ['d_kill', 'd_dungeon']) Object.assign(D.get(id), { p: D.defs.get(id).need, done: true, got: false });
        Object.assign(D.get('d_gacha'), { p: 12, done: false, got: false }); });
      await page.click('.nb[data-tab="town"]'); await sub('일일'); await page.waitForSelector('#wb .ms-row .ms-chip');
      for (const c of await page.$$('#wb .ms-chip img')) await c.scrollIntoViewIfNeeded();
      const ms = () => page.evaluate(() => { const Q = '#wb > [data-sk="mission:1"]', rows = [...document.querySelectorAll(`${Q} .ms-row`)], imgs = [...document.querySelectorAll(`${Q} .ms-row .ms-chip img`)];
        const r = (t) => rows.find((x) => x.querySelector('.name')?.textContent === t);
        return { n: rows.length, chips: rows.filter((x) => x.querySelector('.ms-chip')).length, bars: rows.filter((x) => x.querySelector('.ms-bar') || x.querySelector('.ms-ok')).length, imgs: imgs.length, up: imgs.filter((i) => i.complete && i.naturalWidth > 0).length,
          kill: r('몹 500마리 잡기')?.className || '', killBtn: r('몹 500마리 잡기')?.querySelector('.btn')?.disabled, gacha: r('장비 뽑기 30번')?.className || '', all: !!document.querySelector(`${Q} .ms-all .btn:not(:disabled)`), allTxt: document.querySelector(`${Q} .ms-all .btn`)?.textContent || '',
          toast: [...document.querySelectorAll('#toast .toast')].map((x) => x.textContent).join(' | '), can: window.__s2.g.books.daily.claimable().length, sw: document.getElementById('panel-body').scrollWidth - document.getElementById('panel-body').clientWidth }; });
      const m0 = await until(ms, (v) => v.up === v.imgs && v.imgs > 0);
      ok(m0.n === 7 && m0.chips === 7 && m0.bars === 7 && m0.up === m0.imgs && m0.up >= 7 && m0.sw <= 1, '임무 창 — 일일 일곱 줄 · 진행 막대 · 보상 칩 그림이 뜬다', JSON.stringify(m0));
      ok(/ms-can/.test(m0.kill) && m0.killBtn === false && /ms-on/.test(m0.gacha) && !/ms-can/.test(m0.gacha), '받을 수 있는 줄은 ms-can(받기 열림) · 하는 중은 ms-on', `${m0.kill} / ${m0.gacha}`);
      ok(m0.all && m0.allTxt === '모두 받기', '받을 임무 둘 이상 → 「모두 받기」', m0.allTxt);
      await page.screenshot({ path: path.join(OUT, `s2-mission-${W}.png`) });
      await page.click('#wb > [data-sk="mission:1"] .ms-all .btn');
      const m1 = await until(ms, (v) => v.can === 0 && /일일 임무 2개 받음/.test(v.toast));
      ok(m1.can === 0 && /일일 임무 2개 받음 — 은자 \+/.test(m1.toast) && /시간 티켓 \+4/.test(m1.toast) && /ms-done/.test(m1.kill) && !m1.all, '「모두 받기」 → 둘 다 받음 · 알림(은자 · 시간 티켓 합) · 줄은 끝(ms-done)', m1.toast);
      // 하루 상자 — 닫힘 → (오늘 할 일을 다 한 셈) 빛남 → 누르면 열림
      await page.evaluate(() => { window.__s2.g.S.todayGot = null; }); await sub('오늘'); await page.waitForSelector('#wb .td-chest .ms-chest img');
      const ch = () => page.evaluate(() => { const b = document.querySelector('#wb .td-chest'), im = b?.querySelector('.ms-chest img'); return { st: b?.dataset.st || '', cls: b?.className || '', bar: b?.querySelector('.ms-bar span')?.textContent || '', pic: !!(im && im.complete && im.naturalWidth > 0), modal: !document.getElementById('modal').classList.contains('hidden') }; });
      const c0 = await until(ch, (v) => v.pic);
      ok(c0.st === 'closed' && /^\d+ \/ \d+$/.test(c0.bar) && c0.pic, '하루 상자 — 닫힌 상자 그림 · n / m', JSON.stringify(c0));
      await page.evaluate(() => { const g = window.__s2.g, t = g.today.bind(g); g.today = () => t().map((x) => ({ ...x, done: x.open })); }); await sub('일일'); await sub('오늘');
      const c1 = await until(ch, (v) => v.st === 'ready');
      ok(c1.st === 'ready' && /can/.test(c1.cls), '다 하면 상자가 빛난다(열 수 있음)', JSON.stringify(c1));
      await page.click('#wb .td-chest');
      const c2 = await until(ch, (v) => v.st === 'opened' && /got/.test(v.cls));
      ok(c2.st === 'opened' && /got/.test(c2.cls) && c2.modal, '상자를 열면 열린 상자 · 받은 것 창', JSON.stringify(c2));
      await page.click('#modal .btn >> nth=0').catch(() => {});
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet, D = g.books.daily; delete g.today; g.S.todayGot = T.tg ?? undefined;
        for (const k of Object.keys(D.st)) delete D.st[k]; Object.assign(D.st, JSON.parse(T.daily)); for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); delete window.__t; });
      await page.click('#panel-close'); await free(a2); }
    // v6xx 수련동 · 원정 그림 카드 — 카드 넷(장 배경 그림이 뜬다) · Lv 1이면 넷 다 잠김 덮개 · 입장권 큰 숫자 · 원정 출발 → 남은 시간이 1초마다 줄어듦 · 시간이 지나면 받기 · 창을 닫으면 시계 멈춤
    { const a0 = await hold();
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { lv: g.S.hero.lv, exp: g.S.hero.exp, exped: JSON.stringify(g.S.exped), wallet: JSON.stringify(g.S.wallet) }; });
      await page.click('#mb .nb[data-tab="dgn"]'); await sub('수련동'); await page.waitForSelector('#wb .row.dg-card');
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 1; g.S.hero.exp = 0; document.querySelector('#panel-body .subtabs button.on').click(); window.__t.lock = [...document.querySelectorAll('#wb .dg-grid .row.dg-card .dg-lockov')].map((e) => e.textContent); });   // Lv 1로 두고 같은 자리에서 다시 그려 읽음(사냥으로 레벨이 오르기 전에)
      const d0 = await until(() => page.evaluate(() => { const cs = [...document.querySelectorAll('#wb .dg-grid .row.dg-card')]; cs.forEach((c) => c.querySelector('.dg-bg').loading = 'eager');
        return { n: cs.length, imgs: cs.filter((c) => { const i = c.querySelector('.dg-bg'); return i.complete && i.naturalWidth > 0; }).length, lock: window.__t.lock, ov: cs.filter((c) => c.classList.contains('dg-lock') && getComputedStyle(c.querySelector('.dg-lockov')).position === 'absolute').length,
          ent: cs.map((c) => `${c.querySelector('.btn').textContent}${c.querySelector('.btn').disabled ? '(잠김)' : ''}`).join(), tix: document.querySelector('#wb .dg-tix > div > b')?.textContent, rg: document.querySelector('#wb .dg-rg')?.textContent || '', sweep: document.querySelector('#wb .row.dg-sweep .btn')?.textContent, iv: window.__s2.dgIv() }; }), (v) => v.imgs === 5);
      ok(d0.n === 5 && d0.imgs === 5 && d0.lock.length === 5 && d0.lock[0] === 'Lv 20부터 · 지금 Lv 1' && d0.ov >= 1 && d0.ent === '입장(잠김),입장(잠김),입장(잠김),입장(잠김),입장(잠김)', 'v6xx 수련동 카드 다섯(v636 기세동) — 그림이 뜬다 · Lv 1이면 잠김 덮개 「Lv 20부터 · 지금 Lv 1」', JSON.stringify(d0));
      ok(/^\d+\/12$/.test(d0.tix) && /2시간마다 1/.test(d0.rg) && d0.sweep === '모두 소탕' && d0.iv, 'v6xx 위에 입장권 큰 숫자 · 2시간마다 1 · 「모두 소탕」 · 창이 열린 동안 시계', `${d0.tix} · ${d0.rg}`);
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = window.__t.lv; g.S.hero.exp = window.__t.exp; g.dirtyStats = true; g.S.exped.run = null; g.S.wallet['ticket:exped'] = 1; });
      await sub('원정'); await page.waitForSelector('#wb .row.dg-tile');
      const tl = await page.evaluate(() => [...document.querySelectorAll('#wb .row.dg-tile')].map((t) => `${t.dataset.h}:${t.querySelector('.btn').textContent}:${/^\S+$/.test(t.querySelector('.dg-chips span').textContent) ? 'ok' : 'x'}`).join(' '));
      ok(tl === '4:출발:ok 8:출발:ok 12:출발:ok' && await page.isVisible('#wb .dg-ttcard .btn:text-is("1장")'), 'v6xx 원정 — 4 · 8 · 12시간 칸(받을 은자 · 「출발」) · 시간 티켓 「1장」', tl);
      await page.click('#wb .row.dg-tile[data-h="8"] .btn');
      const cd = () => page.evaluate(() => { const t = document.querySelector('#wb .dg-cd')?.textContent || ''; const m = /^(\d+):(\d\d):(\d\d)$/.exec(t); return { t, s: m ? m[1] * 3600 + m[2] * 60 + +m[3] : -1, p: parseFloat(document.querySelector('#wb .dg-scene')?.style.getPropertyValue('--p') || '-1'), claim: [...document.querySelectorAll('#wb .row .btn')].find((b) => b.textContent === '받기')?.disabled ?? null }; });
      const e0 = await until(cd, (v) => v.s > 0);
      await page.waitForTimeout(2300);
      const e1 = await cd();
      ok(e0.s > 8 * 3600 - 30 && e0.s <= 8 * 3600 && e1.s < e0.s && e1.s >= e0.s - 4 && e0.claim === true, 'v6xx 원정 출발 → 남은 시간(1초마다 줄어듦) · 「받기」는 잠김', `${e0.t} → ${e1.t}`);
      const g0 = await page.evaluate(() => { const g = window.__s2.g; g.S.exped.run.endMs -= 8 * 3600e3; return g.S.wallet.gold; });   // 8시간이 지난 것처럼
      const e2 = await until(cd, (v) => v.claim === false);
      ok(e2.claim === false && /도착/.test(e2.t) && e2.p === 100, 'v6xx 시간이 지나면 저절로 「도착!」 · 막대 끝 · 「받기」 열림', JSON.stringify(e2));
      await page.click('#wb .btn:text-is("받기")');
      const g1 = await until(() => page.evaluate(() => ({ run: window.__s2.g.S.exped.run, gold: window.__s2.g.S.wallet.gold, tiles: document.querySelectorAll('#wb .row.dg-tile').length })), (v) => !v.run);
      ok(!g1.run && g1.gold > g0 && g1.tiles === 3, 'v6xx 「받기」 → 은자 · 다시 고르기 칸', `${g0} → ${g1.gold}`);
      await page.screenshot({ path: path.join(OUT, `s2-exped-${W}.png`) });
      await page.click('#panel-close');
      ok(await page.evaluate(() => window.__s2.dgIv() === 0), 'v6xx 창을 닫으면 시계 멈춤');
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet; g.S.exped = JSON.parse(T.exped); for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); delete window.__t; });
      await free(a0); }
    // 경지 · 강호행 그림 — 둥근 눈금(가운데 경지) · 10레벨 표 열 개(심법 셋) · 다음 값 · 올리면 금빛 물결 / 굽은 길 일곱 칸 · 지금 두목 칸 빛남 · 두목 그림 · Lv(엔진 셈) · 열기 값
    { const a0 = await hold();
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { realm: JSON.stringify(g.S.realm), journey: JSON.stringify(g.S.journey), wallet: JSON.stringify(g.S.wallet) }; g.S.realm.lv = 23; g.S.wallet.gold = 1e12; g.S.journey.step = 4; g.S.journey.cleared = 6; });
      await page.click('.nb[data-tab="char"]'); await sub('경지'); await page.waitForSelector('#wb .rl-gauge');
      const rl = () => page.evaluate(() => ({ lv: document.querySelector('#wb .rl-lv')?.textContent, mk: document.querySelectorAll('#wb .rl-mk').length, on: document.querySelectorAll('#wb .rl-mk.on').length, heart: document.querySelectorAll('#wb .rl-mk.rl-heart').length, p: document.querySelector('#wb .rl-gauge')?.style.getPropertyValue('--p'), cost: document.querySelector('#wb .rl-cost b')?.textContent || '', gain: [...document.querySelectorAll('#wb .rl-gain b')].map((x) => x.textContent).join(' '), rip: document.querySelectorAll('#wb .rl-ripple').length, eng: window.__s2.g.S.realm.lv, low: window.__s2.lowGfx() }));
      const r0 = await rl();
      ok(r0.lv === '23' && r0.mk === 10 && r0.on === 2 && r0.heart === 3 && r0.p === '100.0%' && /^\S+( \d+)?$/.test(r0.cost) && r0.gain === '공격 +0.7% 체력 +0.8%' && r0.rip === 0, '경지 — 둥근 눈금(가운데 23) · 10레벨 표 열 개(둘 켜짐 · 심법 셋) · 다음 값 · 한 단계마다 공격 +0.7% 체력 +0.8%', JSON.stringify(r0));
      await page.click('#wb .rl-up');   // v828 값 아래 단추
      const r1 = await until(rl, (v) => v.lv === '24');
      ok(r1.lv === '24' && r1.eng === 24 && (r1.low ? r1.rip === 0 : r1.rip === 2), '경지 올리기 → 24 · 금빛 물결(낮은 그래픽이면 없음)', JSON.stringify({ lv: r1.lv, rip: r1.rip }));
      await sub('강호행'); await page.waitForSelector('#wb .rl-path .rl-node');
      const j0 = await until(() => page.evaluate(() => { const im = document.querySelector('#wb .rl-boss img'); if (im) im.loading = 'eager'; return { n: document.querySelectorAll('#wb .rl-node').length, cur: [...document.querySelectorAll('#wb .rl-node.rl-cur')].map((x) => x.dataset.n), won: document.querySelectorAll('#wb .rl-node.rl-won').length, img: !!im && im.complete && im.naturalWidth > 0, blv: document.querySelector('#wb .rl-blv')?.textContent, open: document.querySelector('#wb .rl-open b')?.textContent, btn: ['도전', '열기'].map((t) => [...document.querySelectorAll('#wb .row .btn')].some((b) => b.textContent === t)) }; }), (v) => v.img);
      ok(j0.n === 7 && j0.cur.join() === '7' && j0.won === 2 && j0.img && j0.blv === `Lv ${Math.round(40 + 6 * 1.8)}` && j0.open === '5만' && j0.btn.every(Boolean), '강호행 — 굽은 길 일곱 칸 · 7단계 두목 칸 빛남 · 두목 그림 · Lv 51 · 열기 5만 · 「도전」「열기」', JSON.stringify(j0));
      await page.click('#wb .row:has(.name:text-is("다음 단계 열기")) .btn');
      const j1 = await until(() => page.evaluate(() => ({ step: window.__s2.g.S.journey.step, done: document.querySelectorAll('#wb .rl-node.rl-done').length })), (v) => v.step === 5);
      ok(j1.step === 5 && j1.done === 1, '다음 단계 열기 → 5단계 · 길 칸이 열림으로', JSON.stringify(j1));
      await page.click('#panel-close');
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet; g.S.realm = JSON.parse(T.realm); g.S.journey = JSON.parse(T.journey); for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); g.dirtyStats = true; delete window.__t; });
      await free(a0); }
    // v605 동행 — 던전 → 동행: 오프라인이면 연습 동행 셋(「연습」) · 둘 고르고 「출발」 → 결과 창(셋 · 몫 막대) · 오늘 횟수 하나 줄어듦
    { const a0 = await hold();
      await page.evaluate(() => { const g = window.__s2.g; window.__t = { wallet: JSON.stringify(g.S.wallet), party: JSON.stringify(g.S.party || null) }; g.partyRec().runs = 0; });
      await page.click('#mb .nb[data-tab="dgn"]'); await sub('동행'); await page.waitForSelector('#wb .row .pill');
      const pt = () => page.evaluate(() => { const g = window.__s2.g, rows = [...document.querySelectorAll('#wb .row')], bots = rows.filter((r) => r.querySelector('.pill:not(.pv-real)')?.textContent === '연습');
        return { bots: bots.length, names: bots.map((r) => r.querySelector('.name').firstChild.textContent.trim()), pw: bots.every((r) => /^전투력 \S+/.test(r.querySelector('.desc')?.textContent || '')), on: document.querySelectorAll('#wb .row.pty-on').length, btn: bots.map((r) => `${r.querySelector('.btn').textContent}${r.querySelector('.btn').disabled ? '(잠김)' : ''}`), head: [...document.querySelectorAll('#wb .card h3')].map((h) => h.textContent), note: [...document.querySelectorAll('#wb .note')].map((n) => n.textContent).join(' / '), left: g.partyState().left, tier: g.partyState().tier, runs: g.partyRec().runs, goOff: !![...document.querySelectorAll('#wb .btn')].find((x) => x.textContent === '출발')?.disabled, modal: !document.getElementById('modal').classList.contains('hidden') }; });
      const y0 = await until(pt, (v) => v.bots === 3);
      ok(y0.bots === 3 && y0.pw && /오프라인 — 연습 동행과 함께 가요/.test(y0.note) && y0.btn.join() === '고르기,고르기,고르기' && y0.on === 0, 'v605 동행 — 오프라인이면 연습 동행 셋(「연습」 딱지 · 전투력)', y0.names.join(' · '));
      ok(/오늘 2 \/ 2번 남음/.test(y0.head[0]) && /0 \/ 2명/.test(y0.head[1]) && !y0.goOff, 'v605 동행 — 오늘 남은 횟수 · 고른 수', y0.head.join(' | '));
      const slot = () => page.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)], img = document.querySelector('#wb .pt-boss img');
        return { n: q('#wb .pt-slots > .pt-slot').length, empty: q('#wb .pt-slot.pt-empty').map((x) => x.textContent.replace('+', '').trim()), cv: q('#wb .pt-slot canvas').map((c) => +c.dataset.n || 0), names: q('#wb .pt-slot:not(.pt-empty) b').map((b) => b.textContent), pips: q('#wb .pt-pips i.on').length, boss: !!img && /art\/s2\/chb\/chb\d+\.webp$/.test(img.src), tier: document.querySelector('#wb .pt-tier b')?.textContent, raf: window.__s2.ptRaf() }; });
      const s0 = await slot();
      ok(s0.n === 3 && s0.empty.join() === '동료 자리,동료 자리' && s0.cv.length === 1 && s0.cv[0] > 0 && s0.names[0] === '나' && s0.pips === 2 && s0.boss && s0.tier === String(y0.tier), 'v6xx 동행 — 두목 그림 · 단계 숫자 · 횟수 점 둘 · 자리 셋(나 + 빈 「동료 자리」 둘)', JSON.stringify(s0));
      const BOT = '#wb .row:has(.pill:text-is("연습"))';
      await page.click(`${BOT} .btn:text-is("고르기") >> nth=0`); await until(pt, (v) => v.on === 1);
      await page.click(`${BOT} .btn:text-is("고르기") >> nth=0`);
      const y1 = await until(pt, (v) => v.on === 2);
      ok(y1.on === 2 && /2 \/ 2명/.test(y1.head[1]) && y1.btn.join() === '빼기,빼기,고르기(잠김)', 'v605 둘을 고르면 표시되고 셋째는 잠긴다', y1.btn.join(' · '));
      const s1 = await until(slot, (v) => v.cv.length === 3 && v.cv.every((n) => n > 1));
      ok(s1.empty.length === 0 && s1.names.join() === ['나', ...y0.names.slice(0, 2)].join() && s1.cv.every((n) => n > 1) && s1.raf > 0, 'v6xx 동행 — 고른 둘이 자리에 무인 그림으로(움직임)', s1.names.join(' · '));
      await page.click('#wb .btn:text-is("출발")'); await page.waitForSelector('#modal:not(.hidden) .pty-res');
      const res = await page.evaluate(() => { const m = document.getElementById('modal'), q = (s) => [...m.querySelectorAll(s)]; const cv = m.querySelector('.pty-cv');
        return { title: m.querySelector('h2')?.textContent || '', who: q('.pty-b > span').map((x) => x.firstChild.textContent.trim()), pct: q('.pty-b > b').map((x) => parseFloat(x.textContent)), bars: q('.pty-bar i').map((x) => parseFloat(x.style.width)), t: m.querySelector('.pty-t')?.textContent || '', win: !!m.querySelector('.pty-t.win'), rew: !!m.querySelector('.pty-got'), tip: m.querySelector('.pty-side .note')?.textContent || '', cv: cv ? cv.width : 0 }; });
      const sum = res.pct.reduce((a, b) => a + b, 0);
      ok(/^동행 토벌 · \d+단계$/.test(res.title) && res.who.length === 3 && res.who[0] === '나' && res.who.slice(1).join() === y0.names.slice(0, 2).join() && res.cv === 450 && /토벌 (성공|실패)/.test(res.t) && (res.win ? res.rew : /오늘 1번 남음/.test(res.tip)), 'v605 「출발」 → 결과 창: 나 + 동행 둘 · 성공이면 보상 / 실패면 남은 횟수', `${res.t} · ${res.who.join(' · ')}`);
      ok(res.bars.length === 3 && res.pct.length === 3 && Math.abs(sum - 100) <= 0.3 && res.pct.every((p, i) => p >= 0 && Math.abs(res.bars[i] - Math.max(1, p)) < 0.01) && res.pct[0] > 0, 'v605 결과 창 — 몫 막대 셋(합 100%)', res.pct.join(' + '));
      await page.click('#modal .btn:has-text("확인")');
      const y2 = await until(pt, (v) => !v.modal && v.left === 1);
      ok(!y2.modal && y2.left === 1 && y2.runs === 1 && /오늘 1 \/ 2번 남음/.test(y2.head[0]), 'v605 싸우면 오늘 횟수가 하나 줄어든다', y2.head[0]);
      for (let i = 0; i < 2; i++) { await page.click(`${BOT} .btn:text-is("빼기") >> nth=0`); await until(pt, (v) => v.on === 1 - i); }   // 고른 것도 풀어 둔다
      await page.evaluate(() => { const g = window.__s2.g, T = window.__t, W = g.S.wallet; g.S.party = JSON.parse(T.party) || undefined; for (const k of Object.keys(W)) delete W[k]; Object.assign(W, JSON.parse(T.wallet)); delete window.__t; });
      await page.click('#panel-close');
      ok(await page.evaluate(() => window.__s2.ptRaf() === 0), 'v6xx 동행 창을 닫으면 자리 그림 멈춤');
      await free(a0); }
    // v603 · v607 모음 격자 — 병기 · 동료 · 영물: 칸 수 = 표의 가짓수 · 가진 것만 또렷 · 그림이 뜬다
    { const a0 = await hold();
      const tb = await page.evaluate(async () => { const u = (p) => new URL(p, location.href).href, { COLLECT } = await import(u('js/s2/tables/s5.js')), { COLLECTS } = await import(u('js/s2/game.js')); return COLLECTS.map((s) => ({ sys: s, name: COLLECT[s].name, kinds: COLLECT[s].kinds })); });
      await page.click('#mb .nb[data-tab="comp"]');
      const seen = [];
      for (const [i, T] of tb.entries()) {
        await page.click(`#panel-body .subtabs button >> nth=${i}`);
        const cg = await until(() => page.evaluate((sys) => { const C = window.__s2.g.S.colls[sys], tiles = [...document.querySelectorAll('#wb .coll-tile')].sort((a, b) => a.dataset.k - b.dataset.k), im = document.querySelector('#wb .coll-tile img');
          return { n: tiles.length, own: Object.keys(C.own).length, wrong: tiles.map((t, k) => (t.classList.contains('no') === !C.own[k] ? -1 : k)).filter((k) => k >= 0), names: tiles.filter((t) => t.querySelector('b')?.textContent).length, src: tiles.map((t) => t.querySelector('img')?.getAttribute('src') || ''), first: !!im && im.complete && im.naturalWidth > 0, fall: tiles.filter((t) => t.querySelector('em')).length, head: [...document.querySelectorAll('#wb .card h3')].map((h) => h.textContent).join(' | '), eq: tiles.filter((t) => t.classList.contains('on')).every((t) => !t.classList.contains('no')) }; }, T.sys), (v) => v.n === T.kinds && v.first && v.src[0] === `art/s2/coll/${T.sys}-0.webp`);
        ok(cg.n === T.kinds && T.kinds > 0 && cg.names === cg.n && cg.head.includes(`${T.name} 모음 ${cg.own}/${T.kinds}`), `v603 ${T.name} 모음 격자 — 칸 수 = 표(${T.kinds}) · 이름 · 「모음 n/전체」`, cg.head);
        ok(cg.wrong.length === 0 && cg.eq, `v603 ${T.name} 모음 — 가진 것만 또렷 · 없는 것은 흐리게`, `가진 ${cg.own} · 어긋난 칸 ${cg.wrong.join()}`);
        ok(cg.first && cg.fall === 0 && cg.src.every((s, k) => s === `art/s2/coll/${T.sys}-${k}.webp`), `v607 ${T.name} 모음 — 첫 칸 그림이 뜬다 · 글자로 바뀐 칸 없음`, `글자 ${cg.fall}칸`);
        seen.push({ ...T, own: cg.own, src: cg.src });
      }
      ok(seen.some((x) => x.own > 0), 'v603 모은 것이 있는 모음이 하나는 있다(빈 모음만 본 것이 아님)', seen.map((x) => `${x.name} ${x.own}`).join(' · '));
      if (W === 844) {   // 그림이 모두 있는지는 한 번만(화면 밖 칸은 늦게 불러오므로 직접 받아 본다)
        const miss = await page.evaluate(async (L) => { const out = []; await Promise.all(L.map(async (s) => { try { const r = await fetch(s, { cache: 'no-store' }); if (!r.ok || !/image/.test(r.headers.get('content-type') || '')) out.push(s); } catch { out.push(s); } })); return out; }, seen.flatMap((x) => x.src));
        ok(miss.length === 0 && seen.reduce((a, x) => a + x.src.length, 0) === tb.reduce((a, x) => a + x.kinds, 0), 'v607 모음 그림이 표의 가짓수만큼 다 있다', miss.slice(0, 5).join(' ')); }
      await page.click('#panel-close'); await free(a0); }
    // v620 모음 칸 자세히 — 가진 칸을 누르면 이름 · 큰 그림 · Lv · 각성 점 · 효과 · 바깥을 누르면 닫힘 / 없는 칸은 그림자 창(「뽑기로 얻어요」)
    { const a0 = await hold();
      await page.evaluate(() => { const P = window.__s2.g.S.colls.pal; window.__t = JSON.stringify({ eq: P.eq, own: P.own }); P.own = { 3: { n: 2, awk: 1, lv: 4 } }; P.eq = [3, null, null, null, null]; });
      await page.click('#mb .nb[data-tab="comp"]'); await page.click('#panel-body .subtabs button >> nth=1');
      await until(() => page.evaluate(() => document.querySelectorAll('#wb .coll-tile').length), (v) => v === 25);
      await page.click('#wb .coll-tile[data-k="3"]');
      const cs = () => page.evaluate(() => { const m = document.getElementById('modal'), sh = m.querySelector('.sheet'), im = sh.querySelector('.cl-art img');
        return { vis: !m.classList.contains('hidden'), w: sh.classList.contains('cl-w'), sm: sh.classList.contains('cl-sm'), t: sh.querySelector('h2')?.textContent || '', src: im?.getAttribute('src') || '', img: !!im && im.complete && im.naturalWidth > 0, dots: sh.querySelectorAll('.cl-awk i.on').length, ef: sh.querySelectorAll('.cl-ef > div:not(.cl-h)').length, lv: sh.querySelector('.cl-lv')?.textContent || '', no: !!sh.querySelector('.cl-no'), get: sh.querySelector('.cl-get')?.textContent || '', up: !!sh.querySelector('.btn.cl-up'), sc: sh.scrollHeight - sh.clientHeight }; });
      const nm = await page.evaluate(async () => (await import(new URL('js/s2/tables/collnames.js', location.href).href)).collName('pal', 3));
      const s1 = await until(cs, (v) => v.vis && v.img);
      ok(s1.vis && s1.w && s1.t === nm && s1.img && s1.src === 'art/s2/pal/p3.webp' && s1.dots === 1 && s1.ef === 2 && /Lv 4\/30/.test(s1.lv) && !s1.no, 'v620 가진 모음 칸 — 이름 · 큰 그림 · Lv · 각성 점 · 효과 둘 · 레벨 업', JSON.stringify(s1));
      ok(s1.sc <= 1, 'v620 모음 자세히 창 — 넘치지 않음(스크롤 없음)', `넘침 ${s1.sc}px`);
      await page.waitForTimeout(350); await page.mouse.click(4, 4);
      const s2 = await until(cs, (v) => !v.vis);
      ok(!s2.vis, 'v620 바깥을 누르면 닫힘');
      await page.click('#wb .coll-tile[data-k="0"]');
      const s3 = await until(cs, (v) => v.vis && v.no);
      ok(s3.vis && s3.sm && s3.no && s3.get === '뽑기로 얻어요' && s3.src === 'art/s2/pal/p0.webp' && !s3.up, 'v620 없는 모음 칸 — 그림자 · 등급 · 「뽑기로 얻어요」', JSON.stringify({ t: s3.t, get: s3.get }));
      await page.click('#modal .btn:has-text("닫기")'); await until(cs, (v) => !v.vis);
      await page.evaluate(() => { const P = window.__s2.g.S.colls.pal, T = JSON.parse(window.__t); P.eq = T.eq; P.own = T.own; delete window.__t; });
      await page.click('#panel-close'); await free(a0); }
    // v6xx 병기 · 동료 · 영물 뽑기 깃발(cg-) — 맨 위 등급 그림 셋이 뜬다 · 천장 글 = 엔진(지금 / PULL_PITY · 맨 위 등급 확정) · 확률 칩 = PULL_P · 모음 효과 합 · 「10번」 칸은 10장으로 10번
    { const a0 = await hold();
      const tb = await page.evaluate(async () => { const u = (p) => new URL(p, location.href).href, O = await import(u('js/s2/tables/option.js')), { COLLECTS } = await import(u('js/s2/game.js')), { GRADES } = await import(u('js/s2/tables/gear.js'));
        return { sys: COLLECTS, nm: COLLECTS.map((s) => ({ weapon: '병기', pal: '동료', relic: '영물' })[s] || s), pity: O.PULL_PITY, odds: O.PULL_P.map((x, i) => `${GRADES[i]}${+(x / 10).toFixed(1)}%`), top: GRADES[O.PULL_P.length - 1] }; });
      await page.evaluate(() => { const g = window.__s2.g, W = g.S.wallet, R = g.S.colls.relic; window.__t = JSON.stringify({ w: W['ticket:relic'] || 0, pity: R.pity, own: R.own, eq: R.eq }); W['ticket:relic'] = 12; R.pity = 57; R.own = { 0: { n: 1, awk: 2, lv: 1 }, 20: { n: 1, awk: 0, lv: 1 } }; });
      const want = await page.evaluate(async () => { const u = (p) => new URL(p, location.href).href, T = await import(u('js/s2/tables/s5.js')), { kindGrade, totalAwake } = await import(u('js/s2/grow/collect.js')), R = window.__s2.g.S.colls.relic, D = T.COLLECT.relic;   // 자세히 창과 같은 셈
        const v = Object.entries(R.own).reduce((a, [k, o]) => a + D.own[kindGrade('relic', +k)] * (1 + (o.awk * T.AWAKE_STEP_P) / 1000), 0) * (1 + Math.min(T.TOTAL_AWAKE_CAP, totalAwake(R) * T.TOTAL_AWAKE_P) / 1000); return `+${(v / 10).toFixed(1)}%`; });
      const cgs = (sys) => page.evaluate((sys) => { const c = document.querySelector('#wb > .card.cg'), C = window.__s2.g.S.colls[sys], ims = [...(c?.querySelectorAll('.cg-show img') || [])], pb = document.querySelector('#panel-body');
        return { first: document.querySelector('#wb > .card') === c, imgs: ims.map((m) => m.complete && m.naturalWidth > 0), src: ims.map((m) => m.getAttribute('src')).sort().join(), t: c?.querySelector('h3')?.textContent || '', pl: (c?.querySelector('.cg-pl')?.textContent || '').replace(/\s+/g, ''), bar: parseFloat(c?.querySelector('.cg-pity .achbar i')?.style.width), pity: C.pity,
          odds: [...(c?.querySelectorAll('.cg-odds span') || [])].map((s) => s.textContent).join(), tix: (c?.querySelector('.cg-tix')?.textContent || '').replace(/\s+/g, ''), w: window.__s2.g.S.wallet[`ticket:${sys}`] || 0, sum: c?.querySelector('.cg-sum')?.textContent || '', btns: [...(c?.querySelectorAll('.row.cg-tile .btn') || [])].map((b) => b.textContent).join(), main: c?.querySelector('.row.cg-tile.main .btn.primary')?.textContent || '', ov: pb.scrollWidth - pb.clientWidth }; }, sys);
      await page.click('#mb .nb[data-tab="comp"]');
      for (const [i, sys] of tb.sys.entries()) {
        await page.click(`#panel-body .subtabs button >> nth=${i}`);
        const cg = await until(() => cgs(sys), (v) => v.imgs.length === 3 && v.imgs.every(Boolean));
        ok(cg.first && cg.imgs.length === 3 && cg.imgs.every(Boolean) && cg.src === [0, 1, 2].map((k) => `art/s2/coll/${sys}-${k}.webp`).join() && cg.ov <= 0, `v6xx ${tb.nm[i]} 뽑기 깃발 — 맨 위 등급 그림 셋이 뜬다 · 옆으로 넘치지 않음`, `${cg.src} · 넘침 ${cg.ov}`);
        ok(cg.pl === `천장${cg.pity}/${tb.pity}${tb.top}품확정` && Math.abs(cg.bar - Math.min(100, (cg.pity / tb.pity) * 100)) < 0.01 && cg.odds === tb.odds.join() && cg.tix === `뽑기권${cg.w}장` && cg.btns === '1번,10번' && cg.main === '10번' && /뽑기$/.test(cg.t), `v6xx ${tb.nm[i]} 뽑기 깃발 — 천장 글 = 엔진 · 확률 칩 · 뽑기권 · 1번 / 10번(10번이 주 단추)`, `${cg.t} · ${cg.pl} · ${cg.odds} · ${cg.tix}`);
        if (sys === 'relic') ok(cg.sum === `모음 효과 합 체력 ${want}` && cg.pl === `천장57/${tb.pity}${tb.top}품확정`, 'v6xx 영물 — 모음 효과 합 = 자세히 창과 같은 셈 · 천장 57', `${cg.sum} · 기대 ${want}`);
      }
      await page.click('#wb .row .btn:has-text("10번")');
      await until(() => page.evaluate(() => document.querySelectorAll('.gx .gc').length), (v) => v === 10);
      const p1 = await page.evaluate(() => ({ w: window.__s2.g.S.wallet['ticket:relic'], n: document.querySelectorAll('.gx .gc').length, t: document.querySelector('.gx .gxt')?.textContent || '' }));
      ok(p1.w === 2 && p1.n === 10 && /영물 뽑기 10번/.test(p1.t), 'v6xx 영물 깃발 「10번」 → 뽑기권 10장 · 카드 열 장', JSON.stringify(p1));
      await page.click('.gx .skip'); await page.waitForTimeout(200); await page.click('.gx .skip').catch(() => {}); await page.waitForTimeout(200);
      const p2 = await until(() => cgs('relic'), (v) => v.tix === '뽑기권2장');
      ok(p2.tix === '뽑기권2장' && p2.pl === `천장${p2.pity}/${tb.pity}${tb.top}품확정` && p2.pity !== 57, 'v6xx 뽑은 뒤 깃발 — 뽑기권 · 천장이 엔진대로 바뀜', `${p2.tix} · ${p2.pl}`);
      await page.evaluate(() => { const g = window.__s2.g, R = g.S.colls.relic, T = JSON.parse(window.__t); g.S.wallet['ticket:relic'] = T.w; R.pity = T.pity; R.own = T.own; R.eq = T.eq; delete window.__t; });
      if (await page.isVisible('.gx')) await page.click('.gx .skip').catch(() => {});
      await page.click('#panel-close').catch(() => {}); await free(a0); }
    // v6xx 사냥터 따르는 무리 — 동료 다섯은 작은 무인으로 · 영물 셋은 짐승으로 무인 뒤를 따른다(오류 없음 · 그린 수)
    { const a0 = await hold(), e0 = errs.length;
      await page.evaluate(() => { const g = window.__s2.g, P = g.S.colls.pal, R = g.S.colls.relic; window.__t = JSON.stringify({ pe: P.eq, po: P.own, re: R.eq, ro: R.own });
        for (const k of [0, 3, 6, 14, 24]) P.own[k] ??= { n: 0, awk: 0, lv: 1 }; for (const k of [1, 7, 29]) R.own[k] ??= { n: 0, awk: 0, lv: 1 };
        P.eq = [0, 3, 6, 14, 24]; R.eq = [1, 7, 29]; });
      await page.waitForTimeout(1000);
      const fw = await until(() => page.evaluate(() => window.__s2.followers()), (v) => v.pals === 5 && v.relics === 3, 3000);
      ok(errs.length === e0 && fw.pals === 5 && fw.relics === 3, 'v6xx 사냥터 — 동료 5 · 영물 3이 무인 뒤를 따른다(오류 없음)', `${fw.pals} · ${fw.relics}${errs.length > e0 ? ` · ${errs.slice(e0).join(' ')}` : ''}`);
      await page.evaluate(() => { const g = window.__s2.g, T = JSON.parse(window.__t), P = g.S.colls.pal, R = g.S.colls.relic; P.eq = T.pe; P.own = T.po; R.eq = T.re; R.own = T.ro; delete window.__t; });
      await page.waitForTimeout(200);
      const f2 = await page.evaluate(() => { const g = window.__s2.g, n = (a) => a.filter((x) => x !== null && x !== undefined).length; return { ...window.__s2.followers(), p: Math.min(5, n(g.S.colls.pal.eq)), r: Math.min(3, n(g.S.colls.relic.eq)) }; });
      ok(f2.pals <= f2.p && f2.relics <= f2.r, 'v6xx 사냥터 — 되돌리면 장착한 수만큼만', JSON.stringify(f2));
      await free(a0); }
    // 외형 창 — 크게 움직이는 미리 보기 · 칸을 누르면 미리 보기만 바뀜 · 「이 외형으로」 → lookEq · 「장비대로」 / 칭호 창 — 카드 · 작은 오라 미리 보기 · 「달기」 · 「떼기」
    { const a0 = await hold();
      const keep = await page.evaluate(() => { const g = window.__s2.g, k = JSON.stringify({ sn: g.S.lookSeen || {}, lk: g.S.look || {}, t: g.S.titles || [], on: g.S.titleOn || null }); g.S.lookSeen = { ...g.lookSeen(), hat: Math.max(4, g.lookSeen().hat ?? -1) }; g.S.look = {}; return k; });
      await page.click('#mb .nb[data-tab="bag"]'); await sub('외형'); await page.waitForSelector('#wb .lk-cv');
      await until(() => page.evaluate(() => +document.querySelector('#wb .lk-cv')?.dataset.n || 0), (v) => v >= 3);
      const fr = () => page.evaluate(() => document.querySelector('#wb .lk-cv').toDataURL());
      const fa = await fr(); await page.waitForTimeout(350); const fb = await fr();
      const lk0 = await page.evaluate(() => ({ rows: document.querySelectorAll('#wb .lk-row').length, dim: document.querySelectorAll('#wb .lk-t.no').length, base: document.querySelectorAll('#wb .lk-seg button').length, go: document.querySelector('#wb .lk-go')?.disabled }));
      ok(fa !== fb && lk0.rows === 10 && lk0.base === 10 && lk0.dim > 0 && lk0.go === true, '외형 — 움직이는 큰 미리 보기(두 장면이 다름) · 부위 열 줄 · 「장비대로」 · 못 얻은 등급은 흐린 칸', JSON.stringify(lk0));
      const gr = await page.evaluate(() => ((window.__s2.g.lookEq().hat?.g ?? -1) === 4 ? 3 : 4));
      const e0 = await page.evaluate(() => document.querySelector('#wb .lk-cv').dataset.eq);
      await page.click(`#wb .lk-row[data-sl="hat"] .lk-t[data-gr="${gr}"]`);
      const e1 = await until(() => page.evaluate(() => ({ eq: document.querySelector('#wb .lk-cv').dataset.eq, real: window.__s2.g.lookEq().hat?.g ?? -1, pv: !!document.querySelector('#wb .lk-t.pv'), go: document.querySelector('#wb .lk-go').disabled })), (v) => v.eq !== e0);
      ok(e1.eq !== e0 && e1.real !== gr && e1.pv && !e1.go, '외형 — 칸을 누르면 미리 보기가 바로 바뀐다(아직 정하지 않음)', `${e0} → ${e1.eq}`);
      await page.click('#wb .lk-go');
      const e2 = await until(() => page.evaluate(() => ({ g: window.__s2.g.lookEq().hat?.g, s: window.__s2.g.S.look?.hat })), (v) => v.g === gr);
      ok(e2.g === gr && e2.s === gr, '외형 — 「이 외형으로」 → g.lookEq()가 바뀐다', JSON.stringify(e2));
      await page.click('#wb .lk-row[data-sl="hat"] .lk-seg button:text-is("장비대로")');
      ok(await until(() => page.evaluate(() => window.__s2.g.S.look?.hat === undefined), (v) => v), '외형 — 「장비대로」로 그 부위를 되돌린다');
      await page.click('#panel-close');
      const TN = await page.evaluate(async () => { const { TITLES } = await import(new URL('js/s2/tables/titles.js', location.href).href); const g = window.__s2.g; g.S.titles = [TITLES[0].name, '28일 개근']; g.S.titleOn = null; return TITLES.length; });
      await page.click('#mb .nb[data-tab="char"]'); await sub('칭호'); await page.waitForSelector('#wb .ttl-c');
      await until(() => page.evaluate(() => +document.querySelector('#wb .ttl-cv')?.dataset.n || 0), (v) => v >= 3);
      const ta = await page.evaluate(() => document.querySelector('#wb .ttl-cv').toDataURL()); await page.waitForTimeout(350);
      const t0 = await page.evaluate(() => ({ n: document.querySelectorAll('#wb .ttl-c').length, no: document.querySelectorAll('#wb .ttl-c.no').length, sw: document.querySelectorAll('#wb .ttl-sw').length, head: [...document.querySelectorAll('#wb .card h3')].map((h) => h.textContent).join(' | '), go: [...document.querySelectorAll('#wb .ttl-go')].map((b) => b.textContent), img: document.querySelector('#wb .ttl-cv').toDataURL() }));
      ok(t0.n === TN && t0.no === TN - 2 && t0.sw === TN && /칭호 수집 효과/.test(t0.head) && t0.go.length === 2 && t0.go.every((x) => x === '달기') && t0.img !== ta, '칭호 — 카드마다 빛깔 · 움직이는 오라 미리 보기 · 얻은 것만 「달기」', `${t0.n}장 · 잠김 ${t0.no}`);
      await page.click('#wb .ttl-c[data-name="28일 개근"] .ttl-go');
      const t1 = await until(() => page.evaluate(() => ({ on: window.__s2.g.S.titleOn, b: document.querySelector('#wb .ttl-c.on .ttl-go')?.textContent, d: document.querySelector('#wb .ttl-c.on .ttl-go')?.disabled })), (v) => v.on === '28일 개근' && v.b === '달고 있음');
      ok(t1.on === '28일 개근' && t1.b === '달고 있음' && t1.d, '칭호 — 「달기」 → g.S.titleOn · 카드가 「달고 있음」', JSON.stringify(t1));
      await page.click('#wb .row:has-text("다는 칭호") .btn:text-is("떼기")');
      ok(await until(() => page.evaluate(() => window.__s2.g.S.titleOn === null), (v) => v), '칭호 — 「떼기」');
      await page.click('#panel-close'); await page.waitForTimeout(150);
      const st0 = await page.evaluate(() => [...document.querySelectorAll('.ttl-cv')].map((c) => c.dataset.n).join()); await page.waitForTimeout(400);
      ok(await page.evaluate((x) => [...document.querySelectorAll('.ttl-cv')].map((c) => c.dataset.n).join() === x, st0), '외형 · 칭호 — 창을 닫으면 미리 보기 그리기가 멈춘다');
      await page.evaluate((k) => { const g = window.__s2.g, o = JSON.parse(k); g.S.lookSeen = o.sn; g.S.look = o.lk; g.S.titles = o.t; g.S.titleOn = o.on; }, keep);
      await free(a0); }
    // v605 대화 — 무림 → 대화: 오프라인이면 안내 글 · 입력 칸과 「보내기」 잠김 · 듣는 것 없음
    { const a0 = await hold();
      await page.click('.nb[data-tab="social"]'); await sub('대화'); await page.waitForSelector('#wchat');
      const ch = await page.evaluate(() => { const i = document.getElementById('wchat-in'), b = document.getElementById('wchat-go'); return { note: document.querySelector('#wchat .note')?.textContent || '', msgs: document.querySelectorAll('#wchat .wc-m').length, off: i.disabled, ph: i.placeholder, go: b.disabled, on: window.__s2.worldOn(), n: window.__s2.worldMsgs().length, head: document.querySelector('#wb .card h3')?.textContent || '' }; });
      ok(/오프라인이에요/.test(ch.note) && ch.msgs === 0 && /전체 대화/.test(ch.head), 'v605 대화(오프라인) — 안내 글', ch.note);
      ok(ch.off && ch.go && ch.ph === '오프라인' && ch.on === false && ch.n === 0, 'v605 대화(오프라인) — 입력 · 보내기 잠김 · 듣는 것 없음', JSON.stringify({ ph: ch.ph, on: ch.on }));
      await page.click('#panel-close'); await free(a0); }
    // 문파(오프라인) — 안내 띠(문파 그림 · 오프라인 표시) · 주는 것 다섯 · 큰 타일 셋(만들기 · 들어가기 · 찾기 — 잠김) · 찾기 목록 없음 · 옆으로 넘치지 않음
    { const a0 = await hold();
      await page.click('.nb[data-tab="social"]'); await sub('문파'); await page.waitForSelector('#wb.gd-wb .gd-hero');
      await page.waitForFunction(() => { const i = document.querySelector('.gd-hero-ic img'); return i && i.complete; }, null, { timeout: 4000 }).catch(() => {});
      const gd = await page.evaluate(() => { const pb = document.getElementById('panel-body'), btns = [...document.querySelectorAll('#wb .gd-tile .btn')], im = document.querySelector('.gd-hero-ic img');
        return { pic: !!im && im.naturalWidth > 0, st: document.querySelector('.gd-st')?.textContent || '', note: document.querySelector('.gd-hero .note')?.textContent || '', perks: [...document.querySelectorAll('.gd-perk b')].map((b) => b.textContent), perkTix: [...document.querySelectorAll('.gd-perk small')].filter((x) => /뽑기권/.test(x.textContent)).length,
          tiles: [...document.querySelectorAll('.gd-tile b')].map((b) => b.textContent), labels: btns.map((b) => b.textContent), shut: btns.every((b) => b.disabled), find: !!document.querySelector('#gd-find'), wide: pb.scrollWidth > pb.clientWidth + 1 }; });
      const sc = await scan();
      ok(gd.pic && /오프라인/.test(gd.st) && /서버에 있어요/.test(gd.note), '문파(오프라인) — 안내 띠 · 문파 그림 · 오프라인 표시', `${gd.pic} ${gd.st}`);
      ok(gd.perks.join() === '출석,토벌,수련,대화,문파 Lv,연공실,품앗이,겨루기' && gd.perkTix >= 5, '문파(오프라인) — 주는 것 여덟(실제 숫자 · v635 연공실 · 품앗이 · 겨루기)', gd.perks.join('/'));
      ok(gd.tiles.join() === '문파 만들기,코드로 들어가기,문파 찾기' && gd.labels.join() === '만들기,들어가기,찾기' && gd.shut && !gd.find, '문파(오프라인) — 큰 타일 셋 · 잠김 · 찾기 목록 없음', gd.labels.join('/'));
      ok(!gd.wide && sc.txt === '' && sc.bad.length === 0, '문파(오프라인) — 옆으로 넘치지 않음 · 이상한 글자 · 깨진 그림 없음', `${sc.txt} ${sc.bad.join(' ')}`);
      await page.click('#panel-close'); await free(a0); }
    // v594 알림 창 바깥 — 단추가 둘이면 고르지 않고 닫기만 / v605 설정 「진동 세기」는 진동이 되는 기기에서만 · v610 줄 그림 아이콘
    { const a0 = await hold();
      await page.click('#b-opt'); await page.waitForSelector('#wb .row:has(.name:text-is("진동"))');
      await page.waitForFunction(() => [...document.querySelectorAll('#wb .ico.pic img')].filter((i) => i.complete && i.naturalWidth > 0).length >= 8, null, { timeout: 8000 }).catch(() => {});   // 그림은 늦게(lazy) 뜬다 — 기다린 뒤 센다
      const sc = await scan();
      ok(sc.txt === '' && sc.bad.length === 0 && sc.up >= 8, 'v610 설정 창 — 이상한 글자 없음 · 줄 그림 아이콘이 뜬다', `그림 ${sc.up}/${sc.n} ${sc.txt} ${sc.bad.join(' ')}`);
      const VR = '#wb .row:has(.name:text-is("진동 세기"))', vib = await page.evaluate(() => typeof navigator.vibrate === 'function');
      const vd = () => page.evaluate(() => [...document.querySelectorAll('#wb .row')].find((r) => r.querySelector('.name')?.textContent === '진동 세기')?.querySelector('.desc')?.textContent || '');
      const v0 = await vd(); const vs = [v0];
      if (vib) for (let i = 0; i < 3; i++) { const prev = vs[vs.length - 1]; await page.click(`${VR} .btn:text-is("바꾸기")`); vs.push(await until(vd, (v) => v !== prev && v !== '', 2000)); }
      ok(vib ? (!!v0 && /울리는 길이 ×[\d.]+/.test(v0) && new Set(vs.slice(0, 3)).size === 3 && vs[3] === v0) : v0 === '', 'v605 「진동 세기」 — 진동이 되는 기기에서만 · 세 단계 한 바퀴', `${vib ? '진동 됨' : '진동 없음'} · ${vs.join(' → ')}`);
      const k0 = await page.evaluate(() => { window.__keep = 1; return { lv: window.__s2.g.S.hero.lv, kills: window.__s2.g.S.kills }; });
      await page.click('#wb .row:has(.name:text-is("새로 시작")) .btn'); await page.waitForSelector('#modal:not(.hidden) .btn-row .btn >> nth=1');
      const m0 = await page.evaluate(() => ({ t: document.querySelector('#modal h2')?.textContent || '', b: [...document.querySelectorAll('#modal .btn-row .btn')].map((x) => x.textContent) }));
      await page.waitForTimeout(400); await page.mouse.click(4, 4);
      await until(() => page.evaluate(() => document.getElementById('modal').classList.contains('hidden')), (v) => v);
      await page.waitForTimeout(300);   // 「예」였다면 여기서 새로 읽힌다
      const m1 = await page.evaluate(() => ({ hid: document.getElementById('modal').classList.contains('hidden'), keep: window.__keep === 1, lv: window.__s2.g.S.hero.lv, kills: window.__s2.g.S.kills, panel: document.getElementById('panel').classList.contains('open') }));
      ok(m0.b.join() === '아니요,예' && m1.hid && m1.keep && m1.lv >= k0.lv && m1.kills >= k0.kills && m1.panel, 'v594 단추가 둘인 알림 창 — 바깥을 누르면 고르지 않고 닫힌다(새로 시작되지 않음)', `${m0.t} [${m0.b.join(' · ')}]`);
      await page.click('#panel-close'); await free(a0); }
    // v595 친구에게 알리기 — 설정에서 누르면 게임 주소(폴더까지)를 공유 · 복사
    { await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); });
      await page.click('#b-opt'); await page.waitForTimeout(300);
      const row = await page.$('#wb .row:has-text("친구에게 알리기") .btn');
      if (row) { await row.click(); await page.waitForTimeout(400); }
      const u = await page.evaluate(() => window.__s2.shareLast());
      ok(!!row && /^https?:\/\/[^?#]+\/$/.test(u), 'v595 친구에게 알리기 → 게임 주소', u);
      if (await page.isVisible('#modal .sheet')) { await page.click('#modal .btn'); await page.waitForTimeout(200); }
      await page.click('#panel-close'); await page.waitForTimeout(200); }
    // 설정 정리(op-) — 묶음 다섯이 차례대로 · 맨 아래 판 번호 = BUILD · 스위치를 누르면 설정과 모습(금빛 · aria-checked)이 함께 바뀜 · 새로 시작은 붉은 줄
    { await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); });
      await page.click('#b-opt'); await page.waitForSelector('#wb .op-sec');
      const SR = '#wb .row:has(.name:text-is("피해 측정기"))';
      const os = () => page.evaluate(() => { const b = [...document.querySelectorAll('#wb .row')].find((r) => r.querySelector('.name')?.textContent === '피해 측정기')?.querySelector('.btn'); let o = {}; try { o = JSON.parse(localStorage.getItem('ifu.s2.opt') || '{}'); } catch { /* 없음 */ }
        return { dps: !!o.dps, on: !!b?.classList.contains('on'), aria: b?.getAttribute('role') === 'switch' ? b.getAttribute('aria-checked') : 'x', txt: b?.textContent || '', bg: b ? getComputedStyle(b).backgroundImage : '' }; });
      const o0 = await page.evaluate(async () => ({ heads: [...document.querySelectorAll('#wb .op-sec > h3')].map((h) => h.firstChild.textContent.trim()), foot: document.querySelector('#wb .op-foot .op-ver')?.textContent || '', build: (await import(new URL('js/data.js', location.href).href)).BUILD, last: document.querySelector('#wb').lastElementChild?.className || '', danger: !!document.querySelector('#wb .row.op-danger .name')?.textContent.includes('새로 시작'), sws: document.querySelectorAll('#wb .btn.op-sw').length, sw: document.getElementById('panel-body').scrollWidth - document.getElementById('panel-body').clientWidth }));
      ok(/^방치 · 절전\|화면\|진동\|계정 · 저장\|알림 · 소식(\|자판)?$/.test(o0.heads.join('|')) && o0.last === 'op-foot' && o0.danger && o0.sws >= 6 && o0.sw <= 1, '설정 — 묶음 여섯 차례대로(자판은 마우스 쓰는 기기만) · 스위치 · 새로 시작 붉은 줄 · 맨 아래 꼬리', JSON.stringify(o0));
      ok(/^ifu-v\d+$/.test(o0.foot) && o0.foot === o0.build, '설정 꼬리 판 번호 = BUILD', `${o0.foot} / ${o0.build}`);
      const s0 = await os(); await page.click(`${SR} .btn`); const s1 = await until(os, (v) => v.dps !== s0.dps, 2000); await page.click(`${SR} .btn`); const s2 = await until(os, (v) => v.dps === s0.dps, 2000);
      const fit = (s) => s.on === s.dps && s.aria === String(s.dps) && s.txt === (s.dps ? '켜짐' : '꺼짐') && (s.dps ? s.bg.includes('gradient') : !s.bg.includes('gradient'));
      ok(s1.dps !== s0.dps && fit(s0) && fit(s1) && fit(s2) && s2.dps === s0.dps, '설정 스위치 — 누르면 설정 · 금빛 · 켜짐/꺼짐이 함께 바뀌고 다시 누르면 돌아옴', JSON.stringify([s0, s1, s2].map((s) => `${s.txt}/${s.aria}/${s.on ? '금' : '회'}`)));
      await page.click('#panel-close'); await page.waitForTimeout(200); }
    // v594 알림 창 바깥을 누르면 닫힌다
    { await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); });
      await page.evaluate(() => { window.__s2.g.S.newsV = 540; window.__s2.newsCheck(); }); await page.waitForSelector('#toast .toast.act', { timeout: 15000 }).catch(() => {}); await page.click('#toast .toast.act').catch(() => {}); await page.waitForSelector('#modal:not(.hidden) .news-i', { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(500);   // 결과 창이 떠 있으면 닫힌 뒤에 뜬다
      ok(await page.isVisible('#modal .sheet'), 'v594 알림 창이 뜸');
      await page.mouse.click(4, 4); await page.waitForTimeout(300);
      ok(!(await page.isVisible('#modal .sheet')) && await page.evaluate(() => window.__s2.g.S.newsV >= 594), 'v594 바깥을 누르면 닫힘(확인과 같게)'); }
    // v593 자동 성장 — 은자 쓰기를 끄면 강화를 건너뛴다
    { const enhSum = () => page.evaluate(() => Object.values(window.__s2.g.S.gear.slots).reduce((a, x) => a + (x.enh || 0), 0));
      await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); });
      const w0 = await page.evaluate(() => { const W = window.__s2.g.S.wallet, o = { gold: W.gold, stone: W['item:stone'], tk: {} }; for (const k of Object.keys(W)) if (k.startsWith('ticket:')) { o.tk[k] = W[k]; W[k] = 0; } W.gold = 1e12; W['item:stone'] = 5000; return o; });
      await page.click('#b-opt'); await page.waitForTimeout(200);
      ok(!(await page.$('#wb .row:has-text("은자 쓰기")')), 'v593 자동 성장이 꺼져 있으면 은자 쓰기 줄이 없다');
      await page.click('#wb .row:has-text("자동 성장(방치)") .btn'); await page.waitForTimeout(200);
      await page.click('#wb .row:has-text("은자 쓰기") .btn'); await page.waitForTimeout(200); await page.click('#panel-close');
      const e0 = await enhSum();
      await page.evaluate(() => window.__s2.agTest()); await page.waitForTimeout(800);
      ok((await enhSum()) === e0, 'v593 은자 쓰기를 끄면 강화하지 않는다');
      await page.evaluate((w) => { const W = window.__s2.g.S.wallet; W.gold = w.gold; W['item:stone'] = w.stone; Object.assign(W, w.tk); }, w0);
      await page.click('#b-opt'); await page.waitForTimeout(200);
      if ((await page.textContent('#wb .row:has-text("은자 쓰기") .btn')).includes('꺼짐')) { await page.click('#wb .row:has-text("은자 쓰기") .btn'); await page.waitForTimeout(300); }
      if ((await page.textContent('#wb .row:has-text("자동 성장(방치)") .btn')).includes('켜짐')) { await page.click('#wb .row:has-text("자동 성장(방치)") .btn'); await page.waitForTimeout(300); }
      ok((await page.textContent('#wb .row:has-text("자동 성장(방치)") .btn')).includes('꺼짐'), 'v593 시험 뒤 자동 성장 끔');
      await page.click('#panel-close'); await page.waitForTimeout(200); }
    // v590 절전에서 돌아오면 그동안 얻은 것을 한 줄로
    { await page.evaluate(() => { window.__s2.saverStart(); window.__s2.saverAge(3 * 60000); }); await page.waitForTimeout(300);
      await page.mouse.click(5, 200); await page.waitForTimeout(400);
      const sm = await page.evaluate(() => window.__s2.saverSum());
      ok(/^절전 3분 — /.test(sm) && /처치 \+/.test(sm) && /은자 \+/.test(sm), 'v590 절전 결과 한 줄', sm);
      await page.evaluate(() => { window.__s2.saverStart(); }); await page.mouse.click(5, 200); await page.waitForTimeout(300);
      ok((await page.evaluate(() => window.__s2.saverSum())) === sm, 'v590 1분 안 되면 결과 안 띄움'); }
    // v588 자동 성장 — 설정에서 켜면 1분마다(시험은 바로) 뽑기권을 쓰고 기록에 남긴다
    { const keep = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'] || 0);
      const t0 = await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); g.S.wallet['ticket:gear'] = 12; return g.S.gacha.pulls; });
      await page.click('#b-opt'); await page.waitForTimeout(200);
      await page.click('#wb .row:has-text("자동 성장") .btn'); await page.waitForTimeout(200); await page.click('#panel-close');
      // v645 자동 성장은 두목전 · 던전 · 창이 열린 동안 쉰다 — 레벨이 낮을 땐 자주 올라 자동 두목 도전이 그때마다 다시 붙어 0.8초 틈을 놓쳤다(3/60번) → 이 시험 동안 자동 도전을 끈다
      const auto0 = await page.evaluate(() => { const T = window.__s2.g.stage(), a = T.auto; T.auto = false; return a; });
      for (let k = 0; k < 6; k++) { await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); document.getElementById('rout')?.click(); window.__s2.agTest(); }); await page.waitForTimeout(800); if ((await page.evaluate(() => window.__s2.g.S.gacha.pulls)) > t0) break; }
      const t1 = await page.evaluate(() => ({ p: window.__s2.g.S.gacha.pulls, w: window.__s2.g.S.wallet['ticket:gear'], b: !!window.__s2.g.bossFight, d: !!window.__s2.g.dg, m: !document.querySelector('#modal').classList.contains('hidden'), win: document.body.classList.contains('winopen'), sv: window.__s2.saverOn(), o: JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => /opt/i.test(k))) || '{}').autoGrow }));
      await page.evaluate((a) => { window.__s2.g.stage().auto = a; }, auto0);
      ok(t1.p >= t0 + 12 && t1.w < 10, 'v588 자동 성장 켜면 뽑기권을 쓴다(받은 보상 몫까지 · v635 같은 차례에 받은 봇짐 · 우편 몫 몇 장은 다음 차례에)', JSON.stringify({ t0, t1 }));
      await page.click('#b-opt'); await page.waitForTimeout(200); await page.click('#wb .row:has-text("자동 성장") .btn'); await page.waitForTimeout(200); await page.click('#panel-close');
      await page.evaluate((k) => { window.__s2.g.S.wallet['ticket:gear'] = k; }, keep); }   // 뒤 시험(뽑기권 10장)이 쓰게 되돌림
    // v578 절전 — 오래 손대지 않으면 어둡게 · 누르면 돌아옴(사냥은 그대로)
    await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); window.__s2.saverTest(); }); await page.waitForTimeout(600);
    const k0 = await page.evaluate(() => window.__s2.g.S.kills);
    ok(await page.isVisible('#saver'), 'v578 오래 손대지 않으면 절전 화면');
    await page.waitForTimeout(2500); const k1 = await page.evaluate(() => window.__s2.g.S.kills);
    await page.mouse.click(5, 200); await page.waitForTimeout(300);
    ok(!(await page.isVisible('#saver')) && k1 >= k0, 'v578 누르면 돌아옴 · 절전 중에도 사냥', `${k0} → ${k1}`);
    // v584 길잡이를 다 끝내면 왼쪽 칸에 오늘 할 일 다음 것 · 누르면 그 창
    { const saved = await page.evaluate(() => JSON.stringify(window.__s2.g.S.q.guide));
      await page.evaluate(() => { const G = window.__s2.g.S.q.guide; for (const k of Object.keys(G)) { G[k].done = true; G[k].got = true; } for (let i = 1; i <= 40; i++) G[`g${i}`] = { p: 99, done: true, got: true }; window.__s2.g.S.gChk = -1; window.__s2.g.achSync(); Object.assign(window.__s2.g.S.q.loop, { id: 'kill', p: 0, done: false }); });
      await page.waitForTimeout(500);
      ok(/잇는 임무/.test(await page.textContent('#qc')) && !(await page.getAttribute('#qc', 'class') || '').includes('hidden'), 'v584 길잡이 끝 → 칸이 남는다(v827 잇는 임무 — 전에는 오늘 할 일 다음 것)', await page.textContent('#qc'));
      if (await page.isVisible('#qc')) { await page.click('#qc'); await page.waitForTimeout(300); ok(await page.isVisible('#panel.open'), 'v584 누르면 그 창'); await page.click('#panel-close').catch(() => {}); }
      await page.evaluate((sv) => { window.__s2.g.S.q.guide = JSON.parse(sv); delete window.__s2.g.S.q.loop; }, saved); await page.waitForTimeout(300); }
    // v544 오늘 할 일 — 임무 → 오늘: 줄 여덟 · 「가기」→ 그 창
    await page.click('#mb .nb[data-tab="town"], .ib[data-tab="town"], [data-tab="town"] >> nth=0'); await page.waitForTimeout(200);
    await page.click('#panel-body .subtabs button:has-text("오늘")'); await page.waitForTimeout(200);
    ok((await page.$$('#wb .td-row')).length === 9 && /오늘 할 일/.test(await page.textContent('#panel-body')), 'v544 오늘 할 일 — 아홉 줄(v549 문파 출석)');
    ok(await page.isVisible('#wb .td-chest') && /개 더 하면 열려요/.test(await page.textContent('#wb .td-chest')), 'v545 하루 상자(아직 잠김)');
    await page.click('#wb .td-row:has-text("대결") .btn:has-text("가기")'); await page.waitForTimeout(200);
    ok(/대결 점수/.test(await page.textContent('#panel-body')), 'v544 「가기」 → 대결 창');
    // 대결 칸(duel-) — 상대 카드마다 작은 모습(그려진 캔버스) · 쉬움/비슷/어려움 · 이기면/지면 점수 · 「도전」 → 3·2·1 → 결과 카드 · 횟수 줄어듦 · 「다시」 · 누르면 건너뛰기
    { await page.waitForTimeout(300);
      const L = await page.evaluate(() => { const cs = [...document.querySelectorAll('#wb .duel-opp')]; return { n: cs.length, cv: cs.filter((c) => { const v = c.querySelector('canvas.duel-cv'); if (!v) return false; const d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data; for (let i = 3; i < d.length; i += 16) if (d[i]) return true; return false; }).length, chip: cs.every((c) => /^승률 \d+%$/.test(c.querySelector('.duel-chip')?.textContent || '')), sd: cs.every((c) => /승 \+\d+.*패 -\d+/.test(c.querySelector('.duel-sd')?.textContent || '')), btn: cs.every((c) => c.querySelector('.btn.primary')?.textContent === '도전'), tier: document.querySelector('#wb .duel-tier')?.textContent || '', tries: document.querySelectorAll('#wb .duel-tries i').length }; });
      ok(L.n === 3 && L.cv === 3 && L.chip && L.sd && L.btn && !!L.tier && L.tries === 5, '대결 칸 — 상대 카드 셋(그려진 모습 · 난이도 칩 · 승/패 점수 · 도전) · 등급 · 남은 횟수 점', JSON.stringify(L));
      const used = () => page.evaluate(() => { const P = window.__s2.g.S.pvp || {}; return P.day === String(window.__s2.dayKey(Date.now())) ? P.used : 0; });
      const u0 = await used();
      await page.click('#wb .duel-opp .btn:has-text("도전") >> nth=0'); await page.waitForTimeout(100);
      const ph0 = await page.evaluate(() => document.querySelector('.duel')?.dataset.phase);
      ok(await page.isVisible('.duel') && ph0 === 'intro' && /^[321]$|비무 시작/.test(await page.textContent('.duel .dl-mid')) && (await page.$$('.duel .dl-side .dl-bar i')).length === 2, '「도전」 → 대결 화면: 3·2·1 비무 시작 · 이름판 체력 막대 둘', ph0);
      const ph1 = await until(() => page.evaluate(() => document.querySelector('.duel')?.dataset.phase), (p) => p === 'result', 20000);
      ok(ph1 === 'result' && await page.isVisible('.duel .duel-res.on') && /^(승|패)/.test(await page.textContent('.duel .duel-wl')) && /점수 \d+ → \d+/.test(await page.textContent('.duel .duel-dd')) && await page.isVisible('.duel .duel-tp') && await used() === u0 + 1, '끝까지 보면 결과 카드(승/패 · 점수 · 등급 막대) · 오늘 횟수 +1', `${u0} → ${await used()}`);
      await page.click('.duel .duel-again'); await page.waitForTimeout(150);
      await page.waitForSelector('.duel[data-phase="intro"], .duel[data-phase="fight"]'); await page.mouse.click(30, Math.round(H / 2)); await page.waitForTimeout(150);
      ok(await page.evaluate(() => document.querySelector('.duel')?.dataset.phase) === 'result' && await page.isVisible('.duel .duel-res.on') && await used() === u0 + 2, '「다시」 → 한 판 더(횟수 +1) · 누르면 건너뛰기 → 바로 결과 카드');
      await page.click('.duel .duel-close'); await page.waitForTimeout(150);
      ok(!(await page.$('.duel')), '「닫기」 → 대결 화면 닫힘'); }
    await page.click('#panel-close').catch(() => {}); await page.waitForTimeout(200);
    // v543 모두 강화 — 장비 → 강화·성혼 「모두 강화」 → 결과 창(칸마다 전 → 후)
    await page.evaluate(() => { const W = window.__s2.g.S.wallet; W.gold = 1e9; W['item:stone'] = 2000; });
    await page.click('#mb .nb[data-tab="bag"]'); await page.waitForTimeout(200);
    await page.click('#panel-body .subtabs button:has-text("강화")'); await page.waitForTimeout(200);
    const e0 = await page.evaluate(() => Object.values(window.__s2.g.S.gear.slots).reduce((a, x) => a + x.enh, 0));
    await page.click('#wb .row:has-text("모두 강화") .btn:has-text("모두 강화")'); await page.waitForTimeout(500);
    const e1 = await page.evaluate(() => Object.values(window.__s2.g.S.gear.slots).reduce((a, x) => a + x.enh, 0));
    ok(e1 > e0 && await page.isVisible('#modal .ea-list') && (await page.$$('#modal .ea-r')).length > 0, 'v543 모두 강화 → 결과 창', `${e0} → ${e1}`);
    await page.click('#modal .btn:has-text("확인")'); await page.waitForTimeout(200);
    await page.click('#panel-close').catch(() => {});
    // v626 강화·성혼(en-) — 칸 카드 수 = 칸 수 · 그림이 뜬다 · 열면 성공 고리(%) · 강화하면 보이는 단계가 오른다 · 파괴된 칸은 「복구」 · 옆 넘침 없음
    { const sl = await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear, W = g.S.wallet; W.gold = 1e9; W['item:stone'] = 2000; if (!Object.keys(G.slots).some((s) => G.eq[s])) g.pullGear(10);
        const s = Object.keys(G.slots).find((k) => G.eq[k]); Object.assign(G.slots[s], { enh: 0, broken: 0 }); return s; });
      await page.click('#mb .nb[data-tab="bag"]'); await page.waitForTimeout(200);
      await sub('강화·성혼'); await page.waitForTimeout(300);
      const en = await page.evaluate(async () => { const g = window.__s2.g, W = document.querySelector('#wb'), imgs = [...W.querySelectorAll('.en-card .en-ic img, .en-mat img')];
        await Promise.all(imgs.map((i) => (i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3000); }))));
        return { cards: W.querySelectorAll('.en-card').length, slots: Object.keys(g.S.gear.slots).length, mats: W.querySelectorAll('.en-mat').length, imgs: imgs.length, bad: imgs.filter((i) => !i.naturalWidth).map((i) => i.src.split('/').pop()),
          all: !!W.querySelector('.row.en-all .btn'), open: [...W.querySelectorAll('.en-card > .btn')].filter((b) => b.textContent === '열기').length, over: Math.max(W.scrollWidth - W.clientWidth, document.documentElement.scrollWidth - innerWidth) }; });
      ok(en.cards === en.slots && en.mats === 4 && en.imgs === en.slots + 4 && !en.bad.length && en.all && en.open === en.slots && en.over <= 1, 'v626 강화·성혼 칸 카드: 칸 수만큼 · 장비 · 재료 그림이 뜬다 · 「모두 강화」 · 칸마다 「열기」 · 넘침 없음', JSON.stringify(en));
      await page.click(`#wb .en-card[data-slot="${sl}"] > .btn`); await page.waitForSelector('#modal:not(.hidden) .en-ring');
      const m0 = await page.evaluate(() => { const M = document.querySelector('#modal .sheet'), im = M.querySelector('.en-big img'); return { ring: M.querySelector('.en-ring b')?.textContent || '', lv: M.querySelector('.en-nums .en-cur')?.textContent || '', img: !!im && im.complete && im.naturalWidth > 0, over: M.scrollWidth - M.clientWidth }; });
      ok(/^\d+(\.\d)?%$/.test(m0.ring) && m0.lv === '+0' && m0.img && m0.over <= 1, 'v626 칸 「열기」 → 강화 창: 큰 그림 · 성공 고리 % · 지금 +0', JSON.stringify(m0));
      await page.click('#ep-e1'); await page.waitForTimeout(150);
      const skipEn = () => page.evaluate(() => document.querySelector('#modal .forge')?.click());
      await skipEn(); await page.waitForTimeout(120); await skipEn(); await page.waitForTimeout(60);
      const m1 = await page.evaluate(() => ({ lv: document.querySelector('#modal .en-nums .en-cur')?.textContent || '', fl: !!document.querySelector('#modal .en-big.en-fl') }));
      ok(m1.lv === '+1' && m1.fl, 'v626 강화(성공 100%) → 창의 단계가 +1로 · 큰 그림 금빛 번쩍', JSON.stringify(m1));
      await page.click('#ep-close'); await page.waitForTimeout(150);
      ok(await page.evaluate((s) => document.querySelector(`#wb .en-card[data-slot="${s}"] .en-lv`)?.textContent, sl) === '+1', 'v626 칸 카드도 +1로');
      await page.evaluate((s) => { const g = window.__s2.g; Object.assign(g.S.gear.slots[s], { broken: 16, star: 0 }); g.S.wallet['item:restore'] = 1; }, sl);
      await sub('장착'); await sub('강화·성혼');
      ok(await page.isVisible(`#wb .en-card.en-brk[data-slot="${sl}"] .en-bk`), 'v626 파괴된 칸 카드에 「파괴」 덮개');
      await page.click(`#wb .en-card[data-slot="${sl}"] > .btn`); await page.waitForSelector('#modal:not(.hidden) #ep-rs');
      await page.click('#ep-rs'); await page.waitForTimeout(150);
      const rs = await page.evaluate((s) => { const g = window.__s2.g, S = g.S.gear.slots[s]; return { broken: S.broken, star: S.star, left: g.S.wallet['item:restore'] || 0, txt: document.querySelector('#modal .en-nums .en-scur')?.textContent || '', btn: !!document.querySelector('#modal #ep-rs') }; }, sl);
      ok(!rs.broken && rs.star === 13 && rs.left === 0 && rs.txt === '★13' && !rs.btn, 'v626 「복구」 → 복구 주문서 1장 · ★13으로 되살아남', JSON.stringify(rs));
      await page.click('#ep-close'); await page.waitForTimeout(150);
      await page.click('#panel-close').catch(() => {}); }
    // v631 장비 — 재료 창(얻는 곳 · 가기 · 부족) · 끼면 전투력 차이 배지 · 좋은 순 · 저절로 낀 것 알림 · 장착 창 NEW · 뽑기 결과 장착 표시
    { await page.click('#panel-close').catch(() => {});
      await page.evaluate(() => { const g = window.__s2.g, W = g.S.wallet; W.gold = 1e9; W['item:stone'] = 5; if (g.bossFight) g.endChallenge(false); g.stage().auto = false; if (!Object.values(g.S.gear.eq).some(Boolean)) g.pullGear(10); g.feed.length = 0; });
      await page.click('#mb .nb[data-tab="bag"]'); await page.waitForTimeout(200); await sub('강화·성혼');
      const m0 = await page.evaluate(() => [...document.querySelectorAll('#wb .gq-mat')].map((b) => b.dataset.gqmat).join(','));
      await page.click('#wb .gq-mat[data-gqmat="item:stone"]'); await page.waitForSelector('#modal:not(.hidden) .gq-src');
      const mp = await page.evaluate(() => { const M = document.querySelector('#modal .sheet'); return { head: M.querySelector('.gq-mh b')?.textContent || '', have: M.querySelector('.gq-mh small')?.textContent || '', n: M.querySelectorAll('.gq-sr').length, go: M.querySelectorAll('.gq-sr .gq-go').length, t: [...M.querySelectorAll('.gq-sr > span b')].map((b) => b.textContent).join('/'), over: M.scrollWidth - M.clientWidth }; });
      ok(m0 === 'gold,item:stone,item:restore,item:shard' && /^강화석 — 장비 강화/.test(mp.head) && mp.have === '가진 5개' && mp.n >= 8 && mp.go === mp.n && /분해/.test(mp.t) && /단련동/.test(mp.t) && mp.over <= 1, 'v631 재료 칩 넷 → 강화석 창: 무엇에 쓰나 · 가진 수 · 얻는 곳마다 「가기」', `${m0} · ${mp.head} · ${mp.have} · ${mp.t}`);
      await page.click('#modal .gq-sr:has-text("장비 분해") .gq-go');
      const k1 = await until(() => page.evaluate(() => ({ key: document.getElementById('panel-body').dataset.key, modal: !document.getElementById('modal').classList.contains('hidden') })), (v) => v.key === 'bag:3' && !v.modal);
      ok(k1.key === 'bag:3' && !k1.modal, 'v631 「가기」 → 그 창(장비 분해 → 가방)', JSON.stringify(k1));
      // v645 창은 사냥 사건(장비가 떨어짐 …)마다 다시 그려진다 — 누르는 사이 단추가 바뀌면 클릭이 사라져 강화 창이 안 떴다(8초 넘김) → 그 순간의 단추를 직접 누르고 · 안 뜨면 한 번 더
      await sub('강화·성혼'); if (!(await page.isVisible('#wb .en-card:not(.empty) > .btn')) || (await page.evaluate(() => document.getElementById('panel-body').dataset.key)) !== 'bag:2') { await page.evaluate(() => window.__s2.openKey('gear:2')); await until(() => page.evaluate(() => document.getElementById('panel-body').dataset.key), (k) => k === 'bag:2');   /* v679 창 열쇠는 bag:2(창:탭) */ await page.waitForSelector('#wb .en-card:not(.empty) > .btn'); }   // v672 탭이 바뀐 줄 알았는데 장착 칸(bag:0)으로 돌아가 있던 흔들림 — 열쇠까지 확인   // v666 「가기」 뒤 탭 누름이 사라져 장착 칸(bag:0)에 머물던 흔들림
      await tap('#wb .en-card:not(.empty) > .btn', '#modal:not(.hidden) .en-ring');   // v679 빈 칸의 「열기」는 장착 칸(bag:0)으로 가는 게 맞다 — 그래서 흔들렸다
      const nr = await page.evaluate(() => { const r = document.querySelector('#modal .need-r.no[data-gqmat="item:stone"]'); return r ? r.textContent : ''; });
      await page.click('#modal .need-r[data-gqmat="item:stone"]'); await page.waitForSelector('#modal:not(.hidden) .gq-mh');
      const sh = await page.evaluate(() => ({ s: document.querySelector('#modal .gq-short')?.textContent || '', back: [...document.querySelectorAll('#modal .btn-row .btn')].some((b) => b.textContent === '돌아가기') }));
      ok(/부족 \d+/.test(nr) && /^부족 — \d+개 더 필요$/.test(sh.s) && sh.back, 'v631 강화 창 재료 줄 — 모자라면 「부족 n」 · 누르면 재료 창(부족 — n개 더) · 「돌아가기」', `${nr} · ${sh.s}`);
      await page.evaluate(() => [...document.querySelectorAll('#modal .btn-row .btn')].find((b) => b.textContent === '돌아가기').click());
      ok(await page.isVisible('#modal:not(.hidden) .en-ring'), 'v631 「돌아가기」 → 강화 창으로');
      await page.click('#ep-close'); await page.waitForTimeout(150);
      // 가방 — 끼면 전투력 차이(▲ 초록 · ▼ 빨강) · 좋은 순 맨 앞 = 가장 센 것 · 부위를 고르면 낀 것은 「장착 중」
      const U = await page.evaluate(() => { const G = window.__s2.g.S.gear, u = 9.5e8 + Math.floor(Math.random() * 1e6); G.bag.splice(40);   // v634 가방이 60칸을 넘으면 맨 뒤(범품)가 안 보여 — 줄여 두고 본다
        // v643 신발 칸이 비어 있으면 범품도 「▲」(낀 것보다 좋음)라 가끔 걸렸다 — 양품 신발을 끼워 두고 본다
        { const S2 = window.__s2.g, cur = G.eq.shoes; if (!cur || S2.gearPw(cur) < S2.gearPw({ uid: 1, slot: 'shoes', g: 1, up: 0, subs: [{ k: 'hpP', v: 10 }], rr: 0, lock: false })) { G.eq.shoes = { uid: u + 2, slot: 'shoes', g: 1, up: 0, subs: [{ k: 'hpP', v: 10 }], rr: 0, lock: false }; S2.dirtyStats = true; } }
        G.bag.push({ uid: u, slot: 'shoes', g: 6, up: 1, subs: [{ k: 'atkL1', v: 80 }, { k: 'crit', v: 40 }], rr: 0, lock: false }, { uid: u + 1, slot: 'shoes', g: 0, up: 0, subs: [], rr: 0, lock: false }); return u; });
      await sub('가방'); await page.click('#wb .gr-so:text-is("좋은 순")'); await page.waitForTimeout(150);
      const bg = await page.evaluate((u) => { const t = (x) => document.querySelector(`#wb .inv-tile[data-uid="${x}"]`); return { up: t(u)?.querySelector('.gq-dp.up')?.textContent || '', dn: t(u + 1)?.querySelector('.gq-dp')?.className || '', first: document.querySelector('#wb .inv-tile')?.dataset.uid === String(u), all: document.querySelectorAll('#wb .inv-tile').length, badge: document.querySelectorAll('#wb .inv-tile .gq-dp, #wb .inv-tile .gq-on').length, gp: window.__s2.g.gearPw(window.__s2.g.S.gear.bag.find((x) => x.uid === u)) - window.__s2.g.gearVal() }; }, U);
      ok(/^▲ \+\S+$/.test(bg.up) && /gq-dp (dn|eq)/.test(bg.dn) && bg.first && bg.badge === bg.all && bg.gp > 0, 'v631 가방 — 칸마다 종합 차이 배지(▲ 초록 · ▼ 빨강) · 「좋은 순」 맨 앞이 가장 센 것', `${bg.up} · ${bg.dn} · 배지 ${bg.badge}/${bg.all}`);
      await page.click('#wb .chip:has-text("신발")'); await page.waitForTimeout(150);
      const on = await page.evaluate(() => { const t = document.querySelector('#wb .inv-tile'); return { on: t?.querySelector('.gq-on')?.textContent || '', eq: window.__s2.g.S.gear.eq.shoes?.uid, uid: t?.dataset.uid }; });
      ok(!on.eq || (on.on === '장착 중' && String(on.eq) === on.uid), 'v631 부위를 고르면 낀 것이 맨 앞 「장착 중」', JSON.stringify(on));
      await page.click('#wb .chip:has-text("전부")'); await page.click('#wb .gr-so:text-is("등급순")');
      // ▲ 칸(가방에 더 좋은 것) — 비교 창 맨 위에 전투력 차이
      await sub('장착');
      const cs = '#wb .eqcell:has(img[alt="신발"])';
      ok(await page.evaluate((s) => document.querySelector(s)?.classList.contains('gr-has-up'), cs), 'v631 ▲ 표시는 같은 잣대(실제 전투력)');
      await page.click(cs); await page.waitForSelector('#wb .gr-cmp .gq-top');
      const tp = await page.evaluate(() => { const t = document.querySelector('#wb .gr-cmp > .gq-top'); return { first: document.querySelector('#wb .gr-cmp').firstElementChild === t, up: t.classList.contains('up'), t: t.textContent }; });
      ok(tp.first && tp.up && /바꾸면 더 세져요종합 = 전투력 × 보스 피해종합 ▲ \+\S+/.test(tp.t), 'v631 비교 창 맨 위 — 「바꾸면 더 세져요 · 종합 ▲ +n」(종합 = 전투력 × 보스 피해)', tp.t);
      await page.click('#panel-close'); await page.waitForTimeout(200);
      // 저절로 장착 — 들판 오른쪽 알림 · 장착 창 칸 NEW · 「새로 낀 장비」(전 → 새) · 떠나면 꺼짐
      const nt = await page.evaluate(async () => { const g = window.__s2.g, GR = await import(new URL('js/s2/gear/gear.js', location.href).href), G = g.S.gear;
        G.bag.push(...['ring'].filter((s) => G.eq[s]).map((s) => G.eq[s])); G.eq.ring = null; delete g.S.gearNew; g.dirtyStats = true;
        const it = GR.makeGear(g.rng, 'ring', 2); g.obtain([it], 'drop'); return { on: G.eq.ring === it, nw: !!g.gearNews().ring }; });
      const nc = await until(() => page.evaluate(() => [...document.querySelectorAll('#lootbox .gq-eqn')].map((c) => c.textContent).find((t) => /반지/.test(t)) || ''), (v) => !!v, 3000);   // 같은 때 다른 칸도 바뀌면 한 장에 묶인다
      ok(nt.on && nt.nw && (/새 장비 장착반지 · \S+품.*▲종합 \+\S+/.test(nc) || /새 장비 \d칸 장착.*반지.*▲종합 \+\S+/.test(nc)), 'v631 저절로 장착 → 들판 오른쪽 알림 「새 장비 장착 — 반지 · ○품 ▲종합 +n」', nc);
      const lb = await page.evaluate(() => { const r = document.querySelector('#lootbox').getBoundingClientRect(), s = document.querySelector('#stage-bar, #sp, #contest-hud')?.getBoundingClientRect(); return { right: innerWidth - r.right, top: r.top }; });
      if (W > H) ok(lb.right < 60 && lb.top > 40, 'v631 알림은 오른쪽 알림 칸(위 메뉴 아래)', JSON.stringify(lb));
      await page.click('#mb .nb[data-tab="bag"]'); await page.waitForTimeout(250);
      const nw = await page.evaluate(() => ({ cell: !!document.querySelector('#wb .eqcell:has(img[alt="반지"]) .gq-new'), list: document.querySelector('#wb .gq-news')?.textContent || '', left: Object.keys(window.__s2.g.S.gearNew || {}).length }));
      ok(nw.cell && /새로 낀 장비/.test(nw.list) && /반지빈 칸 → \S+품/.test(nw.list) && nw.left === 0, 'v631 장비 창 — 반지 칸 NEW · 「새로 낀 장비」 전 → 새 · 엔진 표시는 본 것으로', nw.list);
      await sub('가방'); await sub('장착');
      ok(await page.evaluate(() => !document.querySelector('#wb .gq-new') && !document.querySelector('#wb .gq-news')), 'v631 다른 칸에 갔다 오면 NEW · 바뀐 것 꺼짐');
      // 뽑기 결과 — 낀 것은 「장착」 · 모두 전투력 차이 배지
      await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear; for (const s of Object.keys(G.eq)) { if (G.eq[s]) G.bag.push(G.eq[s]); G.eq[s] = null; } g.S.wallet['ticket:gear'] = (g.S.wallet['ticket:gear'] || 0) + 10; g.dirtyStats = true; });   // 뒤 시험이 쓸 뽑기권은 그대로 남긴다
      await sub('뽑기'); await page.click('#wb .gch-tile.main .btn'); await page.waitForSelector('.gx'); await page.click('.gx .skip'); await page.waitForTimeout(250);
      const gx = await page.evaluate(() => ({ eq: [...document.querySelectorAll('.gx .gc .face i')].filter((i) => i.textContent === '장착').length, dp: document.querySelectorAll('.gx .gc .gq-dp').length, up: document.querySelectorAll('.gx .gc .gq-dp.up').length, n: document.querySelectorAll('.gx .gc').length }));
      ok(gx.eq > 0 && gx.dp === gx.n && gx.up >= gx.eq, 'v631 뽑기 결과 — 낀 것 「장착」 · 카드마다 전투력 차이', JSON.stringify(gx));
      await page.click('.gx .skip'); await page.click('#panel-close').catch(() => {}); }
    // 서열(rk-) — 오프라인: 빈 단상(그림자 셋) + 「인터넷에 연결되면 보여요」 · 주간 보상 두 줄(그림 · 뽑기권 칩 · 받기) · 갈래 넷 · 창을 닫으면 작은 무인 그리기 멈춤
    { await page.evaluate(() => { const g = window.__s2.g; g.pvpMark(); Object.assign(g.S.pvp, { lastWk: 'rk-test', lastBest: 1420, lastGot: null }); });
      await page.click('.nb[data-tab="social"]'); await sub('서열'); await page.waitForTimeout(400);
      const rk = await page.evaluate(() => { const W = document.querySelector('#wb'), off = W.querySelector('.rk-list.rk-off'), rows = [...W.querySelectorAll('.row.rk-wk')];
        return { off: !!off && off.offsetHeight > 0, txt: off?.textContent || '', sil: off ? off.querySelectorAll('.rk-pod .rk-p canvas[data-sil]').length : 0, seg: [...W.querySelectorAll('.rk-seg button')].map((b) => b.textContent).join('/'),
          names: rows.map((r) => r.querySelector('.name').textContent).join('/'), pics: rows.filter((r) => r.querySelector('.ico.pic img')).length, chips: rows.filter((r) => r.querySelector('.rk-chip img')).length, chip0: rows[0]?.querySelector('.rk-chip')?.textContent || '',
          btn: rows.map((r) => (r.querySelector('.btn')?.disabled ? 'off' : 'on')).join('/'), wide: W.scrollWidth > W.clientWidth + 1 }; });
      ok(rk.off && /인터넷에 연결되면 보여요/.test(rk.txt) && rk.sil === 3 && rk.seg === '전투력/레벨/최고 칸/이번 주 월드보스/문파', '서열 오프라인 — 빈 단상(그림자 셋) · 「인터넷에 연결되면 보여요」 · 갈래 넷', `${rk.sil} · ${rk.seg}`);
      ok(rk.names === '지난주 대결/지난주 월드보스' && rk.pics === 2 && rk.chips === 2 && /× \d+/.test(rk.chip0) && rk.btn === 'on/off' && !rk.wide, '서열 주간 보상 — 그림 · 뽑기권 칩 두 줄 · 대결 받기 켜짐 · 월드보스(오프라인) 꺼짐 · 옆 넘침 없음', `${rk.names} · ${rk.chip0} · ${rk.btn}`);
      // v645 받기 함수가 실제로 준 양을 본다 — 그 0.3초 사이 사냥(칸 클리어 · 정예)으로 들어온 뽑기권이 섞여 +10 · +24로 걸렸다
      const t0 = await page.evaluate(() => { const G = window.__s2.g, f0 = G.claimPvpWeek; window.__rkGot = []; G.claimPvpWeek = function (...a) { const r = f0.apply(this, a); window.__rkGot.push(r); return r; }; return G.S.wallet['ticket:gear'] || 0; }), tix = Number(/\d+/.exec(rk.chip0)?.[0] || 0);
      await page.click('#wb .row.rk-wk:has-text("지난주 대결") .btn:has-text("받기")'); await page.waitForTimeout(300);
      const t1 = await page.evaluate(() => { const G = window.__s2.g; delete G.claimPvpWeek; return { t: G.S.wallet['ticket:gear'] || 0, got: window.__rkGot.map((r) => r?.tix ?? null), dis: document.querySelector('#wb .row.rk-wk .btn')?.disabled, chip: document.querySelector('#wb .row.rk-wk .rk-chip')?.textContent }; });
      ok(t1.got.length === 1 && t1.got[0] === tix && t1.t >= t0 + tix && t1.dis && t1.chip === '—', '서열 주간 보상 「받기」 → 뽑기권 +칩 수 · 단추 꺼짐', `받기 ${JSON.stringify(t1.got)} · 칩 ${tix} · ${t0} → ${t1.t}`);
      await page.waitForTimeout(1300);
      const fr = () => page.evaluate(() => [...document.querySelectorAll('#wb .rk-pod canvas')].map((c) => +c.dataset.n || 0).reduce((a, b) => a + b, 0));
      const f0 = await fr(); await page.click('#panel-close'); await page.waitForTimeout(150); const f1 = await fr(); await page.waitForTimeout(1500); const f2 = await fr();
      ok(f0 > 0 && f2 === f1, '서열 단상 그림 — 창이 열려 있으면 그리고 · 닫으면 멈춤', `${f0} → ${f1} → ${f2}`); }
    // v535 월드보스 — 무림 → 월드보스 「도전」 → 실제 싸움(위에 피해 · 점수 · 남은 시간) → 나가기 → WORLD BOSS 결과
    await page.click('.nb[data-tab="social"]'); await page.waitForTimeout(250);
    await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); g.stage().auto = false; window.__s2.g.dirtyStats = true; });   // v558 시험이 길어져 칸 두목 자동 도전이 끼면 「다른 싸움 중」
    await page.waitForTimeout(300); if (await page.isVisible('#res.open')) await page.click('#rout');
    await page.click('#panel-body .subtabs button:has-text("월드보스")'); await page.waitForTimeout(200);   // v547 무림 첫 칸은 서열
    await page.click('#wb .row .btn:has-text("도전")'); await page.waitForTimeout(600);
    ok(await page.evaluate(() => window.__s2.g.dg?.type === 'wboss') && /점수 \d+/.test(await page.textContent('#contest-sub')) && await page.isVisible('.chbin.wb'), 'v535 월드보스 실제 싸움: 등장 컷 · 피해 · 점수', await page.textContent('#contest-sub'));
    await page.waitForTimeout(1600);
    page.once('dialog', (d) => d.accept()); await page.click('#dg-leave'); await page.waitForTimeout(400);
    ok(await page.isVisible('#res.open') && /WORLD BOSS|물러났어요/.test(await page.textContent('#res')), 'v535 나가기 → 월드보스 결과(피해 · 점수)');
    await page.click('#rout'); await page.waitForTimeout(200);
    // 월드보스 무대(wb-) — 큰 그림이 뜬다 · 남은 도전 = 엔진 · 공동 토벌 길(단계 셋) · 주간 보상 표(여섯 칸) · 옆 넘침 없음 → 도전 → 위 띠(시계 고리 · 피해 큰 수) → 끝까지 → 결과 카드(넣은 피해 = 엔진)
    { await page.click('.nb[data-tab="social"]'); await page.waitForTimeout(200);
      await page.click('#panel-body .subtabs button:has-text("월드보스")'); await page.waitForSelector('#wb .wb-hero');
      const wh = await until(() => page.evaluate(() => { const g = window.__s2.g, W = g.S.wb || {}, used = W.day === String(window.__s2.dayKey(g.now)) ? W.used : 0, im = document.querySelector('#wb .wb-hero .wb-art'), wb = document.getElementById('wb'), h = document.querySelector('#wb .wb-hero').getBoundingClientRect(), pb = document.getElementById('panel-body').getBoundingClientRect();
        return { art: !!im && im.complete && im.naturalWidth > 0, left: +document.querySelector('#wb .wb-tries').dataset.left, on: document.querySelectorAll('#wb .wb-tries i.on').length, want: 3 - used, stg: document.querySelectorAll('#wb .wb-stg').length, tiers: document.querySelectorAll('#wb .wb-tiers > div:not(.wb-th)').length, nums: [...document.querySelectorAll('#wb .wb-nums b')].map((b) => b.textContent), over: wb.scrollWidth - wb.clientWidth, inX: h.left >= pb.left - 1 && h.right <= pb.right + 1, go: !!document.querySelector('#wb .row.wb-go .btn:not(:disabled)') }; }), (v) => v.art);
      ok(wh.art && wh.left === wh.want && wh.on === wh.want && wh.stg === 3 && wh.tiers === 6 && wh.nums.length === 2 && wh.over <= 0 && wh.inX && wh.go, '월드보스 무대: 그림 · 남은 도전 = 엔진 · 공동 토벌 단계 셋 · 주간 보상 여섯 칸 · 넘침 없음', JSON.stringify(wh));
      await page.click('#wb .row .btn:has-text("도전")'); await page.waitForTimeout(700);
      const fh = await page.evaluate(() => ({ dg: window.__s2.g.dg?.type, wbf: document.getElementById('contest-hud').classList.contains('wbf'), sec: +(document.querySelector('#wb-ring b')?.textContent || -1), ring: !!document.querySelector('#wb-ring')?.offsetWidth, dmg: !!document.querySelector('#wb-dmg')?.offsetWidth }));
      ok(fh.dg === 'wboss' && fh.wbf && fh.ring && fh.dmg && fh.sec > 80 && fh.sec <= 90, '월드보스 위 띠: 90초 시계 고리 · 넣은 피해', JSON.stringify(fh));
      await page.evaluate(() => { const g = window.__s2.g, d = g.dg; g.huntDungeon(d.limitMs); });   // 남은 시간을 한 번에 — 끝나면 결과
      await page.waitForSelector('#res.open.wbr', { timeout: 5000 }).catch(() => {}); await page.waitForTimeout(1600);
      const rr = await page.evaluate(() => { const L = window.__s2.g.lastDg, R = document.querySelector('#res .wb-res'), r = R?.getBoundingClientRect();
        return { card: !!R, ms: L?.ms, dmg: L?.dmg, shown: document.querySelector('#res .wb-rdmg b')?.textContent, n: +document.querySelector('#res .wb-rdmg b')?.dataset.n, art: !!document.querySelector('#res .wb-rart')?.naturalWidth, rew: document.querySelectorAll('#res .wb-rrew span').length, blood: [...document.querySelectorAll('#res .wb-rrew span')].some((x) => /^혈전패 \+8$/.test(x.textContent)), fit: !!r && r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1, hud: document.getElementById('contest-hud').classList.contains('wbf') }; });
      ok(rr.card && rr.ms >= 90000 && rr.dmg > 0 && rr.n === rr.dmg && /^[1-9]/.test(rr.shown || '') && rr.art && rr.rew === 4 && rr.blood && rr.fit && !rr.hud, '월드보스 끝까지 → 결과 카드(넣은 피해 = 엔진 · 받는 것 넷(v635 혈전패 +8) · 화면 안)', JSON.stringify(rr));
      if (await page.isVisible('#res.open')) await page.click('#rout'); await page.waitForTimeout(200); }
    const navs = await page.$$('.nb[data-tab]');
    ok(navs.length === 7 && (await page.$$('#mb .nb')).length === 5, '아래 메뉴 다섯(캐릭터 · 장비 · 무공 · 동료 · 던전) + 위 아이콘(지도 · 임무 · 무림)');
    await page.click('#mb .nb[data-key]'); ok(/캐릭터/.test(await page.textContent('#panel-title')) && /on/.test(await page.getAttribute('#panel-body .subtabs button >> nth=1', 'class')), '「무공」 → 캐릭터 창 무공 칸'); await page.click('#panel-close');
    // 무공 화면(sk-) — 낀 칸 타일 수 = 칸 수 · 무공 아이콘 그림이 뜬다 · 카드 「올리기」 → 카드와 칸 타일의 Lv가 오른다 · 강화 트리(단마다 세로 칸) · 옆 넘침 없음
    { const id = await page.evaluate(() => { const g = window.__s2.g, K = g.hero.kitState(); g.S.wallet.gold = Math.max(g.S.wallet.gold || 0, 1e8); const s = K.slots[0]; if (s) K.lv[s] = 1; return s; });
      await page.click('#mb .nb[data-key]'); await page.waitForSelector('#wb .sk-slot');
      const s = await page.evaluate(async () => {
        const K = window.__s2.g.hero.kitState(), ims = [...document.querySelectorAll('#wb .sk-slot[data-id] .sk-ic img, #wb .sk-card .sk-ic img')], t = Date.now();
        while (ims.some((i) => i.isConnected && !i.complete) && Date.now() - t < 3000) await new Promise((r) => setTimeout(r, 50));
        const wb = document.getElementById('wb');
        return { tiles: document.querySelectorAll('#wb .sk-slot[data-id]').length, slots: K.slots.length, all: document.querySelectorAll('#wb .sk-slot').length, n: ims.length, up: ims.filter((i) => i.isConnected && i.naturalWidth > 0).length, over: wb.scrollWidth - wb.clientWidth, pre: document.querySelectorAll('#wb .sk-seg button').length, upAll: !!document.querySelector('#wb .row.sk-all .btn') };
      });
      ok(s.tiles === s.slots && s.slots > 0 && s.all === 6 && s.pre === 4 && s.upAll, '무공 창: 낀 칸 타일 = 낀 칸 수(여섯 칸 · 묶음 가/나 · 모두 올리기)', JSON.stringify(s));
      ok(s.n >= s.tiles && s.up === s.n, '무공 창: 무공 아이콘 그림이 뜬다', `${s.up}/${s.n}`);
      ok(s.over <= 1, '무공 창: 옆으로 넘치지 않는다', s.over);
      const lvOf = () => page.evaluate((x) => ({ card: document.querySelector(`#wb .sk-card[data-id="${x}"] .sk-lv`)?.textContent, tile: document.querySelector(`#wb .sk-slot[data-id="${x}"] .sk-lv`)?.textContent, eng: window.__s2.g.hero.kitState().lv[x] }), id);
      const a = await lvOf(); await page.click(`#wb .sk-card[data-id="${id}"] .sk-up`);
      const c = await until(lvOf, (v) => v.card !== a.card);
      ok(a.card === 'Lv 1' && c.card === 'Lv 2' && c.tile === 'Lv 2' && c.eng === 2, '무공 창: 카드 「올리기」 → 보이는 Lv가 오른다(카드 · 칸 타일)', `${a.card} → ${c.card} · 칸 ${c.tile}`);
      await sub('무공 강화');
      const t = await page.evaluate(() => { const wb = document.getElementById('wb'); return { cols: document.querySelectorAll('#wb .sk-tree .sk-col').length, nodes: document.querySelectorAll('#wb .sk-tree .sk-node .btn').length, pts: /^\d+$/.test(document.querySelector('#wb .sk-pts b')?.textContent || ''), reset: /트리 초기화/.test(document.querySelector('#wb .sk-reset')?.textContent || ''), over: wb.scrollWidth - wb.clientWidth }; });
      ok(t.cols === 3 && t.nodes >= 4 && t.pts && t.reset && t.over <= 1, '무공 강화 창: 단 셋 · 칸마다 올리기 · 남은 점수 · 트리 초기화 · 넘침 없음', JSON.stringify(t));
      // 전직 사다리(jb-) — 차수 카드 다섯 · 마친 차수 = 금빛 도장 수 = 엔진 · 다음 차수에 「도전」 또는 「Lv n부터」 · 왼쪽 무인이 그려진다 · 넘침 없음
      await sub('전직');
      const jb = await until(() => page.evaluate(() => { const H = window.__s2.g.S.hero, v = document.querySelector('#wb canvas.jb-cv'), wb = document.getElementById('wb'); let drawn = false; if (v) { const d = v.getContext('2d').getImageData(0, 0, v.width, v.height).data; for (let i = 3; i < d.length; i += 16) if (d[i] > 200) { drawn = true; break; } }
        const nx = document.querySelector('#wb .jb-next');
        return { n: document.querySelectorAll('#wb .jb-t').length, seals: document.querySelectorAll('#wb .jb-t .jb-seal').length, adv: H.adv, nm: [...document.querySelectorAll('#wb .jb-nm')].map((e) => e.textContent).join(','), nextN: nx ? +nx.dataset.n : 0, go: nx ? (nx.querySelector('.btn')?.textContent || nx.querySelector('.jb-hint')?.textContent || '') : '', lv: H.lv, drawn, over: wb.scrollWidth - wb.clientWidth }; }), (v) => v.drawn);
      ok(jb.n === 5 && jb.seals === jb.adv && /^1차 전직,2차 전직/.test(jb.nm) && jb.nextN === jb.adv + 1 && (jb.go === '도전' || jb.go === `Lv ${[1, 20, 50, 80, 100, 120][jb.nextN]}부터 · 지금 Lv ${jb.lv}`) && jb.drawn && jb.over <= 1, '전직 창: 차수 카드 다섯 · 도장 수 = 엔진 차수 · 다음 차수에 도전/레벨 안내 · 무인 그림 · 넘침 없음', JSON.stringify(jb));
      await page.click('#panel-close');
      await page.evaluate(() => window.__s2.g.feed.push({ k: 'advance', n: 1 }));
      const bn = await until(() => page.evaluate(() => document.querySelector('.jb-ban b')?.textContent || ''), (v) => !!v);
      ok(/^1차 전직 — \S+$/.test(bn), '전직 순간 — 화면 가득 「1차 전직 — 이름」', bn);
      await page.evaluate(() => document.querySelector('.jb-ban')?.click()); await page.waitForTimeout(50);
      ok(!(await page.$('.jb-ban')), '전직 띠는 누르면 바로 닫힌다'); }
    let tabsSeen = 0; const empty = [], outside = [], picTabs = [], picBad = []; let picN = 0, picUp = 0;
    await page.click('.nb[data-tab] >> nth=0');
    ok((await page.$$('#ptabs button')).length === 7 && await page.evaluate(() => document.getElementById('panel').classList.contains('open')), '아래에서 창이 올라오고 창 머리에 창 줄 일곱');
    for (let i = 0; i < 7; i++) await page.click(`#ptabs button >> nth=${i}`);   // 창 줄 단추는 눌러 본다
    { const KEYS = await page.evaluate(() => window.__s2.tabKeys().filter(([id]) => id !== 'opt').map((x) => x[1]));   // v818 묶은 칸은 열면 칸 줄 안에서 펼쳐져 번호가 밀린다 → 열쇠마다 연다
      for (const k of KEYS) {
        await page.evaluate((k) => window.__s2.openKey(k), k); await page.waitForTimeout(80);
        tabsSeen++;
        const name = `${await page.textContent('#panel-title')}/${await page.evaluate(() => document.querySelector('#panel-body .subtabs button.on')?.textContent || '-')}`;
        if (!(await page.$$('#wb > *')).length) empty.push(name);
        const sc = await scan();   // v610 이상한 글자([object Object]도) · 줄 그림 아이콘
        if (sc.txt) empty.push(`${name}:글자(${sc.txt})`);
        picN += sc.n; picUp += sc.up; if (sc.up) picTabs.push(name); for (const x of sc.bad) picBad.push(`${name}:${x}`);
        for (const bt of await page.$$('#wb button:not(#pass-track button):not(.mp-ch):not(.mx-ch):not(.bag1 .chip)')) {   /* v852 가방 고르는 줄 · v611 패스 줄 · v6xx 지도 장 카드 띠 · v636 요괴록 장 띠는 옆으로 넘기는 줄이라 화면 밖 칸이 있다 */  const r = await bt.boundingBox(); if (r && (W < H ? r.y < 0 || r.y + r.height > H + 1 : r.x < 0 || r.x + r.width > W + 1)) outside.push(name); /* 돌린 화면이면 게임의 가로 = 기기의 세로 */ }
      }
    }
    ok(tabsSeen >= 24, '창 탭 전부 열어 봄', tabsSeen);
    ok(empty.length === 0, '빈 창 · 이상한 글자 없음', empty.join(' '));
    ok(outside.length === 0, '단추가 화면 안', [...new Set(outside)].join(' '));
    ok(picTabs.length >= 20 && picUp >= 80, 'v610 창 줄 그림 아이콘 — 여러 창에서 그림으로 뜬다', `${picTabs.length}칸 · 그림 ${picUp}/${picN}`);
    ok(picBad.length === 0, 'v610 창을 다 훑어도 깨진 그림 없음', picBad.slice(0, 5).join(' '));
    // v613 두목 도감 — 카드 15장(못 만난 두목은 그림자) · 드러난 수 = 엔진 · 그림이 뜬다 · 누르면 자세히 · 바깥을 누르면 닫힘 · 「도감 보상」 줄은 맨 위
    { const top0 = await page.evaluate(() => { const g = window.__s2.g, T = g.stage(), t = T.top; T.top = Math.max(t, 52); g.S.chb = { ...(g.S.chb || {}), 1: 1, 2: 1, 3: 1 }; return t; });
      await page.click('#ptabs button[data-tab="map"]'); await sub('두목 도감'); await page.waitForSelector('#wb .dex-grid');
      const d = await page.evaluate(() => ({ n: document.querySelectorAll('#wb .dex-c').length, known: document.querySelectorAll('#wb .dex-c:not(.unk)').length, unk: document.querySelectorAll('#wb .dex-c.unk').length, found: window.__s2.g.dex().found,
        first: document.querySelector('#wb .card .row .name')?.textContent || '', btn: !!document.querySelector('#wb .card .row .btn')?.textContent.includes('받기'), sw: document.getElementById('panel-body').scrollWidth - document.getElementById('panel-body').clientWidth }));
      ok(d.n === 20 && d.known === d.found && d.found >= 5 && d.unk === 20 - d.found, 'v613 두목 도감: 카드 20장(v655) · 드러난 수 = 엔진', JSON.stringify(d));
      ok(/도감 보상/.test(d.first) && d.btn && d.sw <= 1, 'v613 「도감 보상」 줄이 맨 위 · 옆으로 넘치지 않음', JSON.stringify(d));
      for (const c of await page.$$('#wb .dex-c')) await c.scrollIntoViewIfNeeded();
      const art = await until(() => page.evaluate(() => [...document.querySelectorAll('#wb .dex-c img')].map((im) => im.complete && im.naturalWidth > 0)), (v) => v.every(Boolean));
      ok(art.length === 20 && art.every(Boolean), 'v613 두목 그림 20장이 뜬다(그림자 포함)', `${art.filter(Boolean).length}/20`);
      await page.click('#wb .dex-c.beat >> nth=0'); await page.waitForSelector('#modal:not(.hidden) .dex-d');
      const m = await page.evaluate(() => ({ t: document.querySelector('#modal h2').textContent, lore: document.querySelector('#modal .dex-lore')?.textContent.length || 0, st: document.querySelectorAll('#modal .dex-st i').length, raid: [...document.querySelectorAll('#modal .btn')].some((b) => b.textContent === '토벌') }));
      ok(/1장 · 녹림대왕/.test(m.t) && m.lore > 5 && m.st === 3 && m.raid, 'v613 깬 두목 카드 → 자세히(이야기 · 별 · 토벌 바로 가기)', JSON.stringify(m));
      await page.waitForTimeout(400); await page.mouse.click(4, 4); await page.waitForTimeout(200);
      ok(await page.isHidden('#modal'), 'v613 자세히 창 — 바깥을 누르면 닫힘');
      await page.evaluate((t) => { window.__s2.g.stage().top = t; }, top0); }
    // v6xx 지도 → 스테이지 — 칸 길 10칸(두목 칸 · 지금 칸 · 깬 칸) · 장 카드 15장(배경 · 두목 · 진행 줄 · 잠김) · 지금 장이 띠 안에 보임 · 연 장을 누르면 그 장으로 · 「다음 칸 ▶」
    { const a0 = await hold(), s0 = await page.evaluate(() => { const T = window.__s2.g.stage(), r = { top: T.top, idx: T.idx }; T.top = 57; T.idx = 54; T.kills = 0; return r; });
      await page.click('#ptabs button[data-tab="map"]'); await sub('스테이지'); await page.waitForSelector('#wb .mp-strip .mp-ch.cur'); await page.waitForTimeout(250);
      const m = await page.evaluate(() => { const s = document.querySelector('#wb .mp-strip'), c = s.querySelector('.mp-ch.cur'), sr = s.getBoundingClientRect(), cr = c.getBoundingClientRect();
        return { ch: s.querySelectorAll('.mp-ch').length, lock: s.querySelectorAll('.mp-ch.lock').length, cur: c.dataset.ch, inView: cr.left >= sr.left - 1 && cr.right <= sr.right + 1, prog: c.querySelector('.mp-p small')?.textContent,
          n: document.querySelectorAll('#wb .mp-n').length, now: document.querySelectorAll('#wb .mp-n.now').length, clr: document.querySelectorAll('#wb .mp-n.clr').length, boss: !!document.querySelector('#wb .mp-n.boss:last-child img'),
          btns: [...document.querySelectorAll('#wb .mp-track .btn')].map((b) => b.textContent), auto: /두목 자동 도전/.test(document.getElementById('wb').textContent), sw: document.getElementById('panel-body').scrollWidth - document.getElementById('panel-body').clientWidth }; });
      ok(m.ch === 21 && m.lock === 15 && m.cur === '6' && m.inView && m.prog === '10칸 중 6' && m.n === 10 && m.now === 1 && m.clr === 6 && m.boss && m.btns.join() === '◀ 앞 칸,다음 칸 ▶' && m.auto && m.sw <= 1, 'v6xx 지도: 칸 길 10칸 · 장 카드 20장 + 끝없는 길(잠김 15 · v819) · 지금 장이 보임', JSON.stringify(m));
      for (const c of await page.$$('#wb .mp-ch')) await c.scrollIntoViewIfNeeded();
      const im = await until(() => page.evaluate(() => [...document.querySelectorAll('#wb .mp-strip img, #wb .mp-n img')].map((i) => i.complete && i.naturalWidth > 0)), (v) => v.every(Boolean));
      ok(im.length === 42 && im.every(Boolean), 'v6xx 지도: 장 배경(끝없는 길 카드까지 21) · 두목 그림이 뜬다', `${im.filter(Boolean).length}/${im.length}`);
      await page.click('#wb .mp-ch[data-ch="5"]'); await page.waitForTimeout(150);
      const i1 = await page.evaluate(() => window.__s2.g.stage().idx);
      await page.click('#wb .mp-track .btn:has-text("다음 칸")'); await page.waitForTimeout(150);
      const i2 = await page.evaluate(() => ({ idx: window.__s2.g.stage().idx, cur: document.querySelector('#wb .mp-ch.cur')?.dataset.ch, lockOff: document.querySelector('#wb .mp-ch[data-ch="9"]').disabled }));
      ok(i1 === 50 && i2.idx === 51 && i2.cur === '6' && i2.lockOff, 'v6xx 지도: 5장 카드 → 5장 끝 칸 · 「다음 칸 ▶」 → 6장 1칸 · 잠긴 장은 못 누름', `${i1} → ${JSON.stringify(i2)}`);
      await page.evaluate((r) => { const T = window.__s2.g.stage(); T.top = r.top; T.idx = r.idx; T.kills = 0; }, s0); await free(a0); }
    await page.click('#ptabs button[data-tab="bag"]'); await page.click('#panel-body .subtabs button >> nth=1');
    // v645 뽑기권은 앞 시험들이 남긴 만큼에 기대지 않고 채워 둔다(0장이면 단추가 꺼져 0 → 0으로 걸렸다)
    const t0 = await page.evaluate(() => { const W = window.__s2.g.S.wallet; W['ticket:gear'] = Math.max(20, W['ticket:gear'] || 0); window.__s2.paintWin?.(); return W['ticket:gear']; });
    await page.click('#ptabs button[data-tab="bag"]'); await page.click('#panel-body .subtabs button >> nth=1');
    await tixSpy(page, 'pullGear');
    await page.click('#wb .row:has-text("10번 뽑기") .btn');
    const t1 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear']), sp1 = await tixGot(page, 'pullGear');
    ok(sp1.length === 1 && sp1[0] === -10, '장비 10번 뽑기 — 뽑기권 10장', `${JSON.stringify(sp1)} · ${t0} → ${t1}`);
    await page.waitForSelector('.gx');
    ok((await page.$$('.gx .gc')).length === 10, '뽑기 연출: 카드 10장');
    await page.click('.gx .skip');
    ok((await page.$$('.gx .gc.open')).length === 10, '건너뛰기 → 전부 뒤집힘');
    await page.click('.gx .skip');
    ok(!(await page.$('.gx')), '닫기 → 연출 사라짐');
    // v624 뽑기 결과 — 뒤집는 중 아무 데나 누르면 한꺼번에 · 등급 칩 합 = 뽑은 수 · 진↑가 있으면 「최고」 띠 · 빛살 · 「한 번 더」 → 같은 뽑기 다시(뽑기권 또 10장)
    { await page.evaluate(() => { window.__s2.g.S.wallet['ticket:gear'] = Math.max(20, window.__s2.g.S.wallet['ticket:gear'] || 0); });
      const k0 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear']);
      await page.click('#wb .row:has-text("10번 뽑기") .btn'); await page.waitForSelector('.gx');
      await page.mouse.click(8, 8); await page.waitForTimeout(150);
      const gs = () => page.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)], gOf = (c) => +c.className.match(/\bg(\d)\b/)[1], gr = q('.gx .gc').map(gOf), best = Math.max(...gr), lowGfx = !!window.__s2.lowGfx?.();
        const b = document.querySelector('.gx .gxb').getBoundingClientRect(), t = document.querySelector('.gx .gxt').getBoundingClientRect();
        return { n: gr.length, open: q('.gx .gc.open').length, sum: q('.gx .gxs-c').reduce((a, c) => a + +c.dataset.n, 0), chips: q('.gx .gxs span').map((x) => x.textContent).join(' · '), best, top: q('.gx .gc.top').map(gOf), rays: q('.gx .gc.rays').length, rib: q('.gx .gc .gx-rib').length, lowGfx, again: !!document.querySelector('.gx .again:not(.hidden):not(:disabled)'), skip: document.querySelector('.gx .skip')?.textContent, tk: window.__s2.g.S.wallet['ticket:gear'], fit: t.top >= 0 && b.bottom <= innerHeight }; });
      const a = await gs();
      const topOk = (v) => (v.best >= 3 ? v.top.length >= 1 && v.top.every((x) => x === v.best) && v.rib === v.top.length && (v.lowGfx ? v.rays === 0 : v.rays === v.top.length) : v.top.length === 0 && v.rays === 0 && v.rib === 0);
      ok(a.open === 10 && a.skip === '닫기' && a.sum === 10 && a.again && a.fit, `v624 뽑기 결과 — 아무 데나 누르면 한꺼번에 · 등급 칩 합 10 · 「한 번 더」 · 화면 안(${W})`, a.chips);
      ok(topOk(a), 'v624 뽑기 결과 — 진↑가 있으면 가장 좋은 것에만 「최고」 띠 · 빛살(없으면 없음)', JSON.stringify({ best: a.best, top: a.top, rays: a.rays }));
      await page.click('.gx .again'); await page.waitForTimeout(100);
      ok(k0 - a.tk === 10 && (await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'])) === a.tk - 10 && (await page.$$('.gx .gc')).length === 10 && (await page.$$('.gx .gc.open')).length < 10, 'v624 「한 번 더」 → 같은 10번 뽑기 다시(뽑기권 또 10장 · 새 카드)', `${k0} → ${a.tk} → ${a.tk - 10}`);
      await page.click('.gx .skip'); await page.waitForTimeout(150); const b = await gs(); ok(b.sum === 10 && topOk(b), 'v624 다시 뽑은 결과도 칩 합 10 · 최고 표시 맞음', b.chips);
      await page.screenshot({ path: path.join(OUT, `gx-sum-${W}.png`) });
      await page.click('.gx .skip'); ok(!(await page.$('.gx')), 'v624 닫기 → 연출 사라짐'); }
    await page.click('#panel-close');
    ok(!(await page.evaluate(() => document.getElementById('panel').classList.contains('open'))), '창 닫기');
    await page.click('#b-opt'); ok(/설정/.test(await page.textContent('#panel-title')) && /진동/.test(await page.textContent('#wb')) && !/효과음|배경 가락/.test(await page.textContent('#wb')) && !(await page.$('#btn-sound')), '⚙ → 설정 창(v601 소리 없음)'); await page.click('#panel-close');
    await page.screenshot({ path: path.join(OUT, `s2ui-${W}.png`) });
    // 돌아왔을 때 카드(ret-) — 비운 시간 · 은자 세어 올림(누르면 바로) · 받기는 한 번만 · 창이 넘치지 않음 · 10분 넘은 절전은 작은 카드
    { await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); });
      const retFit = () => page.evaluate(() => { const sh = document.querySelector('#modal .sheet'), bs = [...sh.querySelectorAll('.btn-row .btn')].map((x) => x.getBoundingClientRect()); return sh.scrollHeight <= sh.clientHeight + 1 && bs.length > 0 && bs.every((r) => r.top >= 0 && r.bottom <= innerHeight && r.height > 0); });
      await page.evaluate(() => window.__s2.retTest(2 * 3600e3 + 5 * 60000)); await page.waitForSelector('#modal:not(.hidden) .ret'); await page.waitForTimeout(1100);
      const r = await page.evaluate(() => { const n = document.querySelector('.ret-i .ret-n'); return { t: document.querySelector('#modal .sheet h2').textContent, hm: document.querySelector('.ret-t b').textContent, n: +n.dataset.n, txt: n.textContent, done: !!document.querySelector('.ret.ret-done'), pend: window.__s2.g.S.offline.pending?.gold || 0, btns: [...document.querySelectorAll('#modal .btn-row .btn')].map((b) => b.textContent), hero: !!document.querySelector('canvas.ret-hero'), all: !!document.querySelector('#modal .ret-at, #modal .ln-rc'), pics: [...document.querySelectorAll('.ret-i img')].map((i) => i.getAttribute('src').split('/').pop()) }; });
      ok(r.t === '돌아오셨군요' && r.hm === '2:05' && r.n > 0 && r.n === r.pend && r.done && r.txt !== '+0' && r.hero, '돌아옴 카드 — 비운 시간 2:05 · 은자 세어 올림', `${r.hm} ${r.txt}`);
      ok(r.btns.filter((x) => x !== '받고 한 번에 키우기').join('|') === (r.all ? '모두 받기' : '받기') && r.pics[0] === 'silver.webp', '돌아옴 카드 — 받는 단추는 하나(v829) · 키울 것이 있으면 앞에 「받고 한 번에 키우기」(v858) · 출석이나 받을 보상이 함께 있으면 「모두 받기」(v839) · 은자 그림', JSON.stringify([r.btns, r.all]));
      ok(await retFit(), `돌아옴 카드 — 넘치지 않고 단추가 화면 안(${W})`);
      const g0 = await page.evaluate(() => window.__s2.g.S.wallet.gold);
      await page.click('#modal .btn-row .btn >> nth=-1'); await page.waitForTimeout(200);
      const g1 = await page.evaluate(() => ({ gold: window.__s2.g.S.wallet.gold, pend: window.__s2.g.S.offline.pending, again: window.__s2.g.claimOffline(), hidden: document.querySelector('#modal').classList.contains('hidden') || !document.querySelector('#modal .ret') }));
      ok(g1.gold - g0 >= r.pend && g1.pend === null && g1.again === null && g1.hidden, '돌아옴 카드 — 받기는 딱 한 번', `+${g1.gold - g0} / ${r.pend}`);
      if (!(await page.$('#modal.hidden'))) { await page.evaluate(() => { const b = document.querySelector('#modal .btn:has-text("나중에")') || [...document.querySelectorAll('#modal .btn')].find((x) => /나중에|확인/.test(x.textContent)); b?.click(); }); await page.waitForTimeout(200); }
      await page.evaluate(() => window.__s2.retTest(30 * 60000)); await page.waitForSelector('#modal:not(.hidden) .ret');
      await page.click('.ret-t'); const sk = await page.evaluate(() => { const n = document.querySelector('.ret-i .ret-n'); return { done: !!document.querySelector('.ret.ret-done'), txt: n.textContent, hm: document.querySelector('.ret-t b').textContent }; });
      ok(sk.done && sk.txt !== '+0' && sk.hm === '0:30', '돌아옴 카드 — 누르면 세기를 건너뜀', sk.txt);
      await page.click('#modal .btn-row .btn >> nth=-1'); await page.waitForTimeout(200);
      if (!(await page.$('#modal.hidden'))) { await page.evaluate(() => [...document.querySelectorAll('#modal .btn')].find((x) => /나중에|확인/.test(x.textContent))?.click()); await page.waitForTimeout(200); }
      // 받기 뒤 0.35초부터 출석 창이 예약돼 있다 — 기계가 바쁘면 절전 카드보다 먼저 떴다. 먼저 보고 닫는다
      await page.waitForTimeout(1000); await page.evaluate(() => { const m = document.querySelector('#modal:not(.hidden)'); if (m) [...m.querySelectorAll('.btn')].find((x) => /나중에|확인/.test(x.textContent))?.click(); }); await page.waitForTimeout(200);
      await page.evaluate(() => { window.__s2.saverStart(); window.__s2.saverAge(12 * 60000); }); await page.waitForTimeout(300);
      await page.mouse.click(5, 200); await page.waitForTimeout(800);
      const sv = await page.evaluate(() => ({ card: !!document.querySelector('#modal:not(.hidden) .ret.ret-s'), t: document.querySelector('#modal .sheet h2')?.textContent, hm: document.querySelector('.ret-s .ret-t b')?.textContent, sum: window.__s2.saverSum() }));
      ok(sv.card && sv.t === '절전 끝' && sv.hm === '0:12' && /^절전 12분 — /.test(sv.sum), '절전 10분 넘으면 작은 돌아옴 카드', `${sv.t} ${sv.hm}`);
      ok(await retFit(), `절전 카드 — 넘치지 않고 단추가 화면 안(${W})`);
      await page.click('#modal .btn-row .btn >> nth=0'); await page.waitForTimeout(200);
      ok(!!(await page.$('#modal.hidden')), '절전 카드 — 확인으로 닫힘'); }
    // 방치: 마지막 접속을 3시간 전으로 돌려 저장 → 다시 열면 방치 보상 창
    await page.evaluate(() => { const g = window.__s2.g; g.S.offline.lastSeen -= 3 * 3600e3; g.S.offline.clockMax -= 3 * 3600e3; localStorage.setItem('ifu.s2.save', g.save()); window.__s2.freeze(); });
    await page.close();
    const p2 = await ctx.newPage();
    p2.on('pageerror', (e) => errs.push(e.message));
    await p2.goto(BASE, { waitUntil: 'domcontentloaded' });
    await p2.waitForSelector('#modal:not(.hidden)');
    ok(/돌아오셨군요/.test(await p2.textContent('#modal .sheet')) && /3:00/.test(await p2.textContent('#modal .ret-t')), '3시간 뒤 다시 열면 방치 보상 창(돌아오셨군요 · 3:00)');
    const lv0 = await p2.evaluate(() => window.__s2.g.S.hero.lv);
    await p2.click('#modal .btn-row .btn.primary');
    const lv1 = await p2.evaluate(() => window.__s2.g.S.hero.lv);
    ok(lv1 > lv0, '받기(v829 늘 두 배) → 레벨이 오른다', `${lv0} → ${lv1}`);
    ok(errs.length === 0, '콘솔 오류 없음', errs.slice(0, 3).join(' | '));
    ok(badArt.length === 0, 'v610 못 불러온 그림 없음(줄 아이콘 · 모음 · 장비)', [...new Set(badArt)].slice(0, 5).join(' '));
    await ctx.close();
    // v628 무공 동작(r13-pose) — 직업마다 새 판: 0차에 0차 무공 · 5차로 올려 다른 무공 둘(5차 궁극기 포함). poLast()가 그 무공 · 차수를 알리고 단계가 pre → rel → post → idle,
    //   끝나면 몸을 옮긴 몫 0(엔진 자리) · 5차는 컷인 · 그래픽 낮음이면 잔상 없이 끝까지 · 콘솔 오류 0. 몹은 질기게(체력 ×300) 무인 앞에 모으고,
    //   수동(자동 사냥 끔 — 무인이 저절로 걷거나 돌아서지 않게)에서 무공 칸을 눌러 쓴다(자동 사냥이면 큰 동작 뒤 다음 몹으로 걸어가며 끝동작을 놓는 게 맞는 동작이라 시험이 흔들린다)
    if (W === 844) {
      const PICK = { sword: [2, 5], spear: [3, 5], fist: [4, 5], bow: [3, 5], mage: [2, 5] };
      for (const job of Object.keys(PICK).concat('sword-low')) {
        const low = job === 'sword-low', jb = low ? 'sword' : job;
        const c2 = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
        await c2.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
        if (low) await c2.addInitScript(() => { try { localStorage.setItem('ifu.s2.opt', JSON.stringify({ gfx: 'low' })); } catch {} });
        const p2 = await c2.newPage(); p2.setDefaultTimeout(8000);
        const e2 = []; p2.on('pageerror', (e) => e2.push(e.message)); p2.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) e2.push(m.text()); });
        await p2.goto(BASE, { waitUntil: 'domcontentloaded' });
        await p2.waitForSelector('#modal:not(.hidden) .jobcard'); await p2.click(`#modal .jobcard[data-job="${jb}"]`);
        await p2.waitForSelector('#modal', { state: 'hidden' });
        // 몹은 늘 무인 앞쪽에(새로 나온 몹이 뒤에 있으면 수동에서도 그쪽으로 돌아선다) · 수동으로 바꾼 뒤 무인이 멈출 때까지 조금 기다린다
        await p2.evaluate(() => { const g = window.__s2.g, h0 = g.hunt.bind(g); g.S.hero.lv = 150; g.dirtyStats = true; window.__s2.freeze(); g.setAuto(false);
          g.hunt = (ms) => { const F = g.ensureFight(), H = F?.hero, f = (window.__pf ??= H?.face || 1); for (const m of F?.mobs || []) { if (!m.__tk) { m.__tk = 1; m.st = { ...m.st, hp: m.st.hp * 300 }; m.hp = m.st.hp; } if (H && m.kind !== 'boss' && ((m.x - H.x) * f < 400 || Math.abs(m.y - H.y) > 300)) { m.x = H.x + f * (900 + (m.id % 5) * 220); m.y = H.y; m.plat = H.plat; m.px = m.x; m.py = m.y; } } return h0(ms); }; });
        await p2.waitForTimeout(1200);
        const cast = (adv, tier) => p2.evaluate(async ([adv, tier, job]) => {
          const g = window.__s2.g; g.S.hero.adv = adv; g.hero.kitUnlock?.();
          const { KIT } = await import(new URL('js/s2/tables/kit.js', location.href).href), sk = KIT[job].find((k) => k.tier === tier && k.kind === 'active');
          const K = g.hero.kitState(); K.lv[sk.id] = Math.max(1, K.lv[sk.id] || 1); K.slots = [sk.id]; K.off = []; g.dirtyStats = true; g.stage().kills = 0;
          const F = g.ensureFight(), H = F.hero, f = window.__pf || H.face || 1, d0 = job === 'bow' || job === 'mage' ? 2600 : 700; let i = 0;
          for (const m of F.mobs) { if (m.kind === 'boss') continue; m.x = H.x + f * (d0 + (i % 5) * 260); m.y = H.y; m.plat = H.plat; m.px = m.x; m.py = m.y; i++; }
          H.cds = undefined; H.kit = g.hero.battleKit(); F.press({ slot: 0 });
          return sk.id;
        }, [adv, tier, jb]);
        const watch = async (id, n0) => { const t0 = Date.now(); let r = null, cut = false, gh = 0; while (Date.now() - t0 < 9000) { const p = await p2.evaluate(() => window.__s2.poLast()); if (p.id === id && p.n > n0) { r = p; cut = cut || p.cut; gh = Math.max(gh, p.ghosts); if (p.phase === 'idle' && p.seen.length > 1) break; } await p2.waitForTimeout(25); } return r && { ...r, cut, gh }; };
        const steps = low ? [[5, 5]] : [[0, 0], [5, PICK[job][0]], [5, PICK[job][1]]];
        for (const [adv, tier] of steps) {
          let id, r, s, good = false;
          for (let k = 0; k < 3 && !good; k++) {   // v763 기계가 바빠 장면이 드물면 단계를 건너뛴다 — 세 번까지 다시 써 본다(정말 고장이면 세 번 다 어긋난다)
            const n0 = await p2.evaluate(() => window.__s2.poLast().n); id = await cast(adv, tier); r = await watch(id, n0); s = r ? r.seen : [];   // 새로 쓴 것만(새 판은 첫 무공을 이미 저절로 썼다)
            good = !!r && r.tier === tier && s[0] === 'pre' && s.includes('rel') && s.includes('post') && s[s.length - 1] === 'idle' && r.off[0] === 0 && r.off[1] === 0 && (tier < 5 || r.cut) && (!low || r.gh === 0);
          }
          ok(good,
            `v628 무공 동작 ${job} ${adv}차 · ${id}(${tier}차) — 단계 pre → rel → post → idle · 끝나면 엔진 자리${tier === 5 ? ' · 컷인' : ''}${low ? ' · 그래픽 낮음 잔상 없음' : ''}`, r ? JSON.stringify({ seen: s, why: r.why, off: r.off, cut: r.cut, gh: r.gh }) : '안 씀');
        }
        ok(e2.length === 0, `v628 무공 동작 ${job} — 콘솔 오류 없음`, e2.slice(0, 2).join(' | '));
        await p2.evaluate(() => window.__s2.freeze?.());
        await c2.close();
      }
    }
  }
  // v628 평타 — 직업마다 새 판 · 0차 → 5차: 평타가 나가고 baTier()가 그 차수 · 10초 동안 살아 있는 이펙트가 상한(baCap) 아래 · 근접 5차는 기(氣)가 날아감 · 궁 · 술 5차는 차수 화살 · 기탄 · 그래픽 낮음이면 0차 모양 · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').includes('ba')) {
    console.log('— v628 평타');
    const baPage = async (job, low) => {
      const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      if (low) await ctx.addInitScript(() => { try { localStorage.setItem('ifu.s2.opt', JSON.stringify({ gfx: 'low' })); } catch { /* 없음 */ } });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click(`#modal .jobcard[data-job="${job}"]`);
      await page.waitForSelector('#modal', { state: 'hidden' });   // 첫 판은 출석 창이 안 뜬다
      await page.evaluate(() => { window.__s2.freeze(); const g = window.__s2.g, T = g.stage(); T.auto = false; });
      return { ctx, page, errs };
    };
    // 차수를 바꾸고 → 새 평타가 나갈 때까지 → secs초 동안 살아 있는 수 · 날아가는 기 · 차수 화살 수의 가장 큰 값을 잰다(무공은 잠시 막아 평타만)
    const baRun = (page, adv, secs) => page.evaluate(([adv, secs]) => new Promise((res) => {
      const s2 = window.__s2, g = s2.g, a0 = s2.baAt(), t0 = performance.now(); g.S.hero.adv = adv;
      let hits = 0, tiers = new Set(), live = 0, waves = 0, shots = 0, last = null;
      const f = () => {
        const F = g.ensureFight(); if (F && F.hero) F.hero.gcd = Math.max(F.hero.gcd || 0, F.t + 2000);
        const ev = g.lastEvents; if (ev !== last) { last = ev; for (const e of ev || []) if (e[0] === 'hit' && e[5] === 0) hits++; }
        if (s2.baAt() !== a0) tiers.add(s2.baTier());
        live = Math.max(live, s2.baLive()); waves = Math.max(waves, s2.baWaves()); shots = Math.max(shots, s2.baShots());
        if (performance.now() - t0 < secs * 1000) requestAnimationFrame(f); else res({ hits, tiers: [...tiers], live, waves, shots, cap: s2.baCap(), end: s2.baLive() });
      };
      requestAnimationFrame(f);
    }), [adv, secs]);
    for (const job of ['sword', 'spear', 'fist', 'bow', 'mage']) {
      const { ctx, page, errs } = await baPage(job, false);
      const r0 = await baRun(page, 0, 4), r5 = await baRun(page, 5, 10);
      const melee = job !== 'bow' && job !== 'mage';
      ok(r0.hits >= 2 && r0.tiers.length === 1 && r0.tiers[0] === 0 && r0.live === 0, `v628 평타 ${job} 0차 — 평타가 나가고 baTier 0 · 새 이펙트 없음(예전 그대로)`, JSON.stringify(r0));
      ok(r5.hits >= 5 && r5.tiers.length === 1 && r5.tiers[0] === 5 && r5.live > 0 && r5.live <= r5.cap && (melee ? r5.waves > 0 : r5.shots > 0), `v628 평타 ${job} 5차 — baTier 5 · 10초 내내 살아 있는 이펙트 ≤ ${r5.cap} · ${melee ? '기가 날아감' : '차수 화살 · 기탄'}`, JSON.stringify(r5));
      ok(errs.length === 0, `v628 평타 ${job} — 콘솔 오류 없음`, errs.slice(0, 2).join(' | '));
      await ctx.close();
    }
    { const { ctx, page, errs } = await baPage('sword', true);   // 그래픽 낮음 — 5차여도 0차 모양(새 이펙트 0)
      const rl = await baRun(page, 5, 4);
      ok(rl.hits >= 2 && rl.tiers.length === 1 && rl.tiers[0] === 0 && rl.live === 0 && errs.length === 0 && await page.evaluate(() => window.__s2.lowGfx()), 'v628 평타 — 그래픽 낮음이면 5차여도 0차 모양', JSON.stringify(rl));
      await ctx.close(); }
  }
  // v605 진동이 없는 기기 — 설정에 「진동」 줄은 있어도 「진동 세기」 줄은 없다
  if (!process.env.ONLY || process.env.ONLY.split(',').includes('novib')) {
    console.log('— 진동 없는 기기');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 } });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    await ctx.addInitScript(() => { Object.defineProperty(Navigator.prototype, 'vibrate', { configurable: true, value: undefined }); });
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden)'); await page.click('#modal .btn >> nth=0');
    await page.waitForSelector('#modal', { state: 'hidden' });   // v614 첫 판은 출석 창이 안 뜬다
    await page.click('#b-opt'); await page.waitForSelector('#wb .row:has(.name:text-is("진동"))');
    const v = await page.evaluate(() => ({ has: typeof navigator.vibrate, rows: [...document.querySelectorAll('#wb .row .name')].map((x) => x.textContent) }));
    ok(v.has === 'undefined' && v.rows.includes('진동') && !v.rows.includes('진동 세기') && v.rows.length >= 8, 'v605 진동이 없는 기기 — 「진동 세기」 줄이 없다', `줄 ${v.rows.length}`);
    await page.click('#wb .row:has(.name:text-is("진동")) .btn'); await page.waitForTimeout(300);   // 진동이 없어도 눌러서 오류가 나지 않는다
    ok(errs.length === 0 && await page.isVisible('#wb .row:has(.name:text-is("진동"))'), 'v605 진동이 없는 기기 — 진동 줄을 눌러도 오류 없음', errs.slice(0, 2).join(' | '));
    await page.evaluate(() => window.__s2.freeze?.());
    await ctx.close();
  }
  // v628 원거리 — 궁사(844×390): 화난 몹이 붙으면 몇 초 안에 뒤로 뛴다 · 표적과 화면 거리 · 화살 밀림 · 전직 0→5를 바꾸면 손잡이가 그 단계로 그린다고 알림 · 4차+ 공중제비 · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').includes('range')) {
    console.log('— v628 원거리');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    await ctx.addInitScript(() => { try { localStorage.setItem('ifu.s2.opt', JSON.stringify({ sfx: false, bgm: false, saver: false, vib: false })); } catch { /* 저장 못 함 */ } });
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
    const rs = () => page.evaluate(() => window.__s2.rgState());
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="bow"]');
    await page.waitForSelector('#modal', { state: 'hidden' });
    await page.evaluate(async () => { const g = window.__s2.g, { expToNext } = await import(new URL('js/s2/tables/exp.js', location.href).href); for (let i = 0; i < 400 && g.S.hero.lv < 60; i++) g.addExp(expToNext(g.S.hero.lv) - g.S.hero.exp + 1); const T = g.stage(); T.idx = T.top = 62; T.kills = 0; T.auto = false; g.dirtyStats = true; if (g.bossFight) g.endChallenge(false); window.__s2.freeze(); });
    const h = await until(rs, (v) => v.hops >= 2 && v.thunks > 0, 20000);
    ok(h.ranged && h.hops >= 2 && h.last && Math.abs(h.last.dir) === 1 && h.last.len >= 900 && h.last.job === 'bow', 'v628 원거리 — 궁사: 화난 몹이 붙으면 20초 안에 뒤로 뛴다(엔진 hop → 화면)', JSON.stringify({ hops: h.hops, last: h.last }));
    ok(h.thunks > 0, 'v628 원거리 — 화살이 몹을 민다(닿을 때 탁 불꽃)', h.thunks);
    // v645 14번(4.9초)만 재면 몹 여럿이 한꺼번에 붙은 몇 초가 가운데 값을 끌어내렸다(보통 180~230px · 한 번 120) → 30번(10.5초)
    const ds = []; for (let i = 0; i < 30; i++) { await page.waitForTimeout(350); const v = (await rs()).dpx; if (v != null) ds.push(v); }
    ds.sort((a, b2) => a - b2); const med = ds[ds.length >> 1];
    ok(ds.length >= 12 && med > 120, 'v628 원거리 — 표적과 화면 거리(가운데 값) 120px 넘게', `가운데 ${Math.round(med)} · ${ds.map(Math.round).join(',')}`);
    const tiers = [];
    for (let a = 0; a <= 5; a++) { await page.evaluate((n) => { window.__s2.g.S.hero.adv = n; }, a); const v = await until(rs, (x) => x.tier === a, 3000); tiers.push({ a, tier: v.tier, adv: v.adv, gh: v.cfg.ghosts }); }
    ok(tiers.every((x) => x.tier === x.a && x.adv === x.a) && tiers[5].gh > tiers[0].gh, 'v628 원거리 — 전직 0→5로 바꾸면 손잡이가 그 단계로 그린다고 알림(잔상 수가 는다)', tiers.map((x) => `${x.a}:${x.tier}/${x.gh}`).join(' '));
    // 5차에서 뛰는 순간을 확실히 — 무인을 바닥 가운데에, 화난 몹 하나를 1m 앞에(맵 끝 · 짧은 발판에 몰려 있으면 안 뛰니까)
    let f = await rs(); const g0 = f.ghosts;
    for (let i = 0; i < 4 && !(f.flips > 0); i++) {
      await page.evaluate(() => { const g = window.__s2.g, F = g.ensureFight(), H = F.hero, m = F.mobs.find((x) => x.kind === 'mob'); if (!m) return; H.x = Math.round(F.def.map.w / 2); H.y = 0; H.vy = 0; H.plat = 0; H.hopReady = 0; H.lockUntil = 0; m.plat = 0; m.y = 0; m.x = H.x + 1000; m.angry = true; });
      f = await until(rs, (x) => x.flips > 0, 3000);
    }
    ok(f.flips > 0 && f.ghosts > g0, 'v628 원거리 — 4차+ 궁사는 뒤로 공중제비 · 잔상', `공중제비 ${f.flips} · 잔상 ${g0} → ${f.ghosts}`);
    ok(errs.length === 0, 'v628 원거리 — 콘솔 오류 없음', errs.slice(0, 2).join(' | '));
    await page.evaluate(() => window.__s2.freeze?.());
    await ctx.close();
  }
  // v632 자동 움직임 — 검객 · 궁사(844×390 · 667×375): 20초 홀로 사냥 · 처치가 오르고 · 돌아섬이 적고(20초에 12번 아래) · 먼 표적 꺾쇠가 뜨고 · 그래픽 낮음이면 안 뜸 · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').includes('auto')) {
    console.log('— v632 자동 움직임');
    for (const [job, W, H, low] of [['sword', 844, 390, false], ['bow', 667, 375, false], ['sword', 844, 390, true]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript((lo) => { try { localStorage.setItem('ifu.s2.opt', JSON.stringify({ sfx: false, bgm: false, saver: false, vib: false, ...(lo ? { gfx: 'low' } : {}) })); } catch { /* 저장 못 함 */ } }, low);
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click(`#modal .jobcard[data-job="${job}"]`);
      await page.waitForSelector('#modal', { state: 'hidden' });
      const st0 = await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); T.auto = false; if (g.bossFight) g.endChallenge(false); window.__s2.freeze(); const F = g.ensureFight(); return { ...window.__s2.amState(), kills: F.kills }; });   // 첫 칸 그대로(두목 도전은 끔)
      await page.waitForTimeout(low ? 8000 : 20000);
      const st = await page.evaluate(() => ({ ...window.__s2.amState(), kills: window.__s2.g.ensureFight().kills, low: window.__s2.lowGfx() }));
      const turns = st.turns - st0.turns, kills = st.kills - st0.kills, tag = `${job} ${W}×${H}${low ? ' 그래픽 낮음' : ''}`;
      if (!low) {
        await page.screenshot({ path: path.join(OUT, `am-${job}-${W}.png`) });
        ok(st.auto && kills >= 4 && st.picks - st0.picks >= 4, `v632 자동 움직임 ${tag} — 20초 홀로 사냥 · 처치 오름`, `처치 ${kills} · 표적 ${st.picks - st0.picks}`);
        ok(turns <= 12, `v632 자동 움직임 ${tag} — 20초에 돌아섬 12번 아래`, turns);
        // v645 먼 표적(사거리 × 1.2 너머)은 몹이 우연히 멀리 생겨야 와서 — 궁사(사거리 5200)는 20초 안에 안 올 때가 있었다(15초 더 기다려도 가끔)
        //   → 그때는 몹을 모두 치우고 가장 먼 자리에 하나만 놓는다(그 몹을 고르게) — 꺾쇠가 꼭 떠야 한다
        if (st.marks <= st0.marks) {
          await page.evaluate(() => { const F = window.__s2.g.ensureFight(), H = F.hero, sp = F.def.map.spots, X = (s2) => s2.x ?? s2[0]; F.mobs.length = 0; F.spawn('a', sp.reduce((a2, s2) => (Math.abs(X(s2) - H.x) > Math.abs(X(a2) - H.x) ? s2 : a2))); H.target = -1; });
          for (let w = 0; w < 40 && st.marks <= st0.marks; w++) { await page.waitForTimeout(100); Object.assign(st, await page.evaluate(() => window.__s2.amState())); }
        }
        ok(st.marks > st0.marks, `v632 자동 움직임 ${tag} — 먼 표적을 고르면 발밑 꺾쇠`, `${st.marks - st0.marks} · 회피로 좁힘 ${st.dashes - st0.dashes}`);
      } else ok(st.low && st.picks > st0.picks && st.marks === st0.marks, `v632 자동 움직임 ${tag} — 꺾쇠 안 그림(사냥은 그대로)`, `표적 ${st.picks - st0.picks} · 꺾쇠 ${st.marks - st0.marks}`);
      ok(errs.length === 0, `v632 자동 움직임 ${tag} — 콘솔 오류 없음`, errs.slice(0, 2).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  // v614 첫 판 길 안내 — 자동 시험에선 window.__s2coach 를 켜야 뜬다. 세 걸음을 「다음」으로 · 구멍이 그 대상과 겹치는지 · 다시 열어도 안 뜸 · 하던 세이브엔 안 뜸 · 길잡이 살짝 빛남
  if (!process.env.ONLY || process.env.ONLY.split(',').includes('coach')) {
    for (const [W, H] of [[844, 390], [667, 375]]) {
      console.log(`— 길 안내 ${W}×${H}`);
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2coach = true; });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard >> nth=0');
      await page.waitForSelector('#coach .co-hole', { timeout: 4000 });
      const TGT = ['#cv', '#qc', '#mb .nb[data-tab="bag"]'], seen = [];
      for (let i = 0; i < 3; i++) {
        await page.waitForFunction((n) => document.querySelector('#coach')?.dataset.step === String(n), i + 1);
        await page.waitForTimeout(350);   // 구멍이 미끄러져 자리 잡기(0.25초)
        const r = await page.evaluate((sel) => {
          const R = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; };
          const hole = R(document.querySelector('#coach .co-hole')), tg = R(document.querySelector(sel)), bub = R(document.querySelector('#coach .co-bub'));
          const shadow = getComputedStyle(document.querySelector('#coach .co-hole')).boxShadow;
          return { hole, tg, bub, shadow, t: document.querySelector('#coach .co-t').textContent, modal: document.getElementById('modal').classList.contains('hidden'), W: innerWidth, H: innerHeight };
        }, TGT[i]);
        const ov = (a, c) => Math.max(0, Math.min(a[2], c[2]) - Math.max(a[0], c[0])) * Math.max(0, Math.min(a[3], c[3]) - Math.max(a[1], c[1]));
        const area = (a) => (a[2] - a[0]) * (a[3] - a[1]);
        const inV = (a) => a[0] >= -1 && a[1] >= -1 && a[2] <= r.W + 1 && a[3] <= r.H + 1;
        // 들판은 #cv 안의 일부 · 나머지 둘은 대상 전체를 감싼다
        const good = i === 0 ? ov(r.hole, r.tg) >= area(r.hole) * 0.95 && area(r.hole) > 0.12 * r.W * r.H : ov(r.hole, r.tg) >= area(r.tg) * 0.95;
        ok(good && inV(r.hole) && inV(r.bub) && /rgba?\(0, 0, 0/.test(r.shadow) && r.modal, `v614 길 안내 ${i + 1}/3 — 구멍이 대상과 겹침 · 말풍선 화면 안 · 어둡게`, `${r.t} · 구멍 ${r.hole.map(Math.round)} · 대상 ${r.tg.map(Math.round)}`);
        if (i > 0) ok(ov(r.hole, r.bub) === 0, `v614 길 안내 ${i + 1}/3 — 말풍선이 구멍을 가리지 않음`);
        seen.push(r.t);
        if (i === 2) ok(await page.evaluate(() => document.querySelector('#coach .co-next').textContent === '뽑으러 가기' && document.querySelector('#coach .co-skip').textContent === '나중에'), 'v835 길 안내 마지막 걸음 — 단추가 「나중에 · 뽑으러 가기」');
        else ok(await page.evaluate(() => document.querySelector('#coach .co-next').textContent === '다음' && document.querySelector('#coach .co-skip').textContent === '건너뛰기'), `v835 길 안내 ${i + 1}/3 — 단추는 「건너뛰기 · 다음」 그대로`);
        await page.click('#coach .co-next');
      }
      ok(seen[0].startsWith('싸움은 저절로') && seen[1].startsWith('길잡이') && seen[2].startsWith('장비 뽑기'), 'v614 길 안내 — 들판 · 길잡이 · 장비 순서', seen.join(' / '));
      await page.waitForTimeout(300);
      ok(await page.evaluate(() => !document.querySelector('#coach') && localStorage.getItem('ifu.s2.coach') === 'done' && window.__s2.coachStep() === -1), 'v614 길 안내 끝 — 사라지고 이 기기에 적힘');
      ok(await page.evaluate(() => document.getElementById('panel').classList.contains('open') && /뽑기/.test(document.querySelector('#panel .subtabs .on')?.textContent || '') && [...document.querySelectorAll('#panel-body .btn')].some((x) => /뽑기/.test(x.textContent))), 'v835 길 안내 끝 — 장비 뽑기 화면이 열린다(전엔 닫히기만 했다)');
      await page.evaluate(() => document.getElementById('panel-close').click()); await page.waitForTimeout(300);
      // 길잡이 1~5 — 20초 손대지 않으면 살짝 빛남(시험 손잡이로 시간을 건너뜀)
      ok(await page.evaluate(() => window.__s2.nudgeTest() && document.getElementById('qc').classList.contains('nudge')), 'v614 길잡이 1~5 — 가만히 있으면 길잡이 칸이 빛남');
      // 다시 열면 안 뜸(같은 세이브 · 첫 판 아님 — 이때는 출석 카드가 뜬다)
      await page.evaluate(() => { window.__s2.save(); window.__s2.freeze(); });
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(2000);
      ok(await page.evaluate(() => !document.querySelector('#coach') && !!window.__s2.g), 'v614 다시 열어도 길 안내는 다시 안 뜸');
      ok(await page.isVisible('#modal .rets .ra-g') && /오늘의 출석/.test(await page.textContent('#modal .sheet')), 'v614 둘째 판부터는 「오늘의 출석」 카드가 뜬다(v839)');
      // 하던 세이브(처치 1 이상)에 길 안내 기록이 없어도 안 띄우고 끝낸 것으로 적는다
      await page.evaluate(() => { localStorage.removeItem('ifu.s2.coach'); window.__s2.save(); window.__s2.freeze(); });
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1800);
      ok(await page.evaluate(() => !document.querySelector('#coach') && localStorage.getItem('ifu.s2.coach') === 'done'), 'v614 이미 하던 세이브 — 길 안내 없이 끝낸 것으로');
      ok(errs.length === 0, 'v614 길 안내 — 콘솔 오류 없음', errs.slice(0, 2).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
    // 밝힌 곳(장비 단추)을 눌러도 다음 · 「건너뛰기」는 바로 끝
    { const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2coach = true; });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard >> nth=3');
      await page.waitForSelector('#coach .co-hole', { timeout: 4000 }); await page.waitForTimeout(350);
      const hc = async () => { const b2 = await page.$eval('#coach .co-hole', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await page.mouse.click(b2[0], b2[1]); await page.waitForTimeout(350); };
      await hc();
      ok(await page.evaluate(() => document.querySelector('#coach')?.dataset.step === '2'), 'v614 밝힌 곳을 누르면 다음 걸음');
      await page.click('#coach .co-skip');
      ok(await page.evaluate(() => !document.querySelector('#coach') && localStorage.getItem('ifu.s2.coach') === 'done' && !document.getElementById('panel').classList.contains('open')), 'v614 건너뛰기 — 바로 끝 · 적힘');
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close(); }
  }
  // v630 들판 HUD 겹침 — 알림 줄 ↔ Lv · HP 상자 · 업적 알림 ↔ 사냥터 이름 · Stage 줄 · 두목 도전 ↔ 기연 · 받을 보상 · 전투력 알림 ↔ 사냥터 이름 · 결과 창 단추 ↔ 알림
  if (!process.env.ONLY || process.env.ONLY.split(',').includes('hud')) {
    const box = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 2 && r.height > 2 && cs.display !== 'none' && cs.visibility !== 'hidden' ? [r.left, r.top, r.right, r.bottom] : null; };
    for (const [W, H] of [[844, 390], [740, 360], [667, 375], [568, 320]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(15000);
      const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard >> nth=0');
      await page.waitForTimeout(700);
      for (let i = 0; i < 3; i++) { if (await page.isVisible('#modal:not(.hidden)')) { const att = await page.$('#modal .btn:has-text("출석")'); if (att) { await att.click(); await page.waitForTimeout(400); const okb = await page.$('#att-ok'); if (okb) await okb.click(); } else { const x = await page.$('#modal .btn'); if (x) await x.click(); } await page.waitForTimeout(300); } }
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 60; g.S.hero.adv = 2; g.dirtyStats = true; g.S.auto = { ...(g.S.auto || {}) }; g.canChallenge = () => true; g.autoReady = () => false; });
      await page.waitForTimeout(800);
      await page.evaluate(() => { const g = window.__s2.g; g.emit('kill', { n: 5000 }); g.S.hero.lv += 1; g.dirtyStats = true; });
      await page.waitForTimeout(700);
      const R = await page.evaluate((bx) => { const box = eval(bx); const L = document.getElementById('loglines'); return { me: box('#me'), log: L && L.textContent.trim() ? box('#loglines') : null, tc: box('#tc'), tr: box('#tr'), ach: box('.achpop'), boss: box('#btn-boss'), fc: box('#fc'), rc: box('#rc'), pw: box('.pwpop') }; }, `(${box})`);
      const hit = (a, c) => !!(a && c && Math.min(a[2], c[2]) - Math.max(a[0], c[0]) > 2 && Math.min(a[3], c[3]) - Math.max(a[1], c[1]) > 2);
      ok(!R.log || R.log[3] <= R.me[1] + 1, `v630 ${W}×${H} 알림 줄이 Lv · HP 상자 위에(겹치지 않음)`, R.log ? `줄 아래 ${Math.round(R.log[3])} · 상자 위 ${Math.round(R.me[1])}` : '줄 없음');
      ok(!hit(R.ach, R.tc) && !hit(R.ach, R.tr), `v630 ${W}×${H} 업적 알림이 사냥터 이름 · Stage 줄 · 오른쪽 위 단추를 가리지 않음`, R.ach ? R.ach.map(Math.round).join(',') : '알림 없음');
      ok(!hit(R.boss, R.fc) && !hit(R.boss, R.rc) && !hit(R.boss, R.tc), `v630 ${W}×${H} 두목 도전 단추가 기연 · 받을 보상 · Stage 줄과 겹치지 않음`, R.boss ? R.boss.map(Math.round).join(',') : '단추 없음');
      ok(!hit(R.pw, R.tc), `v630 ${W}×${H} 전투력 알림이 사냥터 이름 · Stage 줄을 가리지 않음`, R.pw ? R.pw.map(Math.round).join(',') : '알림 없음');
      if (W === 844 || W === 667) {
        // 결과 창 — 알림이 「다음 스테이지」 단추를 가리지 않는다
        await page.evaluate(() => { const g = window.__s2.g; delete g.autoReady; g.stage().kills = 99; g.challenge(); if (g.bossFight) g.endChallenge(false); });   // v826 이기면 창 대신 띠 → 진 창(단추 셋)으로 본다
        await page.waitForSelector('#res.open', { timeout: 30000 }).catch(() => {});
        if (await page.isVisible('#res.open')) {
          await page.evaluate(() => window.__s2.toast('현상수배 완료! 알림 시험'));
          await page.waitForTimeout(350);
          const T = await page.evaluate(() => { const t = document.querySelector('#toast .toast')?.getBoundingClientRect(); const bs = [...document.querySelectorAll('#res .rp button, #res .rp label')].map((b) => b.getBoundingClientRect()).filter((r) => r.width > 2); return { t: t && [t.left, t.top, t.right, t.bottom], bs: bs.map((r) => [r.left, r.top, r.right, r.bottom]) }; });
          ok(T.t && T.bs.length && !T.bs.some((r) => hit(T.t, r)), `v630 ${W}×${H} 결과 창이 떠 있을 때 알림이 단추를 가리지 않음`, T.t ? T.t.map(Math.round).join(',') : '알림 없음');
        } else ok(false, `v630 ${W}×${H} 결과 창이 떠야 한다(두목 도전)`);
      }
      ok(errs.length === 0, `v630 ${W}×${H} HUD — 오류 없음`, errs.slice(0, 2).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  // v629 컴퓨터 화면 고정 — 마우스 기기는 pc.html 틀(가로 · 높이 720 · 폭 16:9~2.17)에 넣어 창 크기에 맞춰 키운다. 자동 시험은 ?pcfix=1 일 때만 틀로 간다
  if (!process.env.ONLY || process.env.ONLY.split(',').includes('pc')) {
    for (const [W, H, LW, LH] of [[1920, 950, 1455, 720], [1000, 1150, 1280, 720], [2560, 1000, 1562, 720], [1366, 657, 1366, 657]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(15000);
      const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE + '?pcfix=1', { waitUntil: 'domcontentloaded' });
      await page.waitForURL(/pc\.html\?pcfix=1/).catch(() => {});
      const fr = page.frameLocator('#pcf');
      await fr.locator('#modal:not(.hidden) .jobcard').first().waitFor();
      await fr.locator('#modal .jobcard').first().click();
      const inner = page.frames().find((f) => f !== page.mainFrame());
      await inner.waitForFunction(() => window.__s2?.g);
      await page.waitForTimeout(1200);
      const o = await page.evaluate(() => { const r = document.getElementById('pcf').getBoundingClientRect(); return { l: r.left, t: r.top, w: r.width, h: r.height, s: window.__pcScale }; });
      const i = await inner.evaluate(() => { const c = document.getElementById('cv'); return { iw: innerWidth, ih: innerHeight, land: document.body.classList.contains('land') && !document.body.classList.contains('rot'), cw: c.width, ccw: c.clientWidth, s: window.__pcScale }; });
      const fits = o.l >= -1 && o.t >= -1 && o.l + o.w <= W + 1 && o.t + o.h <= H + 1 && Math.abs(o.l - (W - o.w) / 2) <= 1 && Math.abs(o.t - (H - o.h) / 2) <= 1 && (Math.abs(o.w - W) <= 1 || Math.abs(o.h - H) <= 1);
      ok(page.url().includes('pc.html') && fits && Math.abs(i.iw - LW) <= 1 && Math.abs(i.ih - LH) <= 1 && i.land, `v629 컴퓨터 ${W}×${H} → 가로 틀 ${LW}×${LH} · 창에 맞춰 ×${o.s.toFixed(2)} · 가운데`, `틀 ${Math.round(o.w)}×${Math.round(o.h)} @${Math.round(o.l)},${Math.round(o.t)} · 안 ${i.iw}×${i.ih}`);
      ok(Math.abs(i.cw - Math.round(i.ccw * Math.min(2, i.s))) <= 2, `v629 ${W}×${H} 들판 캔버스는 키운 만큼 촘촘히(흐리지 않게)`, `${i.cw} = ${i.ccw} × ${Math.min(2, i.s).toFixed(2)}`);
      if (W === 1920) {
        await inner.evaluate(() => window.__s2.g.setAuto(false));
        const x0 = await inner.evaluate(() => window.__s2.g.ensureFight().hero.x);
        await page.keyboard.down('ArrowRight'); await page.waitForTimeout(600); await page.keyboard.up('ArrowRight');
        const x1 = await inner.evaluate(() => window.__s2.g.ensureFight().hero.x);
        ok(x1 !== x0, 'v629 틀 안에서도 키보드로 움직인다', `${x0} → ${x1}`);
        await inner.evaluate(() => window.__s2.g.setAuto(true));
        await fr.locator('#b-opt').click(); await page.waitForTimeout(400);
        ok(/컴퓨터 화면 고정/.test(await fr.locator('#panel').textContent()), 'v629 설정에 「컴퓨터 화면 고정」');
      }
      ok(errs.length === 0, `v629 ${W}×${H} 틀 — 오류 없음`, errs.slice(0, 2).join(' | '));
      await inner.evaluate(() => window.__s2.freeze?.()).catch(() => {});
      await ctx.close();
    }
    // 손가락 기기는 틀로 가지 않는다 · 끈 사람(ifu-s2-pcfix=0)도 그대로
    { const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, isMobile: true, hasTouch: true, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); await page.goto(BASE + '?pcfix=1', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
      ok(/index\.html/.test(page.url()) && !(await page.$('#pcf')), 'v629 손가락 기기는 틀 없이 그대로');
      await page.goto(BASE.replace('index.html', 'pc.html'), { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
      ok(/index\.html/.test(page.url()) && !(await page.$('#pcf')), 'v629 손가락 기기로 pc.html 주소를 열어도 틀 없이 게임으로');
      await ctx.close(); }
    { const ctx = await b.newContext({ viewport: { width: 1920, height: 950 }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { try { localStorage.setItem('ifu-s2-pcfix', '0'); } catch (e) { /* 없음 */ } });
      const page = await ctx.newPage(); await page.goto(BASE + '?pcfix=1', { waitUntil: 'domcontentloaded' }); await page.waitForTimeout(1200);
      ok(/index\.html/.test(page.url()) && !(await page.$('#pcf')), 'v629 「컴퓨터 화면 고정」을 끈 사람은 창 전체 그대로');
      await ctx.close(); }
  }
  // v628 무공 · 오라 — 전직 0 → 5차: 오라 차수가 따라온다 · 차수가 오르면 전직 순간(덮개 → 띠 + 한 줄 · 누르면 넘김) · 전직 던전 결과 창은 붙잡았다가 넘기면 바로
  //   · 무공(차수마다 PRE · REL · POST — 수명이 차수만큼 길다) · 맞는 때는 PRE 뒤 · 전직 창 빛깔 동그라미 여섯 · 줄을 누르면 미리 보기 · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'sk2')) {
    console.log('— v628 무공 · 오라');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(80); } };
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' });
    await page.waitForTimeout(800);
    const live = () => page.evaluate(() => ({ tier: window.__s2.auTier(), ...window.__s2.auLive(), adv: window.__s2.g.S.hero.adv, ban: document.querySelector('.jb-ban')?.textContent || '' }));
    ok((await live()).tier === 0, 'v628 0차 — 오라 없음', JSON.stringify(await live()));
    const seen = [];
    for (let n = 1; n <= 5; n++) {
      await page.evaluate((x) => { window.__s2.g.S.hero.adv = x; }, n);
      const a = await until(live, (v) => !!v.trans);
      if (n === 3) {   // 한 번은 띠까지 본다 — 「3차 전직 — 이름」 + 「평타 · 무공 빛깔이 바뀌었어요」
        const bn = await until(live, (v) => !!v.ban, 3000);
        ok(a.trans?.n === 3 && a.skip && /^JOB ADVANCE3차 전직 — \S+/.test(bn.ban) && /평타 · 무공 빛깔이 바뀌었어요/.test(bn.ban), 'v628 전직 순간 — 덮개 → 띠(새 차수 · 빛깔이 바뀌었다는 한 줄)', bn.ban);
      }
      await page.mouse.click(422, 200);   // 누르면 넘김(덮개든 띠든)
      const b2 = await until(live, (v) => !v.trans && !v.skip && !v.ban && v.tier === n);
      seen.push(`${n}:${b2.tier}/${b2.parts}`);
      ok(a.trans?.n === n && !b2.trans && !b2.skip && !b2.ban && b2.tier === n && b2.parts >= n, `v628 ${n}차 — 전직 순간이 돌고 누르면 넘어감 · 오라 ${n}차`, JSON.stringify({ a: a.trans, tier: b2.tier, parts: b2.parts }));
    }
    // 전직 던전 결과 창 — 전직 순간 동안은 붙잡았다가, 넘기면 바로 열린다
    await page.evaluate(() => window.__s2.g.feed.push({ k: 'advance', n: 5 }, { k: 'dungeon-end', type: 'job', cleared: true, n: 5, title: '5차 전직', ms: 30000, kills: 12, deaths: 0, gold: 100, exp: 0, tix: 0, stones: 0 }));
    const hd = await until(() => page.evaluate(() => ({ held: window.__s2.auLive().held, res: document.getElementById('res').classList.contains('open') })), (v) => v.held);
    ok(hd.held && !hd.res, 'v628 전직 던전 결과 창은 전직 순간 동안 붙잡힌다', JSON.stringify(hd));
    await page.mouse.click(422, 200);
    const rs = await until(() => page.evaluate(() => ({ res: document.getElementById('res').classList.contains('open'), t: document.querySelector('#res .rnew')?.textContent || '', skip: !!document.querySelector('#au-skip') })), (v) => v.res);
    ok(rs.res && /5차 전직/.test(rs.t) && !rs.skip, 'v628 넘기면 결과 창이 바로(덮개 없이 누를 수 있다)', JSON.stringify(rs));
    if (rs.res) { await page.click('#rout'); await page.waitForTimeout(150); }
    // 무공 — 5차 무공 세트로 사냥: 쓴 무공 · 맞는 때(PRE 뒤) · 수명(PRE + REL + POST)
    await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 120; g.hero.kitUnlock(); g.dirtyStats = true; });
    const sk = await until(() => page.evaluate(() => window.__s2.skTier()), (v) => v.casts >= 3 && v.hits.length >= 3, 15000);
    const L = sk.last, lifeOk = !!L && L.life === sk.pre[L.tier] + sk.rel[L.tier] + sk.post[L.tier];
    const late = sk.hits.filter((h) => h.ms < sk.pre[h.tier]);
    ok(sk.casts >= 3 && !!L && L.adv === 5 && L.sparks === 12 && L.size > 1 && lifeOk, 'v628 5차 무공 — 차수 빛깔 · 전직만큼 크게 · 불티 12 · 수명 = PRE + REL + POST', JSON.stringify({ casts: sk.casts, last: L }));
    ok(sk.hits.length >= 3 && !late.length, 'v628 무공 숫자 · 번쩍은 기 모음(PRE) 뒤 — 그림이 닿는 때', JSON.stringify(sk.hits.slice(-5)));
    // 전직 창 — 지금 빛깔 + 차수 다섯 = 동그라미 여섯 · 빛깔은 advPal · 줄을 누르면 왼쪽 무인이 그 차수 오라(미리 보기)
    await page.click('#mb .nb[data-key]'); await page.waitForSelector('#wb .sk-slot');
    await page.click('#panel-body .subtabs button:text-is("전직")'); await page.waitForSelector('#wb .jb-t .au-sw');
    const sw = await page.evaluate(async () => { const { advPal } = await import(new URL('js/s2/ui/advfx.js', location.href).href), H = window.__s2.g.S.hero, all = [...document.querySelectorAll('#wb .au-sw')];
      const rung = [...document.querySelectorAll('#wb .jb-t .au-sw')].map((e) => e.style.getPropertyValue('--c').trim());
      return { n: all.length, rung, want: [1, 2, 3, 4, 5].map((i) => advPal(H.job, i).c), now: document.querySelector('#wb .au-now .au-sw')?.style.getPropertyValue('--c').trim(), nowWant: advPal(H.job, H.adv).c, over: document.getElementById('wb').scrollWidth - document.getElementById('wb').clientWidth }; });
    ok(sw.n === 6 && sw.rung.join() === sw.want.join() && sw.now === sw.nowWant && sw.over <= 1, 'v628 전직 창 — 빛깔 동그라미 여섯(지금 + 차수 다섯) · advPal 빛깔 · 넘침 없음', JSON.stringify(sw));
    await page.click('#wb .jb-t[data-n="2"] .jb-tx');
    const pv = await page.evaluate(() => ({ cap: document.querySelector('#wb .au-cap')?.textContent, pv: [...document.querySelectorAll('#wb .jb-t.au-pv')].map((e) => e.dataset.n).join() }));
    ok(pv.cap === '2차 빛깔 미리 보기' && pv.pv === '2', 'v628 전직 창 — 줄을 누르면 그 차수 빛깔 미리 보기', JSON.stringify(pv));
    await page.click('#panel-close');
    // 그래픽 낮음 — 오라 끔(0) · 전직 순간은 띠만(바로) · 누르면 넘김 · 무공은 선 하나씩(오류 없이)
    const gfx = async () => { await page.click('#b-opt'); await page.click('#wb .row:has(.name:text-is("그래픽")) .btn'); const low = await page.evaluate(() => window.__s2.lowGfx()); await page.click('#panel-close'); return low; };
    const lowOn = await gfx();
    await page.evaluate(() => { window.__s2.g.S.hero.adv = 4; }); await page.waitForTimeout(200);
    await page.evaluate(() => window.__s2.g.feed.push({ k: 'advance', n: 5 }));
    const lw = await until(live, (v) => !!v.trans && !!v.ban);
    ok(lowOn && lw.trans?.low && /5차 전직/.test(lw.ban) && lw.tier === 0, 'v628 그래픽 낮음 — 오라 끔 · 전직 순간은 띠만', JSON.stringify({ low: lowOn, trans: lw.trans, tier: lw.tier }));
    await page.mouse.click(422, 200);
    const lw2 = await until(live, (v) => !v.trans && !v.skip && !v.ban);
    const c0 = (await page.evaluate(() => window.__s2.skTier())).casts;
    const lc = await until(() => page.evaluate(() => window.__s2.skTier()), (v) => v.casts >= c0 + 2, 30000);   // v823 12초 → 30초: 여러 묶음을 함께 돌려 기계가 바쁘면 12초 안에 한 번만 나가 가끔 놓쳤다(조건이 맞으면 바로 넘어가므로 평소엔 그대로)
    ok(!lw2.trans && !lw2.ban && lc.casts >= c0 + 2 && lc.last?.sparks === 0, 'v628 그래픽 낮음 — 넘김 · 무공은 덧그림 없이(불티 0)', JSON.stringify({ casts: lc.casts - c0, last: lc.last }));
    if (lowOn) await gfx();
    ok(errs.length === 0, 'v628 무공 · 오라 — 콘솔 오류 없음', errs.slice(0, 3).join(' | '));
    await page.evaluate(() => window.__s2.freeze?.());
    await ctx.close();
  }
  // v632 무공 변형 — 무공 강화 4단: 15점 쓰면 카드 둘(움직이는 그림 · 무리/두목 쪽) · 고르기 → 빛남 · 저장(다시 열어도) · 사냥터에서 그 변형 그림(skVar) · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'tv')) {
    console.log('— v632 무공 변형');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(80); } };
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(600);
    // Lv140 · 5차 · 천지일검(sword_7)에만 점수 16
    await page.evaluate(async () => { const { treeOf, skillById } = await import(new URL('js/s2/tables/kit.js', location.href).href), g = window.__s2.g; g.S.hero.lv = 140; g.S.hero.adv = 5; g.hero.kitUnlock(); g.dirtyStats = true; for (const nd of treeOf(skillById('sword_7'))) while (g.hero.treeSpent('sword_7') < 16 && g.treeUp('sword_7', nd.n)); });
    const openTree = async () => { await page.click('#mb .nb[data-key]'); await page.waitForSelector('#wb .sk-slot'); await page.click('#panel-body .subtabs button:text-is("무공 강화")'); await page.waitForSelector('#wb .sk-tree'); await page.click('#wb .sk-pick .chip[data-id="sword_7"]'); await page.waitForSelector('#wb .tv-row[data-id="sword_7"]'); };
    await openTree();
    const cv = () => page.evaluate(() => [...document.querySelectorAll('#wb .tv-cv')].map((c) => { const d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let h = 0; for (let i = 3; i < d.length; i += 4 * 7) h = (h * 31 + d[i]) >>> 0; return h; }));
    const c1 = await cv(); await page.waitForTimeout(350); const c2 = await cv();
    const t0 = await page.evaluate(() => { const row = document.querySelector('#wb .tv-row'), cards = [...row.querySelectorAll('.tv-card')], wb = document.getElementById('wb'); return { on: row.classList.contains('on'), n: cards.length, vs: cards.map((c) => c.dataset.v).join(), tags: cards.map((c) => c.querySelector('.tv-tag').textContent).join(), btn: cards.map((c) => !c.querySelector('.btn').disabled).join(), over: wb.scrollWidth - wb.clientWidth }; });
    ok(t0.on && t0.n === 2 && t0.vs === 'fork,back' && t0.tags === '무리 쪽,두목 쪽' && t0.btn === 'true,true' && c1.length === 2 && c1.some((h, i) => h !== c2[i]) && t0.over <= 1, 'v632 무공 강화 4단 — 카드 둘(세 갈래 · 되돌아옴) · 움직이는 그림 · 고르기 · 넘침 없음', JSON.stringify({ ...t0, anim: c1.map((h, i) => h !== c2[i]) }));
    await page.click('#wb .tv-card[data-v="fork"] .btn'); await page.waitForTimeout(300);
    const t1 = await page.evaluate(() => { const K = window.__s2.g.hero.kitState(), on = document.querySelector('#wb .tv-card.on'); return { v: K.var?.sword_7, on: on?.dataset.v, glow: on ? getComputedStyle(on).boxShadow !== 'none' : false, other: document.querySelector('#wb .tv-card[data-v="back"] .btn').disabled, txt: document.querySelector('#wb .tv-card.on .btn').textContent, kit: window.__s2.g.hero.battleKit().find((k) => k.id === 'sword_7').vr }; });
    ok(t1.v === 'fork' && t1.on === 'fork' && t1.glow && t1.other && t1.txt === '고름' && t1.kit === 'fork', 'v632 고르면 그 카드가 빛나고(고름) · 다른 쪽은 막힘 · 전투 무공에 실림', JSON.stringify(t1));
    const sv = await page.evaluate(async () => { window.__s2.save(); const { Game } = await import(new URL('js/s2/game.js', location.href).href), g2 = Game.load(window.__s2.g.save(), Date.now()); return { v: g2.hero.kitState().var?.sword_7 || null, kit: g2.hero.battleKit().find((k) => k.id === 'sword_7').vr }; });
    ok(sv.v === 'fork' && sv.kit === 'fork', 'v632 고른 변형은 세이브에 남는다(불러와도 세 갈래)', JSON.stringify(sv));
    // 사냥터 — 천지일검만 자동으로: 쓸 때 세 갈래 그림(skVar) · cast 사건 [8]
    await page.evaluate(() => { document.querySelector('#panel-close')?.click(); const g = window.__s2.g, K = g.hero.kitState(); K.off = K.slots.filter((x) => x !== 'sword_7'); g.dirtyStats = true; });
    const fv = await until(() => page.evaluate(() => window.__s2.skVar()), (v) => v.some((q) => q.vr === 'fork' && q.id === 'sword_7'), 15000);
    ok(fv.some((q) => q.vr === 'fork' && q.id === 'sword_7'), 'v632 사냥터 — 고른 변형이 무공 그림에 보인다(세 갈래)', JSON.stringify(fv.slice(-3)));
    ok(errs.length === 0, 'v632 무공 변형 — 콘솔 오류 없음', errs.slice(0, 3).join(' | '));
    await page.evaluate(() => window.__s2.freeze?.());
    await ctx.close();
  }
  // v634 강함 진맥 · 기능 열림 띠 — 자동 시험에선 window.__s2feat 을 켜야 띠가 뜬다. 띠 · 구멍(그 창 단추) · 가 보기 → 그 칸 · 한 번만 · 두목전 중엔 기다림 /
  //   캐릭터 → 스탯 「강함 진맥」 층 막대 · 가장 뒤처진 줄 「여기부터」 · 가기 / 두목에게 지면 결과 창에 「가장 뒤처진 것」 · 가기
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'dg2')) {
    for (const [W, H] of [[844, 390], [667, 375]]) {
      console.log(`— v634 강함 진맥 · 기능 열림 ${W}×${H}`);
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2feat = true; });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
      const lvTo = (L) => page.evaluate(async (L) => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g; g.addExp(cumExp(L) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); }, L);
      // 처음 켤 때 이미 지난 것(Lv 9 — 원정)은 조용히 본 것으로 → Lv 12 무한 탑만 뜬다
      await lvTo(9);   // 레벨을 먼저 올리고 · 지운 뒤 바로 같은 자리에서 한 번 돈다(1초 타이머가 사이에 끼지 않게)
      const f0 = await page.evaluate(() => { window.__s2pz.featReset(); localStorage.removeItem('ifu.s2.feat'); return window.__s2pz.featTick(); });
      await lvTo(12);
      const f1 = await until(() => page.evaluate(() => (window.__s2pz.featTick(), document.querySelector('#feat')?.dataset.id || null)), (v) => !!v);
      await page.waitForTimeout(200);
      const r1 = await page.evaluate(() => { const R = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }; return { hole: R(document.querySelector('#feat .co-hole')), tg: R(document.querySelector('.nb[data-tab="dgn"]')), bub: R(document.querySelector('#feat .co-bub')), ban: document.querySelector('#feat .ft-ban').textContent, W: innerWidth, H: innerHeight, seen: JSON.parse(localStorage.getItem('ifu.s2.feat') || '[]') }; });
      const ov = (a, c) => Math.max(0, Math.min(a[2], c[2]) - Math.max(a[0], c[0])) * Math.max(0, Math.min(a[3], c[3]) - Math.max(a[1], c[1])), area = (a) => (a[2] - a[0]) * (a[3] - a[1]), inV = (a) => a[0] >= -1 && a[1] >= -1 && a[2] <= r1.W + 1 && a[3] <= r1.H + 1;
      ok(f0 === false && f1 === 'tower' && /무한 탑/.test(r1.ban) && ov(r1.hole, r1.tg) >= area(r1.tg) * 0.95 && inV(r1.bub) && ov(r1.hole, r1.bub) === 0 && r1.seen.includes('exped') && r1.seen.includes('tower'), 'v634 기능 열림 — 지난 것은 조용히 · Lv 12 「무한 탑」 띠 · 구멍이 던전 단추 · 말풍선 화면 안', JSON.stringify({ f0, f1, ban: r1.ban, hole: r1.hole.map(Math.round), tg: r1.tg.map(Math.round) }));
      await page.click('#feat .co-next'); await page.waitForTimeout(400);
      const r2 = await page.evaluate(() => ({ feat: !!document.querySelector('#feat'), sub: document.querySelector('#panel-body .subtabs button.on')?.textContent, again: window.__s2pz.featTick() }));
      ok(!r2.feat && r2.sub === '무한 탑' && r2.again === false, 'v634 가 보기 → 무한 탑 칸 · 띠 사라짐 · 다시 안 뜸', JSON.stringify(r2));
      await page.click('#panel-close');
      // 두목전 중에는 기다렸다가 끝나면
      await page.evaluate(() => { const g = window.__s2.g; g.stage().kills = 20; g.stage().auto = false; g.challenge(); });
      await lvTo(20);
      const r3 = await page.evaluate(() => ({ boss: !!window.__s2.g.bossFight, t: window.__s2pz.featTick(), feat: !!document.querySelector('#feat') }));
      await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); });
      await page.waitForSelector('#res.open');
      const r4 = await page.evaluate(() => ({ t: window.__s2pz.featTick(), tip: document.querySelector('#res .rtip')?.textContent || '', btn: !!document.querySelector('#res #rpz'), low: window.__s2pz.pulseLow() }));
      ok(r3.boss && r3.t === false && !r3.feat && r4.t === false, 'v634 두목전 · 결과 창 동안엔 띠를 띄우지 않는다', JSON.stringify({ r3, t4: r4.t }));
      ok(r4.btn && /가장 뒤처진 것/.test(r4.tip) && r4.low && r4.tip.includes(r4.low.name), 'v634 두목에게 지면 결과 창 — 가장 뒤처진 것 한 줄 · 가기', r4.tip);
      // v645 결과 창이 커지며 나타나는 움직임이 실제로 끝날 때까지(고정 0.6초는 바쁜 기계에서 모자랐다) — 결과 창 안 움직임 모두의 finished
      //   (끝없이 도는 빛살 · 3초 자동 진행 막대는 빼고 — 1.5초 안에 끝나는 등장 움직임만)
      await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((an) => { const tg = an.effect?.target, tm = an.effect?.getTiming?.(); return tg?.closest?.('#res') && tm && tm.iterations !== Infinity && (Number(tm.duration) || 0) <= 1500 && an.animationName !== 'rbar'; }).map((an) => an.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 2000))]));
      const rb = await page.evaluate(() => { const R = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }; return { rp: R(document.querySelector('#res .rp')), go: R(document.querySelector('#rpz')), W: innerWidth, H: innerHeight }; });
      ok(rb.rp[1] >= 0 && rb.rp[3] <= rb.H && rb.go[3] <= rb.rp[3] && rb.go[3] - rb.go[1] >= 36, 'v634 결과 창이 화면 안 · 가기 단추 크기', JSON.stringify(rb));
      await page.click('#rpz'); await page.waitForTimeout(400);
      const want = { 'hero:0': '스탯', 'hero:1': '무공', 'hero:2': '마스터리', 'hero:3': '전직', 'gear:0': '장착', 'gear:2': '강화·성혼', 'grow:0': '병기', 'grow:1': '동료', 'grow:2': '영물', 'grow:3': '경지', 'grow:4': '강호행', 'content:0': '수련동' };
      const r5 = await page.evaluate(() => ({ res: document.getElementById('res').classList.contains('open'), sub: document.querySelector('#panel-body .subtabs button.on')?.textContent }));
      ok(!r5.res && r5.sub === want[r4.low.go], 'v634 결과 창 「가기」 → 그 칸', `${r4.low.go} → ${r5.sub}`);
      await page.click('#panel-close').catch(() => {});
      // 강함 진맥 카드 — 자동 성장 몇 번 뒤(Lv 45 · 스테이지 45)
      await page.evaluate(async () => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g; g.addExp(cumExp(45) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); for (let i = 0; i < 10; i++) g.autoGrow({}); const T = g.stage(); T.idx = T.top = 45; T.kills = 0; T.auto = false; localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id))); window.__s2pz.featReset(); });   // v644 띠 목록은 앱에서(새 띠가 늘어도 다 본 것으로)
      await page.click('#mb .nb[data-tab="char"]'); await page.waitForSelector('#wb .pz');
      const r6 = await page.evaluate(() => { const rows = [...document.querySelectorAll('#wb .pz-row')], low = document.querySelector('#wb .pz-row.low'), wb = document.getElementById('wb'), P = window.__s2pz.pulse(); return { n: rows.length, ks: rows.map((r) => r.dataset.k).join(), low: low?.dataset.k, tag: low?.querySelector('.pz-tag')?.textContent, go: !!low?.querySelector('.pz-go'), plow: P.low?.k, pgo: P.low?.go, bars: rows.every((r) => r.querySelector('.pz-bar i')), over: wb.scrollWidth - wb.clientWidth, top: document.querySelector('#wb .pz-top')?.textContent }; });
      ok(r6.n >= 9 && r6.bars && r6.low === r6.plow && r6.tag === '여기부터' && r6.go && r6.over <= 1, 'v634 강함 진맥 카드 — 층 막대 · 가장 뒤처진 줄 「여기부터」 · 가기 · 넘침 없음', JSON.stringify(r6));
      await page.locator('#wb .pz-go').scrollIntoViewIfNeeded(); await page.click('#wb .pz-go'); await page.waitForTimeout(300);
      const r7 = await page.evaluate(() => document.querySelector('#panel-body .subtabs button.on')?.textContent);
      ok(r7 === want[r6.pgo], 'v634 강함 진맥 「가기」 → 그 칸', `${r6.pgo} → ${r7}`);
      ok(errs.length === 0, 'v634 강함 진맥 · 기능 열림 — 콘솔 오류 없음', errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  // v634 단약 · 성장 봇짐 — 들판 단약 칩(링 셋 · 다른 칩과 안 겹침) · 먹기 · 모두 먹기 · EXP 줄 끝 봇짐(수 · 받기 · 모두 받기) · 받을 보상 칸 · 설정 「단약 자동」 · 콘솔 오류 0
  for (const [W, H] of [[844, 390], [667, 375]]) {
    if (process.env.ONLY && !process.env.ONLY.split(',').some((x) => x === String(W) || x === 'bf')) continue;   // v683 꼬리표마다 나눠 돌릴 수 있게(m844 = 첫 묶음의 그 화면만)
    console.log(`— v634 단약 · 성장 봇짐 ${W}×${H}`);
    const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(1500);
    const lay = () => page.evaluate(() => { const r = (s) => { const e = document.querySelector(s); if (!e || e.classList.contains('hidden') || !e.offsetParent) return null; return e.getBoundingClientRect(); };
      const hit = (a, c) => a && c && a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1;
      const bf = r('#bf'), lv = r('#lvb'), others = ['#qc', '#fc', '#rc', '#nx', '#tc', '#me', '#mb', '#tr', '#sk', '#tl', '#btn-boss'];
      return { bf: !!bf, lv: !!lv, rings: document.querySelectorAll('#bf .bf-r').length, hitBf: others.filter((s) => hit(bf, r(s))), hitLv: others.filter((s) => s !== '#me' && hit(lv, r(s))), inBf: bf ? bf.right <= innerWidth && bf.bottom <= innerHeight : false, inLv: lv ? lv.right <= innerWidth && lv.bottom <= innerHeight : false, lvN: document.querySelector('#lvb-n')?.textContent, lvCan: document.querySelector('#lvb')?.classList.contains('can') }; });
    const l0 = await lay();
    ok(l0.bf && l0.rings === 3 && !l0.hitBf.length && l0.inBf && l0.lv && !l0.hitLv.length && l0.inLv && l0.lvN === 'Lv5' && !l0.lvCan, `v634 ${W} 들판 — 단약 칩(링 셋) · EXP 줄 끝 봇짐(다음 Lv5) · 다른 칸과 안 겹침`, JSON.stringify(l0));
    // 받을 보상 칩이 숨으면 단약 칩이 그 자리로 · 그래도 안 겹침
    await page.evaluate(() => { document.querySelector('#rc').classList.add('hidden'); }); const l0b = await lay();
    ok(!l0b.hitBf.length && l0b.inBf, `v634 ${W} 받을 보상 칩이 없을 때도 안 겹침`, JSON.stringify(l0b.hitBf));
    await page.click('#bf'); await page.waitForSelector('#modal:not(.hidden) .bf-row');
    const p0 = await page.evaluate(() => ({ n: document.querySelectorAll('#modal .bf-row').length, names: [...document.querySelectorAll('#modal .bf-row b')].map((x) => x.textContent).join('/'), btn: [...document.querySelectorAll('#modal .bf-row .btn')].map((x) => x.textContent).join() }));
    ok(p0.n === 3 && /청심단/.test(p0.names) && /재물부/.test(p0.names) && /혈기단/.test(p0.names) && p0.btn === '먹기,먹기,먹기', `v634 ${W} 단약 창 — 셋 · 먹기`, JSON.stringify(p0));
    await page.click('#modal .bf-row[data-id="exp"] .btn'); await page.waitForTimeout(250);
    const p1 = await page.evaluate(() => ({ on: window.__s2.g.bfState()[0].on, btn: document.querySelector('#modal .bf-row[data-id="exp"] .btn')?.textContent, sm: document.querySelector('#modal .bf-row[data-id="exp"] small')?.textContent, ring: document.querySelector('#bf .bf-r[data-id="exp"]').classList.contains('on'), u: document.querySelector('#bf .bf-r[data-id="exp"] u').textContent }));
    ok(p1.on && p1.btn === '+30분' && /30분 남음 · 오늘 2\/3번/.test(p1.sm) && p1.ring && p1.u === '30', `v634 ${W} 청심단 먹기 → 링 켜짐(30분) · 창은 +30분`, JSON.stringify(p1));
    await page.click('#modal .btn-row .btn:has-text("모두 먹기")'); await page.waitForTimeout(250);
    const p2 = await page.evaluate(() => ({ st: window.__s2.g.bfState().map((s) => `${s.on ? 1 : 0}${s.uses}`).join(), on: document.querySelectorAll('#bf .bf-r.on').length, pw: window.__s2.g.power() }));
    ok(p2.st === '12,12,12' && p2.on === 3, `v634 ${W} 모두 먹기 — 꺼진 둘만 먹음 · 링 셋 다 켜짐`, JSON.stringify(p2));
    // 성장 봇짐 — Lv23으로 → 받을 4 · 창 · 하나 받기 · 받을 보상 칸에도 · 모두 받기
    await page.evaluate(async () => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g; g.addExp(cumExp(23) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); window.__s2.paintLvb(true); });
    const l1 = await lay();
    ok(l1.lvCan && l1.lvN === '4' && !l1.hitLv.length, `v634 ${W} Lv23 — 봇짐 4 · 반짝`, JSON.stringify(l1));
    await page.click('#lvb'); await page.waitForSelector('#modal:not(.hidden) .lvbx');
    const q0 = await page.evaluate(() => ({ can: document.querySelectorAll('#modal .lvbx.can').length, btn: document.querySelectorAll('#modal .lvbx.can .btn').length, big: [...document.querySelectorAll('#modal .lvbx.big b')].map((x) => x.textContent).slice(0, 2).join('/'), txt: (/undefined|NaN|null/.exec(document.querySelector('#modal').textContent) || [''])[0], over: (() => { const m = document.querySelector('#modal .sheet').getBoundingClientRect(); return m.bottom <= innerHeight + 1 && m.right <= innerWidth + 1; })() }));
    ok(q0.can === 4 && q0.btn === 4 && /Lv 10 큰 봇짐/.test(q0.big) && !q0.txt && q0.over, `v634 ${W} 봇짐 창 — 받기 4 · 큰 봇짐 · 화면 안`, JSON.stringify(q0));
    const t0 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'] || 0); await tixSpy(page, 'lvBoxClaim');
    await page.click('#modal .lvbx.can .btn >> nth=0'); await page.waitForTimeout(250); const spB = await tixGot(page, 'lvBoxClaim');
    const q1 = await page.evaluate(() => ({ can: window.__s2.g.lvBoxCan(), got: window.__s2.g.S.lvBox.got.join(), t: window.__s2.g.S.wallet['ticket:gear'] || 0, rc: document.querySelector('#modal .lvbx.can') ? document.querySelectorAll('#modal .lvbx.can').length : 0 }));
    ok(q1.can === 3 && q1.got === '5' && spB.length === 1 && spB[0] === 1 && q1.t >= t0 + 1 && q1.rc === 3, `v634 ${W} 하나 받기 — Lv5 봇짐(뽑기권 +1) · 창이 다시 그려짐`, JSON.stringify({ ...q1, spB }));
    await page.click('#modal .btn-row .btn:has-text("닫기")');
    const rc = await page.evaluate(() => window.__s2.rcNames());
    ok(rc.includes('성장 봇짐'), `v634 ${W} 받을 보상 칸에 「성장 봇짐」`, rc.join(','));
    await page.evaluate(() => document.querySelector('#rc').click()); await page.waitForTimeout(300);
    const q2 = await page.evaluate(() => { window.__s2.paintLvb(true); return { can: window.__s2.g.lvBoxCan(), n: document.querySelector('#lvb-n').textContent, c: document.querySelector('#lvb').classList.contains('can') }; });
    ok(q2.can === 0 && q2.n === 'Lv25' && !q2.c, `v634 ${W} 모두 받기(받을 보상) — 봇짐도 받음 · 다음 Lv25`, JSON.stringify(q2));
    // 설정 — 자동 성장을 켜면 「단약 자동」 줄
    await page.evaluate(() => { window.__s2.opt.autoGrow = true; }); await page.click('#b-opt'); await page.waitForSelector('#wb .row');
    const sw = await page.evaluate(() => [...document.querySelectorAll('#wb .row')].some((r) => /단약 자동/.test(r.textContent) && /꺼짐/.test(r.textContent)));
    ok(sw, `v634 ${W} 설정 — 「단약 자동」(기본 꺼짐)`);
    await page.evaluate(() => { window.__s2.opt.autoGrow = false; });
    await page.screenshot({ path: path.join(OUT, `s2-v634-${W}.png`) });
    ok(errs.length === 0, `v634 ${W} 단약 · 성장 봇짐 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
    await page.evaluate(() => window.__s2.freeze?.());
    await ctx.close();
  }
  // v634 차림 — 장비 · 캐릭터 창에 칸 셋(입기 · 적기) · 벗기 · 고치기(이름 · 사냥/두목) · 넘침 없음 · 단추 높이 33px+(창 배율) · 칸 두목 들어가면 두목 차림 · 콘솔 오류 0
  for (const [W, H] of [[844, 390], [667, 375]]) {
    if (process.env.ONLY && !process.env.ONLY.split(',').some((x) => x === String(W) || x === 'of')) continue;
    console.log(`— v634 차림 ${W}`);
    const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); page.setDefaultTimeout(8000);
    const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(600);
    await page.evaluate(() => { const g = window.__s2.g; g.addExp(1e7); g.S.wallet['ticket:gear'] = 200; for (let i = 0; i < 20; i++) g.pullGear(10); g.feed = []; });
    const look = () => page.evaluate(() => { const c = document.querySelector('#of-card'), pb = document.querySelector('#panel-body'); if (!c) return null; const segs = [...c.querySelectorAll('.of-seg')];
      const btns = [...c.querySelectorAll('button')].map((x) => x.getBoundingClientRect()), r = c.getBoundingClientRect();
      return { n: segs.length, names: segs.map((s) => s.querySelector('b').textContent).join('|'), on: segs.findIndex((s) => s.classList.contains('on')), dis: segs.map((s) => s.querySelector('button').disabled).join(), sub: c.querySelector('.of-sub').textContent,
        over: pb.scrollWidth - pb.clientWidth, out: btns.filter((q) => q.left < r.left - 1 || q.right > r.right + 1).length, minH: Math.min(...btns.map((q) => q.height)) }; });
    await page.click('#ptabs button[data-tab="bag"]').catch(() => page.evaluate(() => document.querySelector('.nb[data-tab="bag"]')?.click()));
    await page.waitForSelector('#of-card');
    const a0 = await look();
    ok(a0 && a0.n === 3 && a0.names === '차림 1|차림 2|차림 3' && a0.on === -1 && a0.dis === 'true,true,true' && a0.over <= 1 && a0.out === 0 && a0.minH >= 32.9, `v634 차림 ${W} — 장비 창: 빈 칸 셋(입기 막힘) · 넘침 없음 · 단추 높이 33px+(창 배율)`, JSON.stringify(a0));
    await page.click('#of-card .of-seg[data-i="0"] button:text-is("적기")'); await page.waitForTimeout(200);
    const a1 = await look(); const s1 = await page.evaluate(() => { const O = window.__s2.g.S.outfit; return { cur: O.cur, has: !!O.sets[0], hold: window.__s2.g.outfitHold() }; });
    ok(s1.cur === 0 && s1.has && s1.hold && a1.on === 0 && /입는 중/.test(a1.sub), `v634 차림 ${W} — 적기 → 그 칸을 입은 차림(빛남 · 입는 중)`, JSON.stringify({ ...s1, sub: a1.sub }));
    // 둘째 칸: 무기를 가방 것으로 바꾸고 적기 → 첫째 입기로 돌아옴
    const w0 = await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear, it = G.bag.find((x) => x.slot === 'weapon'); const w = G.eq.weapon.uid; if (it) { G.bag.splice(G.bag.indexOf(it), 1); G.bag.push(G.eq.weapon); G.eq.weapon = it; g.dirtyStats = true; } return w; });
    await page.click('#of-card .of-seg[data-i="1"] button:text-is("적기")'); await page.waitForTimeout(200);
    await page.click('#of-card .of-seg[data-i="0"] button:text-is("입기")'); await page.waitForTimeout(250);
    const s2 = await page.evaluate(() => ({ w: window.__s2.g.S.gear.eq.weapon.uid, cur: window.__s2.g.S.outfit.cur, toast: [...document.querySelectorAll('#toast .toast')].map((t) => t.textContent).join('|') }));
    ok(s2.w === w0 && s2.cur === 0 && /입음 · 전투력/.test(s2.toast), `v634 차림 ${W} — 입기 → 그 장비로 · 전투력 알림`, JSON.stringify(s2));
    // 고치기 — 이름 · 사냥/두목
    await page.click('#of-card button:text-is("고치기")'); await page.waitForSelector('#modal:not(.hidden) .of-pop');
    const pp = await page.evaluate(() => { const sh = document.querySelector('#modal .sheet'), r = sh.getBoundingClientRect(); return { in: r.top >= 0 && r.bottom <= innerHeight + 1, nm: sh.querySelectorAll('.of-nm').length, hunt: sh.querySelectorAll('#of-hunt option').length }; });
    ok(pp.in && pp.nm === 3 && pp.hunt === 3, `v634 차림 ${W} — 고치기 창(이름 셋 · 걸기 고르기 · 화면 안)`, JSON.stringify(pp));
    await page.fill('#modal .of-nm[data-i="1"]', '두목'); await page.selectOption('#of-boss', '1'); await page.click('#modal .btn:text-is("고치기")'); await page.waitForTimeout(250);
    const a2 = await look(), s3 = await page.evaluate(() => { const O = window.__s2.g.S.outfit; return { boss: O.boss, hunt: O.hunt, n: O.names[1] }; });
    ok(s3.boss === 1 && s3.hunt === -1 && s3.n === '두목' && a2.names === '차림 1|두목|차림 3' && /두목/.test(await page.evaluate(() => document.querySelector('#of-card .of-seg[data-i="1"] em')?.textContent || '')), `v634 차림 ${W} — 이름 · 두목 차림 걸기`, JSON.stringify({ ...s3, names: a2.names }));
    // 칸 두목 — 들어가면 두목 차림(무기 바뀜) · 끝나면 되돌아옴
    const bf = await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); T.kills = 999; const ok1 = g.challenge(); const w = g.S.gear.eq.weapon.uid, cur = g.S.outfit.cur; g.endChallenge(false); return { ok1, w, cur, back: g.S.gear.eq.weapon.uid, cur2: g.S.outfit.cur }; });
    ok(bf.ok1 && bf.cur === 1 && bf.w !== w0 && bf.back === w0 && bf.cur2 === 0, `v634 차림 ${W} — 칸 두목: 두목 차림 → 끝나면 전 차림`, JSON.stringify(bf));
    await page.evaluate(() => { const m = document.querySelector('#modal'); if (m && !m.classList.contains('hidden')) m.classList.add('hidden'); });
    // 벗기 · 캐릭터 창에도
    await page.click('#ptabs button[data-tab="char"]'); await page.waitForSelector('#of-card');
    await page.click('#of-card button:text-is("벗기")'); await page.waitForTimeout(200);
    const a3 = await look();
    ok(a3 && a3.on === -1 && !/입는 중/.test(a3.sub) && a3.over <= 1 && a3.out === 0 && !(await page.evaluate(() => window.__s2.g.outfitHold())), `v634 차림 ${W} — 캐릭터 창에도 · 벗기 → 저절로 끼기 다시`, JSON.stringify(a3));
    ok(errs.length === 0, `v634 차림 ${W} — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
    await page.evaluate(() => window.__s2.freeze?.());
    await ctx.close();
  }
  // v634 뜻대로 굴리기 · 전투력 미리보기 — 844×390 · 667×375: 경지 심법 카드 → 뜻대로 창(줄 잠금 · 스탯 칩 · 등급 · 한도) → 멈출 때까지 → 이전 | 지금 · 전투력 · 되돌리기
  //   강호행 단계 줄 · 낀 장비 강화 창의 「부옵션」 단추 · 스탯 · 마스터리 · 무공 · 동료 자세히에 전투력 ▲▼ · 창이 화면 안 · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'rl2')) {
    console.log('— v634 뜻대로 굴리기 · 전투력 미리보기');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(async () => { const g = window.__s2.g, GR = await import(new URL('js/s2/gear/gear.js', location.href).href); g.addExp(5e7); g.S.realm.lv = 30; Object.assign(g.S.wallet, { 'item:heart': 40, 'item:stone': 3000, gold: 1e9 });
        g.S.journey.opts.push([{ g: 1, k: 'hpP', v: 11 }, { g: 0, k: 'final3', v: 2 }]); g.S.journey.step = 1; g.S.journey.cleared = 1;
        const it = GR.makeGear(g.rng, 'ring', 4); it.subs = it.subs.slice(0, 3); while (it.subs.length < 3) it.subs.push({ k: 'crit', v: 9 }); /* v645 정확히 셋 — 넷으로 만들어지면(5%) 4줄이라 걸렸다 */ g.S.gear.bag.push(it); GR.equip(g.S.gear, it.uid); g.dirtyStats = true; document.querySelector('#modal:not(.hidden) .btn')?.click(); });
      await page.evaluate(() => window.__s2.openKey('grow:3')); await page.waitForTimeout(300);
      const h0 = await page.evaluate(() => ({ n: document.querySelectorAll('#wb .rl2-card .rl2-ln').length, row: [...document.querySelectorAll('#wb .row .name')].some((n) => n.textContent === '뜻대로 굴리기') }));
      ok(h0.n === 3 && h0.row, `v634 ${VW} 경지 창 — 심법 3줄 · 「뜻대로 굴리기」 줄`, JSON.stringify(h0));
      await page.click('#wb .row:has-text("뜻대로 굴리기") .btn'); await page.waitForSelector('#modal:not(.hidden) .rl2');
      ok(await page.evaluate(() => document.querySelector('#modal .rl2-lb').disabled), `v634 ${VW} 빈 줄은 잠글 수 없다`);
      // v659 창이 사냥 사건마다 다시 그려져 누름이 사라질 때가 있었다(「멈출 때까지」 뒤 결과 30초 안 뜸) → 그 순간의 단추를 직접 누르고 · 안 뜨면 한 번 더
      const tapTxt = async (txt, want) => { for (let k = 0; k < 2 && !(await page.isVisible(want)); k++) { await page.evaluate((t) => [...document.querySelectorAll('#modal .btn')].find((x) => x.textContent.includes(t))?.click(), txt); await page.waitForSelector(want, { timeout: 5000 }).catch(() => {}); } await page.waitForSelector(want); };
      await tapTxt('한 번', '#modal:not(.hidden) .rl2-res'); await page.click('#modal .btn:has-text("또 굴리기")'); await page.waitForSelector('#modal:not(.hidden) .rl2-lb:not([disabled])');
      await page.click('#modal .rl2-lb >> nth=0'); await page.click('#modal .rl2-ch[data-k="bossDmg"]'); await page.click('#modal .rl2-seg[data-s="b"] button >> nth=2');
      const p1 = await page.evaluate(() => { const sh = document.querySelector('#modal .sheet'), r = sh.getBoundingClientRect(), g = window.__s2.g; return { lk: g.S.realm.heart.lock.join(), on: document.querySelector('#modal .rl2-ch.on')?.dataset.k, inV: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0 && r.bottom <= innerHeight + 1, wide: sh.scrollWidth > sh.clientWidth + 1, btn: [...sh.querySelectorAll('.btn-row .btn')].map((x) => x.textContent).join('/') }; });
      ok(p1.lk === '0' && p1.on === 'bossDmg' && p1.inV && !p1.wide && p1.btn === '닫기/한 번/멈출 때까지 굴리기', `v634 ${VW} 뜻대로 창 — 줄 잠금 · 스탯 칩 · 창이 화면 안 · 옆으로 안 넘침`, JSON.stringify(p1));
      // 앞의 「한 번」에서 우연히 보스 피해가 나오면 「이미 바라는 줄이 있어요」로 결과 창이 안 뜬다(맞는 동작) → 다른 스탯으로 바꿔 두고 잰다
      await page.evaluate(() => { const g = window.__s2.g, o = g.wishTarget('heart').pool.find((k) => k !== 'bossDmg'); for (const l of g.S.realm.heart.lines) if (l?.k === 'bossDmg') l.k = o; });
      const l0 = await page.evaluate(() => JSON.stringify(window.__s2.g.S.realm.heart.lines[0])), lAll = await page.evaluate(() => JSON.stringify(window.__s2.g.S.realm.heart.lines));
      await tapTxt('멈출 때까지', '#modal:not(.hidden) .rl2-res');
      const r1 = await page.evaluate(() => { const g = window.__s2.g, cols = [...document.querySelectorAll('#modal .rl2-col')]; return { head: document.querySelector('#modal .rl2-hd b')?.textContent, cols: cols.map((c) => c.querySelectorAll('.rl2-ln').length).join(), pw: document.querySelector('#modal .rl2-pw .rl2-pv')?.textContent, orb: g.S.wallet['item:heart'], l0: JSON.stringify(g.S.realm.heart.lines[0]), lines: JSON.stringify(g.S.realm.heart.lines) }; });
      ok(/찾았다|한도까지/.test(r1.head) && r1.cols === '3,3' && /[▲▼±]/.test(r1.pw) && r1.orb < 39 && r1.orb >= 9 && r1.l0 === l0, `v634 ${VW} 멈출 때까지 — 결과(이전 | 지금 · 전투력) · 구슬 한도 30 안 · 잠근 줄 그대로`, `${r1.head} · ${r1.pw} · 구슬 ${r1.orb}`);
      await page.click('#modal .btn:has-text("되돌리기")'); await page.waitForTimeout(200);
      const u1 = await page.evaluate(() => JSON.stringify(window.__s2.g.S.realm.heart.lines));
      ok(u1 === lAll && JSON.parse(u1)[0] && JSON.stringify(JSON.parse(u1)[0]) === l0, `v634 ${VW} 되돌리기 — 이전 줄로`);
      await page.evaluate(() => window.__s2.openKey('grow:4')); await page.waitForTimeout(300);
      ok(await page.evaluate(() => document.querySelectorAll('#wb .rl2-jb').length === 1), `v634 ${VW} 강호행 — 연 단계의 옵션 줄 칸`);
      await page.evaluate(() => window.__s2.openKey('gear:0')); await page.waitForTimeout(300);
      await page.evaluate(() => [...document.querySelectorAll('#wb .eqcell')].find((c) => c.querySelector('.nm')?.textContent === '반지')?.click()); await page.waitForTimeout(300);
      const e1 = await page.evaluate(() => { const b2 = document.querySelector('#modal:not(.hidden) .rl2-eb'), r = b2?.getBoundingClientRect(), s = document.querySelector('#ep-s1')?.getBoundingClientRect(); return { has: !!b2, h: b2 ? b2.offsetHeight : 0, same: !!(b2 && b2.offsetTop === document.querySelector("#ep-s1")?.offsetTop) }; });
      ok(e1.has && e1.same && e1.h >= 40 && e1.h <= 70, `v634 ${VW} 낀 장비 강화 창 — 성혼 옆 「부옵션」 단추(한 줄)`, JSON.stringify(e1));
      if (e1.has) { await page.click('#modal .rl2-eb'); await page.waitForTimeout(200); const sb = await page.evaluate(() => ({ n: document.querySelectorAll('#modal .rl2-lb').length, subs: window.__s2.g.S.gear.eq.ring?.subs?.length ?? -1 })); ok(sb.n === sb.subs && sb.n >= 1, `v634 ${VW} 부옵션 뜻대로 창 — 낀 반지의 부옵션 줄 수만큼`, JSON.stringify(sb)); await page.click('#modal .btn:has-text("닫기")'); }
      const pv = {};
      for (const k of ['hero:0', 'hero:1', 'hero:2', 'hero:4']) { await page.evaluate((k2) => window.__s2.openKey(k2), k); await page.waitForTimeout(250); pv[k] = await page.evaluate(() => [...document.querySelectorAll('#wb .rl2-pvt')].filter((x) => /전투력|점|올리면|칸에/.test(x.textContent) && /[▲▼±]/.test(x.textContent)).length); }
      ok(pv['hero:0'] >= 4 && pv['hero:1'] >= 1 && pv['hero:2'] >= 1 && pv['hero:4'] >= 1, `v634 ${VW} 전투력 미리보기 — 스탯 · 무공 · 마스터리 · 무공 강화`, JSON.stringify(pv));
      await page.evaluate(() => { const g = window.__s2.g; g.S.wallet['ticket:pal'] = 30; g.pullCollect('pal', 30); window.__s2.openKey('grow:1'); });
      await page.waitForTimeout(250); await page.click('#wb .coll-tile:not(.no) >> nth=0'); await page.waitForTimeout(200);
      ok(await page.evaluate(() => /(빼면|끼면) [▲▼±]/.test(document.querySelector('#modal .rl2-cl')?.textContent || '')), `v634 ${VW} 동료 자세히 — 빼면 · 끼면 전투력`);
      ok(errs.length === 0, `v634 ${VW} 뜻대로 굴리기 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  // v635 기질 — 병기 · 동료 · 영물 고유 기질(칸 · 자세히 · 장착 칸 줄) · 추천 자동 / 직접 고름 · 칸 고르기(끼면 전투력)
  if (!process.env.ONLY || process.env.ONLY.split(',').includes('trait')) {
    for (const [W, H] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(10000);
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(80); } };
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden)'); await page.click('#modal .btn >> nth=0');
      await page.waitForTimeout(700);
      if (await page.isVisible('#modal .btn:has-text("출석")')) { await page.click('#modal .btn:has-text("출석")'); await page.click('#att-ok'); }
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 60; for (const s of ['weapon', 'pal', 'relic']) { g.S.wallet[`ticket:${s}`] = 300; g.pullCollect(s, 300); } g.dirtyStats = true; document.getElementById('modal').classList.add('hidden'); });
      await page.click('#mb .nb[data-tab="comp"]'); await page.click('#panel-body .subtabs button >> nth=1');
      const st = () => page.evaluate(() => { const P = window.__s2.g.S.colls.pal, wb = document.getElementById('wb'), tiles = [...wb.querySelectorAll('.coll-tile')];
        return { slots: wb.querySelectorAll('.tr-sl').length, on: wb.querySelector('.tr-mode button.on')?.textContent || '', man: !!P.man, eq: P.eq.slice(), tt: tiles.filter((t) => /[+−]\d+\.\d%$/.test(t.querySelector('.tr-t')?.textContent || '')).length, n: tiles.length,
          sl: [...wb.querySelectorAll('.tr-sl small')].map((x) => x.textContent), over: wb.scrollWidth - wb.clientWidth, txt: (/undefined|NaN|null|\[object Object\]/.exec(wb.textContent) || [''])[0] }; });
      const s0 = await until(st, (v) => v.slots === 5);
      ok(s0.slots === 5 && s0.on === '추천 자동' && !s0.man && s0.tt === s0.n && s0.n === 25 && s0.sl.every((x) => /[+−]\d+\.\d%$/.test(x)) && s0.over <= 1 && !s0.txt, `v635 기질 ${W} — 동료 칸 25개마다 기질 · 장착 칸 줄 5 · 추천 자동`, JSON.stringify({ ...s0, eq: undefined, sl: s0.sl.slice(0, 2) }));
      // 안 낀 것 자세히 → 기질 줄 · 끼기 → 칸 고르기(5칸 · 전투력) → 2번 칸
      const k = await page.evaluate(() => { const P = window.__s2.g.S.colls.pal; return Object.keys(P.own).map(Number).find((x) => !P.eq.includes(x)); });
      await page.click(`#wb .coll-tile[data-k="${k}"]`);
      const pp = await until(() => page.evaluate(() => { const sh = document.querySelector('#modal .sheet'); return { vis: !document.getElementById('modal').classList.contains('hidden'), tr: sh.querySelector('.cl-tr')?.textContent || '', nt: sh.querySelector('.cl-info .note')?.textContent || '', ef: sh.querySelectorAll('.cl-ef > div:not(.cl-h)').length, btns: [...sh.querySelectorAll('.btn-row .btn')].map((x) => x.textContent), sc: sh.scrollHeight - sh.clientHeight }; }), (v) => v.vis);
      ok(pp.vis && /^기질 · /.test(pp.tr) && /기질은 낄 때만/.test(pp.nt) && pp.ef === 2 && pp.btns.join() === '끼기,닫기' && pp.sc <= 1, `v635 기질 ${W} — 자세히: 기질 줄(지금 · Lv+1 · 각성+1) · 끼기 · 넘침 없음`, JSON.stringify(pp));
      await page.click('#modal .btn:has-text("끼기")');
      const pk = await until(() => page.evaluate(() => { const sh = document.querySelector('#modal .sheet'); return { n: sh.querySelectorAll('.tr-pk').length, pw: [...sh.querySelectorAll('.tr-pk b')].filter((b) => /^전투력 (그대로|[+−]\S+)$/.test(b.textContent)).length, sc: sh.scrollHeight - sh.clientHeight, h: sh.querySelector('h2')?.textContent || '' }; }), (v) => v.n === 5);
      ok(pk.n === 5 && pk.pw === 5 && pk.sc <= 1 && /어느 칸에\?$/.test(pk.h), `v635 기질 ${W} — 칸 고르기: 5칸 · 칸마다 바꾸면 전투력 · 넘침 없음`, JSON.stringify(pk));
      await page.click('#modal .tr-pk >> nth=1');
      const s1 = await until(st, (v) => v.man);
      ok(s1.man && s1.eq[1] === k && s1.on === '직접 고름' && !errs.length, `v635 기질 ${W} — 2번 칸에 낌 → 직접 고름`, JSON.stringify({ eq: s1.eq, k, on: s1.on }));
      await page.evaluate(() => { const g = window.__s2.g; g.S.wallet['ticket:pal'] = 30; g.pullCollect('pal', 30); });
      const s2 = await st(); ok(s2.eq[1] === k, `v635 기질 ${W} — 직접 고름이면 뽑아도 그대로`);
      await page.click('#wb .tr-mode button:text-is("추천 자동")');
      const s3 = await until(st, (v) => !v.man);
      ok(!s3.man && s3.on === '추천 자동' && s3.eq.every((x) => x != null), `v635 기질 ${W} — 추천 자동으로 되돌림`, JSON.stringify(s3.eq));
      if (W === 844) await page.screenshot({ path: path.join(OUT, 'v635-trait-844.png') });
      await page.click('#panel-body .subtabs button >> nth=0');
      const w0 = await until(() => page.evaluate(() => document.querySelectorAll('#wb .tr-sl').length), (v) => v === 1);
      ok(w0 === 1 && !errs.length, `v635 기질 ${W} — 병기 장착 칸 하나 · 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
  }
  // v636 기세동 — 844×390 · 667×375: 수련동 카드 다섯(기세동 · 최고 기록 칩) · 입장 → 들판 기세 막대(단 · 피해 %) · 30초 → 두목 등장 · 막대에 별까지 남은 초 · 잡으면 결과 창 별 · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'sg')) {
    console.log('— v636 기세동');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, deviceScaleFactor: 2, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.addExp(5e7); g.S.surge = { best: 6400, star: 2 }; g.dirtyStats = true; document.querySelector('#modal:not(.hidden) .btn')?.click(); });
      await page.evaluate(() => window.__s2.openKey('content:0')); await page.waitForSelector('#wb .row.dg-card[data-k="surge"]');
      const c0 = await page.evaluate(() => { const cs = [...document.querySelectorAll('#wb .dg-grid .row.dg-card')], sc = document.querySelector('#wb .row.dg-card[data-k="surge"]'), gr = document.querySelector('#wb .dg-grid').getBoundingClientRect();
        const rs = cs.map((c) => c.getBoundingClientRect()); return { n: cs.length, name: sc.querySelector('.name').textContent, desc: sc.querySelector('.desc').textContent, chip: sc.querySelector('.dg-chips').textContent, best: sc.querySelector('.sg-best')?.textContent || '',
          row1: new Set(rs.map((r) => Math.round(r.top))).size === 1, inGrid: rs.every((r) => r.left >= gr.left - 1 && r.right <= gr.right + 1), chipFit: [...sc.querySelectorAll('.dg-chips span')].every((x) => x.getBoundingClientRect().right <= sc.getBoundingClientRect().right + 1), lock: sc.classList.contains('dg-lock') }; });
      ok(c0.n === 5 && c0.name === '기세동' && /기세 쌓고 두목 · 60초/.test(c0.desc) && /은자 ~.+구슬 ~2/.test(c0.chip) && c0.best === '★★☆ 6.4초' && c0.row1 && c0.inGrid && c0.chipFit && !c0.lock, `v636 ${VW} 수련동 카드 다섯 · 기세동(보상 · 최고 기록 칩) · 한 줄 · 칸 안`, JSON.stringify(c0));
      await page.screenshot({ path: path.join(OUT, `s2-sg-list-${VW}.png`) });
      await page.evaluate(() => { const g = window.__s2.g, f0 = g.fighter.bind(g); g.fighter = (bf) => { const f = f0(bf); return { ...f, st: { ...f.st, atk: f.st.atk * 30 } }; }; });   // 화면용 — 몹이 빨리 쓰러지게(기세가 쌓이는 모습)
      await page.click('#wb .row.dg-card[data-k="surge"] .btn:text-is("입장")');
      await page.waitForFunction(() => window.__s2.g.dg?.sg && document.querySelector('#contest-hud.sg'));
      await page.waitForFunction(() => window.__s2.g.dg?.sg.stack >= 8, null, { timeout: 20000 }).catch(() => {});
      const m0 = await page.evaluate(() => { const g = window.__s2.g, H = document.querySelector('#contest-hud').getBoundingClientRect(), row = document.querySelector('#sg-row'), r = row.getBoundingClientRect(), me = document.querySelector('#me').getBoundingClientRect();
        return { st: g.dg.sg.stack, n: document.querySelector('#sg-n').textContent, p: document.querySelector('#sg-p').textContent, w: parseFloat(document.querySelector('#sg-fill').style.width), vis: getComputedStyle(row).display === 'flex' && r.height > 4, inHud: r.top >= H.top && r.bottom <= H.bottom + 1, inV: H.left >= 0 && H.right <= innerWidth && H.bottom < innerHeight / 2, noMe: H.bottom <= me.top || H.left >= me.right || H.right <= me.left, sub: document.querySelector('#contest-sub').textContent }; });
      ok(m0.st >= 1 && m0.vis && m0.inHud && m0.inV && m0.noMe && /^기세 \d+\/50$/.test(m0.n) && /^피해 \+\d+(\.\d+)?% · 두목까지 \d+초$/.test(m0.p) && Math.abs(m0.w - (m0.st / 50) * 100) < 8 && /기세 쌓기 · \d+단/.test(m0.sub), `v636 ${VW} 들판 기세 막대 — 단 · 피해 % · 두목까지 · 화면 위 · 무인 칸과 안 겹침`, JSON.stringify(m0));
      await page.screenshot({ path: path.join(OUT, `s2-sg-run-${VW}.png`) });
      await page.evaluate(() => { const F = window.__s2.g.dg.F; F.t = Math.max(F.t, 29900); });   // 30초 가까이로 건너뜀
      await page.waitForFunction(() => window.__s2.g.dg?.sg.phase === 1, null, { timeout: 8000 });
      await page.waitForTimeout(250);
      const m1 = await page.evaluate(() => { const g = window.__s2.g, F = g.dg.F; return { mobs: F.mobs.map((m) => m.kind).join(), ban: document.querySelector('.cbban')?.textContent || '', p: document.querySelector('#sg-p').textContent, n: document.querySelector('#sg-n').textContent, sub: document.querySelector('#contest-sub').textContent }; });
      ok(m1.mobs === 'boss' && /두목 등장/.test(m1.ban) && /^기세 \d+단$/.test(m1.n) && /[★☆]{3}까지 \d+\.\d초|☆☆☆/.test(m1.p) && /두목 \d+% · \d+\.\d초/.test(m1.sub), `v636 ${VW} 30초 — 몹이 물러나고 두목 등장 · 막대에 별까지 남은 초`, JSON.stringify(m1));
      await page.screenshot({ path: path.join(OUT, `s2-sg-boss-${VW}.png`) });
      await page.evaluate(() => { const F = window.__s2.g.dg.F; for (const m of F.mobs) m.hp = 1; });
      await page.waitForSelector('#res.open', { timeout: 15000 });
      await page.waitForTimeout(900);
      const r1 = await page.evaluate(() => { const g = window.__s2.g, R = document.querySelector('#res'); return { win: R.classList.contains('win'), sg: R.querySelector('.sg-res')?.textContent || '', tiles: [...R.querySelectorAll('.rt small')].map((x) => x.textContent).join(), best: g.S.surge.best, star: g.lastDg.star, ms: g.lastDg.bossMs }; });
      ok(r1.win && /^[★☆]{3} 두목 \d+\.\d초 · 기세 \d+단/.test(r1.sg) && /은자/.test(r1.tiles) && /심법 구슬/.test(r1.tiles) && r1.star >= 1, `v636 ${VW} 결과 창 — 별 · 두목 시간 · 기세 · 은자 · 심법 구슬`, JSON.stringify(r1));
      await page.screenshot({ path: path.join(OUT, `s2-sg-res-${VW}.png`) });
      ok(errs.length === 0, `v636 ${VW} 기세동 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  // v636 요괴록 — 844×390 · 667×375: 지도 창 셋째 칸 · 장 고르기(받을 별 점) · 여섯 칸(그림 · 처치 수 · 별) · 새기기 → 효과 · 모두 새기기 · 지도 단추 점 · 받을 보상 칸 · 옆으로 안 넘침 · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'mx')) {
    console.log('— v636 요괴록');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g, X = g.mxSt(); g.stage().top = 25; Object.assign(X.k, { 10: 1200, 11: 150, 14: 12, 20: 40 }); document.querySelector('#modal:not(.hidden) .btn')?.click(); });
      await page.waitForTimeout(1300);
      const d0 = await page.evaluate(() => ({ dot: !!document.querySelector('.nb[data-tab="map"].dot-on, #ptabs button[data-tab="map"].dot-on'), can: window.__s2.g.mxCan() }));
      ok(d0.dot && d0.can === 4, `v636 ${VW} 받을 별 — 지도 단추 점`, JSON.stringify(d0));
      await page.evaluate(() => window.__s2.openKey('mx:0')); await page.waitForTimeout(400);
      const s0 = await page.evaluate(() => { const pb = document.querySelector('#panel-body'), chs = [...document.querySelectorAll('.mx-ch')]; return { tab: document.querySelector('.subtabs button.on')?.textContent, chs: chs.length, open: chs.filter((c) => !c.disabled).length, dot: chs.filter((c) => c.classList.contains('dot-on')).map((c) => c.dataset.ch).join(), cells: document.querySelectorAll('.mx-c').length, pics: document.querySelectorAll('.mx-c .mx-art img, .mx-c .mx-art canvas').length, wide: pb.scrollWidth > pb.clientWidth + 1, all: !document.querySelector('.mx-all .btn').disabled }; });
      ok(s0.tab === '요괴록' && s0.chs === 20 && s0.open === 3 && s0.dot === '1' && s0.cells === 6 && s0.pics === 6 && !s0.wide && s0.all, `v636 ${VW} 요괴록 창 — 장 20(간 장 3 · 받을 별 점) · 여섯 칸 그림 · 옆으로 안 넘침`, JSON.stringify(s0));
      await page.click('.mx-ch[data-ch="1"]'); await page.waitForTimeout(250);
      const c1 = await page.evaluate(() => [...document.querySelectorAll('.mx-c')].map((c) => `${c.dataset.id}:${c.classList.contains('can') ? 'c' : '-'}:${c.querySelectorAll('.dex-st i.on').length}`).join());
      ok(c1 === '10:c:0,11:c:0,12:-:0,13:-:0,14:c:0,15:-:0', `v636 ${VW} 1장 — 닿은 칸만 새기기`, c1);
      const m0 = await page.evaluate(() => window.__s2.g.fighter().st.mobDmg || 0);
      await page.click('.mx-b[data-id="10"]'); await page.waitForTimeout(250);
      const r1 = await page.evaluate(() => ({ got: window.__s2.g.mxGotStars(), dm: window.__s2.g.fighter().st.mobDmg || 0, on: [...document.querySelectorAll('.mx-c[data-id="10"] .dex-st i.on')].length, btn: !!document.querySelector('.mx-b[data-id="10"]') }));
      ok(r1.got === 2 && r1.dm - m0 === 2 && r1.on === 2 && !r1.btn, `v636 ${VW} 새기기 — 별 2 · 일반 몹 피해 +0.2%`, JSON.stringify(r1));
      await page.click('.mx-all .btn'); await page.waitForTimeout(300);
      const r2 = await page.evaluate(() => ({ can: window.__s2.g.mxCan(), got: window.__s2.g.mxGotStars(), dis: document.querySelector('.mx-all .btn').disabled, dot: !!document.querySelector('.nb[data-tab="map"].dot-on, #ptabs button[data-tab="map"].dot-on') }));
      ok(r2.can === 0 && r2.got === 4 && r2.dis, `v636 ${VW} 모두 새기기 → 받을 별 0`, JSON.stringify(r2));
      ok(errs.length === 0, `v636 요괴록 ${VW} — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  // v635 guild — 문파 안 갈래(본당 · 연공실 · 품앗이 · 겨루기): 서버는 기억 속 문서로(net의 s2tx만 바꿈 — 바치기 · 요청 · 돕기 · 겨루기 셈은 진짜 net 코드) · 844×390 · 667×375
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'gd')) {
    console.log('— v635 guild');
    for (const [W, H] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000);
      const errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(600);
      await page.evaluate(() => {
        const S = window.__s2, net = S.net, g = S.g, P = Object.getPrototypeOf(net), keep = ['gresGet', 'gresDonate', 'ghelpAsk', 'ghelpGive', 'gwarSet'];
        g.S.hero.lv = 47; g.S.wallet.gold = 5e7; g.S.nick = '나';
        for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k !== 'constructor' && typeof d.value === 'function' && !keep.includes(k)) net[k] = async () => null; }
        net.status = 'online'; net.uid = 'me';
        const nowMs = Date.now(), wk = S.wkStr(nowMs), prevWk = S.wkStr(nowMs - 7 * 86400e3);
        const G = { id: 'K7Q2MX', name: '청운검문', owner: 'own1', memberIds: ['own1', 'me', 'u3'], members: { own1: '청운', me: '나', u3: '매화검' }, exp: 2340, checkins: {} };
        const store = window.__gdStore = {
          research: JSON.stringify({ lv: { gold: 2, exp: 1, idle: 1 }, pts: { gold: 3 }, run: { k: 'exp', endMs: nowMs + 7200e3 }, by: { own1: 14 }, names: { own1: '청운' } }),
          help: JSON.stringify({ helps: { realmq1: { owner: 'u3', timer: { endMs: nowMs + 5 * 3600e3, end0: nowMs + 5 * 3600e3 }, by: ['own1'], k: 'realm', name: '경지 대기', nick: '매화검', names: { own1: '청운' }, at: nowMs - 3600e3 } }, giveCount: {} }),
          war: JSON.stringify({ week: wk, n: 3, pts: { own1: 820 }, names: { own1: '청운' }, last: { week: prevWk, us: 3120, them: 2480, name: '흑풍채', res: 'win', pts: { own1: 1200, me: 640 }, names: {} }, rec: { w: 3, d: 1, l: 2, pts: 10 } }),
        };
        net.s2tx = async (gid, k, fn) => { const D0 = store[k] ? JSON.parse(store[k]) : null, r = fn(D0); if (r.write) store[k] = JSON.stringify(r.doc); return r; };
        net.ghelpGet = async () => JSON.parse(store.help);
        net.fs = { updateDoc: async () => {}, doc: () => ({}), increment: (n) => n };
        net.top = async () => ({ rows: [], me: 0 }); net.guildTop = async () => ({ rows: [], me: 0 }); net.wbTotal = async () => ({}); net.worldChatWatch = () => () => {};
        net.guildGet = async () => G; net.guildInfoGet = async () => ({}); net.guildList = async () => [];
        net.graidGet = async () => ({ week: wk, lv: 40, dmg: {}, names: {} }); net.gtrainGet = net.gtrainSet = async () => ({ week: wk, pts: {}, names: {} });
        net.guildProfiles = async (L) => L.map((id) => ({ uid: id })); net.guildChatGet = async () => []; net.guildChatWatch = () => () => {};
        g.S.wallet['ticket:exped'] = 2; g.startExped(12);
        g.setGuild(G.id); S.guildState.at = 0; S.guildLoad(true);
      });
      await page.waitForFunction(() => !!window.__s2.guildState.war && !window.__s2.guildState.busy);
      await page.click('.nb[data-tab="social"]'); await page.click('#panel-body .subtabs button:text-is("문파")'); await page.waitForSelector('#wb .gd-seg');
      const view = () => page.evaluate(() => { const pb = document.getElementById('panel-body'); return { wide: pb.scrollWidth > pb.clientWidth + 1, txt: (/undefined|NaN|null|\[object Object\]/.exec(document.getElementById('wb').textContent) || [''])[0] }; });
      const h0 = await page.evaluate(() => ({ seg: [...document.querySelectorAll('#wb .gd-seg button')].map((x) => x.textContent).join(), on: document.querySelector('#wb .gd-seg button.on')?.dataset.gd, raid: !!document.querySelector('#wb .gd-raid'), chat: !!document.querySelector('#gchat'), dots: [...document.querySelectorAll('#wb .gd-seg button.dot-on')].map((x) => x.dataset.gd).join(), lv: window.__s2.g.gresOn(), seg44: Math.min(...[...document.querySelectorAll('#wb .gd-seg button')].map((x) => x.getBoundingClientRect().height)) }));
      const v0 = await view();
      ok(h0.seg === '본당,연공실,품앗이,겨루기' && h0.on === 'home' && h0.raid && h0.chat && h0.dots === 'help,war' && h0.seg44 >= 34 && !v0.wide && !v0.txt, `v635 guild ${W} — 갈래 넷 · 본당은 전 화면 그대로 · 품앗이 · 겨루기에 빨간 점`, JSON.stringify(h0));
      ok(h0.lv.gold === 2 && h0.lv.exp === 1 && h0.lv.idle === 1, `v635 guild ${W} — 서버 연구 레벨이 내 몸에 붙음`, JSON.stringify(h0.lv));
      { const q = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), hit = [], wk = S.wkStr(Date.now()); S.net.graidHit = async (gid, wk, n, v) => { hit.push(v); return { week: wk, lv: 40, dmg: { me: v }, names: {} }; }; const bt = () => [...document.querySelectorAll('#wb .gd-raid .btn')].map((x) => x.textContent).filter((x) => /도전|소탕/.test(x)).join(); const o = { a: bt() };
        const keep = JSON.stringify(g.S.graid || null); g.graidState().used = 1; g.graidState().td = 12345; S.openKey('rival:1'); S.openKey('rival:2'); await Z(200); o.b = bt(); const pb = document.getElementById('panel-body'); o.wide = pb.scrollWidth > pb.clientWidth + 1; [...document.querySelectorAll('#wb .gd-raid .btn')].find((x) => x.textContent === '소탕')?.click(); await Z(300); o.used = g.graidState().used; o.hit = hit.join(); g.S.graid = JSON.parse(keep) || undefined; S.openKey('rival:1'); S.openKey('rival:2'); await Z(200); return o; });
        ok(q.a === '도전' && q.b === '도전,소탕' && !q.wide && q.used === 2 && q.hit === '12345', `v734 guild ${W} — 한 번 친 뒤에만 「소탕」 · 그 피해가 서버로`, JSON.stringify(q)); }
      // 연공실 — 넷 · 지금 붙는 것 · 바치기(은자 · 서버 막대 +1 · 오늘 2번 남음)
      await page.click('#wb .gd-seg button[data-gd="res"]'); await page.waitForSelector('#wb .gd-rs');
      const r0 = await page.evaluate(() => ({ n: document.querySelectorAll('#wb .gd-rs').length, on: [...document.querySelectorAll('#wb .gd-rs-on span')].map((x) => x.textContent).join('|'), run: document.querySelector('#wb .gd-rs-run b')?.textContent, gold: window.__s2.g.S.wallet.gold, cost: window.__s2.g.gresCost() }));
      await page.click('#wb .gd-rs >> nth=0 >> .btn'); await page.waitForFunction(() => !window.__s2.guildState.gdBusy);
      const r1 = await page.evaluate(() => ({ gold: window.__s2.g.S.wallet.gold, pts: JSON.parse(window.__gdStore.research).pts.gold, by: JSON.parse(window.__gdStore.research).by.me, left: window.__s2.g.gresLeft(), bar: document.querySelector('#wb .gd-rs .gd-rs-bar span')?.textContent }));
      const v1 = await view();
      ok(r0.n === 4 && r0.on === '은자+2%|경험치+1%|공격+0%|방치 보상+1%' && /깨달음 비결 Lv 2 연구 중/.test(r0.run) && !v1.wide && !v1.txt, `v635 guild ${W} — 연공실 넷 · 지금 붙는 것 · 연구 중`, `${r0.on} · ${r0.run}`);
      ok(r0.gold - r1.gold <= r0.cost && r0.gold - r1.gold > r0.cost * 0.8 && r1.pts === 4 && r1.by === 1 && r1.left === 2 && /막대 4 \/ 11/.test(r1.bar), `v635 guild ${W} — 바치기: 은자 · 서버 막대 +1 · 오늘 2번 남음`, JSON.stringify(r1));
      // 품앗이 — 문파원 돕기(서버 횟수 · 은자) · 내 원정 도움 요청
      await page.click('#wb .gd-seg button[data-gd="help"]'); await page.waitForSelector('#wb .gd-hp-oth');
      const p0 = await page.evaluate(() => ({ oth: document.querySelectorAll('#wb .gd-hp-oth .row').length, mine: [...document.querySelectorAll('#wb .gd-hp-mine .row .name')].map((x) => x.textContent).join(), gold: window.__s2.g.S.wallet.gold }));
      await page.click('#wb .gd-hp-oth .row >> nth=0 >> .btn'); await page.waitForFunction(() => !window.__s2.guildState.gdBusy);
      await page.click('#wb .gd-hp-mine .row >> nth=0 >> .btn'); await page.waitForFunction(() => !window.__s2.guildState.gdBusy);
      const p1 = await page.evaluate(() => { const Hd = JSON.parse(window.__gdStore.help), mine = Object.values(Hd.helps).find((h) => h.owner === 'me'); return { helped: Hd.helps.realmq1.by.includes('me'), cnt: Object.values(Hd.giveCount).join(), give: window.__s2.g.helpGiveLeft(), gold: window.__s2.g.S.wallet.gold, mine: mine?.k, req: window.__s2.g.helpReq()?.k, on: !!document.querySelector('#wb .row.gd-hp-on'), btn: document.querySelector('#wb .gd-hp-oth .row .btn')?.disabled }; });
      const v2 = await view();
      ok(p0.oth === 1 && /원정/.test(p0.mine) && p1.helped && p1.cnt === '1' && p1.give === 9 && p1.gold > p0.gold && p1.btn && !v2.wide && !v2.txt, `v635 guild ${W} — 품앗이 돕기: 서버에 한 번 · 하루 9번 남음 · 은자 · 다시는 못 누름`, JSON.stringify(p1));
      ok(p1.mine === 'exped' && p1.req === 'exped' && p1.on, `v635 guild ${W} — 품앗이 요청: 내 원정이 서버에 올라가고 「요청 중」`, JSON.stringify({ mine: p1.mine, req: p1.req }));
      // 문파원이 도와줬다 → 다시 불러오면 내 원정이 당겨진다
      const c0 = await page.evaluate(async () => { const S = window.__s2, Hd = JSON.parse(window.__gdStore.help), q = S.g.helpReq(), h = Hd.helps[q.id]; h.by.push('own1'); h.timer.endMs -= 432000; window.__gdStore.help = JSON.stringify(Hd); const e0 = S.g.S.exped.run.endMs; S.guildState.at = 0; S.guildLoad(true); return e0; });
      await page.waitForFunction(() => !window.__s2.guildState.busy && window.__s2.g.helpReq()?.cut > 0);
      const c1 = await page.evaluate(() => ({ end: window.__s2.g.S.exped.run.endMs, cut: window.__s2.g.helpReq().cut }));
      ok(c1.cut === 432000 && c1.end === c0 - 432000, `v635 guild ${W} — 문파원 도움이 내 원정에 들어감(7분 12초)`, JSON.stringify({ cut: c1.cut, d: c0 - c1.end }));
      // 겨루기 — 맞섬 · 점수 얻는 법 · 지난주 이김 받기(뽑기권 4 · 한 번)
      await page.click('#wb .gd-seg button[data-gd="war"]'); await page.waitForSelector('#wb .gd-vs');
      const w0 = await page.evaluate(() => ({ us: document.querySelector('#wb .gd-vs-s.us em')?.textContent, them: document.querySelector('#wb .gd-vs-s.them b')?.textContent, ways: document.querySelectorAll('#wb .gd-war-ways > div').length, last: document.querySelector('#wb .gd-war-last .row .name')?.textContent, tix: window.__s2.g.S.wallet['ticket:gear'] || 0 }));
      await tixSpy(page, 'gwarClaim');
      await page.click('#wb .gd-war-last .row .btn'); await page.waitForTimeout(250); const spW = await tixGot(page, 'gwarClaim');
      const w1 = await page.evaluate(() => ({ tix: window.__s2.g.S.wallet['ticket:gear'] || 0, dis: document.querySelector('#wb .gd-war-last .row .btn')?.disabled, dot: !!document.querySelector('#wb .gd-seg button[data-gd="war"].dot-on') }));
      const v3 = await view();
      ok(Number(w0.us) >= 820 && w0.them && w0.ways === 4 && /이김/.test(w0.last) && spW.filter((x) => x).length === 1 && spW.find((x) => x) === 4 && w1.tix >= w0.tix + 4 && w1.dis && w1.dot && !v3.wide && !v3.txt, `v635 guild ${W} — 겨루기: 맞섬 · 얻는 법 넷 · 지난주 이김 → 뽑기권 4 한 번`, JSON.stringify({ ...w0, tix: w1.tix - w0.tix, spW }));
      // v641 칠파 회전 — 일곱 줄 · 우리 문파 줄 · 지난주 순위 보상 한 번 → 점 꺼짐
      const q0 = await page.evaluate(async () => { const { leagueTable, GLEAGUE } = await import(new URL('js/s2/online/guild.js', location.href).href); const S = window.__s2, L = S.guildState.war.last, T = leagueTable('K7Q2MX', L.week, L.n || 1, L.us, 1), rows = [...document.querySelectorAll('#wb .gd-lgt > div')], pb = document.getElementById('panel-body').getBoundingClientRect();
        return { n: rows.length, me: rows.filter((r) => r.classList.contains('me')).length, meName: document.querySelector('#wb .gd-lgt .me span')?.textContent, rank: T.rank, rw: GLEAGUE.rew[T.rank - 1], last: document.querySelector('#wb .gd-lg-last .name')?.textContent, tix: S.g.S.wallet['ticket:gear'] || 0, merit: S.g.S.wallet['coin:merit'] || 0, over: rows.filter((r) => r.getBoundingClientRect().right > pb.right + 1).length }; });
      await page.click('#wb .gd-lg-last .btn'); await page.waitForTimeout(250);
      const q1 = await page.evaluate(() => ({ tix: window.__s2.g.S.wallet['ticket:gear'] || 0, merit: window.__s2.g.S.wallet['coin:merit'] || 0, dis: document.querySelector('#wb .gd-lg-last .btn')?.disabled, dot: !!document.querySelector('#wb .gd-seg button[data-gd="war"].dot-on') }));
      ok(q0.n === 7 && q0.me === 1 && q0.meName === '청운검문' && new RegExp(`${q0.rank}위`).test(q0.last) && q1.tix === q0.tix + q0.rw.tix && q1.merit > q0.merit && q1.dis && !q1.dot && !q0.over, `v641 guild ${W} — 칠파 회전: 일곱 문파 · 지난주 순위 보상 한 번 · 점 꺼짐`, JSON.stringify({ ...q0, got: q1.tix - q0.tix, merit: q1.merit - q0.merit }));
      await page.screenshot({ path: path.join(OUT, `s2-league-${W}.png`) });
      ok(errs.length === 0, `v635 guild ${W} — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  // v636 강호 축제 — 844×390 · 667×375: 들판 축제 칩(오른쪽 위 메뉴 아래 · 안 겹침 · 받을 것 빨간 점) → 임무 창 「축제」 칸(두목 · 임무 · 교환소 · 달력)
  //   임무 받기 · 교환 · 축제 두목(하루 한 번 · 결과 창) · 업적 알림이 칩과 겹치지 않음 · 콘솔 오류 0
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'ev')) {
    console.log('— v636 강호 축제');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      await page.evaluate(() => { document.querySelector('#modal:not(.hidden) .btn')?.click(); });
      await page.waitForSelector('#ev:not(.hidden)');
      const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
      const rect = (s) => page.evaluate((q) => [...document.querySelectorAll(q)].filter((e) => e.offsetParent && !e.classList.contains('hidden')).map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }), s);
      const ov = (a, b2) => Math.max(0, Math.min(a[2], b2[2]) - Math.max(a[0], b2[0])) * Math.max(0, Math.min(a[3], b2[3]) - Math.max(a[1], b2[1]));
      const I0 = await page.evaluate(() => { const I = window.__s2.g.festInfo(); return { on: I.on, name: I.fest.name, short: I.fest.short, nshort: I.next.short }; });
      const ev = (await rect('#ev'))[0], others = [];
      for (const s of ['#tr', '#tc', '#tl', '#qc', '#nx', '#fc', '#rc', '#bf', '#btn-boss', '#sk']) for (const r of await rect(s)) others.push([s, r]);
      const hit = others.filter(([, r]) => ov(ev, r) > 0).map(([s]) => s), txt = await page.textContent('#ev');
      ok(ev && ev[0] >= 0 && ev[1] >= 0 && ev[2] <= VW && ev[3] <= VH && !hit.length && ev[1] >= (await rect('#tr'))[0][3] && ev[2] >= VW - 20, `v636 ${VW} 들판 축제 칩 — 오른쪽 위 메뉴 바로 아래 · 아무것과도 안 겹침`, JSON.stringify({ ev: ev.map(Math.round), hit }));
      ok(new RegExp(`${I0.on ? I0.short : I0.nshort} \\d+(일|시간|분)${I0.on ? '' : ' 뒤'}`).test(txt), `v636 ${VW} 칩 — 축제 이름 · 남은 때`, txt);
      // 받을 것 → 빨간 점 · 업적 알림은 칩 아래
      await page.evaluate(() => { const g = window.__s2.g; g.festBk().fd.on('kill', { n: 300 }); g.festSt().fc = 400; g.feed.push({ k: 'ach', id: [...g.books.ach.defs.keys()][0] }); });
      const dot = await until(() => page.evaluate(() => document.querySelector('#ev').classList.contains('dot')), (v) => v, 2500);
      const ap = await until(() => rect('.achpop'), (v) => v.length > 0, 2500);
      ok(!I0.on || dot, `v636 ${VW} 받을 축제 임무 → 칩에 빨간 점`);
      ok(!ap.length || ov(ap[0], (await rect('#ev'))[0]) === 0, `v636 ${VW} 업적 알림이 축제 칩과 안 겹침`, JSON.stringify(ap[0]?.map(Math.round)));
      // 칩 → 임무 창 「축제」 칸
      await page.waitForTimeout(2600);
      await page.click('#ev'); await page.waitForSelector('#panel.open');
      const P = await page.evaluate(() => { const wb = document.querySelector('#wb'), hs = [...wb.querySelectorAll('.card h3')].map((h) => h.firstChild.textContent.trim());
        return { sub: document.querySelector('#panel-body .subtabs button.on')?.textContent, hs, rows: wb.querySelectorAll('.ms-row').length, cal: wb.querySelectorAll('.ev-cal > div').length, bad: (/undefined|NaN|null|\[object Object\]/.exec(wb.textContent) || [''])[0], over: wb.scrollWidth - wb.clientWidth }; });
      ok(P.sub === '행사' && P.hs.includes('축제 두목') && P.hs.includes('축제 임무') && P.hs.includes('축제 교환소') && P.hs.includes('축제 달력') && P.rows === 10 && P.cal === 4 && !P.bad && P.over <= 1, `v636 ${VW} 축제 칸 — 두목 · 임무 10줄 · 교환소 · 달력 넷 · 이상한 글자 · 넘침 없음`, JSON.stringify(P));
      if (I0.on) {
        const f0 = await page.evaluate(() => window.__s2.g.festSt().fc);
        await page.click('#wb .ms-row.can .btn'); await page.waitForTimeout(200);
        const f1 = await page.evaluate(() => ({ fc: window.__s2.g.festSt().fc, can: window.__s2.g.festCan() }));
        ok(f1.fc > f0 && f1.can === 0, `v636 ${VW} 축제 임무 받기 → 축제 물건`, `${f0} → ${f1.fc}`);
        const t0 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'] || 0); await tixSpy(page, 'festBuy');
        await page.click('#wb .row:has-text("장비 뽑기권") .btn:text-is("바꾸기")'); await page.waitForTimeout(200); const spF = await tixGot(page, 'festBuy');
        const t1 = await page.evaluate(() => ({ t: window.__s2.g.S.wallet['ticket:gear'] || 0, fc: window.__s2.g.festSt().fc }));
        ok(spF.length === 1 && spF[0] === 1 && t1.t >= t0 + 1 && t1.fc < f1.fc, `v636 ${VW} 교환소 — 장비 뽑기권 1장`, `${JSON.stringify(spF)} · ${t0} → ${t1.t} · ${f1.fc} → ${t1.fc}`);
        await page.click('#wb .row:has-text("오늘 도전할 수 있어요") .btn:text-is("도전")');
        const d1 = await until(() => page.evaluate(() => ({ dg: window.__s2.g.dg?.type || '', ch: !document.querySelector('#contest-hud').classList.contains('hidden'), chip: getComputedStyle(document.querySelector('#ev')).display })), (v) => v.ch, 3000);
        ok(d1.dg === 'fest' && d1.ch && d1.chip === 'none', `v636 ${VW} 축제 두목 — 들어감 · 두목 막대 · 칩은 숨김`, JSON.stringify(d1));
        await page.evaluate(() => { const g = window.__s2.g; for (let i = 0; i < 200 && g.dg; i++) g.hunt(1000); });
        await page.waitForSelector('#res.open', { timeout: 5000 });
        const r1 = await page.evaluate(() => { const R = document.querySelector('#res .rp').getBoundingClientRect(), b2 = document.querySelector('#rout').getBoundingClientRect(); return { t: document.querySelector('#res .rtitle')?.textContent, gr: document.querySelector('#res .ev-grade')?.textContent, inV: R.top >= 0 && R.bottom <= innerHeight + 1 && b2.bottom <= innerHeight, why: window.__s2.g.canDungeon('fest') }; });
        ok(r1.t === 'FESTIVAL BOSS' && /^(C|B|A|S|SS)$/.test(r1.gr) && r1.inV && r1.why === '오늘은 다 했어요', `v636 ${VW} 축제 두목 결과 창 — 등급 · 화면 안 · 오늘은 끝`, JSON.stringify(r1));
        await page.click('#rout'); await page.waitForTimeout(300);
      }
      ok(errs.length === 0, `v636 ${VW} 강호 축제 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'rd2')) {
    console.log('— v636 점 셋 · 방치 쌓임');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      const dot = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return e ? (e.classList.contains('dot-on') ? e.dataset.dot || 'red?' : '') : 'none'; }, sel);
      // 점 셋 — 출석(받을 것) 빨강 · 뽑기권 10장(할 수 있는 것) 금빛 · 새로 낀 장비(새 것) 파랑
      await page.evaluate(() => { const g = window.__s2.g; g.S.wallet['ticket:gear'] = 30; g.S.gearNew = { ring: { g: 2, up: 0, fg: -1, fup: 0, dp: 5 } }; g.S.wallet['ticket:exped'] = 0; for (const k of ['weapon', 'pal', 'relic']) g.S.wallet[`ticket:${k}`] = 9; window.__s2.navDots(); });   // v725 10장부터 점 — 아홉 장이면 없음
      const d0 = { town: await dot('.nb[data-tab="town"]'), bag: await dot('.nb[data-tab="bag"]'), comp: await dot('.nb[data-tab="comp"]') };
      ok(d0.town === 'red' && d0.bag === 'gold' && d0.comp === '', `v636 ${VW} 창 단추 점 — 임무 빨강(출석) · 장비 금빛(금빛 > 파랑) · 동료 없음`, JSON.stringify(d0));
      await page.evaluate(() => { window.__s2.g.S.wallet['ticket:gear'] = 3; window.__s2.navDots(); });
      ok(await dot('.nb[data-tab="bag"]') === 'new', `v636 ${VW} 뽑기권이 적으면 → 장비는 파랑(새로 낀 장비)`);
      await page.evaluate(() => { window.__s2.g.S.wallet['ticket:gear'] = 30; window.__s2.navDots(); });
      await page.evaluate(() => { window.__s2.g.S.gearNew = { ring: { g: 2, up: 0, fg: -1, fup: 0, dp: 5 } }; window.__s2.openKey('gear:1'); }); await page.waitForTimeout(250);
      const s1 = await page.evaluate(() => [...document.querySelectorAll('#panel-body .subtabs button')].map((x) => `${x.textContent}:${x.classList.contains('dot-on') ? x.dataset.dot : ''}`).join(','));
      ok(/장착:new/.test(s1) && /뽑기:,/.test(s1), `v636 ${VW} 칸 점 — 장착 파랑(새로 낀 장비) · 지금 보는 뽑기 칸 금빛은 꺼짐`, s1);
      ok(await page.evaluate(() => document.querySelector('#ptabs button[data-tab="bag"]').dataset.dot) === 'new', `v636 ${VW} 창 왼쪽 줄 — 장비는 남은 파랑`);
      await page.evaluate(() => window.__s2.openKey('gear:0')); await page.waitForTimeout(300);
      ok(await dot('#ptabs button[data-tab="bag"]') === '' && await dot('.nb[data-tab="bag"]') === '', `v636 ${VW} 장착 칸을 보면 파랑도 꺼짐 → 장비 점 없음`);
      await page.evaluate(() => window.__s2.openKey('attend:0')); await page.waitForTimeout(250);
      const s2 = await page.evaluate(() => { const b2 = document.querySelector('#wb > .jump button[data-sec="attend:0"]'), r = b2.getBoundingClientRect(), a = getComputedStyle(b2, '::after'); return { dot: b2.dataset.dot, on: b2.classList.contains('dot-on'), bg: a.backgroundColor, w: a.width, tip: b2.title }; });
      ok(s2.on && s2.dot === 'red' && s2.bg === 'rgb(239, 68, 68)' && s2.w === '7px' && /받을/.test(s2.tip), `v636 ${VW} 출석 묶음 빨강(보고 있어도 받을 때까지)`, JSON.stringify(s2));
      const gc = await page.evaluate(() => { const nb = document.querySelector('.nb[data-tab="char"]'); nb.dataset.dot = 'gold'; nb.classList.add('dot-on'); const c = getComputedStyle(nb, '::after').backgroundColor; nb.dataset.dot = 'new'; const n = getComputedStyle(nb, '::after'); const r = [c, n.backgroundColor, n.width]; window.__s2.navDots(); return r; });
      ok(gc[0] === 'rgb(245, 197, 66)' && gc[1] === 'rgb(96, 165, 250)' && gc[2] === '6px', `v636 ${VW} 빛깔 — 금빛 · 파랑(작게)`, gc.join(' / '));
      await page.click('#panel-close'); await page.waitForTimeout(300);
      // 방치 쌓임 칩 — 원정권 없음: 자리 비움 최대 12시간 / 보낼 수 있음: 금빛 / 가는 중: 남은 시간 / 도착: 빨강 · 누르면 받기
      const hud = () => page.evaluate(() => { const e = document.querySelector('#idl'), r = e.getBoundingClientRect(), R = (s) => [...document.querySelectorAll(s)].filter((x) => x.offsetParent).map((x) => x.getBoundingClientRect());
        const hit = (a, c) => a.width && c.width && a.left < c.right - 0.5 && c.left < a.right - 0.5 && a.top < c.bottom - 0.5 && c.top < a.bottom - 0.5;
        const others = ['#tr .ib', '#sp', '#chap-row', '#fc', '#rc', '#bf', '#qc', '#nx', '#tl', '#me', '#lvb', '#btn-boss'].flatMap((s) => R(s).map((x) => [s, x]));
        const bb = document.getElementById('btn-boss'), bh = bb.classList.contains('hidden'); bb.classList.remove('hidden');   // 두목 도전 단추가 떠 있을 때도(넓은 화면은 진행 줄 바로 아래)
        const r2 = e.getBoundingClientRect(), b2 = bb.getBoundingClientRect(), bossHit = hit(r2, b2); bb.classList.toggle('hidden', bh);
        return { vis: !!e.offsetParent, t: e.textContent, pic: (e.querySelector('#idl-i img')?.getAttribute('src') || '').split('/').pop(), cls: e.className, over: [...others.filter(([, x]) => hit(r, x)).map(([s]) => s), ...(bossHit ? ['#btn-boss(보임)'] : [])], inV: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r2.bottom <= innerHeight, h: r.height }; });
      await page.evaluate(() => window.__s2.paintIdl(true));
      const h0 = await hud();
      ok(h0.vis && /^방치 최대 12시간$/.test(h0.t) && h0.pic === 'rest.webp' && !h0.over.length && h0.inV, `v636 ${VW} 방치 칩 — 진행 줄 아래 · 겹침 없음 · 자리 비움 최대 12시간`, JSON.stringify(h0));
      await page.evaluate(() => { window.__s2.g.S.wallet['ticket:exped'] = 1; window.__s2.paintIdl(true); });
      const h1 = await hud(); ok(/can/.test(h1.cls) && /원정 보내기/.test(h1.t) && !h1.over.length, `v636 ${VW} 원정권 있음 → 금빛 「원정 보내기」`, JSON.stringify(h1));
      await page.click('#idl'); await page.waitForSelector('#modal:not(.hidden) .idl-l');
      const p0 = await page.evaluate(() => ({ rows: document.querySelectorAll('#modal .idl-r').length, txt: document.querySelector('#modal .idl-l').textContent, btn: [...document.querySelectorAll('#modal .btn-row .btn')].map((x) => x.textContent).join('/') }));
      ok(p0.rows === 2 && /최대 12시간/.test(p0.txt) && /몇 번을 비워도 줄지 않아요/.test(p0.txt) && !/이번 주|84시간|절반/.test(p0.txt) && p0.btn === '닫기/원정 창/12시간 보내기', `v636 ${VW} 누르면 설명 창 — 원정 · 자리 비움 · 보내기`, JSON.stringify(p0));
      await page.click('#modal .btn:has-text("12시간 보내기")'); await page.waitForTimeout(300);
      const h2 = await hud(); const run = await page.evaluate(() => window.__s2.g.S.exped.run?.hours);
      ok(run === 12 && /^원정 1[12]:\d\d$/.test(h2.t) && h2.pic === 'exped.webp' && !/can|red/.test(h2.cls) && !h2.over.length, `v636 ${VW} 보내면 「원정 남은 시간」`, `${run} ${JSON.stringify(h2)}`);
      await page.evaluate(() => { const g = window.__s2.g; g.S.exped.run.endMs = g.now - 1000; window.__s2.paintIdl(true); window.__s2.navDots(); });
      const h3 = await hud(); ok(/red/.test(h3.cls) && /원정 도착/.test(h3.t) && await dot('.nb[data-tab="dgn"]') === 'red' && !h3.over.length, `v636 ${VW} 도착 → 칩 빨강 · 던전 단추 빨강`, JSON.stringify(h3));
      await page.screenshot({ path: path.join(OUT, `s2-rd2-${VW}.png`) });
      const g0 = await page.evaluate(() => window.__s2.g.S.wallet.gold);
      await page.click('#idl'); await page.waitForTimeout(300);
      const c1 = await page.evaluate(() => ({ run: window.__s2.g.S.exped.run, gold: window.__s2.g.S.wallet.gold, toast: document.getElementById('toast')?.textContent || '', modal: !document.getElementById('modal').classList.contains('hidden') }));
      ok(c1.run === null && c1.gold > g0 && /원정 도착/.test(c1.toast) && !c1.modal, `v636 ${VW} 빨강 칩을 누르면 바로 받기`, JSON.stringify(c1));
      await page.evaluate(() => { window.__s2.g.bossFight = window.__s2.g.bossFight; });
      ok(errs.length === 0, `v636 ${VW} 점 셋 · 방치 쌓임 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p638')) {
    console.log('— v638 다듬기(창 묶음 · 창 위 알림 · 무공 그림 크기)');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 60; g.dirtyStats = true; window.__s2.openKey('grow:3'); });
      await page.waitForTimeout(300);
      const t1 = await page.evaluate(() => ({ title: document.getElementById('panel-title').textContent, subs: [...document.querySelectorAll('#panel-body .subtabs button')].map((x) => x.textContent.trim()), on: document.querySelector('#panel-body .subtabs button.on')?.textContent.trim() }));
      ok(/캐릭터/.test(t1.title) && t1.on === '경지' && t1.subs.includes('강호행'), `v638 ${VW} 경지 · 강호행은 캐릭터 창`, JSON.stringify(t1));
      await page.evaluate(() => window.__s2.openKey('bounty:0')); await page.waitForTimeout(300);
      const t2 = await page.evaluate(() => { const st = document.querySelector('#panel-body .subtabs'), bs = [...st.querySelectorAll('button')]; return { n: bs.length, has: bs.some((x) => /경지|강호행/.test(x.textContent)), sw: st.scrollWidth, cw: st.clientWidth }; });
      ok(t2.n === 5 && !t2.has && t2.sw <= t2.cw + 1, `v815 ${VW} 임무 창 칸 다섯 · 한 줄에 다 보임`, JSON.stringify(t2));
      // 창 위 알림 — 창 머리 줄 안(칸 줄 위)에만
      const t3 = await page.evaluate(async () => {
        const d = document.createElement('div'); d.className = 'achpop'; d.style.animationDuration = '5000ms'; d.innerHTML = '<i>🏆</i><div><small>업적 달성!</small><b>장비 뽑기 100번</b><span>임무 → 업적에서 받기</span></div>'; document.body.append(d);
        window.__s2.toast('시험 알림'); await new Promise((r) => setTimeout(r, 900));
        const st = document.querySelector('#panel-body .subtabs').getBoundingClientRect(), a = d.getBoundingClientRect(), cl = document.getElementById('panel-close').getBoundingClientRect(), t = document.getElementById('toast').getBoundingClientRect();
        const r = { ab: Math.round(a.bottom), st: Math.round(st.top), ar: Math.round(a.right), cl: Math.round(cl.left), tt: Math.round(t.bottom), H: innerHeight }; d.remove(); return r;
      });
      ok(t3.ab <= t3.st + 1 && t3.ar <= t3.cl && t3.tt >= t3.H - 40, `v638 ${VW} 창이 열려 있으면 업적 알림은 머리 줄 · 한 줄 알림은 아래 끝`, JSON.stringify(t3));
      // 창이 열려 있고 자동 진행이면 결과 창 대신 한 줄
      const t4 = await page.evaluate(async () => { window.__s2.opt.autoNext = true; window.__s2.showResult({ k: 'stage-clear', idx: 1, next: 2, ms: 1200, gold: 100, tix: 0 }); await new Promise((r) => setTimeout(r, 100)); return { res: document.getElementById('res').classList.contains('open'), toast: document.getElementById('toast').textContent }; });
      ok(!t4.res && /1장 1칸 클리어/.test(t4.toast), `v638 ${VW} 창을 보는 중에는 STAGE CLEAR 창 대신 한 줄`, JSON.stringify(t4));
      await page.click('#panel-close'); await page.waitForTimeout(200);
      const t5 = await page.evaluate(async () => { window.__s2.showResult({ k: 'stage-clear', idx: 1, next: 2, ms: 1200, gold: 100, tix: 0 }); await new Promise((r) => setTimeout(r, 100)); const o = { res: document.getElementById('res').classList.contains('open'), band: document.querySelector('#tc .sband b')?.textContent || '' }; window.__s2.opt.autoNext = false; window.__s2.showResult({ k: 'stage-clear', idx: 1, next: 2, ms: 1200, gold: 100, tix: 0 }); await new Promise((r) => setTimeout(r, 100)); o.res2 = document.getElementById('res').classList.contains('open'); document.getElementById('rout')?.click(); window.__s2.opt.autoNext = true; return o; });
      ok(!t5.res && /1장 1칸 클리어/.test(t5.band) && t5.res2, `v826 ${VW} 창이 닫혀 있으면 띠(창 없음) · 자동 진행을 끄면 결과 창 그대로`, JSON.stringify(t5));
      // 무공 그림 — 범위가 아무리 넓어도 화면 절반쯤까지
      const t6 = await page.evaluate(() => { const S = window.__s2; return { big: S.skPaintTest(5, 2000, 'circle'), small: S.skPaintTest(1, 60, 'arc') }; });
      ok(t6.big && t6.big.R < 2000 && t6.big.R * 2.2 * 1.6 <= 844 * 0.5 + 1 && t6.small.R === 60, `v638 ${VW} 무공 그림 너비 — 넓은 범위는 화면 절반까지 · 좁은 것은 그대로`, JSON.stringify(t6));
      // 들판 기록 줄 — 한 줄씩
      const t7 = await page.evaluate(() => { const L = document.getElementById('loglines'); L.innerHTML = ('<div>' + '새 장비 장착 — 반지 양품 · 모자 범품 · 상의 범품 · 무기 정품上 · 목걸이 정품 · 장갑 정품 · 신발 범품'.repeat(4) + '</div>').repeat(2); const [d, d2] = L.children; return { h: d.getBoundingClientRect().height, h2: d2.getBoundingClientRect().height, lh: parseFloat(getComputedStyle(d).lineHeight) || 16 }; });
      ok(t7.h <= t7.lh * 2.2 && t7.h2 <= t7.lh * 1.5, `v638 ${VW} 들판 기록 — 가장 새 줄은 두 줄까지(v757) · 나머지는 한 줄(길면 …)`, JSON.stringify(t7));
      ok(errs.length === 0, `v638 ${VW} 다듬기 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p639')) {
    console.log('— v639 영물 공명 · 내공 단계');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g, C = g.S.colls.relic; g.S.hero.lv = 36; for (const k of [0, 1, 3, 21, 22, 29]) C.own[k] = { lv: 1, awk: 0, n: 0 }; g.collAuto('relic', true); g.dirtyStats = true; window.__s2.openKey('grow:2'); });
      await page.waitForSelector('#wb .rs-grid .rs-card');
      const r1 = await page.evaluate(() => { const cs = [...document.querySelectorAll('#wb .rs-card')], t = cs.find((c) => c.dataset.id === 'tteul'), pb = document.getElementById('panel-body').getBoundingClientRect(); return { n: cs.length, on: cs.filter((c) => c.classList.contains('on')).length, go: !!t.querySelector('.rs-go'), goH: t.querySelector('.rs-go')?.getBoundingClientRect().height, own: t.querySelectorAll('.rs-m .own').length, over: cs.filter((c) => c.getBoundingClientRect().right > pb.right + 1).length, sw: document.documentElement.scrollWidth > innerWidth }; });
      ok(r1.n === 9 && r1.on === 0 && r1.go && r1.goH >= 30 && r1.own === 3 && !r1.over && !r1.sw, `v639 ${VW} 공명 카드 아홉 · 셋을 가진 무리에 「이 무리로 끼기」 · 넘침 없음`, JSON.stringify(r1));
      await page.evaluate(() => document.querySelector('#wb .rs-card[data-id="tteul"] .rs-go').click()); await page.waitForTimeout(300);
      const r2 = await page.evaluate(() => { const t = document.querySelector('#wb .rs-card[data-id="tteul"]'); return { on: t.classList.contains('on'), eq: t.querySelectorAll('.rs-m .eq').length, st: window.__s2.g.resoState().on, txt: t.querySelector('.rs-f small').textContent, go: !!t.querySelector('.rs-go') }; });
      ok(r2.on && r2.eq === 3 && r2.st.join() === 'tteul' && /켜짐/.test(r2.txt) && !r2.go, `v639 ${VW} 누르면 공명이 켜진다`, JSON.stringify(r2));
      await page.screenshot({ path: path.join(OUT, `s2-reso-${VW}.png`) });
      // 내공 단계
      await page.evaluate(() => { window.__s2.g.statAuto(); window.__s2.navDots(); window.__s2.openKey('hero:0'); }); await page.waitForSelector('#wb .sp2-row');
      const s1 = await page.evaluate(() => { const g = window.__s2.g, rows = [...document.querySelectorAll('#wb .sp2-row')], b = rows[0].querySelector('.btn'); return { n: rows.length, pts: g.stat2Pts(), dan: g.hero.sp2Total(), dis: b.disabled, h: b.getBoundingClientRect().height, head: rows[0].closest('.card').querySelector('h3')?.textContent || '' }; });
      ok(s1.n === 5 && s1.pts === 3 && s1.dan === 3 && !s1.dis && s1.h >= 32 && /내공 3단/.test(s1.head), `v639 ${VW} 내공 단계 카드 — 3단 · 특수점 3 · 줄 다섯`, JSON.stringify(s1));
      const pw0 = await page.evaluate(() => window.__s2.g.power());
      await page.evaluate(() => document.querySelector('#wb .sp2-row .btn').click()); await page.waitForTimeout(250);
      const s2 = await page.evaluate(() => ({ pts: window.__s2.g.stat2Pts(), v: window.__s2.g.hero.sp2State().bossDmg, pw: window.__s2.g.power(), txt: document.querySelector('#wb .sp2-row .desc')?.textContent || '' }));
      ok(s2.pts === 2 && s2.v === 1 && s2.pw >= pw0 && /1\/8점/.test(s2.txt), `v639 ${VW} +1 → 두목 피해 1점`, JSON.stringify(s2));
      await page.screenshot({ path: path.join(OUT, `s2-sp2-${VW}.png`) });
      ok(errs.length === 0, `v639 ${VW} 공명 · 내공 단계 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p640')) {
    console.log('— v640 병법 상극 · 실제 적용값');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 40; g.dirtyStats = true; window.__s2.openKey('hero:0'); });
      await page.waitForSelector('#wb .sr-list .sr-row');
      const a1 = await page.evaluate(() => { const rows = [...document.querySelectorAll('#wb .sr-row')], pb = document.getElementById('panel-body').getBoundingClientRect(), c = rows.find((r) => r.dataset.k === 'crit'); return { n: rows.length, crit: c.querySelector('.sr-v').textContent, over: rows.filter((r) => r.getBoundingClientRect().right > pb.right + 1 || r.scrollWidth > r.clientWidth + 1).length, fs: Math.min(...rows.map((r) => parseFloat(getComputedStyle(r.querySelector('small')).fontSize))) }; });
      ok(a1.n === 7 && /→/.test(a1.crit) && !a1.over && a1.fs >= 10, `v640 ${VW} 실제 적용값 표 — 일곱 줄 · 표기 → 실제 · 넘침 없음`, JSON.stringify(a1));
      await page.evaluate(() => document.querySelector('#wb .sr-list').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, `s2-real-${VW}.png`) });
      await page.evaluate(() => window.__s2.openKey('rival:1')); await page.waitForSelector('#wb .duel-opp');
      const a2 = await page.evaluate(async () => { const { pvpEdge } = await import(new URL('js/s2/tables/online.js', location.href).href); const g = window.__s2.g, me = g.S.hero.job, ops = g.pvpOpponents(), cards = [...document.querySelectorAll('#wb .duel-opp')];
        return { want: ops.map((o) => pvpEdge(me, o.f.job)), got: cards.map((c) => { const e = c.querySelector('.duel-edge'); return e ? (/유리/.test(e.textContent) ? 1 : -1) : 0; }), note: [...document.querySelectorAll('#wb .note, #wb p')].some((n) => /병법 상극/.test(n.textContent)), over: cards.filter((c) => c.scrollWidth > c.clientWidth + 1).length }; });
      ok(a2.want.join() === a2.got.join() && a2.note && !a2.over, `v640 ${VW} 대결 상대 카드 — 상성 칩이 직업대로 · 설명 한 줄`, JSON.stringify(a2));
      await page.screenshot({ path: path.join(OUT, `s2-edge-${VW}.png`) });
      ok(errs.length === 0, `v640 ${VW} 상극 · 실제 적용값 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p641')) {
    console.log('— v641 가방 옵션 거르기 · 분해 안 함');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear; g.S.wallet['ticket:gear'] = 60; g.pullGear?.(30) || g.pull?.(30); /* v645 낀 반지는 뽑기 운에 맡기지 않는다 — 비거나 약하면 아래 범품 반지가 「더 좋음」이라 분해 대상에서 빠져 가끔 걸렸다 */ G.eq.ring = { uid: 9e6 + 99, slot: 'ring', g: 3, up: 1, subs: [{ k: 'atkL1', v: 30 }, { k: 'crit', v: 12 }], rr: 0, lock: false }; g.dirtyStats = true; let u = 9e6; const mk = (slot, subs) => ({ uid: ++u, slot, g: 0, up: 0, subs, rr: 0, lock: false }); G.bag.push(mk('ring', [{ k: 'goldP', v: 20 }]), mk('ring', [{ k: 'goldP', v: 12 }, { k: 'crit', v: 6 }]), mk('ring', [{ k: 'hpP', v: 12 }])); window.__s2.openKey('gear:3'); });
      await page.waitForSelector('#wb .bago .chip');
      const b0 = await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear, n = (k) => G.bag.filter((x) => x.subs.some((s) => s.k === k)).length, c = document.querySelector('#wb .bago .chip[data-opt="goldP"]'); return { chip: c?.textContent, n: n('goldP'), all: G.bag.length, keepBtn: !!document.querySelector('#wb .bago-keep'), h: c?.getBoundingClientRect().height, junk: g.gearJunk(6).filter((x) => x.subs.some((s) => s.k === 'goldP')).length }; });
      ok(b0.chip === `은자 ${b0.n}` && b0.n >= 2 && !b0.keepBtn && b0.h >= 26 && b0.junk >= 2, `v641 ${VW} 가방 옵션 칩 — 은자 옵션 수 · 고르기 전에는 「분해 안 함」 없음`, JSON.stringify(b0));
      await page.click('#wb .bago .chip[data-opt="goldP"]'); await page.waitForTimeout(250);
      const b1 = await page.evaluate(() => ({ tiles: document.querySelectorAll('#wb .inv-tile').length, on: document.querySelector('#wb .bago .chip[data-opt="goldP"]').classList.contains('on'), keepBtn: document.querySelector('#wb .bago-keep')?.textContent, wide: document.documentElement.scrollWidth > innerWidth }));
      ok(b1.tiles === b0.n && b1.on && b1.keepBtn === '분해 안 함' && !b1.wide, `v641 ${VW} 고르면 그 옵션 붙은 것만 · 「분해 안 함」 단추`, JSON.stringify(b1));
      await page.click('#wb .bago-keep'); await page.waitForTimeout(250);
      const b2 = await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear; const before = G.bag.filter((x) => x.subs.some((s) => s.k === 'goldP')).length; const junk = g.gearJunk(6).filter((x) => x.subs.some((s) => s.k === 'goldP')).length; G.autoDis = 3; g.obtain([{ uid: 9e6 + 50, slot: 'ring', g: 0, up: 0, subs: [{ k: 'goldP', v: 15 }], rr: 0, lock: false }, { uid: 9e6 + 51, slot: 'ring', g: 0, up: 0, subs: [{ k: 'defP', v: 15 }], rr: 0, lock: false }]); G.autoDis = -1;
        return { keep: G.keepSub, junk, before, after: G.bag.filter((x) => x.subs.some((s) => s.k === 'goldP')).length, def: G.bag.some((x) => x.uid === 9e6 + 51), btn: document.querySelector('#wb .bago-keep')?.textContent, lock: document.querySelector('#wb .bago .chip[data-opt="goldP"]').classList.contains('keep') }; });
      ok(b2.keep.join() === 'goldP' && b2.junk === 0 && b2.after >= b2.before && !b2.def && /✓/.test(b2.btn) && b2.lock, `v641 ${VW} 「분해 안 함」 — 일괄 분해 대상에서 빠지고 자동 분해에도 남는다(다른 옵션은 분해)`, JSON.stringify(b2));
      await page.evaluate(() => window.__s2.openKey('gear:3')); await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, `s2-bagopt-${VW}.png`) });
      ok(errs.length === 0, `v641 ${VW} 가방 옵션 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p642')) {
    console.log('— v642 전직 갈래');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="bow"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { window.__s2.openKey('hero:3'); }); await page.waitForSelector('#wb .pt-grid');
      const p0 = await page.evaluate(() => ({ lock: document.querySelector('#wb .pt-grid').classList.contains('lock'), n: document.querySelectorAll('#wb .pt-card').length, go: document.querySelectorAll('#wb .pt-go').length }));
      ok(p0.lock && p0.n === 2 && p0.go === 0, `v642 ${VW} 3차 전에는 갈래 둘이 흐리게 · 단추 없음`, JSON.stringify(p0));
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 85; g.S.hero.adv = 3; g.S.wallet.gold = 1e9; g.dirtyStats = true; window.__s2.navDots(); window.__s2.openKey('hero:3'); }); await page.waitForSelector('#wb .pt-go');
      const p1 = await page.evaluate(() => { const bs = [...document.querySelectorAll('#wb .pt-go')], pb = document.getElementById('panel-body').getBoundingClientRect(); return { n: bs.length, txt: bs.map((x) => x.textContent), h: Math.min(...bs.map((x) => x.getBoundingClientRect().height)), names: [...document.querySelectorAll('#wb .pt-h b')].map((x) => x.textContent), dot: document.querySelector('.nb[data-tab="char"], #ptabs button[data-tab="char"]')?.dataset.dot || '', over: [...document.querySelectorAll('#wb .pt-card')].filter((c) => c.getBoundingClientRect().right > pb.right + 1 || c.scrollWidth > c.clientWidth + 1).length }; });
      ok(p1.n === 2 && p1.txt.every((t) => t === '이 갈래로') && p1.h >= 34 && p1.names.join() === '속사,저격' && !p1.over, `v642 ${VW} 3차 — 「이 갈래로」 둘 · 넘침 없음`, JSON.stringify(p1));
      await page.click('#wb .pt-card[data-id="snipe"] .pt-go'); await page.waitForTimeout(300);
      const p2 = await page.evaluate(() => ({ cur: window.__s2.g.pathState().cur, on: document.querySelector('#wb .pt-card.on')?.dataset.id, other: document.querySelector('#wb .pt-card[data-id="rapid"] .pt-go')?.textContent || '', gold: window.__s2.g.S.wallet.gold }));
      ok(p2.cur === 'snipe' && p2.on === 'snipe' && /^바꾸기/.test(p2.other) && p2.gold >= 1e9, `v642 ${VW} 고르면 「지금 갈래」 · 다른 쪽은 「바꾸기 · 은자」 · 처음은 공짜`, JSON.stringify(p2));
      await page.evaluate(() => document.querySelector('#wb .pt-grid').scrollIntoView({ block: 'center' })); await page.waitForTimeout(200);
      await page.screenshot({ path: path.join(OUT, `s2-path-${VW}.png`) });
      await page.click('#wb .pt-card[data-id="rapid"] .pt-go'); await page.waitForTimeout(300);
      const p3 = await page.evaluate(() => ({ cur: window.__s2.g.pathState().cur, gold: window.__s2.g.S.wallet.gold }));
      ok(p3.cur === 'rapid' && p3.gold < p2.gold, `v642 ${VW} 바꾸면 은자가 빠진다`, JSON.stringify(p3));
      ok(errs.length === 0, `v642 ${VW} 전직 갈래 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p644')) {
    console.log('— v644 처음 흐름 — 새 기능 소개 띠');
    { // 아주 좁은 화면(568×320) — 넘치는 칸 줄은 열린 칸이 보이게 밀려 있고 · 넘친 쪽 끝이 흐리다
      const ctx = await b.newContext({ viewport: { width: 568, height: 320 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      { await page.evaluate(() => window.__s2.openKey('bounty:0')); await page.waitForTimeout(400);
        const t5 = await page.evaluate(() => { const st = document.querySelector('#panel-body .seg.wide'); return { n: st.querySelectorAll('button').length, sw: st.scrollWidth, cw: st.clientWidth, cls: st.className }; });
        ok(t5.n === 5 && t5.sw <= t5.cw + 1 && !/more-[lr]/.test(t5.cls), 'v815 568 — 임무 창 다섯 칸은 좁은 화면에서도 넘치지 않는다', JSON.stringify(t5)); }
      const wide = await page.addStyleTag({ content: '#panel-body .seg.wide button { min-width: 110px !important; }' });   // v815 이제 어느 창도 568에서 넘치지 않는다 — 글자가 큰 기기처럼 단추를 넓혀 넘침을 만든다
      await page.evaluate(() => window.__s2.openKey('rec:0')); await page.waitForTimeout(400);
      const tn = await page.evaluate(() => { const st = document.querySelector('#panel-body .seg.wide'), r = st.getBoundingClientRect(), o = st.querySelector('button.on').getBoundingClientRect(); return { on: st.querySelector('button.on').textContent, vis: o.left >= r.left - 1 && o.right <= r.right + 1, cls: st.className }; });
      ok(tn.on === '기록' && tn.vis && /more-l/.test(tn.cls), 'v644 568 — 넘치는 칸 줄은 열린 칸(기록)이 보이게 밀림 · 왼쪽 끝 흐림', JSON.stringify(tn));
      await page.evaluate(() => window.__s2.openKey('hero:0')); await page.waitForTimeout(400);
      const t0 = await page.evaluate(() => document.querySelector('#panel-body .seg.wide').className);
      ok(/more-r/.test(t0) && !/more-l/.test(t0), 'v644 568 — 첫 칸이면 오른쪽 끝만 흐림', t0);
      await wide.evaluate((n) => n.remove());
      await page.evaluate(() => { window.__s2.g.S.hero.lv = 60; window.__s2.openKey('content:0'); }); await page.waitForTimeout(400);
      const dq = await page.evaluate(() => { const gr = document.querySelector('#wb .dg-grid'), pb = document.getElementById('panel-body').getBoundingClientRect(); return { n: gr.children.length, cols: getComputedStyle(gr).gridTemplateColumns.split(' ').length, over: [...gr.children].filter((c) => c.getBoundingClientRect().right > pb.right + 1).length }; });
      ok(dq.n === 5 && dq.cols === 3 && dq.over === 0, 'v644 568 — 수련동 카드 다섯은 세 장씩 두 줄(잘림 없음)', JSON.stringify(dq));
      // 창이 열려 있으면 알림이 단추를 덮어도 단추가 눌린다
      const tp = await page.evaluate(() => { window.__s2.toast('시험 알림 — 단추 위'); const t = document.querySelector('#toast .toast'), r = t.getBoundingClientRect(), el = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return { pe: getComputedStyle(t).pointerEvents, under: !!el && !el.closest('#toast') }; });
      ok(tp.pe === 'none' && tp.under, 'v644 568 — 창이 열려 있으면 알림은 눌림을 아래로 보낸다', JSON.stringify(tp));
      await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2feat = true; });
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); });   // 두목전 중엔 띠를 기다린다 — 자동 도전을 끄고 본다
      const L0 = await page.evaluate(() => window.__s2pz.featList());
      const per = {}; for (const f of L0) per[f.lv] = (per[f.lv] || 0) + 1;
      ok(['sp2', 'mx', 'reso', 'ex'].every((id) => L0.some((f) => f.id === id)) && Math.max(...Object.values(per)) <= 2 && L0.find((f) => f.id === 'mastery').lv === 21 && L0.find((f) => f.id === 'adv3').at === '.pt-grid', `v644 ${VW} 띠 목록 — 내공 · 요괴록 · 공명 · 교환소 더함 · 한 레벨에 둘까지(Lv 20 셋 → 마스터리 21)`, JSON.stringify(per));
      const lvTo = (L) => page.evaluate(async (L) => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g; g.addExp(cumExp(L) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); }, L);
      const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
      const showOnly = (id) => page.evaluate((id) => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) { g.bossFight = null; } document.getElementById('res').className = ''; localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id).filter((x) => x !== id))); window.__s2pz.featReset(); }, id);
      // 내공 단계(Lv 14) — 가 보기 → 스탯 칸 · 내공 카드가 칸 줄 바로 아래 보인다
      await lvTo(14); await page.evaluate(() => { window.__s2.g.statAuto(); }); await showOnly('sp2');
      const f1 = await until(() => page.evaluate(() => (window.__s2pz.featTick(), document.querySelector('#feat')?.dataset.id || null)), (v) => !!v);
      const b1 = await page.evaluate(() => document.querySelector('#feat .ft-ban')?.textContent || '');
      await page.click('#feat .co-next'); await page.waitForTimeout(500);
      const v1 = await page.evaluate(() => { const pb = document.getElementById('panel-body').getBoundingClientRect(), c = document.querySelector('#wb .sp2-row').closest('.card').getBoundingClientRect(); return { sub: document.querySelector('#panel-body .subtabs button.on')?.textContent, top: Math.round(c.top - pb.top), H: Math.round(pb.height), feat: !!document.querySelector('#feat') }; });
      ok(f1 === 'sp2' && /내공 단계/.test(b1) && v1.sub === '스탯' && v1.top >= 0 && v1.top < v1.H * 0.4 && !v1.feat, `v644 ${VW} 「내공 단계」 띠 → 스탯 칸 · 내공 카드까지 내려 줌`, JSON.stringify({ f1, ...v1 }));
      await page.click('#panel-close'); await page.waitForTimeout(200);
      // 영물 공명(Lv 26) — 영물 칸 · 공명 카드까지
      await lvTo(26); await page.evaluate(() => { const C = window.__s2.g.S.colls.relic; for (const k of [21, 22, 29, 3]) C.own[k] = { lv: 1, awk: 0, n: 0 }; }); await showOnly('reso');
      const f2 = await until(() => page.evaluate(() => (window.__s2pz.featTick(), document.querySelector('#feat')?.dataset.id || null)), (v) => !!v);
      await page.click('#feat .co-next'); await page.waitForTimeout(500);
      const v2 = await page.evaluate(() => { const pb = document.getElementById('panel-body').getBoundingClientRect(), c = document.querySelector('#wb .rs-grid').closest('.card').getBoundingClientRect(); return { title: document.getElementById('panel-title').textContent, sub: document.querySelector('#panel-body .subtabs button.on')?.textContent, top: Math.round(c.top - pb.top), H: Math.round(pb.height) }; });
      ok(f2 === 'reso' && /동료/.test(v2.title) && v2.sub === '영물' && v2.top >= 0 && v2.top < v2.H * 0.4, `v644 ${VW} 「영물 공명」 띠 → 영물 칸 · 공명 카드까지`, JSON.stringify({ f2, ...v2 }));
      await page.screenshot({ path: path.join(OUT, `s2-feat644-${VW}.png`) });
      await page.click('#panel-close'); await page.waitForTimeout(200);
      // 요괴록 · 교환소 — 그 칸으로
      for (const [id, L, sub, tabN] of [['mx', 26, '요괴록'], ['ex', 34, '교환소', '상점']]) {
        if (L > 26) await lvTo(L); await showOnly(id);
        const f = await until(() => page.evaluate(() => (window.__s2pz.featTick(), document.querySelector('#feat')?.dataset.id || null)), (v) => !!v);
        await page.click('#feat .co-next'); await page.waitForTimeout(400);
        const on = await page.evaluate(() => document.querySelector('#panel-body .subtabs button.on')?.textContent);
        ok(f === id && on === (tabN || sub) && (!tabN || await page.evaluate(() => !!document.querySelector('#wb > [data-sec="shop:1"]'))), `v644 ${VW} 「${sub}」 띠 → ${sub} ${tabN ? '묶음' : '칸'}`, `${f} → ${on}`);
        await page.click('#panel-close'); await page.waitForTimeout(200);
      }
      const tq = await page.evaluate(() => { const T = window.__s2.toast; T('성장 봇짐이 생겼어요 — 받을 것 2개'); T('성장 봇짐이 생겼어요 — 받을 것 5개'); T('시간 티켓 1장 — 사냥 15분 몫'); const L = [...document.querySelectorAll('#toast .toast')].map((x) => x.textContent); return { n: L.filter((x) => /성장 봇짐/.test(x)).length, last: L.find((x) => /성장 봇짐/.test(x)), other: L.some((x) => /시간 티켓/.test(x)) }; });
      ok(tq.n === 1 && /5개/.test(tq.last) && tq.other, `v644 ${VW} 같은 종류 알림은 겹쳐 쌓지 않고 바꿔 씀`, JSON.stringify(tq));
      { await page.evaluate(() => window.__s2.openKey('bounty:0')); await page.waitForTimeout(300);
        const tb = await page.evaluate(() => { const st = document.querySelector('#panel-body .seg.wide'); return { n: st.querySelectorAll('button').length, sw: st.scrollWidth, cw: st.clientWidth }; });
        ok(tb.n === 5 && tb.sw <= tb.cw + 1, `v815 ${VW} 임무 창 다섯 칸이 한 줄에 다 보인다`, JSON.stringify(tb));
        await page.click('#panel-close'); await page.waitForTimeout(200); }
      ok(errs.length === 0, `v644 ${VW} 처음 흐름 — 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p646')) {
    console.log('— v646 함께 · 주간 목표 · 갈래 빛깔');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      // 함께 — 서버(품앗이 문서)를 흉내: 다른 문파원 하나가 1분 전에 접속 표시
      await page.evaluate(() => { const S = window.__s2, net = S.net, g = S.g; g.stage().auto = false; g.S.guildId = 'K7Q2MX'; g.S.nick = '나'; net.status = 'online'; net.uid = 'me'; Object.defineProperty(net, 'online', { get: () => true, configurable: true }); window.__seenCalls = 0; net.gseen = async () => { window.__seenCalls++; return [{ uid: 'u2', at: Date.now() - 60000, n: '매화검' }, { uid: 'u3', at: Date.now() - 3 * 3600e3, n: '옛사람' }]; }; S.togBeat(true); });
      await page.waitForFunction(() => !document.getElementById('tg').classList.contains('hidden'), null, { timeout: 4000 }).catch(() => {});
      const t1 = await page.evaluate(() => { const el = document.getElementById('tg'), r = el.getBoundingClientRect(), ev = document.getElementById('ev').getBoundingClientRect(), I = window.__s2.g.togInfo(); return { vis: !el.classList.contains('hidden'), txt: el.textContent, names: I?.names, calls: window.__seenCalls, gold: window.__s2.g.fighter().st.goldP || 0, under: r.top >= ev.bottom - 1 && Math.abs(r.right - ev.right) < 2, inV: r.right <= innerWidth && r.bottom <= innerHeight }; });
      ok(t1.vis && /매화검/.test(t1.txt) && /\+10%/.test(t1.txt) && t1.names.join() === '매화검' && t1.calls === 1 && t1.gold >= 100 && t1.under && t1.inV, `v646 ${VW} 함께 — 다른 문파원이 접속해 있으면 칩(축제 칩 아래) · 은자 · 경험치 +10% · 오래된 표시는 빼고`, JSON.stringify(t1));
      await page.evaluate(() => window.__s2.togBeat(false)); const c2 = await page.evaluate(() => window.__seenCalls);
      ok(c2 === 1, `v646 ${VW} 표시는 3분마다(곧바로 또 보내지 않음)`, c2);
      await page.screenshot({ path: path.join(OUT, `s2-tg-${VW}.png`) });
      // 주간 목표 — 다음 열림이 5레벨 넘게 남으면 주간 임무 가운데 가장 가까운 것
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 60; const B = g.books.weekly; for (const id of B.defs.keys()) B.st[id] = { p: 0, done: false, got: false }; const ids = [...B.defs.keys()]; B.st[ids[1]].p = Math.max(1, Math.floor(B.defs.get(ids[1]).need / 2)); });
      await page.waitForFunction(() => document.getElementById('nx')?.classList.contains('wk'), null, { timeout: 4000 }).catch(() => {});
      const w1 = await page.evaluate(() => { const nx = document.getElementById('nx'), G = window.__s2.weekGoal(); return { wk: nx.classList.contains('wk'), txt: nx.textContent, go: nx.dataset.go, id: G?.id, vis: !nx.classList.contains('hidden') }; });
      ok(w1.wk && w1.vis && /주간/.test(w1.txt) && /\d+\/\d+/.test(w1.txt) && w1.go === 'mission:2', `v646 ${VW} 주간 목표 한 줄 — 가장 가까운 주간 임무 · 진행 수`, JSON.stringify(w1));
      await page.click('#nx'); await page.waitForTimeout(300);
      ok(await page.evaluate(() => document.querySelector('#panel-body .subtabs button.on')?.textContent === '목표' && !!document.querySelector('#wb > [data-sec="mission:2"]')), `v646 ${VW} 누르면 주간 임무 묶음(「목표」 칸)`);
      await page.click('#panel-close'); await page.waitForTimeout(200);
      // 갈래 빛깔 — 3차 · 갈래를 고르면 무공 빛깔이 갈래 쪽으로(두 갈래가 서로 다르게)
      const pc = await page.evaluate(async () => { const g = window.__s2.g, A = await import(new URL('js/s2/ui/advfx.js', location.href).href); const c0 = A.advPal('sword', 3).c; g.S.hero.lv = 85; g.S.hero.adv = 3; g.S.wallet.gold = 1e9; g.pathPick('swift'); await new Promise((r) => setTimeout(r, 300)); const c1 = A.advPal('sword', 3).c, t1 = A.pathTintOf(); g.pathPick('heavy'); await new Promise((r) => setTimeout(r, 300)); const c2 = A.advPal('sword', 3).c; g.S.hero.adv = 2; await new Promise((r) => setTimeout(r, 300)); return { c0, c1, c2, t1, t3: A.pathTintOf(), c3: A.advPal('sword', 3).c }; });
      ok(pc.t1 === 'swift' && pc.c1 !== pc.c0 && pc.c2 !== pc.c1 && pc.t3 === null && pc.c3 === pc.c0, `v646 ${VW} 갈래 빛깔 — 쾌검 · 중검이 서로 다르게 · 3차 전이면 원래대로`, JSON.stringify(pc));
      ok(errs.length === 0, `v646 ${VW} 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p647')) {
    console.log('— v647 함께한 시간 · 오늘의 요약 · 무상처');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2sum = true; });
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      // 함께 창 — 이번 주 70분 · 첫 이정표 받기
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.guildId = 'K7Q2MX'; g.togWk().ms = 70 * 60000; window.__s2.paintTg(true); window.__s2.togPop(); });
      await page.waitForSelector('#modal:not(.hidden) .tgp-r');
      const p1 = await page.evaluate(() => { const rs = [...document.querySelectorAll('#modal .tgp-r')]; return { n: rs.length, can: rs.filter((r) => r.classList.contains('can')).length, min: document.querySelector('#modal .tgp-min')?.textContent, chip: document.getElementById('tg').textContent, dot: document.getElementById('tg').classList.contains('dot'), off: document.getElementById('tg').classList.contains('off') }; });
      ok(p1.n === 3 && p1.can === 1 && /1시간 10분/.test(p1.min) && /이번 주 70분/.test(p1.chip) && p1.dot && p1.off, `v647 ${VW} 함께 창 — 이정표 셋 · 1시간 받기 · 칩(꺼짐 · 점)`, JSON.stringify(p1));
      const t0 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'] || 0);
      await page.click('#modal .tgp-r.can .btn'); await page.waitForTimeout(300);
      const p2 = await page.evaluate(() => ({ t: window.__s2.g.S.wallet['ticket:gear'] || 0, got: document.querySelectorAll('#modal .tgp-r.got').length, dot: document.getElementById('tg').classList.contains('dot') }));
      ok(p2.t >= t0 + 2 && p2.got === 1 && !p2.dot, `v647 ${VW} 받으면 뽑기권 · 받음 · 점 꺼짐`, JSON.stringify(p2));
      await page.screenshot({ path: path.join(OUT, `s2-tgp-${VW}.png`) });
      await page.click('#modal .btn:has-text("확인")').catch(() => {}); await page.waitForTimeout(200);
      // v839 켜 둔 채 날이 바뀌면 — 「오늘의 출석」 한 장에 출석 · 어제보다(전엔 「오늘의 요약」 창)
      await page.evaluate(() => { const g = window.__s2.g; g.S.daySum = { from: { day: 1, lv: 1, pw: 100, kills: 10, top: 1 }, to: { day: 2, lv: 12, pw: 900, kills: 410, top: 13 } }; });
      await page.mouse.move(5, 5); await page.mouse.down(); await page.mouse.up(); await page.evaluate(() => window.__s2.dayTick());
      await page.waitForSelector('#modal:not(.hidden) .ln-sum', { timeout: 4000 }).catch(() => {});
      const d1 = await page.evaluate(() => { const sh = document.querySelector('#modal .sheet')?.getBoundingClientRect(); return { h: document.querySelector('#modal h2')?.textContent, t: document.querySelector('#modal .ln-sum')?.textContent || '', at: document.querySelector('#modal .ra-t b')?.textContent || '', n: document.querySelectorAll('#modal .ra-g i').length, btn: [...document.querySelectorAll('#modal .btn-row .btn')].map((x) => x.textContent).join('|'), inV: !!sh && sh.bottom <= innerHeight + 1 && sh.right <= innerWidth + 1 }; });
      await page.screenshot({ path: path.join(OUT, `s2-daysum-${VW}.png`) });
      await page.click('#modal .btn-row .btn.primary').catch(() => {}); await page.waitForSelector('#modal', { state: 'hidden', timeout: 4000 }).catch(() => {});
      const d2 = await page.evaluate(() => ({ left: window.__s2.g.S.daySum ? 1 : 0, can: window.__s2.g.canAttend(), win: !document.getElementById('modal').classList.contains('hidden') }));
      ok(d1.h === '오늘의 출석' && d1.at === '출석 1일째' && d1.n === 7 && /^어제보다레벨 \+11 · 전투력 \+800% · 12칸 더 멀리$/.test(d1.t) && d1.btn === '모두 받기' && d1.inV && !d2.left && !d2.can && !d2.win, `v839 ${VW} 켜 둔 채 날이 바뀌면 — 출석 · 어제보다가 한 장에 · 한 번 누르면 끝 · 화면 안`, JSON.stringify([d1, d2]));
      // 결과 창 — 무상처 한 줄
      const rc = await page.evaluate(async () => { const S = window.__s2, f = { k: 'stage-clear', idx: 3, next: 4, ms: 9000, gold: 300, tix: 1, clean: { pats: 3, gold: 100, stones: 0 } }, a0 = S.opt.autoNext; S.opt.autoNext = true; S.showResult(f); await new Promise((r) => setTimeout(r, 200)); const band = document.querySelector('#tc .sband small')?.textContent || '';
        S.opt.autoNext = false; S.showResult(f); await new Promise((r) => setTimeout(r, 200)); const t = document.querySelector('#res .rclean')?.textContent || ''; document.getElementById('rout')?.click(); S.opt.autoNext = a0; return { t, band }; });
      ok(/무상처/.test(rc.t) && /3번/.test(rc.t) && /\+100/.test(rc.t) && /무상처 \+100/.test(rc.band), `v647 ${VW} 무상처 — 띠에는 짧게(v826 자동 진행) · 결과 창(자동 진행 끔)에는 한 줄`, JSON.stringify(rc));
      ok(errs.length === 0, `v647 ${VW} 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p648')) {
    console.log('— v648 누르는 동안 다시 그리기 미루기 · 응원');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      // 장착 칸 — 가방에 더 좋은 모자 · 모자 칸을 누른 채 창 다시 그리기가 와도 같은 단추 · 떼면 비교가 뜬다
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; const G = g.S.gear; G.bag.push({ uid: 9.7e8, slot: 'hat', g: 6, up: 1, subs: [{ k: 'crit', v: 60 }], rr: 0, lock: false }); window.__s2.openKey('gear:0'); });
      await page.waitForSelector('#wb .eqcell:has(img[alt="모자"])');
      const bb = await (await page.$('#wb .eqcell:has(img[alt="모자"])')).boundingBox();
      await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await page.mouse.down();
      const k1 = await page.evaluate(() => { const el = document.querySelector('#wb .eqcell:has(img[alt="모자"])'); window.__hc = el; window.__s2.paintWinNow(); const st = window.__s2.winPressState(); return { same: document.querySelector('#wb .eqcell:has(img[alt="모자"])') === window.__hc, pend: st.pend, press: st.press > 0 }; });
      await page.mouse.up(); await page.waitForTimeout(300);
      const k2 = await page.evaluate(() => ({ cmp: !!document.querySelector('#wb .gr-cmp'), pend: window.__s2.winPressState().pend, press: window.__s2.winPressState().press }));
      ok(k1.same && k1.pend && k1.press && k2.cmp && !k2.pend && !k2.press, `v648 ${VW} 누르는 동안 창 다시 그리기는 미룸 — 같은 단추 · 떼면 비교가 뜨고 미룬 것도 그림`, JSON.stringify({ k1, k2 }));
      // 아무 것도 안 누를 때는 바로 그린다
      const k3 = await page.evaluate(() => { const el = document.querySelector('#wb .eqcell'); window.__s2.paintWinNow(); return document.querySelector('#wb .eqcell') !== el; });
      ok(k3, `v648 ${VW} 누르지 않을 때는 바로 다시 그린다`);
      await page.click('#panel-close'); await page.waitForTimeout(200);
      // 응원 — 문파원 둘 · 받은 응원 하나(서버 흉내)
      await page.evaluate(() => { const S = window.__s2, net = S.net, g = S.g; g.S.guildId = 'K7Q2MX'; g.S.nick = '나'; net.uid = 'me'; Object.defineProperty(net, 'online', { get: () => true, configurable: true });
        S.guildState.g = { id: 'K7Q2MX', name: '청운검문', members: { me: '나', u2: '매화검', u3: '청운' }, memberIds: ['me', 'u2', 'u3'] };
        const day = Math.floor((Date.now() + 9 * 3600e3) / 86400e3);
        net.lastHelp = { cheer: { day: null, by: { u2: { to: 'me', n: '매화검' } } } }; window.__cheerCalls = [];
        net.gcheer = async (gid, to, nick, d) => { window.__cheerCalls.push(to); net.lastHelp.cheer.by.me = { to, n: nick }; return true; }; });
      await page.evaluate(() => { const S = window.__s2, d = (() => { const C = S.g.cheerSt(); return C.day; })(); S.net.lastHelp.cheer.day = d; S.cheerRead(); S.paintTg(true); S.togPop(); });
      await page.waitForSelector('#modal:not(.hidden) .tgp-ch');
      const c1 = await page.evaluate(() => ({ inc: document.querySelector('#modal .tgp-in span')?.textContent, mem: [...document.querySelectorAll('#modal .tgp-c')].map((b) => b.textContent), dot: document.getElementById('tg').classList.contains('dot') }));
      ok(c1.inc === '매화검' && c1.mem.join() === '매화검,청운' && c1.dot, `v648 ${VW} 함께 창 — 받은 응원 · 응원할 문파원(나는 빼고) · 칩 점`, JSON.stringify(c1));
      const t0 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'] || 0);
      await page.click('#modal .tgp-in .btn'); await page.waitForTimeout(300);
      await page.click('#modal .tgp-c:text-is("청운")'); await page.waitForTimeout(400);
      const c2 = await page.evaluate(() => ({ t: window.__s2.g.S.wallet['ticket:gear'] || 0, calls: window.__cheerCalls, sent: window.__s2.g.cheerSt().sent, got: window.__s2.g.cheerSt().got, note: document.querySelector('#modal .tgp-ch')?.textContent || '', inc: !!document.querySelector('#modal .tgp-in') }));
      ok(c2.t >= t0 + 2 && c2.calls.join() === 'u3' && c2.sent === 'u3' && c2.got.join() === 'u2' && /청운.*응원했어요/.test(c2.note) && !c2.inc, `v648 ${VW} 받기 · 응원 보내기 — 뽑기권 · 하루 한 번(보낸 뒤엔 누구에게 보냈는지)`, JSON.stringify(c2));
      await page.screenshot({ path: path.join(OUT, `s2-cheer-${VW}.png`) });
      await page.click('#modal .btn:has-text("확인")').catch(() => {}); await page.waitForTimeout(200);
      const trv = await page.evaluate(async () => { const g = window.__s2.g; g.S.hero.lv = 150; g.S.hero.tr = 12; g.S.hero.exp = 0; g.dirtyStats = true; await new Promise((r) => setTimeout(r, 700)); const el = document.getElementById('me-lv'), box = document.getElementById('me').getBoundingClientRect(), r = el.getBoundingClientRect(); return { t: el.textContent, over: r.right > box.right + 1 || el.scrollWidth > el.clientWidth + 1, xp: document.getElementById('hb-xp-txt').textContent }; });
      ok(/^Lv\.150 초월 12$/.test(trv.t) && !trv.over && /^0\.00%$/.test(trv.xp), `v648 ${VW} 초월 — 「Lv.150 초월 12」 · 상자 안 · 경험치 줄은 다음 초월까지`, JSON.stringify(trv));
      await page.screenshot({ path: path.join(OUT, `s2-tr-${VW}.png`) });
      ok(errs.length === 0, `v648 ${VW} 콘솔 오류 없음`, errs.slice(0, 3).join(' | '));
      await page.evaluate(() => window.__s2.freeze?.());
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p649')) {
    console.log('— v649 초월 강화 · 함께 상태');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      // 칸 강화 격자 — Lv 149 +20은 「초월 강화는 Lv 150부터」 · Lv 150은 「초월 +21」
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; for (const s of Object.values(g.S.gear.slots)) s.enh = 20; g.S.hero.lv = 149; g.S.wallet['item:stone'] = 5000; g.S.wallet.gold = 1e10; g.dirtyStats = true; window.__s2.openKey('gear:2'); });
      await page.waitForSelector('#wb .en-card');
      const e1 = await page.$$eval('#wb .en-card .en-nx', (xs) => xs.map((x) => x.textContent).join('|'));
      const a1 = await page.$eval('#wb .en-all', (r) => ({ t: r.textContent, off: r.querySelector('.btn').disabled }));
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 150; g.dirtyStats = true; window.__s2.paintWinNow(); });
      await page.waitForTimeout(200);
      const e2 = await page.$$eval('#wb .en-card .en-nx', (xs) => xs.map((x) => x.textContent).join('|'));
      const a2 = await page.$eval('#wb .en-all', (r) => ({ t: r.textContent, off: r.querySelector('.btn').disabled }));
      ok(/초월 강화는 Lv 150부터/.test(e1) && !/초월 \+21/.test(e1) && /초월 \+21/.test(e2) && /강화석 300/.test(e2), `v649 ${VW} 칸 강화 — Lv 150부터 초월 강화 +21(강화석 300)`, e2.slice(0, 120));
      ok(/모든 칸 \+20 — 초월 강화\(\+21~\+30\)는 Lv 150부터/.test(a1.t) && a1.off && /다음: .* \+20/.test(a2.t) && !a2.off, `v649 ${VW} 모두 강화 — Lv 149 모든 칸 +20이면 끝(단추 꺼짐) · Lv 150이면 다음 초월 강화`, JSON.stringify({ a1, a2 }).slice(0, 200));
      await page.click('#panel-close'); await page.waitForTimeout(200);
      // 설정 「함께 상태」 — 문파 없으면 없음 · 있으면 마지막 알림 · 함께 · 응원
      await page.evaluate(() => window.__s2.openKey('mission:3')); await page.waitForTimeout(300);
      const n0 = await page.$$eval('#wb .row', (xs) => xs.filter((x) => /함께 상태/.test(x.textContent)).length);
      await page.evaluate(() => { const S = window.__s2, net = S.net, g = S.g; g.S.guildId = 'K7Q2MX'; g.S.nick = '나'; net.uid = 'me'; Object.defineProperty(net, 'online', { get: () => true, configurable: true });
        net.gseen = async () => [{ n: '매화검', at: Date.now() }]; S.paintWinNow(); });
      await page.waitForTimeout(200);
      const t1 = await page.$$eval('#wb .row', (xs) => (xs.find((x) => /함께 상태/.test(x.textContent)) || {}).textContent || '');
      await page.click('#wb .row:has-text("함께 상태") .btn'); await page.waitForTimeout(600);
      const t2 = await page.$$eval('#wb .row', (xs) => (xs.find((x) => /함께 상태/.test(x.textContent)) || {}).textContent || '');
      ok(n0 === 0 && /함께 상태/.test(t1) && /마지막 알림 방금/.test(t2) && /함께 매화검/.test(t2) && /응원 보냄 0 · 받음 0\/3/.test(t2), `v649 ${VW} 설정 함께 상태 — 지금 알리기 → 마지막 알림 · 함께 · 응원`, `${n0} ${t1.slice(0, 60)} / ${t2.slice(0, 100)}`);
      ok(!errs.length, `v649 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p650')) {
    console.log('— v650 층마다 레벨이 정해진 탑');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.hero.lv = 60; g.S.tower = { best: 94, ms: [10, 20, 30, 40, 50, 60, 70, 80, 90] }; g.dirtyStats = true; window.__s2.openKey('content:1'); });
      await page.waitForSelector('#wb .tw-tower .tw-fl');
      const t = await page.evaluate(() => ({ up: [...document.querySelectorAll('#wb .tw-fl.tw-next small, #wb .tw-fl.tw-up small')].map((x) => x.textContent).join('|'),
        side: [...document.querySelectorAll('#wb .tw-side .row')].map((r) => r.textContent).join('|'), bon: document.querySelector('#wb .tw-bon')?.textContent || '' }));
      ok(/^Lv 95 · 적 4\|Lv 96 · 적 4/.test(t.up.split('|').reverse().join('|')) && /95층Lv 95 적 넷을 60초 안에 모두 · 이기면 한 층 위로 · 내 레벨보다 높아요/.test(t.side) && /100층.*상자\(6층 남음\)/.test(t.bon), `v650 ${VW} 탑 — 위층마다 몹 레벨 · 다음 층 「Lv 95 적」 · 다음 상자까지 남은 층`, JSON.stringify(t).slice(0, 260));
      ok(!errs.length, `v650 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p651')) {
    console.log('— v651 복구 주문서 줄(모두 복구 · 강화석으로)');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear; g.stage().auto = false; Object.assign(G.slots.weapon, { broken: 18, star: 0 }); g.S.wallet['item:restore'] = 9; g.dirtyStats = true; window.__s2.openKey('gear:2'); });
      await page.waitForSelector('#wb .row.en-rst');
      const row = () => page.$eval('#wb .row.en-rst', (r) => ({ t: r.querySelector('.desc')?.textContent || '', btns: [...r.querySelectorAll('.btn')].map((b) => b.textContent + (b.disabled ? '(꺼짐)' : '')).join(',') }));
      const r0 = await row();
      await page.click('#wb .row.en-rst .btn:has-text("모두 복구")'); await page.waitForTimeout(300);
      const r1 = await row(), st1 = await page.evaluate(() => ({ star: window.__s2.g.S.gear.slots.weapon.star, br: window.__s2.g.S.gear.slots.weapon.broken, n: window.__s2.g.S.wallet['item:restore'] }));
      const s0 = await page.evaluate(() => window.__s2.g.S.wallet['item:stone'] || 0);
      await page.click('#wb .row.en-rst .btn:has-text("강화석으로")'); await page.waitForTimeout(300);
      const r2 = await row(), st2 = await page.evaluate(() => ({ n: window.__s2.g.S.wallet['item:restore'], stone: window.__s2.g.S.wallet['item:stone'] || 0 }));
      ok(/가진 9장 · 파괴된 칸 1개/.test(r0.t) && r0.btns === '모두 복구,강화석으로' && st1.star === 15 && !st1.br && st1.n === 8 && !/모두 복구/.test(r1.btns) && /지금 3장 → 120/.test(r1.t)
        && st2.n === 5 && st2.stone - s0 === 120 && r2.btns === '강화석으로(꺼짐)', `v651 ${VW} 복구 주문서 줄 — 모두 복구(★18 → 15) · 남는 3장 → 강화석 120 · 5장은 남김`, JSON.stringify({ r0, r1, r2, st1, st2: { ...st2, d: st2.stone - s0 } }).slice(0, 300));
      ok(!errs.length, `v651 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p652')) {
    console.log('— v652 성혼 ★20 주문서 보호 · 수집 마지막 몇 개');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear; g.stage().auto = false; g.S.hero.lv = 120; G.eq.weapon = G.eq.weapon || { uid: 9.71e8, slot: 'weapon', g: 3, up: 0, subs: [], rr: 0, lock: false }; Object.assign(G.slots.weapon, { star: 20, broken: 0, pity: 0 }); g.S.wallet.gold = 1e12; g.S.wallet['item:restore'] = 3; g.dirtyStats = true; window.__s2.openKey('gear:2'); });
      await page.waitForSelector('#wb .en-card[data-slot="weapon"] .btn'); await page.click('#wb .en-card[data-slot="weapon"] .btn');
      await page.waitForSelector('#modal:not(.hidden) #ep-scroll', { state: 'attached' });
      const e0 = await page.evaluate(() => ({ chk: document.getElementById('ep-scroll').checked, need: [...document.querySelectorAll('#modal .need-r')].map((r) => r.dataset.gqmat).join(','), lab: document.querySelector('#modal label.prot')?.textContent || '' }));
      await page.click('#ep-s1'); await page.waitForTimeout(300);
      const e1 = await page.evaluate(() => ({ n: window.__s2.g.S.wallet['item:restore'], star: window.__s2.g.S.gear.slots.weapon.star, br: window.__s2.g.S.gear.slots.weapon.broken }));
      ok(e0.chk && /item:restore/.test(e0.need) && /복구 주문서로 보호/.test(e0.lab) && e1.n === 2 && e1.star >= 20 && !e1.br, `v652 ${VW} ★20 성혼 — 주문서 보호가 켜져 있고 한 장 쓰고 떨어지거나 깨지지 않음`, JSON.stringify({ e0, e1 }).slice(0, 240));
      await page.keyboard.press('Escape').catch(() => {}); await page.evaluate(() => { const m = document.getElementById('modal'); if (!m.classList.contains('hidden')) document.querySelector('#modal #ep-close')?.click(); }); await page.waitForTimeout(400);
      // 수집 — 남은 것이 많으면 「6개 이하가 되면」 · 마지막 몇 개면 「마지막 몇 개」
      await page.evaluate(() => { const S = window.__s2; S.g.S.colls.weapon.own = {}; S.openKey('grow:0'); });
      await page.waitForSelector('#wb .cg-new'); const c0 = await page.$eval('#wb .cg-new', (e) => e.textContent);
      await page.evaluate(() => { const S = window.__s2, C = S.g.S.colls.weapon; for (let k = 0; k < 16; k++) C.own[k] = { n: 1, awk: 0, lv: 1 }; S.paintWinNow(); });
      await page.waitForTimeout(200); const c1 = await page.$eval('#wb .cg-new', (e) => e.textContent);
      ok(/6개 이하가 되면/.test(c0) && /마지막 몇 개/.test(c1), `v652 ${VW} 수집 뽑기 — 마지막 몇 개 안내`, `${c0} / ${c1}`);
      ok(!errs.length, `v652 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p653')) {
    console.log('— v653 성혼 필드 · 만렙 뒤 할 일');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.addInitScript(() => { window.__s2sum = 1; });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      for (let k = 0; k < 6; k++) { if (await page.isVisible('#modal:not(.hidden)')) { const x = await page.$('#modal .btn'); if (x) await x.click().catch(() => {}); await page.waitForTimeout(250); } }
      // 수련동 칸 아래 성혼 필드 — 별 합 190 · Lv 140이면 Ⅳ(×1.5) · 단계표 여섯 · 입장 → 필드 안
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.S.hero.lv = 140; for (const x of Object.values(g.S.gear.slots)) x.star = 19; g.dirtyStats = true; window.__s2.openKey('content:0'); });
      await page.waitForSelector('#wb .dg-fld');
      const f0 = await page.evaluate(() => ({ nm: document.querySelector('#wb .dg-fld .name')?.textContent, chips: document.querySelector('#wb .dg-fld .dg-chips')?.textContent, tiers: document.querySelectorAll('#wb .dg-ftb span').length, on: document.querySelector('#wb .dg-ftb span.on b')?.textContent, btns: [...document.querySelectorAll('#wb .dg-fld .dg-acts .btn')].map((b) => b.textContent + (b.disabled ? '(꺼짐)' : '')).join(',') }));
      await page.click('#wb .dg-fld .dg-acts .btn:has-text("입장")'); await page.waitForTimeout(400);
      const f1 = await page.evaluate(() => ({ dg: window.__s2.g.dg?.type || null, title: window.__s2.g.dg?.title || '', tix: window.__s2.g.fieldNow().tix }));
      await page.evaluate(() => window.__s2.g.leaveDungeon()); await page.waitForTimeout(300);
      ok(f0.nm === '성혼 필드 Ⅳ' && /경험치 ×1.5/.test(f0.chips) && /입장권 6\/6/.test(f0.chips) && f0.tiers === 6 && f0.on === 'Ⅳ' && f0.btns === '입장' && f1.dg === 'field' && f1.title === '성혼 필드 Ⅳ' && f1.tix === 5, `v653 ${VW} 성혼 필드 — Ⅳ · ×1.5 · 단계표 여섯 · 입장하면 필드(입장권 한 장)`, JSON.stringify({ f0, f1 }).slice(0, 260));
      await page.evaluate(() => { if (!document.getElementById('modal').classList.contains('hidden')) document.querySelector('#modal .btn')?.click(); document.getElementById('res')?.classList.remove('open'); });
      await page.evaluate(() => document.getElementById('panel-close')?.click()); await page.waitForTimeout(300);
      // 만렙 — 한 번 뜨는 창(두 번은 안 뜸) · 오늘 창 맨 위 「만렙 뒤 할 일」 여섯 줄 · 가기
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 150; delete g.S.egSeen; g.dirtyStats = true; document.getElementById('res')?.classList.remove('open'); window.__s2.egTick(); });
      await page.waitForTimeout(400);
      const p0 = await page.evaluate(() => ({ title: document.querySelector('#modal:not(.hidden) h2')?.textContent || '', rows: document.querySelectorAll('#modal .eg-r').length, seen: window.__s2.g.S.egSeen }));
      await page.click('#modal .btn:has-text("나중에")'); await page.waitForTimeout(250);
      await page.evaluate(() => window.__s2.egTick()); await page.waitForTimeout(250);
      const again = await page.evaluate(() => !document.getElementById('modal').classList.contains('hidden'));
      await page.evaluate(() => window.__s2.openKey('today:0')); await page.waitForSelector('#wb .row.eg-row');
      const t0 = await page.evaluate(() => [...document.querySelectorAll('#wb .row.eg-row .name')].map((e) => e.textContent).join(','));
      await page.click('#wb .row.eg-row:has-text("무한 탑") .btn'); await page.waitForTimeout(400);
      const tw = await page.evaluate(() => !!document.querySelector('#wb .tw-tower'));
      ok(/만렙/.test(p0.title) && p0.rows === 8 && p0.seen === 1 && !again && t0 === '초월,초월 강화,새 사냥터,성혼,경지 · 강호행,무한 탑,성혼 필드,수집' && tw, `v653 ${VW} 만렙 뒤 할 일 — 한 번 뜨는 창 · 오늘 창 여덟 줄(v657 새 사냥터 · v664 경지) · 가기(무한 탑)`, JSON.stringify({ p0, again, t0, tw }).slice(0, 260));
      ok(!errs.length, `v653 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p654')) {
    console.log('— v654 탑 500층 · 필드 Ⅴ 복구 주문서');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.S.hero.lv = 150; for (const x of Object.values(g.S.gear.slots)) x.star = 22; g.dirtyStats = true; window.__s2.openKey('content:0'); });
      await page.waitForSelector('#wb .dg-fld');
      const f0 = await page.evaluate(() => ({ nm: document.querySelector('#wb .dg-fld .name')?.textContent, desc: document.querySelector('#wb .dg-fld .desc')?.textContent || '', tb: document.querySelector('#wb .dg-ftb p')?.textContent || '' }));
      await page.evaluate(() => { const g = window.__s2.g; g.S.tower = { best: 500, ms: [] }; window.__s2.openKey('content:1'); });
      await page.waitForSelector('#wb .tw-tower');
      const t0 = await page.evaluate(() => ({ big: document.querySelector('#wb .tw-now b')?.textContent, btns: [...document.querySelectorAll('#wb .tw-side .btn')].map((b) => b.textContent).join(','), mist: !!document.querySelector('#wb .tw-mist') }));
      ok(f0.nm === '성혼 필드 Ⅴ' && /세 번에 복구 주문서 1장/.test(f0.desc) && /Ⅲ부터 3번에 복구 주문서 1장/.test(f0.tb) && /^500층$/.test(t0.big) && !/도전/.test(t0.btns) && !t0.mist, `v654 ${VW} 필드 Ⅴ 주문서 안내 · 탑 500층이면 도전 없음`, JSON.stringify({ f0, t0 }).slice(0, 240));
      // ★17 — 주문서가 있으면 주문서 보호(은자 파괴 방지 없음) · 없으면 은자 파괴 방지
      const st17 = async (n) => { await page.evaluate((n) => { const g = window.__s2.g, G = g.S.gear; document.getElementById('ep-close')?.click(); document.getElementById('panel-close')?.click();
        G.eq.weapon = G.eq.weapon || { uid: 9.72e8, slot: 'weapon', g: 3, up: 0, subs: [], rr: 0, lock: false }; Object.assign(G.slots.weapon, { star: 17, broken: 0, pity: 0 }); g.S.wallet.gold = 1e12; g.S.wallet['item:restore'] = n; g.dirtyStats = true; window.__s2.openKey('gear:2'); }, n);
        await page.waitForSelector('#wb .en-card[data-slot="weapon"] .btn'); await page.click('#wb .en-card[data-slot="weapon"] .btn'); await page.waitForSelector('#modal:not(.hidden) .enh2');
        return page.evaluate(() => ({ sc: !!document.getElementById('ep-scroll'), pr: !!document.getElementById('ep-prot'), need: [...document.querySelectorAll('#modal .need-r')].map((r) => r.dataset.gqmat).join(',') })); };
      const a3 = await st17(3); await page.evaluate(() => document.getElementById('ep-close')?.click()); await page.waitForSelector('#modal', { state: 'hidden' }); const a0 = await st17(0);
      ok(a3.sc && !a3.pr && /item:restore/.test(a3.need) && !a0.sc && a0.pr && !/item:restore/.test(a0.need), `v654 ${VW} ★17 — 주문서가 있으면 주문서 보호 · 없으면 은자 파괴 방지`, JSON.stringify({ a3, a0 }));
      await page.evaluate(() => document.querySelector('#modal #ep-close')?.click());
      ok(!errs.length, `v654 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p655')) {
    console.log('— v655 16~20장(151~200칸)');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      // 165칸 — 들판 위 장 이름 · 몹 레벨 · 지도 장 카드 20장(17장이 지금) · 그림이 뜬다
      await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); g.S.egSeen = 1; g.S.hero.lv = 150; T.auto = false; T.top = 168; T.idx = 165; T.kills = 0; g.dirtyStats = true; });
      await page.waitForTimeout(1200);
      const f = await page.evaluate(() => ({ chap: document.getElementById('chap')?.textContent, lv: window.__s2.g.ensureFight().mobs.map((m) => m.lv) }));
      await page.evaluate(() => window.__s2.openKey('content:3')); await page.waitForSelector('#wb .mp-strip .mp-ch.cur'); await page.waitForTimeout(300);
      const m = await page.evaluate(() => ({ ch: document.querySelectorAll('#wb .mp-ch').length, lock: document.querySelectorAll('#wb .mp-ch.lock').length, cur: document.querySelector('#wb .mp-ch.cur')?.dataset.ch,
        txt: document.getElementById('wb').textContent, boss: document.querySelector('#wb .mp-n.boss img')?.getAttribute('src') }));
      for (const c of await page.$$('#wb .mp-ch')) await c.scrollIntoViewIfNeeded();
      const im = await page.waitForFunction(() => { const a = [...document.querySelectorAll('#wb .mp-strip img, #wb .mp-n img')]; return a.length && a.every((i) => i.complete && i.naturalWidth > 0) ? a.length : 0; }, null, { timeout: 15000 }).then((h) => h.jsonValue()).catch(() => 0);
      ok(/^17\. 귀문관/.test(f.chap) && f.lv.length && f.lv.every((v) => v === 165) && m.ch === 21 && m.lock === 4 && m.cur === '17' && /16장부터 몹이 칸마다 더 세다/.test(m.txt) && m.boss === 'art/s2/chb/chb17.webp' && im === 42,
        `v655 ${VW} 165칸 — 17장 귀문관 · 몹 Lv 165 · 장 카드 21(잠김 4 · 끝없는 길 카드까지) · 그림 42`, JSON.stringify({ f, m: { ...m, txt: m.txt.slice(0, 80) }, im }));
      ok(!errs.length, `v655 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p656')) {
    console.log('— v656 상점 복구 주문서');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      const card = () => page.evaluate(() => { const r = document.querySelector('#wb .sh-card[data-id="restore"]'); return r && { lock: r.classList.contains('sh-lock'), desc: r.querySelector('.desc')?.textContent || '', btn: r.querySelector('.btn')?.textContent, dis: !!r.querySelector('.btn')?.disabled, wide: document.getElementById('panel-body').scrollWidth - document.getElementById('panel-body').clientWidth }; });
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.wallet.gold = 1e12; window.__s2.openKey('shop:0'); });
      await page.waitForSelector('#wb .sh-card[data-id="restore"]'); const a = await card();
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 150; g.S.egSeen = 1; window.__s2.openKey('shop:0'); });
      await page.waitForFunction(() => !document.querySelector('#wb .sh-card[data-id="restore"]')?.classList.contains('sh-lock')); const b2 = await card();
      const n0 = await page.evaluate(() => window.__s2.g.S.wallet['item:restore'] || 0);
      await page.click('#wb .sh-card[data-id="restore"] .btn'); await page.waitForTimeout(300);
      const n1 = await page.evaluate(() => window.__s2.g.S.wallet['item:restore'] || 0), c = await card();
      ok(a.lock && /Lv 150부터/.test(a.desc) && a.dis && !b2.lock && /은자/.test(b2.desc) && !b2.dis && n1 === n0 + 1 && /다 샀어요/.test(c.desc) && a.wide <= 1 && b2.wide <= 1,
        `v656 ${VW} 상점 복구 주문서 — Lv 149 잠김 · 150 사기 → 1장 · 품절`, JSON.stringify({ a, b2, c, n0, n1 }));
      ok(!errs.length, `v656 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p657')) {
    console.log('— v657 만렙 뒤 할 일 — 새 사냥터');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); g.S.egSeen = 1; g.S.hero.lv = 150; T.auto = false; T.top = 173; g.S.chb = { 16: 1 }; g.S.wallet.gold = 1e12; window.__s2.openKey('today:0'); });
      await page.waitForSelector('#wb .row.eg-row');
      const r = await page.evaluate(() => { const d = (n) => [...document.querySelectorAll('#wb .row.eg-row')].find((e) => e.querySelector('.name')?.textContent === n)?.querySelector('.desc')?.textContent || ''; return { deep: d('새 사냥터'), star: d('성혼') }; });
      await page.click('#wb .row.eg-row:has-text("성혼") .btn'); await page.waitForTimeout(400);
      const shop = await page.evaluate(() => !!document.querySelector('#wb .sh-card[data-id="restore"]'));
      await page.evaluate(() => window.__s2.openKey('today:0')); await page.waitForSelector('#wb .row.eg-row');
      await page.click('#wb .row.eg-row:has-text("새 사냥터") .btn'); await page.waitForTimeout(400);
      const map = await page.evaluate(() => !!document.querySelector('#wb .mp-strip'));
      ok(/^23\/50칸\(151~200\)/.test(r.deep) && /두목 1\/5/.test(r.deep) && /상점에 오늘 1장/.test(r.star) && shop && map, `v657 ${VW} 만렙 뒤 할 일 — 새 사냥터 23/50 · 두목 1/5 · 성혼 → 상점`, JSON.stringify({ r, shop, map }));
      ok(!errs.length, `v657 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p658')) {
    console.log('— v658 성혼 ★30 · v659 성공까지 10번');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.S.hero.lv = 150; g.dirtyStats = true; });
      // ★n 무기 강화 창 → 성혼 머리글
      const head = async (n) => { await page.evaluate((n) => { const g = window.__s2.g, G = g.S.gear; document.getElementById('ep-close')?.click();
        G.eq.weapon = G.eq.weapon || { uid: 9.72e8, slot: 'weapon', g: 3, up: 0, subs: [], rr: 0, lock: false }; Object.assign(G.slots.weapon, { star: n, broken: 0, pity: 0 }); g.S.wallet.gold = 1e12; g.S.wallet['item:restore'] = 3; g.dirtyStats = true; window.__s2.openKey('gear:2'); }, n);
        await page.waitForSelector('#wb .en-card[data-slot="weapon"] .btn'); await page.click('#wb .en-card[data-slot="weapon"] .btn'); await page.waitForSelector('#modal:not(.hidden) .enh2');
        const r = await page.evaluate(() => ({ h: [...document.querySelectorAll('#modal .en-sh h3')].find((e) => /성혼/.test(e.textContent))?.textContent || '', sc: !!document.getElementById('ep-scroll'), sw: document.getElementById('modal').scrollWidth - document.getElementById('modal').clientWidth }));
        await page.evaluate(() => document.getElementById('ep-close')?.click()); await page.waitForSelector('#modal', { state: 'hidden' }); return r; };
      const a = await head(27), z = await head(30);
      // v659 「성공까지 10번」 — 주문서가 있으면 보이고 누르면 여러 번(성공하면 멈춤)
      await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear; Object.assign(G.slots.weapon, { star: 26, broken: 0, pity: 0 }); g.S.wallet['item:restore'] = 12; window.__s2.openKey('gear:2'); });
      await page.waitForSelector('#wb .en-card[data-slot="weapon"] .btn'); await page.click('#wb .en-card[data-slot="weapon"] .btn'); await page.waitForSelector('#modal:not(.hidden) #ep-s10');
      const s10a = await page.evaluate(() => ({ dis: document.getElementById('ep-s10').disabled, t: document.getElementById('ep-s10').textContent }));
      await page.click('#ep-s10'); await page.waitForTimeout(2500);
      const s10b = await page.evaluate(() => { const g = window.__s2.g; return { star: g.S.gear.slots.weapon.star, rst: g.S.wallet['item:restore'], toast: document.getElementById('toast').textContent }; });
      ok(!s10a.dis && s10a.t === '최대 10번' && s10b.star >= 26 && s10b.star <= 27 && s10b.rst < 12 && s10b.rst >= 2 && /번째에 성공|번 실패 · 보호로 그대로/.test(s10b.toast), `v659 ${VW} 「최대 10번」 — 주문서로 성공까지 · 알림`, JSON.stringify({ s10a, s10b }));
      await page.evaluate(() => document.getElementById('ep-close')?.click()); await page.waitForSelector('#modal', { state: 'hidden' });
      ok(/★27 → ★28 · 성공 15%/.test(a.h) && a.sc && /끝/.test(z.h) && !z.sc && a.sw <= 1, `v658 ${VW} ★27 → ★28 성공 15%(주문서 보호) · ★30은 끝`, JSON.stringify({ a, z }));
      ok(!errs.length, `v658 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p661' || x === 'p662')) {
    console.log('— v661 업적 「사냥터 닿기」 · v662 초월 · 탑');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.stage().top = 160; g.achSync(); window.__s2.openKey('ach:0'); });
    await page.waitForTimeout(600);
    const r = await page.evaluate(() => { const c = [...document.querySelectorAll('#wb .card')].find((e) => /사냥 · 두목/.test(e.querySelector('h3')?.textContent || ''));
      const row = c && [...c.querySelectorAll('.ms-row')].find((e) => /사냥터 \d+칸 닿기/.test(e.textContent));
      const c2 = [...document.querySelectorAll('#wb .card')].find((e) => /^성장/.test(e.querySelector('h3')?.textContent || '')), rows2 = c2 ? [...c2.querySelectorAll('.ms-row')].map((e) => e.querySelector('.name')?.textContent || '') : [];
      return { card: !!c, row: row ? row.querySelector('.name')?.textContent || row.textContent.slice(0, 40) : '', can: !!row && row.classList.contains('ms-can'), rest: [...document.querySelectorAll('#wb .card h3')].some((h) => /그 밖/.test(h.textContent)),
        tr: rows2.find((t) => /초월 \d+번/.test(t)) || '', tw: rows2.find((t) => /무한의 탑 \d+층/.test(t)) || '', jr: rows2.find((t) => /강호행 \d+단계/.test(t)) || '' }; });
    ok(/초월 1번/.test(r.tr) && /무한의 탑 100층/.test(r.tw) && /강호행 20단계/.test(r.jr), 'v662 「성장」에 「초월 1번」 · 「무한의 탑 100층」 · v666 「강호행 20단계」', JSON.stringify([r.tr, r.tw, r.jr]));
    ok(r.card && /사냥터 50칸 닿기/.test(r.row) && r.can && !r.rest, 'v661 「사냥 · 두목」에 「사냥터 50칸 닿기」 — 160칸이면 바로 받기 · 「그 밖」 없음', JSON.stringify(r));
    ok(!errs.length, 'v661 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p663')) {
    console.log('— v663 초월 강화 +30');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.S.hero.lv = 150; g.dirtyStats = true; });
    const head = async (n) => { await page.evaluate((n) => { const g = window.__s2.g, G = g.S.gear;
        G.eq.weapon = G.eq.weapon || { uid: 9.73e8, slot: 'weapon', g: 3, up: 0, subs: [], rr: 0, lock: false }; G.slots.weapon.enh = n; g.S.wallet.gold = 1e12; g.S.wallet['item:stone'] = 5000; g.dirtyStats = true; window.__s2.openKey('gear:2'); }, n);
      await page.waitForSelector('#wb .en-card[data-slot="weapon"] .btn'); await page.click('#wb .en-card[data-slot="weapon"] .btn'); await page.waitForSelector('#modal:not(.hidden) .enh2');
      const r = await page.evaluate(() => { const sec = document.querySelector('#modal .enh2 section'); return { h: sec?.querySelector('h3')?.textContent || '', t: sec?.textContent || '', dis: !!document.getElementById('ep-e1')?.disabled }; });
      await page.evaluate(() => document.getElementById('ep-close')?.click()); await page.waitForSelector('#modal', { state: 'hidden' }); return r; };
    const a = await head(25), z = await head(30);
    ok(/초월 강화/.test(a.h) && /\+25 → \+26 · 성공 50%/.test(a.h) && /800/.test(a.t) && !a.dis, 'v663 +25 → +26 · 성공 50% · 강화석 800', a.h);
    ok(/끝/.test(z.h) && /강화를 끝까지 했어요/.test(z.t) && z.dis, 'v663 +30은 끝', z.h);
    ok(!errs.length, 'v663 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p664')) {
    console.log('— v664 경지 150');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      const view = async (lv) => { await page.evaluate((lv) => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.S.realm.lv = lv; g.S.wallet.gold = 1e13; g.dirtyStats = true; window.__s2.openKey('grow:3'); }, lv);
        await page.waitForTimeout(500);
        return page.evaluate(() => { const ms = [...document.querySelectorAll('#wb .rl-mk b')].map((b) => b.textContent), box = document.querySelector('#wb .rl-ms')?.getBoundingClientRect(), last = document.querySelector('#wb .rl-mk:last-child')?.getBoundingClientRect();
          return { ms: ms.join(), em: document.querySelector('#wb .rl-core em')?.textContent || '', btn: document.querySelector('#wb .rl-up')?.disabled, fit: !!box && !!last && last.right <= box.right + 1 }; }); };
      const a = await view(40), b2 = await view(105), z = await view(150);
      ok(a.ms === '10,20,30,40,50,60,70,80,90,100' && /\/ 150/.test(a.em) && a.fit, `v664 ${VW} 경지 40 — 눈금 10~100 · / 150`, JSON.stringify(a));
      ok(b2.ms === '110,120,130,140,150' && b2.btn === false && b2.fit, `v664 ${VW} 경지 105 — 눈금 110~150 · 올리기 열림`, JSON.stringify(b2));
      await page.evaluate(() => { const g = window.__s2.g; g.S.realm.lv = 105; window.__s2.openKey('grow:3'); }); await page.waitForTimeout(300);
      await page.evaluate(() => document.querySelector('#wb .rl-up')?.click()); await page.waitForTimeout(300);
      const up = await page.evaluate(() => window.__s2.g.S.realm.lv);
      ok(up === 106 && /끝/.test(z.em) && z.btn === true, `v664 ${VW} 105 → 106 · 150은 끝`, JSON.stringify({ up, z }));
      ok(!errs.length, `v664 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p665')) {
    console.log('— v665 강호행 100단계');
    const ctx = await b.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    const view = async (n) => { await page.evaluate((n) => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; Object.assign(g.S.journey, { step: n, cleared: n }); g.S.wallet.gold = 1e12; window.__s2.openKey('grow:4'); }, n);
      await page.waitForTimeout(500);
      return page.evaluate(() => { const fb = [...document.querySelectorAll('#wb .row')].find((r) => /단계 두목/.test(r.querySelector('.name')?.textContent || ''))?.querySelector('.btn');
        return { lv: document.querySelector('#wb .rl-blv')?.textContent || '', img: (document.querySelector('#wb .rl-boss img')?.getAttribute('src') || '').split('/').pop(), open: document.querySelector('#wb .rl-open')?.textContent || '', nodes: [...document.querySelectorAll('#wb .rl-node b')].map((b) => b.textContent).join(), fight: fb ? fb.disabled : null }; }); };
    const a = await view(75), z = await view(100);
    ok(a.lv === 'Lv 165' && a.img === 'chb16.webp' && /\d/.test(a.open) && a.nodes.split(',').includes('76') && a.fight === false, 'v665 75단계 — 다음 두목 Lv 165 · 16장 두목 그림 · 열기 값 · 도전 열림', JSON.stringify(a));
    ok(/끝까지 열었어요/.test(z.open) && z.lv === '끝' && z.nodes.split(',').at(-1) === '100' && z.fight === true, 'v665 100단계 — 끝까지 · 두목 「끝」 · 도전 잠김', JSON.stringify(z));
    ok(!errs.length, 'v665 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p668')) {
    console.log('— v668 사냥터 끝에서도 무인은 화면 가운데쯤');
    for (const [VW, VH] of [[667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(800);
      const at = async (boss, end) => { await page.evaluate(([boss, end]) => { const g = window.__s2.g; if (boss && !g.bossFight) { g.stage().kills = 99; g.challenge(); } g.setAuto(false);
          const F = boss ? g.bossFight : g.fight, H = F.hero, x = end ? F.def.map.w - 50 : 50; H.x = x; H.px = x; H.y = 0; H.plat = -1; if (!boss) F.mobs.length = 0; }, [boss, end]);
        await page.waitForTimeout(1500); return +(await page.evaluate(() => window.__s2.heroScr())).toFixed(2); };
      const r = [await at(false, true), await at(false, false), await at(true, true), await at(true, false)];
      ok(r.every((v) => v >= 0.35 && v <= 0.65), `v668 ${VW} 사냥터 · 두목 자리 양 끝에서 무인 화면 가로 35~65%(왼쪽 아래 카드 · 오른쪽 아래 무공 단추 뒤로 숨지 않음)`, JSON.stringify(r));
      ok(!errs.length, `v668 ${VW} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p673')) {
    console.log('— v673 자동 성장 재도전 안내');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    const ag = () => page.evaluate(() => [...document.querySelectorAll('#wb .row')].find((r) => (r.querySelector('.name')?.textContent || '') === '자동 성장')?.querySelector('.desc, .val, small')?.textContent ?? [...document.querySelectorAll('#wb .row')].find((r) => /^자동 성장/.test(r.textContent))?.textContent ?? null);
    const tw = async (on, fp) => { await page.evaluate(([on, fp]) => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; window.__s2.opt.autoGrow = on; g.S.tower = { best: 40, ms: [], ...(fp ? { failPw: fp } : {}) }; window.__s2.openKey('content:1'); }, [on, fp]); await page.waitForSelector('#wb .tw-tower'); await page.waitForTimeout(200); return ag(); };
    const off = await tw(false, 0), idle = await tw(true, 0), hi = await tw(true, 1e15), lo = await tw(true, 1);
    ok(off === null && /열 층까지/.test(idle || '') && /졌을 때 전투력/.test(hi || '') && /넘으면 다시 도전/.test(hi || '') && /다시 도전해요/.test(lo || ''), 'v673 탑 — 자동 성장을 켜면 안내 · 진 뒤에는 다시 도전할 전투력 · 이미 넘었으면 다음 때', JSON.stringify({ off, idle, hi, lo }));
    await page.evaluate(() => { const g = window.__s2.g; g.S.journey.failPw = 1e15; window.__s2.openKey('grow:4'); }); await page.waitForTimeout(400);
    const j = await ag();
    ok(/졌을 때 전투력/.test(j || ''), 'v673 강호행 — 같은 안내', String(j));
    await page.evaluate(() => { window.__s2.opt.autoGrow = false; });
    ok(!errs.length, 'v673 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p674')) {
    console.log('— v674 자동 성장 합 — 탑 · 강호행 · 성혼 · 수련');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    let txt = '';
    for (let k = 0; k < 6 && !/탑 \d+층/.test(txt); k++) {
      await page.evaluate((k) => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); window.__s2.opt.autoGrow = true; if (!k) { g.S.tower = { best: 0, ms: [] }; window.__s2.saverStart(); window.__s2.saverAge(5 * 60000); } window.__s2.agTest(); }, k);
      await page.waitForTimeout(1600);
      txt = await page.evaluate(() => document.querySelector('#saver span')?.textContent || '');
    }
    ok(/자동 성장 — /.test(txt) && /탑 \d+층/.test(txt), 'v674 절전 화면 — 자동 성장이 오른 탑 층수도 보인다(절전을 켠 뒤로)', txt.slice(0, 200));
    await page.evaluate(() => { window.__s2.opt.autoGrow = false; window.__s2.saverOff?.(); });
    ok(!errs.length, 'v674 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p677')) {
    console.log('— v677 경지 — 사냥 몇 시간 몫');
    const ctx = await b.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    const view = async (gold, lv) => { await page.evaluate(([gold, lv]) => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.S.realm.lv = lv; g.S.wallet.gold = gold; window.__s2.openKey('grow:3'); }, [gold, lv]); await page.waitForTimeout(300);
      return page.evaluate(() => { const h = document.querySelector('#wb .rl-have'), box = document.querySelector('#wb .rl-side')?.getBoundingClientRect(), hb = h?.getBoundingClientRect(); return { t: h?.textContent || '', fit: !!box && !!hb && hb.right <= box.right + 1 }; }); };
    const a = await view(0, 5), b2 = await view(0, 120), z = await view(1e15, 5);
    ok(/사냥 약 \d+(분|시간|일) 몫 더/.test(a.t) && /사냥 약 \d+(시간|일) 몫 더/.test(b2.t) && !/사냥/.test(z.t) && a.fit && b2.fit, 'v677 경지 — 모자란 은자를 사냥 시간으로 · 다 모이면 안 보임 · 넘침 없음', JSON.stringify({ a, b2, z }));
    ok(!errs.length, 'v677 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p678')) {
    console.log('— v678 모자란 은자 — 사냥 몇 분 몫 · 재료 이름 한 줄');
    const ctx = await b.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.S.wallet.gold = 10; g.S.wallet['item:stone'] = 0; g.S.gear.slots.weapon.enh = 12; g.S.gear.bag.push({ uid: 777, slot: 'weapon', g: 3, up: 0, subs: [], rr: 0, lock: false }); g.equipBest('auto'); window.__s2.openKey('gear:2'); });
    await page.waitForSelector('#panel-body .subtabs'); if (!(await page.isVisible('#wb .en-card:not(.empty) > .btn'))) await page.click('#panel-body .subtabs button:text-is("강화·성혼")');
    await page.waitForSelector('#wb .en-card:not(.empty) > .btn'); await page.evaluate(() => document.querySelector('#wb .en-card:not(.empty) > .btn').click());
    await page.waitForSelector('#modal:not(.hidden) .need-r');
    const r = await page.evaluate(() => [...document.querySelectorAll('#modal .need-r')].map((x) => { const sp = x.querySelector(':scope > span'); return { k: x.dataset.gqmat, hunt: x.querySelector('.need-hunt')?.textContent || '', one: sp.getBoundingClientRect().height < 22, over: x.scrollWidth - x.clientWidth }; }));
    const gold = r.filter((x) => x.k === 'gold'), stone = r.find((x) => x.k === 'item:stone');
    ok(gold.length >= 1 && gold.every((x) => /^사냥 약 \d+분$/.test(x.hunt)) && stone && !stone.hunt && r.every((x) => x.one && x.over <= 1), 'v678 강화 창 — 은자만 「사냥 약 n분」 · 재료 이름 한 줄 · 넘침 없음', JSON.stringify(r));
    ok(!errs.length, 'v678 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p679')) {
    console.log('— v679 누르는 동안 미룬 창 그리기 — 클릭이 안 와도 풀림');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    const key = () => page.evaluate(() => document.getElementById('panel-body').dataset.key);
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; window.__s2.openKey('gear:0'); });
    // 1) 누르다 스크롤로 바뀜(pointercancel) — 바로 풀림
    await page.evaluate(() => { const P = document.getElementById('panel'); P.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); window.__s2.openKey('gear:3'); });
    const k0 = await key(), p0 = await page.evaluate(() => window.__s2.winPressState().pend);
    await page.evaluate(() => document.getElementById('panel').dispatchEvent(new PointerEvent('pointercancel', { bubbles: true }))); await page.waitForTimeout(100);
    const k1 = await key();
    ok(k0 === 'bag:0' && p0 && k1 === 'bag:3', 'v679 누르는 중엔 미루고 · 스크롤로 바뀌면 바로 그림', JSON.stringify({ k0, p0, k1 }));
    // 2) 아무 일도 안 옴(손가락을 창 밖에서 뗌 등) — 1.5초 뒤 스스로
    await page.evaluate(() => { const P = document.getElementById('panel'); P.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); window.__s2.openKey('gear:1'); });
    const k2 = await key(); await page.waitForTimeout(1800); const k3 = await key();
    ok(k2 === 'bag:3' && k3 === 'bag:1', 'v679 클릭이 안 와도 1.5초 뒤 스스로 다시 그림', JSON.stringify({ k2, k3 }));
    ok(!errs.length, 'v679 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p680')) {
    console.log('— v680 돌아옴 카드 — 자동 성장 켜기');
    const one = async (VW, VH, pre) => {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate((pre) => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); g.S.hero.lv = pre.lv; if (pre.asked) localStorage.setItem('ifu-s2-agAsk', String(pre.asked)); window.__s2.retTest(3 * 3600e3); }, pre);
      await page.waitForSelector('#modal:not(.hidden) .ret'); await page.waitForTimeout(900);
      const r = await page.evaluate(() => { const sh = document.querySelector('#modal .sheet'), bs = [...sh.querySelectorAll('.btn-row .btn')].map((x) => x.getBoundingClientRect()); return { ask: !!document.querySelector('#ret-agon'), fit: sh.scrollHeight <= sh.clientHeight + 1 && bs.every((q) => q.bottom <= innerHeight) }; });
      if (r.ask) { await page.click('#ret-agon'); await page.waitForTimeout(200); Object.assign(r, await page.evaluate(() => ({ on: window.__s2.opt.autoGrow, gone: !document.querySelector('#ret-agon'), open: !document.getElementById('modal').classList.contains('hidden'), n: localStorage.getItem('ifu-s2-agAsk') }))); }
      r.errs = errs.length; await ctx.close(); return r;
    };
    const low = await one(667, 375, { lv: 5 }), ten = await one(667, 375, { lv: 10 }), a = await one(667, 375, { lv: 30 }), a2 = await one(844, 390, { lv: 30 }), a3 = await one(740, 360, { lv: 30 }), a4 = await one(568, 320, { lv: 30 }), capped = await one(667, 375, { lv: 30, asked: 3 });
    ok(!low.ask && ten.ask && ten.fit && a.ask && a.fit && a.on && a.gone && a.open && a.n === '1' && a2.ask && a2.fit && a3.ask && a3.fit && a4.ask && a4.fit && !capped.ask, 'v680 Lv 10부터(v744) 「켜기」 · 누르면 켜지고 카드는 그대로 · 세 번 뒤엔 안 물음 · 넘침 없음(667 · 844 · 740 · 568)', JSON.stringify({ low, a, a2, a3, a4, capped }));
    ok(!low.errs && !a.errs && !a2.errs && !capped.errs, 'v680 오류 없음');
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p681')) {
    console.log('— v681 만렙 뒤 할 일 — 탑 n/500 · 경지 사냥 몇 시간');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    const rows = async (best, gold) => { await page.evaluate(([best, gold]) => { const g = window.__s2.g; g.stage().auto = false; g.S.egSeen = 1; g.S.hero.lv = 150; g.S.realm.lv = 90; g.S.wallet.gold = gold; g.S.tower = { best, ms: [] }; g.dirtyStats = true; window.__s2.openKey('today:0'); }, [best, gold]);
      await page.waitForSelector('#wb .row.eg-row'); await page.waitForTimeout(200);
      return page.evaluate(() => Object.fromEntries([...document.querySelectorAll('#wb .row.eg-row')].map((r) => [r.querySelector('.name').textContent, r.querySelector('.desc')?.textContent || '']))); };
    const a = await rows(40, 0), z = await rows(500, 1e15);
    ok(/^40\/500층/.test(a['무한 탑']) && /^500층 끝/.test(z['무한 탑']) && /사냥 약 \d+(분|시간|일)/.test(a['경지 · 강호행']) && !/사냥/.test(z['경지 · 강호행']), 'v681 탑 n/500 · 끝 · 경지 모자라면 사냥 시간', JSON.stringify({ a: [a['무한 탑'], a['경지 · 강호행']], z: [z['무한 탑'], z['경지 · 강호행']] }));
    ok(!errs.length, 'v681 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p682')) {
    console.log('— v682 자동 성장 — 쌓인 재화 쓰기 스위치');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    await ctx.addInitScript(() => { try { if (!localStorage.getItem('ifu.s2.opt')) localStorage.setItem('ifu.s2.opt', JSON.stringify({ autoGrow: true })); } catch {} });
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.wallet['ticket:time'] = 5; });
    await page.evaluate(() => window.__s2.openKey('mission:3'));
    const row = '#wb .row:has-text("쌓인 재화 쓰기")'; await page.waitForSelector(row);
    const t0 = await page.textContent(`${row} .btn`); await page.click(`${row} .btn`); await page.waitForFunction((r) => [...document.querySelectorAll('#wb .row')].find((x) => x.textContent.includes('쌓인 재화 쓰기'))?.querySelector('.btn')?.textContent === '켜짐', row);
    const o = await page.evaluate(() => JSON.parse(localStorage.getItem('ifu.s2.opt')).agSpend);
    ok(t0 === '꺼짐' && o === true, 'v682 처음엔 꺼짐 · 누르면 켜지고 저장', `${t0} · ${o}`);
    ok(!errs.length, 'v682 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p683')) {
    console.log('— v683 놀고 있는 재화 알림점 · 심법 알아서 굴리기');
    for (const [W, H] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); const errs = [];
      page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
      await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      const set = (o) => page.evaluate((o) => { const g = window.__s2.g; g.stage().auto = false; g.S.realm.lv = 30; g.S.exped.run = null; g.S.wallet['ticket:exped'] = 0; Object.assign(g.S.wallet, o); g.dirtyStats = true; }, o);
      const dot = (sub) => page.evaluate((t) => (t.includes(':') ? window.__s2.dots()[t] === 'gold' : [...document.querySelectorAll('#panel-body .seg.wide button')].find((x) => x.textContent === t)?.classList.contains('dot-on')), sub);   // v815 '열쇠:n'이면 그 묶음의 금빛(합친 칸은 칸 점에 다른 묶음 몫이 섞인다)
      const see = async (key, sub) => { await page.evaluate((k) => window.__s2.openKey(k), key); await page.waitForTimeout(300); return dot(sub); };
      await set({ 'item:heart': 0, 'ticket:time': 9, 'coin:fame': 0 });
      const off = [await see('hero:0', '경지'), await see('content:0', '원정'), await see('mail:0', 'shop:1')];
      await set({ 'item:heart': 40, 'ticket:time': 25, 'coin:fame': 500 });
      const on = [await see('hero:0', '경지'), await see('content:0', '원정'), await see('mail:0', 'shop:1')];
      for (const k of ['content:2', 'shop:1']) { await page.evaluate((k) => window.__s2.openKey(k), k); await page.waitForTimeout(300); }
      const seen = [await see('content:0', '원정'), await see('mail:0', 'shop:1')];
      ok(!off.some(Boolean) && on.every(Boolean) && !seen.some(Boolean), `v683 ${W} 알림점 — 없으면 꺼짐 · 있으면 경지 · 원정 · 교환소에 · 보면 꺼짐`, JSON.stringify({ off, on, seen }));
      await page.evaluate(() => window.__s2.openKey('grow:3')); await page.click('#wb .row:has-text("알아서 굴리기") .btn');
      await page.click('#modal .btn:has-text("굴리기")'); await page.waitForFunction(() => window.__s2.g.S.wallet['item:heart'] < 1);
      const r = await page.evaluate(() => ({ L: window.__s2.g.S.realm.heart.lines.filter(Boolean).length, dis: [...document.querySelectorAll('#wb .row')].find((x) => x.textContent.includes('알아서 굴리기'))?.querySelector('.btn').disabled, wide: document.querySelector('#wb').scrollWidth > document.querySelector('#wb').clientWidth + 1 }));
      ok(r.L > 0 && r.dis && !r.wide, `v683 ${W} 알아서 굴리기 — 구슬 다 씀 · 심법 줄이 생김 · 단추 잠김 · 안 넘침`, JSON.stringify(r));
      ok(!errs.length, `v683 ${W} 오류 없음`, errs.join(' | ').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p684')) {
    console.log('— v684 저절로 뜨는 창이 열린 창을 덮지 않는다 · 안 받은 방치 보상');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(); const errs = [];
    page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_FAILED/.test(m.text())) errs.push(m.text()); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]');
    await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
    const H2 = () => page.evaluate(() => (document.querySelector('#modal').classList.contains('hidden') ? '' : document.querySelector('#modal h2')?.textContent || ''));
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.attend(); g.S.realm.lv = 30; g.S.wallet['item:heart'] = 5; window.__s2.openKey('grow:3'); });
    await page.click('#wb .row:has-text("알아서 굴리기") .btn'); await page.waitForSelector('#modal:not(.hidden)');
    await page.evaluate(() => window.__s2.retTest(2 * 3600e3)); await page.waitForTimeout(700);
    const t1 = await H2(); await page.click('#modal .btn:has-text("그만")');
    await page.waitForSelector('#modal:not(.hidden) .ret'); const t2 = await H2();
    ok(t1 === '알아서 굴리기' && t2 === '돌아오셨군요', 'v684 열린 창은 그대로 · 닫으면 돌아옴 카드', `${t1} → ${t2}`);
    const g0 = await page.evaluate(() => { const g = window.__s2.g; return { pend: g.S.offline.pending.gold, w: g.S.wallet.gold }; });
    await page.evaluate(() => window.__s2.retTest(3 * 3600e3)); await page.waitForSelector('#modal:not(.hidden) .ret');
    const g1 = await page.evaluate(() => { const g = window.__s2.g; return { w: g.S.wallet.gold, ms: g.S.offline.pending.ms, t: document.querySelector('#modal .ret-t b').textContent }; });
    ok(g1.w >= g0.w + g0.pend && g1.t === '3:00', 'v684 카드를 연 채 또 비우면 앞 몫은 받고 새 카드(3:00)', JSON.stringify({ g0, g1 }));
    await page.click('#modal .btn:has-text("받기")'); await page.waitForTimeout(900);
    ok(await H2() === '' && await page.evaluate(() => !window.__s2.g.S.offline.pending), 'v684 받으면 끝 — 묵은 카드가 다시 안 뜸', await H2());
    ok(!errs.length, 'v684 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p685')) {
    console.log('— v685 새로 시작 · 두 창 · 읽지 못한 저장 · 저장 실패 알림');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const errs = [], open = async () => { const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message)); await p.goto(BASE, { waitUntil: 'domcontentloaded' }); return p; };
    const job = async (p) => { await p.waitForSelector('#modal:not(.hidden) .jobcard'); await p.click('#modal .jobcard[data-job="sword"]'); await p.waitForSelector('#modal', { state: 'hidden' }); };
    const A = await open(); await job(A);
    await A.evaluate(() => { const g = window.__s2.g; g.attend(); g.S.hero.lv = 33; window.__s2.save(); });
    const B = await open(); await B.waitForFunction(() => window.__s2?.g);
    await A.waitForFunction(() => /다른 창에서/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''));
    await B.evaluate(() => { window.__s2.g.S.hero.lv = 44; window.__s2.save(); }); await A.evaluate(() => window.__s2.save());
    await A.waitForTimeout(400); await A.mouse.click(4, 4); await A.waitForTimeout(200);
    const two = await A.evaluate(() => ({ lv: JSON.parse(localStorage.getItem('ifu.s2.save')).body.hero.lv, m: !document.querySelector('#modal').classList.contains('hidden') }));
    ok(two.lv === 44 && two.m, 'v685 두 창 — 먼저 창은 멈추고 나중 창의 진행을 덮지 않는다', JSON.stringify(two));
    await Promise.all([A.waitForNavigation(), A.click('#modal .btn:has-text("이 창에서")')]); await A.waitForFunction(() => window.__s2?.g);
    await B.waitForFunction(() => /다른 창에서/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''));
    ok(await A.evaluate(() => window.__s2.g.S.hero.lv) === 44, 'v685 「이 창에서 이어 하기」 — 이어받고 저쪽이 멈춤'); await B.close();
    await A.evaluate(() => { document.querySelector('#modal:not(.hidden) .btn')?.click(); const o = Storage.prototype.setItem; window.__set = o; Storage.prototype.setItem = function (k, v) { if (k === 'ifu.s2.save') throw new DOMException('full', 'QuotaExceededError'); return o.call(this, k, v); }; window.__s2.save(); });
    ok(await A.evaluate(() => /저장하지 못했어요/.test(document.querySelector('#toast').textContent)), 'v685 저장이 안 되면 알린다'); await A.evaluate(() => { Storage.prototype.setItem = window.__set; });
    await A.evaluate(() => window.__s2.openKey('mission:3')); await A.click('#wb .row:has-text("새로 시작") .btn');
    await Promise.all([A.waitForNavigation(), A.click('#modal .btn:has-text("예")')]); await A.waitForSelector('#modal:not(.hidden) .jobcard');
    ok(await A.evaluate(() => !window.__s2.g && !localStorage.getItem('ifu.s2.save')), 'v685 「새로 시작 → 예」 — 정말 처음부터(무인 고르기)');
    await A.evaluate(() => localStorage.setItem('ifu.s2.save', '{"v":1,"body":{"he')); await A.reload(); await job(A);
    await A.evaluate(() => window.__s2.openKey('mission:3')); await A.waitForSelector('#wb .row:has-text("읽지 못한 저장")');
    ok(await A.evaluate(() => localStorage.getItem('ifu.s2.save.bad') === '{"v":1,"body":{"he' && !!window.__s2.g), 'v685 읽지 못한 저장 — 따로 남기고 새로 시작');
    ok(!errs.length, 'v685 오류 없음', errs.join(' | ').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p686')) {
    console.log('— v686 남는 원정권 바꾸기');
    for (const [W, H] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const see = async (n) => { await page.evaluate((n) => { const g = window.__s2.g; g.stage().auto = false; g.S.exped.run = null; g.S.wallet['ticket:exped'] = n; g.S.wallet['ticket:time'] = 0; window.__s2.openKey('content:2'); }, n); await page.waitForSelector('#wb .dg-ttcard'); return page.$('#wb .row:has-text("남는 원정권 바꾸기")'); };
      const no = await see(4), yes = await see(25);
      if (yes) await page.click('#wb .row:has-text("남는 원정권 바꾸기") .btn');
      const r = await page.evaluate(() => { const w = window.__s2.g.S.wallet, el = document.querySelector('#wb'); return { x: w['ticket:exped'], t: w['ticket:time'], wide: el.scrollWidth > el.clientWidth + 1 }; });
      ok(!no && yes && r.x === 5 && r.t === 10 && !r.wide, `v686 ${W} 적으면 줄 없음 · 25장 → 시간 티켓 10장`, JSON.stringify(r)); ok(!errs.length, `v686 ${W} 오류 없음`, errs.join('|'));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p687')) {
    console.log('— v687 그리다 실패해도 사냥 · 저장은 계속');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(1500);
    const n0 = errs.length;
    // 그리기만 1초쯤 망가뜨린다 → 처치 수는 늘고 저장도 된다
    await page.evaluate(() => { const P = CanvasRenderingContext2D.prototype; window.__di = P.drawImage; P.drawImage = () => { throw new Error('v687 시험'); }; window.__k0 = window.__s2.g.S.kills || 0; localStorage.removeItem('ifu.s2.save'); });
    const alive = await page.waitForFunction(() => window.__s2.frErr.n > 5 && (window.__s2.g.S.kills || 0) > window.__k0 && !!localStorage.getItem('ifu.s2.save'), null, { timeout: 25000 }).then(() => true, () => false);
    const mid = await page.evaluate(() => window.__s2.frErr.n);
    ok(alive, 'v687 그리기가 계속 실패해도 처치가 늘고 저장된다', `실패 ${mid}번`);
    ok(errs.length > n0 && errs.slice(n0).every((m) => /v687 시험/.test(m)) && errs.length - n0 <= 4, 'v687 오류는 숨기지 않고 알린다(같은 것은 1분에 한 번)', `${errs.length - n0}번`);
    await page.evaluate(() => { CanvasRenderingContext2D.prototype.drawImage = window.__di; }); await page.waitForTimeout(300);
    const a = await page.evaluate(() => window.__s2.frErr.n); await page.waitForTimeout(700); const z = await page.evaluate(() => ({ n: window.__s2.frErr.n, run: window.__s2.frErr.run }));
    ok(a === z.n && z.run === 0, 'v687 나아지면 다시 그린다', JSON.stringify(z));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p688')) {
    console.log('— v688 새 판 알림');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    let ver = 1; await ctx.route(/\/sw\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: `const CACHE = 'ifu-v${ver}';` }));
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    await page.evaluate(() => { window.__s2.g.stage().auto = false; window.__s2.g.S.hero.lv = 21; });
    await page.evaluate(() => window.__s2.updCheck(true)); await page.waitForTimeout(400);
    const same = await page.isVisible('#modal .sheet'); ver = 99999;
    await page.evaluate(() => { window.__s2.openKey('hero:0'); return window.__s2.updCheck(true); }); await page.waitForTimeout(400);
    const busy = await page.isVisible('#modal .sheet'); await page.click('#panel-close');
    await page.waitForSelector('#modal:not(.hidden) .btn:has-text("지금 받기")', { timeout: 15000 });
    ok(!same && !busy, 'v688 같은 판이면 조용 · 창이 열려 있으면 기다렸다가 묻는다', `${same} ${busy}`);
    await page.click('#modal .btn:has-text("나중에")'); await page.evaluate(() => window.__s2.updCheck(true)); await page.waitForTimeout(600);
    const again = await page.isVisible('#modal .sheet'); await page.evaluate(() => window.__s2.openKey('mission:3'));
    const row = await page.$('#wb .row:has-text("새 판이 나왔어요") .btn');
    ok(!again && row, 'v688 나중에 → 또 묻지 않고 설정에 줄');
    if (row) { await Promise.all([page.waitForNavigation({ timeout: 15000 }), row.click()]); await page.waitForFunction(() => window.__s2?.g); }
    ok(await page.evaluate(() => window.__s2.g.S.hero.lv) === 21, 'v688 받으면 다시 열리고 진행은 그대로'); ok(!errs.length, 'v688 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p689')) {
    console.log('— v689 보이는 채로 잠들었다 깨면 방치 보상');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.attend(); }); await page.waitForTimeout(500);
    await page.evaluate(() => window.__s2.sleepTest(30000)); await page.waitForTimeout(500);
    const short = await page.isVisible('#modal .ret');
    await page.evaluate(() => window.__s2.sleepTest(4 * 3600e3)); await page.waitForSelector('#modal:not(.hidden) .ret', { timeout: 8000 }).catch(() => {});
    const t = await page.evaluate(() => document.querySelector('#modal .ret-t b')?.textContent);
    ok(!short && t === '4:00', 'v689 30초는 조용 · 4시간이면 돌아옴 카드', `${short} ${t}`); ok(!errs.length, 'v689 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p690')) {
    console.log('— v690 잘리고 가리던 글자');
    for (const [W, H] of [[844, 390], [740, 360], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage();
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(async () => { const g = window.__s2.g, GR = await import(new URL('js/s2/gear/gear.js', location.href).href); g.stage().auto = false; g.addExp(5e7); g.stage().top = 200; const it = GR.makeGear(g.rng, 'ring', 5); g.S.gear.slots.ring.enh = 28; g.S.gear.slots.ring.star = 26; (g.S.gearNew ??= {}).ring = { g: 5, fg: -1 }; g.S.gear.bag.push(it); GR.equip(g.S.gear, it.uid); g.dirtyStats = true; window.__s2.openKey('rec:0'); });
      await page.waitForTimeout(300);
      const cut = await page.evaluate(() => [...document.querySelectorAll('#wb .rc-t b')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent));
      await page.evaluate(() => { window.__s2.g.S.gearNew = { ring: { g: 5, fg: -1 } }; window.__s2.openKey('gear:0'); }); await page.waitForTimeout(400);
      const nw = await page.evaluate(() => { const c = document.querySelector('#wb .eqcell:has(.gq-new)'); if (!c) return null; const a = c.querySelector('.gq-new').getBoundingClientRect(), e = c.querySelector('.en').getBoundingClientRect(); return { hit: a.right > e.left + 0.5 && a.bottom > e.top, a: a.right, e: e.left, en: c.querySelector('.en').textContent }; });
      ok(!cut.length, `v690 ${W} 기록 칸 값이 잘리지 않는다`, cut.join()); ok(nw && !nw.hit && nw.en === '+28', `v690 ${W} NEW가 강화 수치를 가리지 않는다`, JSON.stringify(nw));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p691')) {
    console.log('— v691 도감 알림점 · 길잡이 순서 · 주간 보상 칩');
    for (const [W, H] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: W, height: H }, serviceWorkers: 'block' });
      await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(async () => { const { weekKey } = await import(new URL('js/s2/game.js', location.href).href), g = window.__s2.g; g.stage().auto = false; g.addExp(5e7); g.pvpWeekReward(); g.S.pvp.lastWk = weekKey(Date.now()) - 7; g.S.pvp.lastBest = 5616; g.S.pvp.lastGot = null; g.S.raid = { star: { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3 }, best: {} }; for (const id of ['g1', 'g2', 'g3']) g.S.q.guide[id] = { p: 1, done: true, got: true }; window.__s2.openKey('content:3'); });
      await page.waitForTimeout(400); const dot = () => page.evaluate(() => window.__s2.dots()['dex:0'] === 'red' && !![...document.querySelectorAll('#panel-body .seg.wide button')].find((x) => x.textContent === '도감')?.classList.contains('dot-on'));   // v818 「도감」 칸 = 두목 도감 · 요괴록
      const d0 = await dot(); await page.evaluate(() => { const g = window.__s2.g; while (g.claimDex()); window.__s2.openKey('content:3'); }); await page.waitForTimeout(400); const d1 = await dot();
      ok(d0 && !d1, `v691 ${W} 도감 보상이 있으면 점 · 받으면 꺼짐`, `${d0} ${d1}`);
      await page.evaluate(() => window.__s2.openKey('mission:0')); await page.waitForSelector('#wb .quest-row');
      const q = await page.evaluate(() => { const L = [...document.querySelectorAll('#wb .quest-row')]; return { first: L[0].classList.contains('now'), lastDone: L.at(-1).classList.contains('ms-done'), n: L.length }; });
      ok(q.first && q.lastDone, `v691 ${W} 길잡이 — 지금 할 것이 맨 위 · 끝낸 것은 아래`, JSON.stringify(q));
      await page.evaluate(() => window.__s2.openKey('rank:0')); await page.waitForSelector('#wb .rk-wk .rk-chip');
      const c = await page.evaluate(() => [...document.querySelectorAll('#wb .rk-wk')].map((r) => { const a = r.querySelector('.rk-chip').getBoundingClientRect(), z = r.querySelector('.btn').getBoundingClientRect(); return +(z.left - a.right).toFixed(1); }));
      ok(c.every((x) => x >= 0), `v691 ${W} 주간 보상 칩이 단추에 가리지 않는다`, c.join()); ok(!errs.length, `v691 ${W} 오류 없음`, errs.join('|').slice(0, 200));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p692')) {
    console.log('— v692 통신이 끊겨도 문파에 남는다');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => {
      const S = window.__s2, net = S.net, g = S.g, P = Object.getPrototypeOf(net), Z = (ms) => new Promise((f) => setTimeout(f, ms)), out = {};
      for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k !== 'constructor' && typeof d.value === 'function') net[k] = async () => null; }
      const mk = (id) => ({ id, name: id, owner: 'me', memberIds: ['me'], members: { me: g.S.nick }, exp: 0, checkins: {} });
      net.guildProfiles = async () => []; net.guildList = async () => []; net.guildInfoGet = async () => ({}); net.guildChatWatch = net.worldChatWatch = () => () => {}; net.top = net.guildTop = async () => ({ rows: [], me: 0 }); net.wbTotal = async () => ({});
      net.status = 'online'; net.uid = 'me';
      const idle = async () => { for (let i = 0; i < 100 && (S.guildState.busy || S.guildState.again); i++) await Z(30); };
      await idle(); g.setGuild('AAAAAA'); net.guildGet = async () => { throw new Error('offline'); }; S.guildLoad(true); await idle(); out.err = g.S.guildId;
      net.guildGet = async (id) => { await Z(150); return mk(id); }; S.guildLoad(true); g.setGuild('BBBBBB'); S.guildLoad(true); await idle(); out.sw = g.S.guildId; out.got = S.guildState.g?.id;
      net.guildGet = async () => null; S.guildLoad(true); await idle(); out.gone = g.S.guildId;
      return out;
    });
    ok(r.err === 'AAAAAA', 'v692 문파를 못 불러와도(통신 오류) 문파에서 나가지 않는다', JSON.stringify(r));
    ok(r.sw === 'BBBBBB' && r.got === 'BBBBBB', 'v692 불러오는 사이 문파가 바뀌면 새 문파로 다시 불러온다'); ok(r.gone === null, 'v692 정말 사라진 문파면 나온다'); ok(!errs.length, 'v692 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p693')) {
    console.log('— v693 서버 진행을 읽기 전에는 덮지 않는다');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => {
      const S = window.__s2, net = S.net, g = S.g, P = Object.getPrototypeOf(net), Z = (ms) => new Promise((f) => setTimeout(f, ms)), out = {}; let n = 0;
      for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k !== 'constructor' && typeof d.value === 'function') net[k] = async () => null; }
      net.push = async () => { n++; return Date.now(); }; net.top = net.guildTop = async () => ({ rows: [], me: 0 }); net.lastPush = 0; net.status = 'online'; net.uid = 'me';
      net.fetch = async () => { throw new Error('unavailable'); }; await S.cloudT.check(); await S.cloudT.push(true); await Z(50); out.fail = n; out.ok0 = S.cloudT.ok();
      let go; net.fetch = () => new Promise((f) => { go = f; }); const c = S.cloudT.check(); await S.cloudT.push(false); await S.cloudT.push(true); out.wait = n;
      go({ at: Date.now() + 9e6, lv: 99, data: g.save() }); await c; await Z(100); await S.cloudT.push(true); out.newer = n; out.ask = document.getElementById('modal').textContent.includes('서버에 더 새 진행');
      return out;
    });
    ok(r.fail === 0 && !r.ok0, 'v693 서버를 못 읽었으면 올리지 않는다', JSON.stringify(r)); ok(r.wait === 0, 'v693 읽는 중에도 올리지 않는다'); ok(r.newer === 0 && r.ask, 'v693 다시 읽어 더 새 진행이면 묻는다');
    await page.click('#modal .btn:has-text("이 기기 것 쓰기")'); await page.waitForTimeout(200);
    const e = await page.evaluate(async () => { const S = window.__s2; let n = 0; S.net.push = async () => { n++; return Date.now(); }; const x = await S.cloudT.push(true); return { x, n }; });
    const a = await page.evaluate(async () => { const S = window.__s2, net = S.net; let n = 0; net.push = async () => { n++; return Date.now(); }; net.fetch = async () => ({ at: Date.now(), lv: 1, data: S.g.save() }); net.onChange('account'); await S.cloudT.push(true); await new Promise((f) => setTimeout(f, 100)); const link = n === 1 && document.getElementById('modal').classList.contains('hidden'); n = 0; net.uid = 'me2'; net.fetch = async () => { throw new Error('unavailable'); }; net.onChange('account'); await S.cloudT.push(true); const n0 = n; net.fetch = async () => ({ at: Date.now() - 9e6, lv: 80, data: S.g.save() }); await new Promise((f) => setTimeout(f, 100)); await S.cloudT.check(); await new Promise((f) => setTimeout(f, 100)); return { link, n0, n, ask: !document.getElementById('modal').classList.contains('hidden') && document.getElementById('modal').textContent.includes('서버에 더 새 진행') }; });
    ok(a.link, 'v693 Google을 잇기만 하면(같은 계정) 헛물음 없이 그대로 올린다');
    ok(a.n0 === 0 && a.n === 0 && a.ask, 'v693 계정을 바꾼 뒤 그 계정 진행을 못 읽었으면 덮지 않고 묻는다', JSON.stringify(a));
    ok(e.x && e.n === 1, 'v693 고른 뒤에는 그대로 올린다', JSON.stringify(e)); ok(!errs.length, 'v693 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p694')) {
    console.log('— v694 못 올린 기록은 두었다가 다시');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const off = await page.evaluate(() => { const S = window.__s2; S.sendT.add({ k: 'wboss', v: 1000 }); return S.sendT.q().length; });
    await page.reload(); await page.waitForFunction(() => window.__s2?.g);
    const r = await page.evaluate(async () => {
      const S = window.__s2, net = S.net, g = S.g, P = Object.getPrototypeOf(net), T = S.sendT, sent = [], out = { kept: T.q().length };
      for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k !== 'constructor' && typeof d.value === 'function') net[k] = async () => null; }
      const Z = () => new Promise((f) => setTimeout(f, 60)); net.fetch = async () => { throw new Error('x'); }; net.status = 'online'; net.uid = 'me'; g.setGuild('AAAAAA');
      net.pushWboss = async () => { throw Object.assign(new Error('x'), { code: 'unavailable' }); }; await T.flush(); await Z(); out.fail = T.q().map((x) => x.n).join();
      net.pushWboss = async (wk, n, v) => { sent.push(v); return true; }; net.graidHit = async (gid, wk, n, v) => { sent.push(gid + v); return { week: wk, dmg: {}, names: {} }; };
      T.add({ k: 'graid', gid: 'AAAAAA', v: 77, lv: 30 }); await Z(); await T.flush(); await Z(); out.sent = sent.join(); out.left = T.q().length;
      T.put([{ k: 'wboss', v: 5, id: 'a', wk: '2020-01-06', n: 0 }, { k: 'graid', gid: 'ZZZZZZ', v: 6, id: 'b', wk: S.wkStr(Date.now()), n: 0 }, { k: 'wboss', v: 7, id: 'c', wk: S.wkStr(Date.now()), uid: 'other', n: 0 }]); await T.flush(); out.old = sent.length; out.oldLeft = T.q().length;
      net.pushWboss = async () => { throw Object.assign(new Error('x'), { code: 'permission-denied' }); }; T.gap(); T.add({ k: 'wboss', v: 9 }); await Z(); out.deny1 = T.q().length; for (let i = 0; i < 8; i++) await T.flush(); out.deny = T.q().length;
      sent.length = 0; net.pushWboss = async (wk, n, v) => { sent.push(v); return true; }; T.gap(); T.add({ k: 'wboss', v: 11 }); await Z(); T.add({ k: 'wboss', v: 12 }); await Z(); T.add({ k: 'graid', gid: 'AAAAAA', v: 78, lv: 30 }); await Z(); out.gap = `${sent.join()}|${T.q().map((x) => x.v).join()}`; T.gap(); await T.flush(); out.gap2 = `${sent.join()}|${T.q().length}`;
      return out;
    });
    ok(off === 1 && r.kept === 1, 'v694 오프라인으로 친 월드보스 점수가 새로고침 뒤에도 남는다', JSON.stringify(r)); ok(r.fail === '1', 'v694 못 올리면 버리지 않는다');
    ok(r.sent === '1000,AAAAAA77' && r.left === 0, 'v694 연결되면 한 번씩만 올린다'); ok(r.old === 2 && r.oldLeft === 0, 'v694 지난주 · 옛 문파 · 다른 계정 것은 올리지 않고 버린다'); ok(r.deny1 === 1 && r.deny === 0, 'v694 규칙이 막는 것은 여덟 번까지만'); ok(r.gap === '11,AAAAAA78|12' && r.gap2 === '11,AAAAAA78,12|0', 'v694 월드보스는 65초씩 띄워 올리고 문파 토벌은 기다리지 않는다', `${r.gap} → ${r.gap2}`); ok(!errs.length, 'v694 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p695')) {
    console.log('— v695 켜 둔 채 주가 바뀌면 서버 값도 새로');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => {
      const S = window.__s2, net = S.net, g = S.g, P = Object.getPrototypeOf(net), V = S.srvT, out = {}, Z = (ms = 80) => new Promise((f) => setTimeout(f, ms));
      for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k !== 'constructor' && typeof d.value === 'function') net[k] = async () => null; }
      const wk0 = S.wkStr(Date.now()), sums = { [wk0]: 9e9 }, asked = [];
      net.guildProfiles = async () => []; net.guildList = async () => []; net.guildInfoGet = async () => ({}); net.guildChatWatch = net.worldChatWatch = () => () => {}; net.guildTop = async () => ({ rows: [], me: 0 });
      net.guildGet = async (id) => ({ id, name: 'x', owner: 'me', memberIds: ['me'], members: { me: g.S.nick }, exp: 0, checkins: {} });
      net.graidGet = async (id, wk) => (wk === wk0 ? { week: wk, lv: 10, dmg: { me: 1e15 }, names: {} } : { week: wk, lv: 10, dmg: {}, names: {} }); net.gtrainSet = async (id, wk) => ({ week: wk, pts: { me: wk === wk0 ? 9999 : 0 }, names: {} });
      net.wbTotal = async (wk) => ({ sum: sums[wk] || 0, n: 1 }); let bad = true; net.top = async (m, wk) => { asked.push(wk); if (bad) throw new Error('x'); return { rows: [], me: 3 }; };
      net.fetch = async () => { throw new Error('x'); }; net.status = 'online'; net.uid = 'me'; g.setGuild('AAAAAA'); V.week(); S.guildLoad(true); V.comLoad(); await Z();
      V.re(); S.guildState.wbLast = undefined; V.lastLoad(); await Z(); out.fail = V.last() === undefined; bad = false; V.re(); V.lastLoad(); await Z(); out.me = V.last()?.me; out.sum = V.com()?.sum;
      net.wbTotal = async () => { throw new Error('x'); }; V.comLoad(); await Z(); out.keep = V.com()?.sum; net.wbTotal = async (wk) => ({ sum: sums[wk] || 0, n: 1 });
      out.raid0 = S.guildState.raid?.week === wk0; const D = Date.now; Date.now = () => D() + 7 * 864e5; asked.length = 0; V.week(); await Z(200); const wk1 = S.wkStr(Date.now());
      out.sum1 = V.com()?.sum; out.raid1 = S.guildState.raid?.week === wk1 && !Object.keys(S.guildState.raid.dmg).length; out.train1 = S.guildState.train?.pts.me; out.asked = asked.at(-1) === wk0; Date.now = D;
      return out;
    });
    ok(r.fail && r.me === 3, 'v695 지난주 순위를 못 읽으면 「치지 않음」으로 굳지 않고 다시 읽는다', JSON.stringify(r)); ok(r.sum === 9e9 && r.keep === 9e9, 'v695 합계를 못 읽어도 알던 값을 0으로 지우지 않는다');
    ok(r.raid0 && r.sum1 === 0 && r.raid1 && r.train1 === 0 && r.asked, 'v695 주가 바뀌면 공동 토벌 · 문파 토벌 · 수련 · 지난주 순위를 새로 받는다'); ok(!errs.length, 'v695 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p697')) {
    console.log('— v697 지도 왼쪽 끝 배경 · 얼굴 칸');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(2500);
    const r = await page.evaluate(async () => {
      const L = await import(new URL('js/s2/ui/look.js', location.href).href), c = document.createElement('canvas'); c.width = 740; c.height = 360; const x = c.getContext('2d', { willReadFrequently: true }), out = [];
      for (const cam of [-4000, -400, -1, 0, 900, 9000]) { x.fillStyle = '#ff00ff'; x.fillRect(0, 0, 740, 360); L.drawPaintedBack(x, 740, 360, 1, cam, 1, 0); const d = x.getImageData(0, 180, 740, 1).data; let n = 0; for (let i = 0; i < 740; i++) if (d[i * 4] > 240 && d[i * 4 + 1] < 15 && d[i * 4 + 2] > 240) n++; out.push(n); }
      return out;
    });
    ok(r.every((n) => n === 0), 'v697 지도 왼쪽 끝을 넘어도 배경이 비지 않는다(줄무늬 없음)', r.join());
    const f = await page.evaluate(() => { const c = document.getElementById('face'), d = c.getContext('2d').getImageData(0, 0, 104, 104).data; let sum = 0, cnt = 0; for (let y = 0; y < 104; y++) for (let k = 30; k < 80; k++) { const i = (y * 104 + k) * 4, R = d[i], G = d[i + 1], B = d[i + 2]; if (d[i + 3] > 250 && R > 190 && G > 120 && G < R - 15 && B > 70 && B < G - 10) { sum += y; cnt++; } } const top = cnt > 40 ? Math.round(sum / cnt) : -1; return { top, at: window.__s2.faceTop?.() }; });
    ok(f.top >= 22 && f.top <= 60, 'v697 새 무인의 얼굴(살색 가운데)이 칸 가운데에 온다', JSON.stringify(f)); await page.evaluate(() => { window.__s2.g.stage().auto = false; window.__s2.g.S.wallet['ticket:gear'] = 5; window.__s2.openKey('gear:1'); }); await page.waitForTimeout(300); await page.evaluate(() => [...document.querySelectorAll('#wb .btn')].find((x) => x.textContent.trim() === '뽑기' && !x.disabled).click()); await page.waitForSelector('.gx .gc');
    const m = await page.evaluate(() => { const L = [...document.querySelectorAll('.gx .gc')], b = L[0].getBoundingClientRect(); return { n: L.length, off: Math.round(b.left + b.width / 2 - innerWidth / 2) }; }); ok(m.n === 1 && Math.abs(m.off) <= 2, 'v697 한 장 뽑기 카드가 가운데에 온다', JSON.stringify(m));
    ok(!errs.length, 'v697 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p699')) {
    console.log('— v699 문파 출석 다시 올리기 · 대결 우편함');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => {
      const S = window.__s2, net = S.net, g = S.g, P = Object.getPrototypeOf(net), T = S.sendT, out = {}, Z = (ms = 80) => new Promise((f) => setTimeout(f, ms)), inbox = P.pvpInbox; let n = 0, bad = true;
      for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k !== 'constructor' && typeof d.value === 'function') net[k] = async () => null; }
      net.guildProfiles = async () => []; net.guildList = async () => []; net.guildInfoGet = async () => ({}); net.guildChatWatch = net.worldChatWatch = () => () => {}; net.top = net.guildTop = async () => ({ rows: [], me: 0 }); net.wbTotal = async () => ({}); net.fetch = async () => { throw new Error('x'); };
      net.guildGet = async (id) => ({ id, name: '시험문파', owner: 'me', memberIds: ['me'], members: { me: g.S.nick }, exp: 0, checkins: {} }); net.guildCheckin = async () => { n++; if (bad) throw Object.assign(new Error('x'), { code: 'unavailable' }); return true; };
      net.status = 'online'; net.uid = 'me'; g.setGuild('AAAAAA'); S.guildLoad(true); await Z(200); S.openKey('rival:2'); await Z(200);
      const b0 = [...document.querySelectorAll('#wb .gd-chk .btn')].find((x) => x.textContent === '출석'); b0.click(); await Z(150); out.first = n; out.left = T.q().length; out.got = !!g.S.gChk;
      bad = false; await T.flush(); await Z(); out.again = n; out.left2 = T.q().length;
      T.put([{ k: 'gchk', gid: 'AAAAAA', v: 1, id: 'y', wk: S.wkStr(Date.now()), day: '2020-01-01', n: 0 }]); await T.flush(); out.old = n; out.left3 = T.q().length;
      const docs = [1, 2, 3].map((k) => ({ ref: k, data: () => ({ k }) })); net.fs = { collection: () => 0, getDocs: async () => ({ docs }), deleteDoc: async (k) => { if (k === 2) throw new Error('x'); } }; out.inbox = (await inbox.call(net)).map((x) => x.k).join();
      { const made = []; net.fs = { doc: (...a) => a.slice(1).join('/'), runTransaction: async (db, fn) => fn({ get: async () => ({ exists: () => false }), set: (r) => made.push(r) }), serverTimestamp: () => 0 }; delete net.guildCreate; delete net.guildListed; net.guildGet = async () => { throw new Error('x'); }; const c = await net.guildCreate('새문파', '나').catch(() => null); out.make = `${!!c}|${made.filter((x) => String(x).startsWith('guilds/')).length}`; }
      return out;
    });
    ok(r.first === 1 && r.left === 1 && r.got, 'v699 문파 출석을 못 올리면 두었다가', JSON.stringify(r)); ok(r.again === 2 && r.left2 === 0, 'v699 연결되면 다시 올린다'); ok(r.old === 2 && r.left3 === 0, 'v699 지난날 출석은 올리지 않는다');
    ok(r.make === 'true|1', 'v699 문파를 만든 뒤 목록에 못 올려도 만들기는 성공 · 문파는 하나', r.make);
    ok(r.inbox === '1,3', 'v699 대결 기록은 지운 것만 셈하고 못 지운 것은 남긴다', r.inbox); ok(!errs.length, 'v699 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p700')) {
    console.log('— v700 문파 들어가기 연타 · 나가기 물음');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => {
      const S = window.__s2, net = S.net, g = S.g, P = Object.getPrototypeOf(net), out = {}, Z = (ms = 80) => new Promise((f) => setTimeout(f, ms)), joined = []; let mem = ['me', 'you'], owner = 'me', asked = '';
      for (const k of Object.getOwnPropertyNames(P)) { const d = Object.getOwnPropertyDescriptor(P, k); if (k !== 'constructor' && typeof d.value === 'function') net[k] = async () => null; }
      net.guildProfiles = async () => []; net.guildInfoGet = async () => ({}); net.guildChatWatch = net.worldChatWatch = () => () => {}; net.top = net.guildTop = async () => ({ rows: [], me: 0 }); net.wbTotal = async () => ({}); net.fetch = async () => { throw new Error('x'); };
      net.guildList = async () => ['AAAAAA', 'BBBBBB'].map((id) => ({ id, name: `문파${id[0]}`, n: 3, exp: 0 })); net.guildJoin = async (c) => { joined.push(c); await Z(60); return c; };
      net.guildGet = async (id) => ({ id, name: '시험문파', owner, memberIds: mem, members: { me: g.S.nick }, exp: 0, checkins: {} });
      net.status = 'online'; net.uid = 'me'; g.setGuild(null); S.guildLoad(true); await Z(200); S.openKey('rival:2'); await Z(200);
      const B = [...document.querySelectorAll('#gd-find .btn')].filter((x) => x.textContent === '들어가기'); out.btn = B.length; B[0].click(); B[1].click(); await Z(400); out.joined = joined.join();
      const c0 = window.confirm; window.confirm = (t) => { asked = t; return false; };
      const leave = async () => { asked = ''; S.guildLoad(true); await Z(200); [...document.querySelectorAll('#wb .gd-leave .btn')].at(-1)?.click(); return asked; };
      out.own = await leave(); mem = ['me']; out.last = await leave(); mem = ['me', 'you']; owner = 'you'; out.plain = await leave(); window.confirm = c0;
      return out;
    });
    ok(r.btn === 2 && r.joined === 'AAAAAA', 'v700 두 문파를 빠르게 눌러도 한 곳에만 들어간다', JSON.stringify(r));
    ok(/아무도 못 바꿔요/.test(r.own) && /목록에서 사라져요/.test(r.last) && /나갈까요\?$/.test(r.plain), 'v700 문주 · 마지막 문파원에게는 나가면 어떻게 되는지 알려 준다');
    for (const [w, h] of [[667, 375], [844, 390], [1280, 720]]) {
      await page.setViewportSize({ width: w, height: h }); await page.waitForTimeout(200);
      const z = await page.evaluate(async () => { const S = window.__s2, A = S.g.S.attend; if (A) A.day = -1; S.attendPop(); await new Promise((f) => setTimeout(f, 200)); [...document.querySelectorAll('#modal .btn')].find((x) => x.textContent === '출석')?.click(); await new Promise((f) => setTimeout(f, 1100)); const c = document.querySelector('#modal .att.stamp'), a = c?.querySelector('.seal')?.getBoundingClientRect(), t = c?.querySelector('b')?.getBoundingClientRect(), L = [...document.querySelectorAll('#modal .att img')], o = c && { tx: c.querySelector('.seal').textContent, over: Math.round(a.bottom - t.top), n: L.length, ok: L.every((x) => x.complete && x.naturalWidth > 0) }; document.querySelector('#att-ok')?.click(); return o; });
      ok(z && z.tx === '받음' && z.over <= 1 && z.n === 28 && z.ok, `v700 출석 「받음」이 보상 글자를 가리지 않고 그림 28장이 다 뜬다(${w}×${h})`, JSON.stringify(z));
    } ok(!errs.length, 'v700 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p701')) {
    console.log('— v701 싸우는 중 도전 단추 — 들판 두목은 막지 않고(v852) · 토벌은 까닭 · 끝나면 켜짐');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => {
      const S = window.__s2, g = S.g, T = g.stage(), Z = (m) => new Promise((f) => setTimeout(f, m)), out = {}; T.auto = false; if (g.bossFight) g.bossFight = null; g.S.hero.lv = 60;
      const on = () => [...document.querySelectorAll('#wb button')].filter((x) => /^(도전|입장|출발|오르기)$/.test(x.textContent.trim()) && !x.disabled).length;
      { (g.S.dungeons.best ??= {}).gold = 1; T.kills = 999; g.challenge(); for (const m of g.bossFight.mobs) m.hp = m.st.hp = 1e15; const tx = async () => { S.openKey('content:0'); await Z(120); return document.getElementById('wb').textContent; }, fx = await tx(); Object.assign(g.bossFight.def, { raid: 1, chb: 1 }); for (const m of g.bossFight.mobs) m.hp = m.st.hp = 1e15; const x = await tx(); out.sweep = /입장권만큼 바로/.test(fx) && !/싸움이 끝나면/.test(fx) && /싸움이 끝나면 할 수 있어요/.test(x) && !/다 썼어요/.test(x) ? '111111111' : [fx.slice(0, 80), x.slice(0, 80)].join('|'); g.bossFight = null; await Z(600); }
      for (const k of ['content:0', 'content:1', 'party:0', 'rival:0']) {
        S.openKey(k); await Z(120); const a = on(); T.kills = 999; const ch = !!g.challenge(); for (const m of g.bossFight.mobs) m.hp = m.st.hp = 1e15; S.openKey(k); await Z(120); const f = on(), n0 = !!document.querySelector('.bfw-note'); Object.assign(g.bossFight.def, { raid: 1, chb: 1 }); for (const m of g.bossFight.mobs) m.hp = m.st.hp = 1e15; S.openKey(k); await Z(120); const N = document.querySelector('.bfw-note'), b = on(), t = N?.textContent || '', w = N ? N.scrollWidth <= N.clientWidth + 1 : false; g.bossFight = null; await Z(900); out[k] = [a > 0, ch, f === a, !n0, b === 0, /장 두목 토벌 — 싸우는 중이에요 · 길어도 \d+초 뒤/.test(t), w, on() === a, !document.querySelector('.bfw-note')].map(Number).join('');
      }
      return out;
    });
    ok(Object.values(r).every((x) => x === '111111111'), 'v701 들판 두목은 도전을 막지 않고 · 토벌 중엔 까닭을 적고 · 끝나면 바로 켜진다', JSON.stringify(r)); ok(!errs.length, 'v701 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p702')) {
    console.log('— v702 창을 연 채 자정을 넘김');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => {
      const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), D0 = Date.now, K = (t) => Math.floor((t + 324e5) / 864e5), head = () => (document.getElementById('wb').textContent.match(/남은 \d+\/5번/) || [''])[0];
      S.openKey('rival:1'); await Z(150); Object.assign(g.S.pvp, { day: String(K(D0())), used: 5 }); S.openKey('rival:1'); await Z(150); const a = head(); await Z(2400); const same = head();
      Date.now = () => D0() + 864e5; await Z(5000); const b = head(); Date.now = D0; return [a, same, b];
    });
    ok(r[0] === '남은 0/5번' && r[1] === r[0] && r[2] === '남은 5/5번', 'v702 창을 연 채 날이 바뀌면 오늘 횟수가 새로 보인다', r.join(' → ')); ok(!errs.length, 'v702 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p703')) {
    console.log('— v703 첫 내려받기 · 서비스워커');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 } }), seen = [];   // 서비스워커를 켠다(등록은 https에서만 하니 시험에서 직접)
    await ctx.route(/gstatic\.com\/firebasejs|googleapis\.com/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('request', (r) => seen.push(r.url()));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(2500);
    const h2 = seen.filter((u) => u.includes('/art/hero2/')).length, all = seen.length;
    ok(h2 <= 12 && all < 230, 'v703 첫 화면은 옛 게임 꾸미기 그림을 미리 받지 않는다', `hero2 ${h2}장 · 모두 ${all}개`);
    const late = await page.evaluate(async () => { const A = await import(new URL('js/art.js', location.href).href), Z = (m) => new Promise((f) => setTimeout(f, m)), k = 'fh-bun-blue', a = [A.hasArt(k), A.artPending(k)]; for (let i = 0; i < 40 && !A.hasArt(k); i++) await Z(100); return [...a, A.hasArt(k), A.artPending(k), !!A.HEAD_FIT[k]?.fit].map(Number).join(''); });
    ok(late === '01101', 'v703 처음 찾을 때 받기 시작하고 오면 그 그림을 쓴다', late);
    const sw = await page.evaluate(async () => {
      const Z = (m) => new Promise((f) => setTimeout(f, m)), old = await caches.open('ifu-v000'); await old.add('art/s2/ui/pull.webp'); await old.put('art/hero/head.png', new Response('앞판', { headers: { 'content-type': 'image/png' } })); await old.put('js/data.js', new Response('옛 코드'));
      await navigator.serviceWorker.register('sw.js'); for (let i = 0; i < 300 && !(navigator.serviceWorker.controller && !(await caches.has('ifu-v000'))); i++) await Z(100);
      const n = (await caches.keys()).filter((k) => k !== 'ifu-v000'), c = await caches.open(n[0]), L = (await c.keys()).map((r) => new URL(r.url).pathname), t = async (u) => (await c.match(u))?.text();
      return { gone: !(await caches.has('ifu-v000')), n: L.length, cr: L.filter((u) => /\/art\/cr\/|\/js\/(wmain|wui|gacha|sfx)\.js|\/js\/s2\/sim\/|hero\/body-|classic\.html|icon-512|gacha-altar/.test(u)).length, s2: L.some((u) => u.endsWith('/art/s2/ui/pull.webp')), kept: (await t('art/hero/head.png')) === '앞판', code: (await t('js/data.js')).includes('BUILD') };
    });
    ok(sw.gone && sw.n > 140 && sw.n < 260 && sw.cr === 0, 'v703 서비스워커가 옛 게임 그림(v846 코드 · 도포 · 큰 아이콘도)을 미리 담지 않는다', JSON.stringify(sw)); ok(sw.s2 && sw.kept && sw.code, 'v703 판이 바뀌면 받아 둔 그림은 옮기고 코드는 새로 받는다');
    await ctx.setOffline(true); await page.reload({ waitUntil: 'domcontentloaded' }); ok(await page.waitForSelector('#modal:not(.hidden) .jobcard', { timeout: 15000 }).then(() => true, () => false), 'v703 인터넷이 없어도 열린다'); await ctx.setOffline(false);
    const p2 = await ctx.newPage(); await p2.goto(BASE.replace('index.html', 'classic.html'), { waitUntil: 'domcontentloaded' }); const cl = await p2.evaluate(async () => { const Z = (m) => new Promise((f) => setTimeout(f, m)); const cnt = async () => { let n = 0; for (const k of await caches.keys()) n += (await (await caches.open(k)).keys()).filter((r) => r.url.includes('/art/cr/')).length; return n; }; for (let i = 0; i < 60 && (await cnt()) < 101; i++) await Z(250); return cnt(); });
    ok(cl >= 101, 'v703 옛 게임을 열면 그 그림을 담는다', String(cl));
    { const c3 = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await c3.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); await c3.route(/fonts\.googleapis\.com/, async (r) => { await new Promise((f) => setTimeout(f, 9000)); await r.fulfill({ contentType: 'text/css', body: '' }).catch(() => {}); }); const p3 = await c3.newPage(), t0 = Date.now(); await p3.goto(BASE, { waitUntil: 'commit' }); await p3.waitForSelector('#modal:not(.hidden) .jobcard'); const ms = Date.now() - t0; ok(ms < 8000, 'v703 글꼴 서버가 느려도 화면이 먼저 뜬다', `${ms}ms`); await c3.close(); }
    ok(!errs.length, 'v703 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p704')) {
    console.log('— v704 들어오자마자 길잡이 맞추기');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' });
    await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    await page.evaluate(async () => { const S = window.__s2, g = S.g, { GUIDE } = await import(new URL('js/s2/tables/missions.js', location.href).href), Q = g.S.q.guide; for (const x of GUIDE) { if (x.id === 'g9') break; Q[x.id] = { p: x.need, done: true, got: true }; } Q.g9 = { p: 0, done: false, got: false }; g.S.hero.lv = 60; g.S.hero.adv = 2; localStorage.setItem('ifu.s2.save', g.save()); localStorage.setItem('ifu.s2.coach', 'done'); S.freeze(); });
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__s2?.g); await page.waitForTimeout(1200);
    const r = await page.evaluate(() => window.__s2.g.S.q.guide.g9); ok(r?.done && r.p >= 1, 'v704 1차 전직을 이미 한 무인은 들어오자마자 그 단계가 끝나 있다', JSON.stringify(r)); ok(!errs.length, 'v704 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p705')) {
    console.log('— v705 낮은 화면의 뽑기 단추');
    for (const [w, h] of [[740, 360], [667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const o = []; for (const k of ['grow:0', 'grow:1', 'grow:2']) { window.__s2.openKey(k); await new Promise((f) => setTimeout(f, 700)); const P = document.getElementById('panel-body').getBoundingClientRect(), B = [...document.querySelectorAll('#wb .cg-tile .btn')].map((x) => x.getBoundingClientRect()); o.push(B.length === 2 && B.every((x) => x.bottom <= P.bottom && x.height >= 34) && !!document.querySelector('#wb .cg-odds').offsetHeight ? 1 : Math.round(Math.max(...B.map((x) => x.bottom)) - P.bottom)); } return o.join(); });
      const u = await page.evaluate(async () => { window.__s2.openKey('gear:1'); await new Promise((f) => setTimeout(f, 700)); const P = document.getElementById('panel-body').getBoundingClientRect(); return [...document.querySelectorAll('#wb .btn')].filter((x) => x.textContent.trim() === '뽑기').map((x) => Math.round(x.getBoundingClientRect().bottom - P.bottom)); });
      ok(u.length === 3 && u.every((x) => x <= 0), `v705 장비 뽑기 단추 셋도 다 보인다(${w}×${h})`, u.join());
      ok(r === '1,1,1' && !errs.length, `v705 병기 · 동료 · 영물 뽑기 단추가 밀지 않아도 다 보인다(${w}×${h})`, r); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p706')) {
    console.log('— v706 남은 점수 바로 찍기 · 쉬는 축제엔 두목 띠 없음');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const q = () => page.evaluate(() => { const P = document.getElementById('panel-body').getBoundingClientRect(), e = document.querySelector('#wb .st-quick'), b = e?.querySelector('.btn')?.getBoundingClientRect(), g = window.__s2.g; return { on: !!e, see: !!b && b.bottom <= P.bottom && b.height >= 32, tx: e?.querySelector('.desc')?.textContent || '', n1: g.statPts(), n2: g.stat2Pts() }; });
    await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 40; g.dirtyStats = true; window.__s2.openKey('hero:0'); }); await page.waitForTimeout(700);
    const a = await q(); ok(a.on && a.see && a.n1 === 39 && /스탯 39점/.test(a.tx), 'v706 남은 점수가 있으면 밀지 않아도 「고르게 찍기」가 보인다', JSON.stringify(a));
    const j = await page.evaluate(async () => { const G = window.__s2.g, z = G.zoneLv, { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href); G.addExp(cumExp(45) - cumExp(G.S.hero.lv) - G.S.hero.exp + 1); for (let i = 0; i < 10; i++) G.autoGrow({}); G.S.hero.adv = 1; G.statReset(); let e = null, L = 0; while (!e && ++L < 40) { G.zoneLv = () => L; window.__s2.openKey('hero:0'); e = document.querySelector('#wb .pz-row[data-k="stat"] .pz-go'); } if (!e) return 'none'; await new Promise((r) => setTimeout(r, 400)); e = document.querySelector('#wb .pz-row[data-k="stat"] .pz-go'); if (!e) return 'gone'; e.click(); await new Promise((r) => setTimeout(r, 900)); const c = [...document.querySelectorAll('#wb > .card')].find((x) => /^스탯 배분/.test(x.querySelector('h3')?.textContent || '')).getBoundingClientRect(), P = document.getElementById('panel-body').getBoundingClientRect(); const o = [Math.round(c.top - P.top), P.height | 0]; document.getElementById('panel-body').scrollTop = 0; G.zoneLv = z; return o; });
    ok(Array.isArray(j) && j[0] > -120 && j[0] < j[1] / 2, 'v706 진맥 「스탯 배분 — 가기」는 배분 칸으로 내려간다', JSON.stringify(j));
    await page.click('#wb .st-quick .btn'); await page.waitForTimeout(400);
    const c = await q(); ok(!c.on && c.n1 === 0 && c.n2 === 0, 'v706 한 번에 스탯 · 특수점을 다 찍고 줄이 사라진다', JSON.stringify(c));
    const f = await page.evaluate(async () => { const g = window.__s2.g, o = {}; const real = g.festBossWhy; g.stage().auto = false; g.stage().kills = 999; g.bossFight = null; g.challenge(); Object.assign(g.bossFight.def, { raid: 1, chb: 1 }); for (const m of g.bossFight.mobs) m.hp = m.st.hp = 1e15;
      for (const [k, why] of [['off', '축제 때만 나와요'], ['on', null]]) { g.festBossWhy = () => why; window.__s2.openKey('fest:0'); await new Promise((r) => setTimeout(r, 60)); o[k] = !!document.querySelector('#wb .bfw-note'); } g.festBossWhy = real; g.bossFight = null; return o; });
    ok(!f.off && f.on, 'v706 두목 띠는 축제 두목에 도전할 수 있을 때만', JSON.stringify(f)); ok(!errs.length, 'v706 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p707')) {
    console.log('— v707 눌러도 말이 없던 단추');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), out = {}, see = async (re) => { for (let i = 0; i < 20; i++) { if (re.test(document.body.textContent)) return true; await Z(50); } return false; };
      for (const [k, sys, nm] of [['grow:0', 'weapon', '병기'], ['grow:1', 'pal', '동료'], ['grow:2', 'relic', '영물']]) { g.S.wallet[`ticket:${sys}`] = 4; const own = JSON.stringify(g.S.colls[sys]); S.openKey(k); await Z(100); document.querySelector('#wb .cg-tile.main .btn').click(); out[k] = await see(new RegExp(`${nm} 뽑기권이 6장 모자라요`)) && g.S.wallet[`ticket:${sys}`] === 4 && own === JSON.stringify(g.S.colls[sys]); }
      S.openKey('hero:1'); await Z(100); const B = () => [...document.querySelectorAll('#wb .sk-seg')[0].querySelectorAll('button')]; B()[1].click(); out.save = await see(/묶음 가에 적음/); B()[0].click(); out.load = await see(/묶음 가 불러옴/); return out; });
    ok(Object.values(r).length === 5 && Object.values(r).every(Boolean), 'v707 뽑기권 모자람 · 묶음 적기 · 불러오기가 말로 알린다', JSON.stringify(r)); ok(!errs.length, 'v707 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p708')) {
    console.log('— v708 낱말 가운데서 줄이 끊기지 않는다');
    for (const [w, h] of [[740, 360], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const g = window.__s2.g, o = []; g.S.hero.lv = 80; g.stage().top = 120; g.dirtyStats = true;
        for (const k of 'hero:0 hero:1 hero:4 grow:0 grow:2 grow:3 grow:4 rec:0 gear:0 gear:1 gear:2 look:0 content:0 raid:0 content:1 content:2 party:0 content:3 dex:0 mx:0 today:0 attend:0 mission:1 mission:3 shop:0 pass:0 fest:0 rank:0 rival:0 rival:1 rival:2'.split(' ')) {
          window.__s2.openKey(k); await new Promise((f) => setTimeout(f, 90)); const B = document.getElementById('panel-body'); if (B.scrollWidth > B.clientWidth + 1) o.push(`${k} 넘침 ${B.scrollWidth - B.clientWidth}`);
          const W = document.createTreeWalker(document.getElementById('wb'), NodeFilter.SHOW_TEXT); let n;
          while ((n = W.nextNode())) { const t = n.textContent; if (t.length < 3 || !n.parentElement.offsetHeight) continue; const R = document.createRange(); let py = null; for (let i = 0; i < t.length; i++) { R.setStart(n, i); R.setEnd(n, i + 1); const q = R.getClientRects()[0]; if (!q || !q.height) continue; if (py !== null && q.top - py > q.height * .6 && /[가-힣]/.test(t[i]) && /[가-힣]/.test(t[i - 1])) o.push(`${k} ${t.slice(Math.max(0, i - 6), i)}/${t.slice(i, i + 6)}`); py = q.top; } } }
        return [...new Set(o)]; });
      ok(!r.length, `v708 ${w}×${h} 모든 창 — 낱말 가운데 끊김 · 옆 넘침 없음`, r.slice(0, 8).join(' | ')); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p709')) {
    console.log('— v709 낮은 화면의 성혼 단추');
    for (const [w, h, rot] of [[740, 360], [667, 375], [844, 390], [360, 740, 1], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', ...(rot ? { hasTouch: true, isMobile: true } : {}) }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, W = g.S.wallet, Z = (m) => new Promise((f) => setTimeout(f, m)); g.stage().auto = false; W['ticket:gear'] = 300; for (let i = 0; i < 10; i++) g.pullGear?.(30); g.autoGrow({}); W.gold = 1e10; W['item:stone'] = 1e5; W['item:restore'] = 5; for (const x of Object.values(g.S.gear.slots)) { x.enh = 20; x.star = 18; x.broken = false; } g.dirtyStats = true; const out = [];
        S.openKey('gear:2'); await Z(200); const cards = () => [...document.querySelectorAll('#wb *')].filter((x) => x.onclick && x.tagName !== 'BUTTON' && x.offsetHeight); const n = cards().length;
        for (let i = 0; i < n && out.length < 6; i++) { cards()[i]?.click(); await Z(60); const sh = document.querySelector('#modal:not(.hidden) .sheet.enhs'); if (!sh) { document.getElementById('modal').classList.add('hidden'); continue; } for (let a = -1, n = 0, c = 0; n < 4 && c < 40; c++) { await Z(80); const v = sh.getBoundingClientRect().height + sh.getBoundingClientRect().width; n = Math.abs(v - a) < .5 ? n + 1 : 0; a = v; } const RT = document.documentElement.classList.contains('rot'), RC = (e) => { const r = e.getBoundingClientRect(); return RT ? { bottom: innerWidth - r.left, height: r.width } : r; }, q = RC(sh), bs = [...sh.querySelectorAll('.enh2 .btn-row .btn')].map((x) => [RC(x), x]); out.push([Math.round(q.bottom - Math.max(...bs.map(([z]) => z.bottom))), Math.round(Math.max(...bs.map(([z]) => z.height))), bs.every(([, x]) => x.scrollWidth <= x.clientWidth + 1) ? 1 : 0, sh.querySelectorAll('.need-r').length]); document.getElementById('modal').classList.add('hidden'); }
        return out; });
      ok(r.length >= 1 && r.every(([a, hh, fit]) => a >= 14 && hh <= 48 && fit), `v709 ${w}×${h} 성혼 단추가 테두리에 묻히지 않고 한 줄`, JSON.stringify(r)); ok(!errs.length, `v709 ${w} 오류 없음`, errs.join('|').slice(0, 200)); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p710')) {
    console.log('— v710 들판 단추끼리 겹치지 않는다');
    for (const [w, h] of [[667, 375], [740, 360], [800, 360], [844, 390], [932, 430]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)); g.stage().auto = false; g.S.hero.lv = 136; g.dirtyStats = true; g.stage().kills = 999; await Z(1500); document.getElementById('modal').classList.add('hidden'); document.getElementById('idl').classList.remove('hidden');
        const L = [...document.querySelectorAll('#btn-boss, #bf, #lvb, #fc, #idl, #mb .nb, #rc')].filter((x) => x.offsetHeight), o = [];
        for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i].getBoundingClientRect(), c = L[j].getBoundingClientRect(), x = Math.min(a.right, c.right) - Math.max(a.left, c.left), y = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (x > 1 && y > 1) o.push(`${L[i].id || L[i].className} × ${L[j].id || L[j].textContent.trim()}`); }
        const out = { boss: !!document.getElementById('btn-boss').offsetHeight, bf: !!document.getElementById('bf').offsetHeight, lvb: !!document.getElementById('lvb').offsetHeight, o };
        S.bfPop(); await Z(100); out.note = getComputedStyle(document.querySelector('#modal .bf-note')).backgroundColor; return out; });
      ok(r.boss && r.bf && r.lvb && !r.o.length, `v710 ${w}×${h} 두목 도전 · 단약 · 봇짐 · 기연 · 메뉴가 안 겹친다`, JSON.stringify(r)); ok(r.note === 'rgba(0, 0, 0, 0)' && !errs.length, `v710 ${w} 단약 창 설명은 빨간 띠가 아니다`, r.note + errs.join('|')); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p711')) {
    console.log('— v711 얼굴 · 은자 · 뽑기권 · 칸 진행 누르기');
    for (const [w, h] of [[740, 360], [667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.evaluate(() => localStorage.setItem('ifu.s2.coach', 'done')); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(600);
      const at = () => page.evaluate(() => ({ k: document.getElementById('panel').classList.contains('open') ? document.querySelector('.subtabs button.on, .subtabs button.active, .subtabs button[aria-selected=true]')?.textContent.trim() || document.getElementById('panel-title').textContent.trim() : '', m: document.querySelector('#modal:not(.hidden) .gq-mh b')?.textContent || '' })), tap = async (s) => { const q = await (await page.$(s)).boundingBox(); await page.mouse.click(q.x + q.width / 2, q.y + q.height / 2); await page.waitForTimeout(250); const o = await at(); await page.evaluate(() => { document.getElementById('modal').classList.add('hidden'); if (document.getElementById('panel').classList.contains('open')) document.getElementById('panel-close').click(); }); await page.waitForTimeout(450); return o; };
      const r = { face: await tap('#face'), gold: await tap('#tl .cur-pill:nth-child(1)'), tix: await tap('#tl .cur-pill:nth-child(2)'), sp: await tap('#sp') };
      ok(/스탯/.test(r.face.k) && /은자/.test(r.gold.m) && /뽑기/.test(r.tix.k) && /스테이지/.test(r.sp.k), `v711 ${w}×${h} 얼굴 → 스탯 · 은자 → 얻는 곳 · 뽑기권 → 뽑기 · 칸 진행 → 지도`, JSON.stringify(r));
      await page.evaluate(() => window.__s2.openKey('today:0')); await page.waitForTimeout(150); await page.click('#panel-head .cur-pill:nth-child(1)'); await page.waitForTimeout(200); const p1 = await at(); await page.evaluate(() => document.getElementById('modal').classList.add('hidden')); await page.click('#panel-head .cur-pill:nth-child(2)'); await page.waitForTimeout(200); const p2 = await at();
      ok(/은자/.test(p1.m) && /뽑기/.test(p2.k), `v711 ${w} 창 머리의 은자 · 뽑기권도`, JSON.stringify([p1, p2])); await page.evaluate(() => document.getElementById('panel-close').click());
      await page.focus('#face'); await page.keyboard.press('Enter'); await page.waitForTimeout(200); ok(/스탯/.test((await at()).k) && !errs.length, `v711 ${w} 키보드로도 열린다 · 오류 없음`, errs.join('|')); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p712')) {
    console.log('— v712 토벌 · 월드보스 위 띠');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = [], asks = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('dialog', (d) => { asks.push(d.message()); d.accept(); }); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const see = () => page.evaluate(() => { const L = document.getElementById('dg-leave'), q = L.getBoundingClientRect(), P = document.getElementById('contest-pct').getBoundingClientRect(); return { sp: document.getElementById('sp-txt').textContent, sub: document.getElementById('contest-sub').textContent, leave: !L.classList.contains('hidden') && q.height >= 20, over: P.right > q.left + 1 && P.left < q.right && P.bottom > q.top + 1 && P.top < q.bottom, bf: !!window.__s2.g.bossFight, n: window.__s2.g.S.raid?.n || 0 }; });
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.bossFight = null; g.S.hero.lv = 12; g.dirtyStats = true; (g.S.chb ??= {})[3] = 1; g.practice(3); }); await page.waitForTimeout(700);
    const a = await see(); ok(/^연습 · 두목/.test(a.sp) && /보상 · 기록 없음/.test(a.sub) && a.leave && !a.over, 'v712 연습 — 위 막대 · 설명 · 나가기', JSON.stringify(a));
    await page.click('#dg-leave'); await page.waitForTimeout(300); const a2 = await see(); ok(!a2.bf && !asks.length && a2.n === 0, 'v712 연습은 묻지 않고 나간다', JSON.stringify(a2));
    await page.evaluate(() => { document.getElementById('modal').classList.add('hidden'); document.getElementById('res')?.classList.remove('open'); window.__s2.g.raid(3); }); await page.waitForTimeout(700);
    const c = await see(); const later = await page.evaluate(async () => { const g = window.__s2.g, B = g.bossFight, Z = (m) => new Promise((f) => setTimeout(f, m)), T = () => document.getElementById('contest-sub').textContent, o = []; B.deaths = 0; for (const [t, re] of [[61000, /· ★★까지/], [101000, /깨면 ★$/]]) { B.t = t; for (let k = 0; k < 30 && !re.test(T()); k++) await Z(100); o.push(T()); } return o; });
    ok(/^토벌 · 두목/.test(c.sp) && /★★★까지 \d+초/.test(c.sub) && c.leave && !c.over && /· ★★까지/.test(later[0]) && /깨면 ★$/.test(later[1]), 'v712 토벌 — 노릴 수 있는 별과 남은 시간', JSON.stringify([c, later]));
    await page.click('#dg-leave'); await page.waitForTimeout(300); const c2 = await see(); ok(!c2.bf && asks.length === 1 && c2.n === 1, 'v712 토벌은 한 번 묻고 나간다 · 횟수는 그대로 씀', JSON.stringify([c2, asks]));
    await page.evaluate(() => { document.getElementById('modal').classList.add('hidden'); document.getElementById('res')?.classList.remove('open'); window.__s2.openKey('rival:0'); }); await page.waitForTimeout(300); await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 80; g.dirtyStats = true; window.__s2.openKey('rival:0'); [...document.querySelectorAll('#wb .btn')].find((x) => /^도전/.test(x.textContent.trim()))?.click(); }); await page.waitForTimeout(2500);
    const w = await see(); ok(/^점수 /.test(w.sub) && !/피해|남은/.test(w.sub), 'v712 월드보스 띠 — 점수만(피해 · 시간은 큰 수와 고리로)', JSON.stringify(w)); ok(!errs.length, 'v712 오류 없음', errs.join('|').slice(0, 200));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p713')) {
    console.log('— v713 임무 「가기」 · 현상수배 「이 칸으로」 · 빈 가방 · 내 대결 전투력');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), at = () => document.querySelector('#panel-body .subtabs button.on')?.textContent.trim(), o = {}; g.stage().auto = false; g.bossFight = null; g.S.hero.lv = 90; g.dirtyStats = true;
      const go = async (key, name) => { S.openKey(key); await Z(120); const row = [...document.querySelectorAll('#wb .ms-row')].find((x) => x.querySelector('.name').textContent.includes(name)), b = row?.querySelector('.btn'); if (!b || b.textContent !== '가기') return b ? b.textContent + b.disabled : 'x'; b.click(); await Z(120); return at(); };
      o.dg = await go('mission:1', '수련동'); o.ga = await go('mission:1', '뽑기'); o.st = await go('mission:1', '성혼'); o.kill = await go('mission:1', '몹 500'); o.wb = await go('mission:2', '월드보스'); o.pvp = await go('mission:2', '대결');
      S.openKey('rival:1'); await Z(120); o.pw = document.querySelector('#wb .card h3 small')?.textContent;
      const T = g.stage(); T.top = 120; T.idx = 1; g.bountySt().list.find((y) => y.kind === 'stage').target = 43; S.openKey('bounty:0'); await Z(120); const vb = [...document.querySelectorAll('#wb .bty-card .btn')].find((y) => y.textContent === '이 칸으로'); o.bt = !!vb; const want = g.bountyState().list.find((y) => y.kind === 'stage'); vb?.click(); await Z(150); o.idx = [T.idx, want.target === 43 ? 43 : -1]; o.gone = ![...document.querySelectorAll('#wb .bty-card .btn')].some((y) => y.textContent === '이 칸으로');
      g.S.gear.bag.length = 0; S.openKey('gear:3'); await Z(120); o.bar = document.querySelector('#wb .gr-dis, #panel .gr-dis')?.offsetHeight || 0; S.openKey('rec:0'); await Z(120); o.rec = [...document.querySelectorAll('#wb .rc-t')].find((x) => x.textContent.includes('토벌 ★3'))?.textContent.replace(/\s/g, '').endsWith('/20'); return o; });
    ok(r.dg === '수련동' && r.ga === '뽑기' && r.st === '강화·성혼' && r.wb === '월드보스' && r.pvp === '대결' && r.kill === '받기true', 'v713 직접 해야 하는 임무만 「가기」 → 하는 곳', JSON.stringify(r));
    ok(r.bt && r.idx[0] === r.idx[1] && r.gone, 'v713 현상수배 — 앞 칸이면 「이 칸으로」로 옮겨 간다', JSON.stringify(r.idx)); ok(/내 대결 전투력/.test(r.pw) && r.bar === 0 && r.rec && !errs.length, 'v713 내 대결 전투력 · 빈 가방엔 분해 띠 없음 · 토벌 ★3 / 20', JSON.stringify([r.pw, r.bar, r.rec, errs]));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p715')) {
    console.log('— v715 대결 전투력 온전한 수 · 원정 무인');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)); g.S.hero.lv = 130; g.S.hero.adv = 5; g.dirtyStats = true; g.stage().auto = false; S.openKey('rival:1'); const me = document.querySelector('#wb .card h3 small').textContent, want = Math.round(g.power('pvp')).toLocaleString(); await Z(150);
      const o = { me, want, op: [...document.querySelectorAll('#wb .duel-pw')].map((x) => x.textContent.trim()), over: [...document.querySelectorAll('#wb .duel-opp')].some((x) => x.scrollWidth > x.clientWidth + 1) };
      const c = document.createElement('div'); c.className = 'dg-walker'; c.innerHTML = '<canvas></canvas>'; document.body.append(c); o.f = getComputedStyle(c.firstChild).filter; c.remove(); return o; });
    ok(r.me.includes(r.want) && r.op.length === 3 && r.op.every((x) => /^⚔ [\d,]+$/.test(x)) && !r.over, 'v715 내 것과 상대 것이 온전한 수로 보인다', JSON.stringify(r)); ok(!/brightness/.test(r.f) && !errs.length, 'v715 원정 길의 무인이 까만 그림자가 아니다', r.f + errs.join('|'));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p716')) {
    console.log('— v716 밝은 하늘 위의 글');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
    const r = await page.evaluate(() => ['#nm', '#nm span', '#loglines'].map((q) => (getComputedStyle(document.querySelector(q)).textShadow.match(/rgba?\(/g) || []).length));
    ok(r.every((n) => n >= 6) && !errs.length, 'v716 직업 줄과 기록 글에 어두운 둘레', JSON.stringify([r, errs]));
    await page.setViewportSize({ width: 667, height: 375 }); await page.evaluate(() => { window.__s2.g.stage().top = 200; window.__s2.openKey('rec:0'); }); await page.waitForTimeout(300);
    const v = await page.evaluate(() => { const t = [...document.querySelectorAll('#wb .rc-t')].find((x) => x.textContent.includes('가장 멀리')); return { t: t?.textContent.trim(), cut: [...t.querySelectorAll('*')].some((e) => e.scrollWidth > e.clientWidth + 1 && getComputedStyle(e).overflow === 'hidden') }; });
    ok(/20장\s*10칸/.test(v.t) && !v.cut, 'v716 기록 「가장 멀리」가 667에서도 안 잘린다', JSON.stringify(v));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p717')) {
    console.log('— v717 가방 거르기');
    const ctx = await b.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}, W = () => document.getElementById('wb'); g.stage().auto = false; g.S.gear.autoDis = -1; g.S.gear.bag.length = 0;
      S.openKey('gear:3'); await Z(120); o.empty = W().querySelectorAll('.bagf').length;
      const mk = (uid, slot) => ({ uid, slot, g: 1, lv: 1, subs: [] }); g.S.gear.bag.push(mk(90001, 'weapon'), mk(90002, 'hat'), mk(90003, 'hat')); S.openKey('hero:0'); await Z(60); S.openKey('gear:3'); await Z(120);
      const chip = [...W().querySelectorAll('.bagf .chip')].find((x) => /1$/.test(x.textContent)); o.chip = chip?.textContent; chip?.click(); await Z(120); g.S.gear.bag.splice(0, 1); S.openKey('hero:0'); await Z(60); S.openKey('gear:3'); await Z(120);
      o.lie = /가방이 비었어요/.test(W().textContent); o.on = W().querySelector('.bagf .chip.on')?.textContent;
     
      const T = g.stage(); T.top = 60; T.idx = 1; g.bountySt().list.find((y) => y.kind === 'stage').target = 43; T.kills = 999; g.challenge(); Object.assign(g.bossFight.def, { raid: 1, chb: 1 }); for (const m of g.bossFight.mobs) m.hp = m.st.hp = 1e15; o.fight = !!g.bossFight; S.openKey('bounty:0'); await Z(120); const tb = [...W().querySelectorAll('.bty-card .btn')].find((y) => y.textContent === '이 칸으로'); o.dis = tb?.disabled; tb?.click(); await Z(60); o.toast = document.getElementById('toast').textContent; o.idx = T.idx;
      document.getElementById('toast').innerHTML = ''; S.openKey('content:3'); await Z(120); [...W().querySelectorAll('button')].find((y) => /다음 칸/.test(y.textContent)).click(); await Z(60); o.t2 = document.getElementById('toast').textContent; o.i2 = T.idx; delete g.bossFight.def.raid; [...W().querySelectorAll('button')].find((y) => /다음 칸/.test(y.textContent)).click(); await Z(60); o.i3 = [T.idx, !!g.bossFight]; T.kills = 999; g.challenge(); Object.assign(g.bossFight.def, { raid: 1, chb: 1 }); for (const m of g.bossFight.mobs) m.hp = m.st.hp = 1e15;
      S.openKey('rival:0'); await Z(120); const wb = W().querySelector('.wb-go .btn:disabled'); o.wb = wb ? getComputedStyle(wb).color + getComputedStyle(wb).opacity : ''; return o; });
    ok(r.fight && r.dis === false && /끝나면 옮길 수 있어요/.test(r.toast) && !/재료/.test(r.toast) && r.idx === 1 && /끝나면 옮길/.test(r.t2) && r.i2 === 1 && r.i3.join() === '2,false', 'v717 토벌 중 칸 옮기기는 까닭을 알리고 · 들판 두목은 그만두고 옮긴다(v765)', JSON.stringify([r.toast, r.idx, r.i3])); ok(/0\.72\)1$/.test(r.wb), 'v717 월드보스의 막힌 「도전」이 읽힌다', r.wb);
    ok(r.empty === 0 && r.chip && !r.lie && r.on === '전부 2' && !errs.length, 'v717 고른 부위가 비면 전부로 돌아간다 · 빈 가방엔 거르기 줄 없음', JSON.stringify(r));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p719')) {
    console.log('— v719 은자가 모자라면 재료 창');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}, M = document.getElementById('modal'); g.stage().auto = false; g.bossFight = null; g.S.hero.lv = 90; g.dirtyStats = true; g.S.journey.cleared = g.S.journey.step + 1;
      for (const [k, lb] of [['gear:1', '뽑기'], ['grow:3', '올리기'], ['grow:4', '열기']]) for (const rich of [0, 1]) { M.classList.add('hidden'); g.S.wallet['ticket:gear'] = 0; g.S.wallet.gold = rich ? 1e12 : 5; document.getElementById('toast').innerHTML = ''; S.openKey(k); await Z(150);
        const x = [...document.querySelectorAll('#wb .btn:not(:disabled)')].find((y) => y.textContent === lb); x?.click(); await Z(150); o[k + rich] = [!!x, !M.classList.contains('hidden') && /부족/.test(M.textContent) && /얻는 곳/.test(M.textContent), /재료·조건/.test(document.getElementById('toast').textContent), g.S.wallet.gold < (rich ? 1e12 : 5)].map(Number).join(''); }
      return o; });
    ok(['gear:1', 'grow:3', 'grow:4'].every((k) => r[k + 0] === '1100' && r[k + 1] === '1001') && !errs.length, 'v719 뽑기 · 경지 · 강호행 — 모자라면 재료 창, 넉넉하면 그대로 된다', JSON.stringify([r, errs]));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p720')) {
    console.log('— v720 30번 뽑기 세 줄이 다 보인다');
    for (const [w, h, rot] of [[740, 360], [667, 375], [844, 390], [360, 740, 1]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', ...(rot ? { hasTouch: true, isMobile: true } : {}) }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.evaluate(() => document.querySelector('#modal .jobcard[data-job="sword"]').click()); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)); g.stage().auto = false; g.S.hero.lv = 130; g.dirtyStats = true; g.S.wallet['ticket:gear'] = 30; S.openKey('gear:1'); await Z(200); document.querySelectorAll('.gch-tile .btn')[2].click(); await Z(200); document.querySelector('.gx .skip').click(); await Z(500);
        for (const e of document.querySelectorAll('.gx .gq-dp')) e.textContent = '▼ −113만';
        const G = document.querySelector('.gxg'), B = document.querySelector('.gxb').getBoundingClientRect(), T = document.querySelector('.gxt').getBoundingClientRect(), R = document.documentElement.classList.contains('rot');
        const dp = [...document.querySelectorAll('.gx .gq-dp')].map((e) => e.offsetWidth - e.closest('.face').clientWidth);
        return { n: G.children.length, over: G.scrollHeight - G.clientHeight, btn: R ? Math.round(B.left) : Math.round(innerHeight - B.bottom), top: R ? Math.round(innerWidth - T.right) : Math.round(T.top), dp: Math.max(...dp) }; });
      ok(r.n === 30 && r.over <= 1 && r.btn >= 0 && r.top >= 0 && r.dp <= 0 && !errs.length, `v720 ${w}×${h} 서른 장이 밀지 않아도 다 보이고 단추 · 제목이 화면 안`, JSON.stringify([r, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p829')) {
    console.log('— v829 방치 보상 — 받기 하나 · 하루에 몇 번이든 같은 몫');
    for (const [VW, VH] of [[740, 360], [568, 320]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(() => { localStorage.setItem('ifu-s2-agAsk', '3'); const g = window.__s2.g; g.stage().auto = false; if (g.canAttend()) g.attend(); });   // 자동 성장 권유 · 출석 창 · 두목 도전이 끼어들지 않게
      const shown = [];   // 뜬 카드마다 「합쳤어요」 안내가 있었나
      const see = async (ms) => {   // v839 받을 보상이 있으면 같은 카드에서 함께 받는다(「모두 받기」) — 방치 몫만 보려고 그것부터 비운다
        for (let i = 0; ; i++) { await page.evaluate((m) => window.__s2.retTest(m), ms); await page.waitForSelector('#modal:not(.hidden) .ret'); await page.waitForTimeout(300);
          shown.push(await page.evaluate(() => (/받기에 합쳤어요/.test(document.querySelector('#modal .ret-note')?.textContent || '') ? 1 : 0)));
          const more = await page.evaluate(() => { const b = [...document.querySelectorAll('#modal .btn-row .btn')].find((x) => x.textContent === '모두 받기'); b?.click(); return !!b; }); if (!more || i > 8) break; await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(150); }
        return page.evaluate(() => { const g = window.__s2.g, sh = document.querySelector('#modal .sheet'), p = g.S.offline.pending, bs = [...sh.querySelectorAll('.btn-row .btn')], r = bs.map((x) => x.getBoundingClientRect());
          return { b: bs.map((x) => x.textContent).filter((t) => t !== '받고 한 번에 키우기'), t: sh.textContent, note: sh.querySelector('.ret-note')?.textContent || '', x: p?.x, kills: p?.kills, gold: p?.gold, n: +sh.querySelector('.ret-i .ret-n').dataset.n,
            fit: sh.scrollHeight <= sh.clientHeight + 1 && r.length > 0 && r.every((q) => q.top >= 0 && q.bottom <= innerHeight && q.height > 0) }; }); };
      const take = async () => { const r = await page.evaluate(() => { const g = window.__s2.g, w = g.S.wallet.gold; [...document.querySelectorAll('#modal .btn-row .btn')].find((x) => x.textContent === '받기').click(); return [g.S.wallet.gold - w, g.S.offline.pending === null]; }); await page.waitForTimeout(250); return r; };
      // 가) 단추는 「받기」 하나 · 카드의 수 = 받는 수 = 한 배 몫 × 2
      const a = await see(2 * 3600e3), ga = await take(), k2 = 2 * Math.floor(120 * 0.7 * 27);
      ok(a.b.join() === '받기' && !/두 배|광고/.test(a.t) && !a.note && a.x === 2 && a.kills >= k2 && a.kills <= k2 + 40 && a.kills % 2 === 0 && a.n === a.gold && a.gold > 0 && a.fit, `v829 ${VW} 돌아옴 카드 — 단추는 「받기」 하나 · 카드의 수가 곧 받는 수(두 배)`, JSON.stringify([a.b, a.x, a.kills, a.n, a.gold, a.note, a.fit]));
      ok(ga[0] === a.gold && ga[1], `v829 ${VW} 받기 — 카드에 보인 만큼 · 한 번`, JSON.stringify([ga, a.gold]));
      // 나) 같은 날 다섯 번 더 — 늘 두 배(전에는 넷째부터 한 배)
      let n5 = 0; for (let i = 0; i < 5; i++) { const c = await see(30 * 60000), gc = await take(); if (c.b.join() === '받기' && c.x === 2 && c.n === c.gold && gc[0] === c.gold && gc[1] && !c.note) n5++; }
      ok(n5 === 5, `v829 ${VW} 같은 날 다섯 번을 더 받아도 늘 두 배 · 단추 하나`, n5);
      // 다) 「두 배로 받기」를 써 본 세이브 — 받기에 합쳤다는 안내가 세 번까지
      await page.evaluate(() => { window.__s2.g.S.offline.adDay = '20000'; localStorage.removeItem('ifu-s2-retx'); });
      shown.length = 0; let fitN = false; for (let i = 0; i < 4; i++) { const c = await see(30 * 60000); if (i === 0) fitN = c.fit && c.b.join() === '받기'; await take(); }
      ok(/^1110+$/.test(shown.join('')) && fitN, `v829 ${VW} 옛 「두 배로 받기」를 쓰던 세이브엔 합쳤다는 안내 — 세 번까지 · 창이 넘치지 않는다`, shown.join('') + ' ' + fitN);
      // 라) 단추가 하나라 그냥 닫아도(Esc · 바깥 누름) 받는다 — 두고 가는 몫이 없다(전에는 단추가 둘이라 닫으면 안 받은 채였다)
      for (const how of ['esc', 'out']) { const c = await see(30 * 60000), w = await page.evaluate(() => window.__s2.g.S.wallet.gold);
        if (how === 'esc') await page.keyboard.press('Escape'); else await page.mouse.click(4, VH - 4);
        await page.waitForTimeout(300); const e = await page.evaluate((w0) => { const g = window.__s2.g; return [g.S.wallet.gold - w0, g.S.offline.pending === null, document.getElementById('modal').classList.contains('hidden')]; }, w);
        ok(e[0] >= c.gold && e[0] < c.gold * 1.5 && e[1] && e[2], `v829 ${VW} 카드를 그냥 닫아도(${how === 'esc' ? 'Esc' : '바깥 누름'}) 받는다`, JSON.stringify([e, c.gold])); }
      // 마) 자리 비움 설명 창 — 쌓이는 빠르기 · 「두 배로 받기 오늘 N번」이 없다 · 창이 넘치지 않는다
      await page.evaluate(() => window.__s2.idlPop()); await page.waitForSelector('#modal:not(.hidden) .idl-l');
      const ip = await page.evaluate(() => { const sh = document.querySelector('#modal .sheet'), bs = [...sh.querySelectorAll('.btn-row .btn')].map((x) => x.getBoundingClientRect()), R = sh.getBoundingClientRect(); return { t: sh.querySelector('.idl-l').textContent, fit: sh.scrollHeight <= sh.clientHeight + 1 && R.top >= 0 && R.bottom <= innerHeight + 1 && bs.length > 0 && bs.every((r) => r.top >= 0 && r.bottom <= innerHeight) }; });
      ok(/1분에 몹 약 38마리 몫/.test(ip.t) && /몇 번을 비워도 줄지 않아요/.test(ip.t) && /최대 12시간/.test(ip.t) && !/두 배로 받기|70%|광고/.test(ip.t) && ip.fit, `v829 ${VW} 자리 비움 설명 — 쌓이는 빠르기 · 하루 횟수 말이 없다 · 창이 넘치지 않는다(568×320은 전에 46px 넘쳤다)`, JSON.stringify(ip));
      ok(!errs.length, `v829 ${VW} 콘솔 오류 없음`, errs.slice(0, 3).join(' | ')); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p724')) {
    console.log('— v724 요괴록 짐승 그림');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = []; g.stage().auto = false; g.bossFight = null; g.stage().top = 200;
      for (let ch = 1; ch <= 20; ch++) { g.stage().idx = ch * 10 - 5; S.openKey('hero:0'); await Z(30); S.openKey('mx:0'); await Z(90); const pick = [...document.querySelectorAll('#wb button')].find((x) => x.textContent.trim().startsWith(`${ch}장`)); pick?.click(); await Z(90);
        for (const im of document.querySelectorAll('.mx-art.bst img')) { im.loading = 'eager'; for (let k = 0; k < 60 && !im.naturalWidth; k++) await Z(50); const q = im.getBoundingClientRect(), p = im.parentNode.getBoundingClientRect(); o.push([ch, im.getAttribute('src').match(/z\d+[ab]/)?.[0], im.naturalWidth, getComputedStyle(im).objectFit === 'contain' && q.width <= p.width + 1 && q.height <= p.height + 1 ? 0 : 1]); } }
      return o; });
    const seen = new Set(r.map((x) => x[1])); ok(seen.size === 39 && r.every((x) => x[2] > 100 && x[3] === 0) && !errs.length, 'v724 · v799 짐승 그림 39장이 모두 있고 칸 밖으로 넘치지 않는다', JSON.stringify([seen.size, r.filter((x) => x[2] <= 100 || x[3]), errs]));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p725')) {
    console.log('— v725 병기 · 동료 · 영물 뽑기권 알림점');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, W = g.S.wallet, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}, sub = (nm) => [...document.querySelectorAll('#panel-body .subtabs button')].find((x) => x.textContent.trim() === nm), dot = (e) => (e?.classList.contains('dot-on') ? e.dataset.dot : ''); g.stage().auto = false;
      W['ticket:weapon'] = 9; W['ticket:pal'] = 30; W['ticket:relic'] = 0; S.openKey('hero:0'); await Z(1300); const side = () => dot(document.querySelector('#ptabs button[data-tab="grow"]')) || dot([...document.querySelectorAll('#ptabs button')].find((x) => x.textContent.trim() === '동료')); o.side = side();
      S.openKey('grow:0'); await Z(1300); o.sub = ['병기', '동료', '영물'].map((n) => dot(sub(n))); S.openKey('grow:1'); await Z(1300); S.openKey('hero:0'); await Z(1300); o.seen = side(); W['ticket:pal'] = 45; await Z(200); S.openKey('hero:1'); await Z(1300); o.again = side(); return o; });
    ok(r.side === 'gold' && r.sub.join() === ',gold,' && r.seen === '' && r.again === 'gold' && !errs.length, 'v725 10장이면 금빛 점 · 보면 꺼지고 · 10장 더 모이면 다시', JSON.stringify([r, errs]));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p727')) {
    console.log('— v727 무공 강화 모두 올리기');
    for (const [VW, VH] of [[740, 360], [667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}; g.stage().auto = false; g.S.hero.lv = 45; g.dirtyStats = true; S.openKey('hero:4'); await Z(250);
        const b = document.querySelector('.sk-auto'), R = b.getBoundingClientRect(), C = document.querySelector('.sk-th').getBoundingClientRect(), q = document.querySelector('.sk-reset').getBoundingClientRect(); o.fit = R.right <= C.right + 1 && R.left >= C.left && R.height >= 34 && b.scrollWidth <= b.clientWidth + 1 && (R.left >= q.right || R.top >= q.bottom);
        const p0 = g.power(); b.click(); await Z(250); o.used = g.treePts().used; o.up = g.power() > p0; o.t = [...document.querySelectorAll('.toast, #toast, [class*=toast]')].map((x) => x.textContent).join(' ');
        g.hero.kitState().tree = {}; g.S.hero.lv = 1; g.dirtyStats = true; S.openKey('hero:0'); await Z(100); S.openKey('hero:4'); await Z(200); o.off = document.querySelector('.sk-auto').disabled; g.S.hero.lv = 45; g.dirtyStats = true; const K = g.hero.kitState(), sl = K.slots.slice(); g.treeUp(sl[0], 'pow'); K.slots = sl.slice(1); S.openKey('hero:0'); await Z(100); S.openKey('hero:4'); await Z(200); document.querySelector('.sk-reset').click(); await Z(200); o.idle = /안 낀 무공에 1점/.test(document.querySelector('#modal .sheet').textContent); K.slots = sl; return o; });
      ok(r.fit && r.used > 10 && r.up && r.idle && /낀 무공에 \d+점 · 전투력 \+/.test(r.t) && r.off && !errs.length, `v727 ${VW} 모두 올리기 — 점수를 쓰고 세진다 · 점수가 없으면 꺼짐`, JSON.stringify([r, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p729')) {
    console.log('— v729 돌아오면 자동 성장이 전직까지');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 60; g.dirtyStats = true; g.S.offline.lastSeen -= 3 * 3600e3; g.S.offline.clockMax -= 3 * 3600e3; localStorage.setItem('ifu.s2.save', g.save()); localStorage.setItem('ifu.s2.opt', JSON.stringify({ autoGrow: true })); localStorage.setItem('ifu.s2.coach', 'done'); window.__s2.freeze(); });
    await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .ret', { timeout: 15000 });
    const r = await page.evaluate(() => ({ adv: window.__s2.g.S.hero.adv, t: document.querySelector('#modal .ret').textContent })); const dark = await page.evaluate(() => { const d = document.querySelector('.jb-ban'); return d ? getComputedStyle(d).backgroundColor : 'gone'; }); await page.waitForFunction(() => !document.querySelector('.jb-ban'), null, { timeout: 8000 });
    await page.click('#modal .btn-row .btn >> nth=0'); await page.waitForTimeout(200);
    ok((dark === 'gone' || /0\.94/.test(dark)) && r.adv === 1 && /1차 전직/.test(r.t) && (await page.evaluate(() => window.__s2.g.S.offline.pending)) === null && !errs.length, 'v729 비운 사이 레벨이 닿은 전직 — 카드에 「1차 전직」 · 연출 뒤 받기가 눌린다', JSON.stringify([dark, r.adv, errs]));
    await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p730')) {
    console.log('— v730 토벌 소탕');
    for (const [VW, VH] of [[740, 360], [667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}; g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; g.S.chb = { 1: 1, 2: 1, 3: 1 }; g.raidState().star = { 1: 3, 2: 2, 3: 3 }; S.openKey('raid:0'); await Z(300);
        const cs = [...document.querySelectorAll('.rd-card')]; o.sw = cs.map((c) => !!c.querySelector('.rd-sw')); o.fit = [...document.querySelectorAll('.rd-btns .btn')].every((b) => { const R = b.getBoundingClientRect(), C = b.closest('.rd-card').getBoundingClientRect(); return R.right <= C.right + 1 && R.left >= C.left && b.scrollWidth <= b.clientWidth + 1 && R.height >= 34; });
        for (let i = 0; i < 2; i++) { document.querySelector('.rd-sw').click(); await Z(200); } o.left = g.raidLeft(); o.off = document.querySelector('.rd-sw').disabled; o.open = document.getElementById('panel').classList.contains('open'); o.t = /소탕 — 뽑기권 2 · 강화석 10/.test(document.body.textContent); return o; });
      ok(r.sw.join() === 'true,false,true' && r.fit && r.left === 0 && r.off && r.open && r.t && !errs.length, `v730 ${VW} ★3 두목에만 소탕 · 단추가 칸 안 · 두 번이면 끝`, JSON.stringify([r, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p731')) {
    console.log('— v731 모두 대결');
    for (const [VW, VH] of [[740, 360], [667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}; g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; S.openKey('rival:1'); await Z(300);
        const b = document.querySelector('.duel-all'), R = b.getBoundingClientRect(), H = document.querySelector('.duel-head').getBoundingClientRect(), w = document.querySelector('.duel-tp').getBoundingClientRect().width; o.fit = R.right <= H.right + 1 && R.height >= 34 && b.scrollWidth <= b.clientWidth + 1 && w > 60 && H.height < 50; b.click(); await Z(300);
        const sh = document.querySelector('#modal:not(.hidden) .sheet'), k = sh?.querySelector('.btn-row .btn').getBoundingClientRect(); o.rows = sh?.querySelectorAll('.duel-sum > div').length; o.h = sh?.querySelector('h2').textContent; o.in = !!k && k.bottom <= innerHeight && sh.scrollHeight <= sh.clientHeight + 1; sh?.querySelector('.btn-row .btn').click(); await Z(300); o.off = document.querySelector('.duel-all').disabled; return o; });
      ok(r.fit && r.rows === 5 && /대결 5번 — \d승 \d패/.test(r.h) && r.in && r.off && !errs.length, `v731 ${VW} 남은 대결을 한꺼번에 · 결과가 화면 안 · 다 쓰면 꺼짐`, JSON.stringify([r, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p732')) {
    console.log('— v732 동행 빈 자리');
    for (const [VW, VH] of [[740, 360], [667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}; g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; S.openKey('party:0'); await Z(300);
        const names = () => [...document.querySelectorAll('.pt-slot:not(.pt-empty) b')].map((x) => x.textContent), best = g.partyBots().sort((x, y) => y.pw - x.pw).map((x) => x.name), e = document.querySelector('.pt-empty'), m = document.querySelector('.pt-me').getBoundingClientRect(), R = e.getBoundingClientRect();
        o.same = Math.abs(R.height - m.height) < 2 && Math.abs(R.width - m.width) < 2; o.tag = e.tagName; e.click(); await Z(200); document.querySelector('.pt-empty').click(); await Z(200); o.names = names().slice(1).join(); o.best = best.slice(0, 2).join(); o.left = document.querySelectorAll('.pt-empty').length; return o; });
      ok(r.same && r.tag === 'BUTTON' && r.names === r.best && r.left === 0 && !errs.length, `v732 ${VW} 빈 자리를 누르면 가장 센 동료부터`, JSON.stringify([r, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p733')) {
    console.log('— v733 월드보스 소탕');
    for (const [VW, VH] of [[740, 360], [667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}; S.freeze?.(); g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; S.openKey('rival:0'); await Z(200); const bs = () => [...document.querySelectorAll('#wb .wb-go .btn')]; o.b0 = bs().map((x) => x.textContent).join();
        g.wbossFight(); g.feed.length = 0; S.openKey('rival:1'); S.openKey('rival:0'); await Z(200); o.b1 = bs().map((x) => x.textContent).join(); const H = document.querySelector('.wb-hero').getBoundingClientRect(); o.fit = bs().every((x) => { const R = x.getBoundingClientRect(); return R.height >= 44 && R.right <= H.right && R.bottom <= H.bottom + 1 && x.scrollWidth <= x.clientWidth + 1; }); const t = g.S.wb.total; bs()[1].click(); await Z(200); o.x = g.S.wb.total / t; o.b2 = bs().map((x) => x.textContent).join(); o.left = document.querySelector('.wb-tries').dataset.left; return o; });
      ok(r.b0 === '도전' && r.b1 === '도전,소탕 2번' && r.fit && r.x === 3 && r.b2 === '도전' && r.left === '0' && !errs.length, `v733 ${VW} 한 번 친 뒤에만 「소탕」 · 누르면 남은 번이 끝`, JSON.stringify([r, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p735')) {
    console.log('— v735 오늘 할 일 한 번에');
    for (const [VW, VH] of [[740, 360], [667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}; S.freeze?.(); g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; S.openKey('today:0'); await Z(250);
        const b = document.querySelector('.td-all .btn'); o.h = b.getBoundingClientRect().height; b.click(); await Z(300); const sh = document.querySelector('#modal:not(.hidden) .sheet'), k = sh.querySelector('.btn-row .btn').getBoundingClientRect(); o.t = [...sh.querySelectorAll('.td-sum b')].map((x) => x.textContent).join(); o.left = sh.querySelector('.note').textContent; o.fit = k.bottom <= innerHeight && sh.scrollHeight <= sh.clientHeight + 1 && [...sh.querySelectorAll('.td-sum > div')].every((x) => x.scrollWidth <= x.clientWidth + 1); sh.querySelector('.btn-row .btn').click(); await Z(200); o.duel = g.S.pvp.used; return o; });
      ok(r.h >= 33 && /출석/.test(r.t) && /대결/.test(r.t) && /^남은 것 — .*월드보스/.test(r.left) && r.fit && r.duel === 5 && !errs.length, `v735 ${VW} 단추 하나로 · 결과와 남은 것이 화면 안`, JSON.stringify([r, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p736')) {
    console.log('— v736 자판');
    const ctx = await b.newContext({ viewport: { width: 1280, height: 720 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(400); await page.keyboard.press('Escape'); await page.keyboard.press('3'); await page.mouse.click(3, 3); await page.waitForTimeout(200);
    ok(await page.isVisible('#modal .jobcard'), 'v736 직업을 고르기 전에는 Esc · 바깥 누름으로 닫히지 않는다');
    await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.evaluate(() => { const S = window.__s2; S.g.stage().auto = false; S.g.S.hero.lv = 60; S.g.dirtyStats = true; });
    const tab = () => page.evaluate(() => (!document.body.classList.contains('winopen') ? '' : (document.querySelector('#panel-head')?.textContent || '').trim().slice(0, 3))), sub = () => page.evaluate(() => document.querySelector('#panel-body .subtabs button.on, #panel-body .subtabs button.active')?.textContent || ''), seen = [];
    for (const k of '12345678') { await page.keyboard.press(k); await page.waitForTimeout(150); seen.push(await tab()); } ok(seen.every(Boolean) && new Set(seen).size >= 6, 'v736 숫자 1–8 — 창이 바뀌며 열린다', seen.join());
    await page.keyboard.press('Escape'); await page.evaluate(() => { const d = document.createElement('div'); d.className = 'gx'; d.id = 'tgx'; document.body.append(d); }); await page.keyboard.press('2'); await page.waitForTimeout(150); ok(!(await tab()), 'v736 덮은 연출 뒤에서는 창이 열리지 않는다'); await page.evaluate(() => document.getElementById('tgx').remove());
    await page.keyboard.press('5'); await page.waitForTimeout(150); const s0 = await sub(); await page.keyboard.press('ArrowRight'); await page.waitForTimeout(150); const s1 = await sub(); await page.keyboard.press('ArrowLeft'); await page.waitForTimeout(150); const s2 = await sub(); ok(s0 && s1 !== s0 && s2 === s0, 'v736 창 안 ← → 옆 칸', [s0, s1, s2].join());
    await page.keyboard.press('Escape'); await page.waitForTimeout(150); ok(!(await tab()), 'v736 Esc 닫기');
    await page.evaluate(() => window.__s2.openKey('mission:3')); await page.waitForTimeout(200); ok(await page.evaluate(() => /Shift/.test(document.getElementById('wb').textContent)), 'v736 설정에 자판 안내'); ok(!errs.length, 'v736 오류 없음', errs.join('|')); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p737')) {
    console.log('— v737 오늘 점');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}; g.stage().auto = false; const dot = () => S.dots()['today:0'] || '';
      S.openKey('mail:0'); await Z(150); o.low = dot(); g.S.hero.lv = 60; g.dirtyStats = true; o.on = dot(); o.tab = !![...document.querySelectorAll('#panel-body .subtabs button')].find((b) => b.textContent === '오늘')?.classList.contains('dot-on'); S.openKey('today:0'); await Z(150); S.openKey('mail:0'); await Z(150); o.seen = dot(); return o; });
    ok(r.low === '' && r.on === 'gold' && r.tab && r.seen === '' && !errs.length, 'v737 할 일이 남았으면 금빛 점 · 열어 보면 오늘은 꺼짐', JSON.stringify([r, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p738')) {
    console.log('— v738 싸우는 중 띠');
    for (const [VW, VH] of [[1280, 720], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}; g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; g.S.chb = { 1: 1, 2: 1 };
        const box = () => { const w = document.querySelector('#wb'), W = w.getBoundingClientRect(); return [...w.children].filter((x) => !x.classList.contains('bfw-note')).slice(0, 5).map((x) => { const R = x.getBoundingClientRect(); return [Math.round((R.left - W.left) / W.width * 20), Math.round((R.right - W.left) / W.width * 20)].join('-'); }).join(); };
        for (const k of ['content:0', 'raid:0', 'content:1', 'party:0', 'rival:0']) { g.bossFight = null; S.openKey('hero:0'); S.openKey(k); await Z(150); const a = box(); g.stage().kills = 999; g.challenge(); Object.assign(g.bossFight.def, { raid: 1, chb: 1 }); for (const m of g.bossFight.mobs) m.hp = m.st.hp = 1e15; S.openKey('hero:0'); S.openKey(k); await Z(150); const c = box(), n = document.querySelector('.bfw-note'), W = document.querySelector('#wb').getBoundingClientRect(); const full = !!n && n.getBoundingClientRect().width > W.width * 0.94; g.bossFight = null; g.feed.length = 0; await Z(500); o[k] = a === c && full ? 1 : `${a}|${c}|${n ? Math.round(n.getBoundingClientRect().width) : 'x'}/${Math.round(W.width)}|${document.querySelector('#wb').firstElementChild.className}`; } return o; });
      ok(Object.values(r).every((x) => x === 1), `v738 ${VW} 띠가 떠도 아래 짜임은 그대로 · 띠는 한 줄 전체`, JSON.stringify([r, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p739')) {
    console.log('— v739 출석한 김에');
    for (const [VW, VH] of [[667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; S.openKey('attend:0'); }); await page.waitForTimeout(200);
      await page.click('#wb .btn:text-is("출석")'); await page.click('#modal .btn:text-is("출석")'); await page.waitForSelector('#att-all'); await page.waitForTimeout(400);
      const f = await page.evaluate(() => { const a = document.getElementById('att-all').getBoundingClientRect(), k = document.getElementById('att-ok').getBoundingClientRect(); return a.right <= k.left + 1 && Math.abs(a.top - k.top) < 2 && a.height >= 38 && k.bottom <= innerHeight; });
      await page.evaluate(() => { const g = window.__s2.g; g.stage().kills = 999; g.challenge(); Object.assign(g.bossFight.def, { raid: 1, chb: 1 }); for (const m of g.bossFight.mobs) m.hp = 1e15; window.__tn = 0; new MutationObserver((L) => { for (const m of L) for (const n of m.addedNodes) if (/싸움이 끝나면 바로/.test(n.textContent || '')) window.__tn++; }).observe(document.body, { childList: true, subtree: true, characterData: true }); document.getElementById('att-all').click(); }); await page.waitForTimeout(2600);
      const w = await page.evaluate(() => [!!window.__s2.g.bossFight, !document.querySelector('.td-sum'), window.__s2.g.S.pvp?.used || 0, window.__tn]);
      await page.evaluate(() => { const g = window.__s2.g; document.querySelector('#panel-close')?.click(); g.bossFight = null; }); const s = await page.waitForSelector('#modal:not(.hidden) .td-sum', { timeout: 15000 }).then(() => true, () => false);
      ok(f && w[0] && w[1] && w[2] === 0 && w[3] === 1 && s && await page.evaluate(() => window.__s2.g.S.pvp.used === 5) && !errs.length, `v739 ${VW} 출석 뒤 「오늘 할 일 모두 하기」 · 토벌 중이면 끝나고`, JSON.stringify([f, w, s, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p740')) {
    console.log('— v740 안 받은 방치 보상 — 「받을 보상」에 남는다 · v829 카드를 닫으면 받는다');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const pend = () => page.evaluate(() => { const g = window.__s2.g; g.S.offline.pending = { ms: 7200e3, huntMin: 60, kills: 500, exp: 100, gold: 777000, x: 2, capped: false }; }), title = () => page.evaluate(() => document.querySelector('#modal:not(.hidden) h2')?.textContent || '');
    const gold = () => page.evaluate(() => window.__s2.g.S.wallet.gold), left = () => page.evaluate(() => !!window.__s2.g.S.offline.pending);
    await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.canAttend()) g.attend(); });   // 출석 창이 끼어들지 않게
    // 카드가 뜨지 못한 채 남은 몫(껐다 켬 · 다른 창에 밀림)은 「받을 보상」에 남는다 → v839 칩을 누르면 바로 받는다
    await pend(); await page.waitForTimeout(1300); const has = await page.evaluate(() => window.__s2.rcNames().includes('방치 보상')), g0 = await gold(); await page.click('#rc'); await page.waitForTimeout(200); const d = [await gold() - g0, await left()], t2 = await title();
    ok(has && d[0] >= 777000 && d[0] < 1554000 && !d[1] && !t2, 'v740 안 받은 몫은 「받을 보상」에 남고 칩을 누르면 한 번에 받는다(v829 늘 같은 몫)', JSON.stringify([has, d, t2]));
    // 카드 — v829 단추가 하나라 Esc로 닫으면 받는다(전에는 단추가 둘이라 안 받은 채 닫혔다)
    const card = async () => { await pend(); await page.evaluate(() => window.__s2.retTest(0)); await page.waitForSelector('#modal:not(.hidden) .ret'); await page.waitForTimeout(400); return [await title(), await page.evaluate(() => [...document.querySelectorAll('#modal .btn-row .btn')].map((x) => x.textContent).join())]; };
    const c1 = await card(), g1 = await gold(); await page.keyboard.press('Escape'); await page.waitForTimeout(200); const d1 = [await gold() - g1, await left(), await title()];
    ok(c1[0] === '돌아오셨군요' && /^(모두 )?받기$/.test(c1[1]) && d1[0] >= 777000 && d1[0] < 1554000 && !d1[1] && !d1[2], 'v829 카드를 닫으면(Esc) 받는다 — 한 번만', JSON.stringify([c1, d1]));
    // 카드의 받기 단추
    const c2 = await card(), g2 = await gold(); await page.click('#modal .btn-row .btn.primary'); const d2 = [await gold() - g2, await left(), await title()];
    ok(/^(모두 )?받기$/.test(c2[1]) && d2[0] >= 777000 && d2[0] < 1554000 && !d2[1] && !d2[2] && !errs.length, 'v740 받기 — 한 번만 · 바로 닫힌다', JSON.stringify([c2, d2, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p742')) {
    console.log('— v742 모두 하기에 문파 출석');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    await page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; window.__chk = 0; Object.defineProperty(S.net, 'online', { get: () => true, configurable: true }); S.net.uid = 'me'; const G = { id: 'K7Q2MX', name: '청운검문', owner: 'me', exp: 0, members: { me: '나' }, memberIds: ['me'] }; S.net.guildGet = async () => G; S.net.guildCheckin = async () => { window.__chk++; }; g.setGuild(G.id); S.guildState.g = G; S.openKey('today:0'); });
    await page.waitForTimeout(300); await page.click('.td-all .btn'); await page.waitForSelector('.td-sum'); await page.waitForTimeout(1500);
    const lf = await page.evaluate(() => { const g = window.__s2.g; return [/받을 보상/.test(document.querySelector('.td-sum').textContent), g.mailCan(), g.passCan(), g.festCan(), g.lvBoxCan(), +g.dex().can]; }); ok(lf[0] && lf.slice(1).every((x) => x === 0), 'v747 「모두 하기」 뒤엔 받을 것이 남지 않는다 — 우편 · 패스 · 축제 · 봇짐 · 도감', JSON.stringify(lf));
    const v = await page.evaluate(() => [/문파 출석/.test(document.querySelector('.td-sum').textContent), !/문파 출석/.test(document.querySelector('#modal .note').textContent), window.__chk]); ok(v[0] && v[1] && v[2] === 1 && !errs.length, 'v742 결과 창에 문파 출석 · 서버로 한 번', JSON.stringify([v, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p743')) {
    console.log('— v743 무림에서 받을 것');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const due = () => page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; g.pvpWeekReward(); const P = g.S.pvp ??= {}; P.lastWk = 1; P.lastBest = 1300; P.lastGot = null; S.guildState.wbLast = { me: 3 }; g.S.wbGot = {}; });
    await due(); await page.waitForTimeout(1300); const t = await page.evaluate(() => window.__s2.rcNames().join()), w0 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'] || 0);
    await page.click('#rc'); await page.waitForTimeout(200); const v = await page.evaluate(() => { const S = window.__s2, g = S.g; return [g.S.wallet['ticket:gear'] || 0, !g.pvpWeekReward(), Object.values(g.S.wbGot || {}).includes(3)]; });
    ok(/지난주 대결/.test(t) && /지난주 월드보스/.test(t) && v[0] > w0 && v[1] && v[2], 'v743 「받을 보상」에 지난주 대결 · 월드보스 — 모두 받기', JSON.stringify([w0, v]));
    const gw = await page.evaluate(() => { const S = window.__s2, g = S.g; Object.defineProperty(S.net, 'online', { get: () => true, configurable: true }); S.net.uid = 'me'; g.setGuild('K7Q2MX'); const G = { id: 'K7Q2MX', name: '청운검문', owner: 'me', exp: 0, members: { me: '나' }, memberIds: ['me'] }; S.net.guildGet = async () => G; S.guildState.g = G; S.guildState.war = { last: { week: '2900', n: 1, us: 500, res: 'win', pts: { me: 500 } } }; return true; });
    await page.waitForTimeout(1300); const t2 = await page.evaluate(() => window.__s2.rcNames().join()); await page.evaluate(() => { document.getElementById('rc').click(); }); const gg = await page.evaluate(() => { const W = window.__s2.g.S.gwar; return [W.got, W.lgot]; });
    ok(gw && /문파 겨루기/.test(t2) && gg.every((x) => x === '2900'), 'v744 문파 겨루기 · 칠파 회전도 모두 받기', JSON.stringify([t2, gg]));
    await due(); const a = await page.evaluate(() => { const S = window.__s2; S.agRun(Date.now()); return [!S.g.pvpWeekReward(), Object.values(S.g.S.wbGot || {}).includes(3)]; });
    ok(a[0] && a[1] && !errs.length, 'v743 자동 성장도 받는다', JSON.stringify([a, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p745')) {
    console.log('— v745 교환소 모두 바꾸기');
    for (const [VW, VH] of [[667, 375], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const none = await page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; S.openKey('shop:1'); return ![...document.querySelectorAll('#wb .btn')].some((x) => x.textContent === '모두 바꾸기'); });
      await page.evaluate(() => { const S = window.__s2; S.g.exEarn('fame', 3000); S.openKey('today:0'); S.openKey('shop:1'); }); await page.waitForTimeout(300);
      const f = await page.evaluate(() => { const b = [...document.querySelectorAll('#wb .btn')].find((x) => x.textContent === '모두 바꾸기'), r = b.getBoundingClientRect(), row = b.closest('.row'), t = row.querySelector('.name').getBoundingClientRect(); return { h: r.height, in: r.right <= innerWidth, t: t.width > 60 && t.right <= r.left + 1, w: row.scrollWidth - row.clientWidth }; });
      await page.click('#wb .btn:text-is("모두 바꾸기")'); await page.waitForTimeout(200);
      const v = await page.evaluate(() => { const g = window.__s2.g; return [g.exCoin('fame'), g.exState('fame').some((x) => x.can), [...document.querySelectorAll('#wb .btn')].some((x) => x.textContent === '모두 바꾸기')]; });
      ok(none && f.in && f.t && f.h >= 32 && f.h < 60 && f.w <= 1 && v[0] < 3000 && !v[1] && !v[2] && !errs.length, `v745 ${VW} 살 것이 있을 때만 「모두 바꾸기」 · 한 번에`, JSON.stringify([none, f, v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p746')) {
    console.log('— v746 축제 교환소 모두 바꾸기');
    const ctx = await b.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const none = await page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; g.festSt().fc = 0; S.openKey('fest:0'); return ![...document.querySelectorAll('#wb .btn')].some((x) => x.textContent === '모두 바꾸기'); });
    await page.evaluate(() => { const S = window.__s2; S.g.festSt().fc = 400; S.openKey('today:0'); S.openKey('fest:0'); }); await page.click('#wb .btn:text-is("모두 바꾸기")'); await page.waitForTimeout(200);
    const v = await page.evaluate(() => { const g = window.__s2.g; return [g.festSt().fc, [...document.querySelectorAll('#wb .btn')].some((x) => x.textContent === '모두 바꾸기')]; });
    const t = await page.evaluate(async () => { const S = window.__s2; let seen = ''; new MutationObserver(() => { const m = /지난 축제에서 남은 물건[^<]*/.exec(document.body.textContent); if (m) seen = m[0]; }).observe(document.body, { childList: true, subtree: true, characterData: true }); const F = S.g.festSt(); F.fc = 90; F.slot = -5; F.buy = {}; S.g.festSt(); await new Promise((r) => setTimeout(r, 1500)); return seen.slice(0, 60); });
    ok(none && v[0] === 10 && !v[1], 'v746 살 것이 있을 때만 · 한 번에', JSON.stringify([none, v])); ok(/90개를 바꿨어요 — .+ 2/.test(t) && !errs.length, 'v746 축제가 바뀌면 바꾼 것을 알린다', JSON.stringify([t, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p747')) {
    console.log('— v747 모두 받기에 길잡이 · 두목 도감');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const can = await page.evaluate(async () => { const { guideCurrent } = await import(new URL('js/s2/tables/missions.js', location.href).href); const g = window.__s2.g; g.stage().auto = false; const R = (g.S.raid ??= { star: {}, best: {} }); g.S.chb ??= {}; for (let c = 1; c <= 20; c++) { R.star[c] = 3; g.S.chb[c] = 1; } const id = guideCurrent(g.S.q.guide)?.id; g.S.q.guide[id] = { ...(g.S.q.guide[id] || {}), done: true }; return [g.dex().can, id]; });
    await page.waitForTimeout(1300); const t = await page.evaluate(() => window.__s2.rcNames().join()); await page.click('#rc'); await page.waitForTimeout(200);
    const v = await page.evaluate((id) => { const g = window.__s2.g; return [g.dex().can, !!g.S.q.guide[id]?.got, g.S.dexGot]; }, can[1]);
    ok(can[0] && can[1] && /길잡이/.test(t) && /두목 도감/.test(t) && !v[0] && v[1] && v[2] > 1 && !errs.length, 'v747 목록에 보이고 한 번에 받는다', JSON.stringify([can, v, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p749')) {
    console.log('— v749 잘리던 글자');
    for (const [VW, VH] of [[667, 375], [844, 390], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (n) => new Promise((r) => setTimeout(r, n)), cut = (q) => [...document.querySelectorAll(q)].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent.slice(0, 30)); g.stage().auto = false; g.S.hero.lv = 130; g.dirtyStats = true; g.S.chb ??= {}; const R = (g.S.raid ??= { star: {}, best: {} }); R.best ??= {}; g.stage().top = 200; for (let c = 1; c <= 20; c++) { g.S.chb[c] = 1; R.star[c] = 3; R.best[c] = 37600; (g.S.chbAt ??= {})[c] = Date.UTC(2026, 11, 28); }
        S.openKey('dex:0'); await Z(200); const a = cut('.dex-t > small'); g.pvpFight(0); S.openKey('rival:1'); await Z(250);
        const W = [...document.querySelectorAll('.duel-opp')].map((o) => { const p = o.querySelector('.duel-who').getBoundingClientRect(), c = o.getBoundingClientRect(), n = o.querySelector('.duel-oi').getBoundingClientRect(); return p.width > 20 && p.left >= c.left && p.top >= c.top && p.right <= n.left + 1; }); return { a, n: cut('.duel-oi b'), W }; });
      ok(!v.a.length && !v.n.length && v.W.length === 3 && v.W.every(Boolean) && !errs.length, `v749 ${VW} 도감 기록 · 대결 상대 이름이 안 잘린다 · 「연습」이 초상 위에`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p750')) {
    console.log('— v750 짓눌린 단추');
    for (const [VW, VH] of [[667, 375], [740, 360], [844, 390], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.hero.lv = 60; g.S.wallet['ticket:exped'] = 122; S.openKey('content:2'); await new Promise((r) => setTimeout(r, 500)); const row = document.querySelector('.dg-xt'), bt = row.querySelector('.btn'), r = bt.getBoundingClientRect(), c = row.getBoundingClientRect(), n = row.querySelector('.name').getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), in: r.right <= c.right + 1 && r.bottom <= c.bottom + 1, name: Math.round(n.width), cut: bt.scrollWidth > bt.clientWidth + 1,
        small: [...document.querySelectorAll('#wb .btn')].filter((e) => { const q = e.getBoundingClientRect(); return q.width && q.width < 40; }).map((e) => e.textContent) }; });
      ok(v.w >= 80 && v.h >= 34 && v.h < 60 && v.in && v.name >= 80 && !v.cut && !v.small.length && !errs.length, `v750 ${VW} 「남는 원정권 바꾸기」 단추가 제 크기`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p751')) {
    console.log('— v751 지난주 문파 보상');
    const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const set = (mine) => page.evaluate((mine) => { const S = window.__s2, g = S.g, lw = S.wkStr(Date.now() - 7 * 864e5), wk = S.wkStr(Date.now()); g.stage().auto = false; Object.defineProperty(S.net, 'online', { get: () => true, configurable: true }); S.net.uid = 'me'; g.setGuild('K7Q2MX'); const G = { id: 'K7Q2MX', name: '청운검문', owner: 'me', exp: 0, members: { me: '나', x: '남' }, memberIds: ['me', 'x'] }; S.net.guildGet = async () => G;
      for (const k of ['graid', 'gtrain', 'wbCom']) delete g.S[k]; const who = mine ? 'me' : 'x'; Object.assign(S.guildState, { g: G, at: Date.now() + 9e6, for: 'K7Q2MX', war: null, wbLast: { me: mine ? 3 : 0 }, wbLastSum: 9e9, raid: { week: wk, lv: 0, dmg: {}, names: {}, last: { week: lw, lv: 10, dmg: { [who]: 1e9 } } }, train: { week: wk, pts: {}, names: {}, last: { week: lw, pts: { [who]: 999 } } } }); g.S.wbGot = { [lw]: 3 }; }, mine);
    const list = () => page.evaluate(() => window.__s2.rcNames().join());
    await set(false); await page.waitForTimeout(1300); const l0 = await list(); await page.evaluate(() => document.getElementById('rc').click());
    await set(true); await page.waitForTimeout(1300); const l1 = await list(), w0 = await page.evaluate(() => window.__s2.g.S.wallet['ticket:gear'] || 0);
    await page.evaluate(() => document.getElementById('rc').click()); await page.waitForTimeout(200); const v = await page.evaluate(() => { const g = window.__s2.g; return [g.S.wallet['ticket:gear'] || 0, g.graidClaimed(true), g.gtrainGot(true), g.wbCommunityGot(true), g.graidState().claimed]; });
    ok(!/지난주/.test(l0) && ['공동 토벌', '문파 토벌', '문파 수련'].every((x) => l1.includes(`지난주 ${x}`)) && v[0] > w0 && v[1] > 0 && v[2] && v[3] > 0 && v[4] === 0 && !errs.length, 'v751 지난주에 보탠 사람만 못 받은 단계를 모두 받기로', JSON.stringify([l0.slice(0, 80), l1.slice(0, 160), w0, v, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p752')) {
    console.log('— v752 돌아온 무인');
    for (const [VW, VH] of [[667, 375], [740, 360], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(async () => { const S = window.__s2; localStorage.setItem('ifu.s2.coach', 'done'); const G = S.g, T = Date.now() - 10 * 864e5; S.freeze(); G.S.newsV = 9999; G.S.hero.lv = 40; G.now = T; G.S.offline.pending = null; G.S.offline.lastSeen = G.S.offline.clockMax = T; localStorage.setItem('ifu.s2.save', G.save()); });
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .ret-back', { timeout: 9000 }).catch(() => {});
      const v = await page.evaluate(() => { const e = document.querySelector('#modal .ret-back'), sh = document.querySelector('#modal .sheet').getBoundingClientRect(), B = [...document.querySelectorAll('#modal .btn')].map((x) => x.getBoundingClientRect()), r = e?.getBoundingClientRect(); return { t: e?.textContent, in: !!r && r.left >= sh.left && r.right <= sh.right && r.bottom <= innerHeight, bt: B.length && B.every((q) => q.bottom <= innerHeight && q.height >= 34) }; });
      ok(/^10일 만에 돌아온 선물 — 뽑기권 40 · 시간 티켓 20 · 강화석 300/.test(v.t || '') && v.in && v.bt && !errs.length, `v752 ${VW} 돌아온 보상 카드에 선물 한 줄 · 단추가 화면 안`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p754')) {
    console.log('— v754 흐린 글자');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, out = []; g.stage().auto = false; g.S.hero.lv = 60; g.S.realm.lv = 30; const P = (s) => (s.match(/[\d.]+/g) || [0, 0, 0, 0]).map(Number), lum = (c) => { const f = (q) => { q /= 255; return q <= 0.03928 ? q / 12.92 : ((q + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); }; let n = 0;
      for (const [k, q] of [['grow:1', '.coll-tile.no b, .coll-tile.no small, .coll-tile.no .tr-t'], ['grow:2', '.coll-tile.no b, .rs-m i'], ['grow:3', '.rl2-ln.none b, .rl2-ln.none em'], ['look:0', '.lk-t.no small'], ['today:0', '.td-row .desc']]) { S.openKey(k); await new Promise((r) => setTimeout(r, 650)); for (const e of document.querySelectorAll('#wb :is(' + q + ')')) { if (!e.offsetWidth || !e.textContent.trim()) continue; n++; let op = 1; for (let x = e; x; x = x.parentElement) op *= +getComputedStyle(x).opacity; const f = P(getComputedStyle(e).color), a = (f[3] ?? 1) * op, bg = [32, 28, 23], c = bg.map((b, i) => b * (1 - a) + f[i] * a), r = (lum(c) + 0.05) / (lum(bg) + 0.05); if (r < 3) out.push([k, e.className || e.tagName, +r.toFixed(1)]); } } return { n, out: out.slice(0, 6) }; });
    ok(v.n > 20 && !v.out.length && !errs.length, 'v754 안 가진 것 · 빈 줄 · 끝낸 줄의 글자도 읽힌다(대비 3 이상)', JSON.stringify([v, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p755')) {
    console.log('— v755 불러오는 화면');
    for (const [VW, VH] of [[740, 360], [390, 844]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); let mode = 'slow', letGo; const held = new Promise((f) => { letGo = f; });
      await ctx.route(/js\/s2\/game\.js/, async (r) => { if (mode === 'fail') return r.abort(); if (mode === 'slow') await held; return r.continue(); });
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'commit' }); await page.waitForSelector('#boot'); await page.waitForTimeout(900);
      const look = () => page.evaluate(() => { const B = document.getElementById('boot'); if (!B) return null; const r = B.getBoundingClientRect(), q = B.querySelector('button').getBoundingClientRect(); return { full: r.width >= innerWidth && r.height >= innerHeight, top: document.elementFromPoint(innerWidth / 2, innerHeight - 20)?.closest('#boot') === B, bar: parseFloat(B.querySelector('em').style.width) || 0, bt: q.width > 0 && q.bottom <= innerHeight && q.height >= 44, t: B.querySelector('small').textContent }; });
      const a = await look(); letGo(); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(500); const gone = await page.evaluate(() => !document.getElementById('boot'));
      mode = 'fail'; await page.goto(BASE, { waitUntil: 'commit' }); await page.waitForSelector('#boot button:not([hidden])', { timeout: 6000 }).catch(() => {}); const f = await look(); mode = 'ok'; if (f?.bt) await page.click('#boot button'); const back = await page.waitForSelector('#modal:not(.hidden) .jobcard', { timeout: 9000 }).then(() => true, () => false);
      ok(a?.full && a.top && a.bar > 20 && !a.bt && gone, `v755 ${VW} 받는 동안 빈 화면 대신 막대 · 다 받으면 걷힌다`, JSON.stringify([a, gone])); ok(f?.bt && /불러오지 못했어요/.test(f.t) && back && !errs.length, `v755 ${VW} 못 받으면 「다시 열기」 → 이어진다`, JSON.stringify([f, back, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p756')) {
    console.log('— v756 첫 접속에 받는 그림');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = [], got = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('response', (r) => { if (/\/art\//.test(r.url())) got.push(decodeURIComponent(r.url().split('/art/')[1].split('?')[0]) + (r.status() >= 400 ? '!' : '')); });
    await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(1500); const first = got.filter((x) => /^(jfx|fx)\//.test(x));
    await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(3500);
    const later = got.filter((x) => /^(jfx|fx)\//.test(x)), hero = await page.evaluate(() => window.__s2.g.S.hero.job);
    ok(first.length <= 3 && later.length <= 16 && !got.some((x) => x.endsWith('!')) && hero === 'sword' && !errs.length, 'v756 옛 게임의 연출 그림 서른세 장을 미리 받지 않는다', JSON.stringify([first.length, later, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p757')) {
    console.log('— v757 소식 두 줄');
    for (const [VW, VH] of [[568, 320], [667, 375], [740, 360], [844, 390], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g; g.stage().auto = false; S.logTest('지난 소식 한 줄'); S.logTest('자동 성장 — 보상 12 · 뽑기 40 · 장비 바꿈 · 무공 +8 · 강화 +14 · 수련 +6'); await new Promise((r) => setTimeout(r, 700)); const L = document.getElementById('loglines'), d = L.firstElementChild, r = L.getBoundingClientRect(), hit = [];
        for (const e of document.querySelectorAll('#battle button, #battle .chip, #guide, #hp, #nav, #rc, #pad, .nb')) { if (e.contains(L) || L.contains(e)) continue; const q = e.getBoundingClientRect(), o = getComputedStyle(e); if (!q.width || o.visibility === 'hidden' || +o.opacity === 0) continue; const x = Math.min(r.right, q.right) - Math.max(r.left, q.left), y = Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top); if (x > 2 && y > 2) hit.push(`${e.id || e.className}:${Math.round(x)}x${Math.round(y)}`); }
        return { t: d.textContent.slice(0, 14), full: d.scrollHeight <= d.clientHeight + 1 && d.scrollWidth <= d.clientWidth + 1, h: Math.round(d.getBoundingClientRect().height), hit }; });
      ok((v.full || VH <= 340) && v.h <= 34 && !v.hit.length && !errs.length, `v757 ${VW} 긴 소식이 끝까지 보이고 다른 것과 안 겹친다`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p758')) {
    console.log('— v758 느린 통신에서 담아 둔 그림');
    const http = require('http'), fsx = require('fs'), px = require('path'), root = px.resolve(__dirname, '..'), TY = { html: 'text/html', js: 'text/javascript', png: 'image/png' }; let slow = 0, body = null;
    const sv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]).slice(1) || 'x.html', go = () => { if (u === 'x.html') { r.writeHead(200, { 'content-type': 'text/html' }); r.end('<!doctype html>'); return; } if (u === 'art/hero/head.png' && body) { r.writeHead(200, { 'content-type': 'image/png' }); r.end(body); return; } fsx.readFile(px.join(root, u), (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TY[u.split('.').pop()] || 'application/octet-stream' }); r.end(e ? '' : d); }); }; if (slow && u.startsWith('art/')) setTimeout(go, slow); else go(); });
    await new Promise((f) => sv.listen(0, '127.0.0.1', f)); const O = `http://127.0.0.1:${sv.address().port}/`, ctx = await b.newContext(), page = await ctx.newPage(); await page.goto(O);
    const cn = await page.evaluate(async () => { const Z = (m) => new Promise((f) => setTimeout(f, m)); await navigator.serviceWorker.register('sw.js'); for (let i = 0; i < 300 && !navigator.serviceWorker.controller; i++) await Z(100); const c = await caches.open((await caches.keys())[0]), L = (await c.keys()).map((r) => r.url); return { on: !!navigator.serviceWorker.controller, old: L.filter((u) => /skull|serpent-head|slash-azure|fx\/fx-/.test(u)).length, keep: L.filter((u) => /plum-petal|w-slash|hero\/head\.png/.test(u)).length }; });
    const get = () => page.evaluate(async () => { const t = performance.now(), r = await fetch('art/hero/head.png'), x = await r.text(); return [x.slice(0, 4), Math.round(performance.now() - t)]; });
    body = 'NEW1'; const fast = await get(); body = 'NEW2'; slow = 2500; const lag = await get(); await page.waitForTimeout(2800); slow = 0; body = null; await ctx.setOffline(true); const next = await get();
    ok(cn.on && cn.old === 0 && cn.keep === 3, 'v758 새 게임이 안 쓰는 옛 연출 그림은 미리 담지 않는다', JSON.stringify(cn)); ok(fast[0] === 'NEW1' && lag[0] === 'NEW1' && lag[1] < 2000 && next[0] === 'NEW2', 'v758 빠르면 새 그림 · 느리면 담아 둔 것 먼저, 새것은 다음에', JSON.stringify([fast, lag, next])); await ctx.close(); sv.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p759')) {
    console.log('— v759 물러난 까닭');
    for (const [VW, VH] of [[667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), T = g.stage(), L = () => [...document.querySelectorAll('#loglines div')].map((d) => d.textContent); g.S.hero.lv = 150; Object.assign(T, { idx: 169, top: 200, home: 169, kills: 0, failIdx: 169, failLv: 150, failPw: 27108631 }); g.dirtyStats = true; await Z(300);
        for (const x of [172, 171, 170]) { g.feed.push({ k: 'retreat', from: x + 1, idx: x, slow: true, farm: true }); await Z(250); } await Z(500); const a = L(); g.feed.push({ k: 'retreat', from: 200, idx: 169, slow: false }); await Z(700); const b = L(); g.feed.push({ k: 'retreat', from: 200, idx: 169, slow: true }); await Z(700); const c = L();
        S.openKey('content:3'); await Z(300); const d = [...document.querySelectorAll('#wb .row')].find((r) => /두목 자동 도전/.test(r.textContent)), q = d.querySelector('.desc'); return { a, b, c, t: q.textContent, fit: q.scrollWidth <= q.clientWidth + 1 }; });
      ok(v.a.filter((x) => /에서 사냥해요/.test(x)).length === 1 && /^17장 10칸에서 사냥해요 — 더 잘 잡히는/.test(v.a[0]) && /^몹이 세서 17장 9칸으로 돌아왔어요/.test(v.b[0]) && /^몹이 더디게 잡혀 17장 9칸으로 돌아왔어요/.test(v.c[0]), `v759 ${VW} 잇따라 옮기면 한 줄 · 까닭대로`, JSON.stringify([v.a, v.b, v.c])); ok(/전투력 [\d,.만 ]+이면 20장 10칸에 도전해요/.test(v.t) && v.fit && !errs.length, `v759 ${VW} 지도가 언제 다시 나아가는지 알려 준다`, JSON.stringify([v.t, v.fit, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p814')) {
    console.log('— v814 주간 상한이 없다(전에는 84시간을 채우면 절반)');
    for (const [VW, VH] of [[667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      await page.evaluate(async () => { const { weekKey } = await import(new URL('js/s2/game.js', location.href).href), g = window.__s2.g, o = g.S.offline, T = Date.now(); g.S.hero.lv = 30; o.week = String(weekKey(T)); o.weekUsedMs = 84 * 3600e3; o.lastSeen = o.clockMax = T - 5 * 3600e3; localStorage.setItem('ifu.s2.save', g.save()); window.__s2.freeze(); });
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .ret'); await page.waitForTimeout(300);
      const v = await page.evaluate(() => { const s = document.querySelector('#modal .ret-t span'), b = document.querySelector('#modal .sheet').getBoundingClientRect(), p = window.__s2.g.S.offline.pending; return { t: s.textContent, fit: s.scrollWidth <= s.clientWidth + 1 && b.bottom <= innerHeight && b.top >= 0, n: [...document.querySelectorAll('#modal .ret-n')].map((e) => +e.dataset.n), hm: p.huntMin, over: 'over' in p }; });
      ok(!/절반|84시간/.test(v.t) && v.fit && v.n[0] > 0 && Math.abs(v.hm - 5 * 60 * 0.7 * 2) < 1 && !v.over && !errs.length, `v814 ${VW} 이번 주에 84시간을 비웠어도 다섯 시간 몫을 온전히(사냥 210분의 두 배 — v829 늘 두 배)`, JSON.stringify([v, errs]));
      await page.click('#modal .btn:has-text("받기")'); await page.waitForTimeout(500);
      const c = await page.evaluate(() => { window.__s2.g.S.wallet['ticket:exped'] = 0; window.__s2.paintIdl(true); const t = document.getElementById('idl-t').textContent, w = document.getElementById('idl-f').style.width; document.getElementById('idl').click(); return { t, w, pop: document.querySelector('#modal .idl-l')?.textContent || '', bars: document.querySelectorAll('#modal .idl-r .idl-pb').length }; });
      ok(c.t === '방치 최대 12시간' && /^100(\.0)?%$/.test(c.w) && /몇 번을 비워도 줄지 않아요/.test(c.pop) && !/이번 주|84시간|절반/.test(c.pop) && c.bars === 1 && !errs.length, `v814 ${VW} 방치 칩 · 설명 창에 주 몫이 없다`, JSON.stringify([c, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p762')) {
    console.log('— v762 글자 크게');
    for (const [VW, VH] of [[667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const h = () => page.evaluate(() => document.querySelector('#panel-body .row .name').getBoundingClientRect().height);
      await page.evaluate(async () => { const g = window.__s2.g; g.stage().auto = false; g.S.hero.lv = 150; g.S.hero.adv = 5; g.dirtyStats = true; window.__s2.openKey('mission:3'); await new Promise((r) => setTimeout(r, 300)); }); const a = await h(); await page.evaluate(() => [...document.querySelectorAll('#panel-body .row')].find((r) => /글자 크게/.test(r.textContent)).querySelector('.btn').click()); await page.waitForTimeout(250); const b1 = await h();
      const bad = await page.evaluate(async () => { const R = [], P = document.getElementById('panel-body'); for (const k of ['content:0', 'content:2', 'content:3', 'mx:0', 'shop:0', 'mission:1', 'mission:3', 'rank:0', 'rival:0', 'rival:1', 'hero:0', 'hero:1', 'hero:3', 'hero:4', 'grow:0', 'grow:1', 'grow:3', 'gear:0', 'gear:1', 'gear:3', 'look:0']) { window.__s2.openKey(k); await new Promise((r) => setTimeout(r, 130)); if (P.scrollWidth > P.clientWidth + 1) R.push(`${k} 넘침 ${P.scrollWidth - P.clientWidth}`); for (const e of P.querySelectorAll('.btn')) { const q = e.getBoundingClientRect(); if (q.width && !e.matches('.op-sw') && e.scrollWidth > e.clientWidth + 2) R.push(`${k} ${e.textContent.trim().slice(0, 12)}`); } } return R; });
      await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__s2?.g); const kept = await page.evaluate(() => document.documentElement.classList.contains('big'));
      ok(b1 / a > 1.1 && kept && !errs.length, `v762 ${VW} 설정을 켜면 창 글자가 커지고 다시 열어도 그대로`, JSON.stringify([a, b1, kept, errs])); ok(!bad.length, `v762 ${VW} 키워도 창이 옆으로 넘치지 않는다`, bad.slice(0, 5).join(' / ')); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p763')) {
    console.log('— v763 초심자의 깨달음');
    for (const [VW, VH] of [[667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      const v = await page.evaluate(async () => { const g = window.__s2.g, Z = (m) => new Promise((r) => setTimeout(r, m)), nx = () => { const e = document.querySelector('#nx .nxt'); return [e?.textContent, e ? e.scrollWidth <= e.clientWidth + 1 : false]; }; const a = nx(); g.S.hero.lv = 12; g.dirtyStats = true; g.feed.push({ k: 'level', lv: 12 }); await Z(900); const b = nx(), log = document.getElementById('loglines').textContent; g.S.hero.lv = 20; g.dirtyStats = true; await Z(900); return { a, b, c: nx(), log: /초심자의 깨달음 — Lv 20까지 사냥 경험치 ×3/.test(log) }; });
      ok(!/×3/.test(v.a[0]) && /Lv 20 경험치 ×3/.test(v.b[0]) && v.b[1] && !/×3/.test(v.c[0]) && v.log && !errs.length, `v763 ${VW} Lv 12~19에 경험치 ×3이 보인다`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p764')) {
    console.log('— v764 카드도 크게');
    for (const [VW, VH] of [[568, 320], [667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)); g.stage().auto = false; g.S.hero.lv = 60; g.S.hero.adv = 2; g.dirtyStats = true;
        const look = async () => { document.getElementById('modal').classList.add('hidden'); S.openKey('grow:1'); await Z(200); document.querySelector('#panel-body .coll-tile').click(); await Z(350); const s = document.querySelector('#modal:not(.hidden) .sheet'); if (!s) return null; const r = s.getBoundingClientRect(), b = [...s.querySelectorAll('.btn')].at(-1); b.scrollIntoView({ block: 'nearest' }); const q = b.getBoundingClientRect(); return { h: Math.round(s.querySelector('.btn').getBoundingClientRect().height), fit: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, side: s.scrollWidth <= s.clientWidth + 1, btn: q.bottom <= innerHeight + 1 && b.scrollWidth <= b.clientWidth + 2 }; };
        const a = await look(); document.documentElement.classList.add('big'); return [a, await look()]; });
      ok(v[0] && v[1] && v[1].h > v[0].h && v[1].fit && v[1].side && v[1].btn && !errs.length, `v764 ${VW} 카드가 커져도 화면 안 · 단추가 눌린다`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p765')) {
    console.log('— v765 → v852 들판 두목은 「도전」을 누르면 알아서 미룬다');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = true; g.stage().kills = 999; if (!g.bossFight) g.challenge(); S.openKey('content:1'); }); await page.waitForTimeout(150);
      const a = await page.evaluate(() => ({ bf: !!window.__s2.g.bossFight, note: !!document.querySelector('.bfw-note') })); await page.click('#panel-body .btn:text-is("도전")'); await page.waitForTimeout(500);
      const v = await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); return { bf: !!g.bossFight, dg: g.dg?.type, open: document.getElementById('panel').classList.contains('open'), k: T.kills, f: T.failIdx || 0, tx: /들판 두목은 미뤄 뒀어요/.test(document.body.textContent) }; });
      ok(a.bf && !a.note && !v.bf && v.dg === 'tower' && !v.open && v.k >= 20 && !v.f && v.tx && !errs.length, `v765 ${VW} 두목과 싸우는 중에도 「도전」 한 번에 탑으로 — 두목은 미뤄 둔다`, JSON.stringify([a, v, errs])); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p768')) {
    console.log('— v768 성혼 또는 정예');
    const ctx = await b.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), T = () => { S.openKey('mission:1'); return document.getElementById('panel-body').textContent; }; const a = T(); for (const x of Object.values(g.S.gear.slots)) x.star = 20; S.openKey('hero:0'); await Z(80); return [/성혼 3번/.test(a), /성혼 또는 정예/.test(a), /성혼 또는 정예 3번/.test(T())]; });
    ok(v.join() === 'true,false,true' && !errs.length, 'v768 모든 칸 ★20부터 임무 이름이 「성혼 또는 정예 3번」', JSON.stringify([v, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p769')) {
    console.log('— v769 길잡이 번호');
    const ctx = await b.newContext({ viewport: { width: 667, height: 375 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), { GUIDE } = await import(new URL('js/s2/tables/missions.js', location.href).href); S.openKey('mission:0'); await Z(120); const nos = [...document.querySelectorAll('#panel-body .quest-row')].map((e) => parseInt(e.textContent.replace(/^\D*/, ''), 10)); for (const q of GUIDE.slice(0, 14)) g.S.q.guide[q.id] = { p: q.need, done: true, got: true }; S.openKey('hero:0'); S.openKey('mission:0'); await Z(500); return { nos, n: GUIDE.length, qc: document.querySelector('#qc .qh').textContent, head: /지금 15 \/ 28/.test(document.getElementById('panel-body').textContent) }; });
    ok(v.nos.length === v.n && v.nos.every((x, i) => x === i + 1) && /길잡이 15$/.test(v.qc) && v.head && !errs.length, 'v769 번호가 1부터 차례대로 · 들판 카드와 창이 같은 번호', JSON.stringify([v, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p770')) {
    console.log('— v770 길잡이 카드는 늘 열린다');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const bad = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), { GUIDE } = await import(new URL('js/s2/tables/missions.js', location.href).href), out = []; g.stage().auto = false; g.S.hero.lv = 1;
      for (let i = 0; i < GUIDE.length; i++) { for (const q of GUIDE) g.S.q.guide[q.id] = { p: 0, done: false, got: GUIDE.indexOf(q) < i }; g.S.q.loop = { n: 0, id: 'kill', p: 0, done: false, day: '', dn: 0 }; document.getElementById('panel-body').textContent = ''; document.getElementById('qc').click(); await Z(20); if (!document.getElementById('panel-body').textContent.trim() && document.getElementById('modal').classList.contains('hidden')) out.push(GUIDE[i].id); } return out; });
    ok(!bad.length && !errs.length, 'v770 스물여덟 단계 모두 — 카드를 누르면 창이 열린다', JSON.stringify([bad, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p772')) {
    console.log('— v772 강화석은 가방에');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), B = () => { const e = document.querySelector('#panel-body .en-all'), b = e.querySelector('.btn'); return [e.textContent, b.textContent, b.disabled, b.scrollWidth <= b.clientWidth + 2]; }, o = {}; g.stage().auto = false; g.S.gear.autoDis = -1; g.S.wallet.gold = 1e6;
        S.openKey('gear:2'); await Z(80); o.empty = B(); for (let i = 0; i < 15; i++) g.pullGear(10, true); S.openKey('hero:0'); await Z(60); S.openKey('gear:2'); await Z(80); o.junk = B(); document.querySelector('#panel-body .en-all .btn').click(); await Z(150); o.bag = !!document.querySelector('#panel-body .gr-dis-go:not(:disabled)');
        document.querySelector('.gr-dis-go').click(); await Z(80); document.querySelector('.gr-dis-ok').click(); await Z(80); o.stone = g.S.wallet['item:stone']; S.openKey('gear:2'); await Z(80); o.after = B(); return o; });
      const n = +(/강화석 \+(\d+)/.exec(v.junk[0]) || [])[1];
      ok(v.empty[1] === '모두 강화' && v.empty[2] && !/분해하면/.test(v.empty[0]) && v.junk[1] === '분해하러' && !v.junk[2] && v.junk[3] && v.bag && v.stone === n && n > 100 && v.after[1] === '모두 강화' && !v.after[2] && !errs.length, `v772 ${VW} 강화석이 모자라면 가방으로 데려가고 · 적힌 만큼 들어온다`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p773')) {
    console.log('— v773 전직 창 겹침');
    for (const [VW, VH] of [[568, 320], [667, 375], [740, 360], [844, 390], [932, 430], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), o = []; g.stage().auto = false; for (const [lv, adv] of [[30, 0], [55, 2], [130, 5]]) { g.S.hero.lv = lv; g.S.hero.adv = adv; g.dirtyStats = true; S.openKey('hero:0'); await Z(60); S.openKey('hero:3'); await Z(500);
          const B = document.getElementById('wb'), K = [...B.children].filter((e) => e.offsetWidth); for (const a of K) { const q = a.getBoundingClientRect(); for (const e of a.querySelectorAll('*')) { const r = e.getBoundingClientRect(); if (r.width && (r.right > q.right + 2 || r.left < q.left - 2)) { o.push(`${lv}:${e.className}`); break; } } }
          for (const e of B.querySelectorAll('.jb-tx h4, .jb-tx p, .jb-me b')) if (e.scrollWidth > e.clientWidth + 2) o.push(`${lv}:잘림 ${e.textContent.slice(0, 12)}`); } return o; });
      const rs = await page.evaluate(async () => { const S = window.__s2; S.openKey('grow:2'); await new Promise((r) => setTimeout(r, 400)); const o = []; for (const e of document.querySelectorAll('#wb .rs-card')) { const c = e.closest('#wb > *').getBoundingClientRect(), r = e.getBoundingClientRect(); if (r.right > c.right + 2) o.push(Math.round(r.right - c.right)); } return [document.querySelectorAll('#wb .rs-card').length, o.length]; });
      ok(rs[0] > 0 && !rs[1], `v773 ${VW} 영물 공명 카드가 칸 안`, JSON.stringify(rs));
      ok(!v.length && !errs.length, `v773 ${VW} 전직 목록이 옆 카드를 덮지 않는다`, JSON.stringify([v.slice(0, 5), errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p774')) {
    console.log('— v774 노치 여백');
    for (const [VW, VH, l, r2, bt] of [[812, 375, 44, 44, 21], [852, 393, 59, 59, 21], [932, 430, 59, 59, 21], [844, 390, 0, 0, 0]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.addStyleTag({ content: `body { --sl: ${Math.max(10, l)}px !important; --sr: ${Math.max(10, r2)}px !important; --sb: ${Math.max(8, bt)}px !important; }` });
      const v = await page.evaluate(async ([l, r2]) => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)); dispatchEvent(new Event('resize')); g.stage().auto = false; g.S.hero.lv = 130; g.S.hero.adv = 5; g.S.fate = { g: 0, ready: 2, n: 0, cards: null }; g.stage().kills = 999; g.dirtyStats = true; await Z(5000);
        const E = [...['tl', 'tc', 'tr', 'idl', 'qc', 'nx', 'fc', 'rc', 'bf', 'ev', 'btn-boss', 'me', 'lvb', 'mb', 'au', 'jp'].map((q) => [q, document.getElementById(q)]), ...[...document.querySelectorAll('#sk button:not(#au):not(#jp)')].map((e, i) => [`무공${i + 1}`, e])].filter(([, e]) => e && e.getClientRects().length && !e.classList.contains('hidden')), box = (e) => e.getBoundingClientRect(), out = [];
        for (let i = 0; i < E.length; i++) { const a = box(E[i][1]); if (a.left < l - 2 || a.right > innerWidth - r2 + 2) out.push(`${E[i][0]} 여백 밖`); for (let j = i + 1; j < E.length; j++) { const c = box(E[j][1]), ox = Math.min(a.right, c.right) - Math.max(a.left, c.left), oy = Math.min(a.bottom, c.bottom) - Math.max(a.top, c.top); if (ox > 6 && oy > 6 && !E[i][1].contains(E[j][1]) && !E[j][1].contains(E[i][1])) out.push(`${E[i][0]}×${E[j][0]} ${Math.round(ox)}×${Math.round(oy)}`); } }
        return { cls: document.documentElement.className, seen: E.map((x) => x[0]).join(), out }; }, [l, r2]);
      ok(!v.out.length && !errs.length, `v774 ${VW} 여백 ${l} — 들판 단추끼리 안 겹치고 여백 안`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p775')) {
    console.log('— v775 카드 위 알림');
    for (const [VW, VH] of [[568, 320], [667, 375], [844, 390], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, Z = (m) => new Promise((r) => setTimeout(r, m)), T = document.getElementById('toast'), M = document.getElementById('modal'), o = []; S.g.stage().auto = false;
        for (const win of [0, 1]) { if (win) S.openKey('gear:0'); await Z(150); M.innerHTML = '<div class="sheet"><h2>출석</h2><p style="height:200px">칸</p><div class="row"><button class="btn">받기</button></div></div>'; M.classList.remove('hidden'); T.innerHTML = '<div class="toast">출석 보상 — 동료 뽑기권 5</div>'; await Z(350); const t = T.firstChild.getBoundingClientRect(), b = M.querySelector('.btn').getBoundingClientRect(), p = M.querySelector('p').getBoundingClientRect(); o.push([Math.round(t.top), Math.round(t.bottom), Math.round(t.left), Math.round(t.right), Math.round(p.top), Math.round(b.top)]); M.classList.add('hidden'); T.innerHTML = ''; } return o; });
      ok(v.every((r) => r[0] >= 0 && r[1] <= Math.max(r[4], 44) && r[2] >= 0 && r[3] <= VW) && !errs.length, `v775 ${VW} 카드가 떠 있으면 알림은 맨 위(보상 칸 · 단추를 안 덮는다)`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p776')) {
    console.log('— v776 작은 단추의 눌리는 자리');
    for (const [VW, VH] of [[667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)); g.stage().auto = false; g.S.hero.lv = 60; for (const s of ['weapon', 'pal', 'relic']) { g.S.wallet[`ticket:${s}`] = 60; g.pullCollect(s, 60); } g.dirtyStats = true;
        const o = {}; for (const k of ['grow:0', 'grow:1', 'grow:2']) { S.openKey(k); await Z(400); for (const q of ['.tr-mode button', '.rs-f .btn']) { const e = document.querySelector('#wb ' + q); if (!e) continue; e.scrollIntoView({ block: 'center' }); await Z(60); const r = e.getBoundingClientRect(), x = r.left + r.width / 2; o[k + q] = [Math.round(r.height), document.elementFromPoint(x, r.top - 5) === e, document.elementFromPoint(x, r.bottom + 5) === e]; } } return o; });
      ok(Object.keys(v).length >= 1 && Object.values(v).every((r) => r[0] <= 36 && r[1] && r[2]) && !errs.length, `v776 ${VW} 위아래 5px 밖을 눌러도 눌린다`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p777')) {
    console.log('— v777 요즘 걸음');
    for (const [VW, VH] of [[568, 320], [667, 375], [844, 390], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), o = {}; g.stage().auto = false; S.openKey('rec:0'); await Z(200); o.first = !document.querySelector('.sp-b') && /내일부터/.test(document.getElementById('wb').textContent);
        const d0 = g.S.daySnap.day; g.S.steps = Array.from({ length: 13 }, (_, i) => ({ day: d0 - 12 + i, lv: 10 + i, pw: 40 + i * 10, kills: i * 1000, top: 5 + i, gold: 0 })); g.S.kills = 12500; g.S.hero.lv = 23; g.stage().top = 18; g.dirtyStats = true; S.openKey('hero:0'); await Z(80); S.openKey('rec:0'); await Z(300);
        const B = [...document.querySelectorAll('.sp-b button')], W = document.querySelector('.sp-w'); o.n = B.length; o.on = B.at(-1).classList.contains('on'); W.scrollIntoView({ block: 'center' }); await Z(60); B[3].click(); o.d = W.querySelector('.sp-d').textContent; o.one = W.querySelectorAll('.on').length; o.fit = W.scrollWidth <= W.clientWidth + 1; o.sum = W.querySelector('.sp-s').textContent; o.up = B[0].firstChild.offsetHeight < B[12].firstChild.offsetHeight; return o; });
      ok(v.first && v.n === 14 && v.on && /Lv 13 · 1장 8칸 · 그사이 1000마리/.test(v.d.replace(',', '')) && v.one === 1 && v.fit && v.up && /7일 전보다.*Lv \+/.test(v.sum) && !errs.length, `v777 ${VW} 날마다의 막대 · 누르면 그날`, JSON.stringify([v, errs])); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/sp${VW}.png` }); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p778')) {
    console.log('— v778 깨진 저장');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const K = 'ifu.s2.save'; await page.evaluate((K) => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.hero.lv = 37; S.freeze(); localStorage.setItem(K, g.save()); localStorage.setItem(K + '.at', String(Date.now() - 5000)); }, K);
    await page.reload(); await page.waitForFunction(() => window.__s2?.g); await page.evaluate(() => window.__s2.freeze());
    ok(await page.evaluate((K) => JSON.parse(JSON.parse(localStorage.getItem(K + '.prev')).t).body.hero.lv, K) === 37, 'v778 멀쩡한 저장을 하루 하나 따로 남긴다');
    for (const how of ['반토막', '칸이 빠짐']) {
      await page.evaluate(([K, how]) => { const p = JSON.parse(localStorage.getItem(K + '.prev')).t; let t = p.slice(0, p.length >> 1); if (how !== '반토막') { const o = JSON.parse(p); delete o.body.realm; t = JSON.stringify(o); } localStorage.setItem(K, t); }, [K, how]);
      await page.reload(); await page.waitForFunction(() => window.__s2?.g, null, { timeout: 8000 }).catch(() => {}); await page.waitForFunction(() => /저장이 깨져/.test(document.querySelector('#modal:not(.hidden) h2')?.textContent || ''), null, { timeout: 8000 }).catch(() => {});
      const v = await page.evaluate((K) => ({ lv: window.__s2?.g?.S.hero.lv, t: document.querySelector('#modal:not(.hidden) .sheet')?.innerText.slice(0, 60), bad: (localStorage.getItem(K + '.bad') || '').length, pick: !!document.querySelector('.jobcard') }), K); await page.evaluate(() => { window.__s2?.freeze?.(); document.querySelector('#modal .btn')?.click(); });
      ok(v.lv === 37 && /남겨 둔 저장으로/.test(v.t) && v.bad > 100 && !v.pick, `v778 ${how} — 처음부터가 아니라 남겨 둔 저장으로`, JSON.stringify(v));
    }
    // 저장 코드 — 껍데기는 맞지만 속이 깨진 것은 지금 진행을 덮지 않는다
    const code = await page.evaluate(async (K) => { const { encodeSave } = await import(new URL('js/savecode.js', location.href).href); localStorage.setItem(K, window.__s2.g.save()); return encodeSave({ s2: 1, data: '{"v":1,"body":{"he' }); }, K);
    await page.waitForTimeout(1200); await page.evaluate(() => { const S = window.__s2; for (let i = 0; i < 4; i++) document.querySelector('#modal:not(.hidden) .btn')?.click(); S.openKey('mission:3'); }); await page.waitForTimeout(500); await page.evaluate(() => { document.getElementById('modal').classList.add('hidden'); [...document.querySelectorAll('#wb .btn')].find((x) => x.textContent === '붙여넣기').click(); }); await page.fill('#codein', code); await page.click('#modal .btn:has-text("불러오기")'); await page.waitForTimeout(700);
    ok(await page.evaluate((K) => { try { return JSON.parse(localStorage.getItem(K)).body.hero.lv; } catch { return 0; } }, K) === 37, 'v778 속이 깨진 저장 코드는 지금 진행을 덮지 않는다');
    ok(!errs.length, 'v778 오류 없음', errs.join(' | ').slice(0, 200)); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p779')) {
    console.log('— v779 자동 성장 설명');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(() => { window.__s2.g.stage().auto = false; window.__s2.openKey('mission:3'); }); await page.waitForTimeout(300);
      const h = await page.evaluate(() => { const r = [...document.querySelectorAll('#wb .row')].find((x) => /자동 성장\(방치\)/.test(x.textContent)); return [r.offsetHeight, /켜짐|꺼짐/.test(r.querySelector('.btn').textContent), /시간 티켓/.test(document.getElementById('wb').textContent)]; });
      await page.click('.op-more'); await page.waitForTimeout(350);
      const v = await page.evaluate(() => { const sh = document.querySelector('#modal:not(.hidden) .sheet'), r = sh.getBoundingClientRect(); return [sh.querySelectorAll('.op-do').length, r.top >= 0 && r.bottom <= innerHeight, sh.scrollWidth <= sh.clientWidth + 1, [...document.querySelectorAll('#wb .row')].find((x) => /자동 성장\(방치\)/.test(x.textContent)).querySelector('.btn').textContent.includes('꺼짐')]; });
      ok(h[0] < 110 && h[1] && !h[2] && v[0] === 5 && v[1] && v[2] && v[3] && !errs.length, `v779 ${VW} 짧은 설명 · 「하는 일 모두」 · 스위치는 안 눌림`, JSON.stringify([h, v, errs])); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/op${VW}.png` }); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p780')) {
    console.log('— v780 동행 건너뛰기');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), o = {}; g.stage().auto = false; g.S.hero.lv = 136; for (let k = 0; k < 3; k++) { g.S.wallet['ticket:gear'] = 30; g.pullGear(30); } g.dirtyStats = true; S.openKey('party:0'); await Z(300); const T = () => document.querySelector('.pt-tier b').textContent, nav = () => [...document.querySelectorAll('.pt-nav .btn')]; o.top = T(); o.rew = document.querySelector('.pt-rew').textContent; o.end = nav()[1].disabled; const e = document.querySelector('.pt-rew'); o.fit = e.scrollWidth <= e.clientWidth + 1; nav()[0].click(); await Z(120); o.down = T(); nav()[1].click(); await Z(120);
        for (const b of [...document.querySelectorAll('.pt-list .btn')].slice(0, 2)) b.click(); await Z(200); for (const b of document.querySelectorAll('.pt-list .btn')) if (b.textContent === '고르기' && !b.disabled) { b.click(); break; } document.querySelector('.pt-go').click(); await Z(500); o.res = document.querySelector('#modal .pty-got')?.textContent; o.best = g.S.party.best; return o; });
      ok(v.top === '5' && /5단계 한꺼번에뽑기권 20강화석 150동료 뽑기권 5/.test(v.rew) && v.end && v.fit && v.down === '4' && v.best === 5 && /^5단계뽑기권 20/.test(v.res || '') && !errs.length, `v780 ${VW} 다섯 단계를 한꺼번에 · 보상도 다섯 몫`, JSON.stringify([v, errs])); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/pt${VW}.png` }); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p781')) {
    console.log('— v781 가방 한도');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)); g.stage().auto = false; g.S.hero.lv = 60; g.S.gear.autoDis = -1; g.dirtyStats = true; for (let i = 0; i < 16; i++) { g.S.wallet['ticket:gear'] = 30; g.pullGear(30); } S.openKey('gear:3'); await Z(700); return { n: g.S.gear.bag.length, log: document.getElementById('toast').textContent, d: document.getElementById('wb').textContent.includes('400개를 넘을 때만') }; });
    ok(v.n <= 400 && v.n >= 300 && /가득 차 안 쓰는 장비 \d+개를 분해했어요/.test(v.log) && v.d && !errs.length, 'v781 넘치면 안 쓰는 것부터 분해하고 알린다', JSON.stringify([v, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p782')) {
    console.log('— v782 무인 그림');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', acceptDownloads: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(async () => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.hero.lv = 88; g.S.hero.adv = 3; g.S.kills = 123456; g.stage().top = 87; g.setNick('청운객'); g.dirtyStats = true; await new Promise((r) => setTimeout(r, 1500)); S.openKey('rec:0'); });
      await page.click('#wb .row:has-text("무인 그림") .btn'); await page.waitForSelector('#modal:not(.hidden) .hc-img', { timeout: 9000 }); await page.waitForTimeout(500);
      const v = await page.evaluate(() => { const im = document.querySelector('.hc-img'), sh = document.querySelector('#modal .sheet'), r = sh.getBoundingClientRect(); return { w: im.naturalWidth, h: im.naturalHeight, inV: r.top >= 0 && r.bottom <= innerHeight + 1 && sh.scrollHeight <= sh.clientHeight + 2, alt: im.alt }; });
      const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 5000 }).catch(() => null), page.click('#modal .btn:has-text("저장")')]); const f = dl && await dl.path(), size = f ? require('fs').statSync(f).size : 0; if (f && process.env.SHOT) require('fs').copyFileSync(f, `${process.env.SHOT}/hc${VW}.png`);
      ok(v.w === 1200 && v.h === 630 && v.inV && /청운객 — Lv 88/.test(v.alt) && size > 60000 && !errs.length, `v782 ${VW} 그림 한 장 · 화면 안 · 저장`, JSON.stringify([v, size, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p783')) {
    console.log('— v783 원정 창 한눈에');
    for (const [VW, VH] of [[667, 375], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.wallet['ticket:exped'] = 52; g.S.wallet['ticket:time'] = 9; g.startExped(12); S.openKey('content:2'); await new Promise((r) => setTimeout(r, 500)); const [L, R] = document.querySelector('.dg-exw').children, x = [...L.querySelectorAll('.row')].find((e) => /남는 원정권/.test(e.textContent)), b = x && x.querySelector('.btn').getBoundingClientRect(); return { left: !!x, bw: b && b.width, bh: b && b.height, l: L.offsetHeight, r: R.offsetHeight, view: document.getElementById('panel-body').clientHeight, over: x ? x.scrollWidth - x.clientWidth : 9 }; });
      ok(v.left && v.bw >= 60 && v.bh >= 34 && v.bh < 60 && v.over <= 1 && (VW < 800 || v.r <= v.view) && !errs.length, `v783 ${VW} 원정권 바꾸기는 왼쪽 카드에 · 시간 티켓이 한 화면에`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p784')) {
    console.log('— v784 줄 아이콘에 한자가 없다');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const bad = await page.evaluate(async () => { const S = window.__s2, g = S.g, out = []; g.stage().auto = false; g.S.hero.lv = 100; g.dirtyStats = true;
      for (const k of ['hero:0', 'grow:3', 'mission:1', 'mission:2', 'mission:3', 'fest:0', 'rival:1', 'shop:1', 'gear:2', 'content:0', 'rec:0']) { S.openKey(k); await new Promise((r) => setTimeout(r, 300)); for (const e of document.querySelectorAll('#wb .ico, #wb .ms-chip > i')) if (/[\u4e00-\u9fff]/.test(e.textContent)) out.push(`${k} ${e.textContent}`); } return out; });
    ok(!bad.length && !errs.length, 'v784 열한 창 줄 아이콘 · 보상 칩이 모두 그림', JSON.stringify([bad.slice(0, 9), errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p785')) {
    console.log('— v785 갈아 끼우기 한눈에');
    for (const [VW, VH] of [[844, 390], [932, 430], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.hero.lv = 60; g.dirtyStats = true; for (let i = 0; i < 3; i++) { g.S.wallet['ticket:gear'] = 30; g.pullGear(30); } S.openKey('gear:0'); await new Promise((r) => setTimeout(r, 500)); const pb = document.getElementById('panel-body').getBoundingClientRect(), row = [...document.querySelectorAll('#wb .row')].find((e) => /모두 끼기/.test(e.textContent)), r = row.getBoundingClientRect(), w = document.querySelector('.eqwrap').getBoundingClientRect(); return { see: r.top >= pb.top && r.bottom <= Math.min(pb.bottom, innerHeight), right: r.left >= w.right - 2, list: /새로 낀 장비/.test(row.closest('.card').textContent), one: document.querySelectorAll('.eqwrap').length }; });
      ok(v.see && v.right && v.list && !errs.length, `v785 ${VW} 「모두 끼기」 · 「새로 낀 장비」가 무인 오른쪽에 바로 보인다`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p786')) {
    console.log('— v786 대결 창 줄 정리');
    for (const [VW, VH] of [[568, 320], [667, 375], [844, 390], [1280, 720]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.hero.lv = 136; g.dirtyStats = true; for (let i = 0; i < 4; i++) { g.S.wallet['ticket:gear'] = 30; g.pullGear(30); } g.pvpOpponents(); const L = (name, win, d, o = {}) => ({ name, win, d, ...o }); (g.S.pvp ??= { score: 1000, used: 0, day: '', log: [] }).log = [L('낭인', true, 8), L('낭인', true, 8), L('낭인', true, 7), L('낭인', false, -20), L('협객', true, 9), L('청운', false, -5, { def: true, by: 'x' }), L('청운', false, -5, { def: true, by: 'x' })];
        S.openKey('rival:1'); await new Promise((r) => setTimeout(r, 500)); const one = (e) => e.getClientRects().length && e.offsetHeight < 24, C = [...document.querySelectorAll('.duel-opp')], card = [...document.querySelectorAll('#wb .card')].find((e) => /지난 대결/.test(e.textContent));
        return { n: C.length, line: C.every((c) => one(c.querySelector('small')) && one(c.querySelector('.duel-pw'))), over: C.filter((c) => c.scrollWidth > c.clientWidth + 1 || [...c.querySelectorAll('small, .duel-pw')].some((e) => e.scrollWidth > e.clientWidth + 1)).length, rows: [...card.querySelectorAll('.row')].map((r) => r.querySelector('.info').textContent.replace(/\s+/g, ' ').trim()) }; });
      ok(v.n === 3 && v.line && !v.over && v.rows.length === 5 && /승 · 낭인 ×3\s*\+23/.test(v.rows[0]) && /패 · 낭인\s*-20/.test(v.rows[1]) && /방어 패 · 청운/.test(v.rows[4]) && !errs.length, `v786 ${VW} 상대 줄이 꺾이지 않고 · 같은 결과는 한 줄로`, JSON.stringify([v, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p787')) {
    console.log('— v787 요괴록 가장 가까운 별');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(async () => { const S = window.__s2, g = S.g, T = g.stage(); T.auto = false; g.S.hero.lv = 60; g.dirtyStats = true; T.top = 35; T.idx = 33; g.mxSt().k[11] = 9500; g.mxSt().k[21] = 40; await new Promise((r) => setTimeout(r, 300)); S.openKey('mx:0'); });
      await page.waitForSelector('#wb .mx-near'); const t = await page.evaluate(() => { const r = document.querySelector('.mx-near'); return [r.querySelector('.info').textContent, r.scrollWidth - r.clientWidth, r.querySelector('.btn').offsetHeight]; });
      await page.click('.mx-near .btn'); await page.waitForTimeout(400); const v = await page.evaluate(() => ({ idx: window.__s2.g.stage().idx, on: document.querySelector('.mx-ch.on')?.dataset.ch, dis: document.querySelector('.mx-near .btn')?.disabled }));
      await page.click('#wb .mx-ch[data-ch="2"]'); await page.waitForTimeout(200); await page.click('#wb .row:has-text("이 장에서 사냥") .btn'); await page.waitForTimeout(300); const i2 = await page.evaluate(() => window.__s2.g.stage().idx);
      ok(/\d+마리 더 · 1장/.test(t[0]) && t[1] <= 1 && t[2] >= 30 && v.idx === 9 && v.on === '1' && v.dis && i2 === 19 && !errs.length, `v787 ${VW} 가기 → 그 장 9칸 · 고른 장으로도`, JSON.stringify([t, v, i2, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p791')) {
    console.log('— v791~v798 풍경 · 땅 · 예고 · 칸 전환 · 무공 빛깔 · 먼지 · 글자 · 창 움직임');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(() => { window.__s2.g.stage().auto = false; });
      if (VW === 844) {
        const sc = await page.evaluate(async () => {
          const M = await import(new URL('js/s2/ui/scene.js', location.href).href), c = document.createElement('canvas'); c.width = 844; c.height = 390; const x = c.getContext('2d', { willReadFrequently: true }), px = () => x.getImageData(0, 0, 844, 390).data;
          const paint = (ch, t, q, cam = 300) => { x.globalAlpha = 1; x.globalCompositeOperation = 'source-over'; x.fillStyle = '#405060'; x.fillRect(0, 0, 844, 390); M.sceneBack(x, 844, 390, 310, ch, t, cam, 1, q); M.sceneFront(x, 844, 390, 310, ch, t, cam, 1, q); return px(); };
          const base = paint(1, 7, 0), n0 = base.reduce((a, v, i) => a + (i % 4 < 3 && v !== base[i % 4] ? 1 : 0), 0), out = [], same = [];
          for (let ch = 1; ch <= 20; ch++) { const d = paint(ch, 7, 1); let n = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - 64) + Math.abs(d[i + 1] - 80) + Math.abs(d[i + 2] - 96) > 24) n++; out.push(+(n / (844 * 390) * 100).toFixed(1)); const e = paint(ch, 7, 1); let q = 0; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - e[i]) > 2) q++; same.push(q); if (x.globalAlpha !== 1 || x.globalCompositeOperation !== 'source-over') out.push('상태'); }
          const D = M.dimFor; x.clearRect(0, 0, 844, 390); M.puff(x, 400, 200, 0.4, 1, 3, true, 5); let pf = 0; const d = px(); for (let i = 3; i < d.length; i += 4) if (d[i] > 20) pf++;
          return { n0, out, same: Math.max(...same), dim: [D(1, 15), D(3, 15) > 0, D(5, 15) > D(3, 15), D(5, 15) > D(5, 14), D(9, 1) <= 0.44], pf };
        });
        ok(sc.n0 === 0 && sc.out.length === 20 && sc.out.every((v) => v > 2) && sc.same === 0, 'v791 스무 장 모두 풍경이 그려지고 · 같은 때엔 같은 그림 · 0이면 안 그림', JSON.stringify([sc.n0, sc.out, sc.same]));
        ok(sc.dim[0] === 0 && sc.dim.slice(1).every(Boolean) && sc.pf > 60, 'v795 큰 무공만 · 밝은 장일수록 어둡게 · v796 흙먼지', JSON.stringify([sc.dim, sc.pf]));
        const gr = await page.evaluate(async () => {
          const L = await import(new URL('js/s2/ui/look.js', location.href).href); L.preloadChapter(3); const c = document.createElement('canvas'); c.width = 600; c.height = 80; const x = c.getContext('2d', { willReadFrequently: true });
          const row = (off) => { x.clearRect(0, 0, 600, 80); L.drawPaintedLedge(x, -500 - off, 2600 - off, 30, 3, L.zoneFor(20), 62, true, 600); return x.getImageData(0, 40, 600, 1).data; }, diff = (a, b, s) => { let e = 0, n = 0; for (let i = 60; i < 540; i++) { e += Math.abs(a[(i + s) * 4] - b[i * 4]) + Math.abs(a[(i + s) * 4 + 1] - b[i * 4 + 1]); n += 2; } return e / n; };
          for (let i = 0; i < 40; i++) { const r = row(0); if (diff(r, r, 30) > 4) break; await new Promise((q) => setTimeout(q, 150)); }
          const a = row(0), bb = row(25); return [diff(a, bb, 25), diff(a, bb, 0)].map((v) => +v.toFixed(2));
        });
        ok(gr[0] < 1.5 && gr[1] > 4, 'v792 바닥 그림이 카메라가 간 만큼 똑같이 흐른다', JSON.stringify(gr));
        const rn = await page.evaluate(() => { const K = '氣力心剛武道金火', f = window.__s2.runeT, bad = []; for (let d = 0; d < 80; d++) for (let j = 0; j < 6; j++) { const c = f(Date.now() + d * 86400000 + d * 137, j); if (!c || !K.includes(c)) bad.push([d, j, c]); } return bad.length; });
        ok(rn === 0, 'v797 버프 무공 글자는 언제 써도 여덟 글자 가운데 하나(「undefined」가 뜨지 않는다)', String(rn));
        const q = await page.evaluate(async () => { const S = window.__s2.scSt, w = () => new Promise((r) => setTimeout(r, 200)); S.force = null; S.lv = 2; S.at = 0; S.ema = 400; await w(); const slow = S.lv; S.force = 1; await w(); const on = S.q; S.force = null; return { slow, on }; });
        ok(q.slow < 2 && q.on === 1, 'v791 느린 기기면 풍경을 저절로 덜 그린다', JSON.stringify(q));
      }
      const mv = await page.evaluate(async ([VW]) => {
        const S = window.__s2, g = S.g, w = (ms) => new Promise((r) => setTimeout(r, ms)), cv = document.querySelector('#battle canvas'), red = () => { const x = cv.getContext('2d'), W = cv.width, H = cv.height, d = x.getImageData(0, Math.round(H * 0.4), W, Math.round(H * 0.2)).data; let n = 0; for (let i = 0; i < d.length; i += 16) n += d[i] + d[i + 1] + d[i + 2]; return n / (d.length / 16); };
        const F = g.ensureFight(); let m = null; for (let i = 0; i < 40 && !(m = F.mobs[0]); i++) await w(100);
        if (m) { S.tellT(m.id, { pat: 'eye', x: m.x, y: 0, w: 4600, dur: 1500 }); await w(250); S.tellT(m.id, { pat: 'eye', x: m.x, y: 0, w: 4600, dur: 1500, safe: [m.x - 900, m.x + 900] }); await w(250); }
        S.wipeT('Stage 4/10', '10. 사천 절벽'); await w(450); const mid = red(); await w(1300); const end = red(); S.wipeT('두목전', '당문주', 1); await w(300);
        return { m: !!m, mid: Math.round(mid), end: Math.round(end) };
      }, [VW]);
      ok(mv.m && mv.mid !== mv.end && !errs.length, `v793 · v794 ${VW} 두목 예고 · 칸 전환이 그려지고 끝난다`, JSON.stringify([mv, errs]));
      const wn = await page.evaluate(async () => { const S = window.__s2, w = (ms) => new Promise((r) => setTimeout(r, ms)), wb = () => document.getElementById('wb'); S.openKey('mx:0'); const a = wb().classList.contains('wi'), an = getComputedStyle(wb().children[0]).animationName; await w(800); const z = wb().classList.contains('wi'), op = [...wb().children].every((c) => getComputedStyle(c).opacity === '1'); document.querySelector('#modal').classList.remove('hidden'); const md = getComputedStyle(document.querySelector('#modal .sheet')).animationName; document.querySelector('#modal').classList.add('hidden'); return { a, an, z, op, md }; });
      ok(wn.a && wn.an === 'wi' && !wn.z && wn.op && wn.md === 'mdin' && !errs.length, `v798 ${VW} 창 카드가 차례로 떠오르고 끝나면 그대로 · 팝업도`, JSON.stringify([wn, errs])); await ctx.close();
    }
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block', reducedMotion: 'reduce' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); const page = await ctx.newPage(); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForTimeout(700);
    const rm = await page.evaluate(() => { window.__s2.openKey('mx:0'); return [window.__s2.scSt.q, getComputedStyle(document.getElementById('wb').children[0]).animationName]; }); ok(rm[0] === 0 && rm[1] === 'none', '움직임 줄이기를 켠 사람에겐 풍경 · 창 움직임을 넣지 않는다', JSON.stringify(rm)); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p799')) {
    console.log('— v799 새 짐승 몹');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    const r = await page.evaluate(async () => {
      const L = await import(new URL('js/s2/ui/look.js', location.href).href), { BEAST } = await import(new URL('js/s2/ui/beast.js', location.href).href), { ROSTER, mobLook } = await import(new URL('js/s2/tables/mobs.js', location.href).href);
      const c = document.createElement('canvas'); c.width = c.height = 420; const x = c.getContext('2d', { willReadFrequently: true }), bad = [], used = new Set(); let still = 0;
      for (let ch = 1; ch <= 20; ch++) L.preloadMobs(ch); await Promise.all(Object.keys(BEAST).map((k) => new Promise((q) => { const im = new Image(); im.onload = im.onerror = q; im.src = `art/s2/mob/${k}.webp`; }))); await new Promise((q) => setTimeout(q, 400));   // 그림이 다 온 뒤에(오기 전엔 붓선 무인이 대신 선다)
      const box = (m, ch, o) => { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 420, 420); L.drawMob(x, 210, 300, m, null, { ch, ...o }); const d = x.getImageData(0, 0, 420, 420).data; let n = 0, x0 = 420, x1 = 0, y0 = 420, y1 = 0, h = 0; for (let i = 0; i < 420 * 420; i++) if (d[i * 4 + 3] > 120) { const a = i % 420, b = (i / 420) | 0; n++; h = (h * 31 + d[i * 4] + a * 7 + b * 13) | 0; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; } return { n, w: x1 - x0, y0, y1, h }; };
      for (let ch = 1; ch <= 20; ch++) { for (let id = 0; id < 4; id++) { const m = { id, kind: 'mob' }, key = mobLook(ch, m)[1].split(':')[1]; if (!BEAST[key]) continue; used.add(key); const a = box(m, ch, { t: 1 });
        const run = box(m, ch, { t: 1.23, moving: true }), hit = box(m, ch, { t: 1, atk: 0.6 }), fl = box(m, ch, { t: 1, flip: true }), top = 300 - L.mobHeight(m, ch) - 16;
        if (a.n < 1500 || a.w > 190 || a.y0 < top || a.y1 > 306 || Math.abs(fl.n - a.n) > a.n * 0.06) bad.push([key, a, fl.n]); if (run.h === a.h || hit.h === a.h) still++; } }
      return { used: used.size, all: Object.keys(BEAST).length, cr: ROSTER.some((R) => R.mobs.some((q) => q[1].startsWith('cr:'))), bad, still, st: [x.globalAlpha, x.filter] };
    });
    ok(r.used === 39 && r.all === 39 && !r.cr && !r.bad.length && r.still === 0 && r.st[0] === 1 && !errs.length, 'v799 짐승 39종이 제 크기로 · 달리고 칠 때 움직이고 · 좌우가 뒤집힌다', JSON.stringify([r, errs]).slice(0, 700));
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const f = await page.evaluate(async () => { const { RELIC_ART } = await import(new URL('js/s2/ui/beast.js', location.href).href), S = window.__s2, g = S.g, w = (ms) => new Promise((q) => setTimeout(q, ms)), out = []; g.stage().auto = false; const C = g.S.colls.relic, ks = Object.keys(RELIC_ART).map(Number); for (const k of ks) C.own[k] = { n: 1, awk: 0, lv: 1 };
      const ok = await Promise.all(ks.map((k) => new Promise((q) => { const im = new Image(); im.onload = () => q(im.naturalWidth > 60); im.onerror = () => q(false); im.src = `art/s2/coll/relic-${k}.webp`; })));
      for (let i = 0; i < ks.length; i += 3) { C.eq = [ks[i], ks[(i + 1) % ks.length], ks[(i + 2) % ks.length]]; await w(260); out.push(S.followers().relics); } return { ok: ok.every(Boolean), n: ks.length, out }; });
    ok(f.ok && f.n === 20 && f.out.every((v) => v === 3) && !errs.length, 'v800 따라다니는 영물이 새 그림으로 걷고 난다', JSON.stringify([f, errs]));
    const pl = await page.evaluate(async () => { const S = window.__s2, P = S.g.S.colls.pal, w = (ms) => new Promise((q) => setTimeout(q, ms)), out = []; const ok = await Promise.all(Array.from({ length: 25 }, (_, k) => new Promise((q) => { const im = new Image(); im.onload = () => q(im.naturalHeight >= 200 && im.naturalWidth < im.naturalHeight * 1.2); im.onerror = () => q(false); im.src = `art/s2/pal/p${k}.webp`; })));
      for (let k = 0; k < 25; k++) P.own[k] = { n: 1, awk: 0, lv: 1 }; for (let i = 0; i < 25; i += 5) { P.eq = [i, i + 1, i + 2, i + 3, i + 4]; await w(260); out.push(S.followers().pals); } return { bad: ok.map((v, i) => (v ? -1 : i)).filter((v) => v >= 0), out }; });
    ok(!pl.bad.length && pl.out.every((v) => v === 5) && !errs.length, 'v801 동료 25명이 전신 그림으로 따라온다', JSON.stringify([pl, errs]));
    const ps = []; for (const k of [0, 12, 18]) { await page.evaluate((k) => { const S = window.__s2, P = S.g.S.colls.pal; if (k === 18) delete P.own[k]; S.collPop('pal', k); }, k); await page.waitForTimeout(500); ps.push(await page.evaluate(() => { const im = document.querySelector('#modal .cl-full .cl-art img'), A = im?.parentNode.getBoundingClientRect(), R = im?.getBoundingClientRect(); return im && { src: im.getAttribute('src'), w: im.naturalWidth, r: Math.abs(R.width / R.height - im.naturalWidth / im.naturalHeight) < 0.04, in: R.top >= A.top - 6 && R.bottom <= A.bottom + 2 && R.left >= A.left - 4 && R.right <= A.right + 4, big: R.height > A.height * 0.8 }; })); await page.evaluate(() => document.getElementById('modal').classList.add('hidden')); }
    ok(ps.every((v) => v && v.w > 100 && v.r && v.in && v.big) && !errs.length, 'v801 동료 자세히 보기에 전신이 선다(칸 안 · 눌리지 않음)', JSON.stringify([ps, errs]));
    const wk = await page.evaluate(async () => { const v = (x) => new URL(x, location.href).href, L = await import(v('js/s2/ui/look.js')), B = await import(v('js/s2/ui/beast.js')), c = document.createElement('canvas'); c.width = 260; c.height = 260; const x = c.getContext('2d', { willReadFrequently: true }), m = { id: 0, sp: 0, kind: 'mob' }, im = await new Promise((q) => { const i = new Image(); i.onload = () => q(i); i.src = 'art/s2/pal/p4.webp'; });
      const feet = (fn) => { x.clearRect(0, 0, 260, 260); fn(); const d = x.getImageData(0, 0, 260, 260).data; let a = 260, b = 0, gap = 0; for (let y = 214; y < 228; y++) for (let i = 0; i < 260; i++) if (d[(y * 260 + i) * 4 + 3] > 200) { a = Math.min(a, i); b = Math.max(b, i); } for (let y = 60; y < 200; y++) { let n = 0; for (let i = 0; i < 260; i++) if (d[(y * 260 + i) * 4 + 3] > 200) n++; if (!n) gap++; } return [b - a, gap]; }, P = Math.PI / 22;
      L.drawMob(x, 130, 230, m, 0, { t: 0, ch: 7 }); for (let i = 0; i < 40; i++) { await new Promise((q) => setTimeout(q, 100)); x.clearRect(0, 0, 260, 260); L.drawMob(x, 130, 230, m, 0, { t: 0, ch: 7, scale: 1.9 }); if (x.getImageData(130, 120, 1, 1).data[3]) break; }
      const mob = (t) => feet(() => L.drawMob(x, 130, 230, m, 0, { t, ch: 7, moving: true, scale: 1.9, noSh: 1 })), pal = (t) => feet(() => B.drawBeast(x, im, 'p4', 130, 230, 190, { t, moving: true, sc: 1.9, noSh: 1 }, B.PAL_DEF)); return { m0: mob(0), m1: mob(P), p0: pal(0), p1: pal(P) }; });
    ok(wk.m1[0] < wk.m0[0] * 0.85 && wk.p1[0] < wk.p0[0] * 0.85 && [wk.m0, wk.m1, wk.p0, wk.p1].every((v) => v[0] > 20 && v[1] === 0) && !errs.length, 'v803 걸을 때 두 다리가 모였다 벌어지고 허리에 틈이 없다', JSON.stringify([wk, errs]));
    const al = await page.evaluate(async () => { const v = (x) => new URL(x, location.href).href, L = await import(v('js/s2/ui/look.js')), c = document.createElement('canvas'); c.width = 420; c.height = 300; const x = c.getContext('2d', { willReadFrequently: true }), out = [];
      for (const [ch, id] of [[7, 0], [13, 0], [4, 3], [2, 3], [9, 3]]) for (const o of [{}, { moving: true }, { hurt: 1, noSh: 1 }, { atk: 0.55 }, { filt: 'brightness(2.2) saturate(0.4)' }]) { let r = null; for (let i = 0; i < 30; i++) { x.clearRect(0, 0, 420, 300); x.save(); x.globalAlpha = 0.5; L.drawMob(x, 210, 260, { id, sp: 0, kind: 'mob' }, 0, { t: 0.08, ch, scale: 1.8, ...o }); x.restore(); const d = x.getImageData(0, 0, 420, 300).data; let mx = 0, n = 0; for (let j = 3; j < d.length; j += 4) { if (d[j] > mx) mx = d[j]; if (d[j] > 100) n++; } r = [mx, n]; if (n > 1500) break; await new Promise((q) => setTimeout(q, 60)); } out.push(r); } return out; });
    ok(al.length === 25 && al.every((v) => v[1] > 1500 && v[0] <= 134) && !errs.length, 'v806 옅게 그린 몹에 겹친 띠가 없다(사람 · 짐승, 서기 · 걷기 · 맞기 · 치기 · 번쩍임)', JSON.stringify([al, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p802')) {   // v802 무공 칸 그림
    console.log('— v802 무공 칸 그림'); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE);
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="bow"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    await page.waitForFunction(() => document.querySelector('#slots .sk.art'), null, { timeout: 8000 }).catch(() => {});
    const r = await page.evaluate(async () => { const S = window.__s2, w = (ms) => new Promise((q) => setTimeout(q, ms)), one = () => [...document.querySelectorAll('#slots .sk')].map((b) => { const im = b.querySelector('.pic'), nm = b.querySelector('.nm'), R = b.getBoundingClientRect(), N = nm?.getBoundingClientRect(); return { k: b.dataset.k || '', art: b.classList.contains('art'), src: im?.getAttribute('src') || '', w: im?.naturalWidth || 0, in: !im || (N.left >= R.left - 1 && N.right <= R.right + 1 && N.bottom <= R.bottom + 1) }; });
      const h = S.g.S.hero, K = S.g.hero.kitState(); h.lv = 120; h.adv = 5; for (let i = 0; i < 11; i++) K.lv[`bow_${i}`] = 1; K.slots = ['bow_0', 'bow_1', 'bow_3', 'bow_5']; S.g.ensureFight().hero.kit = S.g.hero.battleKit(); await w(900); const a = one(); K.slots = ['bow_7', 'bow_1', 'bow_3', 'bow_5']; S.g.ensureFight().hero.kit = S.g.hero.battleKit(); await w(900);
      return { a, b: one()[0], lock: [...document.querySelectorAll('#slots .sk.locked, #slots .sk.empty')].every((b) => !b.querySelector('.pic') && !b.classList.contains('art')) }; });
    const on = r.a.filter((x) => x.k);
    ok(on.length >= 3 && r.b.src !== r.a[0].src && r.b.art && on.every((x) => x.art && x.src === `art/s2/skill/${x.k}.webp` && x.w === 128 && x.in) && r.lock && !errs.length, 'v802 무공 칸에 그 무공의 그림 · 잠긴 칸은 자물쇠 그대로', JSON.stringify([r, errs]).slice(0, 600));
    const hz = await page.evaluate(async () => { const g = window.__s2.g, w = (ms) => new Promise((q) => setTimeout(q, ms)); await w(1300); const im = [...document.querySelectorAll('#fc img, #bf img, #idl img')], han = /[\u4e00-\u9fff]/, t = [...document.querySelectorAll('#fc, #bf, #idl, #rc')].map((e) => e.textContent).join(' '); await Promise.all(im.map((i) => i.decode().catch(() => {}))); const chips = im.map((i) => [i.getAttribute('src').split('/').pop(), i.naturalWidth]); document.querySelector('#bf').click(); await w(300); const rows = [...document.querySelectorAll('#modal .bf-row .bf-r img')].map((i) => i.getAttribute('src').split('/').pop()); document.getElementById('modal').classList.add('hidden'); return { chips, han: han.test(t), rows, g: !!g }; });
    ok(hz.chips.length === 5 && hz.chips.every((c) => c[1] === 96) && !hz.han && hz.rows.join() === 'pillx.webp,pillg.webp,pilla.webp' && !errs.length, 'v804 사냥 화면 칩에 한자 대신 그림(기연 · 단약 셋 · 방치)', JSON.stringify([hz, errs])); const det = await page.evaluate(async () => { const p = document.querySelector('.sk.art .pic'), im = new Image(); im.setAttribute('onload', p.getAttribute('onload')); await new Promise((q) => { im.addEventListener('load', q); im.src = p.src; }); return !im.parentNode; }); await page.waitForTimeout(60);
    ok(det && !errs.length, 'v807 그림이 오기 전에 칸이 다시 그려져도 오류가 없다', JSON.stringify(errs)); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p805')) {   // v805 높이 뛰어도 무인이 보인다
    console.log('— v805 화면이 무인을 따라 올라간다'); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE);
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, F = S.g.ensureFight(), H = document.querySelector('#battle canvas').clientHeight, out = [], raf = () => new Promise((q) => requestAnimationFrame(q)); let t0 = performance.now(); while (performance.now() - t0 < 700) await raf();
      const top = Math.max(...F.def.map.plats.map((p) => p.y)); t0 = performance.now(); while (performance.now() - t0 < 1500) { const h = S.g.ensureFight().hero, q = Math.min(1, (performance.now() - t0) / 900); h.py = h.y = top * q; h.vy = 0; h.plat = -1; await raf(); out.push(window.__cam[3]); } return { H, top, n: out.length, min: Math.round(Math.min(...out)), end: Math.round(out.at(-1)) }; });
    ok(r.n > 10 && r.top > 0 && r.min >= r.H * 0.24 && !errs.length, 'v805 발판 꼭대기까지 솟아도 무인이 위쪽 줄 아래에 있다', JSON.stringify([r, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p807')) {   // v807 쓰러진 몹이 누울 자리
    console.log('— v807 쓰러진 짐승은 등을 대고 눕는다'); const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE);
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, T = g.stage(), n = [0, 0, 0], bad = [], raf = () => new Promise((q) => requestAnimationFrame(q)); T.auto = false; g.S.hero.lv = 60; g.dirtyStats = true; T.top = 80; const t0 = performance.now(), seen = new Set();
      for (const idx of [34, 64]) { T.idx = idx; T.kills = 0; const t1 = performance.now(); while (performance.now() - t1 < 9000) { await raf(); const F = g.ensureFight(); for (const m of F.mobs) if (m.kind === 'mob' && m.hp > 1) m.hp = 1; for (const [l, a, e] of S.klRot()) { n[l]++; seen.add(`${l}:${a.toFixed(2)}`); if (l ? Math.cos(a) > -0.99 : Math.abs(Math.sin(a)) < 0.95) bad.push([l, +a.toFixed(2), e]); } if (n[0] > 30 && n[1] > 20 && n[2] > (idx === 34 ? 5 : 20)) break; } }
      const v = (x) => new URL(x, location.href).href, B = await import(v('js/s2/ui/beast.js')), im = new Image(); im.src = 'art/s2/mob/z9b.webp'; await im.decode(); return { n, bad: bad.slice(0, 4), seen: [...seen], deer: +B.backLine('z9b', im).toFixed(2) }; });
    ok(r.n.every((v) => v > 0) && !r.bad.length && r.deer > 0.3 && r.deer < 0.5 && !errs.length, 'v807 사람은 옆으로 · 네발과 새는 등을 대고 눕는다 · 사슴은 뿔이 아니라 등이 땅에 닿는다', JSON.stringify([r, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p808')) {
    console.log('— v808 설치 · 앱 안 브라우저 · 미리보기');
    const M = JSON.parse(require('fs').readFileSync(require('path').join(__dirname, '../manifest.webmanifest'), 'utf8')); ok(M.orientation === 'landscape', 'v808 설치한 앱은 가로로');
    const AND = 'Mozilla/5.0 (Linux; Android 14; SM-S911N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Mobile Safari/537.36', IOS = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.5 Mobile/15E148 Safari/604.1';
    for (const [nm, ua, VW, VH] of [['안드로이드', AND, 844, 390], ['아이폰', IOS, 667, 375], ['카카오톡', `${AND};KAKAOTALK 2410`, 568, 320]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', userAgent: ua, hasTouch: true, isMobile: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); const og = await page.evaluate(() => ['og:title', 'og:image', 'og:description'].every((k) => document.querySelector(`meta[property="${k}"]`)?.content) && !!document.querySelector('link[rel="apple-touch-icon"]'));
      const band = await page.evaluate(() => { const e = document.querySelector('.inapp'); if (!e) return null; const r = e.getBoundingClientRect(); return { t: e.textContent, in: r.left >= 0 && r.right <= innerWidth + 1 && r.top >= 0, over: e.scrollWidth - e.clientWidth }; });
      if (band) { if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/inapp.png` }); await page.click('.inapp .btn:has-text("닫기")'); }
      await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(async () => { window.__s2.g.stage().auto = false; window.__s2.openKey('mission:3'); await new Promise((r) => setTimeout(r, 300)); });
      const row = await page.evaluate(() => [...document.querySelectorAll('#wb .row')].map((r) => r.querySelector('.name')?.textContent).filter((t) => /설치|바깥/.test(t || '')).join());
      if (nm === '카카오톡') ok(band && /카카오톡 안에서 열렸어요/.test(band.t) && band.in && band.over <= 1 && row === '바깥 브라우저로 열기' && og && !errs.length, `v808 ${nm} — 위에 띠 · 설정에도`, JSON.stringify([band, row, og, errs]));
      else {
        await page.click('#wb .row:has-text("앱으로 설치") .btn'); await page.waitForSelector('#modal:not(.hidden) .op-do'); const h = await page.evaluate(() => { const s = document.querySelector('#modal .sheet'), r = s.getBoundingClientRect(); return { t: s.textContent, in: r.top >= 0 && r.bottom <= innerHeight + 1 }; });
        ok(!band && row === '앱으로 설치' && h.in && (nm === '아이폰') === /Safari와 따로/.test(h.t) && og && !errs.length, `v808 ${nm} — 설치 방법`, JSON.stringify([band, row, h, og, errs]));
        await page.click('#modal .btn:has-text("닫기")');
        if (nm === '안드로이드') { const w = await page.evaluate(async () => { const e = new Event('beforeinstallprompt', { cancelable: true }); let n = 0; e.prompt = () => { n++; }; e.userChoice = Promise.resolve({ outcome: 'accepted' }); window.dispatchEvent(e); window.__s2.openKey('hero:0'); window.__s2.openKey('mission:3'); await new Promise((r) => setTimeout(r, 300)); const b = [...document.querySelectorAll('#wb .row')].find((r) => /앱으로 설치/.test(r.textContent)).querySelector('.btn'), t = b.textContent; b.click(); await new Promise((r) => setTimeout(r, 200)); return [t, n, e.defaultPrevented, document.getElementById('toast').textContent]; }); ok(w[0] === '설치' && w[1] === 1 && w[2] && /설치했어요/.test(w[3]), 'v808 안드로이드 — 설치 창을 단추로', JSON.stringify(w)); }
      }
      await ctx.close();
    }
    { const out = []; for (const app of [true, false]) { const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com/, (r) => r.abort());
      await ctx.addInitScript((app) => { window.__lock = []; try { Object.defineProperty(screen.orientation, 'lock', { configurable: true, value: async (o) => { window.__lock.push(o); } }); } catch { /* */ } const mm = window.matchMedia.bind(window); window.matchMedia = (q) => (/display-mode: fullscreen/.test(q) ? { matches: app, media: q, addEventListener() {}, removeEventListener() {} } : mm(q)); }, app);
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(new URL('classic.html', BASE).href, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__app?.net, null, { timeout: 20000 }); await page.waitForTimeout(300); out.push([app, await page.evaluate(() => window.__lock), errs]); await ctx.close(); }
      ok(out[0][1].join() === 'portrait' && !out[1][1].length && !out[0][2].length && !out[1][2].length, 'v808 설치한 앱에서 연 옛 게임은 세로로 잡는다(브라우저에서는 그대로)', JSON.stringify(out)); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p809')) {
    console.log('— v809 대화 신고 · 숨기기');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const put = () => page.evaluate(() => { const S = window.__s2, M = (id, uid, nick, text) => ({ id, uid, nick, name: nick, text, lv: 30, job: 'bow' }); S.net.uid = 'me'; S.net.reportTalk = async (m) => { window.__rep = m.id; return true; }; const L = [M('1', 'a', '철수', '반가워요'), M('2', 'bad', '나쁜이', '욕설 '.repeat(12)), M('3', 'me', '나', '안녕'), M('4', 'bad', '나쁜이', '또')]; S.talkT.guild(L); S.g.stage().auto = false; S.openKey('chat:0'); S.talkT.world(L); });
      await put(); await page.waitForTimeout(300); const a = await page.evaluate(() => { const X = [...document.querySelectorAll('#wchat .gc-x')], box = document.getElementById('wchat'); return { n: X.length, w: Math.min(...X.map((e) => e.offsetWidth)), over: box.scrollWidth - box.clientWidth, g: (window.__s2.talkT.gHtml().match(/gc-x/g) || []).length }; }); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/talk${VW}.png` });
      await page.click('#wchat .gc-x[data-mid="2"]'); await page.click('#modal .btn:has-text("신고")'); await page.waitForTimeout(200); const rep = await page.evaluate(() => [window.__rep, document.getElementById('toast').textContent]);
      await page.click('#wchat .gc-x[data-mid="2"]'); await page.click('#modal .btn:has-text("숨기기")'); await page.waitForTimeout(200); const h = await page.evaluate(() => [document.getElementById('wchat').textContent.includes('나쁜이'), window.__s2.talkT.gHtml().includes('나쁜이'), document.getElementById('wchat').textContent.includes('철수')]);
      await page.reload(); await page.waitForFunction(() => window.__s2?.g); await page.waitForTimeout(600); await page.evaluate(() => { document.getElementById('modal').classList.add('hidden'); }); await put(); await page.waitForTimeout(200); const h2 = await page.evaluate(() => document.getElementById('wchat').textContent.includes('나쁜이'));
      await page.click('#wb .row:has-text("숨긴 무인 1명") .btn'); await page.click('#modal .btn:has-text("모두 보이기")'); await page.waitForTimeout(200); const back = await page.evaluate(() => document.getElementById('wchat').textContent.includes('나쁜이'));
      ok(a.n === 3 && a.g === 3 && a.w >= 40 && a.over <= 1 && rep[0] === '2' && /신고했어요/.test(rep[1]) && !h[0] && !h[1] && h[2] && !h2 && back && !errs.length, `v809 ${VW} 신고 · 숨기기 · 다시 켜도 · 되돌리기`, JSON.stringify([a, rep, h, h2, back, errs])); await ctx.close();
    }
    { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com/, (r) => r.abort()); const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(new URL('classic.html', BASE).href, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__app?.net && window.__test_reports, null, { timeout: 20000 });
      const v = await page.evaluate(async () => { const n = window.__app.net, log = []; n.reports = async () => [{ id: 'r1', uid: 'a', name: '옛말', text: '옛 게임 말', mid: 'abc' }, { id: 'r2', uid: 'b', name: '새말', text: '새 게임 말', mid: 's2:def' }, { id: 'r3', uid: 'b', name: '새말', text: '새 게임 말', mid: 's2:def' }, { id: 'r4', uid: 'c', name: '문파말', text: '문파 말', mid: 's2g:ghi' }]; n.dropReport = async (id) => { log.push(`drop ${id}`); }; n.talkGet = async (mid) => (mid === 'abc' ? { uid: 'a', text: '옛 게임 말' } : null); n.mute = async (u, _n, ms) => { log.push(`mute ${u} ${ms}`); }; const Z = (m) => new Promise((r) => setTimeout(r, m)); const L = async () => { for (let i = 0; i < 60; i++) { if (i % 15 === 0) window.__test_reports(); await Z(100); const r = [...document.querySelectorAll('#modal .report-row')]; if (r.length === 3) return r; } return []; };   /* 첫 창(무인 고르기)이 늦게 떠 덮으면 다시 연다 */
        const R = await L(); if (!R.length) return { rows: [], log, m: document.querySelector('#modal')?.textContent.slice(0, 120) }; const rows = R.map((e) => [e.querySelector('small').textContent.replace(/\s+/g, ' ').trim(), [...e.querySelectorAll('.btn')].map((x) => x.textContent).join('/')]); [...R[1].querySelectorAll('.btn')].find((x) => x.textContent === '1일').click(); for (let i = 0; i < 40 && log.length < 3; i++) await Z(50); return { rows, log }; });
      ok(v.rows.length === 3 && !/새 게임/.test(v.rows[0][0]) && /말 지우기/.test(v.rows[0][1]) && /신고 2명 · 새 게임 ·/.test(v.rows[1][0]) && !/말 지우기/.test(v.rows[1][1]) && /새 게임 문파/.test(v.rows[2][0]) && !/말 지우기/.test(v.rows[2][1]) && v.log.join() === 'mute b 86400000,drop r2,drop r3' && !errs.length, 'v809 운영자 신고함 — 새 게임 말은 「새 게임」으로 뜨고 찾을 수 없는 말에는 「말 지우기」가 없다', JSON.stringify([v, errs])); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p810')) {
    console.log('— v810 버그 신고');
    for (const [VW, VH] of [[568, 320], [844, 390]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(() => { const S = window.__s2; S.g.stage().auto = false; window.__bug = []; S.net.bugReport = async (o) => { if (window.__bugFail) { const e = new Error('x'); e.code = 'unavailable'; throw e; } window.__bug.push(o); return 'id'; }; S.bugNote('시험 오류', 'at x'); S.bugNote('시험 오류', 'at x'); S.openKey('mission:3'); });
      const open = () => page.click('#wb .row:has-text("버그 신고") .btn'), send = () => page.click('#modal .btn:has-text("보내기")'), tst = () => page.evaluate(() => document.getElementById('toast').textContent);
      await open(); const fit = await page.evaluate(() => { const s = document.querySelector('#modal .sheet'), r = s.getBoundingClientRect(); return [r.top >= 0 && r.bottom <= innerHeight + 1, s.scrollHeight - s.clientHeight]; }); if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/bug${VW}.png` });
      await page.fill('.bug-t', 'ㅇ'); await send(); await page.waitForTimeout(150); const short = [await tst(), await page.isVisible('.bug-t')];
      await page.click('.bug-t'); await page.fill('.bug-t', ''); await page.keyboard.type('가방이 1 이상해요'); await page.evaluate(() => { window.__bugFail = 1; }); await send(); await page.waitForTimeout(200); const fail = await tst();
      await page.evaluate(() => { window.__bugFail = 0; }); await open(); const kept = await page.inputValue('.bug-t'); await page.uncheck('.bug-c input'); await send(); await page.waitForTimeout(200); const v = await page.evaluate(() => { const o = window.__bug[0]; return o && { t: o.text, save: o.save, b: o.build, lv: o.lv, e: JSON.parse(o.errs).length, n: window.__bug.length }; }), done = await tst();
      ok(fit[0] && fit[1] <= 2 && /조금만 적어/.test(short[0]) && short[1] && /글은 남겨/.test(fail) && kept === '가방이 1 이상해요' && v && v.t === kept && v.save === '' && /^ifu-v/.test(v.b) && v.lv >= 1 && v.e === 1 && v.n === 1 && /보냈어요/.test(done) && !errs.length, `v810 ${VW} 적기 · 짧으면 되묻기 · 못 보내면 글 남김 · 진행은 뺄 수 있음`, JSON.stringify([fit, short, fail, kept, v, done, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p811')) {
    console.log('— v811 입막음 알림 · 풀기');
    { const ctx = await b.newContext({ viewport: { width: 568, height: 320 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, n = S.net, Z = (m) => new Promise((r) => setTimeout(r, m)), out = []; S.g.stage().auto = false; S.g.S.hero.lv = 30; n.worldChatWatch = () => () => {}; Object.defineProperty(n, 'online', { configurable: true, value: true }); n.worldSay = async () => { throw Object.assign(new Error('x'), { code: window.__code }); }; n.mutedUntil = async () => window.__till; S.openKey('chat:0'); await Z(100);
        for (const [code, ms] of [['permission-denied', 59.5 * 60e3], ['permission-denied', 23.99 * 3600e3], ['permission-denied', 9e15], ['permission-denied', 0], ['unavailable', 3600e3]]) { window.__code = code; window.__till = ms ? Date.now() + ms : 0; document.querySelector('#toast').replaceChildren(); S.worldReset(); document.querySelector('#wchat-in').value = '안녕하세요'; const r = S.worldSend(); const one = () => [...document.querySelectorAll('#toast .toast')].map((e) => e.textContent).find((t) => /막았어요|보낼 수 없|보내지 못/.test(t)) || ''; for (let i = 0; i < 40 && !one(); i++) await Z(50); out.push([r, one(), document.querySelector('#wchat-in').value]); }
        return out; });
      const T = v.map((x) => x[1]);
      ok(/— 1시간 뒤에 말할 수 있어요$/.test(T[0]) && /— 24시간 뒤에 말할 수 있어요$/.test(T[1]) && T[2] === '운영자가 입을 막았어요 — 대화를 쓸 수 없어요' && T[3] === '보낼 수 없어요(잠시 뒤 다시)' && T[4] === '보내지 못했어요' && v.every((x) => x[0] === true && x[2] === '안녕하세요') && !errs.length, 'v811 말이 막히면 언제 풀리는지 알려 주고 쓰던 글은 남는다', JSON.stringify([v, errs])); await ctx.close(); }
    { const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com/, (r) => r.abort()); const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(new URL('classic.html', BASE).href, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__app?.net && window.__test_reports, null, { timeout: 20000 });
      await page.waitForSelector('#modal:not(.hidden) .char-card, #modal:not(.hidden) .btn', { timeout: 30000 });   /* 첫 창(무인 고르기)이 뜬 뒤에 */
      const v = await page.evaluate(async () => { const n = window.__app.net, log = [], Z = (m) => new Promise((r) => setTimeout(r, m)); let L = [{ uid: 'p', name: '영구이', reason: '욕설', until: { toDate: () => new Date(253402300799000) } }, { uid: 'h', name: '한시간', reason: '도배', until: { toDate: () => new Date(2026, 11, 24, 15, 30) } }]; n.reports = async () => []; n.mutes = async () => L; n.unmute = async (u) => { log.push(u); L = L.filter((x) => x.uid !== u); };
        const R = () => [...document.querySelectorAll('#modal .report-row.held')], T = () => R().map((e) => e.innerText.replace(/\\s+/g, ' ').trim()); for (let i = 0; i < 60 && R().length !== 2; i++) { if (i % 15 === 0) window.__test_reports(); await Z(100); } const a = T(), none = /신고가 없어요/.test(document.querySelector('#modal').textContent), box = document.querySelector('#modal .report-list'), over = box.scrollWidth - box.clientWidth; R()[0]?.querySelector('.btn').click(); for (let i = 0; i < 100 && R().length !== 1; i++) { if (i % 40 === 39 && !R().length) window.__test_reports(); await Z(50); } return { a, none, over, log, b: T(), toast: document.querySelector('#toast').textContent }; });
      if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/held.png` });
      ok(v.a.length === 2 && /영구이 · 영구/.test(v.a[0]) && /한시간 · 12\. ?24\..*까지/.test(v.a[1]) && v.none && v.over <= 0 && v.log.join() === 'p' && v.b.length === 1 && /한시간/.test(v.b[0]) && /영구이 — 입막음을 풀었어요/.test(v.toast) && !errs.length, 'v811 운영자 신고함 — 지금 막힌 무인을 보고 푼다', JSON.stringify([v, errs])); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p812')) {
    console.log('— v812 신고된 말 지우기');
    for (const [VW, VH] of [[390, 844], [844, 390]]) { const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com/, (r) => r.abort()); const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(new URL('classic.html', BASE).href, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__app?.net && window.__test_reports, null, { timeout: 20000 });
      await page.waitForSelector('#modal:not(.hidden) .char-card, #modal:not(.hidden) .btn', { timeout: 30000 });   /* 첫 창(무인 고르기)이 뜬 뒤에 */
      const v = await page.evaluate(async () => { const n = window.__app.net, log = [], Z = (m) => new Promise((r) => setTimeout(r, m)), at = (h) => ({ toDate: () => new Date(2026, 11, 23, h, 30) });
        const docs = { 'chat/old': { uid: 'o', name: '옛말', text: '옛 나쁜 말' }, 's2_chat/world/msgs/w': { uid: 'a', nick: '철수', text: '나쁜 말' }, 'guilds/ABC234/messages/g': { uid: 'b', name: '영희', text: '문파 나쁜 말' }, 's2_chat/world/msgs/f': { uid: 'c', nick: '민수', text: '좋은 아침이에요' } };
        let R = [['r1', 'a', '철수', '나쁜 말', 's2:w'], ['r2', 'b', '영희', '문파 나쁜 말', 's2g:ABC234/g'], ['r3', 'c', '민수', '지어낸 욕', 's2:f'], ['r4', 'e', '문파원', '어느 문파인지 모르는 말', 's2g:zz'], ['r5', 'o', '옛말', '옛 나쁜 말', 'old']].map(([id, uid, name, text, mid], i) => ({ id, uid, name, text, mid, at: at(20 - i) })), M = [];
        n.isAdmin = () => true; n.fs = { doc: (db, ...p) => p.join('/'), getDoc: async (p) => ({ exists: () => p in docs, data: () => docs[p] }), deleteDoc: async (p) => { log.push(p); delete docs[p]; R = R.filter((x) => `reports/${x.id}` !== p); } };
        n.reports = async () => R; n.mutes = async () => M; n.mute = async (uid, name) => { log.push(`mute ${uid}`); M = [...M, { uid, name, reason: '욕', until: at(23) }]; };
        const row = (t) => [...document.querySelectorAll('#modal .report-row:not(.held)')].find((x) => x.querySelector('.report-text').textContent === t), look = (t) => { const e = row(t); return e ? [e.querySelector('small').textContent.replace(/\s+/g, ' ').trim(), [...e.querySelectorAll('.btn')].map((x) => x.textContent).join('/')] : null; };
        for (let i = 0; i < 80 && !row('나쁜 말'); i++) { if (i % 20 === 0) window.__test_reports(); await Z(100); }
        const press = async (t, btn) => { const a = JSON.stringify(look(t)); [...(row(t)?.querySelectorAll('.btn') || [])].find((x) => x.textContent === btn)?.click(); for (let i = 0; i < 60 && JSON.stringify(look(t)) === a; i++) await Z(50); return look(t); };
        const first = ['나쁜 말', '문파 나쁜 말', '지어낸 욕', '어느 문파인지 모르는 말', '옛 나쁜 말'].map(look), fake = row('지어낸 욕')?.innerText.replace(/\s+/g, ' '), step = [];
        step.push(await press('나쁜 말', '말 지우기'), log.splice(0).join()); step.push(await press('문파 나쁜 말', '1시간'), log.splice(0).join()); window.__step = async () => { step.push(await press('나쁜 말', '1일'), log.splice(0).join()); step.push(await press('문파 나쁜 말', '말 지우기'), log.splice(0).join()); step.push(await press('지어낸 욕', '넘기기'), log.splice(0).join()); step.push(await press('옛 나쁜 말', '말 지우기'), log.splice(0).join()); const box = document.querySelector('#modal .report-list'); return { first, fake, step, over: box.scrollWidth - box.clientWidth, left: Object.keys(docs).join() }; }; });
      if (process.env.SHOT) await page.screenshot({ path: `${process.env.SHOT}/del${VW}.png` });
      const w = await page.evaluate(() => window.__step()), F = w.first, P = w.step, B = '1시간/1일/영구/말 지우기/넘기기', C = '1시간/1일/영구/넘기기';
      ok(F.every(Boolean) && F[0][1] === B && F[1][1] === B && /새 게임 문파/.test(F[1][0]) && F[4][1] === B && F[3][1] === C && /지울 말을 못 찾음/.test(F[3][0]) && !/못 찾음|지워진/.test(F[0][0] + F[1][0] + F[4][0]) && /신고 글이 실제 말과 달라요 — 실제는 민수: 좋은 아침이에요/.test(w.fake), `v812 ${VW} 신고함 — 실제 말을 찾아 견주고 지울 수 있는 말에만 「말 지우기」`, JSON.stringify([F, w.fake]));
      ok(/지워진 말/.test(P[0]?.[0]) && P[0][1] === C && P[1] === 's2_chat/world/msgs/w' && /입막음 중/.test(P[2]?.[0]) && P[2][1] === B && P[3] === 'mute b' && P[4] === null && P[5] === 'mute a,reports/r1' && P[6] === null && P[7] === 'guilds/ABC234/messages/g,reports/r2' && P[8] === null && P[9] === 'reports/r3' && /지워진 말/.test(P[10]?.[0]) && P[11] === 'chat/old' && w.left === 's2_chat/world/msgs/f' && w.over <= 0 && !errs.length, `v812 ${VW} 지우기와 입막음을 이어서 — 둘 다 했거나 넘기면 신고가 사라진다`, JSON.stringify([P, w.left, w.over, errs])); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p813')) {
    console.log('— v813 새 게임 설정의 운영자 신고함');
    for (const [VW, VH] of [[568, 320], [844, 390], [390, 844]]) {   // 마지막은 세로로 든 휴대폰(화면을 돌려 그림)
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', ...(VW < VH ? { hasTouch: true, isMobile: true } : {}) }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForFunction(() => window.__s2.net.status === 'offline', null, { timeout: 15000 });
      // 서버 흉내 — 문서 자리(글) → 내용. 묻고 고친 것은 __log에
      const mark = () => page.evaluate(() => { const S = window.__s2, b = document.getElementById('b-opt'); S.openKey('mission:3'); const q = document.querySelector('#wb .op-sec'), r = document.querySelector('#wb [data-op="op"] .row'); return { first: q.dataset.op, desc: r?.querySelector('.desc').textContent || '', dot: b.classList.contains('dot-on') ? b.dataset.dot : '', px: getComputedStyle(b, '::after').width, log: window.__log.splice(0).join() }; });
      const none = await page.evaluate(async () => { const S = window.__s2, n = S.net, at = (h) => ({ toDate: () => new Date(2026, 11, 23, h, 30) }), ADMIN = window.__admin = (await import(new URL('js/firebase-config.js', location.href).href)).ADMIN_UID, log = window.__log = []; S.g.stage().auto = false;
        const DB = window.__db = { 's2_chat/world/msgs/w': { uid: 'a', nick: '철수', text: '나쁜 말' }, 's2_chat/world/msgs/f': { uid: 'c', nick: '민수', text: '좋은 아침이에요' }, 's2_chat/world/msgs/o': { uid: ADMIN, nick: '운영자', text: '내 말' }, 'guilds/ABC234/messages/g': { uid: 'b', name: '영희', text: '문파 나쁜 말' }, 'mutes/z': { name: '막힌이', reason: '도배', until: { toDate: () => new Date(253402300799000) } } };
        [['a', '철수', '나쁜 말', 's2:w'], ['a', '철수', '나쁜 말', 's2:w'], ['b', '영희', '문파 나쁜 말', 's2g:ABC234/g'], ['c', '민수', '지어낸 <b>욕</b>', 's2:f'], [ADMIN, '운영자', '내 말', 's2:o']].forEach(([uid, name, text, mid], i) => { DB[`reports/r${i + 1}`] = { uid, name, text, mid, at: at(20 - i) }; });
        const under = (c) => Object.keys(DB).filter((k) => k.startsWith(`${c}/`) && !k.slice(c.length + 1).includes('/')), J = (d, ...p) => p.join('/');
        n.db = {}; n.fs = { doc: J, collection: J, query: (c) => c, where() {}, orderBy() {}, limit() {}, getDocs: async (c) => ({ docs: under(c).map((k) => ({ id: k.split('/').pop(), data: () => DB[k] })) }), getDoc: async (k) => ({ exists: () => k in DB, data: () => DB[k] }), getCountFromServer: async (c) => { log.push(`count ${c}`); return { data: () => ({ count: under(c).length }) }; }, deleteDoc: async (k) => { if (window.__deny) throw Object.assign(new Error('x'), { code: 'permission-denied' }); log.push(`-${k}`); delete DB[k]; }, setDoc: async (k, d) => { log.push(`+${k}`); DB[k] = d; }, Timestamp: { now: () => 0, fromMillis: (ms) => ({ toDate: () => new Date(ms) }) } };
        n.uid = 'me'; await S.repCheck(); S.openKey('mission:3'); return [!!document.querySelector('#wb [data-op="op"]'), document.getElementById('b-opt').classList.contains('dot-on'), log.join()]; });
      await page.evaluate(async () => { window.__s2.net.uid = window.__admin; await window.__s2.repCheck(); }); const m0 = await mark(); if (process.env.SHOT) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env.SHOT}/op${VW}.png` }); }
      const open = async () => { await page.click('#wb [data-op="op"] .btn'); await page.waitForSelector('#modal .report-row, #modal .report-list .muted:text-is("신고가 없어요 👍")'); }, shut = async () => { await page.click('#modal .btn:text-is("닫기")'); await page.waitForTimeout(150); return mark(); };
      await open(); const fit = await page.evaluate(() => { const q = (s) => document.querySelector(s), sh = q('#modal .sheet'), L = q('#modal .report-list'), B = [...L.querySelectorAll('.btn')], R = (e) => e.getBoundingClientRect(), s = R(sh), c = R(sh.lastElementChild); return { in: s.left >= 0 && s.top >= 0 && s.right <= innerWidth + 1 && s.bottom <= innerHeight + 1, over: [sh.scrollHeight - sh.clientHeight, L.scrollWidth - L.clientWidth], more: L.scrollHeight > L.clientHeight + 20, cut: B.filter((b) => b.scrollWidth > b.clientWidth + 1).length, h: Math.min(...B.map((b) => b.offsetHeight)), w: Math.min(...B.map((b) => b.offsetWidth)), close: [c.top >= 0, c.bottom <= innerHeight + 1] }; });
      if (process.env.SHOT) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env.SHOT}/rep${VW}.png` }); }
      const v = await page.evaluate(async () => { const Z = (m) => new Promise((r) => setTimeout(r, m)), log = window.__log, L = () => document.querySelector('#modal .report-list'), P = (e) => e.querySelector('.report-text').textContent, row = (t, h) => [...L().querySelectorAll(h ? '.report-row.held' : '.report-row:not(.held)')].find((x) => P(x) === t), look = (e) => (e ? [e.querySelector('small').textContent, [...e.querySelectorAll('.btn')].map((x) => x.textContent).join('/')] : null);
        const press = async (t, btn, h) => { const e = row(t, h), b = [...e.querySelectorAll('.btn')].find((x) => x.textContent === btn); b.click(); const lock = [...e.querySelectorAll('.btn')].every((x) => x.disabled); for (let i = 0; i < 60 && e.isConnected; i++) await Z(50); return [lock, look(row(t, h)), log.splice(0).join(), L().querySelectorAll('.held').length]; };
        const all = [...L().querySelectorAll('.report-row')].map((e) => [P(e), ...look(e)]), plain = !row('지어낸 <b>욕</b>').querySelector('.report-text').children.length, fake = row('지어낸 <b>욕</b>').innerText.replace(/\s+/g, ' ');
        window.__deny = 1; const no = await press('나쁜 말', '말 지우기'), say = document.querySelector('#toast').textContent; window.__deny = 0;
        return { all, plain, fake, no, say, a: await press('나쁜 말', '말 지우기'), b: await press('나쁜 말', '1시간'), c: await press('지어낸 <b>욕</b>', '넘기기'), d: await press('내 말', '말 지우기'), e: await press('나쁜 말', '풀기', 1), f: await press('문파 나쁜 말', '영구') }; });
      const m1 = await shut(); await open(); const g2 = await page.evaluate(async () => { [...document.querySelectorAll('#modal .report-row:not(.held) .btn')].find((x) => x.textContent === '말 지우기').click(); const L = document.querySelector('#modal .report-list'); for (let i = 0; i < 60 && !/신고가 없어요/.test(L.textContent); i++) await new Promise((r) => setTimeout(r, 50)); return [L.querySelectorAll('.report-row:not(.held)').length, L.querySelectorAll('.held').length, window.__log.splice(0).join()]; }); const m2 = await shut();
      const F = '1시간/1일/영구/말 지우기/넘기기', C = '1시간/1일/영구/넘기기', A = v.all;
      ok(none.join() === 'false,false,' && m0.first === 'op' && m0.desc === '확인할 신고 5건' && m0.dot === 'red' && m0.px === '8px' && m0.log === 'count reports', `v813 ${VW} 설정 — 운영자만 신고함 줄 · 신고 수 · 빨간 점(보통 무인은 서버에 묻지도 않음)`, JSON.stringify([none, m0]));
      ok(fit.in && fit.over[0] <= 1 && fit.over[1] <= 1 && fit.more && !fit.cut && fit.h >= 40 && fit.w >= 44 && fit.close.every(Boolean), `v813 ${VW} 신고함 창 — 목록만 넘기고 닫기는 보임 · 단추 글자 · 크기`, JSON.stringify(fit));
      ok(A.length === 5 && /신고 2명 · 새 게임 · /.test(A[0][1]) && A[0][2] === F && /신고 1명 · 새 게임 문파 · /.test(A[1][1]) && A[1][2] === F && A[2][2] === F && v.plain && /실제 말과 달라요 — 실제는 민수: 좋은 아침이에요/.test(v.fake) && A[3][2] === '말 지우기/넘기기' && A[4][0] === '도배' && / · 영구$/.test(A[4][1]) && A[4][2] === '풀기', `v813 ${VW} 신고 줄 — 같은 말은 하나로 · 글은 글자 그대로 · 제 말은 막는 단추 없음 · 막힌 무인`, JSON.stringify([A, v.plain, v.fake]));
      ok(v.no[0] && v.no[1]?.[1] === F && v.no[2] === '' && /하지 못했어요 — permission-denied/.test(v.say) && v.a[0] && /지워진 말/.test(v.a[1]?.[0]) && v.a[1][1] === C && v.a[2] === '-s2_chat/world/msgs/w' && v.b[1] === null && v.b[2] === '+mutes/a,-reports/r1,-reports/r2' && v.b[3] === 2 && v.c[1] === null && v.c[2] === '-reports/r4' && v.d[1] === null && v.d[2] === '-s2_chat/world/msgs/o,-reports/r5' && v.e[2] === '-mutes/a' && v.e[3] === 1 && /입막음 중/.test(v.f[1]?.[0]) && v.f[2] === '+mutes/b', `v813 ${VW} 지우기 · 입막음 · 넘기기 · 풀기 · 안 되면 그대로`, JSON.stringify(v));
      ok(m1.desc === '확인할 신고 1건' && m1.dot === 'red' && m1.log === 'count reports' && g2.join() === '0,2,-guilds/ABC234/messages/g,-reports/r3' && /지우기 · 입막음 · 풀기/.test(m2.desc) && m2.dot === '' && !errs.length, `v813 ${VW} 닫으면 다시 셈 · 다 하면 점이 꺼짐`, JSON.stringify([m1, g2, m2, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p817')) {
    console.log('— v817 처음 화면 — 레벨이 오르면 칩이 하나씩');
    for (const [VW, VH] of [[844, 390], [667, 375]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2hud = true; });   // 자동 시험에서는 이 깃발이 있어야 처음 화면 줄이기가 켜진다
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      // 축제는 날짜를 탄다 — 멀리(사흘 뒤) · 가까이(스무 시간 뒤) · 축제 중을 시험이 고른다
      await page.evaluate(() => { const g = window.__s2.g, real = g.festInfo.bind(g); g.stage().auto = false; window.__fm = 3 * 864e5;
        g.festInfo = () => { const r = real(), m = window.__fm; return m === 'on' ? { ...r, on: true, fest: r.fest || r.next, leftMs: 864e5 } : { ...r, on: false, next: r.next || r.fest, nextMs: m, leftMs: m }; }; });
      await page.waitForTimeout(1300);
      const hud = () => page.evaluate(() => { const vis = (e) => !!e && !!e.offsetParent && e.getBoundingClientRect().width > 0, R = (id) => document.getElementById(id).getBoundingClientRect();
        const chips = ['qc', 'nx', 'fc', 'rc', 'bf', 'idl', 'ev'].filter((id) => vis(document.getElementById(id))), hit = [];
        for (let i = 0; i < chips.length; i++) for (let j = i + 1; j < chips.length; j++) { const a = R(chips[i]), c = R(chips[j]); if (a.left < c.right - 1 && c.left < a.right - 1 && a.top < c.bottom - 1 && c.top < a.bottom - 1) hit.push(`${chips[i]}×${chips[j]}`); }
        return { n: [...document.querySelectorAll('#battle button, #battle [role=button]')].filter(vis).length, chips: chips.join(), lock: [...document.querySelectorAll('#slots .sk.locked')].filter(vis).length, lockAll: document.querySelectorAll('#slots .sk.locked').length, hit,
          rcTop: chips.includes('rc') ? Math.round(R('rc').top - R('qc').top) : null, bfTop: chips.includes('bf') ? Math.round(R('bf').top - R('qc').top) : null }; });
      const set = async (fn) => { await page.evaluate(fn); await page.waitForTimeout(1300); return hud(); };
      const h1 = await hud();
      ok(h1.n <= 21 && h1.chips === 'qc,rc' && h1.lock === 1 && h1.lockAll === 5 && h1.rcTop === (VW <= 760 ? -22 : 0) && !h1.hit.length, `v817 ${VW} Lv 1 — 칩은 길잡이 · 받을 보상뿐(단추 21개 아래) · 잠긴 무공 칸은 하나 · 보상 칩이 기연 자리로`, JSON.stringify(h1));
      const h5 = await set(() => { const g = window.__s2.g; g.S.hero.lv = 5; g.dirtyStats = true; });
      ok(h5.chips === 'qc,nx,rc,bf' && (VW <= 760 ? h5.rcTop === -22 && h5.bfTop === -22 : h5.rcTop === 0 && h5.bfTop >= 36) && !h5.hit.length, `v817 ${VW} Lv 5 — 다음 열림 · 단약이 나온다(원정 · 기연 · 먼 축제는 아직)`, JSON.stringify(h5));
      const h8 = await set(() => { const g = window.__s2.g; g.S.hero.lv = 8; g.dirtyStats = true; });
      ok(h8.chips === 'qc,nx,rc,bf,idl' && !h8.hit.length, `v817 ${VW} Lv 8 — 원정(방치) 칩이 나온다`, JSON.stringify(h8));
      const hf = await set(() => { window.__s2.g.fateKill(300); });
      ok(hf.chips === 'qc,nx,fc,rc,bf,idl' && (VW <= 760 ? hf.rcTop === -22 : hf.rcTop >= 36) && !hf.hit.length, `v817 ${VW} 기연이 처음 찾아오면 기연 칩 · 보상 칩은 제자리로`, JSON.stringify(hf));
      const hp = await set(() => { const f = window.__s2.g.fate(); f.ready = 0; f.g = 0; f.n = 1; });
      ok(/fc/.test(hp.chips), `v817 ${VW} 한 번 고른 뒤로는 0%여도 기연 칩이 남는다`, hp.chips);
      const e1 = await set(() => { window.__fm = 20 * 3600e3; }), e2 = await set(() => { window.__fm = 'on'; }), e3 = await set(() => { window.__fm = 3 * 864e5; });
      ok(/ev/.test(e1.chips) && /ev/.test(e2.chips) && !/ev/.test(e3.chips) && !e1.hit.length && !e2.hit.length, `v817 ${VW} 축제 칩 — 하루 전부터 · 축제 중 보이고 멀면 숨는다`, JSON.stringify([e1.chips, e2.chips, e3.chips, e1.hit, e2.hit]));
      const hx = await set(() => { const g = window.__s2.g, f = g.fate(); g.S.hero.lv = 1; g.dirtyStats = true; f.n = 0; f.ready = 0; f.g = 0; window.__fm = 'on'; });
      ok(hx.chips === 'qc,rc' && !hx.hit.length, `v817 ${VW} Lv 1로 돌아가면 다시 길잡이 · 받을 보상뿐(축제 중이어도 Lv 5부터)`, JSON.stringify(hx));
      const hy = await set(() => { const g = window.__s2.g; g.bfEat('exp'); g.S.wallet['ticket:exped'] = 2; g.startExped(12); window.__s2.paintBf(true); window.__s2.paintIdl(true); });
      ok(hy.chips === 'qc,rc,bf,idl' && !hy.hit.length, `v817 ${VW} Lv 1이어도 먹은 단약 · 보낸 원정은 보인다`, JSON.stringify(hy));
      const h60 = await set(() => { const g = window.__s2.g; g.S.hero.lv = 60; g.dirtyStats = true; window.__fm = 3 * 864e5; });
      ok(/nx/.test(h60.chips) && /bf/.test(h60.chips) && /idl/.test(h60.chips) && !/ev/.test(h60.chips) && h60.lock === 1 && !h60.hit.length && !errs.length, `v817 ${VW} Lv 60 — 칩이 다 있고 먼 축제 칩만 없다 · 오류 없음`, JSON.stringify([h60, errs]));
      await ctx.close();
    }
    // 깃발이 없는 자동 시험에서는 예전처럼 Lv 1에도 다 보인다(다른 시험 흐름이 이 칩들을 누른다)
    { const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(1300);
      const p = await page.evaluate(() => ({ chips: ['nx', 'fc', 'bf', 'idl', 'ev'].filter((id) => document.getElementById(id).offsetParent).join(), lock: [...document.querySelectorAll('#slots .sk.locked')].filter((e) => e.offsetParent).length }));
      ok(p.chips === 'nx,fc,bf,idl,ev' && p.lock === 5, 'v817 깃발 없는 자동 시험 — Lv 1에도 칩 다섯 · 잠긴 칸 다섯(예전 그대로)', JSON.stringify(p)); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p818')) {
    console.log('— v818 성장 창 묶기 — 캐릭터 다섯 칸 · 지도 두 칸 · 묶은 칸은 칸 줄 안에서 펼쳐진다');
    for (const [VW, VH] of [[844, 390], [568, 320]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; g.S.hero.lv = 60; g.S.wallet.gold = 5e7; g.dirtyStats = true; });
      const strip = () => page.evaluate(() => { const st = document.querySelector('#panel-body .seg.wide'), bs = [...st.querySelectorAll('button')];
        return { t: bs.map((x) => x.textContent + (x.classList.contains('on') ? '*' : '')).join('|'), grp: bs.filter((x) => x.classList.contains('grp')).length, off: bs.filter((x) => x.classList.contains('grp-off')).map((x) => x.textContent).join(), over: st.scrollWidth - st.clientWidth, top: document.getElementById('panel-body').scrollTop }; });
      await page.click('.nb[data-tab="char"]'); await page.waitForTimeout(250);
      const s0 = await strip();
      ok(s0.t === '스탯*|무공|전직|경지|기록' && s0.off === '무공,경지,기록' && s0.grp === 0 && s0.over <= 1, `v818 ${VW} 캐릭터 창 — 다섯 칸(묶은 칸 셋은 닫혀 있다) · 넘침 없음`, JSON.stringify(s0));
      await page.click('#panel-body .subtabs button:text-is("무공")'); await page.waitForSelector('#wb .sk-top');
      const s1 = await strip();
      ok(s1.t === '스탯|무공*|무공 강화|마스터리|전직|경지|기록' && s1.grp === 3 && s1.over <= 1, `v818 ${VW} 「무공」을 열면 칸 줄 안에서 셋으로 펼쳐진다 · 넘침 없음`, JSON.stringify(s1));
      await page.evaluate(() => { document.getElementById('panel-body').scrollTop = 200; });
      await page.click('#panel-body .subtabs button[data-sec="hero:4"]'); await page.waitForSelector('#wb .sk-tree');
      const s2 = await strip();
      ok(s2.t === '스탯|무공|무공 강화*|마스터리|전직|경지|기록' && s2.top === 0, `v818 ${VW} 묶음을 바꾸면 그 화면이 맨 위부터`, JSON.stringify(s2));
      const keep = await page.evaluate(() => { const pb = document.getElementById('panel-body'); pb.scrollTop = 120; const was = pb.scrollTop; window.__s2.openKey('hero:4'); return [was, pb.scrollTop]; });
      ok(keep[0] > 0 && keep[1] === keep[0], `v818 ${VW} 같은 묶음을 다시 그리면 보던 자리 그대로`, keep.join(' → '));
      await page.click('#panel-body .subtabs button:text-is("전직")'); await page.waitForTimeout(250);
      const s3 = await strip();
      await page.click('#panel-body .subtabs button:text-is("무공")'); await page.waitForSelector('#wb .sk-tree');
      const s4 = await strip();
      ok(s3.t === '스탯|무공|전직*|경지|기록' && s4.t === '스탯|무공|무공 강화*|마스터리|전직|경지|기록', `v818 ${VW} 다른 칸으로 가면 접히고 · 다시 열면 보던 묶음(무공 강화)`, `${s3.t} / ${s4.t}`);
      const dl = [];
      for (const [k, want, tt] of [['grow:4', '강호행', '캐릭터'], ['title:0', '칭호', '캐릭터'], ['hero:2', '마스터리', '캐릭터'], ['mx:0', '요괴록', '지도'], ['dex:0', '두목 도감', '지도'], ['rec:0', '기록', '캐릭터'], ['grow:3', '경지', '캐릭터']]) {
        await page.evaluate((k) => window.__s2.openKey(k), k); await page.waitForTimeout(200);
        const on = await page.evaluate(() => [document.querySelector('#panel-body .subtabs button.on')?.textContent, document.getElementById('panel-title').textContent, document.querySelectorAll('#wb > *').length, document.querySelector('#panel-body .seg.wide').scrollWidth - document.querySelector('#panel-body .seg.wide').clientWidth]);
        if (on[0] !== want || !on[1].includes(tt) || !on[2] || on[3] > 1) dl.push(`${k}→${on.join('/')}`);
      }
      ok(!dl.length, `v818 ${VW} 열쇠로 열면 그 묶음이 펼쳐져 보인다(강호행 · 칭호 · 마스터리 · 요괴록 · 두목 도감 · 기록 · 경지) · 넘침 없음`, dl.join(' '));
      await page.evaluate(() => window.__s2.openKey('content:3')); await page.waitForTimeout(250);
      const m0 = await strip();
      await page.click('#panel-body .subtabs button:text-is("도감")'); await page.waitForSelector('#wb .dex-grid');
      const m1 = await strip();
      ok(m0.t === '스테이지*|도감' && m0.off === '도감' && m1.t === '스테이지|두목 도감*|요괴록|장비 도감' && m1.grp === 3, `v818 ${VW} 지도 창 — 두 칸 · 「도감」을 열면 두목 도감 · 요괴록 · 장비 도감(v831)`, `${m0.t} / ${m1.t}`);
      const dots = await page.evaluate(async () => { const S = window.__s2, Z = (m) => new Promise((f) => setTimeout(f, m)), a = {}, grp = () => [...document.querySelectorAll('#panel-body .subtabs button')].find((x) => x.textContent === '무공');
        for (const k of Object.keys(JSON.parse(localStorage.getItem('ifu.s2.dots') || '{}'))) if (/^hero:/.test(k)) localStorage.removeItem('ifu.s2.dots');
        S.g.S.wallet.gold = 5e7; S.g.S.hero.lv = 61; S.g.dirtyStats = true;   // 레벨이 올라 무공 점수가 새로 생김 → 무공 강화에 금빛
        S.openKey('hero:0'); await Z(200); S.navDots(); a.d4 = S.dots()['hero:4'] || ''; a.g = grp()?.dataset.dot || '';
        S.openKey('hero:1'); await Z(200); S.navDots(); const sec = document.querySelector('#panel-body .subtabs button[data-sec="hero:4"]'); a.s4 = sec?.classList.contains('dot-on') ? sec.dataset.dot : '';
        S.openKey('hero:4'); await Z(200); S.navDots(); S.openKey('hero:0'); await Z(200); S.navDots(); a.after = S.dots()['hero:4'] || ''; return a; });
      ok(dots.d4 === 'gold' && dots.g === 'gold' && dots.s4 === 'gold' && dots.after === '' && !errs.length, `v818 ${VW} 점 — 닫힌 묶음은 안의 것 가운데 가장 급한 빛 · 펼치면 묶음마다 · 본 묶음은 꺼짐 · 오류 없음`, JSON.stringify([dots, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p819')) {
    console.log('— v819 끝없는 길 — 200칸 뒤로도 · 지도 맨 끝 카드 · 서열 「최고 칸」');
    for (const [VW, VH] of [[844, 390], [568, 320]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      const map = () => page.evaluate(() => { const e = document.querySelector('#wb .mp-ch.mp-end'), wb = document.getElementById('wb'), pb = document.getElementById('panel-body');
        return { n: document.querySelectorAll('#wb .mp-ch').length, lock: !!e && e.classList.contains('lock') && e.disabled, endCur: !!e && e.classList.contains('cur'), t: e?.querySelector('.mp-t')?.textContent || '', p: e?.querySelector('.mp-p')?.textContent || '', go: e?.querySelector('.mp-go')?.textContent || '', endImg: e ? e.querySelectorAll('img').length : -1,
          boss: !!document.querySelector('#wb .mp-n.boss img'), nodes: document.querySelectorAll('#wb .mp-n').length, now: document.querySelectorAll('#wb .mp-n.now').length, clr: document.querySelectorAll('#wb .mp-n.clr').length, cur: document.querySelector('#wb .mp-ch.cur')?.dataset.ch, done20: document.querySelector('#wb .mp-ch[data-ch="20"]')?.classList.contains('done'),
          head: wb.querySelector('.card h3')?.textContent || '', txt: wb.textContent, chap: document.getElementById('chap').textContent, sp: document.getElementById('sp-txt').textContent, sw: pb.scrollWidth - pb.clientWidth, idx: window.__s2.g.stage().idx }; });
      // Lv 150 · 200칸(20장 두목 앞)
      await page.evaluate(async () => { const EX = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g, T = g.stage(); T.auto = false; g.addExp(EX.cumExp(150)); T.idx = 200; T.top = 200; T.kills = 0; g.dirtyStats = true; window.__s2.openKey('content:3'); });
      await page.waitForSelector('#wb .mp-strip .mp-ch.cur'); await page.waitForTimeout(300);
      const a = await map();
      ok(a.n === 21 && a.lock && /^21장부터끝없는 길$/.test(a.t) && a.endImg === 1 && a.boss && a.cur === '20' && /20장 뒤는 끝없는 길/.test(a.txt) && a.sw <= 1, `v819 ${VW} 200칸 — 장 카드 스물하나(맨 끝 「끝없는 길」은 잠김) · 10칸째는 20장 두목`, JSON.stringify({ ...a, txt: '' }));
      // 201칸 = 21장 1칸
      await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); T.idx = 201; T.top = 203; T.kills = 0; g.S.chb = { ...(g.S.chb || {}), 20: 1 }; window.__s2.openKey('content:3'); });
      await page.waitForFunction(() => /^21\. 끝없는 길/.test(document.getElementById('chap').textContent)); await page.waitForTimeout(300);
      const c = await map();
      ok(/^21\. 끝없는 길 · Stage 1\/10/.test(c.head) && /가장 멀리 21장 3칸/.test(c.txt) && /^21\. 끝없는 길/.test(c.chap) && /^Stage 1\/10/.test(c.sp) && !c.boss && c.nodes === 10 && c.now === 1 && c.clr === 2, `v819 ${VW} 201칸 — 위 가운데 · 지도 머리 「21. 끝없는 길 · Stage 1/10」 · 칸 길 10칸에 두목 그림 없음`, JSON.stringify({ ...c, txt: '' }));
      ok(c.n === 21 && !c.lock && c.endCur && c.cur === '21' && /21장 3칸까지/.test(c.p) && c.go === '지금' && c.done20 && c.sw <= 1, `v819 ${VW} 맨 끝 카드가 열려 「지금」 · 어디까지 갔는지 · 20장은 다 깸`, JSON.stringify({ ...c, txt: '' }));
      await page.click('#wb .mp-ch[data-ch="5"]'); await page.waitForTimeout(250);
      const d1 = await map();
      await page.evaluate(() => document.querySelector('#wb .mp-ch.mp-end').scrollIntoView({ inline: 'center', block: 'nearest' })); await page.click('#wb .mp-ch.mp-end'); await page.waitForTimeout(250);
      const d2 = await map();
      ok(d1.idx === 50 && d1.cur === '5' && d1.go === '가기' && d2.idx === 203 && d2.endCur && /^21\. 끝없는 길 · Stage 3\/10/.test(d2.head), `v819 ${VW} 옛 장으로 갔다가 맨 끝 카드를 누르면 가장 멀리 간 칸으로`, `${d1.idx} → ${d2.idx} ${d2.head}`);
      await page.click('#wb .mp-track .btn >> nth=0'); await page.waitForTimeout(200);
      const d3 = await map();
      ok(d3.idx === 202 && /Stage 2\/10/.test(d3.head), `v819 ${VW} 끝없는 길 안에서도 앞 칸 · 다음 칸`, `${d3.idx} ${d3.head}`);
      // 만렙 뒤 할 일 — 200칸을 넘으면 「끝없는 길」 줄
      const eg = await page.evaluate(() => { window.__s2.openKey('today:0'); const r = [...document.querySelectorAll('#wb .row.eg-row')].map((e) => [e.querySelector('.name')?.textContent, e.querySelector('.desc')?.textContent]); return r.find((x) => x[0] === '끝없는 길') || r.map((x) => x[0]); });
      ok(eg[0] === '끝없는 길' && /^21장 3칸까지 · 끝없이 이어져요/.test(eg[1] || ''), `v819 ${VW} 만렙 뒤 할 일 — 「끝없는 길 21장 3칸까지」`, JSON.stringify(eg));
      // 서열 「최고 칸」 — 서버 대신 가짜 목록
      await page.evaluate(() => { const S = window.__s2, net = S.net; Object.defineProperty(net, 'online', { get: () => true, configurable: true }); net.uid = 'me'; net.status = 'online'; window.__asked = []; net.pushProfile = async (p) => { window.__pushed = p; return true; };
        net.guildTop = async () => ({ rows: [], me: 0 }); net.wbTotal = async () => ({}); net.guildGet = async () => null;
        net.top = async (m) => { window.__asked.push(m); return m === 'stage' ? { rows: [{ uid: 'a', nickname: '멀리간이', job: 'spear', lv: 150, stage: 214, v: 214 }, { uid: 'me', nickname: '나', job: 'sword', lv: 150, stage: 203, v: 203 }, { uid: 'b', nickname: '셋째', job: 'bow', lv: 150, stage: 200, v: 200 }, { uid: 'c', nickname: '넷째', job: 'fist', lv: 88, stage: 87, v: 87 }], me: 2, mine: null } : { rows: [], me: 0 }; };
        S.openKey('rank:0'); });
      await page.waitForSelector('#wb .rk-seg button'); await page.click('#wb .rk-seg button:text-is("최고 칸")'); await page.waitForSelector('#wb .rk-list .rk-r.me');
      const rk = await page.evaluate(() => { const seg = document.querySelector('#wb .rk-seg'), L = document.querySelector('#wb .rk-list');
        return { seg: [...seg.querySelectorAll('button')].map((x) => x.textContent + (x.classList.contains('on') ? '*' : '')).join('/'), cut: [...seg.querySelectorAll('button')].filter((x) => x.scrollWidth > x.clientWidth + 1).map((x) => x.textContent).join(), over: seg.scrollWidth - seg.clientWidth,
          vals: [...L.querySelectorAll('.rk-r')].map((r) => `${r.querySelector('.rk-nm, span')?.textContent.trim().split(' ')[0]}=${r.querySelector('em')?.textContent}`).join('|'), me: L.querySelector('.rk-r.me em')?.textContent, foot: L.querySelector('.rk-me')?.textContent || '', asked: window.__asked.join(), pushed: window.__pushed?.stage }; });
      ok(rk.seg === '전투력/레벨/최고 칸*/이번 주 월드보스/문파' && !rk.cut && rk.over <= 1, `v819 ${VW} 서열 칸 다섯 — 「최고 칸」이 켜지고 글자가 잘리지 않는다`, JSON.stringify(rk));
      ok(/=22장 4칸\|.*=21장 3칸\|.*=20장 10칸\|.*=9장 7칸/.test(rk.vals) && rk.me === '21장 3칸' && /내 등수 2위/.test(rk.foot) && rk.asked.includes('stage') && rk.pushed === 203 && !errs.length, `v819 ${VW} 최고 칸 서열 — 「n장 m칸」으로 · 내 줄 · 내 최고 칸(203)이 올라간다 · 오류 없음`, JSON.stringify([rk, errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p820')) {
    console.log('— v820 익명 플레이 기록 — 임의 번호 · 며칠째 · 레벨 · 칸 · 열어 본 창 · 끄면 지움 · 운영자 요약');
    for (const flag of [true, false]) {
      const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      if (flag) await ctx.addInitScript(() => { window.__s2stat = true; });
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      await page.evaluate(() => { const S = window.__s2, net = S.net, g = S.g; g.stage().auto = false; g.S.hero.lv = 37; g.stage().top = 41; g.dirtyStats = true; Object.defineProperty(net, 'online', { get: () => !window.__off, configurable: true }); net.uid = 'me'; net.status = 'online'; S.statT.st().ok = 1;   // v822 안내를 이미 본 기기
        window.__sent = []; window.__del = []; net.statPush = async (rid, d) => { window.__sent.push({ rid, d }); return true; }; net.statDel = async (rid) => { window.__del.push(rid); return true; };
        net.pushProfile = async () => true; net.top = net.guildTop = async () => ({ rows: [], me: 0 }); net.wbTotal = async () => ({}); net.guildGet = async () => null; });
      const tick = async (lv) => { await page.evaluate((lv) => window.__s2.statT.tick(lv), lv); await page.waitForFunction(() => !window.__s2.statT.busy()); return page.evaluate(() => ({ sent: window.__sent, del: window.__del, st: window.__s2.statT.st(), ls: localStorage.getItem('ifu.s2.stat') })); };
      for (const k of ['hero:0', 'gear:0', 'hero:1']) { await page.evaluate((k) => window.__s2.openKey(k), k); await page.waitForTimeout(120); }
      const a = await tick();
      if (!flag) { ok(a.sent.length === 0 && a.st.w.length === 0 && !a.st.rid && !errs.length, 'v820 깃발 없는 자동 시험에서는 적지도 보내지도 않는다(다른 시험 흐름 그대로)', JSON.stringify([a.sent.length, a.st])); await ctx.close(); continue; }
      const d0 = a.sent[0]?.d || {};
      ok(a.sent.length === 1 && /^[a-f0-9]{24}$/.test(a.sent[0].rid) && Object.keys(d0).sort().join() === 'd,day,lv,st,v,w' && d0.d === 1 && d0.lv === 37 && d0.st === 41 && d0.w === 'gear:0,hero:0,hero:1' && d0.v >= 820 && /^\d{4}-\d{2}-\d{2}$/.test(d0.day), 'v820 처음 — 임의 번호(16진수 24자)로 며칠째 · 레벨 · 칸 · 열어 본 창 · 판 · 날만', JSON.stringify(a.sent));
      ok(!JSON.stringify(a.sent).includes('me') && a.sent[0].rid !== 'me' && a.st.rid === a.sent[0].rid && a.st.sig && JSON.parse(a.ls).rid === a.st.rid, 'v820 계정 번호는 어디에도 없다 · 번호는 이 기기에만 적어 둔다', a.ls);
      const b1 = await tick();
      await page.evaluate(() => window.__s2.openKey('content:3')); await page.waitForTimeout(120);
      const b2 = await tick(), b3 = await tick(true);
      ok(b1.sent.length === 1 && b2.sent.length === 1 && b3.sent.length === 1 && b3.st.w.includes('content:3'), 'v820 바뀐 것이 없으면 안 보낸다 · 바뀌어도 같은 날에는 30분(떠날 때는 5분)에 한 번', `${b1.sent.length} ${b2.sent.length} ${b3.sent.length}`);
      await page.evaluate(() => window.__s2.statT.age(6 * 60000));
      const c1 = await tick(), c2 = await tick(true);
      ok(c1.sent.length === 1 && c2.sent.length === 2 && c2.sent[1].rid === c2.sent[0].rid && c2.sent[1].d.w === 'content:3,gear:0,hero:0,hero:1', 'v820 6분 뒤 — 머무는 중에는 아직 · 화면을 떠날 때는 보낸다(같은 번호)', JSON.stringify(c2.sent[1]));
      await page.evaluate(() => { window.__s2.statT.age(31 * 60000); window.__s2.g.S.hero.lv = 38; });
      const c3 = await tick();
      ok(c3.sent.length === 3 && c3.sent[2].d.lv === 38, 'v820 31분 뒤 — 레벨이 올랐으면 다시', JSON.stringify(c3.sent[2]));
      await page.evaluate(() => { window.__off = true; window.__s2.g.S.hero.lv = 39; window.__s2.statT.age(31 * 60000); });
      const c4 = await tick();
      await page.evaluate(() => { window.__off = false; });
      ok(c4.sent.length === 3, 'v820 오프라인이면 안 보낸다');
      // 설정에서 끄기 — 보낸 기록을 지우고 번호 · 창 목록도 지운다
      await page.evaluate(() => window.__s2.openKey('mission:3')); await page.waitForSelector('#wb .op-sec[data-op="acct"]');
      const row = () => page.evaluate(() => { const r = [...document.querySelectorAll('#wb .row')].find((e) => e.querySelector('.name')?.textContent === '익명 플레이 기록'), bt = r?.querySelector('.btn'); return r ? { on: bt.classList.contains('on'), aria: bt.getAttribute('aria-checked'), t: bt.textContent, desc: r.querySelector('.desc')?.textContent || '', sec: r.closest('.op-sec')?.dataset.op, ic: r.querySelector('.ico')?.textContent || '', pic: !!r.querySelector('.ico img'), opRow: [...document.querySelectorAll('#wb .row .name')].some((e) => e.textContent === '익명 기록 요약') } : null; });
      const r0 = await row(), rid0 = c3.sent[0].rid;
      ok(r0 && r0.on && r0.aria === 'true' && r0.t === '켜짐' && r0.pic && !/[\u4e00-\u9fff]/.test(r0.ic) && /이름 · 계정은 담지 않고/.test(r0.desc) && r0.sec === 'acct' && !r0.opRow, 'v820 설정 「계정 · 저장」에 스위치(켜짐) · 무엇을 보내는지 적혀 있다 · 운영자 줄은 운영자에게만', JSON.stringify(r0));
      await page.click('#wb .row:has(.name:text-is("익명 플레이 기록")) .btn'); await page.waitForFunction((rid) => window.__del.includes(rid), rid0);
      const r1 = await row(), o1 = await tick();
      ok(r1 && !r1.on && r1.t === '꺼짐' && /보내지 않아요/.test(r1.desc) && o1.del.join() === rid0 && !o1.st.rid && o1.st.w.length === 0 && o1.st.del.length === 0 && JSON.parse(o1.ls).rid === '', 'v820 끄면 — 보낸 기록 지우기를 서버에 보내고 · 이 기기의 번호 · 창 목록도 지운다', JSON.stringify([r1, o1.del, o1.st]));
      await page.evaluate(() => { window.__s2.openKey('hero:0'); window.__s2.g.S.hero.lv = 40; window.__s2.statT.age(99 * 60000); });
      const o2 = await tick(true);
      ok(o2.sent.length === 3 && o2.st.w.length === 0, 'v820 꺼 둔 동안에는 창을 적지도 보내지도 않는다');
      // 다시 켜면 새 번호
      await page.evaluate(() => window.__s2.openKey('mission:3')); await page.click('#wb .row:has(.name:text-is("익명 플레이 기록")) .btn'); await page.waitForTimeout(150);
      await page.evaluate(() => window.__s2.openKey('gear:0')); const o3 = await tick();
      ok(o3.sent.length === 4 && o3.sent[3].rid !== rid0 && /^[a-f0-9]{24}$/.test(o3.sent[3].rid) && o3.sent[3].d.w.includes('gear:0'), 'v820 다시 켜면 새 번호로(전 기록과 이어지지 않는다)', JSON.stringify(o3.sent[3]));
      // 끌 때 오프라인이었으면 — 이어질 때 지운다
      await page.evaluate(() => { window.__off = true; window.__s2.openKey('mission:3'); }); await page.click('#wb .row:has(.name:text-is("익명 플레이 기록")) .btn'); await page.waitForTimeout(150);
      const p1 = await page.evaluate(() => ({ del: window.__del.length, wait: window.__s2.statT.st().del.length }));
      await page.evaluate(() => { window.__off = false; }); const p2 = await tick();
      ok(p1.del === 1 && p1.wait === 1 && p2.del.length === 2 && p2.del[1] === o3.sent[3].rid && p2.st.del.length === 0, 'v820 오프라인에서 끄면 지우기를 적어 뒀다가 이어질 때 보낸다', JSON.stringify([p1, p2.del]));
      // 운영자 요약 — 운영자에게만 · 숫자
      await page.evaluate(() => { const net = window.__s2.net; net.isAdmin = () => true; const R = (d, lv, st, day, w) => ({ d, lv, st, day, w }), t = (n) => new Date(Date.now() + 9 * 3600e3 - n * 864e5).toISOString().slice(0, 10);
        net.statAll = async () => [R(1, 5, 4, t(10), 'hero:0'), R(1, 8, 9, t(9), 'hero:0,gear:0'), R(1, 3, 2, t(8), ''), R(3, 30, 28, t(20), 'hero:0,gear:0,today:0'), R(9, 70, 66, t(2), 'hero:0,gear:0,rank:0'), R(40, 150, 203, t(0), 'hero:0')]; window.__s2.openKey('mission:3'); });
      await page.waitForSelector('#wb .op-sec[data-op="op"] .row:has(.name:text-is("익명 기록 요약"))'); await page.click('#wb .row:has(.name:text-is("익명 기록 요약")) .btn'); await page.waitForSelector('#modal .st-r');
      const sm = await page.evaluate(() => { const M = document.querySelector('#modal .sheet'), rows = [...M.querySelectorAll('.st-r')].map((r) => `${r.querySelector('span').textContent}=${r.querySelector('b').textContent}`); return { note: M.querySelector('.note')?.textContent || '', h: [...M.querySelectorAll('.st-h')].map((h) => h.textContent).join('|'), rows, wide: M.classList.contains('wide'), over: M.scrollWidth - M.clientWidth }; });
      ok(/기기 6대 — 요즘도 하는 기기 2대/.test(sm.note) && /그만둔 기기 4대/.test(sm.note) && sm.rows[0] === '1일째=3대 · 75% Lv 5 · 1장 4칸' && sm.rows[1] === '2~3일째=1대 · 25% Lv 30 · 3장 8칸' && sm.rows.includes('31일째부터=1대 · 50% Lv 150 · 21장 3칸') && sm.wide && sm.over <= 1, 'v820 운영자 요약 — 그만둔 기기가 며칠째에 멈췄는지(레벨 · 칸 가운데 값)', JSON.stringify(sm).slice(0, 700));
      const wr = sm.rows.slice(12);
      ok(wr.length >= 30 && wr.some((x) => /^캐릭터 › 스탯=83% \(67%\)$/.test(x)) && wr.some((x) => /^장비 › .*=50% \(33%\)$/.test(x)) && /=0% \(0%\)$/.test(wr[0]) && wr.findIndex((x) => x.startsWith('캐릭터 › 스탯=')) === wr.length - 1 && !errs.length, 'v820 운영자 요약 — 창마다 열어 본 기기 비율(낮은 순 · 괄호는 첫날 그만둔 기기) · 오류 없음', JSON.stringify([wr.slice(0, 2), wr.slice(-3), errs]));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p821')) {
    console.log('— v821 차림 — Lv 24 소개 띠 · 카드는 Lv 24부터 · 낡은 두목 차림 알림(카드 · 두목전 실패 창)');
    for (const [VW, VH] of [[844, 390], [568, 320]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2hud = true; window.__s2feat = true; });
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      const until = async (fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
      const lvTo = (L) => page.evaluate(async (L) => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); g.addExp(cumExp(L) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); }, L);
      const card = (k) => page.evaluate((k) => { window.__s2.openKey(k); return !!document.querySelector('#of-card'); }, k);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; });
      const c1 = [await card('gear:0'), await card('hero:0')];
      await lvTo(23); const c23 = [await card('gear:0'), await card('hero:0')];
      await page.evaluate(() => { document.getElementById('panel-close')?.click(); });
      ok(!c1[0] && !c1[1] && !c23[0] && !c23[1], `v821 ${VW} Lv 1 · Lv 23 — 장비 · 캐릭터 창에 차림 카드가 아직 없다`, JSON.stringify([c1, c23]));
      // Lv 24 — 소개 띠 → 가 보기 → 장비 창 「장착」 · 차림 카드가 보인다
      await lvTo(24);
      await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.bossFight = null; document.getElementById('res').className = ''; localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id).filter((x) => x !== 'outfit'))); window.__s2pz.featReset(); });
      const f1 = await until(() => page.evaluate(() => (window.__s2pz.featTick(), document.querySelector('#feat')?.dataset.id || null)), (v) => !!v);
      const ban = await page.evaluate(() => document.querySelector('#feat .ft-ban')?.textContent || '');
      const L0 = await page.evaluate(() => window.__s2pz.featList().find((f) => f.id === 'outfit'));
      ok(f1 === 'outfit' && /차림/.test(ban) && L0 && L0.lv === 24 && L0.key === 'gear:0' && L0.tab === 'bag', `v821 ${VW} Lv 24 — 「차림」 소개 띠`, JSON.stringify({ f1, ban, L0 }));
      await page.click('#feat .co-next'); await page.waitForSelector('#of-card'); await page.waitForTimeout(600);
      const v1 = await page.evaluate(() => { const c = document.querySelector('#of-card').getBoundingClientRect(), pb = document.getElementById('panel-body').getBoundingClientRect(); return { sub: document.querySelector('#panel-body .subtabs button.on')?.textContent, in: c.top >= pb.top - 2 && c.top < pb.bottom - 20, txt: document.querySelector('#of-card .of-sub').textContent, old: !!document.querySelector('#of-card .of-old'), feat: !!document.querySelector('#feat'), over: document.getElementById('panel-body').scrollWidth - document.getElementById('panel-body').clientWidth }; });
      ok(v1.sub === '장착' && v1.in && /두목용을 따로 적어 걸어 두면/.test(v1.txt) && !v1.old && !v1.feat && v1.over <= 1, `v821 ${VW} 가 보기 → 장비 창 「장착」 · 차림 카드가 보인다(무엇인지 한 줄) · 띠 사라짐`, JSON.stringify(v1));
      // 낡은 두목 차림 — 둘째 칸을 두목 차림으로 걸고, 그 무기를 한 등급 낮은 것으로 · 윗옷을 없는 것으로 바꿔 적는다
      const st = await page.evaluate(() => { const g = window.__s2.g, G = g.S.gear; g.S.wallet['ticket:gear'] = 200; for (let i = 0; i < 20; i++) g.pullGear(10); g.equipBest('best'); g.feed = [];
        if (G.eq.weapon.g < 1) { G.eq.weapon.g = 1; g.dirtyStats = true; }   /* v831 이백 번 뽑아도 이백 판에 한 판은 범품 무기가 가장 세다(옵션 덕) — 한 등급 낮은 것을 만들 수 있게 양품으로 */
        g.outfitSave(1); g.outfitOff(); g.outfitUse('boss', 1); const O = g.outfitSt(), w = G.eq.weapon, s0 = g.outfitStale(1);
        const worse = { ...w, uid: 9000001, g: w.g - 1, up: 0, subs: w.subs.map((s) => ({ ...s })) }; G.bag.push(worse); O.sets[1].gear.weapon = worse.uid; O.sets[1].gear.top = 9999999;
        return { wg: w.g, s0, s1: g.outfitStale(1), boss: O.boss, cur: O.cur }; });
      await page.evaluate(() => window.__s2.openKey('gear:0')); await page.waitForSelector('#of-card .of-old');
      const v2 = await page.evaluate(() => { const c = document.querySelector('#of-card'), segs = [...c.querySelectorAll('.of-seg')], pb = document.getElementById('panel-body'); return { old: c.querySelector('.of-old').textContent, tags: segs.map((s) => [...s.querySelectorAll('em')].map((e) => e.textContent).join('/')), over: pb.scrollWidth - pb.clientWidth, w: c.querySelector('.of-old').getBoundingClientRect().width > 40 }; });
      ok(st.wg >= 1 && st.s0 === 0 && st.s1 === 2 && st.boss === 1 && st.cur === -1 && /두목 차림 「차림 2」의 2칸이 없어졌거나 지금 낀 것보다 낮아요/.test(v2.old) && v2.tags[1] === '두목/↓2' && v2.tags[0] === '' && v2.over <= 1 && v2.w, `v821 ${VW} 낡은 두목 차림 — 카드에 「2칸이 … 낮아요」 · 그 칸에 「↓2」`, JSON.stringify({ st, v2 }));
      // 두목에게 지면 — 「가장 뒤처진 것」 대신 낡은 차림 한 줄 · 「차림」 → 장비 창 차림 카드
      await page.evaluate(() => { document.getElementById('panel-close')?.click(); const g = window.__s2.g; g.stage().kills = 99; g.stage().auto = false; g.challenge(); });
      const inB = await page.evaluate(() => { const g = window.__s2.g; return { boss: !!g.bossFight, cur: g.S.outfit.cur, w: g.S.gear.eq.weapon.uid }; });
      await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); }); await page.waitForSelector('#res.open');
      await page.evaluate(() => Promise.race([Promise.all(document.getAnimations().filter((an) => { const tg = an.effect?.target, tm = an.effect?.getTiming?.(); return tg?.closest?.('#res') && tm && tm.iterations !== Infinity && (Number(tm.duration) || 0) <= 1500 && an.animationName !== 'rbar'; }).map((an) => an.finished.catch(() => {}))), new Promise((r) => setTimeout(r, 2000))]));
      const r1 = await page.evaluate(() => { const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }, g = window.__s2.g; return { tip: document.querySelector('#res .rtip')?.textContent || '', rof: !!document.querySelector('#res #rof'), rpz: !!document.querySelector('#res #rpz'), rp: R(document.querySelector('#res .rp')), go: document.querySelector('#rof') ? R(document.querySelector('#rof')) : null, H: innerHeight, W: innerWidth, cur: g.S.outfit.cur, w: g.S.gear.eq.weapon.uid, stale: g.outfitStale(1) }; });
      ok(inB.boss && inB.cur === 1 && inB.w === 9000001 && r1.cur === -1 && r1.w !== 9000001 && r1.stale === 2 && r1.rof && !r1.rpz && /두목 차림 2칸이 지금 낀 장비보다 낮아요/.test(r1.tip), `v821 ${VW} 두목전은 두목 차림으로(낮은 무기) · 지면 되돌아오고 실패 창에 낡은 차림 한 줄(가장 뒤처진 것 대신)`, JSON.stringify({ inB, tip: r1.tip, cur: r1.cur }));
      ok(r1.rp[1] >= 0 && r1.rp[3] <= r1.H && r1.rp[0] >= 0 && r1.rp[2] <= r1.W && r1.go && r1.go[3] <= r1.rp[3] && r1.go[3] - r1.go[1] >= 36, `v821 ${VW} 실패 창이 화면 안 · 「차림」 단추 크기`, JSON.stringify({ rp: r1.rp.map(Math.round), go: r1.go?.map(Math.round), H: r1.H }));
      await page.click('#rof'); await page.waitForSelector('#of-card'); await page.waitForTimeout(600);
      const r2 = await page.evaluate(() => { const c = document.querySelector('#of-card').getBoundingClientRect(), pb = document.getElementById('panel-body').getBoundingClientRect(); return { res: document.getElementById('res').classList.contains('open'), sub: document.querySelector('#panel-body .subtabs button.on')?.textContent, in: c.top >= pb.top - 2 && c.top < pb.bottom - 20 }; });
      ok(!r2.res && r2.sub === '장착' && r2.in, `v821 ${VW} 「차림」 → 실패 창 닫힘 · 장비 창 차림 카드`, JSON.stringify(r2));
      // 고치면 사라진다 — 지금 차림을 그 칸에 다시 적기 · 두목 차림이 낡지 않았으면 실패 창은 전처럼 「가장 뒤처진 것」
      await page.click('#of-card .of-seg[data-i="1"] button:text-is("적기")'); await page.waitForSelector('#modal:not(.hidden)'); await page.click('#modal .btn-row .btn.primary'); await page.waitForTimeout(250);
      const r3 = await page.evaluate(() => { const g = window.__s2.g; g.outfitOff(); window.__s2.openKey('gear:0'); return { stale: g.outfitStale(1), old: !!document.querySelector('#of-card .of-old'), tag: [...document.querySelectorAll('#of-card .of-seg[data-i="1"] em')].map((e) => e.textContent).join('/') }; });
      await page.evaluate(() => { document.getElementById('panel-close')?.click(); const g = window.__s2.g; g.stage().kills = 99; g.stage().auto = false; g.challenge(); if (g.bossFight) g.endChallenge(false); }); await page.waitForSelector('#res.open');
      const r4 = await page.evaluate(() => ({ rof: !!document.querySelector('#res #rof'), rpz: !!document.querySelector('#res #rpz'), tip: document.querySelector('#res .rtip')?.textContent || '' }));
      ok(r3.stale === 0 && !r3.old && r3.tag === '두목' && !r4.rof && (r4.rpz || /전투력을 올려 보세요/.test(r4.tip)) && !errs.length, `v821 ${VW} 다시 적으면 알림이 사라진다 · 실패 창은 전처럼 · 오류 없음`, JSON.stringify({ r3, r4, errs }));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p822')) {
    console.log('— v822 익명 플레이 기록 — 안내 창을 닫은 기기에서만 보낸다');
    for (const [VW, VH, pick] of [[844, 390, 'ok'], [568, 320, 'off'], [740, 360, 'out']]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2stat = true; });
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(400);
      const wire = () => page.evaluate(() => { const S = window.__s2, net = S.net, g = S.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; Object.defineProperty(net, 'online', { get: () => true, configurable: true }); net.uid = 'me'; net.status = 'online';
        window.__sent = window.__sent || []; window.__del = window.__del || []; net.statPush = async (rid, d) => { window.__sent.push({ rid, d }); return true; }; net.statDel = async (rid) => { window.__del.push(rid); return true; };
        net.pushProfile = async () => true; net.top = net.guildTop = async () => ({ rows: [], me: 0 }); net.wbTotal = async () => ({}); net.guildGet = async () => null; });
      await wire();
      const tick = async (lv) => { await page.evaluate((lv) => window.__s2.statT.tick(lv), lv); await page.waitForFunction(() => !window.__s2.statT.busy()); return page.evaluate(() => ({ sent: window.__sent.length, del: window.__del.length, ok: window.__s2.statT.st().ok, saved: JSON.parse(localStorage.getItem('ifu.s2.stat') || '{}').ok || 0, modal: !document.getElementById('modal').classList.contains('hidden'), h: document.querySelector('#modal h2')?.textContent || '', on: JSON.parse(localStorage.getItem('ifu.s2.opt') || '{}').stat })); };
      const ask = (x) => x.modal && /익명 플레이 기록/.test(x.h);
      const lv5 = () => page.evaluate(async () => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g; g.addExp(cumExp(5) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); return g.S.hero.lv; });
      for (const k of ['hero:0', 'gear:0']) { await page.evaluate((k) => window.__s2.openKey(k), k); await page.waitForTimeout(100); }
      await page.evaluate(() => document.getElementById('panel-close')?.click());
      const a1 = await tick(), a2 = await tick(true);
      ok(a1.ok === 0 && a1.sent === 0 && !a1.modal && a2.sent === 0 && !a2.modal, `v822 ${VW} 새로 시작한 판(Lv 1) — 안내 전에는 보내지 않는다 · 아직 창도 안 뜬다`, JSON.stringify([a1, a2]));
      if (pick === 'ok') {
        // 두목전 · 결과 창 · 화면을 떠날 때는 기다린다 → 싸움이 끝나고 한가할 때 안내 창
        const L = await lv5(); await page.evaluate(() => { const g = window.__s2.g; g.stage().kills = 99; g.challenge(); });
        const b0 = await page.evaluate(() => !!window.__s2.g.bossFight), b1 = await tick();
        await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); }); await page.waitForSelector('#res.open');
        const b2 = await tick(true), b2b = await tick();
        await page.click('#rout'); await page.waitForFunction(() => !document.getElementById('res').classList.contains('open'));
        const b2c = await tick(true), b3 = await tick();
        ok(L >= 5 && b0 && !b1.modal && !b2.modal && !b2b.modal && !b2c.modal && ask(b3) && b3.ok === 0 && b3.saved === 0 && b3.sent === 0, `v822 ${VW} Lv 5 — 두목전 · 결과 창 · 화면을 떠날 때는 안 띄우고, 한가할 때 안내 창(뜬 동안은 아직 안 본 것 · 안 보냄)`, JSON.stringify([L, b0, b1, b2, b2b, b2c, b3]));
      } else if (pick === 'off') {
        // 레벨이 낮아도 시작한 지 10분이 지나면
        await page.evaluate(() => { window.__s2.g.S.created -= 9 * 60000; }); const t1 = await tick();
        await page.evaluate(() => { window.__s2.g.S.created -= 2 * 60000; }); const t2 = await tick();
        ok(!t1.modal && ask(t2) && t2.ok === 0 && t2.sent === 0 && await page.evaluate(() => window.__s2.g.S.hero.lv < 5), `v822 ${VW} Lv 5 아래여도 시작한 지 10분이 지나면 안내 창(9분에는 아직)`, JSON.stringify([t1, t2]));
      } else {
        const L = await lv5(); await page.waitForTimeout(300); const t1 = await tick();
        ok(L >= 5 && ask(t1) && t1.ok === 0 && t1.sent === 0, `v822 ${VW} Lv 5 — 안내 창`, JSON.stringify([L, t1]));
      }
      const pop = await page.evaluate(() => { const sh = document.querySelector('#modal .sheet'), r = sh.getBoundingClientRect(); return { txt: sh.textContent, btns: [...sh.querySelectorAll('.btn-row .btn')].map((x) => x.textContent), in: r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1, scroll: sh.scrollHeight - sh.clientHeight, minH: Math.min(...[...sh.querySelectorAll('.btn-row .btn')].map((x) => x.getBoundingClientRect().height)) }; });
      ok(/이름 없는/.test(pop.txt) && /며칠째인지 · 레벨 · 가장 멀리 간 칸 · 열어 본 창 · 판 번호 · 보낸 날짜와 시각/.test(pop.txt) && /이름 · 계정은 담지 않아요/.test(pop.txt) && /언제든 끌 수 있어요/.test(pop.txt) && pop.btns.join() === '끄기,알겠어요' && pop.in && pop.scroll <= 1 && pop.minH >= 36, `v822 ${VW} 안내 창 — 무엇을 보내는지 · 끄는 곳 · 「끄기」 「알겠어요」 · 화면 안`, JSON.stringify({ ...pop, txt: pop.txt.slice(0, 60) }));
      const w1 = await tick(), w2 = await tick(true);   // 창이 뜬 동안 — 다시 띄우지도 보내지도 않는다 · 아직 본 것으로 적지 않는다(이대로 닫으면 다음에 다시)
      ok(ask(w1) && w1.ok === 0 && w1.saved === 0 && w1.sent === 0 && w2.sent === 0 && w2.saved === 0, `v822 ${VW} 창이 뜬 동안 — 보내지 않고, 본 것으로 적지도 않는다(이대로 게임을 닫으면 다음에 다시)`, JSON.stringify([w1, w2]));
      if (pick === 'ok') {
        await page.click('#modal .btn-row .btn.primary'); await page.waitForSelector('#modal', { state: 'hidden' });
        const c1 = await tick(), c2 = await tick();
        const sent = await page.evaluate(() => window.__sent[0]);
        ok(c1.ok === 1 && c1.saved === 1 && c1.sent === 1 && c2.sent === 1 && !c1.modal && !c2.modal && c1.on !== false && /^[a-f0-9]{24}$/.test(sent.rid) && sent.d.lv >= 5 && sent.d.w === 'gear:0,hero:0', `v822 ${VW} 「알겠어요」 → 그 뒤부터 보낸다(안내 전에 연 창도 함께) · 창은 다시 안 뜬다`, JSON.stringify([c1, sent]));
        await page.evaluate(() => window.__s2.openKey('mission:3')); await page.waitForSelector('#wb .op-sec[data-op="acct"]');
        const desc = await page.evaluate(() => { const r = [...document.querySelectorAll('#wb .row')].find((e) => e.querySelector('.name')?.textContent === '익명 플레이 기록'); return r ? r.querySelector('.desc')?.textContent || '' : ''; });
        ok(/며칠째 · 레벨 · 가장 멀리 간 칸 · 열어 본 창 · 판 번호 · 보낸 날짜와 시각만 보내요/.test(desc), `v822 ${VW} 설정 줄 — 보내는 것을 빠짐없이(날짜와 시각)`, desc);
        await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__s2 && window.__s2.g); await page.waitForTimeout(900); await wire();
        const d1 = await tick();
        ok(d1.ok === 1 && d1.saved === 1 && !ask(d1), `v822 ${VW} 다시 열어도 안내는 한 번뿐(본 것이 기기에 적혀 있다)`, JSON.stringify(d1));
      } else if (pick === 'off') {
        await page.click('#modal .btn-row .btn:not(.primary)'); await page.waitForSelector('#modal', { state: 'hidden' });
        await page.evaluate(() => { window.__s2.g.S.hero.lv = 9; window.__s2.statT.age(99 * 60000); });
        const c1 = await tick(), c2 = await tick(true);
        await page.evaluate(() => window.__s2.openKey('mission:3')); await page.waitForSelector('#wb .op-sec[data-op="acct"]');
        const row = await page.evaluate(() => { const r = [...document.querySelectorAll('#wb .row')].find((e) => e.querySelector('.name')?.textContent === '익명 플레이 기록'); return r ? r.querySelector('.btn').textContent : ''; });
        ok(c1.sent === 0 && c2.sent === 0 && c1.del === 0 && c1.on === false && c1.ok === 1 && !c1.modal && row === '꺼짐', `v822 ${VW} 「끄기」 → 아무것도 보내지 않는다 · 설정 스위치도 꺼짐 · 지울 기록도 없다`, JSON.stringify([c1, row]));
        // 설정에서 다시 켜면 그때부터 보낸다(안내는 이미 봤다)
        await page.click('#wb .row:has(.name:text-is("익명 플레이 기록")) .btn'); await page.waitForTimeout(150); await page.evaluate(() => document.getElementById('panel-close')?.click());
        const e1 = await tick();
        ok(e1.on === true && e1.sent === 1 && !ask(e1), `v822 ${VW} 설정에서 다시 켜면 그때부터 보낸다 · 안내 창은 다시 안 뜬다`, JSON.stringify(e1));
      } else {
        // 바깥(어두운 곳)을 누르면 「알겠어요」와 같다
        await page.waitForTimeout(350); await page.mouse.click(6, 6); await page.waitForSelector('#modal', { state: 'hidden' });
        const c1 = await tick();
        ok(c1.ok === 1 && c1.saved === 1 && c1.on !== false && c1.sent === 1 && !c1.modal, `v822 ${VW} 바깥을 눌러 닫아도 「알겠어요」와 같다 → 보낸다`, JSON.stringify(c1));
        // 설정 스위치를 만진 기기는 안내를 본 것 — 안내를 못 본 기기로 되돌리고 스위치를 껐다 켠다
        await page.evaluate(() => { window.__s2.statT.st().ok = 0; window.__s2.openKey('mission:3'); }); await page.waitForSelector('#wb .op-sec[data-op="acct"]');
        await page.click('#wb .row:has(.name:text-is("익명 플레이 기록")) .btn'); await page.waitForTimeout(150);
        const s1 = await page.evaluate(() => window.__s2.statT.st().ok);
        await page.click('#wb .row:has(.name:text-is("익명 플레이 기록")) .btn'); await page.waitForTimeout(150); await page.evaluate(() => document.getElementById('panel-close')?.click());
        // 소식 창에서 익명 기록 글을 본 기기도 안내를 본 것 — 안내를 못 본 기기 · 바로 앞 판(821)에서 올라온 세이브
        await page.evaluate(async () => { const N = await import(new URL('js/s2/tables/news.js', location.href).href), cut = N.NEWS.splice(0, Math.max(0, N.NEWS.findIndex((n) => n.v <= 823)));   // v831 그 뒤로 소식이 여덟 넘게 쌓여 익명 기록 글이 창(최근 여덟)에서 밀려났다 → 그때(823)까지의 목록으로 보고 되돌린다
          const S = window.__s2; S.statT.st().ok = 0; S.g.S.newsV = 821; S.newsCheck(); N.NEWS.unshift(...cut); }); await page.waitForSelector('#toast .toast.act', { timeout: 15000 }); await page.click('#toast .toast.act'); await page.waitForSelector('#modal:not(.hidden) .news-i', { timeout: 5000 });   // v839 소식은 알림 한 줄 → 누르면 창
        const n1 = await page.evaluate(() => { const it = [...document.querySelectorAll('#modal .news-i')].find((e) => /익명 플레이 기록/.test(e.querySelector('b')?.textContent || ''));   // v825 맨 윗글이 아니어도(뒤에 새 소식이 쌓여도) 목록 안에 있으면 본 것
          return { ok: window.__s2.statT.st().ok, first: it?.querySelector('b')?.textContent || '', txt: it?.textContent || '', n: document.querySelectorAll('#modal .news-i').length }; });
        await page.click('#modal .btn-row .btn'); await page.waitForSelector('#modal', { state: 'hidden' });
        const n2 = await tick();
        ok(s1 === 1 && n1.ok === 1 && /익명 플레이 기록/.test(n1.first) && /판 번호 · 보낸 날짜와 시각/.test(n1.txt) && /끌 수 있어요/.test(n1.txt) && !ask(n2), `v822 ${VW} 설정 스위치를 만졌거나 소식 창에서 익명 기록 글을 본 기기는 안내를 본 것(안내 창은 안 뜬다)`, JSON.stringify([s1, n1, n2]));
        // 소식을 이미 본 세이브를 안내를 못 본 기기에서 열면(다른 기기 · 여러 판을 건너뜀) 안내 창이 뜬다
        await page.evaluate(() => { const S = window.__s2; S.statT.st().ok = 0; S.newsCheck(); }); await page.waitForTimeout(1200);
        const m1 = await tick();
        ok(ask(m1) && m1.ok === 0, `v822 ${VW} 소식을 이미 본 세이브를 안내를 못 본 기기에서 열면 안내 창이 뜬다`, JSON.stringify(m1));
        await page.keyboard.press('Escape'); await page.waitForSelector('#modal', { state: 'hidden' });
        const m2 = await page.evaluate(() => window.__s2.statT.st().ok);
        ok(m2 === 1, `v822 ${VW} Esc로 닫아도 「알겠어요」와 같다`, String(m2));
      }
      ok(!errs.length, `v822 ${VW} 오류 없음`, JSON.stringify(errs));
      await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p824')) {
    console.log('— v824 첫 화면(무인 고르기) — 세워 든 손전화 · 눕힌 손전화 · 컴퓨터에서 맨 아래 안내 줄까지 창 안에');
    const bad = [], seen = [];
    for (const [w, h] of [[320, 568], [360, 640], [360, 800], [375, 667], [384, 854], [390, 844], [430, 932], [568, 320], [640, 360], [667, 375], [844, 390], [854, 384], [932, 430], [1280, 720]]) {
      const rot = w < h, ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', ...(rot ? { hasTouch: true, isMobile: true } : {}) }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(350);
      const m = await page.evaluate(() => { const sh = document.querySelector('#modal .sheet'), cs = getComputedStyle(sh), n = sh.querySelector('.jp-note'), a = sh.querySelector('#pj-g'), cv = sh.querySelector('.jobcard canvas');
        const top = (e) => { let y = 0; for (let x = e; x && x !== sh; x = x.offsetParent) y += x.offsetTop; return y; };   // 창의 안쪽(테두리 안) 위에서부터 — 돌린 화면에서도 같은 셈
        const r = a.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
        return { rot: document.documentElement.classList.contains('rot'), pos: cs.position, scroll: sh.scrollHeight - sh.clientHeight, spare: Math.round(sh.clientHeight - parseFloat(cs.paddingBottom) - (top(n) + n.offsetHeight)), cv: cv.offsetHeight, cards: sh.querySelectorAll('.jobcard').length, link: hit === a || !!hit?.closest?.('#pj-g'), row: getComputedStyle(sh.querySelector('.btn-row')).display }; });
      seen.push(`${w}x${h} 그림 ${m.cv} 남음 ${m.spare}`);
      if (!(m.rot === rot && m.pos !== 'static' && m.scroll <= 1 && m.spare >= 0 && m.cv >= 90 && m.cards === 5 && m.link && m.row === 'none')) bad.push({ w, h, ...m });
      await ctx.close();
    }
    ok(!bad.length, 'v824 첫 화면 — 열네 크기(세워 든 손전화 일곱) 모두 넘침 없이 안내 줄 · 「Google로 이어하기」가 창 안 · 그림 90px 이상', bad.length ? JSON.stringify(bad) : seen.join(' · '));
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p828')) {
    console.log('— v828 경지 — 올리기 단추를 값 아래로 · 꾹 누르면 이어서 · 되는 만큼');
    const mk = async (w, h, touch) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: touch, isMobile: touch }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const cdp = touch ? await ctx.newCDPSession(page) : null;
      return { ctx, page, errs, cdp, touch }; };
    // 무인 Lv 60 · 경지 rl · 은자 = 지금부터 n단계 값 + 5 → 경지 창을 연다(올리기 단추에 표를 해 둔다 — 창을 다시 그리면 사라진다)
    const set = (page, rl, n) => page.evaluate(async ([rl, n]) => { const S = window.__s2, g = S.g, T = await import(new URL('js/s2/tables/s5.js', location.href).href), GS = await import(new URL('js/s2/tables/gearstat.js', location.href).href);
      g.stage().auto = false; if (g.bossFight) g.endChallenge(false); g.S.egSeen = 1; g.S.hero.lv = 60; g.S.realm.lv = rl; g.dirtyStats = true;
      let gold = 5; for (let i = 0; i < n && rl + i < T.REALM_MAX; i++) gold += T.realmCost(rl + i, GS.goldPerMob(60))[0].n;
      g.S.wallet.gold = gold; document.getElementById('modal').classList.add('hidden'); document.getElementById('toast').innerHTML = '';
      S.openKey('grow:3'); await new Promise((r) => setTimeout(r, 350));
      const u = document.querySelector('#wb .rl-up'); if (u) u.dataset.mark = '1'; }, [rl, n]);
    const st = (page) => page.evaluate(() => { const g = window.__s2.g, q = (s) => document.querySelector(s), u = q('#wb .rl-up'), m = q('#wb .rl-max');
      const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; };
      return { lv: g.S.realm.lv, shown: q('#wb .rl-lv')?.textContent || '', h3: (q('#wb .card h3')?.firstChild?.textContent || '').trim(), same: u?.dataset.mark === '1', max: m?.textContent || '', maxDis: !!m?.disabled, upDis: !!u?.disabled, actHidden: !!q('#wb .rl-act')?.hidden,
        hint: q('#wb .rl-hint')?.textContent || '', cost: q('#wb .rl-cost')?.textContent || '', modal: !document.getElementById('modal').classList.contains('hidden'), modalTxt: (document.getElementById('modal').textContent || '').slice(0, 60), head: q('#panel-head .res-row .cur-pill b')?.textContent || '',
        af: g.realmAfford().n, gold: g.S.wallet.gold, rip: document.querySelectorAll('#wb .rl-ripple').length, low: window.__s2.lowGfx(), toast: document.getElementById('toast').textContent, mk: document.querySelectorAll('#wb .rl-mk').length,
        up: R(u), mx: R(m), side: R(q('#wb .rl-side')), body: R(document.getElementById('panel-body')), top: document.getElementById('panel-body').scrollTop, vw: innerWidth, vh: innerHeight,
        row: [...document.querySelectorAll('#wb .row .name')].some((x) => x.textContent === '경지 올리기'), rot: document.documentElement.classList.contains('rot') }; });
    const inside = (a, c, e = 1.5) => !!a && !!c && a[0] >= c[0] - e && a[1] >= c[1] - e && a[2] <= c[2] + e && a[3] <= c[3] + e;
    const mid = (r) => [(r[0] + r[2]) / 2, (r[1] + r[3]) / 2];
    const down = async (P, x, y) => { if (P.touch) await P.cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] }); else { await P.page.mouse.move(x, y); await P.page.mouse.down(); } };
    const up = async (P) => { if (P.touch) await P.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); else await P.page.mouse.up(); };
    // 가) 화면 크기마다 — 두 단추가 값 아래 · 밀어 내리지 않아도 보임 · 옛 줄은 없음 · 글
    for (const [w, h] of [[844, 390], [667, 375], [568, 320], [390, 844]]) {
      const P = await mk(w, h, true);
      await set(P.page, 28, 4); const a = await st(P.page), sz = (r) => Math.min(r[2] - r[0], r[3] - r[1]);
      ok(a.up && a.mx && a.top === 0 && inside(a.up, a.body) && inside(a.mx, a.body) && inside(a.up, [0, 0, a.vw, a.vh]) && inside(a.mx, [0, 0, a.vw, a.vh]) && inside(a.up, a.side) && inside(a.mx, a.side) && sz(a.up) >= 36 && sz(a.mx) >= 36 && !a.row && a.rot === (w < h),
        `v828 ${w}×${h} 올리기 · 되는 만큼 단추가 값 바로 아래 — 밀어 내리지 않아도 보인다 · 옛 「경지 올리기」 줄은 없다`, JSON.stringify({ up: a.up, mx: a.mx, side: a.side, body: a.body, top: a.top, row: a.row }));
      ok(a.af === 4 && a.max === '되는 만큼 +4' && !a.maxDis && !a.upDis && /^\+4단계 = 은자 \S+ · 꾹 누르면 이어서$/.test(a.hint) && a.shown === '28' && a.h3 === '경지 28' && a.mk === 10,
        `v828 ${w}×${h} 네 단계 값이 있으면 「되는 만큼 +4」 · 아래에 값의 합과 꾹 누르기 안내`, JSON.stringify({ af: a.af, max: a.max, hint: a.hint }));
      await set(P.page, 28, 0); const n0 = await st(P.page); await set(P.page, 28, 1); const n1 = await st(P.page);
      ok(n0.af === 0 && n0.maxDis && !n0.upDis && n0.max === '되는 만큼' && n0.hint === '값을 내면 바로 올라요' && /사냥 약/.test(n0.cost) && n1.af === 1 && n1.maxDis && inside(n0.up, n0.body) && inside(n0.mx, n0.side),
        `v828 ${w}×${h} 한 단계 값까지는 「되는 만큼」이 꺼져 있다(올리기와 같으니) · 올리기는 눌린다`, JSON.stringify({ n0: [n0.af, n0.maxDis, n0.max, n0.hint], n1: [n1.af, n1.maxDis] }));
      await set(P.page, 150, 3); const z = await st(P.page);
      ok(z.actHidden && z.upDis && /끝까지 올랐어요/.test(z.cost) && z.hint === '' && z.shown === '150', `v828 ${w}×${h} 끝 단계 — 단추가 없다`, JSON.stringify({ act: z.actHidden, cost: z.cost }));
      ok(!P.errs.length, `v828 ${w}×${h} 콘솔 오류 없음`, P.errs.join(' | ').slice(0, 200));
      await P.ctx.close();
    }
    // 나) 누르기 — 마우스 · 손가락 · 세워 든 손가락
    for (const [w, h, touch] of [[844, 390, false], [844, 390, true], [390, 844, true]]) {
      const P = await mk(w, h, touch), tag = `${w}×${h} ${touch ? '손가락' : '마우스'}`;
      // 짧게 한 번 → 한 단계 · 금빛 물결
      await set(P.page, 20, 30); let a = await st(P.page), [x, y] = mid(a.up);
      await down(P, x, y); await P.page.waitForTimeout(70); await up(P); await P.page.waitForTimeout(450);
      const c1 = await st(P.page);
      ok(c1.lv === 21 && c1.shown === '21' && (c1.low ? c1.rip === 0 : c1.rip === 2) && !c1.modal && c1.max === '되는 만큼 +29', `v828 ${tag} 짧게 누르면 한 단계 · 금빛 물결(낮은 그래픽이면 없음)`, JSON.stringify({ lv: c1.lv, rip: c1.rip, max: c1.max }));
      // 꾹 → 이어서 오른다(단추는 그대로 · 값은 그 자리에서) · 떼면 멈춘다 · 뗄 때의 클릭으로 더 오르지 않는다
      await set(P.page, 20, 30); a = await st(P.page); [x, y] = mid(a.up);
      await down(P, x, y); await P.page.waitForTimeout(1700); const m = await st(P.page); await P.page.evaluate(() => { window.__upLv = null; addEventListener('pointerup', () => { window.__upLv = window.__s2.g.S.realm.lv; }, { capture: true, once: true }); }); await up(P); await P.page.waitForTimeout(60); const r1 = await st(P.page), upLv = await P.page.evaluate(() => window.__upLv); await P.page.waitForTimeout(800); const r2 = await st(P.page);
      ok(m.lv >= 23 && m.lv <= 32 && m.same && m.shown === String(m.lv) && m.h3 === `경지 ${m.lv}` && m.max === `되는 만큼 +${m.af}` && m.af === 30 - (m.lv - 20) && m.head !== a.head && !m.modal,
        `v828 ${tag} 꾹 누르면 이어서 오른다 — 단추는 그대로 두고 값 · 은자 수만 그 자리에서 고친다`, JSON.stringify({ lv: m.lv, same: m.same, shown: m.shown, max: m.max, head: [a.head, m.head] }));
      ok(upLv >= m.lv && r1.lv === upLv && r2.lv === r1.lv && !r2.modal && r2.shown === String(r2.lv) && !r2.same, `v828 ${tag} 손을 떼면 멈춘다 — 뗄 때의 클릭으로 한 단계 더 오르지 않는다 · 창을 다시 그린다`, JSON.stringify({ m: m.lv, up: upLv, r1: r1.lv, r2: r2.lv }));
      // 꾹 눌렀다 뗀 바로 뒤(0.2초)에 다시 짧게 누르면 — 씹히지 않고 한 단계
      await set(P.page, 20, 30); a = await st(P.page); [x, y] = mid(a.up);
      await down(P, x, y); await P.page.waitForTimeout(900); await up(P); await P.page.waitForTimeout(200); const q0 = await st(P.page); [x, y] = mid(q0.up);
      await down(P, x, y); await P.page.waitForTimeout(60); await up(P); await P.page.waitForTimeout(450); const q1 = await st(P.page);
      ok(q0.lv >= 21 && q1.lv === q0.lv + 1 && !q1.modal, `v828 ${tag} 꾹 눌렀다 뗀 바로 뒤에 다시 누르면 — 씹히지 않고 한 단계`, JSON.stringify([q0.lv, q1.lv]));
      // 두 단계 값만 → 둘 오르고 멈춘다 · 누르고 있어도 떼어도 「모자라요」 창이 뜨지 않는다
      await set(P.page, 20, 2); a = await st(P.page); [x, y] = mid(a.up);
      await down(P, x, y); await P.page.waitForTimeout(2300); const e1 = await st(P.page); await up(P); await P.page.waitForTimeout(500); const e2 = await st(P.page);
      ok(e1.lv === 22 && !e1.modal && e1.maxDis && /사냥 약/.test(e1.cost) && e2.lv === 22 && !e2.modal, `v828 ${tag} 은자가 다하면 멈춘다 — 누르고 있어도 · 떼어도 「모자라요」 창은 뜨지 않는다`, JSON.stringify({ e1: [e1.lv, e1.modal], e2: [e2.lv, e2.modal] }));
      // 처음부터 모자라면 — 꾹 눌러도 그대로, 떼면 여느 누르기처럼 얻는 곳 창
      await set(P.page, 20, 0); a = await st(P.page); [x, y] = mid(a.up);
      await down(P, x, y); await P.page.waitForTimeout(900); const s1 = await st(P.page); await up(P); await P.page.waitForTimeout(450); const s2 = await st(P.page);
      ok(s1.lv === 20 && !s1.modal && s2.lv === 20 && s2.modal && /부족/.test(s2.modalTxt), `v828 ${tag} 처음부터 모자라면 — 떼었을 때 여느 누르기처럼 얻는 곳 창`, JSON.stringify({ s1: [s1.lv, s1.modal], s2: [s2.lv, s2.modal, s2.modalTxt] }));
      // 되는 만큼 → 한 번에 · 토스트 · 더는 꺼짐
      await set(P.page, 20, 5); a = await st(P.page); [x, y] = mid(a.mx);
      await down(P, x, y); await P.page.waitForTimeout(70); await up(P); await P.page.waitForTimeout(450);
      const x1 = await st(P.page);
      ok(a.max === '되는 만큼 +5' && x1.lv === 25 && x1.shown === '25' && /경지 \+5/.test(x1.toast) && x1.maxDis && x1.af === 0 && x1.gold < 100000 && !x1.modal, `v828 ${tag} 되는 만큼 — 한 번에 다섯 단계 · 은자는 그만큼만`, JSON.stringify({ lv: x1.lv, toast: x1.toast.slice(-20), gold: x1.gold }));
      await set(P.page, 148, 30); a = await st(P.page); [x, y] = mid(a.mx);
      await down(P, x, y); await P.page.waitForTimeout(70); await up(P); await P.page.waitForTimeout(450);
      const x2 = await st(P.page);
      ok(a.max === '되는 만큼 +2' && x2.lv === 150 && x2.actHidden && x2.mk === 5, `v828 ${tag} 끝 단계 앞에서는 남은 만큼만(+2) · 끝나면 단추가 사라진다`, JSON.stringify({ max: a.max, lv: x2.lv }));
      if (!touch) {   // 마우스가 단추 밖으로 나가면 멈춘다
        await set(P.page, 20, 30); a = await st(P.page); [x, y] = mid(a.up);
        await down(P, x, y); await P.page.waitForTimeout(750); await P.page.mouse.move(x, y - 90, { steps: 3 }); await P.page.waitForTimeout(120); const l1 = await st(P.page); await P.page.waitForTimeout(900); const l2 = await st(P.page); await up(P); await P.page.waitForTimeout(300); const l3 = await st(P.page);
        ok(l1.lv >= 21 && l2.lv === l1.lv && l3.lv === l1.lv && !l3.modal, `v828 ${tag} 누른 채 단추 밖으로 나가면 멈춘다`, JSON.stringify([l1.lv, l2.lv, l3.lv]));
      }
      ok(!P.errs.length, `v828 ${tag} 콘솔 오류 없음`, P.errs.join(' | ').slice(0, 200));
      await P.ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p827')) {
    console.log('— v827 잇는 임무 — 길잡이가 기다리는 동안 · 다 끝낸 뒤 같은 칸에 끝없이');
    const mk = async (w, h) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true, isMobile: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      return { ctx, page, errs }; };
    // 길잡이를 id 단계 앞까지 받은 것으로('end' = 다 끝냄) · 무인 Lv · 잇는 임무는 처음부터(extra로 덮어씀) · 지갑
    const set = (page, id, lv, extra, wallet) => page.evaluate(async ([id, lv, extra, wallet]) => { const S = window.__s2, g = S.g, { GUIDE } = await import(new URL('js/s2/tables/missions.js', location.href).href);
      g.stage().auto = false; if (g.bossFight) g.endChallenge(false); g.S.hero.lv = lv;
      const i = id === 'end' ? GUIDE.length : GUIDE.findIndex((q) => q.id === id); GUIDE.forEach((q, k) => { g.S.q.guide[q.id] = { p: k < i ? q.need : 0, done: k < i, got: k < i }; });
      delete g.S.q.loop; Object.assign(g.S.wallet, { 'ticket:gear': 0 }, wallet || {}); g.achSync(); if (extra) Object.assign(g.S.q.loop, extra); await new Promise((r) => setTimeout(r, 350)); }, [id, lv, extra || null, wallet || null]);
    const chip = (page) => page.evaluate(() => { const q = document.getElementById('qc'), rot = document.documentElement.classList.contains('rot'), B = document.body.getBoundingClientRect();
      const R = (e) => { if (!e) return null; const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') return null; return rot ? [r.top - B.top, B.right - r.right, r.bottom - B.top, B.right - r.left] : [r.left, r.top, r.right, r.bottom]; };
      const others = {}; for (const id of ['tl', 'tc', 'tr', 'nx', 'fc', 'rc', 'bf', 'idl', 'ev', 'me']) { const x = R(document.getElementById(id)); if (x) others[id] = x; }
      const qh = q.querySelector('.qh'), qbx = q.querySelector('.qb'), wb = q.querySelector('.qw b');
      return { hidden: q.classList.contains('hidden'), ready: q.classList.contains('ready'), em: q.querySelector('.qh em')?.textContent || '', qt: q.querySelector('.qt')?.textContent || '', qw: q.querySelector('.qw')?.textContent || '', qwB: wb ? getComputedStyle(wb).display : '', body: qbx?.firstChild?.textContent || '', small: q.querySelector('.qb small')?.textContent || '',
        rect: R(q), fit: qh ? qh.scrollWidth <= qh.clientWidth + 1 : false, qhH: qh?.offsetHeight || 0, qbH: qbx?.offsetHeight || 0, others, rot, need: window.__s2.g.loopState().need }; });
    const hit = (a, c) => a && c && a[0] < c[2] - 1 && c[0] < a[2] - 1 && a[1] < c[3] - 1 && c[1] < a[3] - 1;
    // 가) 화면 크기마다 — 칸 글 · 가장 긴 글도 두 줄 안 · 옆 칩을 덮지 않음
    for (const [w, h] of [[844, 390], [667, 375], [568, 320], [390, 844]]) {
      const P = await mk(w, h);
      await set(P.page, 'g19', 20); const a = await chip(P.page);
      ok(!a.hidden && !a.ready && a.em === '진행' && a.qt === '잇는 임무 1' && /Lv 30$/.test(a.qw) && a.body === `몹 ${a.need}마리 잡기` && new RegExp(`^\\d+/${a.need}$`).test(a.small), `v827 ${w}×${h} Lv 30을 기다리는 동안 — 길잡이 칸에 잇는 임무(몇 번째 · 할 일 · 진행) · 머리 오른쪽에 길잡이가 기다리는 것`, JSON.stringify(a));
      await set(P.page, 'g28', 60, { n: 1233, id: 'stat', p: 0, done: false, base: 999 }); const c = await chip(P.page);
      const over = Object.entries(c.others).filter(([, q]) => hit(c.rect, q)).map(([k]) => k), wide = Math.max(w, h) >= 800;
      ok(c.qt === '잇는 임무 1234' && /수집 30/.test(c.qw) && c.body === '스탯 점수 찍기' && c.small === '0/1' && c.fit && c.qhH <= 18 && c.qbH <= 20 && c.rect[3] - c.rect[1] <= 50 && !over.length && (wide ? c.qwB !== 'none' : c.qwB === 'none'), `v827 ${w}×${h} 가장 긴 글(네 자리 번호 · 수집 대기)도 두 줄 안 · 옆 칩을 덮지 않음${c.rot ? ' · 세워 든 화면' : ''}`, JSON.stringify({ ...c, over }));
      ok(!P.errs.length, `v827 ${w}×${h} 콘솔 오류 없음`, P.errs.slice(0, 3).join(' | '));
      await P.ctx.close();
    }
    { const P = await mk(844, 390);
      // 나) 끝내면 빛나고 · 누르면 받고 · 바로 다음 임무
      await set(P.page, 'g19', 20);
      const r = await P.page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((q) => setTimeout(q, m)), q = document.getElementById('qc'), W = g.S.wallet, s0 = g.loopState();
        g.emit('kill', { n: s0.need }); await Z(1300);
        const a = { ready: q.classList.contains('ready'), em: q.querySelector('.qh em').textContent, small: q.querySelector('.qb small').textContent, rc: document.getElementById('rc').classList.contains('hidden') ? 0 : +document.getElementById('rc-n').textContent, dot: S.dots()['mission:0'] || '' };
        const t0 = W['ticket:gear'] || 0, g0 = W.gold; q.click(); await Z(400); const s1 = g.loopState();
        return { a, toast: document.getElementById('toast').textContent, dt: (W['ticket:gear'] || 0) - t0, dg: W.gold - g0, gold: s0.gold, n: s1.n, qt: q.querySelector('.qt')?.textContent || '', ready: q.classList.contains('ready'), panel: document.getElementById('panel').classList.contains('open') }; });
      ok(r.a.ready && r.a.em === '완료' && r.a.small === '받기 ▶' && r.a.rc >= 1 && r.a.dot === 'red', 'v827 임무를 끝내면 칸이 빛나고(받기) · 받을 보상 칩 · 임무 단추의 빨간 점에도 든다', JSON.stringify(r.a));
      ok(/잇는 임무 보상/.test(r.toast) && /뽑기권 \+1/.test(r.toast) && r.dt === 1 && r.gold > 0 && r.dg >= r.gold && r.n === 1 && r.qt === '잇는 임무 2' && !r.ready && !r.panel, 'v827 칸을 누르면 받기 — 은자 + 장비 뽑기권 1장 · 창은 열리지 않고 바로 다음 임무', JSON.stringify(r));
      // 다) 누르면 그 일을 하는 곳으로 — 뽑기 · 강화 · 경지 · 스탯 · (갈 곳이 없는) 몹 잡기는 임무 창
      const go = async (extra, wallet) => { await set(P.page, 'end', 60, extra, wallet); return P.page.evaluate(async () => { const Z = (m) => new Promise((q) => setTimeout(q, m)), q = document.getElementById('qc'), body = q.querySelector('.qb').firstChild.textContent; q.click(); await Z(350);
        const o = { body, open: document.getElementById('panel').classList.contains('open'), title: document.getElementById('panel-title').textContent, on: [...document.querySelectorAll('#panel .seg button.on')].map((x) => x.textContent).join(','), h3: [...document.querySelectorAll('#panel-body .card h3')].map((x) => x.textContent).join('|') };
        document.getElementById('panel-close').click(); await Z(150); return o; }); };
      const ga = await go({ id: 'gacha', p: 3 }, { 'ticket:gear': 20 }), en = await go({ id: 'enh' }, { gold: 1e12, 'item:stone': 1e5 }), rl = await go({ id: 'realm' }, { gold: 1e12 }), st = await go({ id: 'stat', base: 999 }), kl = await go({ id: 'kill', p: 7 });
      ok(ga.body === '장비 뽑기 10번' && ga.open && ga.title === '장비' && /뽑기/.test(ga.on), 'v827 「장비 뽑기」를 누르면 뽑기 창', JSON.stringify(ga));
      ok(en.body === '장비 강화하기' && en.open && en.title === '장비' && /강화/.test(en.on), 'v827 「장비 강화하기」 → 강화 창', JSON.stringify(en));
      ok(rl.body === '경지 올리기' && rl.open && /경지/.test(rl.on), 'v827 「경지 올리기」 → 경지 창', JSON.stringify(rl));
      ok(st.body === '스탯 점수 찍기' && st.open && /스탯/.test(st.on), 'v827 「스탯 점수 찍기」 → 스탯 창', JSON.stringify(st));
      ok(/^몹 \d+마리 잡기$/.test(kl.body) && kl.open && kl.title === '임무' && /잇는 임무/.test(kl.h3), 'v827 「몹 잡기」(갈 곳이 없는 임무) → 임무 창 — 잇는 임무 카드가 있다', JSON.stringify(kl));
      await set(P.page, 'end', 60);
      const sg = await P.page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((q) => setTimeout(q, m)), q = document.getElementById('qc'), T = g.stage(), mine = () => Object.assign(g.S.q.loop, { id: 'stage', p: 0, done: false });
        T.failIdx = 0; T.kills = 0; mine(); await Z(250); const body = q.querySelector('.qb').firstChild.textContent;
        q.click(); await Z(300); const early = { panel: document.getElementById('panel').classList.contains('open'), boss: !!g.bossFight, h3: [...document.querySelectorAll('#panel-body .card h3')].map((x) => x.textContent).join('|') }; document.getElementById('panel-close').click(); await Z(150);
        T.failIdx = 0; T.kills = 99; mine(); await Z(250); q.click(); await Z(300);
        const o = { body, early, boss: !!g.bossFight, panel: document.getElementById('panel').classList.contains('open'), toast: document.getElementById('toast').textContent }; if (g.bossFight) g.endChallenge(false); return o; });
      ok(sg.body === '칸 두목 잡기' && sg.early.panel && !sg.early.boss && /잇는 임무/.test(sg.early.h3) && sg.boss && !sg.panel && /두목 도전/.test(sg.toast), 'v827 「칸 두목 잡기」 — 몹을 다 잡았으면 누르는 즉시 도전(창 없음) · 아직이면 임무 창', JSON.stringify(sg));
      // 라) 차례 — 길잡이 받기가 먼저 · 할 수 있는 길잡이 단계면 길잡이 · 다 끝낸 뒤에도 칸이 남는다 · 하루 상자 > 하고 있는 임무 · 끝낸 임무 > 하루 상자
      await set(P.page, 'g19', 20); const p1 = await P.page.evaluate(async () => { const g = window.__s2.g, q = document.getElementById('qc'); g.S.q.guide.g19 = { p: 1, done: true, got: false }; await new Promise((r) => setTimeout(r, 250)); return { a: q.textContent, ready: q.classList.contains('ready') }; });
      ok(/길잡이 \d+/.test(p1.a) && /Lv 30 달성/.test(p1.a) && /받기/.test(p1.a) && p1.ready && !/잇는 임무/.test(p1.a), 'v827 기다리던 길잡이 단계가 끝나면 길잡이 받기가 먼저', JSON.stringify(p1));
      await set(P.page, 'g9', 20); const p2 = await chip(P.page); ok(!p2.hidden && !p2.qt && /전직 던전/.test(p2.body), 'v827 할 수 있는 길잡이 단계(전직 던전)면 길잡이 그대로', JSON.stringify([p2.qt, p2.body]));
      await set(P.page, 'end', 60); const e1 = await chip(P.page); ok(!e1.hidden && /^잇는 임무 \d+$/.test(e1.qt) && !e1.qw, 'v827 길잡이를 다 끝낸 뒤에도 칸이 남아 임무가 이어진다', JSON.stringify([e1.qt, e1.qw, e1.body]));
      const tc = await P.page.evaluate(async () => { const g = window.__s2.g, Z = (m) => new Promise((r) => setTimeout(r, m)), q = document.getElementById('qc'); g.todayChest = () => ({ can: true, left: 0, got: false }); await Z(250); const a = q.textContent, ar = q.classList.contains('ready');
        Object.assign(g.S.q.loop, { p: 99, done: true }); await Z(250); const c = q.textContent; delete g.todayChest; return { a, ar, c }; });
      ok(/하루 상자 열기/.test(tc.a) && tc.ar && /잇는 임무/.test(tc.c) && /받기/.test(tc.c), 'v827 하루 상자를 열 수 있으면 그것이 먼저 · 끝낸 임무가 있으면 그 받기가 더 먼저', JSON.stringify(tc));
      ok(!P.errs.length, 'v827 콘솔 오류 없음(누르기 · 차례)', P.errs.slice(0, 3).join(' | '));
      await P.ctx.close(); }
    // 마) 임무 창 — 길잡이 위에 카드(진행 막대 · 보상 · 안내) · 받기 · 하루 뽑기권을 다 받은 뒤 · 모두 받기
    for (const [w, h] of [[844, 390], [568, 320]]) { const P = await mk(w, h); await set(P.page, 'g19', 20, { p: 12 });
      const m = await P.page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((q) => setTimeout(q, m)), { dayKey } = await import(new URL('js/s2/game.js', location.href).href); S.openKey('mission:0'); await Z(350);
        const cardOf = () => [...document.querySelectorAll('#panel-body .card')].find((c) => /^잇는 임무/.test(c.querySelector('h3')?.textContent || '')), card = cardOf(), row = card?.querySelector('.lp-row'), heads = [...document.querySelectorAll('#panel-body .card h3')].map((x) => x.textContent);
        const a = { h3: card?.querySelector('h3')?.textContent || '', row: row?.textContent || '', bar: row?.querySelector('.ms-bar span')?.textContent || '', chips: row ? [...row.querySelectorAll('.ms-chip')].map((c) => c.dataset.k) : [], btn: row ? [...row.querySelectorAll('button')].map((x) => x.textContent) : [], note: card?.querySelector('.note')?.textContent || '',
          before: heads.findIndex((t) => /^잇는 임무/.test(t)) >= 0 && heads.findIndex((t) => /^잇는 임무/.test(t)) < heads.findIndex((t) => /^길잡이/.test(t)), fit: card ? card.scrollWidth <= card.clientWidth + 1 : false };
        Object.assign(g.S.q.loop, { p: g.loopState().need, done: true }); S.paintWinNow(); await Z(200);
        const row2 = document.querySelector('#panel-body .lp-row'), btn2 = row2 ? [...row2.querySelectorAll('button')].find((x) => x.textContent === '받기') : null, t0 = g.S.wallet['ticket:gear'] || 0, n0 = g.loopState().n, can = !!row2?.classList.contains('ms-can'); btn2?.click(); await Z(350);
        const o = { a, can, btn2: !!btn2, dt: (g.S.wallet['ticket:gear'] || 0) - t0, n: g.loopState().n - n0, h3b: cardOf()?.querySelector('h3')?.textContent || '', toast: document.getElementById('toast').textContent };
        Object.assign(g.S.q.loop, { day: String(dayKey(g.now)), dn: g.loopState().tixDay }); S.paintWinNow(); await Z(200);
        const c3 = cardOf(); o.cap = { chips: c3 ? [...c3.querySelectorAll('.lp-row .ms-chip')].map((c) => c.dataset.k) : [], note: c3?.querySelector('.note')?.textContent || '', left: g.loopState().tixLeft };
        document.getElementById('panel-close').click(); await Z(150); Object.assign(g.S.q.loop, { p: g.loopState().need, done: true }); const n1 = g.loopState().n; await Z(1200);
        const shown = !document.getElementById('rc').classList.contains('hidden'), rows = S.rcNames(); document.getElementById('rc').click(); await Z(400);
        o.rc = { shown, rows, all: document.getElementById('modal').classList.contains('hidden'), n: g.loopState().n - n1, toast: document.getElementById('toast').textContent }; return o; });
      ok(/^잇는 임무/.test(m.a.h3) && /1번째/.test(m.a.h3) && /몹 \d+마리 잡기/.test(m.a.row) && /^\d+ \/ \d+$/.test(m.a.bar) && m.a.chips.join() === 'gold,ticket:gear' && !m.a.btn.length && /뽑기권/.test(m.a.note) && m.a.before && m.a.fit, `v827 ${w}×${h} 임무 창 — 길잡이 위에 잇는 임무 카드(진행 막대 · 보상 · 안내)`, JSON.stringify(m.a));
      ok(m.can && m.btn2 && m.dt === 1 && m.n === 1 && /2번째/.test(m.h3b) && /잇는 임무 보상/.test(m.toast), `v827 ${w}×${h} 임무 창에서 받기 → 뽑기권 +1 · 다음 임무가 그 자리에`, JSON.stringify({ can: m.can, btn2: m.btn2, dt: m.dt, n: m.n, h3b: m.h3b, toast: m.toast }));
      ok(m.cap.left === 0 && m.cap.chips.join() === 'gold' && /다 받았어요/.test(m.cap.note), `v827 ${w}×${h} 오늘 뽑기권을 다 받은 뒤 — 보상 칩은 은자만 · 안내가 바뀐다`, JSON.stringify(m.cap));
      ok(m.rc.shown && m.rc.rows.includes('잇는 임무') && m.rc.all && m.rc.n === 1 && /보상 \d+개 받음/.test(m.rc.toast), `v827 ${w}×${h} 받을 보상 칩 — 목록에 잇는 임무 · 모두 받기로 받는다`, JSON.stringify(m.rc));
      ok(!P.errs.length, `v827 ${w}×${h} 콘솔 오류 없음(임무 창)`, P.errs.slice(0, 3).join(' | '));
      await P.ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p826')) {
    console.log('— v826 칸 클리어는 창 대신 띠 — 싸움을 덮지 않는다 · 창은 첫 장 두목 · 진 때 · 자동 진행을 끈 때만');
    const mk = async (w, h, touch = true) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', ...(touch ? { hasTouch: true, isMobile: true } : {}) }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; S.opt.autoNext = true; }); await page.waitForTimeout(300);
      return { ctx, page, errs }; };
    const F = { k: 'stage-clear', idx: 3, next: 4, ms: 9000, gold: 1234, tix: 1 };
    // 가) 화면 크기마다 — 띠가 뜨고(창 없음) · Stage 줄 바로 아래 · 화면 안 · 다른 HUD를 덮지 않음 · 싸우는 자리(화면 가운데 아래)는 비워 둠 · 누를 수 없음
    for (const [w, h, touch] of [[844, 390, true], [667, 375, true], [568, 320, true], [1280, 720, false], [390, 844, true]]) {
      const P = await mk(w, h, touch);
      const r = await P.page.evaluate(async (F) => { const S = window.__s2; S.showResult(F); await new Promise((q) => setTimeout(q, 700));
        const rot = document.documentElement.classList.contains('rot'), B = document.body.getBoundingClientRect();
        // 돌린 화면에서는 getBoundingClientRect의 축이 뒤바뀐다 → 게임 좌표(왼쪽 위가 0,0)로 바꿔 견준다
        const R = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); if (!q.width || !q.height || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') return null; return rot ? [q.top - B.top, B.right - q.right, q.bottom - B.top, B.right - q.left] : [q.left, q.top, q.right, q.bottom]; };
        const band = document.querySelector('#tc .sband'), GW = rot ? B.height : B.width, GH = rot ? B.width : B.height;
        const others = {}; for (const id of ['tl', 'tr', 'qc', 'nx', 'fc', 'rc', 'bf', 'ev', 'tg', 'idl', 'sp', 'chap-row', 'btn-boss', 'loglines', 'me']) { const q = R(document.getElementById(id)); if (q) others[id] = q; }
        return { rot, res: document.getElementById('res').classList.contains('open'), band: R(band), txt: band?.textContent || '', title: band?.querySelector('b')?.textContent || '', pe: band ? getComputedStyle(band).pointerEvents : '', coins: band ? band.querySelectorAll('.coin').length : 0, GW, GH, others, lv: S.g.stage().idx }; }, F);
      const hit = (a, c) => a && c && a[0] < c[2] - 1 && c[0] < a[2] - 1 && a[1] < c[3] - 1 && c[1] < a[3] - 1, bd = r.band;
      const over = Object.entries(r.others).filter(([, q]) => hit(bd, q)).map(([k]) => k);
      ok(!r.res && bd && r.title === '1장 3칸 클리어' && /9\.0초/.test(r.txt) && /\+1,?234/.test(r.txt) && /\+1$/.test(r.txt) && r.coins === 2 && r.pe === 'none' && bd[3] - bd[1] <= 24, `v826 ${w}×${h} 이기면 창 없이 띠 한 줄 — 칸 · 걸린 시간 · 은자 · 뽑기권 · 누를 수 없음`, JSON.stringify({ res: r.res, txt: r.txt, pe: r.pe, h: bd && Math.round(bd[3] - bd[1]) }));
      ok(bd && bd[0] >= 0 && bd[2] <= r.GW + 1 && bd[1] >= 0 && bd[3] <= r.GH * 0.42 && r.others.sp && bd[1] >= r.others.sp[3] - 1 && !over.length, `v826 ${w}×${h} 띠 자리 — Stage 줄 아래 · 화면 위쪽 42% 안(싸우는 자리는 비움) · 다른 HUD를 덮지 않음${r.rot ? ' · 세워 든 화면' : ''}`, JSON.stringify({ band: bd && bd.map(Math.round), GW: Math.round(r.GW), GH: Math.round(r.GH), over }));
      // 2.4초 뒤 사라진다 · 잇따라 깨면 하나만
      const two = await P.page.evaluate(async (F) => { const S = window.__s2; S.showResult(F); S.showResult({ ...F, idx: 4, next: 5 }); await new Promise((q) => setTimeout(q, 150)); const n = document.querySelectorAll('.sband').length, t = document.querySelector('.sband b')?.textContent; await new Promise((q) => setTimeout(q, 2600)); return { n, t, left: document.querySelectorAll('.sband').length }; }, F);
      ok(two.n === 1 && two.t === '1장 4칸 클리어' && two.left === 0, `v826 ${w}×${h} 잇따라 깨면 띠는 하나(새것) · 2.4초 뒤 사라짐`, JSON.stringify(two));
      ok(!P.errs.length, `v826 ${w}×${h} 콘솔 오류 없음`, P.errs.slice(0, 3).join(' | '));
      await P.ctx.close();
    }
    // 가-2) 가장 긴 띠(큰 은자 · 다시 잡은 장 두목 · 강화석 · 새 장)도 화면 안 · 다른 HUD를 덮지 않는다
    for (const [w, h] of [[844, 390], [740, 360], [667, 375], [568, 320]]) {
      const P = await mk(w, h);
      const r = await P.page.evaluate(async (F) => { const S = window.__s2; S.showResult({ ...F, idx: 190, next: 191, ms: 59900, gold: 987654321, tix: 10, chb: { ch: 19, name: '시험 두목', title: '시험', first: false, gear: null, stones: 3, tix2: 2 } }); await new Promise((q) => setTimeout(q, 700));
        const R = (e) => { if (!e) return null; const q = e.getBoundingClientRect(); if (!q.width || !q.height || getComputedStyle(e).display === 'none' || getComputedStyle(e).visibility === 'hidden') return null; return [q.left, q.top, q.right, q.bottom]; };
        const others = {}; for (const id of ['tl', 'tr', 'qc', 'nx', 'fc', 'rc', 'bf', 'ev', 'tg', 'sp', 'me']) { const q = R(document.getElementById(id)); if (q) others[id] = q; }
        return { band: R(document.querySelector('#tc .sband')), txt: document.querySelector('#tc .sband')?.textContent || '', others, W: innerWidth }; }, F);
      const hit = (a, c) => a && c && a[0] < c[2] - 1 && c[0] < a[2] - 1 && a[1] < c[3] - 1 && c[1] < a[3] - 1, over = Object.entries(r.others).filter(([, q]) => hit(r.band, q)).map(([k]) => k);
      ok(r.band && r.band[0] >= 0 && r.band[2] <= r.W && !over.length && /19장 두목 격파/.test(r.txt) && /\+9\.[0-9]억\+12\+3$/.test(r.txt), `v826 ${w}×${h} 가장 긴 띠도 화면 안 · 다른 HUD를 덮지 않음`, JSON.stringify({ band: r.band && r.band.map(Math.round), over, txt: r.txt }));
      await P.ctx.close();
    }
    // 나) 창이 그대로 뜨는 때 — 첫 장 두목 처치 · 진 때 · 자동 진행을 끈 때 / 다시 잡은 장 두목 · 새 장은 띠
    { const P = await mk(844, 390);
      const r = await P.page.evaluate(async (F) => { const S = window.__s2, R = document.getElementById('res'), wait = (ms) => new Promise((q) => setTimeout(q, ms)), o = {};
        const chb = { ch: 1, name: '시험 두목', title: '시험', first: true, gear: { g: 2, up: 0, slot: 'weapon' }, stones: 0, tix2: 0 };
        S.showResult({ ...F, idx: 10, next: 11, tix: 10, chb }); await wait(150); o.first = { res: R.classList.contains('open'), t: R.querySelector('.rtitle')?.textContent, band: !!document.querySelector('.sband') }; document.getElementById('rout')?.click();
        S.showResult({ ...F, idx: 10, next: 11, tix: 10, chb: { ...chb, first: false, stones: 3, tix2: 2 } }); await wait(150); const bd = document.querySelector('.sband'); o.again = { res: R.classList.contains('open'), t: bd?.querySelector('b')?.textContent, txt: bd?.textContent || '', chb: !!bd?.classList.contains('chb'), sm: bd?.querySelector('small')?.textContent || '', coins: bd ? bd.querySelectorAll('.coin').length : 0 };
        S.showResult({ ...F, idx: 210, next: 211 }); await wait(150); o.newch = { res: R.classList.contains('open'), sm: document.querySelector('.sband small')?.textContent || '' };
        for (const q of document.querySelectorAll('.sband')) q.remove(); S.showResult({ ...F, idx: 10, next: 11, tix: 10, chb: { ...chb, first: false, manual: 5 } }); await wait(150); o.man = { res: R.classList.contains('open'), t: R.textContent, band: !!document.querySelector('.sband') }; document.getElementById('rout')?.click();
        S.showResult({ k: 'stage-fail', idx: 3, next: 3, ms: 60000, limitMs: 60000, bossLeft: 40, deaths: 0 }); await wait(150); o.lose = { res: R.classList.contains('open') && R.classList.contains('lose'), t: R.querySelector('.rtitle')?.textContent }; document.getElementById('rout')?.click();
        S.opt.autoNext = false; S.showResult(F); await wait(150); o.off = { res: R.classList.contains('open') && R.classList.contains('win'), t: R.querySelector('.rtitle')?.textContent, timed: R.classList.contains('timed') }; document.getElementById('rout')?.click(); await wait(50); o.closed = !R.classList.contains('open'); S.opt.autoNext = true;
        return o; }, F);
      ok(r.first.res && r.first.t === 'BOSS DEFEATED' && !r.first.band, 'v826 첫 장 두목 처치는 결과 창 그대로(칭호 · 확정 장비)', JSON.stringify(r.first));
      ok(!r.again.res && r.again.t === '1장 두목 격파' && r.again.chb && /\+12\+3$/.test(r.again.txt) && r.again.coins === 3 && r.again.sm === '', 'v826 다시 잡은 장 두목은 띠 — 뽑기권(칸 10 + 두목 2) · 강화석(그림)', JSON.stringify(r.again));
      ok(!r.newch.res && /^새 장 — 22장/.test(r.newch.sm), 'v826 장 두목이 없는 칸에서 장이 바뀌면 띠에 「새 장」 한 줄', JSON.stringify(r.newch));
      ok(r.lose.res && r.lose.t === '도전 실패', 'v826 지면 결과 창 그대로(까닭 · 강해지기)', JSON.stringify(r.lose));
      ok(r.man.res && /자동 피하기 없이 첫 처치/.test(r.man.t) && !r.man.band, 'v826 자동 피하기 없이 첫 처치(장마다 한 번)는 결과 창 그대로', JSON.stringify(r.man));
      ok(r.off.res && r.off.t === 'STAGE CLEAR' && !r.off.timed && r.closed, 'v826 자동 진행을 끄면 이겨도 결과 창(누를 때까지)', JSON.stringify(r.off));
      // 다) 진짜 싸움 — 두목을 이기면 칸이 넘어가고 창 없이 띠 · 싸움은 그대로 이어진다(어두운 막 없음)
      const real = await P.page.evaluate(async () => { const S = window.__s2, g = S.g, T = g.stage(), i0 = T.idx, w0 = g.S.wallet['ticket:gear'] || 0; T.kills = 99; g.challenge(); const inB = !!g.bossFight; g.endChallenge(true);
        let band = null; for (let i = 0; i < 40 && !band; i++) { await new Promise((q) => setTimeout(q, 100)); band = document.querySelector('#tc .sband'); }
        return { inB, i0, i1: T.idx, tix: (g.S.wallet['ticket:gear'] || 0) - w0, band: band?.textContent || '', res: document.getElementById('res').classList.contains('open'), dim: getComputedStyle(document.getElementById('res')).display }; });
      ok(real.inB && real.i1 === real.i0 + 1 && real.tix === 1 && /1장 1칸 클리어/.test(real.band) && !real.res && real.dim === 'none', 'v826 진짜 두목전 — 이기면 다음 칸 · 뽑기권 +1 · 창도 어두운 막도 없이 띠', JSON.stringify(real));
      // 라) 창을 보는 중이면 띠 대신 한 줄 알림(v638 그대로)
      const win = await P.page.evaluate(async (F) => { const S = window.__s2; for (const o of document.querySelectorAll('.sband')) o.remove(); S.openKey('hero:0'); await new Promise((q) => setTimeout(q, 300)); S.showResult(F); await new Promise((q) => setTimeout(q, 150)); const o = { band: !!document.querySelector('.sband'), toast: document.getElementById('toast').textContent, res: document.getElementById('res').classList.contains('open') }; document.getElementById('panel-close')?.click(); return o; }, F);
      ok(!win.band && !win.res && /1장 3칸 클리어/.test(win.toast), 'v826 창을 보는 중이면 띠 대신 한 줄 알림', JSON.stringify(win));
      ok(!P.errs.length, 'v826 콘솔 오류 없음', P.errs.slice(0, 3).join(' | '));
      await P.ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p825')) {
    console.log('— v825 세워 든 손전화(돌린 화면) — 눕힌 화면과 같은 배치 · 묶음으로 내려가기 · 길 안내 구멍 · 5차 컷인 띠');
    const mk = async (w, h, init, arg) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true, isMobile: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      if (init) await ctx.addInitScript(init, arg); const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); return { ctx, page, errs }; };
    const fresh = async (P, job = 'sword') => { await P.page.goto(BASE, { waitUntil: 'domcontentloaded' }); await P.page.waitForSelector('#modal:not(.hidden) .jobcard'); await P.page.click(`#modal .jobcard[data-job="${job}"]`); await P.page.waitForSelector('#modal', { state: 'hidden' }); };
    // 가) 같은 세이브를 눕힌 화면(W×H)과 세워 든 화면(H×W)으로 열어 창마다 크기 · 목록 높이 한도를 견준다(다르면 돌린 화면에서만 어긋나는 셈이 있다는 뜻)
    const P0 = await mk(844, 390); await fresh(P0);
    const store = await P0.page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); g.S.hero.lv = 70; g.dirtyStats = true; g.S.wallet.gold = 5e7; g.S.newsV = 99999; S.freeze(); S.save();
      const o = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); o[k] = localStorage.getItem(k); } return o; });
    await P0.ctx.close();
    const sig = async (w, h) => {
      const P = await mk(w, h, (st) => { window.__s2hud = true; if (!localStorage.getItem('ifu.s2.save')) for (const [k, v] of Object.entries(st)) localStorage.setItem(k, v); }, store);
      await P.page.goto(BASE, { waitUntil: 'domcontentloaded' }); await P.page.waitForFunction(() => window.__s2 && window.__s2.g); await P.page.evaluate(() => window.__s2.freeze()); await P.page.waitForTimeout(900);
      for (let i = 0; i < 6 && !(await P.page.evaluate(() => document.getElementById('modal').classList.contains('hidden'))); i++) { await P.page.keyboard.press('Escape'); await P.page.waitForTimeout(300); }
      const out = await P.page.evaluate(async () => { const S = window.__s2, o = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)), M = document.getElementById('modal');
        const caps = (root) => [...root.querySelectorAll('.gchat, .news, .cmp, .gxg, .lvbx-l, .rl2-jg, .gc-q')].map((e) => getComputedStyle(e).maxHeight).join('/');
        o.rot = document.documentElement.classList.contains('rot');
        for (const id of ['tc', 'mb', 'qc', 'sk']) { const e = document.getElementById(id); o['hud ' + id] = e ? [e.offsetLeft, e.offsetTop, e.offsetWidth, e.offsetHeight].join(',') : '-'; }
        for (const [, k] of S.tabKeys()) { if (k === 'lvbox:0') continue; S.openKey(k); await wait(80); const P = document.getElementById('panel'), B = document.getElementById('panel-body');
          o['win ' + k] = [P.offsetWidth, P.offsetHeight, B.clientWidth, B.clientHeight, B.scrollHeight, B.querySelectorAll('#wb .row').length, caps(B)].join(','); }
        document.getElementById('panel-close').click(); S.g.S.newsV = 0; S.newsCheck(); for (let i = 0; i < 40 && !M.querySelector('.news'); i++) { document.querySelector('#toast .toast.act')?.click(); await wait(100); } await wait(150);
        const sh = M.querySelector('.sheet'), nw = sh.querySelector('.news');
        o['pop 소식'] = nw ? [sh.offsetWidth, sh.offsetHeight, sh.scrollHeight - sh.clientHeight, nw.offsetHeight, caps(sh)].join(',') : '안 뜸';
        return o; });
      return { ...P, out };
    };
    for (const [w, h] of [[740, 360], [568, 320]]) {
      // 같다 = 칸 수 · 목록 높이 한도는 똑같고, 크기는 1px(안의 글 높이 합은 3px)까지 — 돌려 그리면 소수점 올림이 한두 px 달라진다
      const same = (k, x, y) => { const a = String(x).split(','), c = String(y).split(','); return a.length === c.length && a.every((v, i) => v === c[i] || (/^-?\d+$/.test(v) && /^-?\d+$/.test(c[i]) && !(k.startsWith('win ') && i === 5) && Math.abs(v - c[i]) <= (k.startsWith('win ') && i === 4 ? 3 : 1))); };
      const L = await sig(w, h), R = await sig(h, w), diff = Object.keys(L.out).filter((k) => k !== 'rot' && !same(k, L.out[k], R.out[k])).map((k) => `${k}: 가로 ${L.out[k]} | 세움 ${R.out[k]}`);
      ok(!L.out.rot && R.out.rot && Object.keys(L.out).length > 30 && L.out['pop 소식'] !== '안 뜸' && !diff.length, `v825 ${h}×${w} 세워 든 화면 — 창 ${Object.keys(L.out).length - 6}개 · 위 칸 · 소식 창이 눕힌 화면(${w}×${h})과 같은 크기`, diff.slice(0, 4).join(' ‖ '));
      ok(+R.out['pop 소식'].split(',')[2] <= 1, `v825 ${h}×${w} 소식 창 — 창이 따로 밀리지 않는다(목록만 밀린다)`, R.out['pop 소식']);
      if (w === 740) {   // 나) 임무 창처럼 묶음을 합친 칸 — 그 묶음까지 내려간다(전엔 세워 든 화면에서 맨 위에 머물렀다)
        await R.page.keyboard.press('Escape'); await R.page.waitForTimeout(300);
        const j = await R.page.evaluate(async () => { const S = window.__s2, wait = (ms) => new Promise((r) => setTimeout(r, ms)), pb = document.getElementById('panel-body'), got = [];
          for (const [, k0] of S.tabKeys()) { if (k0 === 'lvbox:0') continue; S.openKey(k0); await wait(80); const secs = [...pb.querySelectorAll('#wb > [data-sec]')].map((e) => e.dataset.sec); if (secs.length < 2) continue;
            const k = secs[1]; S.openKey(k); await wait(620); const a = pb.querySelector(`#wb > [data-sec="${k}"]`); if (!a) { got.push({ k, gone: 1 }); continue; }   // 둘째 묶음으로(열쇠로 열기 = 묶음 단추 · 길잡이가 쓰는 길)
            const st = pb.querySelector('.subtabs'), A = a.getBoundingClientRect(), Bx = pb.getBoundingClientRect();
            got.push({ k, top: Math.round(Bx.right - A.right), want: (st ? st.offsetHeight : 0) + 6, sc: Math.round(pb.scrollTop), max: pb.scrollHeight - pb.clientHeight }); if (got.length >= 3) break; }
          return got; });
        ok(j.length >= 2 && j.every((x) => x.sc > 0 && (Math.abs(x.top - x.want) <= 3 || x.sc >= x.max - 2)), 'v825 세워 든 화면 — 합친 칸의 묶음까지 내려간다(묶음 머리가 칸 줄 바로 아래 · 끝이면 맨 아래)', JSON.stringify(j));
      }
      ok(!L.errs.length && !R.errs.length, `v825 ${w}×${h} · ${h}×${w} 콘솔 오류 없음`, [...L.errs, ...R.errs].join(' | ').slice(0, 200));
      await L.ctx.close(); await R.ctx.close();
    }
    // 다) 첫 길 안내의 들판 구멍 — 세워 든 화면에서도 무인이 선 띠(눕힌 화면과 같은 자리)
    const hole = async (w, h) => { const P = await mk(w, h, () => { window.__s2coach = true; }); await fresh(P); await P.page.waitForSelector('#coach .co-hole', { timeout: 5000 }); await P.page.waitForFunction(() => document.querySelector('#coach')?.dataset.step === '1'); await P.page.waitForTimeout(400);
      const r = await P.page.evaluate(() => { const c = window.__s2.coachRect(), B = document.body, cam = window.__cam; return { ...c, bw: B.offsetWidth, bh: B.offsetHeight, hx: cam ? cam[2] : null, hy: cam ? cam[3] : null, rot: B.classList.contains('rot') }; }); await P.ctx.close(); return r; };
    { const L = await hole(740, 360), R = await hole(360, 740), near = (a, c) => Math.abs(a - c) <= 4;
      ok(R.rot && !L.rot && near(L.l, R.l) && near(L.t, R.t) && near(L.w, R.w) && near(L.h, R.h) && R.w > R.bw * 0.5 && R.t + R.h <= R.bh, 'v825 세워 든 화면 — 길 안내 첫 걸음의 구멍이 눕힌 화면과 같은 자리(가로 60% · 무인이 선 띠)', `가로 ${[L.l, L.t, L.w, L.h].map(Math.round)} | 세움 ${[R.l, R.t, R.w, R.h].map(Math.round)} · 무인 y ${Math.round(R.hy ?? -1)}`);
      ok(R.hy === null || (R.t <= R.hy && R.hy <= R.t + R.h + 20), 'v825 세워 든 화면 — 구멍 안에 무인의 발이 있다', `구멍 ${Math.round(R.t)}~${Math.round(R.t + R.h)} · 발 ${Math.round(R.hy ?? -1)}`); }
    // 라) 5차 컷인 띠 — 세워 든 화면에서도 위 창들 바로 아래(전엔 화면 밖)
    const cutY = async (w, h) => { const P = await mk(w, h); await fresh(P);
      await P.page.evaluate(() => { const g = window.__s2.g, h0 = g.hunt.bind(g); g.S.hero.lv = 150; g.dirtyStats = true; window.__s2.freeze(); g.setAuto(false);
        g.hunt = (ms) => { const F = g.ensureFight(), H = F?.hero, f = (window.__pf ??= H?.face || 1); for (const m of F?.mobs || []) { if (!m.__tk) { m.__tk = 1; m.st = { ...m.st, hp: m.st.hp * 300 }; m.hp = m.st.hp; } if (H && m.kind !== 'boss' && ((m.x - H.x) * f < 400 || Math.abs(m.y - H.y) > 300)) { m.x = H.x + f * (900 + (m.id % 5) * 220); m.y = H.y; m.plat = H.plat; m.px = m.x; m.py = m.y; } } return h0(ms); }; });
      await P.page.waitForTimeout(1200); let y = null, top = null;
      for (let k = 0; k < 3 && y === null; k++) {
        await P.page.evaluate(async () => { const g = window.__s2.g; g.S.hero.adv = 5; g.hero.kitUnlock?.(); const { KIT } = await import(new URL('js/s2/tables/kit.js', location.href).href), sk = KIT.sword.find((x) => x.tier === 5 && x.kind === 'active');
          const K = g.hero.kitState(); K.lv[sk.id] = Math.max(1, K.lv[sk.id] || 1); K.slots = [sk.id]; K.off = []; g.dirtyStats = true; g.stage().kills = 0;
          const F = g.ensureFight(), H = F.hero, f = window.__pf || H.face || 1; let i = 0; for (const m of F.mobs) { if (m.kind === 'boss') continue; m.x = H.x + f * (700 + (i % 5) * 260); m.y = H.y; m.plat = H.plat; m.px = m.x; m.py = m.y; i++; }
          H.cds = undefined; H.kit = g.hero.battleKit(); F.press({ slot: 0 }); });
        const t0 = Date.now(); while (Date.now() - t0 < 5000 && y === null) { const p = await P.page.evaluate(() => window.__s2.poLast()); if (p.cut && p.cutY !== null) y = p.cutY; else await P.page.waitForTimeout(25); }
      }
      top = await P.page.evaluate(() => { const B = document.body, rot = B.classList.contains('rot'); let t = 0; for (const id of ['tc', 'tr', 'contest-hud']) { const e = document.getElementById(id); if (!e || e.classList.contains('hidden')) continue; const r = e.getBoundingClientRect(), bot = rot ? B.offsetHeight - r.left : r.bottom; if (r.width && r.height) t = Math.max(t, bot); } return { t: Math.round(t), bh: B.offsetHeight, rot }; });
      await P.ctx.close(); return { y, ...top }; };
    { const L = await cutY(844, 390), R = await cutY(390, 844);
      ok(R.rot && L.y !== null && R.y !== null && Math.abs(L.y - R.y) <= 3 && R.y < R.bh * 0.5 && Math.abs(R.y - (R.t + 6)) <= 3, 'v825 세워 든 화면 — 5차 컷인 띠가 위 창들 바로 아래(눕힌 화면과 같은 자리 · 화면 안)', `가로 ${L.y}(위 창 ${L.t}) | 세움 ${R.y}(위 창 ${R.t}) · 화면 높이 ${R.bh}`); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p830')) {
    console.log('— v830 창 머리의 싸움 띠 — 창을 열어도 싸움이 보인다');
    for (const [VW, VH, touch, low] of [[844, 390, false, false], [568, 320, false, false], [1280, 720, false, false], [390, 844, true, false], [667, 375, false, true]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: touch, isMobile: touch }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      if (low) await ctx.addInitScript(() => { try { localStorage.setItem('ifu.s2.opt', JSON.stringify({ gfx: 'low' })); } catch { /* 없음 */ } });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(700);
      const tag = `v830 ${VW}x${VH}${touch ? ' 돌린 화면' : ''}${low ? ' 가벼운 그래픽' : ''}`;
      const T = () => page.evaluate(() => window.__s2.pvT());
      // 재기: 띠 · 제목 · 재화 · 닫기의 자리(돌린 화면에서도 「겹침 · 안에 있음」은 그대로 셀 수 있다)
      const geo = () => page.evaluate(() => { const R = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, h = document.getElementById('panel-head'), pv = document.getElementById('pv');
        const hit = (a, c) => a[0] < c[2] - 0.5 && c[0] < a[2] - 0.5 && a[1] < c[3] - 0.5 && c[1] < a[3] - 0.5, inn = (a, c) => a[0] >= c[0] - 0.6 && a[1] >= c[1] - 0.6 && a[2] <= c[2] + 0.6 && a[3] <= c[3] + 0.6;
        const P = R(pv), H = R(h), title = R(document.getElementById('panel-title')), pills = [...h.querySelectorAll('.res-row > *')].map(R), close = R(document.getElementById('panel-close')), others = [title, ...pills, close];
        const c = document.elementFromPoint((P[0] + P[2]) / 2, (P[1] + P[3]) / 2), cs = getComputedStyle(pv), cv = pv.querySelector('canvas');
        return { inHead: inn(P, H), clash: others.filter((o) => hit(P, o)).length, allIn: others.every((o) => inn(o, H)), headH: h.offsetHeight, pvH: pv.offsetHeight, pvW: pv.offsetWidth, title, pills, close, under: c ? c.id || c.tagName : null,
          sp: cs.getPropertyValue('--sp').trim(), spHud: document.getElementById('sp-fill').style.width, boss: pv.classList.contains('boss'), bossHud: document.getElementById('sp').classList.contains('boss'), cvVis: getComputedStyle(cv).visibility }; });
      const px = () => page.evaluate(() => { const c = document.querySelector('#pv canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let on = 0, n = 0, sum = 0; const seen = new Set();
        for (let i = 0; i < d.length; i += 28) { n++; if (d[i + 3] > 200) on++; sum = (sum * 31 + d[i] + d[i + 1] * 3 + d[i + 2] * 7) % 1000003; seen.add(((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4)); } return { on: on / n, sum, colors: seen.size }; });
      // 1) 닫혀 있는 동안에는 그리지 않는다
      const c0 = await T(); await page.waitForTimeout(350); const c1 = await T();
      ok(c0.n === 0 && c1.n === 0, `${tag} 창이 닫혀 있으면 띠를 그리지 않는다`, JSON.stringify([c0.n, c1.n]));
      // 2) 창을 열면 창 머리 안, 제목과 재화 사이에 — 이어서 그린다
      await page.evaluate(() => window.__s2.openKey('gear:0')); await page.waitForTimeout(900);
      const g1 = await geo(), t1 = await T(); await page.waitForTimeout(700); const t2 = await T();
      ok(g1.inHead && !g1.clash && g1.allIn && g1.pvW >= 150 && Math.abs(g1.pvH - g1.headH) <= 2 && g1.under === 'panel-head', `${tag} 띠는 창 머리 안 — 제목 · 재화 · 닫기와 겹치지 않고, 눌러도 걸리지 않는다`, JSON.stringify(g1));
      ok(!t1.nil && t1.n >= 1 && t2.n > t1.n && t1.cw * t1.ch >= 65792 && g1.cvVis === 'visible', `${tag} 창이 열려 있는 동안 이어서 그린다(그림판 넓이는 가속 문턱 위)`, JSON.stringify([t1, t2.n, g1.cvVis]));
      // 3) 띠가 없던 때와 견줘 창 머리 높이 · 제목 · 재화 · 닫기 자리가 그대로
      const g0 = await page.evaluate(() => { const R = (e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom]; }, h = document.getElementById('panel-head'), pv = document.getElementById('pv'), nx = pv.nextSibling;
        pv.remove(); const o = { headH: h.offsetHeight, title: R(document.getElementById('panel-title')), pills: [...h.querySelectorAll('.res-row > *')].map(R), close: R(document.getElementById('panel-close')) }; h.insertBefore(pv, nx); return o; });
      const same = (a, c) => a.length === c.length && a.every((v, i) => Math.abs(v - c[i]) <= 0.6);
      ok(g0.headH === g1.headH && same(g0.title, g1.title) && same(g0.close, g1.close) && g0.pills.length === g1.pills.length && g0.pills.every((p, i) => same(p, g1.pills[i])), `${tag} 창 머리의 높이 · 제목 · 재화 · 닫기 자리는 전과 같다`, JSON.stringify([g0, g1.headH, g1.title, g1.pills, g1.close]));
      await page.waitForTimeout(250);
      // 4) 무인은 늘 띠 안(머리 위 ~ 발밑) — 여덟 번 재서 모두
      const hs = []; for (let i = 0; i < 8; i++) { hs.push(await page.evaluate(() => { const s = window.__s2.pvT().src; return s ? [s[4] >= s[0] && s[4] <= s[0] + s[2], s[5] - 74 * s[6] >= s[1], s[5] <= s[1] + s[3], s[0] >= 0 && s[1] >= 0] : null; })); await page.waitForTimeout(140); }
      ok(hs.every((h) => h && h.every(Boolean)), `${tag} 무인이 늘 띠 안에 있다(가로 · 머리 · 발)`, JSON.stringify(hs));
      // 5) 그림이 있고(비어 있지 않음) 싸움이 움직인다
      const p1 = await px(); let moved = false; for (let i = 0; i < 4 && !moved; i++) { await page.waitForTimeout(500); const p2 = await px(); moved = p2.sum !== p1.sum; }
      ok(p1.on > 0.9 && p1.colors >= 10 && moved, `${tag} 띠에 사냥 그림이 차 있고 움직인다`, JSON.stringify([p1, moved]));
      // 6) 아래 끝의 줄 = 들판 위 가운데 칸 진행과 같은 값
      await page.evaluate(() => { const g = window.__s2.g, S = g.stage(); S.auto = false; S.kills = 10; }); await page.waitForTimeout(700);
      const g6 = await geo();
      ok(Math.abs(parseFloat(g6.sp) * 100 - parseFloat(g6.spHud)) <= 1.01 && parseFloat(g6.sp) >= 0.5 && g6.boss === g6.bossHud && !g6.boss, `${tag} 띠 아래 줄이 칸 진행(처치 n/20)과 같다`, JSON.stringify([g6.sp, g6.spHud, g6.boss, g6.bossHud]));
      // 7) 재화 글이 길어져도 겹치지 않는다 · 아주 좁으면 비워 둔다
      await page.evaluate(() => { const g = window.__s2.g; g.S.wallet.gold = 98765432109876540000; g.S.wallet['ticket:gear'] = 99999; window.__s2.openKey('gear:0'); }); await page.waitForTimeout(600);
      const g7 = await geo(), t7 = await T();
      ok(g7.inHead && !g7.clash && g7.allIn && (t7.nil ? g7.cvVis === 'hidden' : g7.pvW >= 110), `${tag} 재화 글이 길어도 띠가 줄어들 뿐 겹치지 않는다`, JSON.stringify([g7, t7.nil, t7.w]));
      await page.evaluate(() => { document.getElementById('pv').style.maxWidth = '90px'; }); await page.waitForTimeout(500);
      const g8 = await geo(), t8 = await T(); await page.waitForTimeout(300); const t8b = await T();
      await page.evaluate(() => { document.getElementById('pv').style.maxWidth = ''; }); await page.waitForTimeout(500);
      const g9 = await geo(), t9 = await T();
      ok(t8.nil && g8.cvVis === 'hidden' && t8b.n === t8.n && !t9.nil && g9.cvVis === 'visible' && t9.n > t8.n, `${tag} 자리가 110px보다 좁으면 띠를 비우고, 넓어지면 다시 그린다`, JSON.stringify([t8.nil, g8.cvVis, t8.n, t8b.n, t9.nil, g9.cvVis, t9.n]));
      // 8) 두목전이면 줄이 붉게(두목 체력) — 한 크기에서만
      if (VW === 844) {
        await page.evaluate(() => { const g = window.__s2.g, S = g.stage(); S.kills = 20; S.auto = false; g.challenge(); }); await page.waitForTimeout(700);
        const gb = await geo(), inBoss = await page.evaluate(() => !!window.__s2.g.bossFight);
        ok(!inBoss || (gb.boss && gb.bossHud && Math.abs(parseFloat(gb.sp) * 100 - parseFloat(gb.spHud)) <= 1.01), `${tag} 두목전이면 띠 아래 줄이 두목 체력`, JSON.stringify([inBoss, gb.sp, gb.spHud, gb.boss, gb.bossHud]));
        ok(inBoss, `${tag} (시험 준비) 두목전에 들어갔다`, String(inBoss));
        await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); }); await page.waitForTimeout(300);
        await page.evaluate(() => { if (!document.getElementById('modal').classList.contains('hidden')) document.querySelector('#modal .btn')?.click(); document.getElementById('result')?.classList.remove('open'); });
      }
      // 9) 닫으면 그리기를 멈춘다
      await page.evaluate(() => document.getElementById('panel-close').click()); await page.waitForTimeout(350);
      const e1 = await T(); await page.waitForTimeout(450); const e2 = await T();
      ok(e2.n === e1.n, `${tag} 창을 닫으면 그리기를 멈춘다`, JSON.stringify([e1.n, e2.n]));
      ok(!errs.length, `${tag} 콘솔 오류 없음`, JSON.stringify(errs));
      await ctx.close();
    }
  }
  // v831 장비 도감 — 지도 › 도감 셋째 묶음 · 등급 일곱 · 열 칸(얻은 수 = 엔진 · 별 · 다음 별) · 뽑기 결과 「도감 ★」 칩 · 기록 한 줄 · 넘침 없음
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p831')) {
    console.log('— v831 장비 도감 — 얻은 장비가 전부 남는다');
    for (const [VW, VH, touch] of [[844, 390, false], [568, 320, false], [1280, 720, false], [390, 844, true]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: touch, isMobile: touch }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(700);
      const tag = `v831 ${VW}x${VH}${touch ? ' 돌린 화면' : ''}`;
      const until = async (fn, pred, ms = 4000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
      const openDx = async () => { await page.evaluate(() => window.__s2.openKey('gdx:0')); await page.waitForSelector('#wb .gdx-grid'); await page.waitForTimeout(150); };
      const view = () => page.evaluate(() => { const q = (s) => [...document.querySelectorAll(s)], g = window.__s2.g, wb = document.getElementById('wb'), pb = document.getElementById('panel-body');
        const cells = q('#wb .gdx-c'), L = g.gdxList(), on = Number(document.querySelector('#wb .gdx-g.on')?.dataset.g ?? -1), grid = document.querySelector('#wb .gdx-grid'), bar = document.querySelector('#wb .gdx-gs');
        return { title: document.getElementById('panel-title').textContent, sub: document.querySelector('#panel-body .subtabs button.on')?.textContent,
          strip: q('#panel-body .seg.wide button').map((x) => x.textContent + (x.classList.contains('on') ? '*' : '')).join('|'),
          gs: q('#wb .gdx-g').map((x) => x.textContent).join('|'), on, h3: q('#wb .card h3').map((x) => x.textContent),
          n: cells.length, unk: q('#wb .gdx-c.unk').length, done: q('#wb .gdx-c.done').map((x) => +x.dataset.id), near: q('#wb .gdx-c.near').map((x) => +x.dataset.id),
          cnt: cells.map((c) => c.querySelector('small').textContent), stars: cells.map((c) => c.querySelectorAll('.gdx-st i.on').length), starN: cells.map((c) => c.querySelectorAll('.gdx-st i').length), names: cells.map((c) => c.querySelector('b').textContent).join(),
          bars: cells.map((c) => c.querySelector('.mx-bar > i').style.width), alts: cells.map((c) => c.querySelector('img').alt),
          eng: on >= 0 ? L[on].cells.map((c) => [c.n, c.star, c.next]) : [], sum: g.gdxStarSum(), rowStars: on >= 0 ? L[on].stars : -1,
          over: wb.scrollWidth - wb.clientWidth, overG: grid ? grid.scrollWidth - grid.clientWidth : 99, overB: bar ? bar.scrollWidth - bar.clientWidth : 99, overP: pb.scrollWidth - pb.clientWidth,
          gmin: Math.min(...q('#wb .gdx-g').map((x) => Math.min(x.offsetWidth, x.offsetHeight))), cols: new Set(cells.map((c) => c.offsetLeft)).size, rowsN: new Set(cells.map((c) => c.offsetTop)).size,
          clip: cells.filter((c) => { const b = c.querySelector('b'), s = c.querySelector('small'); return b.scrollWidth > b.clientWidth + 1 || s.scrollWidth > c.clientWidth + 1 || c.querySelector('.gdx-st').offsetWidth > c.clientWidth; }).length,
          img: cells.filter((c) => { const im = c.querySelector('img'); return im.complete && im.naturalWidth > 0; }).length, note: document.querySelector('#wb .gdx-note')?.textContent || '', src: q('#wb .row, #wb .r').some((r) => /얻는 곳/.test(r.textContent)) }; });
      // 1) 새 무인 — 빈 도감
      await openDx();
      const v0 = await until(view, (v) => v.img === 10);
      ok(/지도/.test(v0.title) && v0.sub === '장비 도감' && v0.strip === '스테이지|두목 도감|요괴록|장비 도감*', `${tag} 지도 › 도감 › 장비 도감(셋째 묶음)`, JSON.stringify([v0.title, v0.sub, v0.strip]));
      ok(v0.gs === '범★0|양★0|정★0|진★0|보★0|신★0|천★0' && v0.on === 0 && v0.n === 10 && v0.unk === 10 && v0.cnt.every((t) => t === '0 / 1') && v0.stars.every((x) => x === 0) && v0.starN.every((x) => x === 5) && v0.names === '무기,모자,상의,하의,장갑,신발,망토,허리띠,목걸이,반지' && /별 0 \/ 350/.test(v0.h3[0]) && /범품 장비/.test(v0.h3[1]) && /아직 하나도 못 얻었어요/.test(v0.h3[1]), `${tag} 빈 도감 — 등급 일곱 · 열 칸(그림자 · 0 / 1 · 별 다섯 자리) · 별 0 / 350`, JSON.stringify([v0.gs, v0.on, v0.unk, v0.cnt[0], v0.h3]));
      ok(v0.over <= 1 && v0.overG <= 1 && v0.overB <= 1 && v0.overP <= 1 && v0.gmin >= 44 && v0.cols === 5 && v0.rowsN === 2 && v0.clip === 0 && v0.img === 10 && /1 · 20 · 60 · 150 · 400개째/.test(v0.note) && v0.src, `${tag} 넘침 없음 · 등급 단추 44px↑ · 다섯 칸 × 두 줄 · 글이 안 잘림 · 그림 열 장 · 설명 · 얻는 곳`, JSON.stringify({ over: [v0.over, v0.overG, v0.overB, v0.overP], gmin: v0.gmin, cols: v0.cols, rows: v0.rowsN, clip: v0.clip, img: v0.img }));
      // 2) 엔진으로 뽑기 10번 → 다시 그리면 얻은 수 · 별이 엔진과 같다
      await page.evaluate(() => { const g = window.__s2.g; g.pullGear(10); g.S.gacha.eliteQ = 0; }); await openDx();   // 정예가 나와 셋을 더 떨구면 수가 달라진다 — 이 시험에서는 안 나오게
      const v1 = await view(), same = (v) => v.cnt.every((t, i) => t === (v.eng[i][2] ? `${v.eng[i][0]} / ${v.eng[i][2]}` : `${v.eng[i][0]}개`)) && v.stars.every((x, i) => x === v.eng[i][1]);
      ok(v1.sum >= 3 && same(v1) && v1.unk === v1.eng.filter((c) => !c[0]).length && new RegExp(`별 ${v1.sum} / 350 · 보스 피해 \\+${(v1.sum / 10).toFixed(1).replace(/\.0$/, '')}% · 체력 \\+${(v1.sum / 10).toFixed(1).replace(/\.0$/, '')}%`).test(v1.h3[0]) && v1.h3[1].includes(`별 ${v1.rowStars} / 50`), `${tag} 뽑은 뒤 — 칸마다 얻은 수 · 별 = 엔진 · 머리에 별 합과 효과`, JSON.stringify([v1.sum, v1.cnt, v1.eng, v1.h3]));
      // 3) 등급 고르기
      await page.click('#wb .gdx-g[data-g="1"]'); await page.waitForTimeout(150);
      const v2 = await view();
      ok(v2.on === 1 && /양품 장비/.test(v2.h3[1]) && same(v2) && v2.names === v0.names && v2.cols === 5 && v2.over <= 1, `${tag} 등급 단추(양) → 그 등급 열 칸`, JSON.stringify([v2.on, v2.h3[1], v2.cnt]));
      // 4) 다 모은 칸 · 다음 별이 가장 가까운 칸 · 큰 수
      await page.evaluate(() => { const g = window.__s2.g, n = g.S.gdx.n; for (const k of Object.keys(n)) delete n[k]; n[0] = 400; n[10] = 59; n[20] = 4; n[30] = 123456; n[90] = 1; g.dirtyStats = true; }); await openDx(); await page.click('#wb .gdx-g[data-g="0"]'); await page.waitForTimeout(150);
      const v3 = await view();
      ok(v3.on === 0 && v3.done.join() === '0,30' && v3.cnt[0] === '400개' && v3.stars[0] === 5 && v3.cnt[1] === '59 / 60' && v3.stars[1] === 2 && v3.near.join() === '10' && /다음 별: 모자 1개 더/.test(v3.h3[1]) && v3.cnt[2] === '4 / 20' && v3.stars[2] === 1 && v3.bars[2] === '15.8%' && /^12만( 3,?456)?개$/.test(v3.cnt[3]) && v3.bars[0] === '100%' && v3.bars[1] === '97.5%' && v3.unk === 5 && v3.clip === 0 && v3.over <= 1 && v3.overG <= 1,
        `${tag} 다 모은 칸(초록 · 400개) · 다음 별이 가장 가까운 칸(모자 59 / 60) 테두리 · 큰 수도 안 넘침`, JSON.stringify([v3.done, v3.cnt, v3.stars, v3.near, v3.h3[1], v3.bars.slice(0, 3), v3.clip]));
      ok(v3.sum === 5 + 2 + 1 + 5 + 1 && /범★14/.test(v3.gs) && v3.alts[0] === '범품 무기' && /그림자/.test(v3.alts[4]), `${tag} 등급 단추의 별 수 = 그 등급 합 · 그림 설명(얻은 것 / 그림자)`, JSON.stringify([v3.sum, v3.gs, v3.alts[0], v3.alts[4]]));
      await page.screenshot({ path: path.join(OUT, `s2-gdx831-${VW}.png`) });
      // 5) 얻는 곳 → 뽑기 창 · 뽑기 결과에 「도감 ★ +n」 · 기록 한 줄
      await page.evaluate(() => { const r = [...document.querySelectorAll('#wb .row, #wb .r')].find((x) => /얻는 곳/.test(x.textContent)); r.querySelector('.btn').click(); }); await page.waitForSelector('#wb .gch');
      // 도감을 비우고 같은 자리에서 바로 누른다(뽑기는 누르는 그 자리에서 끝난다) → 이번 뽑기로 붙은 별만 센다
      const s1 = await page.evaluate(() => { const g = window.__s2.g, n = g.S.gdx.n; for (const k of Object.keys(n)) delete n[k]; g.dirtyStats = true; const sub = document.querySelector('#panel-body .subtabs button.on')?.textContent, tix = g.S.wallet['ticket:gear'] || 0;
        document.querySelector('#wb .gch-tile.main .btn').click(); g.S.gacha.eliteQ = 0; return { sub, tix, sum: g.gdxStarSum(), n: Object.values(n).reduce((a, b) => a + b, 0), gx: !!document.querySelector('.gx') }; });
      await page.waitForSelector('.gx'); await page.evaluate(() => { document.querySelector('.gx .skip').click(); }); await page.waitForTimeout(250);
      const s1b = await page.evaluate(() => { const c = document.querySelector('.gx .gxs .gxs-dx'), gx = document.querySelector('.gx').getBoundingClientRect(), cr = c?.getBoundingClientRect(); return { chip: c?.textContent || '', fit: !!cr && cr.left >= gx.left - 1 && cr.right <= gx.right + 1 && cr.top >= gx.top - 1 && cr.bottom <= gx.bottom + 1, chips: [...document.querySelectorAll('.gx .gxs span')].map((x) => x.textContent).join(' · ') }; });
      ok(s1.sub === '뽑기' && s1.tix >= 10 && s1.n === 10 && s1.sum >= 3 && s1b.chip === `도감 ★ +${s1.sum}` && s1b.fit, `${tag} 「뽑기로」 → 뽑기 창 · 10번 뽑으면 결과에 「도감 ★ +${s1.sum}」(화면 안)`, JSON.stringify([s1, s1b]));
      const lg = await until(() => page.evaluate(() => document.getElementById('loglines')?.textContent || ''), (t) => /장비 도감 별 \+/.test(t), 2500);
      ok(new RegExp(`장비 도감 별 \\+${s1.sum} — 모두 ${s1.sum}개`).test(lg), `${tag} 기록에 한 줄(장비 도감 별 +n — 모두 n개)`, lg.slice(0, 120));
      // 5-1) 창 안에서 뽑는 동안 뜨는 「전투력 ▲」 알림 — 한 줄 크기 · 결과의 글 · 칩 · 카드 · 단추를 안 가린다(v638~: top과 bottom이 함께 걸려 화면 위아래로 늘어졌다)
      await page.evaluate(() => { for (const o of document.querySelectorAll('.pwpop')) o.remove(); }); await page.waitForTimeout(600);
      await page.evaluate(() => { const g = window.__s2.g; for (let i = 0; i < 10; i++) for (let gr = 2; gr < 7; gr++) g.S.gdx.n[i * 10 + gr] = 400; g.dirtyStats = true; });
      const pp = await until(() => page.evaluate(() => { const p = document.querySelector('.pwpop'); if (!p || !document.querySelector('.gx')) return null; const r = p.getBoundingClientRect();
        const hit = [...document.querySelectorAll('.gx .gxt, .gx .gxs span, .gx .gc, .gx .gxb .btn')].filter((e) => { const q = e.getBoundingClientRect(); return q.width > 0 && r.left < q.right - 1 && r.right > q.left + 1 && r.top < q.bottom - 1 && r.bottom > q.top + 1; }).map((e) => e.className);
        const gx = document.querySelector('.gx').getBoundingClientRect();
        return { h: p.offsetHeight, w: p.offsetWidth, hit, up: p.classList.contains('up'), win: document.body.classList.contains('winopen'), fit: r.left >= gx.left - 1 && r.right <= gx.right + 1 && r.top >= gx.top - 1 && r.bottom <= gx.bottom + 1, tx: p.textContent }; }), (x) => !!x, 3000);
      ok(pp && pp.win && pp.up && pp.h >= 14 && pp.h <= 34 && pp.w <= 200 && !pp.hit.length && pp.fit, `${tag} 창 안에서 뽑는 동안의 「전투력 ▲」 알림 — 한 줄 크기(늘어지지 않음) · 결과 글 · 칩 · 카드 · 단추를 안 가림`, JSON.stringify(pp));
      await page.evaluate(() => { document.querySelector('.gx .skip').click(); }); await page.waitForTimeout(150);
      // 6) 별이 안 붙는 뽑기에는 칩이 없다(모든 칸을 다 모은 것으로 해 두고)
      await page.evaluate(() => { const g = window.__s2.g; for (let i = 0; i < 10; i++) for (let gr = 0; gr < 7; gr++) g.S.gdx.n[i * 10 + gr] = 1000; g.dirtyStats = true; document.querySelector('#wb .gch-tile.main .btn').click(); }); await page.waitForSelector('.gx'); await page.evaluate(() => { document.querySelector('.gx .skip').click(); }); await page.waitForTimeout(250);
      const s2 = await page.evaluate(() => ({ chip: !!document.querySelector('.gx .gxs .gxs-dx'), chips: document.querySelectorAll('.gx .gxs .gxs-c').length, sum: window.__s2.g.gdxStarSum() }));
      ok(!s2.chip && s2.chips >= 1 && s2.sum === 350, `${tag} 별이 안 붙은 뽑기에는 「도감 ★」 칩이 없다`, JSON.stringify(s2));
      await page.evaluate(() => { document.querySelector('.gx .skip').click(); }); await page.waitForTimeout(150);
      await openDx(); const v4 = await view();
      ok(v4.sum === 350 && /별 350 \/ 350 · 보스 피해 \+35% · 체력 \+35%/.test(v4.h3[0]) && /다 모음/.test(v4.h3[1]) && v4.done.length === 10 && v4.near.length === 0 && v4.clip === 0 && v4.over <= 1 && v4.overG <= 1 && v4.cnt.every((t) => /^1,?0\d\d개$/.test(t)), `${tag} 모두 모으면 별 350 / 350 · 보스 피해 · 체력 +35% · 글이 안 넘침`, JSON.stringify([v4.h3, v4.done.length, v4.clip, v4.over, v4.overG, v4.cnt[0]]));
      ok(!errs.length, `${tag} 콘솔 오류 없음`, errs.join(' | '));
      await ctx.close();
    }
  }
  // v832 뭉개지던 숫자 — 만 단위 아랫자리 · 전투력 끝자리까지 · 기다리는 동안 「다시 나아갈 전투력」 게이지 · 좁은 화면의 짧은 은자 · 긴 수가 안 잘림
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p832')) {
    console.log('— v832 뭉개지던 숫자 — 전투력을 끝자리까지 · 다시 나아갈 전투력');
    for (const [VW, VH, touch] of [[844, 390, false], [568, 320, false], [1280, 720, false], [390, 844, true]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: touch, isMobile: touch }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(700);
      const tag = `v832 ${VW}x${VH}${touch ? ' 돌린 화면' : ''}`, narrowWant = VW <= 720 && !touch;
      const until = async (fn, pred, ms = 4000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
      // 1) 숫자 틀
      const n = await page.evaluate(() => { const N = window.__s2.numT; return { u: [9999, 10000, 26935, 50000, 999999, 1000000, 1327717, 123456789, 307736700000, 5e12 + 3e8, 2e16 + 5e12].map((x) => N.unit(x)).join('|'), p: [9999, 26935, 1355000, 99999999, 123456789].map((x) => N.pwN(x)).join('|'),
        s: [26935, 999999, 123456789].map((x) => N.unitS(x)).join('|'), t: [9999, 87654, 1327717, 123456789, 30773670000, 5e12].map((x) => N.unitT(x)).join('|'), narrow: N.narrow() }; });
      ok(n.u === '9999|1만|2만 6935|5만|99만 9999|100만|132만|1억 2345만|3077억 3670만|5조 3억|2경 5조', `${tag} 큰 수 — 100만 아래는 만 단위 아랫자리까지(2만 6935) · 딱 떨어지면 그대로(5만) · 그 위는 두 단위`, n.u);
      ok(n.p === '9999|2만 6935|135만 5000|9999만 9999|1억 2345만' && n.s === '2만|99만|1억 2345만' && n.t === '9999|8만|132만|1.2억|307억|5조', `${tag} 전투력은 1억 아래 끝자리까지 · 짧은 틀(옛 모양) · 한 단위 틀(1.2억)`, JSON.stringify([n.p, n.s, n.t]));
      ok(n.narrow === narrowWant, `${tag} 좁은 화면 여부(폭 720 이하)`, String(n.narrow));
      // 2) 첫 화면 — 전투력 · 은자
      const hud = () => page.evaluate(() => { const $ = (i) => document.getElementById(i), rc = (e) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom]; }, hit = (a, b) => a[0] < b[2] - 0.5 && b[0] < a[2] - 0.5 && a[1] < b[3] - 0.5 && b[1] < a[3] - 0.5;
        const tr = (e) => { const g = document.createRange(); g.selectNodeContents(e); return rc(g); }, sp = $('sp'), st = $('sp-txt');
        const pills = [...document.querySelectorAll('#tl .cur-pill')].map(rc), spr = rc(sp), str = tr(st), fill = $('sp-fill');
        return { pw: $('pw').textContent, gold: $('g-gold').textContent, tix: $('g-tix').textContent, sp: st.textContent, wait: sp.classList.contains('wait'), fill: parseFloat(fill.style.width) || 0, fillBg: getComputedStyle(fill).backgroundImage,
          pillHit: pills.some((p) => hit(p, spr)), pwHit: hit(tr($('pw')), tr($('chap-row'))), spClip: str[0] < spr[0] - 1 || str[2] > spr[2] + 1, pv: window.__s2.pvT().sp }; });
      await page.evaluate(() => { const g = window.__s2.g, W = g.S.wallet; g.power = (m) => (m === 'pvp' ? 5877 : 26935); W.gold = 876543; W['ticket:gear'] = 36; });
      const h1 = await until(hud, (v) => v.pw === '2만 6935' && /^87만/.test(v.gold) && v.tix === '36');
      ok(h1.pw === '2만 6935' && (narrowWant ? h1.gold === '87만' : /^87만 6[5-9]\d\d$/.test(h1.gold)) && !h1.pillHit && !h1.pwHit, `${tag} 첫 화면 전투력 「2만 6935」(전: 2만) · 은자 「${narrowWant ? '87만' : '87만 6543'}」 · 은자 · 뽑기권 칸이 가운데 줄과 안 겹침`, JSON.stringify(h1));
      await page.evaluate(() => { window.__s2.g.S.wallet.gold = 123456789; });
      const h2 = await until(hud, (v) => /억/.test(v.gold));
      ok(h2.gold === (narrowWant ? '1.2억' : '1억 2345만') && !h2.pillHit, `${tag} 은자 1억 2345만 — ${narrowWant ? '좁은 화면은 「1.2억」' : '그대로'} · 가운데 줄과 안 겹침`, JSON.stringify([h2.gold, h2.pillHit]));
      // 3) 자동 도전을 기다리는 동안 — 가운데 줄이 「다시 나아갈 전투력」 게이지
      await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); T.auto = true; T.kills = 20; T.failIdx = T.idx; T.failLv = 999; T.failPw = 26935; });
      const w1 = await until(hud, (v) => v.wait);
      ok(w1.wait && w1.sp === (narrowWant ? '전투력 1347 남음' : 'Stage 1/10 · 도전까지 전투력 1347') && w1.fill === 0 && !w1.spClip && /92, ?196, ?242/.test(w1.fillBg), `${tag} 기다리는 중 — 「${narrowWant ? '전투력 1347 남음' : '도전까지 전투력 1347'}」 · 게이지 0%(파랑) · 글이 줄 안`, JSON.stringify(w1));
      await page.evaluate(() => { window.__s2.g.stage().failPw = 26150; });   // 다시 나아갈 전투력 27,458 — 지금 26,935는 그 사이의 60%
      const w2 = await until(hud, (v) => v.wait && v.fill > 1);
      ok(w2.wait && w2.sp === (narrowWant ? '전투력 523 남음' : 'Stage 1/10 · 도전까지 전투력 523') && Math.abs(w2.fill - 60) < 0.5 && !w2.spClip && Math.abs(w2.pv - 60) <= 1, `${tag} 진 때보다 강해진 만큼 게이지가 찬다(60%) · 창 머리의 작은 줄도 같은 값`, JSON.stringify([w2.sp, w2.fill, w2.pv]));
      await page.screenshot({ path: path.join(OUT, `s2-num832-${VW}.png`) });
      // 지도 창의 「두목 자동 도전」 줄 — 다시 나아갈 전투력을 끝자리까지
      await page.evaluate(() => window.__s2.openKey('content:3')); await page.waitForSelector('#wb .row'); await page.waitForTimeout(200);
      const mp = await page.evaluate(() => { const d = [...document.querySelectorAll('#wb .row')].find((r) => /두목 자동 도전/.test(r.textContent)), q = d?.querySelector('.desc'); return { t: q?.textContent || '', fit: !!q && q.scrollWidth <= q.clientWidth + 1 }; });
      ok(/전투력 2만 7458/.test(mp.t) && mp.fit, `${tag} 지도 › 「두목 자동 도전」 줄에 다시 나아갈 전투력 「2만 7458」`, JSON.stringify(mp));
      await page.evaluate(() => { window.__s2.g.stage().failIdx = -1; document.getElementById('panel-close')?.click(); });
      const w3 = await until(hud, (v) => !v.wait);
      ok(!w3.wait && !/도전까지|남음/.test(w3.sp), `${tag} 기다림이 풀리면 줄이 원래대로`, JSON.stringify([w3.wait, w3.sp]));
      // 4) 긴 수가 「…」으로 잘리지 않는다 — 캐릭터(큰 전투력 한 줄) · 강화 재료 · 기록 · 뽑기 값
      const fit = (sel) => page.evaluate((sel) => [...document.querySelectorAll(sel)].map((e) => ({ t: e.textContent, fs: parseFloat(getComputedStyle(e).fontSize), over: e.scrollWidth - e.clientWidth, h: e.offsetHeight, w: e.clientWidth })), sel);
      await page.evaluate(() => { const g = window.__s2.g, W = g.S.wallet; g.power = (m) => (m === 'pvp' ? 5877 : 98765432); W.gold = 876543; W['item:stone'] = 999999; W['ticket:gear'] = 0; g.dirtyStats = true; });
      await page.evaluate(() => window.__s2.openKey('hero:0')); await page.waitForSelector('#wb .st-pw'); await page.waitForTimeout(250);
      const f1 = await fit('#wb .st-pw > b, #wb .st-pw > small, #wb .st-split b');
      ok(f1.length === 4 && f1[0].t === '9876만 5432' && f1[0].over <= 0 && f1[0].fs >= 16 && f1[0].h <= f1[0].fs * 1.35 && f1[1].over <= 0 && f1[2].t === '9876만' && f1[3].t === '5877', `${tag} 캐릭터 창 — 큰 전투력 「9876만 5432」가 한 줄로 다 보임(글자 ${f1[0]?.fs}px) · 아래 직업 줄도 · 옆 칸은 짧게`, JSON.stringify(f1));
      await page.evaluate(() => window.__s2.openKey('gear:2')); await page.waitForSelector('#wb .en-mat'); await page.waitForTimeout(250);
      const f2 = await fit('#wb .en-mat > b');
      ok(f2.length === 4 && f2[0].t === '87만 6543' && f2[1].t === '99만 9999개' && f2.every((x) => x.over <= 0 && x.fs >= 12), `${tag} 강화 창 재료 칸 — 「87만 6543」 · 「99만 9999개」가 안 잘림(글자 ${f2.map((x) => x.fs).join(' · ')}px)`, JSON.stringify(f2));
      await page.evaluate(() => window.__s2.openKey('gear:1')); await page.waitForSelector('#wb .gch-tile'); await page.waitForTimeout(250);
      const f3 = await fit('#wb .gch-tile .desc');
      ok(f3.length === 3 && f3.every((x) => /^은자 /.test(x.t) && x.over <= 0 && x.h <= 20 && x.fs >= 8.5), `${tag} 뽑기 값이 한 줄(꺾이지 않음)`, JSON.stringify(f3));
      await page.evaluate(() => window.__s2.openKey('rec:0')); await page.waitForSelector('#wb .rc-t'); await page.waitForTimeout(250);
      const f4 = await fit('#wb .rc-t > b');
      ok(f4.length >= 10 && f4.some((x) => x.t === '9876만 5432') && f4.every((x) => x.over <= 0), `${tag} 기록 칸 — 긴 전투력도 안 잘림`, JSON.stringify(f4.filter((x) => x.over > 0 || x.fs < 18)));
      const ov = await page.evaluate(() => { const wb = document.getElementById('wb'), pb = document.getElementById('panel-body'); return [wb.scrollWidth - wb.clientWidth, pb.scrollWidth - pb.clientWidth]; });
      // 5) 길잡이 28번(수집 30가지)의 「가기」 — 잇는 임무가 켜져 있어도 수집 창으로(v827~: 잇는 임무 쪽으로 새어 뽑기 창이 열리거나 두목 도전이 시작됐다)
      await page.evaluate(async () => { const g = window.__s2.g, { GUIDE } = await import(new URL('js/s2/tables/missions.js', location.href).href); delete g.power; g.dirtyStats = true;
        if (g.bossFight) g.endChallenge(false); const T = g.stage(); T.auto = false; T.kills = 20; T.failIdx = -1; g.S.hero.lv = 60; const i = GUIDE.findIndex((q) => q.id === 'g28');
        GUIDE.forEach((q, k) => { g.S.q.guide[q.id] = { p: k < i ? q.need : 0, done: k < i, got: k < i }; }); delete g.S.q.loop; g.S.wallet['ticket:gear'] = 0; g.achSync(); Object.assign(g.S.q.loop, { id: 'stage', p: 0, done: false }); });
      await page.evaluate(() => window.__s2.openKey('mission:0')); await page.waitForSelector('#wb .quest-row.now .btn');
      const gq = await page.evaluate(() => { const g = window.__s2.g, r = [...document.querySelectorAll('#wb .quest-row')].find((x) => /^28\./.test(x.querySelector('.name')?.textContent || '')), b = [...(r?.querySelectorAll('.btn') || [])].find((x) => x.textContent === '가기'), lp = g.loopState(), can = g.canChallenge(); if (b) b.click();
        return { row: r?.querySelector('.name')?.textContent || '', now: !!r?.classList.contains('now'), btn: !!b, on: lp.on, id: lp.id, can, boss: !!g.bossFight }; });
      await page.waitForTimeout(300);
      const gq2 = await page.evaluate(() => ({ title: document.getElementById('panel-title').textContent, sub: document.querySelector('#panel-body .subtabs button.on')?.textContent || '', boss: !!window.__s2.g.bossFight }));
      ok(gq.btn && gq.now && /^28\./.test(gq.row) && gq.on && gq.id === 'stage' && gq.can && !gq.boss && !gq2.boss && /동료/.test(gq2.title) && gq2.sub === '병기', `${tag} 길잡이 28번 「가기」 → 수집 창(동료 › 병기) · 잇는 임무(칸 두목)로 새지 않음`, JSON.stringify([gq, gq2]));
      ok(ov[0] <= 1 && ov[1] <= 1 && !errs.length, `${tag} 넘침 없음 · 콘솔 오류 없음`, JSON.stringify([ov, errs]));
      await ctx.close();
    }
  }
  // v833 절전을 깨우는 누름이 아래 단추 · 창 바깥을 누르지 않는다 · 익명 기록 안내는 절전 중엔 안 뜬다 · 알림은 셋까지 · 서열 「최고 칸」 · 세워 든 화면의 업적 알림
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p833')) {
    console.log('— v833 절전을 깨우는 손가락이 아래 것을 누르지 않는다');
    for (const [VW, VH, touch, rot] of [[844, 390, true, false], [568, 320, true, false], [390, 844, true, true], [1280, 720, false, false]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: touch, isMobile: rot }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2stat = true; });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      const tag = `v833 ${VW}x${VH}${rot ? ' 돌린 화면' : ''}${touch ? ' 손가락' : ' 마우스'}`;
      await page.evaluate(() => { const S = window.__s2, net = S.net, g = S.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; Object.defineProperty(net, 'online', { get: () => true, configurable: true }); net.uid = 'me'; net.status = 'online';
        window.__sent = []; net.statPush = async (rid, d) => { window.__sent.push({ rid, d }); return true; }; net.statDel = async () => true; net.pushProfile = async () => true; net.wbTotal = async () => ({}); net.guildGet = async () => null; });
      for (let i = 0; i < 6; i++) { const had = await page.evaluate(() => { const e = document.querySelector('.co-skip'); if (e && e.offsetHeight) { e.click(); return 1; } return 0; }); if (!had) break; await page.waitForTimeout(250); }   // 첫 판 길 안내는 넘긴다
      const press = async (x, y) => { if (touch) await page.touchscreen.tap(x, y); else await page.mouse.click(x, y); };
      const st = () => page.evaluate(() => ({ saver: window.__s2.saverOn(), dom: !!document.getElementById('saver'), win: document.getElementById('panel').classList.contains('open'), modal: !document.getElementById('modal').classList.contains('hidden'), h: document.querySelector('#modal h2')?.textContent || '', ok: window.__s2.statT.st().ok, auto: window.__s2.g.S.auto !== false, eat: window.__s2.wakeT() }));
      const nav = () => page.evaluate(() => { const e = [...document.querySelectorAll('button')].find((x) => x.offsetHeight && x.textContent.trim() === '캐릭터'); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; });
      const sleepOn = async () => { await page.evaluate(() => window.__s2.saverStart()); await page.waitForTimeout(250); };
      const shut = () => page.evaluate(() => { document.getElementById('panel-close')?.click(); const m = document.getElementById('modal'); if (!m.classList.contains('hidden')) m.classList.add('hidden'); });
      // 1) 첫 화면 — 절전 → 「캐릭터」 단추 자리를 누른다: 깨어나기만 하고 창은 안 열린다. 다시 누르면 열린다
      const nb = await nav(); await sleepOn(); const a0 = await st(); await press(nb[0], nb[1]); await page.waitForTimeout(700); const a1 = await st();
      await press(nb[0], nb[1]); await page.waitForTimeout(450); const a2 = await st(); await shut(); await page.waitForTimeout(200);
      ok(a0.saver && a0.dom && !a1.saver && !a1.dom && !a1.win && a1.eat === 0 && a2.win, `${tag} 절전을 깨운 누름은 아래 「캐릭터」 단추를 누르지 않는다(전: 손가락이면 창이 열림) · 다음 누름은 그대로 듣는다`, JSON.stringify([a0, a1, a2]));
      // 2) 자판 — 깨운 글쇠는 거기서 끝(숫자 = 창 열기 · Delete = 자동 끄기 · Esc = 창 닫기)
      await sleepOn(); await page.keyboard.press('1'); await page.waitForTimeout(300); const k1 = await st(); await page.keyboard.press('1'); await page.waitForTimeout(350); const k2 = await st(); await shut(); await page.waitForTimeout(150);
      await sleepOn(); await page.keyboard.press('Delete'); await page.waitForTimeout(300); const k3 = await st();
      ok(!k1.saver && !k1.win && k2.win && !k3.saver && k3.auto === a0.auto, `${tag} 깨운 글쇠(숫자 · Delete)는 창을 열거나 자동을 끄지 않는다 · 다음 글쇠는 듣는다`, JSON.stringify([k1, k2, k3]));
      // 3) 절전 아래에 떠 있는 창 — 깨운 누름이 창 바깥에 닿아도 닫히지 않는다 · 다음 바깥 누름은 닫는다
      await sleepOn(); await page.evaluate(() => document.querySelector('#tl .cur-pill[data-gqmat="gold"]').click()); await page.waitForTimeout(350); const m0 = await st();
      await press(4, 4); await page.waitForTimeout(700); const m1 = await st();
      await sleepOn(); const m1b = await st();   // 절전에 들어가면 열린 창은 닫는다(전부터)
      await page.evaluate(() => document.querySelector('#tl .cur-pill[data-gqmat="gold"]').click()); await page.waitForTimeout(300); await page.keyboard.press('Escape'); await page.waitForTimeout(350); const m2 = await st();
      await press(4, 4); await page.waitForTimeout(450); const m3 = await st();
      ok(m0.saver && m0.modal && !m1.saver && m1.modal && !m1b.modal && !m2.saver && m2.modal && !m3.modal, `${tag} 절전 아래의 창 — 깨운 누름 · Esc로는 안 닫힌다(전: 바깥 누름 = 닫힘) · 다음 바깥 누름은 닫는다`, JSON.stringify([m0, m1, m1b, m2, m3]));
      // 4) 익명 기록 안내 — 절전 중엔 띄우지 않는다. 깨어난 뒤에 뜨고, 뜬 것을 본 뒤의 바깥 누름이 「알겠어요」
      await page.evaluate(async () => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g; g.addExp(cumExp(5) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); }); await page.waitForTimeout(300);
      for (let i = 0; i < 6; i++) { const busy = await page.evaluate(() => { const m = document.getElementById('modal'); if (!m.classList.contains('hidden')) m.classList.add('hidden'); document.getElementById('res').className = ''; const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); return !!document.querySelector('#feat') || document.getElementById('res').classList.contains('open'); }); if (!busy) break; await page.waitForTimeout(700); await page.evaluate(() => document.querySelector('#feat')?.remove()); }
      const tick = async () => { await page.evaluate(() => window.__s2.statT.tick(false)); await page.waitForFunction(() => !window.__s2.statT.busy()); await page.waitForTimeout(200); return st(); };
      await sleepOn(); const s0 = await tick();
      await press(4, 4); await page.waitForTimeout(700); const s1 = await st(), s2 = await tick(); await page.waitForTimeout(450);   // 뜨자마자(0.3초) 누른 것은 잘못 누름으로 넘긴다(v594)
      await press(4, 4); await page.waitForTimeout(450); const s3 = await st();
      ok(s0.saver && !s0.modal && s0.ok === 0 && !s1.saver && s1.ok === 0 && s2.modal && /익명 플레이 기록/.test(s2.h) && s2.ok === 0 && !s3.modal && s3.ok === 1, `${tag} 익명 기록 안내 — 절전 중엔 안 뜬다(전: 검은 화면 밑에 떠서 깨우는 손가락에 「알겠어요」) · 깨어난 뒤 뜨고 본 뒤에 닫아야 본 것`, JSON.stringify([s0, s1, s2, s3]));
      // 5) 알림은 셋까지 — 여섯을 잇달아 띄워도 화면 안에 셋(가장 새 것들)
      const toasts = () => page.evaluate(() => { const T = ['우편 보상을 받았어요 — 은자 +87만 6543 · 뽑기권 3장', '임무 보상 — 강화석 120개 · 은자 +12만 3400', '출석 보상을 받았어요', '소탕 — 폭염동 클리어 · 은자 +1억 2345만', '하루 상자를 열었어요 — 뽑기권 5장', '업적 보상 — 칭호 「천 번의 승부」']; document.getElementById('toast').innerHTML = ''; for (const t of T) window.__s2.toast(t);
        const L = [...document.querySelectorAll('#toast .toast')], W = innerWidth, H = innerHeight; return { n: L.length, last: L.at(-1)?.textContent === T[5], first: L[0]?.textContent === T[3], inside: L.every((e) => { const r = e.getBoundingClientRect(); return r.left >= -1 && r.top >= -1 && r.right <= W + 1 && r.bottom <= H + 1; }) }; });
      const t0 = await toasts(); await page.evaluate(() => window.__s2.openKey('mail:0')); await page.waitForTimeout(300); const t1 = await toasts(); await page.evaluate(() => { document.getElementById('toast').innerHTML = ''; }); await shut(); await page.waitForTimeout(150);
      ok(t0.n === 3 && t0.last && t0.first && t0.inside && t1.n === 3 && t1.inside, `${tag} 알림 여섯을 잇달아 — 화면 안에 셋(새 것부터 남는다 · 전: 작은 화면은 넷째부터 화면 밖)`, JSON.stringify([t0, t1]));
      // 6) 업적 알림 — 창을 연 채 긴 이름도 알림 안에(세워 든 화면에서 150px 한도가 풀렸었다)
      const ach = () => page.evaluate(() => { const d = document.createElement('div'); d.className = 'achpop'; d.style.animation = 'none'; d.innerHTML = '<i>🏆</i><div><small>업적 달성!</small><b>병기 · 동료 · 영물 뽑기 100번</b><span>임무 → 업적에서 받기</span></div>'; document.body.append(d);
        const bb = d.querySelector('b'), r = d.getBoundingClientRect(), q = bb.getBoundingClientRect(), o = { bw: bb.offsetWidth, mw: getComputedStyle(bb).maxWidth, inside: q.left >= r.left - 1 && q.top >= r.top - 1 && q.right <= r.right + 1 && q.bottom <= r.bottom + 1, clip: bb.scrollWidth > bb.clientWidth }; d.remove(); return o; });
      const c0 = await ach(); await page.evaluate(() => window.__s2.openKey('hero:0')); await page.waitForTimeout(300); const c1 = await ach(); await shut(); await page.waitForTimeout(150);
      ok(c0.inside && c1.inside && c1.bw <= 150 && c1.mw === '150px', `${tag} 업적 알림 — 창을 연 채 긴 이름은 150px에서 「…」(알림 밖으로 안 나감)`, JSON.stringify([c0, c1]));
      // 7) 서열 — 내 문서에 그 칸이 없으면 등수 밖으로(던지지 않는다)
      if (VW === 844) {
        const rk = await page.evaluate(async () => { const net = window.__s2.net, keep = [net.fs, net.db, net.uid], calls = [];
          net.fs = { collection: (...a) => ({ col: a.slice(1).join('/') }), orderBy: (f) => ({ ob: f }), limit: (n) => ({ lim: n }), where: (f, op, v) => { calls.push(v === undefined ? 'undefined' : v); if (v === undefined) throw new Error('Unsupported field value: undefined'); return { w: f }; }, query: (c, ...q) => ({ c, q }),
            getDocs: async () => ({ docs: [{ id: 'a', data: () => ({ name: '가', stage: 120 }) }, { id: 'b', data: () => ({ name: '나', stage: 80 }) }] }), doc: (c, id) => ({ c, id }), getDoc: async () => ({ exists: () => !!window.__mine, data: () => window.__mine }), getCountFromServer: async () => ({ data: () => ({ count: 7 }) }) };
          net.db = {}; net.uid = 'me'; const out = {}, run = (m) => { window.__mine = m; return net.top('stage', 'w', 50).then((x) => ({ me: x.me, mine: x.mine, n: x.rows.length }), (e) => ({ err: String(e.message || e) })); };
          try { out.miss = await run({ name: '나', power: 5, lv: 5 }); out.has = await run({ name: '나', power: 5, lv: 5, stage: 33 }); out.zero = await run({ name: '나', stage: 0 }); out.none = await run(null); } finally { [net.fs, net.db, net.uid] = keep; }
          return { out, calls }; });
        ok(rk.out.miss.me === 0 && rk.out.miss.mine === null && rk.out.miss.n === 2 && rk.out.has.me === 8 && rk.out.has.mine === 33 && rk.out.zero.me === 8 && rk.out.zero.mine === 0 && rk.out.none.me === 0 && !rk.calls.includes('undefined'), `${tag} 서열 「최고 칸」 — 내 문서에 칸이 없으면 등수 밖(전: 판 전체가 「불러오지 못했어요」) · 있으면 전처럼 · 0도 값`, JSON.stringify(rk));
      }
      ok(errs.length === 0, `${tag} 오류 없음`, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
  }
  // v834 느린 기기면 그래픽 「낮음」을 한 번 권한다 · 글자 크기 고정
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p834')) {
    console.log('— v834 느린 기기면 그래픽 「낮음」을 한 번 권한다');
    for (const [VW, VH, rot] of [[844, 390, false], [568, 320, false], [390, 844, true]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true, isMobile: rot, deviceScaleFactor: 2 }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      const tag = `v834 ${VW}x${VH}${rot ? ' 돌린 화면' : ''}`;
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; });
      for (let i = 0; i < 6; i++) { const had = await page.evaluate(() => { const e = document.querySelector('.co-skip'); if (e && e.offsetHeight) { e.click(); return 1; } return 0; }); if (!had) break; await page.waitForTimeout(250); }
      const st = () => page.evaluate(() => { const cv = document.getElementById('cv'); let o = {}; try { o = JSON.parse(localStorage.getItem('ifu.s2.opt') || '{}'); } catch { /* 없음 */ }
        return { ...window.__s2.slowT.st(), gfx: window.__s2.opt.gfx, saved: o.gfx || '', modal: !document.getElementById('modal').classList.contains('hidden'), h: document.querySelector('#modal h2')?.textContent || '', btns: [...document.querySelectorAll('#modal .btn-row .btn')].map((x) => x.textContent + (x.classList.contains('primary') ? '*' : '')).join('|'), key: localStorage.getItem('ifu.s2.slow'), low: document.documentElement.classList.contains('hb-low'), px: +(cv.width / Math.max(1, cv.clientWidth)).toFixed(2) }; });
      const feed = (ms, sec) => page.evaluate(([a, c]) => window.__s2.slowT.feed(a, c), [ms, sec]);
      const reset = () => page.evaluate(() => window.__s2.slowT.reset());
      const press = (re) => page.evaluate((src) => { const x = [...document.querySelectorAll('#modal .btn-row .btn')].find((y) => new RegExp(src).test(y.textContent)); x.click(); }, re);
      // 1) 빠른 기기 · 초당 30장으로 묶인 기기(저전력 모드) · 한 번만 느렸던 기기는 묻지 않는다
      await reset(); await feed(16.7, 65); const a1 = await st();
      await reset(); await feed(33.4, 65); const a2 = await st();
      await reset(); await feed(50, 21); const a3 = await st(); await feed(16.7, 21); const a4 = await st();
      ok(!a1.modal && !a1.asked && a1.bad === 0 && !a2.modal && a2.bad === 0 && a3.bad === 1 && !a3.modal && a4.bad === 0 && !a4.modal && a4.key === null, `${tag} 초당 60장 · 30장(저전력 모드) · 20초만 느렸던 기기는 묻지 않는다`, JSON.stringify([a1, a2, a3, a4]));
      // 2) 초당 12장이 40초 넘게 — 창을 보는 중이면 기다렸다가, 닫은 뒤 한가할 때 묻는다
      await reset(); await page.evaluate(() => window.__s2.openKey('hero:0')); await page.waitForTimeout(250); await feed(80, 46); const b1 = await st();
      await page.evaluate(() => document.getElementById('panel-close').click()); await page.waitForTimeout(250); await feed(80, 4); await page.waitForTimeout(150); const b2 = await st();
      ok(b1.bad >= 2 && !b1.modal && !b1.asked && b1.key === null && b2.modal && b2.h === '화면이 느려 보여요' && b2.asked && b2.key === '1' && b2.gfx === 'high' && b2.btns === '그대로 두기|낮음으로 바꾸기*' && b2.px > 1.9, `${tag} 초당 12장이 40초 넘게 — 창을 보는 동안은 기다리고, 닫으면 「낮음」을 권한다(권하는 쪽이 강조 단추)`, JSON.stringify([b1, b2]));
      // 3) 「낮음으로 바꾸기」 → 바로 바뀌고 저장된다(화면 점 2배 → 1배) · 다시 묻지 않는다(되돌려도 · 새로 열어도)
      await press('낮음으로'); await page.waitForTimeout(400); const c1 = await st();
      await feed(80, 46); const c2 = await st();
      await page.evaluate(() => { window.__s2.opt.gfx = 'high'; }); await feed(80, 46); await page.waitForTimeout(150); const c3 = await st();
      ok(!c1.modal && c1.gfx === 'low' && c1.saved === 'low' && c1.low && c1.px < 1.1 && !c2.modal && !c3.modal && c3.asked, `${tag} 「낮음으로 바꾸기」 — 바로 바뀌고 저장(화면 점 ${b2.px}배 → ${c1.px}배) · 그 뒤엔 다시 묻지 않는다`, JSON.stringify([c1, c2, c3]));
      if (VW === 844) {
        await page.evaluate(() => { localStorage.setItem('ifu.s2.save', window.__s2.g.save()); localStorage.setItem('ifu.s2.save.at', String(Date.now())); }); await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => window.__s2 && window.__s2.g); await page.waitForTimeout(600);
        await page.evaluate(() => { const m = document.getElementById('modal'); if (!m.classList.contains('hidden')) m.classList.add('hidden'); window.__s2.opt.gfx = 'high'; const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; });
        const r0 = await st(); await feed(80, 50); await page.waitForTimeout(150); const r1 = await st();
        ok(r0.asked && r0.key === '1' && !r1.modal, `${tag} 새로 열어도 다시 묻지 않는다(기기에 한 번)`, JSON.stringify([r0, r1]));
        // 4) 「그대로 두기」 — 높음 그대로 · 다시 묻지 않는다
        await page.evaluate(() => { localStorage.removeItem('ifu.s2.slow'); }); await reset(); await feed(80, 46); await page.waitForTimeout(150); const d1 = await st();
        await press('그대로'); await page.waitForTimeout(300); const d2 = await st(); await feed(80, 46); await page.waitForTimeout(150); const d3 = await st();
        ok(d1.modal && d1.h === '화면이 느려 보여요' && !d2.modal && d2.gfx === 'high' && d2.key === '1' && !d3.modal, `${tag} 「그대로 두기」 — 높음 그대로 · 다시 묻지 않는다`, JSON.stringify([d1, d2, d3]));
        // 5) 절전 중 · 두목전 중에는 세지도 묻지도 않는다
        await page.evaluate(() => { localStorage.removeItem('ifu.s2.slow'); }); await reset(); await page.evaluate(() => window.__s2.saverStart()); await page.waitForTimeout(200); await feed(80, 46); const e1 = await st();
        await page.evaluate(() => window.__s2.saverOff()); await page.waitForTimeout(200);
        ok(e1.bad === 0 && e1.n === 0 && !e1.asked, `${tag} 절전 중(일부러 초당 4장)은 세지 않는다`, JSON.stringify(e1));
      }
      // 6) 글자 크기 고정 — 브라우저가 긴 글만 골라 키우지 않게
      const ts = await page.evaluate(() => { const c = getComputedStyle(document.documentElement); return [c.textSizeAdjust, c.webkitTextSizeAdjust].filter(Boolean); });
      ok(ts.length > 0 && ts.every((v) => v === '100%'), `${tag} 글자 크기 고정(text-size-adjust 100%)`, JSON.stringify(ts));
      ok(errs.length === 0, `${tag} 오류 없음`, errs.slice(0, 3).join(' | '));
      await ctx.close();
    }
  }
  // v834 (2) 요약은 돌아옴 카드 뒤에 · 절전 위 단추 · 깨운 글쇠 · 긴 수 · 글 다듬기 — 검토(v832 · v833)에서 나와 화면에서 확인한 것
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p834')) {
    console.log('— v834 요약은 돌아옴 카드 안에(v839) · 절전 위 단추 · 깨운 글쇠 · 긴 수');
    const boot834 = async (VW, VH, o = {}) => { const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: !o.mouse }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); if (o.init) await ctx.addInitScript(o.init);
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      for (let i = 0; i < 6; i++) { const had = await page.evaluate(() => { const e = document.querySelector('.co-skip'); if (e && e.offsetHeight) { e.click(); return 1; } return 0; }); if (!had) break; await page.waitForTimeout(250); }
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; });
      return { ctx, page, errs }; };
    // 1) 어제 못 본 요약이 저장에 남은 채 두 시간 뒤 켠다 — v839 「돌아오셨군요」 카드 속 한 줄로 · 요약 창은 따로 뜨지 않는다
    { const { ctx, page, errs } = await boot834(844, 390, { init: () => { window.__s2sum = true; } });
      await page.evaluate(() => { const g = window.__s2.g, S = g.S, d = S.daySnap.day; S.daySnap = { ...S.daySnap, day: d - 1, lv: 2, pw: 200, kills: 20, top: 2 }; S.steps = [{ ...S.daySnap }]; S.daySum = { from: { day: d - 2, lv: 1, pw: 100, kills: 10, top: 1 }, to: { day: d - 1, lv: 2, pw: 200, kills: 20, top: 2 } };
        window.__s2.sleepTest(2 * 3600000); localStorage.setItem('ifu.s2.save', g.save()); localStorage.setItem('ifu.s2.save.at', String(Date.now() - 2 * 3600000)); });
      await page.reload({ waitUntil: 'domcontentloaded' }); const t0 = Date.now(), seq = []; let cur = '', since = Date.now(), line = '';
      while (Date.now() - t0 < 16000 && !(seq.length && !cur && Date.now() - since > 3600)) { await page.waitForTimeout(100); line ||= await page.evaluate(() => document.querySelector('#modal:not(.hidden) .ln-sum')?.textContent || '').catch(() => '');
        const s = await page.evaluate(() => { const m = document.getElementById('modal'); return !m || m.classList.contains('hidden') ? '' : (m.querySelector('h2')?.textContent || '?'); }).catch(() => '');
        if (s !== cur) { if (s) seq.push(s); cur = s; since = Date.now(); }
        else if (s && Date.now() - since > 700) { await page.evaluate(() => { const m = document.getElementById('modal'), x = [...m.querySelectorAll('button')].filter((y) => y.offsetHeight).find((y) => /받기|확인|나중에|알겠|닫기/.test(y.textContent)); if (x) x.click(); }); since = Date.now() + 400; } }
      ok(seq.join() === '돌아오셨군요' && /^어제보다/.test(line) && !errs.length, 'v839 이튿날 켜면 — 저절로 뜨는 창은 「돌아오셨군요」 하나 · 어제보다 한 줄도 그 안에(전엔 출석 · 요약 창이 이어 떴다)', JSON.stringify([seq, line, errs]));
      await ctx.close(); }
    // 2) 절전 위에 그려진 띠(앱 속 브라우저 안내 · z 400)의 단추는 한 번에 눌린다 · 단추가 아닌 곳은 깨우기만
    { const { ctx, page, errs } = await boot834(844, 390);
      const sleepOn = async () => { await page.evaluate(() => window.__s2.saverStart()); await page.waitForTimeout(250); };
      await page.evaluate(() => { const d = document.createElement('div'); d.className = 'inapp'; d.id = 't834'; d.innerHTML = '<span>시험 띠 — 절전 위에 보인다</span>'; const x = document.createElement('button'); x.className = 'btn'; x.textContent = '닫기'; x.onclick = () => { window.__t834 = (window.__t834 || 0) + 1; }; d.append(x); document.body.append(d); });
      await sleepOn(); const bx = await page.evaluate(() => { const r = document.querySelector('#t834 button').getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2; return { x, y, top: !!document.elementFromPoint(x, y)?.closest('#t834'), saver: !!document.getElementById('saver') }; });
      await page.touchscreen.tap(bx.x, bx.y); await page.waitForTimeout(600);
      const p1 = await page.evaluate(() => ({ n: window.__t834 || 0, saver: !!document.getElementById('saver'), eat: window.__s2.wakeT() }));
      await sleepOn(); const sx = await page.evaluate(() => { const r = document.querySelector('#t834 span').getBoundingClientRect(); return { x: r.left + 8, y: r.top + r.height / 2 }; }); await page.touchscreen.tap(sx.x, sx.y); await page.waitForTimeout(700);
      const p2 = await page.evaluate(() => ({ n: window.__t834 || 0, saver: !!document.getElementById('saver'), win: document.body.classList.contains('winopen'), eat: window.__s2.wakeT() }));
      ok(bx.top && bx.saver && p1.n === 1 && !p1.saver && p1.eat === 0, 'v834 절전 위에 보이는 단추는 한 번에 눌린다(깨우며 · 전엔 두 번 눌러야 했다)', JSON.stringify([bx, p1]));
      ok(p2.n === 1 && !p2.saver && !p2.win && p2.eat === 0, 'v834 절전 위 띠의 글(단추 아님)을 누르면 깨우기만 한다', JSON.stringify(p2));
      ok(errs.length === 0, 'v834 절전 위 단추 — 오류 없음', errs.slice(0, 3).join(' | ')); await ctx.close(); }
    // 3) 깨운 글쇠를 누르고 있어도 — 「절전」 단추가 다시 눌리지 않고(초점을 뗀다), 자동이 뒤집히지 않는다
    { const { ctx, page, errs } = await boot834(1280, 720, { mouse: true });
      await page.click('#b-saver'); await page.waitForTimeout(450);
      const k0 = await page.evaluate(() => ({ saver: !!document.getElementById('saver'), focus: document.activeElement?.id || document.activeElement?.tagName }));
      for (let i = 0; i < 5; i++) { await page.keyboard.down(' '); await page.waitForTimeout(50); } await page.keyboard.up(' '); await page.waitForTimeout(600);
      const k1 = await page.evaluate(() => !!document.getElementById('saver'));
      ok(k0.saver && k0.focus === 'BODY' && !k1, 'v834 「절전」을 누른 뒤 Space를 길게 눌러 깨워도 다시 절전되지 않는다(단추에 초점을 남기지 않는다)', JSON.stringify([k0, k1]));
      await page.evaluate(() => window.__s2.saverStart()); await page.waitForTimeout(250); const a0 = await page.evaluate(() => window.__s2.g.S.auto !== false);
      for (let i = 0; i < 5; i++) { await page.keyboard.down('Delete'); await page.waitForTimeout(50); } await page.keyboard.up('Delete'); await page.waitForTimeout(300);
      const a1 = await page.evaluate(() => ({ auto: window.__s2.g.S.auto !== false, saver: !!document.getElementById('saver') }));
      for (let i = 0; i < 4; i++) { await page.keyboard.down('Delete'); await page.waitForTimeout(50); } await page.keyboard.up('Delete'); await page.waitForTimeout(300);
      const a2 = await page.evaluate(() => window.__s2.g.S.auto !== false);
      ok(a1.auto === a0 && !a1.saver && a2 === !a0, 'v834 Delete를 길게 눌러 깨워도 자동이 그대로 · 깬 뒤 길게 누르면 한 번만 바뀐다', JSON.stringify([a0, a1, a2]));
      ok(errs.length === 0, 'v834 깨운 글쇠 — 오류 없음', errs.slice(0, 3).join(' | ')); await ctx.close(); }
    // 4) 긴 수가 칸 안에 — 능력치 칸(13만 5543)은 글자를 줄이고, 요괴록은 좁은 화면에서 두 장씩 · 다 모은 칸은 짧게
    for (const [VW, VH] of [[844, 390], [667, 375], [568, 320]]) { const { ctx, page, errs } = await boot834(VW, VH);
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m));
        const f0 = g.fighter.bind(g); g.fighter = (...a) => { const F = f0(...a); F.st.atk = 12672; F.st.hp = 135543; F.st.def = 99944; return F; };
        S.openKey('hero:0'); await Z(400);
        const T = [...document.querySelector('#panel .st-tiles').querySelectorAll('.st-t > b')].map((e) => ({ t: e.textContent, fs: parseFloat(getComputedStyle(e).fontSize), fit: e.scrollWidth <= e.clientWidth, in: e.offsetWidth <= e.parentElement.clientWidth - 6 }));
        g.fighter = f0; const X = g.mxSt(); X.k[10] = 123456; X.k[11] = 420; S.openKey('mx:0'); await Z(400);
        const G = document.querySelector('.mx-grid'), M = [...G.querySelectorAll('.mx-t > small')].map((e) => ({ t: e.textContent, fit: e.scrollWidth <= e.clientWidth + 1 }));
        return { T, cols: getComputedStyle(G).gridTemplateColumns.split(' ').length, M }; });
      ok(r.T.length === 4 && r.T[1].t === '13만 5543' && r.T.every((x) => x.fit && x.in && x.fs >= 11) && (VW !== 844 || r.T[1].fs < 16), `v834 ${VW}x${VH} 능력치 칸 — 「13만 5543」이 칸 안에(글자 ${r.T[1]?.fs}px)`, JSON.stringify(r.T));
      ok(r.cols === (VW <= 600 ? 2 : 3) && r.M[0].t === '처치 12만 · 다 모음' && r.M[1].t === '처치 420 / 1000' && r.M.every((x) => x.fit), `v834 ${VW}x${VH} 요괴록 — ${r.cols}장씩 · 처치 수가 칸 안에`, JSON.stringify([r.cols, r.M]));
      // 돌아옴 카드 네 칸 — 「+87만 6543」이 「…」로 잘리지 않는다(세는 연출이 끝난 뒤의 글로 본다)
      await page.evaluate(() => { document.getElementById('panel-close')?.click(); window.__s2.retCardT([['silver', '은자', 876543], ['mastery', '경험치', 123456], ['realm', '레벨', 12], ['atk', '처치', 98765]]); }); await page.waitForTimeout(1500);
      const rc = await page.evaluate(() => [...document.querySelectorAll('#modal .ret-i b')].map((e) => ({ t: e.textContent, fs: parseFloat(getComputedStyle(e).fontSize), fit: e.scrollWidth <= e.clientWidth })));
      ok(rc.length === 4 && rc[0].t === '+87만 6543' && rc[1].t === '+12만 3456' && rc[2].t === '+12' && rc.every((x) => x.fit && x.fs >= 11) && rc[0].fs < 16 && rc[2].fs === 16, `v834 ${VW}x${VH} 돌아옴 카드 네 칸 — 「+87만 6543」이 잘리지 않는다(글자 ${rc[0]?.fs}px)`, JSON.stringify(rc));
      ok(errs.length === 0, `v834 ${VW}x${VH} 긴 수 — 오류 없음`, errs.slice(0, 3).join(' | ')); await ctx.close(); }
    // 5) 글 다듬기 — 자동 성장 안내(같은 수 셋) · 「전투력 3.5배」(전엔 3배) · 대결 전투력(백만 대도 끝자리까지 · 진짜 상대의 점수도 칸 안에)
    { const { ctx, page, errs } = await boot834(844, 390);
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href);
        g.addExp(cumExp(120) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); g.tick(Date.now()); const m = document.getElementById('modal'); if (!m.classList.contains('hidden')) m.classList.add('hidden'); document.getElementById('res').className = ''; document.querySelector('#feat')?.remove();
        const p0 = g.power.bind(g); g.power = () => 26990; S.opt.autoGrow = true; (g.S.tower ??= { best: 0, ms: [] }).failPw = 26935; S.openKey('content:1'); await Z(400);
        const hint = [...document.querySelectorAll('#panel-body .row')].map((e) => e.textContent).find((t) => /졌을 때 전투력/.test(t)) || '';
        g.power = p0; S.opt.autoGrow = false; const d = g.S.daySnap.day, pw = Math.round(g.power()); g.S.steps = [{ day: d - 7, lv: 1, pw: Math.round(pw / 3.5), kills: 0, top: 1 }, { ...g.S.daySnap }]; S.openKey('rec:0'); await Z(400);
        const sp = document.querySelector('.sp-s')?.textContent || '';
        g.power = (k) => (k === 'pvp' ? 1354321 : p0(k)); const L = g.pvpOpponents(); Object.assign(L[0], { real: true, score: 1234, pw: 135432, uid: 'x834' }); const o0 = g.pvpOpponents; g.pvpOpponents = () => L; S.openKey('rival:1'); await Z(500);
        const C = [...document.querySelectorAll('#wb .duel-opp')], e0 = C[0]?.querySelector('.duel-pw');
        const duel = { me: document.querySelector('#wb .card h3 small')?.textContent || '', n: C.length, txt: (e0?.textContent || '').replace(/\s+/g, ' ').trim(), over: C.some((c) => c.scrollWidth > c.clientWidth + 1 || [...c.querySelectorAll('.duel-pw')].some((e) => e.scrollWidth > e.clientWidth + 1)), two: !!e0?.querySelector('em') && e0.querySelector('em').offsetTop > e0.querySelector('span').offsetTop + 4, one: C.slice(1).every((c) => c.querySelector('.duel-pw').offsetHeight < 24) };
        g.pvpOpponents = o0; g.power = p0; return { hint, sp, duel }; });
      ok(/졌을 때 전투력 2만 6935 — 2만 7205 넘으면 다시 도전\(지금 2만 6990\)/.test(r.hint), 'v834 자동 성장 안내 — 끝자리까지(전엔 「2.7만 — 2.7만 넘으면(지금 2.7만)」)', r.hint);
      ok(/전투력 3\.5배/.test(r.sp), 'v834 요즘 걸음 — 「전투력 3.5배」(전엔 버림으로 3배)', r.sp);
      ok(r.duel.me.includes('135만 4321') && r.duel.n === 3 && r.duel.txt === '⚔ 135,432 1234점' && !r.duel.over && !r.duel.two && r.duel.one, 'v834 대결 — 내 전투력 「135만 4321」 · 진짜 상대의 점수까지 한 줄에(v852 카드가 넓어졌다)', JSON.stringify(r.duel));
      ok(errs.length === 0, 'v834 글 다듬기 — 오류 없음', errs.slice(0, 3).join(' | ')); await ctx.close(); }
  }
  // v835 처음 5분 — 절전이 저절로 켜지는 때(새 무인 5분 · 두목 뒤 8초 · 길 안내 중엔 기다림) · 새 기능 띠 접기 · 길 안내 놓치지 않기 · 마지막 걸음은 뽑기 화면
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p835')) {
    console.log('— v835 처음 5분: 절전이 켜지는 때 · 길 안내');
    const mk = async (init) => { const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block', hasTouch: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); if (init) await ctx.addInitScript(init);
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); return { ctx, page, errs }; };
    const sv = (page) => page.evaluate(() => { const g = window.__s2.g; return { on: window.__s2.saverOn(), el: !!document.getElementById('saver'), boss: !!g.bossFight, lv: g.S.hero.lv, coach: window.__s2.coachStep(), feat: document.getElementById('feat')?.dataset.id || '', cur: window.__s2pz.featCur()?.id || '' }; });
    const idle = (page, ms) => page.evaluate((m) => window.__s2.saverIdleT(m), ms);
    const wakeUp = async (page) => { await page.mouse.click(5, 200); await page.waitForTimeout(350); };
    // 가) 절전이 저절로 켜지는 때
    { const { ctx, page, errs } = await mk(); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; window.__s2.saverAutoTest(true); });
      // 1) 새 무인(Lv 1) — 2분으로는 안 켜지고 5분이 지나야
      await idle(page, 130000); await page.waitForTimeout(700); const a1 = await sv(page);
      await idle(page, 175000); await page.waitForTimeout(700); const a2 = await sv(page);
      ok(a1.lv < 10 && !a1.on && !a1.el && a2.on && a2.el, 'v835 새 무인(Lv 10 아래) — 손을 뗀 지 2분에는 절전이 안 켜지고 5분이 지나야 켜진다', JSON.stringify({ a1, a2 }));
      await wakeUp(page); const a3 = await sv(page);
      // 2) Lv 10부터는 전처럼 2분
      await page.evaluate(() => { const g = window.__s2.g; g.S.hero.lv = 12; g.dirtyStats = true; }); await idle(page, 130000); await page.waitForTimeout(700); const a4 = await sv(page);
      ok(!a3.on && a4.on && a4.lv === 12, 'v835 Lv 10부터는 전처럼 2분 뒤 절전', JSON.stringify({ a3, a4 })); await wakeUp(page);
      // 3) 두목과 싸우는 동안 · 끝난 바로 뒤(8초)에는 안 켜진다 — 전엔 끝나는 그 틀에 켜졌다
      await page.evaluate(() => { const g = window.__s2.g; g.stage().kills = 99; g.challenge(); }); await idle(page, 130000); await page.waitForTimeout(700); const c1 = await sv(page);
      await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); }); await page.waitForTimeout(900); const c2 = await sv(page);
      await idle(page, 9000); await page.waitForTimeout(700); const c3 = await sv(page);
      ok(c1.boss && !c1.on && !c2.boss && !c2.on && c3.on, 'v835 두목과 싸우는 동안 · 끝나고 8초 동안은 절전이 안 켜진다(그 뒤에 켜짐)', JSON.stringify({ c1, c2, c3 })); await wakeUp(page);
      // 4) 새 기능 띠가 떠 있을 때 절전이 켜지면 — 띠를 접어 두었다가(안 본 것으로) 돌아오면 다시 띄운다. 전엔 검은 화면 위에 띠만 떠 있었다
      await page.evaluate(() => { window.__s2feat = true; document.getElementById('res').className = ''; localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id).filter((x) => x !== 'exped'))); window.__s2pz.featReset(); });   // v837 둘이 밀리면 목록 — 띠는 하나만 남겨 본다
      for (let i = 0; i < 16; i++) { if ((await sv(page)).feat) break; await page.evaluate(() => window.__s2pz.featTick()); await page.waitForTimeout(250); }
      const f1 = await sv(page); await idle(page, 140000); await page.waitForTimeout(700);
      const f2 = await page.evaluate(() => ({ on: window.__s2.saverOn(), feat: !!document.getElementById('feat'), cur: window.__s2pz.featCur()?.id || '', seen: JSON.parse(localStorage.getItem('ifu.s2.feat') || '[]') }));
      ok(!!f1.feat && f1.cur === f1.feat && f2.on && !f2.feat && !f2.cur && !f2.seen.includes(f1.feat), 'v835 새 기능 띠가 떠 있을 때 절전 — 띠를 접는다(안 본 것으로 되돌림)', JSON.stringify({ f1, f2 }));
      await wakeUp(page); for (let i = 0; i < 16; i++) { if ((await sv(page)).feat) break; await page.evaluate(() => window.__s2pz.featTick()); await page.waitForTimeout(250); }
      const f3 = await sv(page);
      ok(!f3.on && f3.feat === f1.feat, 'v835 절전에서 돌아오면 접어 둔 띠가 다시 뜬다', JSON.stringify(f3));
      // 띠가 뜨는 순간에 닿은 손가락은 띠를 닫지 않는다(0.6초 뒤부터 어두운 곳을 누르면 닫힘)
      const g1 = await page.evaluate(() => { document.querySelector('#feat .co-skip')?.click(); localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id).filter((x) => x !== 'tower'))); window.__s2pz.featReset(); window.__s2pz.featTick(); const box = document.getElementById('feat'), id = box?.dataset.id || ''; box?.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 4, clientY: 4 })); return { id, still: !!document.getElementById('feat') }; });
      await page.waitForTimeout(750);
      const g2 = await page.evaluate(() => { window.__s2feat = false; document.getElementById('feat')?.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 4, clientY: 4 })); return { still: !!document.getElementById('feat') }; }); await page.waitForTimeout(250);   // 다음 띠가 이어 뜨지 않게 끈다
      ok(!!g1.id && g1.id !== f1.feat && g1.still && !g2.still, 'v835 새 기능 띠 — 뜨는 순간의 누름은 띠를 닫지 않고, 0.6초 뒤의 누름(어두운 곳)은 닫는다', JSON.stringify({ g1, g2 }));
      // 5) 깨운 손짓이 누름이 아니었으면(밀기 — click이 안 생김) 바로 다음 누름을 삼키지 않는다
      await page.evaluate(() => { window.__s2.saverAutoTest(false); window.__s2.saverStart(); }); await page.waitForTimeout(300);
      const cdp = await ctx.newCDPSession(page);
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 150 }] });   // 천천히 민다(빠르게 밀면 브라우저가 바로 다음 누름을 「미끄러짐 멈춤」으로 보고 click을 안 만든다 — 게임 밖의 일)
      for (let i = 1; i <= 4; i++) { await page.waitForTimeout(80); await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: 300 + i * 20, y: 150 }] }); }
      await page.waitForTimeout(300); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      await page.waitForTimeout(150); const w1 = await page.evaluate(() => ({ on: window.__s2.saverOn(), eat: window.__s2.wakeT() > 0, open: document.getElementById('panel').classList.contains('open') }));
      const nb = await page.$eval('#mb .nb[data-tab="char"]', (e) => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await page.touchscreen.tap(nb[0], nb[1]); await page.waitForTimeout(450);
      const w2 = await page.evaluate(() => ({ eat: window.__s2.wakeT() > 0, open: document.getElementById('panel').classList.contains('open') }));
      ok(!w1.on && !w1.open && w2.open && !w2.eat, 'v835 밀어서 깨운 뒤 0.15초 만의 새 누름은 삼키지 않는다(캐릭터 창이 열림)', JSON.stringify({ w1, w2 }));
      await page.evaluate(() => document.getElementById('panel-close').click()); await page.waitForTimeout(250);
      // 견줌: 깨우는 누름 자체는 아래 단추를 누르지 않는다(v833 그대로)
      await page.evaluate(() => window.__s2.saverStart()); await page.waitForTimeout(300); await page.touchscreen.tap(nb[0], nb[1]); await page.waitForTimeout(450);
      const w3 = await page.evaluate(() => ({ on: window.__s2.saverOn(), open: document.getElementById('panel').classList.contains('open') }));
      ok(!w3.on && !w3.open, 'v835 견줌 — 깨우는 누름은 아래 단추를 누르지 않는다(v833 그대로)', JSON.stringify(w3));
      ok(errs.length === 0, 'v835 절전이 켜지는 때 — 오류 없음', errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 나) 길 안내 — 시작하자마자 창을 연 사람도 닫은 뒤에 본다 · 길 안내가 떠 있는 동안엔 절전이 안 켜진다
    { const { ctx, page, errs } = await mk(() => { window.__s2coach = true; }); await page.click('#modal .jobcard[data-job="sword"]');
      await page.evaluate(() => window.__s2.togPop()); await page.waitForTimeout(1700);   // v839 받을 보상은 이제 창을 열지 않는다 → 다른 창으로
      const b1 = await page.evaluate(() => ({ modal: document.querySelector('#modal:not(.hidden) h2')?.textContent || '', coach: !!document.getElementById('coach'), step: window.__s2.coachStep(), done: localStorage.getItem('ifu.s2.coach') }));
      await page.evaluate(() => [...document.querySelectorAll('#modal .btn-row .btn')].find((x) => /확인/.test(x.textContent)).click());
      const shown = await page.waitForSelector('#coach .co-hole', { timeout: 4000 }).then(() => true, () => false); await page.waitForTimeout(350);
      const b2 = await page.evaluate(() => ({ step: document.getElementById('coach')?.dataset.step || '', t: document.querySelector('#coach .co-t')?.textContent || '', modal: !document.getElementById('modal').classList.contains('hidden') }));
      ok(b1.modal === '함께' && !b1.coach && b1.step === -1 && b1.done === null && shown && b2.step === '1' && !b2.modal, 'v835 시작하자마자 창을 연 사람 — 닫은 뒤에 길 안내가 뜬다(전엔 영영 안 떴다)', JSON.stringify({ b1, b2 }));
      await page.evaluate(() => { window.__s2.saverAutoTest(true); window.__s2.saverIdleT(400000); }); await page.waitForTimeout(700); const b3 = await sv(page);
      await page.evaluate(() => document.querySelector('#coach .co-skip').click()); await page.waitForTimeout(700); const b4 = await sv(page);
      ok(b3.coach === 0 && !b3.on && b4.coach === -1 && b4.on, 'v835 길 안내가 떠 있는 동안엔 절전이 안 켜진다(닫으면 켜짐)', JSON.stringify({ b3, b4 }));
      ok(errs.length === 0, 'v835 길 안내 다시 띄우기 — 오류 없음', errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 다) 마지막 걸음 — 밝힌 「장비」 단추를 눌러도 뽑기 화면 · 거기서 10번 뽑으면 길잡이 「장비 뽑기 10번」이 미리 찬다 · 「나중에」는 닫기만
    for (const [VW, VH, rot] of [[844, 390, false], [390, 844, true]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true, isMobile: rot }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); await ctx.addInitScript(() => { window.__s2coach = true; });
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard');
      const tag = `v835 ${VW}x${VH}${rot ? ' 돌린 화면' : ''}`;
      await page.evaluate(() => document.querySelector('#modal .jobcard[data-job="sword"]').click()); await page.waitForSelector('#coach .co-hole', { timeout: 5000 });
      for (let i = 0; i < 2; i++) { await page.waitForFunction((n) => document.querySelector('#coach')?.dataset.step === String(n), i + 1); await page.waitForTimeout(300); await page.evaluate(() => document.querySelector('#coach .co-next').click()); }
      await page.waitForFunction(() => document.querySelector('#coach')?.dataset.step === '3'); await page.waitForTimeout(400);
      const d1 = await page.evaluate(() => { const R = (e) => { const q = e.getBoundingClientRect(); return [q.left, q.top, q.right, q.bottom]; }; const bub = document.querySelector('#coach .co-bub'), nx = document.querySelector('#coach .co-next'), sk = document.querySelector('#coach .co-skip');
        const h = R(document.querySelector('#coach .co-hole')), bb = R(bub), rn = R(nx), rs = R(sk), inB = (a) => a[0] >= bb[0] - 1 && a[1] >= bb[1] - 1 && a[2] <= bb[2] + 1 && a[3] <= bb[3] + 1;
        return { nx: nx.textContent, sk: sk.textContent, inV: bb[0] >= -1 && bb[1] >= -1 && bb[2] <= innerWidth + 1 && bb[3] <= innerHeight + 1, btnIn: inB(rn) && inB(rs), one: nx.scrollWidth <= nx.clientWidth + 1 && nx.getClientRects().length === 1, ov: Math.max(0, Math.min(h[2], bb[2]) - Math.max(h[0], bb[0])) * Math.max(0, Math.min(h[3], bb[3]) - Math.max(h[1], bb[1])), hc: [(h[0] + h[2]) / 2, (h[1] + h[3]) / 2] }; });
      ok(d1.nx === '뽑으러 가기' && d1.sk === '나중에' && d1.inV && d1.btnIn && d1.one && d1.ov === 0, `${tag} 길 안내 마지막 걸음 — 「나중에 · 뽑으러 가기」가 말풍선 안 · 화면 안 · 구멍을 안 가림`, JSON.stringify(d1));
      await page.touchscreen.tap(d1.hc[0], d1.hc[1]); await page.waitForTimeout(700);
      const d2 = await page.evaluate(() => ({ coach: !!document.getElementById('coach'), done: localStorage.getItem('ifu.s2.coach'), open: document.getElementById('panel').classList.contains('open'), tab: document.querySelector('#panel .subtabs .on')?.textContent || '', tk: window.__s2.g.S.wallet['ticket:gear'] }));
      ok(!d2.coach && d2.done === 'done' && d2.open && /뽑기/.test(d2.tab) && d2.tk >= 10, `${tag} 밝힌 「장비」 단추를 누르면 뽑기 화면이 열린다(전엔 아무 창도 안 열렸다)`, JSON.stringify(d2));
      await page.evaluate(() => [...document.querySelectorAll('#panel-body .btn.primary')].find((x) => /뽑기/.test(x.textContent)).click());
      await page.waitForFunction(() => (window.__s2.g.S.gacha.pulls || 0) >= 10, null, { timeout: 6000 }).catch(() => {});
      const d3 = await page.evaluate(() => { const g = window.__s2.g; return { pulls: g.S.gacha.pulls || 0, have: g.guideHave('g4'), eq: Object.values(g.S.gear.eq).filter(Boolean).length }; });
      ok(d3.pulls === 10 && d3.have && d3.eq >= 3, `${tag} 거기서 10번 뽑기 — 더 좋은 것은 바로 끼고, 길잡이 「장비 뽑기 10번」은 미리 찬다`, JSON.stringify(d3));
      // 길잡이 보상 알림 — 「· 물건」이 아니라 받은 것의 이름
      await page.evaluate(() => { [...document.querySelectorAll('.gx button')].find((x) => /닫기/.test(x.textContent))?.click(); }); await page.waitForTimeout(400);
      await page.evaluate(() => { document.getElementById('panel-close').click(); const g = window.__s2.g; g.emit('kill', { n: 5 }); }); await page.waitForTimeout(400);
      const toasts = () => page.evaluate(() => [...document.querySelectorAll('#toast > *')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
      await page.evaluate(() => document.getElementById('qc').click()); await page.waitForTimeout(350); const t1 = await toasts();
      await page.evaluate(() => document.getElementById('qc').click()); await page.waitForTimeout(350); const t2 = await toasts();
      ok(t1.some((x) => /^길잡이 1 보상 · 은자 \+/.test(x)) && t2.some((x) => /^길잡이 2 보상 · 은자 \+[\d만 ]+ · 장비 뽑기권 \+10$/.test(x)) && !t2.some((x) => /물건/.test(x)), `${tag} 길잡이 보상 알림 — 받은 것의 이름으로(「장비 뽑기권 +10」 · 전엔 「물건」)`, JSON.stringify({ t1, t2 }));
      ok(errs.length === 0, `${tag} 길 안내 마지막 걸음 — 오류 없음`, errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 라) 「나중에」는 닫기만(창을 열지 않는다)
    { const { ctx, page, errs } = await mk(() => { window.__s2coach = true; }); await page.click('#modal .jobcard[data-job="bow"]'); await page.waitForSelector('#coach .co-hole', { timeout: 5000 });
      for (let i = 0; i < 2; i++) { await page.waitForFunction((n) => document.querySelector('#coach')?.dataset.step === String(n), i + 1); await page.waitForTimeout(300); await page.click('#coach .co-next'); }
      await page.waitForFunction(() => document.querySelector('#coach')?.dataset.step === '3'); await page.waitForTimeout(300); await page.click('#coach .co-skip'); await page.waitForTimeout(400);
      const e1 = await page.evaluate(() => ({ coach: !!document.getElementById('coach'), done: localStorage.getItem('ifu.s2.coach'), open: document.getElementById('panel').classList.contains('open'), modal: !document.getElementById('modal').classList.contains('hidden') }));
      ok(!e1.coach && e1.done === 'done' && !e1.open && !e1.modal, 'v835 마지막 걸음의 「나중에」 — 닫기만 한다', JSON.stringify(e1));
      ok(errs.length === 0, 'v835 「나중에」 — 오류 없음', errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p836')) {
    console.log('— v836 길잡이만 따라가는 사람: 기다리는 동안 잇는 임무 · Lv 10 보상의 강화석 · 「성혼」은 칸 창까지');
    const mk = async (vp = { width: 844, height: 390 }, rot = false) => { const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block', hasTouch: true, isMobile: rot }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard');
      await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; });
      return { ctx, page, errs }; };
    // 길잡이를 id 걸음 앞까지 받은 것으로 · 무인은 Lv lv(길잡이만 따라온 사람의 그 순간)
    const at = (page, id, lv) => page.evaluate(async ([id, lv]) => { const g = window.__s2.g, { GUIDE } = await import(new URL('js/s2/tables/missions.js', location.href).href), { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href);
      if (g.S.hero.lv < lv) g.addExp(cumExp(lv) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1);
      const i = GUIDE.findIndex((q) => q.id === id); GUIDE.forEach((q, k) => { g.S.q.guide[q.id] = { p: k < i ? q.need : 0, done: k < i, got: k < i }; }); g.emit('level', { lv: g.S.hero.lv }); g.achSync(); }, [id, lv]);
    const qc = (page) => page.evaluate(() => document.getElementById('qc').textContent.replace(/\s+/g, ' ').trim());
    const toasts = (page) => page.evaluate(() => [...document.querySelectorAll('#toast > *')].map((x) => x.textContent.replace(/\s+/g, ' ').trim()));
    { const { ctx, page, errs } = await mk(); const tag = 'v836';
      // 가) 「Lv 10 달성」을 기다리는 동안 — 길잡이 칸에 잇는 임무
      await at(page, 'g7', 5); await page.waitForTimeout(500); const a1 = await qc(page);
      ok(/잇는 임무 1/.test(a1) && /길잡이 Lv 10/.test(a1) && /몹 50마리 잡기/.test(a1), `${tag} 「Lv 10 달성」을 기다리는 동안 길잡이 칸에 잇는 임무(전엔 24분 반 동안 할 일이 없었다)`, a1);
      const a2 = await page.evaluate(async () => { window.__s2.openKey('mission:0'); await new Promise((r) => setTimeout(r, 250)); const now = [...document.querySelectorAll('#panel-body .quest-row.now')].map((r) => r.textContent.replace(/\s+/g, ' ').trim().slice(0, 70)); document.getElementById('panel-close').click(); return now; });
      ok(a2.length === 2 && /몹 50마리 잡기/.test(a2[0]) && /7\. Lv 10 달성/.test(a2[1]) && /Lv 5 \/ 10/.test(a2[1]), `${tag} 임무 창 — 잇는 임무 줄과 길잡이 7(Lv 5 / 10)이 같이`, JSON.stringify(a2));
      // 나) Lv 10이 되면 길잡이가 먼저 — 받으면 강화석 120 → 「장비 강화 3번」은 열린 화면의 「모두 강화」 한 번
      await page.evaluate(() => { const W = window.__s2.g.S.wallet; W['item:stone'] = 0; W.gold = 50000; }); await at(page, 'g7', 10); await page.waitForTimeout(500); const b1 = await qc(page);
      await page.evaluate(() => document.getElementById('qc').click()); await page.waitForTimeout(400); const tb = await toasts(page), b2 = await qc(page), st = await page.evaluate(() => window.__s2.g.S.wallet['item:stone']);
      ok(/길잡이 7/.test(b1) && /받기/.test(b1) && tb.some((x) => /^길잡이 7 보상 · 은자 \+[\d만 ]+ · 강화석 \+120$/.test(x)) && st === 120 && /길잡이 8/.test(b2) && /장비 강화 3번/.test(b2), `${tag} Lv 10 보상에 강화석 120(알림에 이름) → 다음은 「장비 강화 3번」`, JSON.stringify({ b1, tb, st, b2 }));
      await page.evaluate(() => document.getElementById('qc').click()); await page.waitForTimeout(450);
      const b3 = await page.evaluate(() => { const all = [...document.querySelectorAll('#panel-body .btn')].find((x) => x.textContent.trim() === '모두 강화'); return { open: document.getElementById('panel').classList.contains('open'), tab: document.querySelector('#panel .subtabs .on')?.textContent || '', all: !!all, off: !!all?.disabled, modal: !document.getElementById('modal').classList.contains('hidden') }; });
      await page.evaluate(() => [...document.querySelectorAll('#panel-body .btn')].find((x) => x.textContent.trim() === '모두 강화')?.click()); await page.waitForTimeout(500);
      const b4 = await page.evaluate(() => { const g = window.__s2.g; return { done: !!g.S.q.guide.g8?.done, enh: Object.values(g.S.gear.slots).filter((x) => x.enh > 0).length, pop: document.querySelector('#modal:not(.hidden) h2')?.textContent || '' }; });
      ok(b3.open && /강화/.test(b3.tab) && b3.all && !b3.off && !b3.modal && b4.done && b4.enh === 3 && /모두 강화/.test(b4.pop), `${tag} 「장비 강화 3번」 — 열린 화면의 「모두 강화」 한 번으로 끝(전엔 강화석 0개 — 67분 멈춤)`, JSON.stringify({ b3, b4 }));
      await page.evaluate(() => { document.querySelector('#modal .btn-row .btn')?.click(); document.getElementById('panel-close').click(); }); await page.waitForTimeout(300);
      // 다) 「성혼」 걸음 — 길잡이를 누르면 칸의 강화 · 성혼 창까지 · 성혼 쪽에 「길잡이」 표시
      await page.evaluate(() => { const g = window.__s2.g; g.S.wallet.gold = 5e6; g.pullGear(10); g.pullGear(10); }); await at(page, 'g14', 11); await page.waitForTimeout(500); const c1 = await qc(page);
      await page.evaluate(() => document.getElementById('qc').click()); await page.waitForTimeout(500);
      const c2 = await page.evaluate(() => { const m = document.getElementById('modal'), sh = m.querySelector('.sheet'), secs = [...m.querySelectorAll('.enh2 section')], s1 = document.getElementById('ep-s1'), r = s1?.getBoundingClientRect(), top = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null;
        return { open: document.getElementById('panel').classList.contains('open'), tab: document.querySelector('#panel .subtabs .on')?.textContent || '', modal: !m.classList.contains('hidden') && sh.classList.contains('enhs'), on: secs.map((x) => x.classList.contains('gd-on')), tag: secs.map((x) => x.querySelector('.gd-tag')?.textContent || ''), s1: !!s1 && !s1.disabled, hit: !!top && !!s1 && (top === s1 || s1.contains(top)) }; });
      ok(/장비 성혼\(★ 올리기\)/.test(c1) && c2.open && /강화/.test(c2.tab) && c2.modal && c2.on.join() === 'false,true' && c2.tag.join() === ',길잡이' && c2.s1 && c2.hit, `${tag} 「성혼」 걸음 — 길잡이를 누르면 칸의 강화 · 성혼 창까지 열리고 성혼 쪽에 「길잡이」 표시 · 단추가 바로 눌린다(전엔 56분 멈춤)`, JSON.stringify({ c1, c2 }));
      await page.evaluate(() => document.getElementById('ep-s1')?.click()); await page.waitForFunction(() => !!window.__s2.g.S.q.guide.g14?.done, null, { timeout: 5000 }).catch(() => {}); await page.waitForFunction(() => !document.querySelector('#modal .forge'), null, { timeout: 7000 }).catch(() => {}); await page.waitForTimeout(300);
      const c3 = await page.evaluate(() => { const m = document.getElementById('modal'); return { done: !!window.__s2.g.S.q.guide.g14?.done, on: [...m.querySelectorAll('.enh2 section')].map((x) => x.classList.contains('gd-on')), tags: m.querySelectorAll('.gd-tag').length }; });
      ok(c3.done && c3.on.every((x) => !x) && c3.tags === 0, `${tag} 성혼 한 번 → 길잡이가 차고 표시는 사라진다`, JSON.stringify(c3));
      // 임무 창 길잡이 줄의 「가기」도 같은 길
      await page.evaluate(() => { if (!document.getElementById('modal').classList.contains('hidden')) document.getElementById('ep-close')?.click(); document.getElementById('panel-close').click(); }); await page.waitForTimeout(300);
      await at(page, 'g14', 11); await page.waitForTimeout(300);
      const c4 = await page.evaluate(async () => { window.__s2.openKey('mission:0'); await new Promise((r) => setTimeout(r, 250)); const row = document.querySelector('#panel-body .quest-row.now:not(.lp-row)'), go = [...(row?.querySelectorAll('.btn') || [])].find((x) => /가기/.test(x.textContent)); go?.click(); await new Promise((r) => setTimeout(r, 450)); const m = document.getElementById('modal');
        return { row: row?.textContent.replace(/\s+/g, ' ').trim().slice(0, 40) || '', go: !!go, tab: document.querySelector('#panel .subtabs .on')?.textContent || '', modal: !m.classList.contains('hidden') && m.querySelector('.sheet').classList.contains('enhs'), on: [...m.querySelectorAll('.enh2 section')].map((x) => x.classList.contains('gd-on')) }; });
      ok(/12\. 장비 성혼/.test(c4.row) && c4.go && /강화/.test(c4.tab) && c4.modal && c4.on.join() === 'false,true', `${tag} 임무 창 길잡이 줄의 「가기」도 칸 창까지`, JSON.stringify(c4));
      // 잇는 임무 「장비 강화하기」가 떠 있으면 칸 창의 강화 쪽에 표시(성혼 쪽은 아님)
      await page.evaluate(() => { document.getElementById('ep-close')?.click(); document.getElementById('panel-close').click(); }); await page.waitForTimeout(250);
      await at(page, 'g11', 12); const c5 = await page.evaluate(async () => { const g = window.__s2.g, L = g.S.q.loop; g.S.wallet['item:stone'] = 500; L.id = 'enh'; L.p = 0; L.done = false; window.__s2.openKey('gear:2'); await new Promise((r) => setTimeout(r, 250)); document.querySelector('#panel-body .en-card:not(.empty) .btn')?.click(); await new Promise((r) => setTimeout(r, 300)); const m = document.getElementById('modal'); return { lp: g.loopState().id, on: [...m.querySelectorAll('.enh2 section')].map((x) => x.classList.contains('gd-on')) }; });
      ok(c5.lp === 'enh' && c5.on.join() === 'true,false', `${tag} 잇는 임무 「장비 강화하기」 — 칸 창의 강화 쪽에 표시`, JSON.stringify(c5));
      ok(errs.length === 0, `${tag} 오류 없음`, errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 라) 세워 든 손전화 — 손가락으로 길잡이 칸 → 성혼 창 · 성혼 단추가 화면 안
    { const { ctx, page, errs } = await mk({ width: 390, height: 844 }, true); const tag = 'v836 세워 든 화면';
      await page.evaluate(() => { const g = window.__s2.g; g.S.wallet.gold = 5e6; g.pullGear(10); g.pullGear(10); }); await at(page, 'g14', 11); await page.waitForTimeout(600);
      const r0 = await page.evaluate(() => { const r = document.getElementById('qc').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2, document.documentElement.classList.contains('rot')]; });
      await page.touchscreen.tap(r0[0], r0[1]); await page.waitForTimeout(650);
      const d1 = await page.evaluate(() => { const m = document.getElementById('modal'), s1 = document.getElementById('ep-s1'), r = s1?.getBoundingClientRect(), top = r ? document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) : null; return { modal: !m.classList.contains('hidden'), on: [...m.querySelectorAll('.enh2 section')].map((x) => x.classList.contains('gd-on')), hit: !!top && !!s1 && (top === s1 || s1.contains(top)), in: !!r && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight }; });
      ok(r0[2] && d1.modal && d1.on.join() === 'false,true' && d1.hit && d1.in, `${tag} — 길잡이 칸을 손가락으로 누르면 성혼 창 · 성혼 단추가 화면 안에`, JSON.stringify(d1));
      const p = await page.evaluate(() => { const r = document.getElementById('ep-s1')?.getBoundingClientRect(); return r ? [r.left + r.width / 2, r.top + r.height / 2] : [5, 5]; }); await page.touchscreen.tap(p[0], p[1]);
      await page.waitForFunction(() => !!window.__s2.g.S.q.guide.g14?.done, null, { timeout: 5000 }).catch(() => {});
      ok(await page.evaluate(() => !!window.__s2.g.S.q.guide.g14?.done) && errs.length === 0, `${tag} — 성혼 단추를 누르면 길잡이가 찬다 · 오류 없음`, errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 바) 동행 토벌 — 동료를 고르지 않고 큰 「출발」만 눌러도 가장 센 둘과 함께
    { const { ctx, page, errs } = await mk(); const tag = 'v836 동행 토벌';
      await page.evaluate(() => { const g = window.__s2.g; g.S.wallet.gold = 3e6; for (let k = 0; k < 6; k++) g.pullGear(10, true); }); await at(page, 'g26', 30); await page.waitForTimeout(400);
      const f0 = await qc(page); await page.evaluate(() => document.getElementById('qc').click()); await page.waitForSelector('#wb .pt-go'); await page.waitForTimeout(300);
      const f1 = await page.evaluate(() => ({ tab: document.querySelector('#panel .subtabs .on')?.textContent || '', empty: document.querySelectorAll('#wb .pt-slot.pt-empty').length, left: window.__s2.g.partyState().left, best: window.__s2.g.partyBots().sort((x, y) => y.pw - x.pw).slice(0, 2).map((x) => x.name), note: [...document.querySelectorAll('#wb .note')].map((x) => x.textContent).find((t) => /빈 자리/.test(t)) || '' }));
      await page.click('#wb .pt-go'); await page.waitForSelector('#modal:not(.hidden) .pty-res');
      const f2 = await page.evaluate(() => { const m = document.getElementById('modal'), g = window.__s2.g; return { who: [...m.querySelectorAll('.pty-b > span')].map((x) => x.firstChild.textContent.trim()), win: !!m.querySelector('.pty-t.win'), t: m.querySelector('.pty-t')?.textContent.replace(/\s+/g, ' ').trim() || '', done: !!g.S.q.guide.g26?.done, left: g.partyState().left, best: g.partyState().best }; });
      ok(/동행 토벌 1단계 깨기/.test(f0) && f1.empty === 2 && f1.left === 2 && /출발할 때 가장 센 동료로 채워져요/.test(f1.note), `${tag} — 길잡이를 누르면 동행 화면 · 자리 둘이 비어 있다 · 안내 글`, JSON.stringify([f0, f1]));
      ok(f2.who.length === 3 && f2.who[0] === '나' && f2.who.slice(1).join() === f1.best.join() && f2.win && f2.done && f2.best === 1 && f2.left === 1, `${tag} — 「출발」만 눌러도 가장 센 동료 둘과 함께 · 1단계를 깨고 길잡이가 찬다(전엔 혼자 가서 스무 번에 0번 — 횟수만 사라졌다)`, JSON.stringify(f2));
      await page.click('#modal .btn:has-text("확인")'); await page.waitForTimeout(300);
      const f3 = await page.evaluate(() => ({ names: [...document.querySelectorAll('#wb .pt-slot:not(.pt-empty) b')].map((x) => x.textContent), empty: document.querySelectorAll('#wb .pt-slot.pt-empty').length }));
      ok(f3.empty === 0 && f3.names.slice(1).join() === f1.best.join() && errs.length === 0, `${tag} — 다녀온 뒤 자리에 함께 간 둘이 남아 있다 · 오류 없음`, JSON.stringify([f3, errs.slice(0, 2)])); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 사) 가방 — 뽑기 조각 줄: 모자라면 몇 개 더 · 단추는 「뽑기권으로」(옆 줄의 「바꾸기」와 이름이 같았다)
    { const { ctx, page, errs } = await mk(); const tag = 'v836 가방';
      await at(page, 'g25', 30); await page.evaluate(() => { const g = window.__s2.g; g.S.wallet['item:shard'] = 7; window.__s2.openKey('gear:3'); }); await page.waitForTimeout(400);
      const row = () => page.evaluate(() => { const r = [...document.querySelectorAll('#wb .row')].find((x) => /^뽑기 조각/.test(x.querySelector('.name')?.textContent || '')); return r ? { name: r.querySelector('.name').textContent, t: r.textContent.replace(/\s+/g, ' '), btn: [...r.querySelectorAll('.btn')].map((b) => b.textContent + (b.disabled ? '(잠김)' : '')), same: [...document.querySelectorAll('#wb .btn')].filter((b) => b.textContent === '바꾸기').length } : null; });
      const h0 = await row(); await page.evaluate(() => { const g = window.__s2.g; g.S.wallet['item:shard'] = 45; window.__s2.openKey('gear:3'); }); await page.waitForTimeout(300); const h1 = await row();
      ok(h0 && h0.name === '뽑기 조각 7개' && /13개 더/.test(h0.t) && h0.btn.join() === '뽑기권으로(잠김)' && h1 && /지금 2장/.test(h1.t) && h1.btn.join() === '뽑기권으로' && errs.length === 0, `${tag} — 조각이 모자라면 「13개 더」 · 되면 「지금 2장」 · 단추 이름 「뽑기권으로」`, JSON.stringify([h0, h1, errs.slice(0, 2)])); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 아) 강화 · 성혼 창의 재료 줄 — 낮은 화면에서 칸 밖으로 나가지 않는다(은자가 모자랄 때 26px · 가진 것이 억을 넘으면 30~40px 넘쳐 옆 칸을 덮었다)
    for (const [vn, vp] of [['844x390', { width: 844, height: 390 }], ['568x320', { width: 568, height: 320 }], ['1280x720', { width: 1280, height: 720 }]]) {
      const { ctx, page, errs } = await mk(vp); const tag = `v836 재료 줄 ${vn}`, out = {};
      await page.evaluate(() => { const g = window.__s2.g; g.pullGear(10); g.pullGear(10); }); await at(page, 'g16', 60);
      for (const [st, gold, stone] of [['넉넉', 123456789, 12345], ['모자람', 54321, 20]]) {
        out[st] = await page.evaluate(async ([gold, stone]) => { const g = window.__s2.g, W = g.S.wallet, Z = (ms) => new Promise((r) => setTimeout(r, ms)); W.gold = gold; W['item:stone'] = stone; const sl = Object.keys(g.S.gear.eq).find((k) => g.S.gear.eq[k]); g.S.gear.slots[sl].star = 8; g.S.gear.slots[sl].enh = 9; g.dirtyStats = true;
          document.getElementById('ep-close')?.click(); window.__s2.openKey('gear:2'); await Z(250); [...document.querySelectorAll('#panel-body .en-card')].find((c) => c.dataset.slot === sl).querySelector('.btn').click(); await Z(450);
          const rows = [...document.querySelectorAll('#modal .enh2 section')].flatMap((sec) => { const sr = sec.getBoundingClientRect(), inner = sr.right - parseFloat(getComputedStyle(sec).paddingRight); return [...sec.querySelectorAll('.need-r')].map((x) => { const q = x.getBoundingClientRect(); return { k: x.dataset.gqmat, no: x.classList.contains('no'), over: Math.round((q.right - inner) * 10) / 10, sm: x.querySelector('small').textContent.replace(/\s+/g, ' ').trim(), h: Math.round(q.height) }; }); });
          const bs = ['ep-e1', 'ep-s1'].map((id) => { const e = document.getElementById(id), q = e.getBoundingClientRect(), top = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); return q.bottom <= innerHeight + 0.5 && !!top && (top === e || e.contains(top)); });
          return { tight: document.documentElement.classList.contains('h500'), rows, bs }; }, [gold, stone]); }
      const A = out['넉넉'], B = out['모자람'], tight = A.tight, gA = A.rows.filter((r) => r.k === 'gold'), gB = B.rows.filter((r) => r.k === 'gold'), sB = B.rows.find((r) => r.k === 'item:stone');
      ok(A.rows.length >= 3 && [...A.rows, ...B.rows].every((r) => r.over <= 0.6), `${tag} — 줄이 칸 안에(넉넉할 때 · 모자랄 때)`, JSON.stringify([A.rows.map((r) => r.over), B.rows.map((r) => r.over)]));
      ok(gA.every((r) => !r.no && r.sm === (tight ? '가진 것 1.2억' : '가진 것 1억 2345만')) && gB.every((r) => r.no && (tight ? /^부족 [\d만 ]+사냥 약 \d+(분|시간)/.test(r.sm) : /^가진 것 5만 4\d{3} · 부족 [\d만 ]+사냥 약 \d+(분|시간)/.test(r.sm))) && sB && sB.sm === (tight ? '부족 115' : '가진 것 20 · 부족 115'),
        `${tag} — ${tight ? '낮은 화면: 모자라면 「부족 · 사냥」만 · 억을 넘는 가진 것은 한 단위' : '넓은 화면: 가진 것 · 부족 · 사냥 그대로'}`, JSON.stringify([gA.map((r) => r.sm), gB.map((r) => r.sm), sB?.sm]));
      ok(A.bs.every(Boolean) && errs.length === 0, `${tag} — 넉넉할 때 강화 · 성혼 단추가 화면 안에서 눌린다 · 오류 없음`, JSON.stringify([A.bs, A.rows.map((r) => r.h), errs.slice(0, 2)])); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 자) 강호 패스 — 창을 열어 둔 채 점수가 차면 다시 그려진다(길잡이 「강호 패스 보상 받기」로 와서 기다리는 사람)
    { const { ctx, page, errs } = await mk(); const tag = 'v836 강호 패스';
      await at(page, 'g27', 30); await page.waitForTimeout(300); const p0 = await qc(page); await page.evaluate(() => document.getElementById('qc').click()); await page.waitForSelector('#wb .pass-head');
      const st = () => page.evaluate(() => { const b = [...document.querySelectorAll('#wb .pass-head .btn')].find((x) => /모두 받기/.test(x.textContent)); return { tier: document.querySelector('#wb .pass-tier')?.textContent.replace(/\s+/g, '') || '', sub: document.querySelector('#wb .pass-sub')?.textContent.replace(/\s+/g, ' ').trim() || '', off: b ? b.disabled : null, can: document.querySelectorAll('#wb .pass-tile.can').length }; });
      const a0 = await st(); await page.evaluate(() => { const g = window.__s2.g; for (let i = 0; i < 21; i++) g.emit('dungeon', { stage: i + 1 }); });
      await page.waitForFunction(() => { const b = [...document.querySelectorAll('#wb .pass-head .btn')].find((x) => /모두 받기/.test(x.textContent)); return b && !b.disabled; }, null, { timeout: 4000 }).catch(() => {}); const a1 = await st();
      ok(/강호 패스 보상 받기/.test(p0) && a0.off === true && a0.can === 0 && /^0\/30단$/.test(a0.tier) && a1.off === false && a1.can === 1 && /^1\/30단$/.test(a1.tier) && /다음 단까지 5\/100/.test(a1.sub), `${tag} — 창을 열어 둔 채 점수가 100을 넘으면 단 · 줄 · 「모두 받기」가 바로 바뀐다(전엔 닫았다 열어야 켜졌다)`, JSON.stringify([p0, a0, a1]));
      await page.click('#wb .pass-head .btn'); await page.waitForTimeout(400);
      const a2 = await page.evaluate(() => ({ done: !!window.__s2.g.S.q.guide.g27?.done, got: window.__s2.g.passSt().got.length })); await page.click('#panel-close'); await page.waitForTimeout(1300);
      ok(a2.done && a2.got === 1 && errs.length === 0, `${tag} — 「모두 받기」로 길잡이가 찬다 · 닫은 뒤에도 오류 없음`, JSON.stringify([a2, errs.slice(0, 2)])); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 마) 설정의 절전 설명 — 새 무인(Lv 10 아래)은 5분
    { const { ctx, page, errs } = await mk(); const tag = 'v836 설정';
      const lab = async () => { await page.click('#b-opt'); await page.waitForSelector('#wb .op-sec'); const t = await page.evaluate(() => [...document.querySelectorAll('#wb .row')].find((r) => r.querySelector('.name')?.textContent === '절전')?.textContent.replace(/\s+/g, ' ') || ''); await page.click('#panel-close'); await page.waitForTimeout(250); return t; };
      const e1 = await lab(); await at(page, 'g7', 10); const e2 = await lab();
      ok(/5분 동안 손대지/.test(e1) && /2분 동안 손대지/.test(e2) && errs.length === 0, `${tag} — 절전 설명이 새 무인(Lv 10 아래)은 5분 · 그 뒤 2분(v835에서 바뀐 것이 글에는 2분 그대로였다)`, JSON.stringify([e1.slice(0, 40), e2.slice(0, 40), errs.slice(0, 2)])); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
  }
  // v837 돌아온 날 — 가려진 탭에서 벌어진 틈은 방치 보상으로 · 결과 창은 열린 알림 창을 덮지 않는다 · 기능 소개가 둘 넘게 밀리면 한 장으로
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p837')) {
    console.log('— v837 돌아온 날: 가려진 탭의 시간 · 결과 창 겹침 · 기능 소개 한 장');
    const mk = async (vp = { width: 844, height: 390 }, init = null) => { const ctx = await b.newContext({ viewport: vp, serviceWorkers: 'block', hasTouch: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); if (init) await ctx.addInitScript(init);
      const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard');
      await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      await page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); document.getElementById('res').className = ''; g.attend(); });
      return { ctx, page, errs }; };
    const until = async (page, fn, pred, ms = 5000) => { const t = Date.now(); for (;;) { const v = await page.evaluate(fn); if (pred(v) || Date.now() - t > ms) return v; await page.waitForTimeout(100); } };
    // 가) 가려진 탭 — 5초 넘게 벌어진 틈은 엔진도 lastSeen도 그대로 두고, 돌아오면 방치 보상으로
    { const { ctx, page, errs } = await mk();
      const hide = (on) => page.evaluate((on) => { if (!('__hid' in window)) { Object.defineProperty(document, 'hidden', { configurable: true, get: () => window.__hid === true }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (window.__hid ? 'hidden' : 'visible') }); } window.__hid = on; document.dispatchEvent(new Event('visibilitychange')); }, on);
      const st = () => page.evaluate(() => { const g = window.__s2.g, O = g.S.offline; return { seen: O.lastSeen, age: Date.now() - O.lastSeen, kills: g.S.kills || 0, exp: g.S.hero.exp, lv: g.S.hero.lv, ret: !!document.querySelector('#modal:not(.hidden) .ret'), t: document.querySelector('#modal:not(.hidden) .ret-t b')?.textContent || '' }; });
      // 3초 틈(1초에 한 번으로 묶인 타이머쯤) — 엔진이 그대로 돈다(lastSeen이 지금으로 온다) · 카드 없음
      await hide(true); await page.evaluate(() => window.__s2.sleepTest(3000)); await page.waitForTimeout(500); const a1 = await st();
      ok(a1.age < 1500 && !a1.ret, 'v837 가려진 탭 3초 틈 — 엔진이 그대로 돈다(전과 같다)', JSON.stringify(a1));
      // 2시간 틈(1분에 한 번으로 묶인 타이머가 쌓인 것) — 엔진도 lastSeen도 그대로: 사냥이 멈추고 카드도 아직 없다
      const a2 = await page.evaluate(() => { const g = window.__s2.g; window.__s2.sleepTest(2 * 3600e3); return { kills: g.S.kills || 0, exp: g.S.hero.exp, lv: g.S.hero.lv }; }); await page.waitForTimeout(900); const a3 = await st();   // 같은 틀에서 재고 벌린다(사이에 한 틀이 끼지 않게)
      ok(a3.age > 2 * 3600e3 - 5000 && a3.kills === a2.kills && a3.exp === a2.exp && a3.lv === a2.lv && !a3.ret, 'v837 가려진 탭 2시간 틈 — 1초로 자르지 않고 그대로 둔다(전엔 lastSeen이 지금으로 옮겨져 방치 보상이 사라졌다)', JSON.stringify({ age: Math.round(a3.age / 1000), k: [a2.kills, a3.kills], ret: a3.ret }));
      // 돌아오면 그 두 시간이 방치 보상으로
      await hide(false); await page.waitForSelector('#modal:not(.hidden) .ret', { timeout: 6000 }).catch(() => {}); const a4 = await st();
      ok(a4.ret && a4.t === '2:00', 'v837 돌아오면 「돌아오셨군요 2:00」 — 가려져 있던 시간이 방치 보상으로', JSON.stringify({ ret: a4.ret, t: a4.t }));
      const g0 = await page.evaluate(() => window.__s2.g.S.wallet.gold); await page.click('#modal .btn.primary'); await page.waitForTimeout(500);
      const a5 = await page.evaluate(() => ({ gold: window.__s2.g.S.wallet.gold, age: Date.now() - window.__s2.g.S.offline.lastSeen }));
      ok(a5.gold > g0 && a5.age < 1500, 'v837 받기 → 은자가 들어오고 사냥이 다시 돈다', JSON.stringify({ d: a5.gold - g0, age: a5.age }));
      ok(errs.length === 0, 'v837 가려진 탭 — 오류 없음', errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 나) 결과 창은 열린 알림 창을 덮지 않는다 — 창이 닫힌 뒤에 뜬다
    { const { ctx, page, errs } = await mk();
      await page.evaluate(() => { const S = window.__s2, g = S.g; S.retCardT([['silver', '은자', 1234], ['mastery', '경험치', 567]]); g.stage().kills = 99; g.challenge(); }); await page.waitForTimeout(300);
      const b0 = await page.evaluate(() => ({ modal: !document.getElementById('modal').classList.contains('hidden'), boss: !!window.__s2.g.bossFight }));
      await page.evaluate(() => { const g = window.__s2.g; if (g.bossFight) g.endChallenge(false); }); await page.waitForTimeout(1300);
      const b1 = await page.evaluate(() => ({ modal: !document.getElementById('modal').classList.contains('hidden'), res: document.getElementById('res').classList.contains('open') }));
      ok(b0.modal && b0.boss && b1.modal && !b1.res, 'v837 알림 창(돌아옴 카드)이 떠 있는 동안 두목전이 끝나도 결과 창이 덮지 않는다', JSON.stringify({ b0, b1 }));
      await page.click('#modal .btn.primary');
      const b2 = await until(page, () => ({ modal: !document.getElementById('modal').classList.contains('hidden'), res: document.getElementById('res').classList.contains('open'), t: document.querySelector('#res .rtitle')?.textContent || '' }), (v) => v.res);
      ok(!b2.modal && b2.res && b2.t === '도전 실패', 'v837 알림 창을 닫으면 그때 결과 창이 뜬다', JSON.stringify(b2));
      // 알림 창이 없을 때는 전처럼 바로
      await page.evaluate(() => { document.getElementById('res').className = ''; const g = window.__s2.g; g.stage().kills = 99; g.challenge(); if (g.bossFight) g.endChallenge(false); });
      const b3 = await until(page, () => document.getElementById('res').classList.contains('open'), (v) => v, 2500);
      ok(b3, 'v837 알림 창이 없으면 결과 창은 전처럼 바로 뜬다', String(b3));
      // 묵은 「도전 실패」는 기록만 · 첫 처치는 늦어도 창으로 / 창을 보는 중에 지면 한 줄 알림
      const b4 = await page.evaluate(async () => { const S = window.__s2, R = document.getElementById('res'), M = document.getElementById('modal'), wait = (ms) => new Promise((q) => setTimeout(q, ms)), o = {}, real = Date.now;
        const lose = { k: 'stage-fail', idx: 7, next: 7, ms: 60000, limitMs: 60000, bossLeft: 31, deaths: 0 }, first = { k: 'stage-clear', idx: 10, next: 11, ms: 20000, gold: 1000, tix: 10, deaths: 0, bossLeft: 0, chb: { ch: 1, name: '시험 두목', title: '시험', first: true, gear: { g: 2, up: 0, slot: 'weapon' }, stones: 0, tix2: 0 } };
        const late = async (f) => { R.className = ''; S.retCardT([['silver', '은자', 10]]); S.showResult(f); const held = !R.classList.contains('open'); Date.now = () => real() + 15000; M.querySelector('.btn.primary').click(); await wait(900); Date.now = real; const r = { held, open: R.classList.contains('open'), t: R.classList.contains('open') ? R.querySelector('.rtitle')?.textContent : '' }; R.className = ''; return r; };
        o.lose = await late(lose); o.first = await late(first); o.log = document.getElementById('log')?.textContent || '';
        S.openKey('gear:0'); await wait(400); for (const t of document.querySelectorAll('#toast > *')) t.remove(); S.showResult(lose); await wait(150); o.win = { res: R.classList.contains('open'), toast: [...document.querySelectorAll('#toast > *')].map((t) => t.textContent).join('|') }; document.getElementById('panel-close').click(); return o; });
      ok(b4.lose.held && !b4.lose.open, 'v837 10초 넘게 묵은 「도전 실패」는 창으로 안 뜬다(기록만)', JSON.stringify(b4.lose));
      ok(b4.first.held && b4.first.open && b4.first.t === 'BOSS DEFEATED', 'v837 첫 장 두목 처치(확정 장비 · 칭호)는 늦어도 창으로', JSON.stringify(b4.first));
      ok(!b4.win.res && /1장 7칸 두목에게 졌어요 — 두목 체력 31% 남음/.test(b4.win.toast), 'v837 창을 보는 중에 지면 결과 창이 덮지 않고 한 줄 알림', JSON.stringify(b4.win));
      ok(errs.length === 0, 'v837 결과 창 — 오류 없음', errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    // 다) 기능 소개 — 둘 넘게 밀리면 한 장의 목록 · 「가 보기」는 그것만 본 것 · 「닫기」는 다 본 것 / 하나면 전처럼 띠
    for (const [VW, VH] of [[844, 390], [568, 320]]) { const { ctx, page, errs } = await mk({ width: VW, height: VH }, () => { window.__s2feat = true; });
      const lvTo = (L) => page.evaluate(async (L) => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), g = window.__s2.g; g.addExp(cumExp(L) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); }, L);
      const calm = () => page.evaluate(() => { const g = window.__s2.g; g.stage().auto = false; if (g.bossFight) g.bossFight = null; document.getElementById('res').className = ''; });
      await lvTo(34); await calm();
      await page.evaluate(() => { localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id).filter((x) => !['party', 'pvp', 'ex'].includes(x)))); window.__s2pz.featReset(); });
      const c1 = await until(page, () => { window.__s2pz.featTick(); const m = document.getElementById('modal'), sh = m.querySelector('.sheet'), R = [...m.querySelectorAll('.ftl-r')], r = sh.getBoundingClientRect();
        return { open: !m.classList.contains('hidden') && R.length > 0, n: R.length, names: R.map((e) => e.querySelector('b').textContent), h2: sh.querySelector('h2')?.textContent || '', band: !!document.getElementById('feat'), inV: r.top >= 0 && r.bottom <= innerHeight + 1 && r.left >= 0 && r.right <= innerWidth + 1,
          over: R.some((e) => e.scrollWidth > e.clientWidth + 1), bh: Math.min(...R.map((e) => e.querySelector('.btn').getBoundingClientRect().height)), seen: JSON.parse(localStorage.getItem('ifu.s2.feat') || '[]').filter((x) => ['party', 'pvp', 'ex'].includes(x)).length }; }, (v) => v.open);
      ok(c1.open && c1.n === 3 && c1.names.join() === '동행 토벌,대결,교환소' && c1.h2 === '새로 가 볼 곳' && !c1.band && c1.inV && !c1.over && c1.bh >= 36 && c1.seen === 3, `v837 ${VW}x${VH} 셋이 밀렸으면 띠 대신 한 장의 목록 — 화면 안 · 넘침 없음 · 「가 보기」 ${c1.bh}px`, JSON.stringify(c1));
      // 「가 보기」(대결) → 그 창 · 나머지 둘은 안 본 것으로 남아 창을 닫으면 다시(둘이라 또 목록)
      await page.click('#modal .ftl-r:nth-child(2) .btn'); await page.waitForTimeout(500);
      const c2 = await page.evaluate(() => ({ modal: !document.getElementById('modal').classList.contains('hidden'), key: document.getElementById('panel-body').dataset.key || '', sub: document.querySelector('#panel-body .subtabs button.on')?.textContent || '', seen: JSON.parse(localStorage.getItem('ifu.s2.feat') || '[]').filter((x) => ['party', 'pvp', 'ex'].includes(x)).join() }));
      ok(!c2.modal && c2.sub === '대결' && c2.seen === 'pvp', `v837 ${VW}x${VH} 「가 보기」 → 대결 창 · 그것만 본 것으로`, JSON.stringify(c2));
      await page.click('#panel-close'); await page.waitForTimeout(250); await calm();
      const c3 = await until(page, () => { window.__s2pz.featTick(); const m = document.getElementById('modal'); return { open: !m.classList.contains('hidden'), names: [...m.querySelectorAll('.ftl-r b')].map((e) => e.textContent).join() }; }, (v) => v.open);
      ok(c3.open && c3.names === '동행 토벌,교환소', `v837 ${VW}x${VH} 창을 닫으면 남은 둘이 다시 목록으로`, JSON.stringify(c3));
      // 「닫기」 → 다 본 것 — 다시 안 뜬다
      await page.click('#modal .btn-row .btn'); await page.waitForTimeout(300);
      const c4 = await page.evaluate(() => ({ t: window.__s2pz.featTick(), modal: !document.getElementById('modal').classList.contains('hidden'), band: !!document.getElementById('feat'), seen: JSON.parse(localStorage.getItem('ifu.s2.feat') || '[]').filter((x) => ['party', 'pvp', 'ex'].includes(x)).length }));
      ok(c4.t === false && !c4.modal && !c4.band && c4.seen === 3, `v837 ${VW}x${VH} 「닫기」 → 셋 다 본 것 · 다시 안 뜬다`, JSON.stringify(c4));
      // 하나만 밀렸으면 전처럼 띠(구멍 · 가 보기)
      await page.evaluate(() => { localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id).filter((x) => x !== 'ex'))); window.__s2pz.featReset(); });
      const c5 = await until(page, () => { window.__s2pz.featTick(); return { band: document.getElementById('feat')?.dataset.id || '', modal: !document.getElementById('modal').classList.contains('hidden') }; }, (v) => !!v.band);
      ok(c5.band === 'ex' && !c5.modal, `v837 ${VW}x${VH} 하나만 밀렸으면 전처럼 띠`, JSON.stringify(c5));
      ok(errs.length === 0, `v837 ${VW}x${VH} 기능 소개 — 오류 없음`, errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p838')) {
    console.log('— v838 이미 깬 칸 — 사냥 칸 ↔ 최고 칸');
    for (const [VW, VH, rot] of [[844, 390], [568, 320], [390, 844, 1]]) {
      const tag = `v838 ${VW}×${VH}`, ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const until = async (f, arg, ms = 6000) => { const t = Date.now(); let v; do { v = await page.evaluate(f, arg); if (v && v.go) return v; await page.waitForTimeout(80); } while (Date.now() - t < ms); return v; };
      // 준비 — Lv 65 · 8장 4칸에서 사냥 · 최고 칸 9장 7칸(몹 13마리를 잡아 둔 채 기다리는 중)
      await page.evaluate(() => { const S = window.__s2, g = S.g, T = g.stage(); g.S.auto = true; g.S.hero.lv = 65; g.dirtyStats = true; g.power = () => 20000; Object.assign(T, { idx: 74, top: 87, kills: 5, tk: 13, home: 74, failIdx: 74, failLv: 65, failPw: 19900, auto: true }); });
      const hud = () => { const $ = (i) => document.getElementById(i), sp = $('sp').getBoundingClientRect(), r = document.createRange(); r.selectNodeContents($('sp-txt')); const t = r.getBoundingClientRect(), rot = document.documentElement.classList.contains('rot'), w = (q) => (rot ? q.height : q.width), bb = $('btn-boss'); return { go: $('sp').classList.contains('wait') && !bb.classList.contains('hidden') && /최고/.test(bb.textContent), sp: $('sp-txt').textContent, fit: w(t) <= w(sp) + 1, wait: $('sp').classList.contains('wait'), bb: bb.textContent, vis: !!bb.offsetHeight, pulse: bb.classList.contains('ready'), idx: window.__s2.g.stage().idx }; };
      const h1 = await until(hud); ok(h1.go && /전투력 895/.test(h1.sp) && h1.fit && h1.vis && !h1.pulse && h1.bb === '최고 칸 도전', `${tag} 사냥 칸 — 다시 도전할 전투력 · 「최고 칸 도전」 단추(기다리는 동안엔 안 반짝임)`, JSON.stringify(h1));
      await page.screenshot({ path: path.join(OUT, `s2-farm838-${VW}.png`) });
      // 지도 — 어디에 언제 도전하는지
      await page.evaluate(() => window.__s2.openKey('content:3')); await page.waitForSelector('#wb .row');
      const m1 = await page.evaluate(() => { const d = [...document.querySelectorAll('#wb .row')].find((r) => /두목 자동 도전/.test(r.textContent)), q = d?.querySelector('.desc'); return { t: q?.textContent || '', fit: !!q && q.scrollWidth <= q.clientWidth + 1 && q.scrollHeight <= q.clientHeight + 1 }; });
      ok(/^잘 잡히는 칸에서 사냥 — 전투력 2만 895이나 레벨업이면 9장 7칸에 도전해요$/.test(m1.t) && m1.fit, `${tag} 지도 — 어느 칸에 언제 도전하러 가는지`, JSON.stringify(m1));
      // 지도의 장 목록에서 고른 칸 — 머문다
      const p1 = await page.evaluate(async () => { const Z = (n) => new Promise((r) => setTimeout(r, n)), g = window.__s2.g, T = g.stage(), prev = [...document.querySelectorAll('#wb .btn, #wb button')].find((x) => /◀ 앞 칸/.test(x.textContent)); prev.click(); await Z(1700); const d = [...document.querySelectorAll('#wb .row')].find((r) => /두목 자동 도전/.test(r.textContent)); return { idx: T.idx, pin: T.pin, t: d?.querySelector('.desc')?.textContent || '' }; });
      ok(p1.idx === 73 && p1.pin === 73 && /^고른 칸에서 사냥 — /.test(p1.t), `${tag} 「◀ 앞 칸」 — 고른 칸에 머문다`, JSON.stringify(p1));
      await page.evaluate(() => { document.getElementById('panel-close').click(); const g = window.__s2.g, T = g.stage(); g.goStage(87); Object.assign(T, { idx: 74, kills: 5, tk: 13, home: 74, pin: 0, push: 0, failIdx: 74, failLv: 65, failPw: 19900 }); });
      // 단추를 누르면 최고 칸으로 — 모자란 몹 수를 알려 준다
      await until(hud); await page.click('#btn-boss'); const t1 = await until(() => { const g = window.__s2.g, T = g.stage(), L = [...document.querySelectorAll('#toast > *')].map((x) => x.textContent); return { go: T.idx === 87 && L.some((x) => /9장 7칸 도전 — 몹 \d마리를 잡으면 두목/.test(x)), idx: T.idx, L, log: document.querySelector('#loglines div')?.textContent || '' }; });
      ok(t1.go, `${tag} 누르면 최고 칸으로 — 「9장 7칸 도전 — 몹 n마리를 잡으면 두목」`, JSON.stringify(t1));
      // 지면 결과 창 — 어디서 사냥하는지 · 「다시 도전」은 진 칸으로
      await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); T.kills = 20; T.failIdx = 0; g.challenge(); g.endChallenge(false); });
      const l1 = await until(() => { const r = document.getElementById('res'), t = r && !r.classList.contains('hidden') ? r.textContent : '', T = window.__s2.g.stage(); return { go: t.includes(`그동안은 ${Math.ceil(T.idx / 10)}장 ${(T.idx - 1) % 10 + 1}칸에서 사냥`), t: t.slice(0, 260), idx: T.idx, home: T.home }; });
      ok(l1.go && l1.idx < 87 && l1.idx === l1.home, `${tag} 진 창 — 「그동안은 n장 n칸에서 사냥」(v841 그때 고른 사냥 칸)`, JSON.stringify(l1)); await page.screenshot({ path: path.join(OUT, `s2-lose838-${VW}.png`) });
      await page.click('#ragain'); const r1 = await until(() => { const g = window.__s2.g; return { go: !!g.bossFight && g.bossFight.def.lv === 87, idx: g.stage().idx, lv: g.bossFight?.def.lv }; }); ok(r1.go && r1.idx === 87, `${tag} 「다시 도전」 — 진 칸 두목(사냥하던 칸이 아니라)`, JSON.stringify(r1));
      // 더 강해지면 저절로 — 알림 · 기록
      await page.evaluate(() => { const g = window.__s2.g, T = g.stage(); g.endChallenge(false); g.feed.length = 0; T.tk = 2; g.power = () => 21500; });
      const u1 = await until(() => { const g = window.__s2.g, T = g.stage(), L = [...document.querySelectorAll('#toast > *')].map((x) => x.textContent), G = [...document.querySelectorAll('#loglines div')].map((x) => x.textContent); return { go: T.idx === 87 && L.some((x) => x === '더 강해졌어요 — 9장 7칸에 다시 도전!') && G.some((x) => /더 강해졌어요 — 9장 7칸에 다시 도전/.test(x)), idx: T.idx, L, G }; });
      ok(u1.go, `${tag} 더 강해지면 저절로 최고 칸으로 — 「더 강해졌어요 — 9장 7칸에 다시 도전!」`, JSON.stringify(u1));
      // 이미 깬 장 두목을 손으로 다시 — 자동 진행이면 띠(강화석 · 뽑기권만 · 「은자 +0」 없음), 끄면 창(까닭 · 돌아온 칸)
      const again = (auto) => page.evaluate(async (auto) => { const Z = (n) => new Promise((r) => setTimeout(r, n)), S = window.__s2, g = S.g, T = g.stage(); S.opt.autoNext = auto; document.querySelectorAll('.sband').forEach((x) => x.remove()); if (g.bossFight) g.endChallenge(false); g.feed.length = 0;
        Object.assign(T, { idx: 74, kills: 5, home: 74, pin: 0, push: 0, back: 0, failIdx: 74, failLv: 65, failPw: 9e8 }); g.S.chb = { ...(g.S.chb || {}), 5: 1 }; (g.S.chbDay ??= {})[5] = ''; g.goStage(50); T.kills = 20;
        let on = false; for (let i = 0; i < 40 && !on; i++) { await Z(50); on = !!g.bossFight; } await Z(200); const sub = document.getElementById('contest-sub')?.textContent || ''; if (on) g.endChallenge(true); await Z(500);
        const R = document.getElementById('res'), w = R.classList.contains('open') ? R.textContent.replace(/\s+/g, ' ') : '', d = document.querySelector('.sband')?.textContent || ''; return { on, sub, w, d, idx: T.idx, kills: T.kills, wait: !g.autoReady() }; }, auto);
      const c1 = await again(true); ok(c1.on && /5장 두목 격파/.test(c1.d) && /\+5\+60$/.test(c1.d) && !c1.w && c1.idx === 74 && c1.wait, `${tag} 장 두목 다시 깨기 — 띠에 뽑기권 5 · 강화석 60만(은자 +0 없음) · 사냥하던 칸으로`, JSON.stringify(c1));
      const c2 = await again(false); ok(c2.on && /이미 깬 칸 — 칸 보상은 처음 깰 때 한 번/.test(c2.w) && /8장 4칸으로 돌아왔어요/.test(c2.w) && /사냥 계속/.test(c2.w) && !/은자/.test(c2.w), `${tag} 자동 진행을 끄면 창 — 까닭 · 돌아온 칸`, JSON.stringify(c2)); await page.screenshot({ path: path.join(OUT, `s2-again838-${VW}.png`) });
      await page.evaluate(() => { document.getElementById('rout')?.click(); window.__s2.opt.autoNext = true; });
      // 뽑기 창 — 뽑기권이 어디서 오는지
      await page.evaluate(() => window.__s2.openKey('gear:1')); await page.waitForSelector('#wb .gch .note');
      const g1 = await page.evaluate(() => { const n = document.querySelector('#wb .gch .note'); return { t: n.textContent, fit: n.scrollWidth <= n.clientWidth + 1 }; }); ok(/새 칸을 깰 때 · 사냥 80마리마다\(지금 \d+\)/.test(g1.t) && g1.fit && !errs.length, `${tag} 뽑기 창 — 뽑기권이 들어오는 곳`, JSON.stringify([g1, errs]));
      await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p839')) {
    console.log('— v839 돌아온 날 받기를 한 장으로');
    for (const [VW, VH, rot] of [[844, 390, false], [568, 320, false], [390, 844, true]]) {
      const tag = `v839 ${VW}×${VH}`, ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true, isMobile: rot }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2sum = true; }); const page = await ctx.newPage(); page.setDefaultTimeout(8000); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(600);
      // hrs시간 전에 닫은 저장으로 바꿔 다시 연다 — day 1이면 어제 하던 무인(출석 전 · 어제 사진) · n 출석한 날 수
      const reopen = async (o) => {
        await page.evaluate((o) => { const S = window.__s2, g = S.g, dk = S.dayKeyT(), T = Date.now() - Math.round(o.hrs * 3600000); if (g.bossFight) g.endChallenge(false); g.stage().auto = false; localStorage.setItem('ifu.s2.coach', 'done'); if (o.ask) localStorage.removeItem('ifu-s2-agAsk');
          g.S.newsV = 99999; g.S.hero.lv = o.lv; g.dirtyStats = true; g.S.offline.pending = null; g.S.att = { n: o.n, last: o.day ? dk - o.day : dk, cycle: 0 };
          if (o.day) { g.S.daySnap = { day: dk - o.day, lv: Math.max(1, o.lv - 3), pw: Math.round(g.power() / 1.25), kills: 10, top: 1, gold: 0 }; g.S.steps = [{ ...g.S.daySnap }]; g.stage().top = Math.max(g.stage().top, 5); delete g.S.daySum; }
          if (o.mail) g.mailPush('gift', '시험 선물', { 'item:stone': 7 });
          S.freeze(); g.now = T; g.S.offline.lastSeen = g.S.offline.clockMax = T; localStorage.setItem('ifu.s2.save', g.save()); localStorage.setItem('ifu.s2.save.at', String(T)); }, o);
        await page.reload({ waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .ret', { timeout: 9000 }).catch(() => {}); await page.waitForTimeout(1100); };
      const look = () => page.evaluate(() => { const M = document.getElementById('modal'), sh = M.querySelector('.sheet'), T = (q) => sh.querySelector(q)?.textContent || '', R = sh.getBoundingClientRect(), bs = [...sh.querySelectorAll('.btn-row .btn')], inV = (r) => r.left >= -1 && r.top >= -1 && r.right <= innerWidth + 1 && r.bottom <= innerHeight + 1;
        return { h: M.classList.contains('hidden') ? '' : T('h2'), at: T('.ra-t b'), atS: T('.ra-t small'), n: sh.querySelectorAll('.ra-g i').length, got: sh.querySelectorAll('.ra-g .got').length, today: sh.querySelectorAll('.ra-g .today').length, rc: T('.ln-rc'), sum: T('.ln-sum'), ask: !!sh.querySelector('#ret-agon'), back: !!sh.querySelector('.ret-back'), btns: bs.map((x) => x.textContent).join('|'),
          over: sh.scrollHeight - sh.clientHeight, inV: inV(R) && bs.every((x) => inV(x.getBoundingClientRect()) && x.offsetHeight >= 34), cut: [...sh.querySelectorAll('h2, .ra-t b, .ra-t small, .ret-n, .ret-t span, .ret-ln b, .btn')].filter((e) => e.scrollWidth > e.clientWidth + 1).map((e) => e.textContent) }; });
      const st = () => page.evaluate(() => { const g = window.__s2.g, M = document.getElementById('modal'); return { pend: !!g.S.offline.pending, can: g.canAttend(), n: g.S.att.n, left: window.__s2.rcNames().filter((x) => x !== '길잡이' && x !== '업적'), sum: !!g.S.daySum, win: M.classList.contains('hidden') ? '' : (M.querySelector('h2')?.textContent || '?'), seal: M.querySelector('.ra-g .stamp .seal')?.textContent || '', toast: document.getElementById('toast').textContent, gold: g.S.wallet.gold, stone: g.S.wallet['item:stone'] || 0 }; });
      const watch = async (ms) => { const seen = []; const t0 = Date.now(); while (Date.now() - t0 < ms) { const w = (await st()).win; if (w && seen.at(-1) !== w) seen.push(w); await page.waitForTimeout(150); } return seen; };
      // 가) 이튿날(20시간 뒤) — 한 장에 방치 보상 · 출석 5일째 · 받을 보상 · 어제보다. 한 번 누르면 도장이 찍히고 저절로 닫힌다
      await reopen({ hrs: 20, day: 1, lv: 40, n: 4, mail: true }); const a = await look(); await page.screenshot({ path: path.join(OUT, `s2-v839-ret-${VW}.png`) });
      ok(a.h === '돌아오셨군요' && a.at === '출석 5일째' && a.atS === '시간 티켓 4' && a.n === 7 && a.got === 4 && a.today === 1 && /^받을 보상 \d+개.*우편/.test(a.rc) && /^어제보다레벨 \+3 · 전투력 \+[\d.]+% · 4칸 더 멀리$/.test(a.sum) && a.btns === '받고 오늘 할 일까지|모두 받기', `${tag} 이튿날 카드 한 장 — 방치 보상 · 출석 5일째 · 받을 보상 · 어제보다`, JSON.stringify(a));
      ok(a.over <= 1 && a.inV && !a.cut.length, `${tag} 카드가 넘치지 않고 단추가 화면 안 · 잘린 글자 없음`, JSON.stringify([a.over, a.inV, a.cut]));
      const s0 = await st(); await page.click('#modal .btn-row .btn.primary'); await page.waitForTimeout(120); const s1 = await st(); await page.waitForSelector('#modal', { state: 'hidden', timeout: 3000 }).catch(() => {}); const s2 = await st(), w = await watch(3200);
      ok(s0.pend && s0.can && !s1.pend && !s1.can && s1.n === 5 && s1.seal === '받음' && s1.win === '돌아오셨군요', `${tag} 누르는 순간 다 받고 오늘 칸에 도장`, JSON.stringify([s0, s1]));
      ok(!s2.win && !s2.left.length && !s2.sum && s2.stone >= s0.stone + 7 && /모두 받았어요 — 은자 \+/.test(s2.toast) && !w.length, `${tag} 한 번으로 끝 — 저절로 닫히고 · 남은 보상 0 · 뒤따라 뜨는 창 없음`, JSON.stringify([s2, w]));
      // 나) 같은 날 또 돌아오면 — 출석 줄 없이 · 누르면 바로 닫힌다
      await reopen({ hrs: 2, day: 0, lv: 40, n: 5 }); const c = await look(); await page.click('#modal .btn-row .btn.primary'); await page.waitForTimeout(200); const c1 = await st();
      ok(c.h === '돌아오셨군요' && !c.at && c.btns === `받고 한 번에 키우기|${c.rc ? '모두 받기' : '받기'}` && !c1.win && !c1.pend && c1.n === 5, `${tag} 같은 날 다시 — 출석 줄 없음 · 바로 닫힘`, JSON.stringify([c, c1]));
      // 다) 잠깐 비웠다 온 새 날 — 방치 보상 없이 「오늘의 출석」 · 두 번 눌러도 한 번만
      await reopen({ hrs: 0, day: 1, lv: 20, n: 20 }); const d = await look(); await page.screenshot({ path: path.join(OUT, `s2-v839-day-${VW}.png`) });
      await page.evaluate(() => { const x = document.querySelector('#modal .btn-row .btn.primary'); x.click(); x.click(); }); await page.waitForTimeout(150); const d1 = await st();
      ok(d.h === '오늘의 출석' && d.at === '출석 21일째' && d.atS === '강화석 200 · 장비 뽑기권 20' && d.got === 6 && d.btns === '모두 받기' && d.over <= 1 && d.inV && !d.cut.length && !d1.win && d1.n === 21 && !d1.can, `${tag} 방치 보상이 없는 새 날 — 「오늘의 출석」 · 두 번 누르면 바로 닫히고 한 번만 받는다`, JSON.stringify([d, d1]));
      // 라) 가장 긴 카드 — 열흘 만에(선물 줄) · 28일째(장비 · 칭호) · 자동 성장 묻기까지
      await reopen({ hrs: 240, day: 10, lv: 40, n: 27, mail: true, ask: true }); const e = await look(); await page.screenshot({ path: path.join(OUT, `s2-v839-long-${VW}.png`) });
      ok(e.back && e.ask && /^출석 28일째$/.test(e.at) && e.atS === '보품 장비 · 칭호' && !e.sum && e.over <= 1 && e.inV && !e.cut.length, `${tag} 가장 긴 카드도 넘치지 않는다 — 열흘 만에 · 28일째 · 자동 성장 묻기`, JSON.stringify(e));
      // 마) 받고 오늘 할 일까지 — 다 받고 결과 창 하나
      await page.click('#modal .btn-row .btn >> nth=0'); await page.keyboard.press('Escape'); const td = await page.waitForSelector('#modal:not(.hidden) .td-sum', { timeout: 15000 }).then(() => true, () => false); const e1 = await st();
      ok(td && e1.win === '오늘 할 일' && !e1.pend && !e1.can && e1.n === 28, `${tag} 「받고 오늘 할 일까지」 → 다 받고 결과 창 하나(급히 한 번 더 눌러도)`, JSON.stringify(e1));
      ok(errs.length === 0, `${tag} 콘솔 오류 없음`, errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
    // 바) 켜 둔 채 날이 바뀌었는데 손이 안 닿은 지 오래면 — 창을 띄우지 않는다(열린 창이 절전을 막는다) · 손이 닿으면 그때
    { const ctx = await b.newContext({ viewport: { width: 740, height: 360 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); await ctx.addInitScript(() => { window.__s2sum = true; });
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(500);
      const win = () => page.evaluate(() => (document.getElementById('modal').classList.contains('hidden') ? '' : document.querySelector('#modal h2')?.textContent || '?'));
      await page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; if (g.bossFight) g.endChallenge(false); g.S.daySum = { from: { day: 1, lv: 1, pw: 100, kills: 1, top: 1 }, to: { day: 2, lv: 2, pw: 120, kills: 9, top: 1 } }; S.saverIdleT(90000); S.dayTick(); }); await page.waitForTimeout(300); const x0 = await win();
      await page.mouse.click(370, 150); await page.evaluate(() => window.__s2.dayTick()); await page.waitForTimeout(300); const x1 = await win(); await page.click('#modal .btn-row .btn.primary'); await page.waitForSelector('#modal', { state: 'hidden', timeout: 3000 }).catch(() => {});
      // 이미 출석한 날이면 띄울 것이 없다 — 사진만 치운다
      await page.evaluate(() => { const S = window.__s2, g = S.g; g.S.daySum = { from: { day: 1, lv: 1, pw: 100, kills: 1, top: 1 }, to: { day: 2, lv: 2, pw: 120, kills: 9, top: 1 } }; S.dayTick(); }); await page.waitForTimeout(300); const x2 = [await win(), await page.evaluate(() => !!window.__s2.g.S.daySum)];
      ok(!x0 && x1 === '오늘의 출석' && !x2[0] && !x2[1] && !errs.length, 'v839 켜 둔 채 날이 바뀐 카드 — 자리를 비운 사이엔 안 뜨고 손이 닿으면 · 이미 출석했으면 안 뜬다', JSON.stringify([x0, x1, x2, errs]));
      await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p840')) {
    console.log('— v840 첫 접속의 벽 — 연장전 · 5분 뒤 다시 · 지난번보다');
    for (const [VW, VH] of [[844, 390], [568, 320], [390, 844]]) {
      const tag = `v840 ${VW}×${VH}`, ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const until = async (f, arg, ms = 6000) => { const t = Date.now(); let v; do { v = await page.evaluate(f, arg); if (v && v.go) return v; await page.waitForTimeout(60); } while (Date.now() - t < ms); return v; };
      // 라) 전투력 알림 — 전투력 숫자 · 사냥터 이름 · Stage 줄을 덮지 않는다(튀어 오르는 동안까지 · 긴 수도)
      const pn = await page.evaluate(async () => { const bx = (i) => document.getElementById(i).getBoundingClientRect(), hit = (a, b) => Math.min(Math.min(a.right, b.right) - Math.max(a.left, b.left), Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top)), out = [];
        for (const [a, z] of [[3700, 3823], [1e6, 1123456], [1e7, 22340000], [3.6e9, 2365440000], [2e4, 24e8]]) { const d = window.__s2.pwT(a, z); let tc = -999, pw = -999; const t = performance.now(); while (performance.now() - t < 420 && d.isConnected) { await new Promise((r) => requestAnimationFrame(r)); const q = d.getBoundingClientRect(); tc = Math.max(tc, hit(q, bx('tc'))); pw = Math.max(pw, hit(q, bx('pw'))); } const q = d.getBoundingClientRect(); out.push([d.textContent, Math.round(tc), Math.round(pw), q.left >= 0 && q.top >= 0 && q.width > 20]); } return out; });
      ok(pn.length === 5 && pn.every((x) => x[1] <= 0 && x[2] <= 3 && x[3]), `${tag} 전투력 알림이 전투력 숫자 · 사냥터 이름 · Stage 줄을 덮지 않는다`, JSON.stringify(pn));
      // 가) 연장전 — 가운데 큰 글자 · 두목 줄 「연장전 · 남은 n초」 · 기록
      const boss = (p, left) => page.evaluate(([p, left]) => { const g = window.__s2.g, T = g.stage(); if (g.bossFight) g.endChallenge(false); g.feed.length = 0; document.getElementById('rout')?.click(); Object.assign(T, { idx: 48, top: 48, kills: 20, auto: true, pin: 0, push: 0, failIdx: 0, failTo: 0 }); g.challenge(); const F = g.bossFight, m = F.mobs.find((x) => x.kind === 'boss'); m.hp = Math.round(m.st.hp * p / 1000); F.t = F.limitMs - left; }, [p, left]);
      await boss(119, 300);
      const o1 = await until(() => { const n = document.querySelector('.cbban.over'), H = document.getElementById('contest-hud'), sub = document.getElementById('contest-sub'), r = n?.getBoundingClientRect(); return { go: !!n && H.classList.contains('over') && /^연장전/.test(sub.textContent), t: n?.textContent || '', sub: sub.textContent, fit: sub.scrollWidth <= sub.clientWidth + 1, inV: !!r && r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight, log: [...document.querySelectorAll('#loglines div')].map((x) => x.textContent).join('|') }; });
      ok(o1.go && /^연장전!두목 체력 1[12]% — 12초 더$/.test(o1.t) && /^연장전 · 남은 1[012]초 · /.test(o1.sub) && o1.inV && /연장전 — 두목 체력 1[12]% 남아 12초 더/.test(o1.log), `${tag} 연장전 — 큰 글자 · 「연장전 · 남은 n초」 · 기록`, JSON.stringify(o1));
      await page.waitForTimeout(250); await page.screenshot({ path: path.join(OUT, `s2-over840-${VW}.png`) });
      // 나) 지면 — 지난번보다 얼마나 더 깎았는지(창 · 다른 창을 보는 중이면 알림 한 줄)
      const lose = (prev, p, win) => page.evaluate(async ([prev, p, win]) => { const Z = (n) => new Promise((r) => setTimeout(r, n)), S = window.__s2, g = S.g, T = g.stage(); if (g.bossFight) g.endChallenge(false); g.feed.length = 0; await Z(120); document.getElementById('rout')?.click(); S.opt.autoNext = !!win; if (win) S.openKey('gear:0'); else document.getElementById('panel-close')?.click(); await Z(250); g.feed.length = 0; document.getElementById('toast').textContent = '';
        Object.assign(T, { idx: 48, top: 48, kills: 20, auto: true, pin: 0, push: 0, failIdx: 0, lost: prev ? [48, prev] : 0 }); g.challenge(); const m = g.bossFight.mobs.find((x) => x.kind === 'boss'); m.hp = Math.round(m.st.hp * p / 1000); g.endChallenge(false); await Z(500);
        const R = document.getElementById('res'), q = R.classList.contains('open') ? R.querySelector('.rmeta') : null, M = q?.querySelector('.rmore'); return { open: !!q, more: M?.textContent || '', fit: !q || q.scrollWidth <= q.clientWidth + 1, toast: document.getElementById('toast').textContent }; }, [prev, p, win]);
      const l1 = await lose(31, 199, false); ok(l1.open && l1.more === '지난번보다 11%p 더' && l1.fit, `${tag} 진 창 — 지난번보다 11%p 더`, JSON.stringify(l1)); await page.screenshot({ path: path.join(OUT, `s2-more840-${VW}.png`) });
      const l2 = await lose(12, 199, false), l3 = await lose(0, 199, false); ok(l2.open && !l2.more && l3.open && !l3.more, `${tag} 덜 깎았거나 처음이면 그 말은 없다`, JSON.stringify([l2, l3]));
      const l4 = await lose(31, 199, true); ok(!l4.open && /두목에게 졌어요 — 두목 체력 20% 남음 · 지난번보다 11%p 더 깎았어요/.test(l4.toast), `${tag} 창을 보는 중에 지면 알림 한 줄에`, JSON.stringify(l4));
      await page.evaluate(() => { document.getElementById('panel-close').click(); document.getElementById('rout')?.click(); });
      // 다) 쓰러져 물러남 — 알림 · 위 줄에 남은 시간 · 지도 줄 · 때가 되면 「숨을 골랐어요」
      await page.evaluate(() => { const S = window.__s2, g = S.g, T = g.stage(); if (g.bossFight) g.endChallenge(false); g.feed.length = 0; document.getElementById('toast').textContent = ''; g.S.hero.lv = 65; g.dirtyStats = true; g.power = () => 20000; Object.assign(T, { idx: 74, top: 87, kills: 5, tk: 13, home: 74, pin: 0, push: 0, cap: 75, failIdx: 74, failLv: 65, failPw: 19900, auto: true, failTo: g.now + 250000 }); g.feed.push({ k: 'retreat', from: 87, idx: 74, slow: false, farm: false }); });
      const w1 = await until(() => { const $ = (i) => document.getElementById(i), r = document.createRange(); r.selectNodeContents($('sp-txt')); const t = r.getBoundingClientRect(), s = $('sp').getBoundingClientRect(), rot = document.documentElement.classList.contains('rot'), w = (q) => (rot ? q.height : q.width); return { go: /뒤 다시 도전$/.test($('sp-txt').textContent), sp: $('sp-txt').textContent, fit: w(t) <= w(s) + 1, wait: $('sp').classList.contains('wait'), bar: parseFloat($('sp-fill').style.width), toast: $('toast').textContent, log: $('loglines').textContent }; });
      ok(w1.go && /^(Stage 4\/10 · )?4:\d\d 뒤 다시 도전$/.test(w1.sp) && w1.fit && w1.wait && w1.bar > 12 && w1.bar < 40 && /잘 잡히는 칸으로 돌아왔어요 — 5분 뒤 다시 도전해요/.test(w1.toast), `${tag} 쓰러져 물러나면 — 위 줄에 남은 시간 · 알림`, JSON.stringify(w1));
      await page.screenshot({ path: path.join(OUT, `s2-back840-${VW}.png`) });
      await page.evaluate(() => window.__s2.openKey('content:3')); await page.waitForSelector('#wb .row');
      const m1 = await page.evaluate(() => { const d = [...document.querySelectorAll('#wb .row')].find((r) => /두목 자동 도전/.test(r.textContent)), q = d?.querySelector('.desc'); return { t: q?.textContent || '', fit: !!q && q.scrollWidth <= q.clientWidth + 1 && q.scrollHeight <= q.clientHeight + 1 }; });
      ok(/^잘 잡히는 칸에서 사냥 — 5분 뒤나 전투력 2만 895이나 레벨업이면 9장 7칸에 도전해요$/.test(m1.t) && m1.fit, `${tag} 지도 — 5분 뒤에도 다시 간다는 말`, JSON.stringify(m1));
      await page.evaluate(() => { document.getElementById('panel-close').click(); document.getElementById('toast').textContent = ''; const g = window.__s2.g; g.stage().failTo = g.now + 400; });
      const u1 = await until(() => { const g = window.__s2.g, T = g.stage(), L = [...document.querySelectorAll('#toast > *')].map((x) => x.textContent); return { go: T.idx === 87 && L.includes('숨을 골랐어요 — 9장 7칸에 다시 도전!'), idx: T.idx, kills: T.kills, L }; });
      ok(u1.go && u1.kills >= 13 && !errs.length, `${tag} 때가 되면 저절로 — 「숨을 골랐어요 — 9장 7칸에 다시 도전!」 · 잡아 둔 13마리부터`, JSON.stringify([u1, errs]));
      await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p841')) {
    console.log('— v841 사냥 칸을 다시 고르면');
    for (const [VW, VH] of [[844, 390], [390, 844]]) {
      const tag = `v841 ${VW}×${VH}`, ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const Z = (n) => new Promise((r) => setTimeout(r, n)), g = window.__s2.g, T = g.stage(), L = () => [...document.querySelectorAll('#loglines div')].map((d) => d.textContent), sp = () => document.getElementById('sp-txt').textContent, name = () => document.getElementById('tc').textContent;
        g.S.hero.lv = 65; g.dirtyStats = true; Object.assign(T, { idx: 62, top: 90, home: 62, kills: 5, pin: 0, push: 0, cap: 0, auto: true, failIdx: 62, failLv: 99, failPw: 9e12, failTo: 0 }); await Z(400); const n0 = document.querySelectorAll('#toast > *').length;
        g.farmPick = () => 75; g.farmMove(); await Z(500); const a = { idx: T.idx, home: T.home, log: L(), sp: sp(), name: name() }; g.farmPick = () => 58; g.farmMove(); await Z(500); const b2 = { idx: T.idx, log: L(), sp: sp(), name: name() }; g.farmPick = () => 58; const mv = g.farmMove(); T.pin = 58; g.farmPick = () => 70; const pin = g.farmMove(); await Z(200);
        return { a, b2, mv, pin, idx: T.idx, toast: [...document.querySelectorAll('#toast > *')].map((x) => x.textContent), n0 }; });
      const n1 = (r.a.log || []).filter((x) => /에서 사냥해요/.test(x)).length, n2 = (r.b2.log || []).filter((x) => /에서 사냥해요/.test(x)).length;
      ok(r.a.idx === 75 && r.a.home === 75 && r.a.log[0] === '더 강해져서 8장 5칸에서 사냥해요' && n1 === 1 && /Stage 5\/10/.test(r.a.sp), `${tag} 더 앞선 칸으로 — 기록 한 줄 · 위 줄의 칸`, JSON.stringify(r.a));
      ok(r.b2.idx === 58 && r.b2.log[0] === '6장 8칸에서 사냥해요 — 더 잘 잡히는 칸이에요' && n2 === 1 && !r.toast.some((x) => /사냥해요/.test(x)), `${tag} 더 잘 잡히는 칸으로 — 줄이 쌓이지 않고 알림도 안 뜬다`, JSON.stringify([r.b2, r.toast]));
      ok(r.mv === false && r.pin === false && r.idx === 58 && !errs.length, `${tag} 같은 칸 · 직접 고른 칸이면 옮기지 않는다`, JSON.stringify([r.mv, r.pin, r.idx, errs]));
      await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p842')) {
    console.log('— v842 알림 차례');
    for (const [VW, VH] of [[844, 390], [568, 320], [390, 844]]) {
      const tag = `v842 ${VW}×${VH}`, ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true, isMobile: VH > VW }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.addInitScript(() => { window.__s2feat = true; }); const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const Z = (n) => new Promise((r) => setTimeout(r, n)), S = window.__s2, g = S.g, T = g.stage(), M = document.getElementById('modal');
        document.querySelector('#coach .co-skip')?.click(); localStorage.setItem('ifu.s2.coach', 'done'); T.auto = false; if (g.bossFight) g.bossFight = null; g.S.hero.lv = 40; g.dirtyStats = true; g.S.newsV = 99999; g.S.att = { n: 3, last: S.dayKeyT(), cycle: 0 };
        localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id))); window.__s2pz.featReset(); await Z(300); S.retTest(8 * 3600e3); for (let i = 0; i < 40 && !M.querySelector('.ret'); i++) await Z(100);
        const look = () => ({ t: [...document.querySelectorAll('#toast > *')].map((x) => x.textContent), a: document.querySelectorAll('.achpop').length, f: !!document.querySelector('#feat'), m: !M.classList.contains('hidden') });
        for (const t of document.querySelectorAll('#toast > *')) t.remove();
        localStorage.setItem('ifu.s2.feat', JSON.stringify(window.__s2pz.featList().map((f) => f.id).filter((x) => x !== 'realm'))); window.__s2pz.featReset();   // 카드 뒤에서 기능 소개 하나가 기다린다
        g.feed.push({ k: 'fest-left', cost: 690, give: { 'ticket:gear': 12, 'item:stone': 100 } }, { k: 'push', from: 20, idx: 30, rest: true }, { k: 'ach', id: Object.values(g.books.ach ? Object.fromEntries(g.books.ach.defs) : {})[0]?.id });
        const open0 = look().m, over = []; for (let i = 0; i < 20; i++) { await Z(100); const l = look(); if (l.t.length || l.a || l.f) over.push(l); }
        const held = S.late().map((x) => [x.k, x.keep]); S.toast('단추를 눌러 뜬 알림'); const now1 = look().t; for (const t of document.querySelectorAll('#toast > *')) t.remove();
        const L = []; M.querySelector('.btn-row .btn.primary').click(); let shut = 0, feat = 0; for (let i = 0; i < 260 && (i < 60 || S.late().length || look().t.length || look().a); i++) { await Z(100); const l = look(); if (l.f && !feat) feat = i; if (l.f && i - feat > 12) document.querySelector('#feat .co-skip')?.click(); if (l.m) continue; const k = `${l.t.map((x) => x.split(/ — /)[0]).join('+')}|${l.a ? '업적' : ''}|${l.f ? '소개' : ''}`; if (L.at(-1) !== k) L.push(k); }
        return { open0, over: over.slice(0, 2), held, now1, L, end: look() }; });
      ok(r.open0 && !r.over.length && r.held.length === 2 && r.held.some(([k, keep]) => /지난 축제/.test(k) && keep), `${tag} 돌아옴 카드가 떠 있는 동안 — 저절로 뜨는 알림 · 업적 띠 · 기능 소개가 카드를 덮지 않는다`, JSON.stringify([r.open0, r.over, r.held]));
      ok(r.now1.length === 1 && r.now1[0] === '단추를 눌러 뜬 알림', `${tag} 단추를 눌러 뜨는 알림은 그대로 바로`, JSON.stringify(r.now1));
      const two = r.L.filter((k) => { const [t, a, f] = k.split('|'); return (t ? t.split('+').length : 0) + !!a + !!f > 1; }), seen = r.L.join(' ');
      ok(!two.length && /지난 축제에서 남은 물건/.test(seen) && /소개/.test(seen) && /업적/.test(seen) && seen.indexOf('소개') < seen.indexOf('지난 축제') && !errs.length, `${tag} 닫힌 뒤에는 하나씩 — 기능 소개 먼저, 미뤄 둔 알림 · 업적은 그다음`, JSON.stringify([r.L, two, errs]));
      const q = await page.evaluate(async () => { const Z = (n) => new Promise((r) => setTimeout(r, n)), S = window.__s2, g = S.g, M = document.getElementById('modal'); S.retTest(8 * 3600e3); for (let i = 0; i < 40 && !M.querySelector('.ret'); i++) await Z(100); for (const t of document.querySelectorAll('#toast > *')) t.remove();
        g.feed.push({ k: 'push', from: 20, idx: 30, rest: true }, { k: 'fest-left', cost: 5, give: { 'item:stone': 1 } }); await Z(300); const n = S.late().length; for (const x of S.late()) x.at -= 30000; for (const b2 of M.querySelectorAll('.btn-row .btn.primary')) b2.click(); const seen = new Set(); for (let i = 0; i < 90; i++) { await Z(100); for (const t of document.querySelectorAll('#toast > *')) seen.add(t.textContent.split(' — ')[0]); } return { n, seen: [...seen], left: S.late().length }; });
      ok(q.n === 2 && !q.seen.some((x) => /숨을 골랐어요/.test(x)) && q.seen.some((x) => /지난 축제/.test(x)) && q.left === 0, `${tag} 오래 밀린 도전 알림은 버리고 · 물건이 들어온 알림은 남긴다`, JSON.stringify(q));
      await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '844' || x === 'p843')) {
    console.log('— v843 한 번에 키우기');
    for (const [VW, VH] of [[844, 390], [568, 320], [390, 844]]) {
      const tag = `v843 ${VW}×${VH}`, rot = VH > VW, ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true, isMobile: rot }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async (rot) => { const Z = (n) => new Promise((r) => setTimeout(r, n)), S = window.__s2, g = S.g, T = g.stage(), M = document.getElementById('modal'), o = {}, { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href);
        document.querySelector('#coach .co-skip')?.click(); localStorage.setItem('ifu.s2.coach', 'done'); S.freeze?.(); T.auto = false; g.bossFight = null; g.S.newsV = 99999; g.S.att = { n: 3, last: S.dayKeyT(), cycle: 0 };
        g.addExp(cumExp(48) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); T.idx = T.top = 50; g.S.hero.adv = 2; g.dirtyStats = true; const rich = () => { Object.assign(g.S.wallet, { gold: 9e6, 'item:stone': 300, 'ticket:gear': 40, 'ticket:weapon': 5, 'ticket:pal': 5, 'ticket:relic': 5 }); }; rich(); g.feed.length = 0;
        const row = () => document.querySelector('#wb .st-grow'), sheet = () => (M.classList.contains('hidden') ? null : M.querySelector('.sheet')), btn = (re) => [...M.querySelectorAll('.btn-row .btn')].find((x) => re.test(x.textContent)), fit = () => { const s = sheet(); if (!s) return 'none'; const R = s.getBoundingClientRect(); return [R.left >= -1 && R.right <= innerWidth + 1 && R.top >= -1 && R.bottom <= innerHeight + 1, s.scrollHeight - s.clientHeight, [...s.querySelectorAll('.gw-sum > div, .gw-pw b, .gw-pw small, .btn')].filter((x) => x.scrollWidth > x.clientWidth + 1).length].join(); };
        S.openKey('hero:0'); await Z(500); { const x = row(), q = x?.querySelector('.btn')?.getBoundingClientRect(), P = document.getElementById('panel-body').getBoundingClientRect(); o.row = [!!x, x?.querySelector('.desc')?.textContent, !!q && (rot ? q.left >= P.left - 1 && q.right <= P.right + 1 : q.bottom <= P.bottom + 1), q ? Math.round(Math.min(q.width, q.height)) : 0]; }
        const w0 = JSON.stringify(g.S.wallet); row().querySelector('.btn').click(); await Z(250); o.ask = [sheet()?.querySelector('h2')?.textContent, sheet()?.querySelectorAll('.op-do').length, fit()]; btn(/취소/).click(); await Z(200); o.no = [!sheet(), JSON.stringify(g.S.wallet) === w0];
        const p0 = g.power(); row().querySelector('.btn').click(); await Z(200); btn(/키우기/).click(); await Z(450); o.res = [g.power() > p0, sheet()?.querySelector('.gw-pw b')?.textContent, sheet()?.querySelectorAll('.gw-sum > div').length, fit(), g.S.wallet['ticket:gear'], document.querySelectorAll('#lootbox .loot').length, document.querySelectorAll('.pwpop').length]; btn(/확인/).click(); await Z(300); o.after = [!sheet(), row()?.textContent || '', g.statPts()];
        rich(); S.openKey('hero:0'); await Z(250); row().querySelector('.btn').click(); await Z(350); o.second = [!!sheet()?.querySelector('.gw-pw'), !!M.querySelector('#gw-agon')]; M.querySelector('#gw-agon').click(); await Z(150); btn(/확인/).click(); rich(); S.openKey('hero:0'); await Z(250); o.auto = [!row(), JSON.parse(localStorage.getItem('ifu.s2.opt') || '{}').autoGrow ?? null];
        return o; }, rot);
      ok(r.row[0] && /뽑기.*강화.*스탯/.test(r.row[1]) && !/장비 뽑기/.test(r.row[1]) && r.row[2] && r.row[3] >= 32, `${tag} 캐릭터 창 맨 위에 — 지금 올릴 것과 단추가 밀지 않아도 보인다`, JSON.stringify(r.row));
      ok(r.ask[0] === '한 번에 키우기' && r.ask[1] === 3 && r.ask[2] === 'true,0,0' && r.no[0] && r.no[1], `${tag} 처음 한 번은 무엇을 쓰는지 묻는다 · 취소하면 그대로`, JSON.stringify([r.ask, r.no]));
      ok(r.res[0] && /^전투력 \+[\d.]+%$/.test(r.res[1]) && r.res[2] >= 6 && r.res[3] === 'true,0,0' && !r.res[4] && !r.res[5] && !r.res[6] && r.after[0] && !r.after[1] && r.after[2] === 0, `${tag} 한 번에 — 결과 한 장(넘침 없음 · 들판 알림이 창을 덮지 않음) · 뒤엔 줄이 사라진다`, JSON.stringify([r.res, r.after]));
      ok(r.second[0] && r.second[1] && r.auto[0] && !errs.length, `${tag} 두 번째부터는 바로 · 「켜기」로 자동 성장을 켜면 단추는 없다`, JSON.stringify([r.second, r.auto, errs])); await ctx.close();
    }
    { const ctx = await b.newContext({ viewport: { width: 568, height: 320 }, serviceWorkers: 'block', hasTouch: true }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const Z = (n) => new Promise((r) => setTimeout(r, n)), S = window.__s2, g = S.g, T = g.stage(), M = document.getElementById('modal'), o = {}, { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href);
        document.querySelector('#coach .co-skip')?.click(); localStorage.setItem('ifu.s2.coach', 'done'); T.auto = false; g.bossFight = null; g.S.newsV = 99999; g.S.att = { n: 3, last: S.dayKeyT(), cycle: 0 }; g.addExp(cumExp(48) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); T.idx = T.top = 50; g.S.hero.adv = 2; g.dirtyStats = true;
        const btn = (re) => [...M.querySelectorAll('.btn-row .btn')].find((x) => re.test(x.textContent)), lose = async () => { T.auto = false; T.idx = T.top; T.kills = 999; g.challenge(); for (const m of g.bossFight.mobs) m.hp = m.st.hp * 0.4; g.endChallenge(false); for (let i = 0; i < 30 && !document.getElementById('rgrow'); i++) await Z(100); };
        Object.assign(g.S.wallet, { gold: 3e6, 'item:stone': 200, 'ticket:gear': 20 }); await lose(); { const L = [...document.querySelectorAll('#res .racts .btn')].map((x) => x.getBoundingClientRect()); o.one = L.length === 3 && L.every((q) => q.height < 46 && q.left >= 0 && q.right <= innerWidth); }
        document.getElementById('rgrow').click(); await Z(250); btn(/키우기/).click(); await Z(450); o.res = [!!M.querySelector('.gw-pw'), [...M.querySelectorAll('.btn-row .btn')].map((x) => x.textContent).join()]; btn(/다시 도전/).click(); await Z(400); o.go = [!!g.bossFight, g.stage().idx, M.classList.contains('hidden')]; g.bossFight = null;
        g.growAll(); Object.assign(g.S.wallet, { gold: 0, 'item:stone': 0, 'ticket:gear': 0 }); g.feed.length = 0; o.none = g.growCan().join(); await lose(); document.getElementById('rgrow').click(); await Z(400); o.win = [document.getElementById('panel').classList.contains('open'), M.classList.contains('hidden')]; return o; });
      ok(r.one && r.res[0] && r.res[1] === '닫기,다시 도전' && r.go[0] && r.go[1] === 50 && r.go[2], 'v843 진 창 「강해지기」 — 그 자리에서 키우고 「다시 도전」까지', JSON.stringify(r));
      ok(r.none === '' && r.win[0] && r.win[1] && !errs.length, 'v843 올릴 것이 없으면 전처럼 캐릭터 창', JSON.stringify([r.none, r.win, errs])); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '845' || x === 'p845')) {
    console.log('\n— v845 작은 화면 — 원정 카드 · 무공 변형 카드의 글이 칸 안에');
    for (const [VW, VH] of [[568, 320], [667, 375], [390, 844]]) {
      const tag = `v845 ${VW}×${VH}`, rot = VH > VW, ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', hasTouch: true, isMobile: rot }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async (rot) => { const Z = (n) => new Promise((r) => setTimeout(r, n)), S = window.__s2, g = S.g, T = g.stage(), o = {}, { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href);
        document.querySelector('#coach .co-skip')?.click(); localStorage.setItem('ifu.s2.coach', 'done'); S.freeze?.(); T.auto = false; g.bossFight = null; g.S.newsV = 99999; g.S.att = { n: 3, last: S.dayKeyT(), cycle: 0 };
        g.addExp(cumExp(130) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); T.idx = T.top = 128; g.S.wallet['ticket:exped'] = 3; g.dirtyStats = true; g.feed.length = 0;
        // 글이 있는 자손이 제 칸(가장 가까운 카드) 밖으로 나간 폭
        const ax = (q) => (rot ? [q.top, q.bottom] : [q.left, q.right]), out = (card) => { const [a0, a1] = ax(card.getBoundingClientRect()); let w = 0, t = ''; for (const d of card.querySelectorAll('*')) { if (!d.getClientRects().length || !(d.textContent || '').trim()) continue; const [d0, d1] = ax(d.getBoundingClientRect()), px = Math.max(d1 - a1, a0 - d0); if (px > w) { w = px; t = d.textContent.trim().slice(0, 16); } } return [Math.round(w), t]; };
        S.openKey('content:2'); await Z(500); { const C = [...document.querySelectorAll('#panel-body .dg-tile')]; o.ex = [C.length, C.map((c) => out(c)[0]), C.map((c) => c.querySelector('.btn')?.offsetHeight >= 32), C[2]?.querySelector('.dg-chips')?.innerText.replace(/\s+/g, ' ').trim()]; }
        S.openKey('hero:4'); await Z(500); { const C = [...document.querySelectorAll('#panel-body .tv-card')]; o.tv = [C.length, C.map((c) => out(c)), C.map((c) => { const p = c.querySelector('.tv-tx p'), h = p.offsetHeight / parseFloat(getComputedStyle(p).lineHeight); return Math.round(h); })]; }
        return o; }, rot);
      ok(r.ex[0] === 3 && r.ex[1].every((x) => x <= 0) && r.ex[2].every(Boolean) && /\d/.test(r.ex[3]), `${tag} 원정 카드 셋 — 은자 · 경험치 칩이 옆 카드를 덮지 않는다`, JSON.stringify(r.ex));
      ok(r.tv[0] >= 2 && r.tv[1].every((x) => x[0] <= 0) && r.tv[2].every((n) => n <= 4) && !errs.length, `${tag} 무공 변형 카드 — 「두목 쪽」이 카드 안 · 설명은 네 줄 안`, JSON.stringify([r.tv, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '846' || x === 'p846')) {
    console.log('\n— v846 첫 접속 가볍게 — 인형 대신 제 그림 · 안 쓰는 그림은 받지 않게');
    const Z = (n) => new Promise((r) => setTimeout(r, n)), mk = async (slow = {}, bad = []) => {   // slow: 주소 조각 → 늦출 시간(ms) · bad: 못 받는 주소 조각
      const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }), seen = []; await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await ctx.route(/\/art\//, async (r) => { const u = r.request().url(); if (bad.some((k) => u.includes(k))) return r.abort(); for (const k in slow) if (u.includes(k)) await Z(slow[k]); return r.continue().catch(() => {}); });
      const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('request', (r) => seen.push(r.url())); return { ctx, page, errs, seen };
    };
    // 카드 다섯의 무인 자리(가운데 띠)에 칠해진 점 수 — 비었으면 0
    const inked = () => [...document.querySelectorAll('#modal .jobcard canvas')].map((c) => { const d = c.getContext('2d').getImageData(40, 40, 80, 150).data; let n = 0; for (let i = 3; i < d.length; i += 4) if (d[i] > 200) n++; return n; });
    const stat = async () => ({ ...(await import(new URL('js/battle.js', location.href).href)).DRAW_STAT });
    { // 1) 그림이 늦게 오면 비워 두었다가 한 장 그림으로 — 선 인형은 한 번도 없다
      const { ctx, page, errs, seen } = await mk({ '/art/hero/': 1200, '/art/hero3/': 1500 }); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(150);
      const a = await page.evaluate(inked); await page.evaluate(async () => { const S = (await import(new URL('js/battle.js', location.href).href)).DRAW_STAT; for (let i = 0; i < 120 && S.merged < 10; i++) await new Promise((f) => setTimeout(f, 50)); }); const c = await page.evaluate(inked), st = await page.evaluate(stat);
      ok(a.length === 5 && a.every((n) => n === 0) && c.every((n) => n > 1500) && st.parts === 0 && !errs.length, 'v846 무인 고르기 — 그림이 오기 전엔 빈 칸, 오면 제 그림(얼굴 없는 인형 없음)', JSON.stringify([a, c, st, errs]));
      await page.waitForTimeout(1500); const n = seen.filter((u) => u.startsWith(BASE.replace(/[^/]*$/, ''))), body = n.filter((u) => /\/art\/hero\/body-/.test(u)), first = ['bg/c1.webp', 'ledge/c1.webp', 'mob/z1a.webp'].map((k) => n.some((u) => u.endsWith(k)));
      ok(body.length === 0 && n.length < 160 && first.every(Boolean) && !n.some((u) => u.endsWith('bg/c2.webp')), 'v846 고르기까지 옛 도포 그림 22장을 받지 않는다 · 읽는 사이 첫 사냥터 그림이 와 있다', JSON.stringify([body.length, n.length, first])); await ctx.close();
    }
    { // 2) 조각을 못 받으면 비워 둔 채 기다리지 않는다
      const { ctx, page, errs } = await mk({}, ['/art/hero/wp-axe.png']); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(900);
      const a = await page.evaluate(inked); ok(a.every((n) => n > 500) && !errs.length, 'v846 그림 조각을 못 받으면 바로 예전 그림(선)으로 — 빈 카드로 남지 않는다', JSON.stringify([a, errs])); await ctx.close();
    }
    { // 3) 몹 그림이 늦으면 사람 인형이 아니라 옅은 기척 · 장비를 갈아입는 사이 내 무인은 전 모습 그대로
      const { ctx, page, errs, seen } = await mk({ '/art/s2/mob/': 3500, 'wear/body-3': 1200 }, ['wear/body-4']); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(300); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' }); await page.waitForTimeout(700);
      const r = await page.evaluate(async () => { const S = (await import(new URL('js/battle.js', location.href).href)).DRAW_STAT, a = S.merged + S.parts; let fr = 0; await new Promise((f) => { const go = () => { if (++fr < 24) requestAnimationFrame(go); else f(); }; requestAnimationFrame(go); }); return [(S.merged + S.parts - a) / fr, window.__s2.g.fight.mobs.filter((m) => !m.dead).length]; });
      ok(r[0] <= 2.2 && r[1] >= 3, 'v846 몹 그림이 오는 동안 사람 인형을 세우지 않는다 · 닫힌 고르기 창을 계속 그리지 않는다', JSON.stringify(r));
      const w = await page.evaluate(async () => { const Z2 = (n) => new Promise((f) => setTimeout(f, n)), L = await import(new URL('js/s2/ui/look.js', location.href).href), E = (g) => ({ top: { g } }), k = (g, me) => { const l = L.gearLook(5, E(g), 'sword', me).look; return [l.outfitBody ?? null, l.wait || '', l.robe]; };
        k(1, 1); for (let i = 0; i < 60 && k(1, 1)[0] == null; i++) await Z2(50); const base = k(1, 1), mid = k(3, 1), other = k(3, 0); for (let i = 0; i < 60 && k(3, 1)[0] === base[0]; i++) await Z2(50); const done = k(3, 1), o2 = k(3, 0); k(4, 0); await Z2(400); return { base, mid, other, done, o2, lost: k(4, 0) }; });
      ok(w.base[0] != null && w.mid[0] === w.base[0] && !w.mid[1] && w.other[0] == null && !!w.other[1] && w.done[0] != null && w.done[0] !== w.base[0] && w.o2[0] === w.done[0] && !w.o2[1], 'v846 새 옷 그림이 오는 동안 내 무인은 입던 옷 그대로 · 남은 기다렸다 한 번에', JSON.stringify(w));
      ok(w.lost[0] == null && !w.lost[1] && w.lost[2] === '#fffbeb', 'v846 옷 그림을 못 받으면 그 등급 빛깔의 도포로 대신한다', JSON.stringify(w.lost)); ok(!seen.some((u) => u.endsWith('hero/body-r0.png')) && !errs.length, 'v846 첫 싸움에서도 옛 도포 조각을 받지 않는다 · 오류 없음', errs.join('|').slice(0, 200)); 
      // 4) 적어 둔 도포 빛깔 = 그 그림에서 잰 값
      const col = await page.evaluate(async () => { const A = await import(new URL('js/art.js', location.href).href), bad = []; for (const [k, v] of Object.entries(A.BODY_MAIN)) { const im = new Image(); im.src = `art/hero/${k}.png`; await im.decode(); A.registerArt(`t-${k}`, im); const m = A.bodyColors(`t-${k}`).main, t = A.bodyColors(k).main; if (m !== v || t !== v) bad.push([k, v, m, t]); } return [Object.keys(A.BODY_MAIN).length, bad]; });
      ok(col[0] === 22 && !col[1].length, 'v846 적어 둔 도포 빛깔 스물둘이 그림에서 잰 값과 같다', JSON.stringify(col[1]).slice(0, 300)); await ctx.close();
    }
    { // 5) 옛 게임은 전처럼 41장을 다 받고, 연 적 있는 기기는 판이 바뀌어도 그 코드를 다시 담는다
      const ctx = await b.newContext({ viewport: { width: 844, height: 390 } }), page = await ctx.newPage(), errs = [], seen = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('request', (r) => seen.push(r.url())); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
      await page.goto(BASE.replace(/[^/]*$/, '') + 'classic.html', { waitUntil: 'domcontentloaded' }); const rd = await page.evaluate(async () => { const A = await import(new URL('js/art.js', location.href).href); for (let i = 0; i < 120 && !A.artReady(); i++) await new Promise((f) => setTimeout(f, 50)); return A.artReady(); }), nb = new Set(seen.filter((u) => /\/art\/hero\/[^/]+\.png/.test(u))).size;
      ok(rd && nb === 41, 'v846 옛 게임은 기본 그림 41장을 전처럼 다 받는다', JSON.stringify([rd, nb])); await page.close();
      const p2 = await ctx.newPage(); await p2.goto(BASE, { waitUntil: 'domcontentloaded' }); const got = await p2.evaluate(async () => { const Z2 = (n) => new Promise((f) => setTimeout(f, n)); for (const r of await navigator.serviceWorker.getRegistrations()) await r.unregister(); for (const k of await caches.keys()) await caches.delete(k); const old = await caches.open('ifu-v000'); await old.put('art/cr/ape.png', new Response('그림', { headers: { 'content-type': 'image/png' } })); await navigator.serviceWorker.register('sw.js'); const has = async (u) => !!(await caches.match(u)); for (let i = 0; i < 200 && !((await has('js/wmain.js')) && (await has('classic.html'))); i++) await Z2(100); return [await has('js/wmain.js'), await has('classic.html'), await has('js/s2/ui/app.js')]; });
      ok(got.every(Boolean), 'v846 옛 게임을 연 적 있는 기기는 판이 바뀌어도 옛 게임 코드가 담긴다(인터넷 없이도 열리게)', JSON.stringify(got)); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '847' || x === 'p847')) {
    console.log('\n— v847 무인의 두 손 · 들고 선 자세');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }), page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.waitForTimeout(600);
    // 1) 그림마다 자루가 손안에 — 손 자리(위에서 grip)의 자루 가운데를 그림에서 재서 옮길 몫(GRIP)과 견준다 · 창날은 위
    const gr = await page.evaluate(async () => { const M = (f) => import(new URL(f, location.href).href), A = await M('js/art.js'), L = await M('js/s2/ui/look.js'), { GRIP } = await M('js/s2/ui/arm.js'), bad = [], top = [];
      const px = async (src) => { const im = new Image(); im.src = src; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const x = c.getContext('2d'); x.drawImage(im, 0, 0); return { W: im.width, H: im.height, d: x.getImageData(0, 0, im.width, im.height).data }; };
      const mid = (P, q) => { let a = 1e9, b = -1; const y = Math.min(P.H - 1, Math.round(P.H * q)); for (let x = 0; x < P.W; x++) if (P.d[(y * P.W + x) * 4 + 3] > 120) { a = Math.min(a, x); b = x; } return b < 0 ? null : [(a + b) / 2 - P.W / 2, b - a]; };
      for (const [k, j] of [['sword', 'sword'], ['spear', 'spear'], ['staff', 'mage']]) for (let g = 0; g < 7; g++) { const key = `wp-s2-${k}-${g}`; for (let i = 0; i < 80 && !A.WEAPON_FIT[key]; i++) { L.gearLook(1, { weapon: { g } }, j); await new Promise((f) => setTimeout(f, 50)); }
        const F = A.WEAPON_FIT[key], P = await px(`art/s2/wear/wp-${k}-${g}.webp`), m = mid(P, F.grip), dx = m ? m[0] * F.h / P.H + (GRIP[key]?.[0] || 0) : 99; if (F.flip || Math.abs(dx) > 1.6) bad.push([key, !!F.flip, +dx.toFixed(2)]);
        if (k === 'spear') { const w = (a, b) => { let t = 0, n = 0; for (let q = a; q < b; q += 0.01) { t += mid(P, q)?.[1] || 0; n++; } return t / n; }; if (w(0.03, 0.4) <= w(0.65, 0.97)) top.push(key); } }
      const O = await px('art/hero/wp-spear.png'), F = A.WEAPON_FIT['wp-spear'], ox = -mid(O, 1 - F.grip)[0] * F.h / O.H + GRIP['wp-spear'][0]; if (Math.abs(ox) > 1.6) bad.push(['wp-spear', +ox.toFixed(2)]); return { bad, top }; });
    ok(!gr.bad.length && !gr.top.length, 'v847 검 · 창 · 지팡이 스물한 장 — 자루가 손안에 오고 창날이 앞(위)이다', JSON.stringify(gr));
    // 2) 쉬는 자세 — 다섯 무인 모두 손이 몸 앞(앞 소매 끝 언저리)에 있다 · 앞손은 몸 앞에서 무기를 쥔다
    const rs = await page.evaluate(async () => { const { restPose } = await import(new URL('js/s2/ui/arm.js', location.href).href); return ['sword', 'spear', 'fist', 'bow', 'staff'].map((w) => [0, 0.7, 1.4, 2.1].map((t) => { const p = restPose(w, t); return [9 + Math.cos(p.hand[0]) * p.hand[1], -58 + Math.sin(p.hand[0]) * p.hand[1]]; })); });
    ok(rs.every((a) => a.every(([x, y]) => x > 11 && x < 24 && y > -44 && y < -30)), 'v847 쉬는 손은 다섯 무인 모두 앞 소매 끝에(전엔 허리 뒤)', JSON.stringify(rs.map((a) => a[0].map((v) => +v.toFixed(1)))));
    // 3) 새 게임 무인만 새 팔로 그린다 — 등급마다 · 맨몸 · 자세마다 오류 없이 / 손 둘: 앞손 자리와 가까운 소매 끝에 살 · 장갑이 있다
    const dr = await page.evaluate(async () => { const M = (f) => import(new URL(f, location.href).href), L = await M('js/s2/ui/look.js'), { POSES } = await M('js/pose.js'), Z = (n) => new Promise((f) => setTimeout(f, n)), c = document.createElement('canvas'); c.width = 400; c.height = 400; const x = c.getContext('2d'), S0 = ['weapon', 'hat', 'top', 'bottom', 'glove', 'shoes', 'cape', 'belt', 'neck', 'ring'], eq = (g) => (g < 0 ? null : Object.fromEntries(S0.map((s) => [s, { g }]))); let n = 0;
      const J = ['sword', 'spear', 'fist', 'bow', 'mage'], all = () => { for (const j of J) for (let g = -1; g < 7; g++) for (const p of [null, ...Object.values(POSES)]) { x.setTransform(1, 0, 0, 1, 0, 0); L.drawHero(x, 200, 380, j, 60, { t: 0.4, scale: 3, eq: eq(g), pose: p }); n++; } }; all(); await Z(1500); all();
      const skin = (g, X, Y) => { x.clearRect(0, 0, 400, 400); L.drawHero(x, 200, 380, 'sword', 60, { t: 0, scale: 3, eq: eq(g) }); const d = x.getImageData(200 + X * 3 - 6, 380 + Y * 3 - 6, 12, 12).data; let a = 0, w = 0; for (let i = 0; i < d.length; i += 4) { if (d[i + 3] > 200) a++; if (d[i] > 200 && d[i + 1] > 150 && d[i + 2] < 215 && d[i] > d[i + 2] + 25) w++; } return [a, w]; };
      return { n, front: skin(-1, 14.4, -34.2), near: skin(-1, -10.2, -34.3), glove: skin(5, 14.4, -34.2) }; });
    ok(dr.n === 2 * 5 * 8 * (1 + 26) && dr.front[1] > 40 && dr.near[1] > 40 && dr.glove[0] > 100 && dr.glove[1] < 20, 'v847 맨손이면 두 손 다 살빛 주먹 · 장갑을 끼면 장갑 낀 손', JSON.stringify(dr));
    // 4) 들판 — 쉴 때 손이 앞에 있고, 평타가 끝나면 허리 뒤를 거치지 않고 선 자세로 돌아간다 / 궁사는 쏠 때 시위를 당긴다
    await page.click('#modal .jobcard[data-job="bow"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const fl = await page.evaluate(async () => { const S = window.__s2, out = { n: 0, back: 0, pull: 0, rel: 0 }, t0 = performance.now(); await new Promise((f) => { const go = () => { const p = S.heroPose?.(); if (p) { out.n++; if (Math.cos(p.hand[0]) * p.hand[1] + 9 < 0) out.back++; if (p.pull > 0.6) out.pull++; else if (p.pull === 0) out.rel++; } if (performance.now() - t0 < 9000) requestAnimationFrame(go); else f(); }; go(); }); return out; });
    ok(fl.n > 60 && fl.pull > 0 && fl.rel > 0 && fl.back < fl.n * 0.2, 'v847 들판의 궁사 — 쏠 때 시위를 당겼다 놓고, 손이 허리 뒤에 머물지 않는다', JSON.stringify(fl)); await page.close();
    { const c2 = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }), p2 = await c2.newPage(); p2.on('pageerror', (e) => errs.push(e.message)); await c2.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); await p2.goto(BASE, { waitUntil: 'domcontentloaded' });
      await p2.waitForSelector('#modal:not(.hidden) .jobcard'); await p2.click('#modal .jobcard[data-job="sword"]'); await p2.waitForSelector('#modal', { state: 'hidden' });
      const q = await p2.evaluate(async () => { const S = window.__s2, seen = []; const t0 = performance.now(); await new Promise((f) => { const go = () => { const p = S.heroPose?.(); if (p) seen.push(9 + Math.cos(p.hand[0]) * p.hand[1]); if (performance.now() - t0 < 6000) requestAnimationFrame(go); else f(); }; go(); }); const back = seen.filter((v) => v < 0).length; seen.sort((a, b) => a - b); return { job: S.g.S.hero.job, n: seen.length, med: +seen[seen.length >> 1].toFixed(1), back }; });
      ok(q.job === 'sword' && q.n > 40 && q.med > 10 && q.back < q.n * 0.25, 'v847 들판의 검객 — 손이 있는 자리의 가운데값이 몸 앞이다(허리 뒤는 칼을 들어 올릴 때만)', JSON.stringify(q)); await c2.close(); }
    ok(!errs.length, 'v847 오류 없음', errs.join('|').slice(0, 200)); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '848' || x === 'p848')) {
    console.log('\n— v848 들판 다듬기 — 기운 띠 · 은자 · 피해 숫자 · 연살 자리');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }), page = await ctx.newPage(), errs = [], got = new Set(); page.on('pageerror', (e) => errs.push(e.message)); page.on('response', (r) => { if (r.ok()) got.add(r.url().split('/').pop()); }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="spear"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    await page.evaluate(() => { document.querySelector('#coach .co-skip')?.click(); localStorage.setItem('ifu.s2.coach', 'done'); const S = window.__s2, g = S.g; g.S.newsV = 99999; g.S.att = { n: 3, last: S.dayKeyT(), cycle: 0 }; g.S.wallet.gold = 123400; });
    // 1) 띠 — 양 끝이 가늘게 사라지고, 앞으로 도는 몫과 뒤로 도는 몫이 서로 겹치지 않는다
    const bd = await page.evaluate(() => { const S = window.__s2, P = { c: '#ff2020', c2: '#ffffff' }, W = 200, H = 300, cv = (fs) => { const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'); for (const f of fs) S.auBand(x, 100, 280, 2, 0.3, P, 1, f); return x.getImageData(0, 0, W, H).data; }, all = cv([0, 1]), fr = cv([1]), bk = cv([0]);
      const row = (d, y) => { let n = 0; for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 60) n++; return n; }, avg = (d, a, b) => { let t = 0; for (let y = a; y < b; y++) t += row(d, y); return t / (b - a); }; let both = 0, f = 0, k = 0; for (let i = 3; i < all.length; i += 4) { if (fr[i] > 60) f++; if (bk[i] > 60) k++; if (fr[i] > 60 && bk[i] > 60) both++; }
      return { top: +avg(all, 64, 72).toFixed(1), mid: +avg(all, 150, 200).toFixed(1), bot: +avg(all, 270, 276).toFixed(1), f, k, both }; });
    ok(bd.mid > 5 && bd.top < bd.mid * 0.55 && bd.f > 250 && bd.k > 250 && bd.both < (bd.f + bd.k) * 0.15, 'v848 기운 띠 — 끝이 가늘고, 몸 앞을 지나는 몫과 뒤를 지나는 몫이 나뉜다', JSON.stringify(bd));
    // 2) 피해 숫자 — 위쪽 칸과 겹치면 옅고, 밖이면 그대로 · 칸 자리는 1초마다 다시 잰다
    const ns = await page.evaluate(async () => { const S = window.__s2, Z = (n) => new Promise((f) => setTimeout(f, n)); S.numHud.length = 0; S.numHud.push({ l: 100, r: 200, t: 10, b: 60 }); const o = { in: S.numSee(150, 50, 20, 22), out: S.numSee(150, 100, 20, 22), side: S.numSee(260, 50, 20, 22), half: S.numSee(150, 68, 20, 22) }; const t0 = performance.now(); while ((S.numHud.length < 3 || S.numHud[0].l === 100) && performance.now() - t0 < 6000) await Z(200); o.n = S.numHud.length; o.tl = S.numHud.some((r) => r.l < 20 && r.t < 20 && r.r > 100); return o; });
    ok(ns.in < 0.2 && ns.out === 1 && ns.side === 1 && ns.half > ns.in && ns.half < 1 && ns.n >= 3 && ns.tl, 'v848 피해 숫자는 위쪽 칸 뒤로 들어가면 옅어진다', JSON.stringify(ns));
    // 3) 「n연살」 — 「n 연속 처치」가 켜져 있으면 그 자리를 비킨다(꺼져 있으면 제자리)
    const kc = await page.evaluate(async () => { const S = window.__s2, Z = (n) => new Promise((f) => setTimeout(f, n)), co = document.querySelector('#combo'), B = document.querySelector('#battle').getBoundingClientRect(), out = {}; await Z(900); document.querySelectorAll('.cbban, .jb-ban, .kl-call').forEach((e) => e.remove());
      const box = () => { const d = document.querySelector('.kl-call'); if (!d) return null; const x = parseFloat(d.style.left), y = parseFloat(d.style.top), l = d.style.getPropertyValue('--kl-ax') === '-100%'; return { l: l ? x - 64 : x, r: l ? x : x + 64, t: y - 36, b: y }; };
      S.klCallT(2, 1); const a = box(); out.a = a; if (!a) return out;
      co.className = 'on'; co.innerHTML = '<b>12</b><span>연속 처치</span><i></i>'; co.style.cssText = `transition: none; transform: none; right: auto; left: ${a.l}px; top: ${a.t}px`; const c = co.getBoundingClientRect(), q = { l: c.left - B.left, r: c.right - B.left, t: c.top - B.top, b: c.bottom - B.top }; S.klCallT(3, 1); const d = box(), hit = (m) => Math.min(m.r, q.r) - Math.max(m.l, q.l) > 0 && Math.min(m.b, q.b) - Math.max(m.t, q.t) > 0; out.before = hit(a); out.same = d.t === a.t && d.l === a.l; out.after = !out.same && hit(d); co.style.cssText = ''; co.className = ''; return out; });
    ok(kc.a && kc.before && !kc.after, 'v848 「n연살」은 「n 연속 처치」 위에 겹쳐 뜨지 않는다', JSON.stringify(kc));
    // 4) 은자 · 뽑기권 · 강화석 작은 그림 — 그 물건의 그림을 쓴다 · 들판에 떨어지는 은자도 원보
    await page.waitForFunction(() => window.__s2.g.S.kills > 0 || true); const ic = await page.evaluate(async () => { const g = window.__s2.g, Z = (n) => new Promise((f) => setTimeout(f, n)), bg = (c) => getComputedStyle(document.querySelector(c)).backgroundImage, r = (e) => document.querySelector(e).getBoundingClientRect(), t0 = performance.now(); while (performance.now() - t0 < 9000 && !performance.getEntriesByType('resource').some((e) => /ingot\.webp/.test(e.name))) await Z(200); return { s: /ingot/.test(bg('#tl .coin.s')), t: /pull/.test(bg('#tl .coin.t')), w: [r('#tl .coin.s').width, r('#tl .coin.s').height], fit: [...document.querySelectorAll('#tl .cur-pill')].every((e) => e.querySelector('b').getBoundingClientRect().right <= e.getBoundingClientRect().right - 4) }; });
    ok(ic.s && ic.t && ic.w[0] > ic.w[1] && ic.fit && got.has('ingot.webp') && got.has('pull.webp'), 'v848 은자는 원보, 뽑기권은 뽑기권 그림으로', JSON.stringify([ic, got.has('ingot.webp')]));
    // 5) 새 장비 카드 — 연속 처치 숫자는 그 아래(싸움터 가운데로 건너뛰지 않는다) · 카드가 둘이면 숨김
    const lt = await page.evaluate(async () => { const Z = (n) => new Promise((f) => setTimeout(f, n)), lb = document.querySelector('#lootbox'), co = document.querySelector('#combo'), mk = () => { const d = document.createElement('div'); d.className = 'loot g3'; d.innerHTML = '<div style="width:40px;height:40px"></div><div><b>영품 모자</b><small>획득</small></div>'; return d; }, on = () => { co.className = 'on'; co.innerHTML = '<b>12</b><span>연속 처치</span><i></i>'; }; const real = lb.innerHTML; lb.innerHTML = ''; lb.append(mk()); co.style.transition = 'none'; await Z(600); on(); const a = co.getBoundingClientRect(), l = lb.getBoundingClientRect(), o = { gap: Math.round(a.top - l.bottom), left: Math.round(a.left), op: +getComputedStyle(co).opacity }; lb.append(mk()); on(); o.two = +getComputedStyle(co).opacity; lb.innerHTML = real; co.className = ''; co.style.transition = ''; return o; });
    ok(lt.gap >= 0 && lt.left > 600 && lt.op === 1 && lt.two === 0, 'v848 새 장비 카드가 뜨면 연속 처치 숫자는 그 아래로', JSON.stringify(lt)); await page.close(); await ctx.close();
    // 6) 좁은 화면 — 뽑기권 칸이 가운데 칸 밑으로 들어가지 않는다
    { const c2 = await b.newContext({ viewport: { width: 568, height: 320 }, serviceWorkers: 'block' }), p2 = await c2.newPage(); p2.on('pageerror', (e) => errs.push(e.message)); await c2.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); await p2.goto(BASE, { waitUntil: 'domcontentloaded' }); await p2.waitForSelector('#modal:not(.hidden) .jobcard'); await p2.click('#modal .jobcard[data-job="sword"]'); await p2.waitForSelector('#modal', { state: 'hidden' });
      const nr = await p2.evaluate(async () => { const g = window.__s2.g; g.S.wallet.gold = 123400; g.S.wallet['ticket:gear'] = 150; await new Promise((f) => setTimeout(f, 1300)); const idl = document.querySelector('#idl'), was = idl.classList.contains('hidden'); idl.classList.remove('hidden'); if (was || !document.querySelector('#idl-t').textContent) document.querySelector('#idl-t').textContent = '원정 보내기'; const r = Math.max(...[...document.querySelectorAll('#tl .cur-pill')].map((e) => e.getBoundingClientRect().right)), l = idl.getBoundingClientRect().left; return { r: Math.round(r), l: Math.round(l), t: document.querySelector('#g-tix').textContent }; });
      ok(nr.r <= nr.l + 1 && nr.t === '150', 'v848 좁은 화면 — 뽑기권 칸과 가운데 칸이 겹치지 않는다', JSON.stringify(nr)); await c2.close(); }
    ok(!errs.length, 'v848 오류 없음', errs.join('|').slice(0, 200));
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '849' || x === 'p849')) {
    console.log('\n— v849 가벼운 효과 그림 · 키우기 결과의 실패 · 무공 강화 점');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block', hasTouch: true }), page = await ctx.newPage(), errs = [], got = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('response', (r) => { const m = r.url().match(/\/art\/((?:s2\/)?fx\/[^?]+)/); if (m) got.push([m[1], r.status()]); }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort());
    await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="spear"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    await page.evaluate(() => { document.querySelector('#coach .co-skip')?.click(); localStorage.setItem('ifu.s2.coach', 'done'); const S = window.__s2, g = S.g; g.S.newsV = 99999; g.S.att = { n: 3, last: S.dayKeyT(), cycle: 0 }; });
    // 1) 들판의 효과는 가벼운 그림으로 — 옛 큰 그림(art/fx)은 받지 않는다 · 여섯 장 모두 있고 가볍고 바탕이 비어 있다
    for (let i = 0; i < 40 && !got.some((x) => /^s2\/fx\/w-/.test(x[0])); i++) await page.waitForTimeout(300);
    const im = await page.evaluate(async () => { const o = []; for (const n of ['slash', 'ring', 'burst', 'bolt', 'aura', 'field']) { const r = await fetch(new URL(`art/s2/fx/w-${n}.webp`, location.href)), bl = await r.blob(), i = await createImageBitmap(bl), c = document.createElement('canvas'); c.width = i.width; c.height = i.height; const x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, c.width, c.height).data; let mx = 0; for (let k = 3; k < d.length; k += 4) mx = Math.max(mx, d[k]); o.push([n, bl.size, Math.max(i.width, i.height), d[3], mx]); } return o; });
    ok(got.some((x) => /^s2\/fx\/w-/.test(x[0]) && x[1] === 200) && !got.some((x) => /^fx\//.test(x[0])) && im.every((x) => x[2] >= 300 && x[2] <= 400 && x[3] < 8 && x[4] > 200) && im.reduce((a, x) => a + x[1], 0) < 200000, 'v849 들판 효과 — 가벼운 그림 여섯 장(200KB 아래)만 받는다', JSON.stringify([[...new Set(got.map((x) => x[0]))], im]));
    // 2) 한 번에 키우기 결과 — 실패한 번 수도 보인다
    const gw = await page.evaluate(async () => { const Z = (n) => new Promise((f) => setTimeout(f, n)), S = window.__s2, g = S.g, M = document.getElementById('modal'), rA = g.growAll, rC = g.growCan; g.growCan = () => ['강화', '성혼']; g.growAll = () => ({ enh: 2, enhF: 3, starF: 2, pw0: 100, pw1: 100 }); S.openKey('hero:0'); await Z(400); document.querySelector('#wb .st-grow .btn').click(); await Z(250); const go = [...M.querySelectorAll('.btn-row .btn')].find((e) => e.textContent === '키우기'); if (go) { go.click(); await Z(300); } const o = [...M.querySelectorAll('.gw-sum > div')].map((e) => [e.querySelector('b').textContent, e.querySelector('i').textContent].join(' ')); const over = [...M.querySelectorAll('.gw-sum > div')].filter((e) => e.scrollWidth > e.clientWidth + 1).length; g.growAll = rA; g.growCan = rC; [...M.querySelectorAll('.btn-row .btn')].pop()?.click(); await Z(200); document.querySelector('#panel-close').click(); return { o, over }; });
    ok(gw.o.includes('강화 +2 · 실패 3') && gw.o.includes('성혼 +0 · 실패 2') && !gw.over, 'v849 결과 창에 실패한 번 수', JSON.stringify(gw));
    // 3) 무공 강화 금빛 점 — 남은 점수로 올릴 칸이 있을 때만
    const dt = await page.evaluate(async () => { const S = window.__s2, g = S.g, H = g.hero, K = H.kitState(), { treeOf, skillById } = await import(new URL('js/s2/tables/kit.js', location.href).href), rP = g.treePts, t0 = JSON.stringify(K.tree || {}), o = {}; localStorage.removeItem('ifu.s2.dots'); g.treePts = () => ({ total: 90, used: 89, left: 1 }); K.tree = {}; for (const id of K.slots.filter(Boolean)) { K.tree[id] = {}; for (const nd of treeOf(skillById(id))) K.tree[id][nd.n] = nd.max; } o.full = S.dots()['hero:4'] || ''; const id = K.slots.find(Boolean), nd1 = treeOf(skillById(id)).find((x) => x.tier > 0 && x.pts > 1), nd0 = treeOf(skillById(id)).find((x) => x.pts === 1); K.tree[id][nd1.n] = 0; o.dear = S.dots()['hero:4'] || ''; K.tree[id][nd0.n] = 0; o.can = S.dots()['hero:4'] || ''; g.treePts = rP; K.tree = JSON.parse(t0); return o; });
    ok(dt.full === '' && dt.dear === '' && dt.can === 'gold', 'v849 무공 강화 점은 올릴 수 있을 때만(다음 칸이 비싸면 모으는 중)', JSON.stringify(dt));
    ok(!errs.length, 'v849 오류 없음', errs.join('|').slice(0, 200)); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '850' || x === 'p850')) {
    console.log('\n— v850 두목전 화면 — 두목 얼굴이 보이게');
    const errs = [], boot = async (w, h) => { const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: h > w, isMobile: h > w }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); const page = await ctx.newPage(); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.evaluate(() => document.querySelector('#modal .jobcard[data-job="sword"]').click()); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(async () => { const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href), S = window.__s2, g = S.g; document.querySelector('#coach .co-skip')?.click(); localStorage.setItem('ifu.s2.coach', 'done'); g.S.newsV = 99999; g.S.att = { n: 3, last: S.dayKeyT(), cycle: 0 };
        g.addExp(cumExp(32) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); const T = g.stage(); T.idx = 29; T.top = 30; T.auto = false; Object.assign(g.S.wallet, { gold: 12345678, 'ticket:gear': 150 }); g.dirtyStats = true; g.feed.length = 0; }); return [ctx, page]; };
    // 화면에 놓인 자리(돌린 화면은 돌리기 전 좌표로) · 막대 글
    const see = (page) => page.evaluate(() => { const rot = document.body.classList.contains('rot'), W = innerWidth, q = (e) => { const r = e.getBoundingClientRect(); return rot ? { l: r.top, r: r.bottom, t: W - r.right, b: W - r.left } : { l: r.left, r: r.right, t: r.top, b: r.bottom }; }, H = document.querySelector('#contest-hud'), h = q(H), ov = [...document.querySelectorAll('#face, #tl .cur-pill, #tl b, #tr .ib')].filter((e) => e.offsetWidth).filter((e) => { const r = q(e); return r.l < h.r - 1 && r.r > h.l + 1 && r.t < h.b - 1 && r.b > h.t + 1; }).map((e) => e.id || e.className || e.textContent);
      const t = document.querySelector('#contest-title'), ep = t.querySelector('i'); return { on: !H.classList.contains('hidden'), t: Math.round(h.t), b: Math.round(h.b), w: Math.round(h.r - h.l), ov, tc: getComputedStyle(document.querySelector('#tc')).display, st: document.querySelector('#contest-st').textContent, title: t.textContent, ep: ep ? (ep.offsetTop - t.offsetTop > 12 ? '숨음' : ep.offsetLeft + ep.offsetWidth <= t.offsetLeft + t.clientWidth + 1 ? '다 보임' : '잘림') : '' }; });
    { const [ctx, page] = await boot(844, 390);
      // 1) 장 두목 그림은 9칸에서 미리 온다 → 등장 컷에 처음부터 그림이 있다 · 이름은 한 번만(먹붓 띠 없음)
      await page.waitForFunction(() => performance.getEntriesByType('resource').some((r) => /chb\/chb3\.webp/.test(r.name) && r.responseEnd > 0), null, { timeout: 8000 }).catch(() => {});
      const cut = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (n) => new Promise((f) => setTimeout(f, n)); const pre = performance.getEntriesByType('resource').some((r) => /chb\/chb3\.webp/.test(r.name)); g.retryBoss(30); let im = null; for (let i = 0; i < 60 && !im; i++) { await Z(20); im = document.querySelector('.chbin img'); } await Z(250); const r = im?.getBoundingClientRect(); return { pre, ok: !!im?.complete && im.naturalWidth > 100, h: Math.round(r?.height || 0), name: document.querySelector('.chbin b')?.textContent, ban: S.bannerT().title }; });
      ok(cut.pre && cut.ok && cut.h > 300 && cut.name === '설랑장군' && cut.ban === '', 'v850 장 두목 등장 컷 — 처음 만날 때도 그림이 있다 · 이름이 겹치지 않는다', JSON.stringify(cut));
      await page.waitForTimeout(900); const c = await see(page);
      ok(c.on && c.t <= 12 && c.b <= 84 && c.tc === 'none' && !c.ov.length && c.st === '3장 10칸' && c.title === '설랑장군 — 빙궁의 흰 늑대' && c.ep === '다 보임', 'v850 두목 막대는 맨 위 — 두목 얼굴을 가리지 않고, 진행 줄(같은 체력)은 숨는다 · 몇 칸인지는 막대에', JSON.stringify(c));
      // 2) 외침 글 — 한 줄 · 뒤에 옅은 먹 · 그 자리로 지나는 피해 숫자는 옅게
      const sh = await page.evaluate(async () => { const S = window.__s2, Z = (n) => new Promise((f) => setTimeout(f, n)); S.g.feed.push({ k: 'overtime', ms: 12000, left: 11 }); let d = null; for (let i = 0; i < 60 && !d; i++) { await Z(16); d = document.querySelector('.cbban.over'); } await Z(120); const B = document.querySelector('#battle'), X = B.clientWidth / 2, Y = B.clientHeight * 0.46, e = d.querySelector('b'); return { one: e.offsetHeight < parseFloat(getComputedStyle(e).fontSize) * 1.7, bg: /gradient/.test(getComputedStyle(d, '::before').backgroundImage), see: +S.numSee(X, Y, 20, 20).toFixed(2), far: S.numSee(X - 330, Y + 90, 10, 14) }; });
      ok(sh.one && sh.bg && sh.see < 0.3 && sh.far === 1, 'v850 「연장전」 같은 외침은 한 줄로, 뒤의 피해 숫자에 묻히지 않는다', JSON.stringify(sh));
      // 3) 칸 두목은 먹붓 띠 그대로 · 던전은 던전 띠만 · 나오면 진행 줄이 돌아온다
      const o = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (n) => new Promise((f) => setTimeout(f, n)), up = async (fn) => { for (let i = 0; i < 80 && !fn(); i++) await Z(50); }, out = {}; g.endChallenge(true); await Z(900); document.querySelector('#res button')?.click(); await Z(300); g.stage().idx = g.stage().top = 27; g.retryBoss(27); await Z(700); out.st = S.bannerT().title; out.lab = document.querySelector('#contest-st').textContent; g.endChallenge(true); await Z(900); document.querySelector('#res button')?.click(); await Z(600);
        out.tc = getComputedStyle(document.querySelector('#tc')).display; out.in = g.enterDungeon('daily', 'gold'); await Z(700); out.dg = S.bannerT().title; out.lab2 = document.querySelector('#contest-st').textContent; out.t = document.querySelector('#contest-title').textContent; out.leave = !!document.querySelector('#dg-leave').offsetWidth; g.leaveDungeon(); await Z(900); out.back = S.bannerT().title; out.tc2 = getComputedStyle(document.querySelector('#tc')).display; return out; });
      ok(o.st === '두목전' && o.lab === '3장 7칸' && o.tc !== 'none' && o.in && o.dg === '' && o.lab2 === '' && o.t === '은자굴' && o.leave && /^Stage /.test(o.back) && o.tc2 !== 'none', 'v850 칸 두목은 먹붓 띠 · 던전은 던전 띠 하나 · 끝나면 진행 줄이 돌아온다', JSON.stringify(o)); await ctx.close(); }
    // 4) 좁은 화면 · 세워 든 화면 — 얼굴 상자 · 메뉴와 겹치지 않는다
    const rs = {}; for (const [w, h] of [[740, 360], [667, 375], [568, 320], [390, 844]]) { const [ctx, page] = await boot(w, h); await page.evaluate(() => window.__s2.g.retryBoss(30)); await page.waitForTimeout(2300); rs[`${w}x${h}`] = await see(page); await ctx.close(); }
    ok(Object.values(rs).every((r) => r.on && r.t <= 12 && r.b <= 84 && r.w >= 150 && !r.ov.length && r.ep !== '잘림'), 'v850 좁은 화면 · 세워 든 화면에서도 막대가 얼굴 상자 · 메뉴와 겹치지 않는다', JSON.stringify(rs));
    ok(!errs.length, 'v850 오류 없음', errs.join('|').slice(0, 200));
  }
  // v851 길 안내 — 손대지 않으면 저절로 넘어가고 마지막엔 어둠을 걷는다 · 손을 대면 「뽑으러 가기」만 다시 · 무공 그림 미리 받기
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '851' || x === 'p851' || x === '844')) {
    console.log('— v851 길 안내가 어두운 채로 멈춰 있지 않게 · 무공 그림 미리');
    const mk = async (coach) => { const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); await ctx.addInitScript((c) => { window.__s2coach = c; }, coach); const page = await ctx.newPage(); page.setDefaultTimeout(15000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal .jobcard[data-job="sword"]'); return { ctx, page, errs }; };
    const at = (page) => page.evaluate(() => ({ step: document.querySelector('#coach')?.dataset.step || '', done: localStorage.getItem('ifu.s2.coach'), i: window.__s2.coachStep() }));
    { const { ctx, page, errs } = await mk(true); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#coach .co-hole'); const a = await at(page);
      const idle = async (ms) => { await page.evaluate((m) => window.__s2.coachIdle(m), ms); await page.waitForTimeout(650); return at(page); };
      const b1 = await idle(4000), b2 = await idle(6000), b3 = await idle(12000), b4 = await idle(21000);
      ok(a.step === '1' && b1.step === '1' && b2.step === '2' && b3.step === '3' && b4.step === '' && b4.i === -1 && b4.done === null, 'v851 지켜보기만 하는 사람 — 길 안내가 저절로 넘어가고 끝에는 어둠이 걷힌다(전엔 1/3에서 끝없이 어두웠다)', JSON.stringify([a, b1, b2, b3, b4]));
      await page.waitForTimeout(1600); const c0 = await at(page);   // 손을 안 대면 그대로
      await page.evaluate(() => { const e = new PointerEvent('pointerdown', { bubbles: true }); document.getElementById('cv').dispatchEvent(e); }); await page.waitForSelector('#coach .co-hole', { timeout: 5000 }).catch(() => {}); const c1 = await at(page), t1 = await page.evaluate(() => document.querySelector('#coach .co-next')?.textContent || '');
      ok(c0.step === '' && c1.step === '3' && t1 === '뽑으러 가기', 'v851 돌아와 화면에 손을 대면 마지막 걸음만 다시 보인다', JSON.stringify([c0, c1, t1]));
      await page.evaluate(() => document.querySelector('#coach .co-skip').click()); await page.waitForTimeout(900); const c2 = await at(page); ok(c2.step === '' && c2.done === 'done', 'v851 「나중에」를 누르면 끝낸 것으로 — 다시 안 뜬다', JSON.stringify(c2));
      ok(errs.length === 0, 'v851 길 안내 — 오류 없음', errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
    { const { ctx, page, errs } = await mk(true); await page.click('#modal .jobcard[data-job="bow"]'); await page.waitForSelector('#coach .co-hole');   // 접어 둔 사이 뽑아 본 사람
      for (const ms of [10000, 12000, 21000]) { await page.evaluate((m) => window.__s2.coachIdle(m), ms); await page.waitForTimeout(650); }
      await page.evaluate(() => { window.__s2.g.S.gacha.pulls = 10; }); await page.waitForTimeout(1000); await page.evaluate(() => document.getElementById('cv').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))); await page.waitForTimeout(1200); const d = await at(page);
      ok(d.step === '' && d.done === 'done', 'v851 접어 둔 사이 장비를 뽑아 봤으면 다시 안 띄운다', JSON.stringify(d)); ok(errs.length === 0, 'v851 길 안내(뽑아 본 사람) — 오류 없음', errs.slice(0, 3).join(' | '));
      // 무공 그림 — 처음 무공(찌르기 한 장)이 첫 시전 전에 와 있고, 목록의 그림은 다 있는 파일이다
      const L = await page.evaluate(async () => { const w = window.__s2.warm, all = new Set(), J = ['sword', 'spear', 'fist', 'bow', 'mage']; for (const j of J) for (const u of w(j, [0, 1, 3, 4, 5, 7, 8, 9].map((i) => `${j}_${i}`), ['taiji', 'petal', 'eye', 'orb', 'dash', 'ult'])) all.add(u); const bad = []; for (const u of all) { const r = await fetch(u, { method: 'HEAD' }); if (!r.ok) bad.push(u); } return { n: all.size, bad, first: w('bow', ['bow_0'], []), ult: w('sword', ['sword_9'], []) }; });
      ok(L.n > 40 && L.bad.length === 0 && L.first.length === 2 && L.ult.includes('art/jfx/cut-sword.jpg') && L.ult.includes('art/bfx/sword-rain.jpg'), 'v851 미리 받을 그림 — 처음엔 둘뿐 · 궁극기는 장면 그림까지 · 목록의 파일이 모두 있다', JSON.stringify(L).slice(0, 400));
      await page.waitForFunction(() => performance.now() > 7000); const got = await page.evaluate(() => performance.getEntriesByType('resource').filter((r) => r.initiatorType === 'img' && /bow_(line|hit)\.webp/.test(r.name)).length); ok(got === 2, 'v851 들어와 5초 뒤 — 지금 무공의 그림이 와 있다', String(got));
      await page.evaluate(() => window.__s2.freeze?.()); await ctx.close(); }
  }
  // v852 들판 두목과 싸우는 중에도 소탕 · 오늘 할 일 · 입장 — 막는 것은 사람이 고른 싸움(던전 · 토벌 · 연습)뿐
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '852' || x === 'p852' || x === '844')) {
    console.log('— v852 두목전 중에도 소탕 · 바로 입장');
    for (const [VW, VH] of [[844, 390], [390, 844]]) {
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); const page = await ctx.newPage(); page.setDefaultTimeout(15000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal .jobcard[data-job="sword"]'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(() => { const S = window.__s2, g = S.g; g.stage().auto = false; g.S.hero.lv = 60; g.S.hero.adv = 2; g.dirtyStats = true; g.S.dungeons.best = { gold: 1, gear: 1, stone: 1, growth: 1, surge: 1 }; const real = g.sources.bind(g); g.sources = () => [...real(), { src: 'x', stats: { atkP: 60000, hpP: 60000 } }]; g.dirtyStats = true; g.stage().kills = 999; g.challenge(); for (const m of g.bossFight.mobs) m.hp = 1e15; window.__B = g.bossFight; S.openKey('content:0'); }); await page.waitForTimeout(300);
      const st = () => page.evaluate(() => { const Q = [...document.querySelectorAll('#panel-body .btn')], on = (t) => Q.filter((x) => x.textContent.trim() === t && !x.disabled).length; return { all: on('모두 소탕'), inn: on('입장'), sw: on('소탕'), note: document.querySelector('.bfw-note')?.textContent || '', same: window.__s2.g.bossFight === window.__B, dg: window.__s2.g.dg?.kind || '' }; });
      const a = await st(); await page.click('#panel-body .btn:text-is("모두 소탕")'); await page.waitForSelector('#modal:not(.hidden) .ea-sum'); const n1 = await page.evaluate(() => [Object.values(window.__s2.g.S.dungeons.runs).reduce((x, y) => x + y, 0), window.__s2.g.bossFight === window.__B]);
      ok(a.all === 1 && a.inn >= 5 && a.sw >= 5 && !a.note && a.same && n1[0] > 0 && n1[1], `v852 ${VW} 들판 두목과 싸우는 중 — 띠 없이 단추가 모두 켜져 있고 「모두 소탕」이 바로 된다(두목전은 이어진다)`, JSON.stringify([a, n1]));
      await page.evaluate(() => { document.querySelector('#modal .btn')?.click(); const g = window.__s2.g; g.S.dungeons.runs = {}; g.S.stamina.daily.n = 5; window.__s2.openKey('content:0'); }); await page.waitForTimeout(300);
      await page.click('#panel-body .dg-card[data-k="gold"] .btn:text-is("입장")'); await page.waitForTimeout(500); const c = await st(), tx = await page.evaluate(() => /들판 두목은 미뤄 뒀어요/.test(document.body.textContent));
      ok(c.dg === 'gold' && !c.same && tx, `v852 ${VW} 「입장」 한 번에 들어간다 · 두목은 미뤘다고 알린다`, JSON.stringify([c, tx]));
      await page.evaluate(() => { const g = window.__s2.g; g.dg.need = 1e9; for (const m of g.dg.F.mobs) m.hp = 1e15; window.__s2.openKey('content:0'); }); await page.waitForTimeout(300); const d = await st(); await page.evaluate(() => { window.__s2.g.dg = null; }); await page.waitForTimeout(900); const e = await st();
      ok(!d.all && !d.inn && !d.sw && /은자굴 — 싸우는 중이에요 · 길어도 \d+초 뒤 도전이 열려요/.test(d.note) && e.inn >= 5 && !e.note, `v852 ${VW} 던전 안에서는 까닭과 남은 시간 · 끝나면 저절로 켜진다`, JSON.stringify([d, e]));
      const f = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)); g.stage().kills = 999; g.challenge(); for (const m of g.bossFight.mobs) m.hp = 1e15; const B = g.bossFight; S.openKey('today:0'); await Z(250); const q = [...document.querySelectorAll('#panel-body .btn')].find((x) => /모두 하기/.test(x.textContent)); if (!q) return 'no'; q.click(); await Z(500); return { sum: !!document.querySelector('#modal:not(.hidden) .td-sum'), same: g.bossFight === B, toast: /싸움이 끝나면 바로/.test(document.body.textContent) }; });
      ok(f.sum && f.same && !f.toast, `v852 ${VW} 「오늘 할 일 모두 하기」도 기다리지 않는다`, JSON.stringify(f)); ok(!errs.length, `v852 ${VW} 오류 없음`, errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
    for (const [VW, VH] of [[844, 390], [932, 430], [1280, 720]]) {   // 대결 상대 셋이 한 줄에 · 전직 차수 줄이 꺾이지 않는다
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block' }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); const page = await ctx.newPage(); page.setDefaultTimeout(15000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal .jobcard[data-job="fist"]'); await page.click('#modal .jobcard[data-job="fist"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((r) => setTimeout(r, m)), box = document.getElementById('panel-body'), o = {}; g.stage().auto = false; g.S.hero.lv = 60; g.S.hero.adv = 2; g.dirtyStats = true; g.pvpFight(0);
        S.openKey('rival:1'); await Z(300); const P = box.getBoundingClientRect(), C = [...document.querySelectorAll('#wb .duel-opp')].map((e) => e.getBoundingClientRect()); o.duel = C.length === 3 && C.every((r) => Math.abs(r.top - C[0].top) < 2 && r.bottom <= P.bottom && r.right <= P.right);
        const jb = async (lv, adv, path) => { g.S.hero.lv = lv; g.S.hero.adv = adv; g.S.hero.path = path; g.dirtyStats = true; S.openKey('hero:0'); await Z(60); S.openKey('hero:3'); await Z(300); const J = document.querySelector('#wb > .jb'), K = document.querySelector('#wb .pt-grid').closest('.card'); return { top: K.getBoundingClientRect().top < J.getBoundingClientRect().top, one: [...J.querySelectorAll('.jb-tx p')].filter((e) => e.offsetHeight < 20).length, wide: J.offsetWidth > box.clientWidth * 0.8 }; };
        o.lock = await jb(60, 2, null); o.open = await jb(90, 3, null); o.done = await jb(90, 3, g.pathState().list[0].id); return o; });
      ok(v.duel, `v852 ${VW} 대결 — 상대 셋이 밀지 않아도 한 줄에 다 보인다`, JSON.stringify(v.duel)); ok(!v.lock.top && v.open.top && !v.done.top && [v.lock, v.open, v.done].every((x) => x.one === 5 && x.wide), `v852 ${VW} 전직 — 차수 줄이 한 줄씩 · 갈래는 고를 수 있을 때만 위로`, JSON.stringify(v)); ok(!errs.length, `v852 ${VW} 대결 · 전직 — 오류 없음`, errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
    for (const [VW, VH, tag] of [[844, 390, '844'], [568, 320, '568'], [390, 844, '세워 든 390']]) {   // 가방 — 첫 화면에 물건이 보인다 · 고르는 줄은 한 줄씩 · 하나뿐이면 고르는 줄 없음 / 시간 티켓 수 · 무공 칸 글 / 모두 받기 알림은 짧게
      const ctx = await b.newContext({ viewport: { width: VW, height: VH }, serviceWorkers: 'block', ...(VH > VW ? { hasTouch: true, isMobile: true } : {}) }); await ctx.route(/gstatic\.com\/firebasejs/, (r) => r.abort()); const page = await ctx.newPage(); page.setDefaultTimeout(15000); const errs = []; page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal .jobcard[data-job="sword"]'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const v = await page.evaluate(async () => { const S = window.__s2, g = S.g, G = g.S.gear, Z = (m) => new Promise((r) => setTimeout(r, m)), $ = (q) => document.querySelector(q), $$ = (q) => [...document.querySelectorAll(q)], o = {}, rot = document.documentElement.classList.contains('rot'); g.stage().auto = false; G.autoDis = -1;
        const box = (e) => { const r = e.getBoundingClientRect(), W = innerWidth; return rot ? { t: W - r.right, b: W - r.left, l: r.top, r: r.bottom } : { t: r.top, b: r.bottom, l: r.left, r: r.right }; }, inn = (e, q) => box(e).l >= box(q).l - 1 && box(e).r <= box(q).r + 1; let u = 7e6; const mk = (slot, k) => ({ uid: ++u, slot, g: 1, up: 0, subs: k ? [{ k, v: 10 }] : [], rr: 0, lock: false });
        G.bag.length = 0; G.bag.push(mk('hat', 'crit')); S.openKey('gear:3'); await Z(250); o.one = [$$('#wb .bagf').length, $$('#wb .inv-tile').length];
        const { SLOTS } = await import(new URL('js/s2/tables/gear.js', location.href).href), SK = ['goldP', 'hpP', 'crit', 'atkL1', 'defP', 'expP']; for (let i = 0; i < 59; i++) G.bag.push(mk(SLOTS[i % SLOTS.length], SK[i % 6])); S.openKey('hero:0'); await Z(60); S.openKey('gear:3'); await Z(350);
        const bar = $('#wb .gr-dis') || $('#panel .gr-dis'), tl = $('#wb .inv-tile'); o.tile = Math.round(Math.min(box(bar).t, box(tl).b) - box(tl).t); o.lines = $$('#wb .bagf').map((e) => e.offsetHeight); o.below = $('#wb .gr-rows').offsetTop > $('#wb .inv-grid').offsetTop; o.so = $$('#wb .bago .gr-so').length;
        const c = $$('#wb .bago .chip[data-opt]').at(-1); o.pick = c.dataset.opt; c.click(); await Z(300); const on = $('#wb .bago .chip.on[data-opt]'); o.on = [on?.dataset.opt, inn(on, $('#wb .bago')), on.nextElementSibling?.classList.contains('bago-keep')];
        $$('#wb .bago .chip[data-opt=""]')[0].click(); await Z(150); const p = $$('#wb .bagf:not(.bago) .chip').at(-1), pt = p.textContent; p.click(); await Z(300); const q = $('#wb .bagf:not(.bago) .chip.on'); o.part = [q.textContent === pt, inn(q, $('#wb .bagf:not(.bago)'))]; $$('#wb .bagf:not(.bago) .chip')[0].click(); await Z(100);
        g.S.wallet['ticket:time'] = 163; g.S.hero.lv = 40; g.dirtyStats = true; S.openKey('content:2'); await Z(300); o.tt = $('#wb .dg-tt b').offsetHeight; o.ttx = $('#wb .dg-tt').scrollWidth <= $('#wb .dg-tt').clientWidth + 1;
        S.openKey('hero:1'); await Z(300); const sm = $$('#wb .sk-slot[data-id] small'); o.sk = [sm.length, sm.filter((e) => e.scrollWidth > e.clientWidth + 1).length];
        g.S.mail = undefined; g.mailPush('gift', '선물', { gold: 5000, 'ticket:gear': 145, 'ticket:weapon': 6, 'ticket:pal': 3, 'ticket:relic': 3, 'ticket:time': 30, 'item:stone': 600 }); S.openKey('mail:0'); await Z(250); $$('#wb .row.ml-row').find((r) => /선물/.test(r.textContent)).querySelector('.btn').click(); await Z(200); o.say = [...document.querySelectorAll('#toast > *')].map((e) => e.textContent).find((t) => /선물|우편 받음/.test(t)) || ''; return o; });
      ok(v.one[0] === 0 && v.one[1] === 1, `v852 ${tag} 가방 — 하나뿐이면 고르는 줄 없이 물건만`, JSON.stringify(v.one));
      ok(v.tile >= 46 && v.lines.length === 2 && v.lines.every((h) => h < 46) && v.below && v.so === 4, `v852 ${tag} 가방 60개 — 첫 화면에 물건 줄이 보인다(${v.tile}px) · 고르는 줄은 한 줄씩 · 자동 분해 · 뽑기 조각은 아래`, JSON.stringify(v));
      ok(v.on[0] === v.pick && v.on[1] && v.on[2] && v.part.every(Boolean), `v852 ${tag} 옆으로 밀어 고른 칩 — 다시 그려도 줄 안에 보인다 · 「분해 안 함」은 바로 옆`, JSON.stringify([v.pick, v.on, v.part]));
      ok(v.tt < 40 && v.ttx && v.sk[0] > 0 && v.sk[1] === 0, `v852 ${tag} 시간 티켓 163이 한 줄 · 무공 칸의 쿨 · 자동이 안 잘린다`, JSON.stringify([v.tt, v.ttx, v.sk]));
      ok(/은자 \+5000 · 뽑기권 \+157 · /.test(v.say) && /시간 티켓 \+30/.test(v.say) && /강화석 \+600/.test(v.say) && !/병기 뽑기권/.test(v.say), `v852 ${tag} 받은 것이 다섯 가지가 넘으면 뽑기권끼리 더해 짧게`, v.say); ok(!errs.length, `v852 ${tag} 가방 — 오류 없음`, errs.slice(0, 3).join(' | ')); await page.evaluate(() => window.__s2.freeze?.()); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '853' || x === 'p853' || x === '844')) {   // v853 작은 화면에서도 무인이 보인다
    console.log('— v853 칩 한 줄 · 두목 도전 자리 · 뛰어내릴 때도 따라간다');
    for (const [w, h, row, low] of [[568, 320, 1, 1], [390, 664, 1, 0], [740, 360, 1, 0], [800, 304, 0, 1], [844, 340, 0, 1], [844, 390, 0, 0]]) {
      const VW = `${w}×${h}`, rotd = h > w, ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true, isMobile: rotd }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, T = g.stage(), Z = (m) => new Promise((f) => setTimeout(f, m)), raf = () => new Promise((q) => requestAnimationFrame(q)), rot = document.documentElement.classList.contains('rot'), W = rot ? innerHeight : innerWidth, H = rot ? innerWidth : innerHeight;
        T.auto = false; T.kills = 999; g.S.hero.lv = 60; g.dirtyStats = true; g.bfState && (g.S.wallet['item:danyak'] = 9); g.mailPush('gift', '시험', { gold: 1 }); await Z(1300);
        const box = (e) => { const q = e.getBoundingClientRect(); return rot ? { l: q.top, r: q.bottom, t: innerWidth - q.right, b: innerWidth - q.left } : { l: q.left, r: q.right, t: q.top, b: q.bottom }; }, see = (id) => { const e = document.getElementById(id); return e && e.getClientRects().length ? box(e) : null; };
        for (const id of ['fc', 'rc', 'bf', 'idl', 'btn-boss']) document.getElementById(id).classList.remove('hidden'); const ids = ['fc', 'rc', 'bf', 'idl', 'btn-boss', 'tl', 'sp', 'tr', 'qc', 'nx', 'me', 'mb', 'jp', 'au', 'ev', 'lvb'], B = {}; for (const id of ids) { const q = see(id); if (q) B[id] = q; } for (const [i, e] of [...document.querySelectorAll('#slots .sk')].entries()) B[`무공${i}`] = box(e);
        const hit = [], K = Object.keys(B); for (const a of ['fc', 'rc', 'bf', 'idl', 'btn-boss']) for (const c of K) if (a !== c && B[a] && Math.min(B[a].r, B[c].r) - Math.max(B[a].l, B[c].l) > 1 && Math.min(B[a].b, B[c].b) - Math.max(B[a].t, B[c].t) > 1) hit.push(`${a}×${c}`);
        const out = Object.entries(B).filter(([, q]) => q.l < 0 || q.r > W + 0.5 || q.t < 0 || q.b > H + 0.5).map(([k]) => k), four = ['fc', 'rc', 'bf', 'idl'], tops = four.map((k) => Math.round(B[k]?.t ?? -1)), tx = four.map((k) => { const e = document.getElementById(k), q = e.querySelector('#fc-n, #idl-t'); return q ? `${q.dataset.s || ''}|${q.textContent}` : ''; });
        // 뛰어내리기 — 맨 위 발판에서 바닥까지 0.8초(실제 떨어지는 빠르기쯤)
        const F0 = g.ensureFight(), top = Math.max(...F0.def.map.plats.map((p) => p.y)), pi = F0.def.map.plats.findIndex((p) => p.y === top), cv = box(document.getElementById('cv')), ch = cv.b - cv.t, put = (y, plat) => { const h = g.ensureFight().hero; h.py = h.y = y; h.vy = 0; h.plat = plat; }; let t0 = performance.now(); while (performance.now() - t0 < 1800) { put(top, pi); await raf(); }
        const stand = window.__cam[3], ys = []; t0 = performance.now(); while (performance.now() - t0 < 1500) { const q = Math.min(1, (performance.now() - t0) / 800); put(top * (1 - q), q < 1 ? -1 : 0); await raf(); ys.push(window.__cam[3]); }
        return { hit, out, tops, tx, par: document.getElementById('idl').parentNode.id, boss: [B['btn-boss'].l > W * 0.55, Math.round(B['무공0'].t - B['btn-boss'].b)], n: ys.length, stand: +(stand / ch).toFixed(2), max: +(Math.max(...ys) / ch).toFixed(3), end: +(ys.at(-1) / ch).toFixed(2) }; });
      ok(!r.hit.length && !r.out.length, `v853 ${VW} 칩 · 두목 도전이 서로도 다른 칸과도 안 겹치고 화면 안에 있다`, JSON.stringify([r.hit, r.out, r.tops]));
      ok(row ? r.par === 'hchips' && new Set(r.tops).size === 1 && r.tx[0].split('|')[0].length > 0 && r.tx[3].split('|')[0].length > 0 : r.par === 'tc' && r.tops[0] < r.tops[1] && r.tops[1] < r.tops[2], `v853 ${VW} ${row ? '기연 · 받을 보상 · 단약 · 원정이 한 줄' : '칩은 전처럼 세로로'}`, JSON.stringify([r.par, r.tops, r.tx]));
      if (row || low) ok(r.boss[0] && r.boss[1] >= 4 && r.boss[1] < 30, `v853 ${VW} 「두목 도전」은 무공 칸 바로 위`, JSON.stringify(r.boss));
      ok(r.n > 10 && r.stand < 0.56 && r.max < 0.87 && Math.abs(r.end - 0.8) < 0.02 && !errs.length, `v853 ${VW} 맨 위에서 뛰어내려도 무인이 아래 메뉴 뒤로 빠지지 않는다(발이 화면 87% 안)`, JSON.stringify([r.n, r.stand, r.max, r.end, errs])); await ctx.close();
    }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '854' || x === 'p854' || x === '844')) {   // v854 첫 화면에 내 것과 단추 · 방치 보상 알림
    const until = async (fn, pred, ms = 6000) => { const t = Date.now(); for (;;) { const v = await fn(); if (pred(v) || Date.now() - t > ms) return v; await new Promise((f) => setTimeout(f, 80)); } };
    console.log('— v854 가진 것 먼저 · 장비 그림 · 수련동 · 상점 · 요괴록 첫 화면 · 방치 보상 알림');
    for (const [w, h] of [[844, 390], [740, 360], [568, 320]]) {
      const VW = `${w}×${h}`, ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, T = g.stage(), Z = (m) => new Promise((f) => setTimeout(f, m)), GR = await import(new URL('js/s2/gear/gear.js', location.href).href), o = {};
        T.auto = false; g.S.hero.lv = 70; for (const s of ['weapon', 'pal', 'relic']) { g.S.wallet[`ticket:${s}`] = 40; g.pullCollect(s, 40); } g.S.surge = { best: 6400, star: 2 }; g.S.dungeons.best = { gold: 1, gear: 1, stone: 1, growth: 1, surge: 1 }; g.S.gearNew = {};
        for (const s of Object.keys(g.S.gear.slots)) { g.S.gear.eq[s] = GR.makeGear(g.rng, s, 4); g.S.gear.slots[s].enh = 14; g.S.gear.slots[s].star = 18; g.S.gearNew[s] = { to: g.S.gear.eq[s] }; } g.dirtyStats = true; await Z(900); document.getElementById('modal').classList.add('hidden');
        const PB = () => document.getElementById('panel-body').getBoundingClientRect(), full = (e) => { const q = e.getBoundingClientRect(), p = PB(); return q.width > 0 && q.top >= p.top - 1 && q.bottom <= p.bottom + 1; };
        o.order = []; for (const [i, s] of ['weapon', 'pal', 'relic'].entries()) { S.openKey(`grow:${i}`); await Z(260); const C = g.S.colls[s], L = [...document.querySelectorAll('#wb .coll-grid > *')], rk = L.map((e) => (e.className === 'coll-sep' ? 1.5 : C.eq.includes(+e.dataset.k) ? 0 : C.own[e.dataset.k] ? 1 : 2)), own = Object.keys(C.own).length, sp = document.querySelector('#wb .coll-sep');
          o.order.push([rk.every((v, j) => !j || v >= rk[j - 1]), rk[0] === 0, new Set(L.filter((e) => e.dataset.k).map((e) => e.dataset.k)).size, sp ? sp.textContent.trim() === `아직 없는 것 ${rk.filter((v) => v === 2).length}` : rk.every((v) => v < 2), own, L.filter((e) => e.classList.contains('no')).length === rk.filter((v) => v === 2).length]); }
        S.openKey('gear:0'); await Z(300); o.cell = [...document.querySelectorAll('#wb .eqcell')].map((c) => { const q = c.getBoundingClientRect(), a = q.top + q.height * 0.3, z = q.top + q.height * 0.66, V = [...c.querySelectorAll('.nm, .en, .sr, .gq-new, .gr-up')].map((e) => e.getBoundingClientRect()), lab = c.querySelector('.gr-b'); return [V.every((x) => x.bottom <= a + 1 || x.top >= z - 1), V.every((x) => x.left >= q.left - 1 && x.right <= q.right + 1), lab.scrollWidth <= lab.clientWidth + 1, c.querySelector('.nm').textContent + lab.textContent]; });
        o.nn = [...document.querySelectorAll('#wb .eqcell')].filter((c) => { const n = c.querySelector('.gq-new'); return !n || c.querySelector('.nm').getBoundingClientRect().right > n.getBoundingClientRect().left + 0.5; }).length;
        S.openKey('content:0'); await Z(300); { const L = [...document.querySelectorAll('#wb .dg-grid .dg-card')]; o.dg = [L.length, L.filter((c) => [...c.querySelectorAll('.dg-acts .btn')].every(full)).length, L.filter((c) => c.querySelectorAll('.dg-acts .btn').length === 2).length]; const sg = document.querySelector('#wb .dg-card[data-k="surge"]'), pc = sg.querySelector('.dg-pic').getBoundingClientRect(), bt = sg.querySelector('.sg-best').getBoundingClientRect(), cl = sg.querySelector('.dg-clear').getBoundingClientRect(); o.sg = [bt.left > cl.right, bt.right <= pc.right, bt.bottom <= pc.bottom]; }
        S.openKey('shop:0'); await Z(300); { const A = document.querySelector('#wb > [data-sec="shop:0"]').getBoundingClientRect(), C = document.querySelector('#wb > [data-sec="shop:1"]').getBoundingClientRect(); o.shop = [Math.abs(A.top - C.top) < 24, !!document.querySelector('#wb > .jump'), full([...document.querySelectorAll('#wb .btn')].find((x) => x.textContent === '사기'))]; }
        S.openKey('mx:0'); await Z(300); { const L = [...document.querySelectorAll('#wb .mx-two > .row')].map((e) => e.getBoundingClientRect()); o.mx = [L.length, L.length < 2 || Math.abs(L[0].top - L[1].top) < 2, Math.max(...L.map((q) => q.right)) <= PB().right]; }
        S.toast('지난 축제에서 남은 물건 690개를 바꿨어요 — 장비 뽑기권 12 · 강화석 100'); await Z(60); { const t = [...document.querySelectorAll('#toast .toast')].at(-1), rg = document.createRange(), n = t.firstChild, i = n.data.indexOf('강화석'); rg.setStart(n, i); rg.setEnd(n, i + 3); o.toast = rg.getClientRects().length; }
        return o; });
      ok(r.order.every((x) => x[0] && x[1] && x[3] && x[5]) && r.order.map((x) => x[2]).join() === '20,25,30', `v854 ${VW} 병기 · 동료 · 영물 모음 — 낀 것 → 가진 것 → 「아직 없는 것 n」`, JSON.stringify(r.order));
      ok(r.cell.length === 10 && r.cell.every((x) => x[0] && x[1] && x[2]) && !r.nn, `v854 ${VW} 장비 칸 — 글자가 그림 가운데를 안 덮는다 · 이름과 새 표시가 안 겹친다`, JSON.stringify([r.cell.filter((x) => !x[0] || !x[1] || !x[2]).slice(0, 3), r.nn]));
      ok(r.dg[0] === 5 && r.dg[2] === 5 && (w === 844 ? r.dg[1] === 5 : true) && r.sg.every(Boolean), `v854 ${VW} 수련동${w === 844 ? ' — 다섯 장의 입장 · 소탕이 첫 화면에 다 보인다' : ''} · 기세동 기록은 그림 위`, JSON.stringify([r.dg, r.sg]));
      ok(w === 844 ? r.shop[0] && !r.shop[1] && r.shop[2] : r.shop[1] && !r.shop[0], `v854 ${VW} 상점 — ${w === 844 ? '나란히 보이면 묶음 줄 없이 물건부터(「사기」가 첫 화면에)' : '아래로 이어지면 묶음 줄이 있다'}`, JSON.stringify(r.shop));
      ok(r.mx[2] && (w < 640 || r.mx[1]) && r.toast === 1 && !errs.length, `v854 ${VW} 요괴록 두 줄${w < 640 ? '' : '이 나란히'} · 알림 글이 낱말 가운데서 안 꺾인다`, JSON.stringify([r.mx, r.toast, errs])); await ctx.close();
    }
    // 방치 보상 알림 — 알림은 새 헤드리스 크롬에서만 허락된다(없으면 건너뜀). 손전화 브라우저 · 막힌 브라우저의 줄도 본다
    { const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block', hasTouch: true, isMobile: true }), page = await ctx.newPage(); await ctx.route(/gstatic\.com/, (r) => r.abort()); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      const t = await page.evaluate(async () => { window.__s2.openKey('mission:3'); await new Promise((f) => setTimeout(f, 300)); return /방치 보상 알림/.test(document.getElementById('wb').textContent); }); ok(!t, 'v854 앱으로 설치하지 않은 손전화 — 알림 줄이 없다(올 길이 없다)'); await ctx.close(); }
    let b2 = null; try { b2 = await chromium.launch({ channel: 'chromium' }); } catch { console.log('  · 새 헤드리스 크롬이 없어 알림은 건너뜀'); }
    if (b2) { const ctx = await b2.newContext({ viewport: { width: 844, height: 390 }, permissions: ['notifications'] }), page = await ctx.newPage(), errs = [], H = 3600e3; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
      await page.evaluate(async () => { await navigator.serviceWorker.register('sw.js'); await navigator.serviceWorker.ready; window.__s2.openKey('mission:3'); });
      const row = () => page.evaluate(() => { const q = [...document.querySelectorAll('#wb .row')].find((x) => /방치 보상 알림/.test(x.textContent)); return q ? [q.querySelector('.btn').textContent, !!window.__s2.opt.capNote] : null; }), flip = () => page.evaluate(() => [...document.querySelectorAll('#wb .row')].find((x) => /방치 보상 알림/.test(x.textContent)).querySelector('.btn').click());
      const a0 = await until(row, (v) => !!v); await flip(); const a1 = await until(row, (v) => v && v[1]); ok(a0[0] === '꺼짐' && a1[0] === '켜짐' && a1[1], 'v854 설정 「방치 보상 알림」 — 처음엔 꺼짐 · 누르면 켜짐', JSON.stringify([a0, a1]));
      const w = ctx.serviceWorkers()[0], chk = (n) => w.evaluate((ms) => capCheck(Date.now() + ms), n * H), shown = () => w.evaluate(async () => (await self.registration.getNotifications()).map((x) => x.title));
      const v0 = await chk(13); await page.goto('about:blank'); await new Promise((f) => setTimeout(f, 400)); const v = [await chk(3), await chk(9), await chk(13), await shown()];
      ok(v0 === '' && v[0] === '' && v[1] === '방치 보상 9시간 몫이 쌓였어요' && v[2] === '' && v[3].join() === v[1], 'v854 알림 — 보고 있으면 없음 · 3시간 없음 · 9시간 한 번 · 같은 비움에 두 번 없음', JSON.stringify([v0, v]));
      await w.evaluate(async () => { const S = await noteDb((s) => s.get('cap')); await noteDb((s) => s.put({ ...S, at: S.at + 1 }, 'cap')); }); const f1 = await chk(12.1); await page.goto(BASE, { waitUntil: 'domcontentloaded' }); const left = await until(shown, (x) => !x.length);
      ok(f1 === '방치 보상이 다 찼어요' && !left.length, 'v854 알림 — 12시간이면 「다 찼어요」 · 돌아오면 걷힌다', JSON.stringify([f1, left]));
      await page.waitForFunction(() => window.__s2 && window.__s2.g); await page.evaluate(() => { document.getElementById('modal').classList.add('hidden'); window.__s2.openKey('mission:3'); }); const a2 = await until(row, (x) => !!x); await flip(); const a3 = await until(row, (x) => x && !x[1]); const off = await chk(20);
      ok(a2[0] === '켜짐' && a3[0] === '꺼짐' && off === '' && !errs.length, 'v854 알림 — 다시 열어도 켜짐 그대로 · 끄면 안 온다', JSON.stringify([a2, a3, off, errs])); await b2.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '855' || x === 'p855' || x === '844')) {   // v855 싸움 그림 — 숫자 · 그림자
    console.log('— v855 피해 숫자가 서로 안 겹친다 · 내지르는 몸을 그림자가 따라간다');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block', hasTouch: true }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="mage"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, T = g.stage(), Z = (m) => new Promise((f) => setTimeout(f, m)), raf = () => new Promise((q) => requestAnimationFrame(q)), o = {}; const { cumExp } = await import(new URL('js/s2/tables/exp.js', location.href).href);
      T.auto = false; g.S.newsV = 99999; g.addExp(cumExp(65) - cumExp(g.S.hero.lv) - g.S.hero.exp + 1); g.S.hero.adv = 3; T.idx = T.top = 58; Object.assign(g.S.wallet, { gold: 5e7, 'ticket:gear': 30 }); g.dirtyStats = true; g.autoGrow({}); g.autoGrow({}); await Z(900); document.getElementById('modal').classList.add('hidden'); document.getElementById('res').classList.remove('open');
      // ① 숫자 — 거의 같은 자리에 열둘(치명 넷)을 한꺼번에: 뜬 것끼리 안 겹치고, 자리가 없으면 치명 아닌 것만 빠진다
      const hunt = g.hunt.bind(g); g.hunt = () => { g.lastEvents = []; }; await Z(1300); const H = g.ensureFight().hero, x0 = H.x + 300, at = S.nums([]).length;
      S.nums(Array.from({ length: 12 }, (_, i) => ({ x: x0 + (i % 4) * 260, y: H.y, d: 3280 + i * 117, crit: i % 3 === 0, mid: 9000 + i }))); await Z(330); const L = S.nums().filter((f) => f.d >= 3280 && f.d <= 3280 + 11 * 117), V = L.filter((f) => f.b), hid = L.filter((f) => !f.b); let bad = 0; for (let i = 0; i < V.length; i++) for (let j = i + 1; j < V.length; j++) { const A = V[i].b, C = V[j].b; if (Math.min(A[1], C[1]) - Math.max(A[0], C[0]) > 1 && Math.min(A[3], C[3]) - Math.max(A[2], C[2]) > 1) bad++; }
      o.num = [L.length, V.length, bad, hid.filter((f) => f.crit).length, at]; g.hunt = hunt;
      // ② 내지르기 — 무공 동작이 몸을 옮기는 동안 발밑 그림자(24×6 타원)와 전직 고리(납작한 0.28)가 몸과 같이 간다(고리는 한 장 늦게)
      const P = CanvasRenderingContext2D.prototype, el = P.ellipse, cv = document.getElementById('cv'), k = cv.width / cv.clientWidth; let sh = null, ring = null; P.ellipse = function (a, c, rx, ry, ...q) { if (this.canvas === cv) { if (a === 0 && c === 2 && rx === 24 && ry === 6) sh = this.getTransform().e / k; else if (Math.abs(ry / rx - 0.28) < 1e-6) { const m = this.getTransform(); ring = (m.a * a + m.e) / k; } } return el.call(this, a, c, rx, ry, ...q); };
      let far = 0, off = 0, gap = 0, n = 0, last = null; const t0 = performance.now(); while (performance.now() - t0 < 12000 && !(far > 25 && n > 90)) { sh = ring = null; await raf(); if (sh == null || g.ensureFight().hero.plat < 0) { last = null; continue; } n++; const hx = window.__cam[2], d = S.bodyDx(); far = Math.max(far, Math.abs(d)); off = Math.max(off, Math.abs(sh - hx - d)); if (ring != null && last != null) gap = Math.max(gap, Math.abs(ring - hx - last)); last = sh - hx; } P.ellipse = el; o.body = [n, +far.toFixed(1), +off.toFixed(1), +gap.toFixed(1)]; return o; });
    ok(r.num[0] === 12 && r.num[1] >= 5 && r.num[2] === 0 && r.num[3] === 0, 'v855 한 자리에 숫자 열둘 — 뜬 것끼리 안 겹친다 · 자리가 없어도 치명은 보인다', JSON.stringify(r.num));
    ok(r.body[0] > 20 && r.body[1] > 12 && r.body[2] < 6 && r.body[3] < 7 && !errs.length, 'v855 내지르며 몸이 나가면 발밑 그림자 · 전직 고리도 같이 간다', JSON.stringify([r.body, errs])); await ctx.close();
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '856' || x === 'p856' || x === '844')) {   // v856 동료 · 영물이 서는 자리
    console.log('— v856 동료 · 영물은 발판 위에 · 잠깐 돌아설 때는 기다린다');
    const ctx = await b.newContext({ viewport: { width: 844, height: 390 }, serviceWorkers: 'block', hasTouch: true }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.click('#modal .jobcard[data-job="sword"]'); await page.waitForSelector('#modal', { state: 'hidden' });
    const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), o = {}, C = g.S.colls; g.stage().auto = false; g.S.newsV = 99999; for (const [k, n] of [['pal', 5], ['relic', 3]]) { for (let i = 0; i < n; i++) C[k].own[i] = { n: 1, awk: 0, lv: 1 }; C[k].eq = Array.from({ length: n }, (_, i) => i); } g.dirtyStats = true;
      g.hunt = () => { g.lastEvents = []; }; const F = g.ensureFight(), H = F.hero, P = F.def.map.plats, i = P.findIndex((p, j) => j > 0 && p.x1 - p.x0 > 5000), p = P[i], put = (x, face) => { H.plat = i; H.x = H.px = x; H.y = H.py = p.y; H.face = face; H.spd = 0; H.act = ''; }, at = () => S.followers().at.slice(), all = (a, f) => a.length === 5 && a.every(f), mid = p.x0 + 3200;
      put(mid, 1); await Z(2200); const a0 = at(); put(mid, -1); await Z(420); const a1 = at(); put(mid, 1); await Z(420); const a2 = at(); put(mid, -1); await Z(2600); const a3 = at(); o.back = all(a0, (x) => x < mid); o.wait = Math.round(Math.max(...a0.map((x, k) => Math.max(Math.abs(x - a1[k]), Math.abs(x - a2[k]))))); o.over = all(a3, (x) => x > mid);
      put(p.x0 + 300, 1); await Z(2600); const e1 = at(); put(p.x1 - 300, -1); await Z(3000); const e2 = at(); o.edge = [e1, e2].map((e) => all(e, (x) => x >= p.x0 && x <= p.x1)); o.front = [all(e1, (x) => x > p.x0 + 300), all(e2, (x) => x < p.x1 - 300)]; o.n = S.followers().relics;
      put(mid, 1); await Z(1200); const D = [9999, 10000, 19999, 98765, 175000, 12345678, 123456789, 4.56e12], big = [];
      for (const d of D) { S.nums([{ x: H.x, y: H.y, d, mid: -9 }]); await Z(90); big.push(S.nums().find((f) => f.d === d)?.txt); } o.big = big; return o; });
    ok(r.back && r.wait < 260 && r.over, 'v856 0.4초 돌아섰다 도로 보면 동료는 그 자리 · 계속 그쪽을 보면 뒤로 옮긴다', JSON.stringify([r.back, r.wait, r.over]));
    ok(r.big.join(' ') === '9999 1만 1.9만 9.8만 17만 1234만 1.2억 4.5조', 'v856 떠오르는 피해 숫자 — 한 단위 · 열 아래는 소수 한 자리(1만과 1.9만이 달라 보인다)', r.big.join(' '));
    ok(r.edge.every(Boolean) && r.front.every(Boolean) && r.n >= 1 && !errs.length, 'v856 발판 끝에선 동료가 허공 대신 발판 위(뒤가 좁으면 앞쪽)', JSON.stringify([r.edge, r.front, r.n, errs])); await ctx.close();
    for (const [w, h] of [[568, 320], [740, 360], [800, 304]]) {   // 길 안내 첫 장 — 낮은 화면에서도 싸우는 무인을 가리지 않는다
      const c2 = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true }), p2 = await c2.newPage(); await c2.route(/gstatic\.com/, (r) => r.abort()); await c2.addInitScript(() => { window.__s2coach = true; }); await p2.goto(BASE, { waitUntil: 'domcontentloaded' });
      await p2.waitForSelector('#modal:not(.hidden) .jobcard'); await p2.click('#modal .jobcard[data-job="sword"]'); await p2.waitForSelector('#coach .co-hole', { timeout: 8000 }); await p2.waitForTimeout(700);
      const q = await p2.evaluate(() => { const R = (s) => { const r = document.querySelector(s).getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, H = R('#coach .co-hole'), B = R('#coach .co-bub'), S = [...document.querySelectorAll('#coach .co-acts button')].map((e) => { const r = e.getBoundingClientRect(); return Math.round(r.height); }); return { ok: B[3] <= H[1] && B[0] >= 0 && B[1] >= 0 && B[2] <= innerWidth && document.querySelector('#coach').dataset.step === '1', H, B, S }; });
      await p2.click('#coach .co-next'); await p2.waitForTimeout(400); const n = await p2.evaluate(() => [document.querySelector('#coach').dataset.step, document.querySelector('#coach .co-bub').classList.contains('wide')].join());
      ok(q.ok && q.S.every((v) => v >= 44) && n === '2,false', `v856 ${w}×${h} 길 안내 첫 장이 싸우는 무인을 덮지 않는다 · 단추 44px`, JSON.stringify([q, n])); await c2.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '857' || x === 'p857' || x === '844')) {   // v857 알림 띠와 무인
    console.log('— v857 알림 띠가 싸우는 무인을 덮지 않는다');
    for (const [w, h] of [[844, 390], [932, 430], [740, 360], [664, 390], [800, 304], [568, 320], [390, 844]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.evaluate(() => document.querySelector('#modal .jobcard[data-job="sword"]').click()); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), T = document.getElementById('toast'), o = []; g.stage().auto = false; g.S.newsV = 99999; g.hunt = () => { g.lastEvents = []; };
        const F = g.ensureFight(), H = F.hero, P = F.def.map.plats, rot = document.body.classList.contains('rot'), up = P.findIndex((p, j) => j > 0 && p.x1 - p.x0 > 4000);
        for (const i of [0, up]) { const p = P[i]; H.plat = i; H.x = H.px = (p.x0 + p.x1) / 2; H.y = H.py = p.y; H.spd = 0; H.act = ''; await Z(1600); T.innerHTML = ''; S.toast('숨을 골랐어요 — 14장 10칸에 다시 도전!'); await Z(420);   /* 떠오르는 움직임이 끝난 뒤 */
          const q = T.firstElementChild.getBoundingClientRect(), VW = innerWidth, R = rot ? { l: q.top, r: q.bottom, t: VW - q.right, b: VW - q.left } : { l: q.left, r: q.right, t: q.top, b: q.bottom }, c = window.__cam, s = c[5], hh = 1385 * s, hw = 350 * s, W = document.body.offsetWidth, V = document.body.offsetHeight;
          const ov = Math.max(0, Math.min(R.r, c[2] + hw) - Math.max(R.l, c[2] - hw)) * Math.max(0, Math.min(R.b, c[3]) - Math.max(R.t, c[3] - hh)) / (2 * hw * hh); o.push({ ov: +(ov * 100).toFixed(0), y: [R.t, R.b].map(Math.round), hero: [c[3] - hh, c[3]].map(Math.round), in: R.l >= 0 && R.r <= W && R.t >= 40 && R.b <= V - 60 }); }
        T.innerHTML = ''; S.openKey('hero:0'); await Z(350); S.toast('시험 알림'); await Z(60); o.push(T.style.getPropertyValue('--tb')); return o; });
      ok(r[0].ov <= 10 && r[1].ov <= 12 && r[0].in && r[1].in && r[2] === '' && !errs.length, `v857 ${w}×${h} 바닥 · 위층 어디서도 알림이 무인 몸을 덮지 않는다 · 창이 열리면 전 자리`, JSON.stringify([r, errs])); await ctx.close(); }
  }
  if (!process.env.ONLY || process.env.ONLY.split(',').some((x) => x === '858' || x === 'p858' || x === '844')) {   // v858 비운 동안의 장비 뽑기권
    console.log('— v858 비운 동안의 장비 뽑기권');
    for (const [w, h] of [[844, 390], [664, 390], [800, 304], [568, 320], [390, 844]]) {
      const ctx = await b.newContext({ viewport: { width: w, height: h }, serviceWorkers: 'block', hasTouch: true }), page = await ctx.newPage(), errs = []; await ctx.route(/gstatic\.com/, (r) => r.abort()); page.on('pageerror', (e) => errs.push(e.message)); await page.goto(BASE, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#modal:not(.hidden) .jobcard'); await page.evaluate(() => document.querySelector('#modal .jobcard[data-job="sword"]').click()); await page.waitForSelector('#modal', { state: 'hidden' });
      const r = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)); g.stage().auto = false; g.S.newsV = 99999; g.S.hero.lv = 60; g.hunt = () => { g.lastEvents = []; }; localStorage.setItem('ifu-s2-agAsk', '3');
        S.retTest(12.5 * 3600e3); for (let i = 0; i < 40 && !document.querySelector('#modal:not(.hidden) .ret'); i++) await Z(100); await Z(1600);
        const sh = document.querySelector('#modal .sheet'), p = g.S.offline.pending, fit = (e) => e.scrollWidth <= e.clientWidth + 1, box = sh.getBoundingClientRect(), T = [...sh.querySelectorAll('.ret-i')].map((e) => [e.querySelector('small').textContent, e.querySelector('.ret-n').textContent]);
        const o = { tix: p?.tix, tiles: T, sub: sh.querySelector('.ret-t span').textContent, fit: [...sh.querySelectorAll('.ret-t span, .ret-n, .ret-i small')].every(fit) && sh.scrollHeight <= sh.clientHeight + 1, in: box.top >= 0 && box.left >= 0 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1 };
        const w0 = g.S.wallet['ticket:gear']; [...sh.querySelectorAll('.btn-row .btn')].at(-1).click(); o.got = g.S.wallet['ticket:gear'] - w0; for (let i = 0; i < 30 && !document.getElementById('modal').classList.contains('hidden'); i++) await Z(100);
        g.S.wallet['ticket:exped'] = 0; S.paintIdl(true); document.getElementById('idl').click(); await Z(300); const s2 = document.querySelector('#modal .sheet'), b2 = s2.getBoundingClientRect(); o.idl = [/15분마다 장비 뽑기권 1장/.test(s2.textContent), s2.scrollHeight <= s2.clientHeight + 1, b2.top >= 0 && b2.bottom <= innerHeight + 1 && b2.left >= 0 && b2.right <= innerWidth + 1].join(); return o; });
      ok(r.tix === 48 && r.tiles.some(([a, n]) => a === '뽑기권' && n === '+48') && !r.tiles.some(([a]) => a === '처치') && /마리를 잡았어요 · 최대 12시간/.test(r.sub) && r.fit && r.in && r.got >= 48, `v858 ${w}×${h} 돌아온 날 카드 — 뽑기권 +48 · 잡은 수는 글줄로 · 안 넘침 · 받으면 지갑에`, JSON.stringify(r));
      // 그날 두 번째부터 — 「받고 한 번에 키우기」 한 번이면 받고 · 뽑고 · 키운 결과까지 · 자동 성장을 켰으면 없다
      const q = await page.evaluate(async () => { const S = window.__s2, g = S.g, Z = (m) => new Promise((f) => setTimeout(f, m)), M = document.getElementById('modal'), shut = () => { M.classList.add('hidden'); M.classList.remove('open'); }; [...document.querySelectorAll('#modal .btn')].find((x) => x.textContent === '닫기')?.click(); await Z(200); S.opt.growOk = true; if (g.canAttend()) g.attend(); g.S.wallet['ticket:gear'] = 0;
        S.retTest(3 * 3600e3); for (let i = 0; i < 40 && !document.querySelector('#modal:not(.hidden) .ret'); i++) await Z(100); await Z(400); const bs = [...document.querySelectorAll('#modal .btn-row .btn')], sh = document.querySelector('#modal .sheet'), o = { b: bs.map((x) => x.textContent), h: bs.map((x) => x.offsetHeight), fit: bs.every((x) => x.scrollWidth <= x.clientWidth + 1) && sh.scrollHeight <= sh.clientHeight + 1, pw: g.power() };
        bs[0].click(); for (let i = 0; i < 40 && !document.querySelector('#modal:not(.hidden) .gw-pw'); i++) await Z(100); o.res = document.querySelector('#modal .gw-sum')?.textContent || ''; o.up = g.power() > o.pw; o.left = g.S.wallet['ticket:gear']; [...document.querySelectorAll('#modal .btn')].find((x) => x.textContent === '확인')?.click(); await Z(200);
        S.opt.autoGrow = true; S.retTest(3 * 3600e3); for (let i = 0; i < 40 && !document.querySelector('#modal:not(.hidden) .ret'); i++) await Z(100); await Z(300); o.auto = [...document.querySelectorAll('#modal .btn-row .btn')].map((x) => x.textContent).join(); return o; });
      ok(q.b[0] === '받고 한 번에 키우기' && q.b.length === 2 && q.h.every((x) => x >= 34) && q.fit && /뽑기/.test(q.res) && q.up && q.left < 10 && !/키우기/.test(q.auto), `v858 ${w}×${h} 「받고 한 번에 키우기」 — 한 번에 받고 뽑고 키운다 · 자동 성장이면 없다`, JSON.stringify(q));
      ok(r.idl === 'true,true,true' && !errs.length, `v858 ${w}×${h} 방치 쌓임 창 — 15분마다 1장을 알려 준다`, JSON.stringify([r.idl, errs])); await ctx.close(); }
  }

  await b.close();
  console.log(fails ? `\n✗ ${fails}건` : '\n✓ 새 시즌 화면 전부 통과');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
