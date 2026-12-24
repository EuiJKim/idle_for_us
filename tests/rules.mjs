// v268 규칙 공격 시험 — "규칙을 다 아는 사람"이 할 만한 짓이 막히는지 본다 (Firestore 에뮬레이터 필요)
//   NO_PROXY=127.0.0.1,localhost FIREBASE_PKG=/path/to/node_modules/firebase node tests/rules.mjs
// 규칙은 숨길 수 없다(공개 저장소 · 브라우저에서 다 보인다). 그래서 알아도 못 뚫게 짜고, 여기서 그걸 확인한다.
import { createRequire } from 'node:module';
import path from 'node:path';
import fs from 'node:fs';

const PKG = process.env.FIREBASE_PKG;
if (!PKG) { console.log('FIREBASE_PKG가 없어 건너뜀'); process.exit(0); }
const req = createRequire(path.join(PKG, '..', 'x.js'));
const { initializeApp } = req('firebase/app');
const A = req('firebase/auth');
const F = req('firebase/firestore');
F.setLogLevel('silent');

const PROJECT = 'idle-69772';
let fails = 0;
const ok = (c, m) => { console.log(`  ${c ? '✓' : '✗ !!'} ${m}`); if (!c) fails++; };
const denied = async (p) => { try { await p; return false; } catch (e) { return e?.code === 'permission-denied'; } };
const allowed = async (p) => { try { await p; return true; } catch (e) { console.log('    (거부됨)', e?.code, e?.message?.slice(0, 120)); return false; } };

let n = 0;
async function user() {
  const app = initializeApp({ apiKey: 'fake', projectId: PROJECT, authDomain: 'x' }, `u${n++}`);
  const auth = A.getAuth(app);
  A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const db = F.getFirestore(app);
  F.connectFirestoreEmulator(db, '127.0.0.1', 8080);
  const { user: u } = await A.signInAnonymously(auth);
  return { uid: u.uid, db, ref: (...p) => F.doc(db, ...p) };
}
const profile = (extra = {}) => ({ world: 1, nickname: '무인', level: 10, job: 'sword', jobTier: 1, tierName: '검사', map: 11, mapName: '죽림 1',
  power: 1000, atk: 50, hp: 400, weaponGrade: -1, titles: [], raidDps: 100, guildName: null, updatedAt: F.serverTimestamp(), ...extra });

(async () => {
  await fetch(`http://127.0.0.1:8080/emulator/v1/projects/${PROJECT}/databases/(default)/documents`, { method: 'DELETE' });
  const boss = await user();      // 문주
  const boss_ = boss;
  const friend = await user();    // 문파원
  const bad = await user();       // 나쁜 사람(규칙을 다 안다)
  let adminDb = null;             // 운영자 눈(아래 「운영자」에서 들어온다)

  console.log('# 프로필(서열)');
  ok(await allowed(F.setDoc(boss.ref('players', boss.uid), profile(), { merge: true })), '정상 프로필은 올라간다');
  ok(await denied(F.setDoc(bad.ref('players', bad.uid), profile({ hack: 'x'.repeat(5000) }))), '정해지지 않은 칸(큰 값) 거부');
  ok(await denied(F.setDoc(bad.ref('players', bad.uid), profile({ nickname: '가'.repeat(30) }))), '긴 이름 거부');
  ok(await denied(F.setDoc(bad.ref('players', bad.uid), profile({ level: 9999 }))), '말도 안 되는 레벨 거부');
  ok(await denied(F.setDoc(bad.ref('players', bad.uid), profile({ titles: Array(100).fill('왕') }))), '칭호 100개 거부');
  ok(await denied(F.setDoc(bad.ref('players', boss.uid), profile({ nickname: '바보' }), { merge: true })), '남의 프로필 고치기 거부');
  ok(await denied(F.deleteDoc(bad.ref('players', boss.uid))), '남의 프로필 지우기 거부');

  console.log('# 운영자 · 무인 정리 (v282)');
  {
    // 에뮬레이터는 서명 없는 사용자 지정 토큰을 받는다 — 운영자 uid로 들어간다
    const ADMIN = fs.readFileSync(new URL('../js/firebase-config.js', import.meta.url), 'utf8').match(/ADMIN_UID = '([^']+)'/)[1];
    const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
    const now = Math.floor(Date.now() / 1000);
    const tok = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ aud: 'https://identitytoolkit.googleapis.com/google.identity.identitytoolkit.v1.IdentityToolkit', iat: now, exp: now + 3600, iss: 'x@x', sub: 'x@x', uid: ADMIN })}.`;
    const app = initializeApp({ apiKey: 'fake', projectId: PROJECT, authDomain: 'x' }, 'admin');
    const auth = A.getAuth(app);
    A.connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    const adb = F.getFirestore(app);
    F.connectFirestoreEmulator(adb, '127.0.0.1', 8080);
    const { user: au } = await A.signInWithCustomToken(auth, tok);
    ok(au.uid === ADMIN, '운영자로 들어감'); adminDb = adb;
    const victim = await user();
    ok(await allowed(F.setDoc(victim.ref('players', victim.uid), profile(), { merge: true })), '(테스트 계정 서열 문서)');
    ok(await denied(F.deleteDoc(friend.ref('players', victim.uid))), '운영자 아니면 남의 서열 지우기 거부');
    ok(await allowed(F.deleteDoc(F.doc(adb, 'players', victim.uid))), '운영자는 서열 문서를 지운다');
    ok(!(await F.getDoc(victim.ref('players', victim.uid))).exists(), '지워졌다');

    console.log('# 규칙 판 (v309 · v315)');
    const RV = fs.readFileSync(new URL('../js/net.js', import.meta.url), 'utf8').match(/RULES_VER = '(\d+)'/)[1];
    ok(await allowed(F.getDoc(friend.ref('rulesv', RV))), `앱의 판(v${RV})이 게시된 규칙과 맞는다`);
    ok(await denied(F.getDoc(friend.ref('rulesv', String(+RV - 1)))), '옛 판 번호는 거부 — 앱이 옛 규칙을 알아챈다');

    console.log('# 숨김 목록 (v308)');
    ok(await allowed(F.setDoc(F.doc(adb, 'config', 'hidden'), { uids: F.arrayUnion(victim.uid) }, { merge: true })), '운영자가 숨김 목록에 올린다');
    ok(await allowed(F.getDoc(friend.ref('config', 'hidden'))), '누구나 숨김 목록을 읽는다(서열에서 거르려고)');
    ok(await denied(F.setDoc(friend.ref('config', 'hidden'), { uids: F.arrayRemove(victim.uid) }, { merge: true })), '운영자 아니면 숨김 목록을 못 고친다');
    ok(await allowed(F.setDoc(F.doc(adb, 'config', 'hidden'), { uids: F.arrayRemove(victim.uid) }, { merge: true })), '운영자가 되살린다');

    console.log('# 칭호 우편 (v305)');
    ok(await allowed(F.setDoc(F.doc(adb, 'gifts', friend.uid, 'box', 'gt1'), { title: 'founder', memo: '개국공신', at: Date.now() })), '운영자가 칭호 우편');
    ok(await denied(F.setDoc(F.doc(adb, 'gifts', friend.uid, 'box', 'gt2'), { title: 'x'.repeat(21), at: Date.now() })), '긴 칭호 열쇠 거부');
    ok(await denied(F.setDoc(friend.ref('gifts', friend.uid, 'box', 'gt3'), { title: 'founder', at: Date.now() })), '스스로 칭호 우편 넣기 거부');
    ok(await allowed(F.setDoc(friend.ref('players', friend.uid), profile({ title: 'founder' }), { merge: true })), '서열에 낀 칭호 올리기');
    ok(await denied(F.setDoc(friend.ref('players', friend.uid), profile({ title: 'x'.repeat(21) }), { merge: true })), '긴 칭호 거부');

    console.log('# 전체 채팅 (v302 · v315 2초 막이 · 100자 · 칭호)');
    const wm = (u, o = {}) => ({ uid: u.uid, name: '무인', text: '안녕하세요', type: 'chat', createdAt: F.serverTimestamp(), ...o });
    // 앱처럼 — 말과 chatlimit/{uid}를 한 묶음으로
    const say = async (u, o = {}) => { const b = F.writeBatch(u.db); const r = F.doc(F.collection(u.db, 'chat')); b.set(r, wm(u, o)); b.set(u.ref('chatlimit', u.uid), { at: F.serverTimestamp() }); await b.commit(); return r; };
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    ok(await allowed(say(friend)), '누구나(문파 없어도) 전체 채팅');
    // v775 바쁜 기계에서는 두 말 사이가 2초를 넘어 버린다 — 넘었을 때만 다시 잰다(2초 안이었는데 통과했으면 그대로 실패)
    let quick = false; for (let i = 0; i < 4 && !quick; i++) { const t = Date.now(); quick = await denied(say(friend, { text: '또' })); if (!quick && Date.now() - t < 1000 && i) break; if (!quick) { await wait(2300); await say(friend); } }
    ok(quick, '2초 안에 또 말하면 거부(서버가 막는다)');
    ok(await denied(F.addDoc(F.collection(bad.db, 'chat'), wm(bad))), '빠르기 막이 없이(옛 방식) 보내면 거부');
    ok(await allowed(say(bad, { type: 'system', text: '✦ 소식' })), '무림 소식(system)도');
    await wait(2200);
    ok(await denied(say(bad, { uid: friend.uid })), '남인 척 거부');
    ok(await denied(say(bad, { text: '가'.repeat(101) })), '101자 거부(한 마디 100자)');
    ok(await denied(say(bad, { text: '' })), '빈 말 거부');
    ok(await denied(say(bad, { name: '가'.repeat(13) })), '긴 이름 거부');
    ok(await denied(say(bad, { createdAt: new Date(0) })), '시각을 꾸미면 거부(서버 시각만)');
    ok(await denied(say(bad, { type: 'admin' })), '이상한 종류 거부');
    ok(await denied(say(bad, { extra: 1 })), '다른 칸 거부');
    ok(await denied(say(bad, { title: 'x'.repeat(17) })), '긴 칭호 거부');
    ok(await denied(F.setDoc(bad.ref('chatlimit', bad.uid), { at: new Date(0) })), '빠르기 막이 시각 꾸미기 거부');
    ok(await denied(F.setDoc(bad.ref('chatlimit', friend.uid), { at: F.serverTimestamp() })), '남의 빠르기 막이 거부');
    ok(await denied(F.deleteDoc(bad.ref('chatlimit', bad.uid))), '빠르기 막이 지우기 거부');
    ok(await allowed(say(bad, { text: '가'.repeat(100) })), '100자는 된다');
    const mine = await say(friend, { title: 'founder' });
    ok(!!mine, '칭호를 실어 보낸다');
    ok(await denied(F.updateDoc(friend.ref('chat', mine.id), { text: '고침' })), '자기 말도 고치기 거부');
    ok(await denied(F.deleteDoc(friend.ref('chat', mine.id))), '자기 말도 지우기 거부(운영자만)');
    ok(await allowed(F.getDocs(F.collection(bad.db, 'chat'))), '누구나 읽는다');
    ok(await allowed(F.deleteDoc(F.doc(adb, 'chat', mine.id))), '운영자는 지운다');

    console.log('# 신고 · 입막음 (v321)');
    const rep = (u, o = {}) => ({ by: u.uid, uid: bad.uid, name: '나쁜이', text: '욕', mid: 'm1', at: F.serverTimestamp(), ...o });
    ok(await allowed(F.addDoc(F.collection(friend.db, 'reports'), rep(friend))), '남의 말을 신고');
    ok(await denied(F.addDoc(F.collection(friend.db, 'reports'), rep(friend, { by: bad.uid }))), '남인 척 신고 거부');
    ok(await denied(F.addDoc(F.collection(friend.db, 'reports'), rep(friend, { uid: friend.uid }))), '자기를 신고하기 거부');
    ok(await denied(F.addDoc(F.collection(friend.db, 'reports'), rep(friend, { text: '가'.repeat(201) }))), '긴 신고 거부');
    ok(await denied(F.getDocs(F.collection(friend.db, 'reports'))), '보통 무인은 신고함을 못 본다');
    ok(await allowed(F.getDocs(F.collection(adb, 'reports'))), '운영자는 신고함을 본다');
    ok(await allowed(F.getCountFromServer(F.collection(adb, 'reports'))) && await denied(F.getCountFromServer(F.collection(friend.db, 'reports'))), '신고 수도 운영자만 센다');   // v813
    const muteDoc = (ms) => ({ until: F.Timestamp.fromMillis(Date.now() + ms), by: 'x', reason: '욕', name: '나쁜이' });
    ok(await denied(F.setDoc(friend.ref('mutes', bad.uid), muteDoc(3600e3))), '보통 무인은 입막음 못 한다');
    ok(await denied(F.setDoc(bad.ref('mutes', bad.uid), muteDoc(-1000))), '스스로 입막음 풀기 거부');
    ok(await allowed(F.setDoc(F.doc(adb, 'mutes', bad.uid), muteDoc(3600e3))), '운영자가 1시간 입막음');
    await wait(2200);
    ok(await denied(say(bad, { text: '막혔나' })), '입막힌 동안은 전체 채팅 거부(서버)');
    ok(await allowed(F.getDoc(bad.ref('mutes', bad.uid))), '자기가 막혔는지 읽는다');
    ok(await allowed(F.setDoc(F.doc(adb, 'mutes', bad.uid), muteDoc(-1000))), '(운영자가 기한을 지난 것으로)');
    ok(await allowed(say(bad, { text: '풀렸다' })), '기한이 지나면 다시 말한다');
    ok(await allowed(F.deleteDoc(F.doc(adb, 'mutes', bad.uid))), '운영자가 입막음을 지운다');

    console.log('# 주간 두목 순위 (v316)');
    const WK = '2026-11-02';
    const wb = (o = {}) => ({ name: '무인', kills: 5, lv: 120, at: F.serverTimestamp(), ...o });
    const mineRef = friend.ref('wboss', WK, 'p', friend.uid);
    ok(await allowed(F.setDoc(mineRef, wb({ hwamugi: 95.3, title: 'founder' }), { merge: true })), '내 주간 기록 올리기');
    ok(await allowed(F.setDoc(mineRef, wb({ kills: 9, hwamugi: 80.1 }), { merge: true })), '더 많이 · 더 빨리는 된다');
    ok(await denied(F.setDoc(mineRef, wb({ kills: 3 }), { merge: true })), '처치 수를 줄이면 거부');
    ok(await denied(F.setDoc(mineRef, wb({ kills: 500 }), { merge: true })), 'v476 흐른 시간보다 많은 처치 수를 한 번에 올리면 거부');
    ok(await allowed(F.setDoc(mineRef, wb({ kills: 12 }), { merge: true })), 'v476 조금씩 늘리는 건 된다');
    ok(await denied(F.setDoc(mineRef, wb({ kills: 12, hwamugi: 120 }), { merge: true })), '최단 기록을 늘리면 거부');
    ok(await denied(F.setDoc(mineRef, wb({ kills: 12, magwi: 1 }), { merge: true })), '3초보다 짧은 기록 거부');
    ok(await denied(F.setDoc(mineRef, wb({ kills: 200000 }), { merge: true })), '말이 안 되는 처치 수 거부');
    ok(await denied(F.setDoc(mineRef, wb({ kills: 12, extra: 1 }), { merge: true })), '다른 칸 거부');
    ok(await denied(F.setDoc(mineRef, wb({ kills: 12, at: new Date(0) }), { merge: true })), '시각을 꾸미면 거부');
    ok(await denied(F.setDoc(bad.ref('wboss', WK, 'p', friend.uid), wb({ kills: 99 }), { merge: true })), '남의 기록 거부');
    ok(await denied(F.setDoc(bad.ref('wboss', '2026-11', 'p', bad.uid), wb(), { merge: true })), '이상한 주 열쇠 거부');
    ok(await allowed(F.getDocs(F.query(F.collection(bad.db, 'wboss', WK, 'p'), F.orderBy('kills', 'desc'), F.limit(20)))), '누구나 순위를 읽는다');
    ok(await denied(F.deleteDoc(mineRef)), '자기 기록도 지우기 거부(운영자만)');
  }

  console.log('# 운영자 전용');
  ok(await denied(F.setDoc(bad.ref('entitlements', bad.uid), { noAds: true })), '광고 제거 스스로 켜기 거부');
  ok(await denied(F.setDoc(bad.ref('gifts', bad.uid, 'box', 'g1'), { gold: 1000000 })), '스스로 우편(은자) 넣기 거부');
  ok(await denied(F.setDoc(bad.ref('config', 'shop'), { bank: '사기 계좌' })), '상점 계좌 정보 바꾸기 거부');

  console.log('# 서버 세이브');
  ok(await allowed(F.setDoc(boss.ref('saves', boss.uid), { data: '{}', at: Date.now(), dev: 'd', lv: 1, build: 'b' })), '내 세이브는 올린다');
  ok(await denied(F.getDoc(bad.ref('saves', boss.uid))), '남의 세이브 읽기 거부');
  ok(await denied(F.setDoc(bad.ref('saves', boss.uid), { data: '{}', at: 1, dev: 'd', lv: 1, build: 'b' })), '남의 세이브 덮기 거부');
  // v328 캐릭터 칸
  ok(await allowed(F.setDoc(boss.ref('saves', boss.uid), { data: '{}', at: Date.now(), dev: 'd', lv: 1, build: 'b', slot: 2 })), '세이브에 칸 번호(0~3)');
  ok(await denied(F.setDoc(boss.ref('saves', boss.uid), { data: '{}', at: Date.now(), dev: 'd', lv: 1, build: 'b', slot: 7 })), '칸 번호 4 이상 거부');
  ok(await allowed(F.setDoc(boss.ref('saves', boss.uid, 'chars', '1'), { data: '{}', at: Date.now(), lv: 3, n: '둘째', job: 'sword' })), '쉬는 캐릭터 올리기');
  ok(await allowed(F.getDocs(F.collection(boss.db, 'saves', boss.uid, 'chars'))), '내 캐릭터 목록 읽기');
  ok(await denied(F.setDoc(boss.ref('saves', boss.uid, 'chars', '4'), { data: '{}', at: Date.now(), lv: 3, n: 'x', job: 'sword' })), '칸 4 거부');
  console.log('# 계정 창고 (v349)');
  ok(await allowed(F.setDoc(boss.ref('saves', boss.uid, 'vault', 'main'), { data: '{"gold":5}', at: Date.now() })), '내 창고 올리기');
  ok(await allowed(F.getDoc(boss.ref('saves', boss.uid, 'vault', 'main'))), '내 창고 읽기');
  ok(await denied(F.getDoc(bad.ref('saves', boss.uid, 'vault', 'main'))), '남의 창고 읽기 거부');
  ok(await denied(F.setDoc(bad.ref('saves', boss.uid, 'vault', 'main'), { data: '{}', at: 1 })), '남의 창고 덮기 거부');
  ok(await denied(F.setDoc(boss.ref('saves', boss.uid, 'vault', 'two'), { data: '{}', at: 1 })), 'main 말고 다른 창고 거부');
  // v525 새 시즌 진행
  ok(await allowed(F.setDoc(boss.ref('saves', boss.uid, 's2', 'main'), { data: '{"v":1}', at: Date.now(), lv: 12, job: 'sword' })), '새 시즌 진행 올리기');
  ok(await allowed(F.getDoc(boss.ref('saves', boss.uid, 's2', 'main'))), '새 시즌 진행 읽기');
  ok(await denied(F.getDoc(bad.ref('saves', boss.uid, 's2', 'main'))), '남의 새 시즌 진행 읽기 거부');
  ok(await denied(F.setDoc(bad.ref('saves', boss.uid, 's2', 'main'), { data: '{}', at: 1, lv: 1, job: 'x' })), '남의 새 시즌 진행 덮기 거부');
  ok(await denied(F.setDoc(boss.ref('saves', boss.uid, 's2', 'main'), { data: '{}', at: 1, lv: 1, job: 'x', hack: 1 })), '새 시즌 진행에 정해지지 않은 칸 거부');
  ok(await denied(F.setDoc(boss.ref('saves', boss.uid, 's2', 'two'), { data: '{}', at: 1, lv: 1, job: 'x' })), '새 시즌 main 말고 거부');
  ok(await denied(F.setDoc(boss.ref('saves', boss.uid, 'vault', 'main'), { data: '{}', at: 1, gold: 9e9 })), '다른 칸 끼우기 거부');
  ok(await denied(F.getDocs(F.collection(bad.db, 'saves', boss.uid, 'chars'))), '남의 캐릭터 목록 거부');
  ok(await denied(F.setDoc(bad.ref('saves', boss.uid, 'chars', '1'), { data: '{}', at: Date.now(), lv: 3, n: 'x', job: 'sword' })), '남의 캐릭터 덮기 거부');
  ok(await allowed(F.deleteDoc(boss.ref('saves', boss.uid, 'chars', '1'))), '내 쉬는 캐릭터 지우기');


  console.log('# 문파');
  const gid = 'TEST01';
  ok(await denied(F.setDoc(bad.ref('guilds', 'BAD001'), { name: '가짜', code: 'BAD001', owner: bad.uid, memberIds: [bad.uid], members: {}, exp: 999999, checkins: {} })), '경험치를 잔뜩 든 문파 만들기 거부');
  ok(await allowed(F.setDoc(boss.ref('guilds', gid), { name: '우리끼리', code: gid, owner: boss.uid, memberIds: [boss.uid], members: { [boss.uid]: '문주' }, exp: 0, checkins: {}, createdAt: F.serverTimestamp() })), '문파 만들기');
  ok(await denied(F.getDocs(F.collection(bad.db, 'guilds'))), '문파 목록 훑기 거부(코드를 알아야 들어온다)');
  ok(await allowed(F.updateDoc(friend.ref('guilds', gid), { memberIds: F.arrayUnion(friend.uid), [`members.${friend.uid}`]: '친구' })), '코드를 아는 친구는 들어온다');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { memberIds: [boss.uid, friend.uid, bad.uid, 'ghost'], [`members.${bad.uid}`]: '나' })), '들어오면서 남까지 끼워 넣기 거부');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { memberIds: [bad.uid, friend.uid, 'x'], [`members.${bad.uid}`]: '나' })), '들어오면서 문주 빼기 거부');
  ok(await allowed(F.updateDoc(bad.ref('guilds', gid), { memberIds: F.arrayUnion(bad.uid), [`members.${bad.uid}`]: '나' })), '(나쁜 사람도 코드를 알면 정상으로는 들어온다)');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { owner: bad.uid })), '문주 빼앗기 거부');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { name: '해킹됨' })), '문파 이름 바꾸기 거부');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { memberIds: F.arrayRemove(friend.uid) })), '남을 내보내기 거부');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { [`members.${friend.uid}`]: '바보' })), '남의 이름표 바꾸기 거부');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { [`checkins.${friend.uid}`]: '2099-01-01' })), '남의 출석 바꾸기 거부');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { exp: F.increment(100000) })), '문파 경험치 한꺼번에 올리기 거부');
  ok(await denied(F.updateDoc(bad.ref('guilds', gid), { exp: -5 })), '문파 경험치 깎기 거부');
  ok(await allowed(F.updateDoc(bad.ref('guilds', gid), { exp: F.increment(20), [`checkins.${bad.uid}`]: '2026-11-02' })), '(정상 출석은 된다)');
  ok(await allowed(F.updateDoc(bad.ref('guilds', gid), { memberIds: F.arrayRemove(bad.uid), [`members.${bad.uid}`]: F.deleteField() })), '(스스로 나가기는 된다)');
  ok(await denied(F.getDoc(bad.ref('guilds', gid, 'raids', 'wk-1'))), '나간 뒤엔 토벌 못 봄');

  console.log('# 문파 찾기 (v339)');
  const gl = (u, o) => F.setDoc(u.ref('guildlist', gid), { name: '우리끼리', n: 2, exp: 20, at: F.serverTimestamp(), ...o }, { merge: true });
  ok(await allowed(gl(friend)), '문파원은 찾기 목록을 고친다');
  ok(await allowed(F.getDocs(F.collection(bad.db, 'guildlist'))), '누구나 찾기 목록을 본다');
  ok(await denied(gl(bad)), '문파원이 아니면 목록을 못 고친다');
  ok(await denied(gl(friend, { open: false })), '문주가 아니면 모집 닫기 거부');
  ok(await allowed(gl(boss, { open: false })), '문주는 모집을 닫는다');
  ok(await denied(gl(friend, { open: true })), '문주가 아니면 모집 다시 열기 거부');
  ok(await allowed(gl(friend, { n: 3 })), '(문파원이 인원만 고치면 닫힌 채로)');
  ok(await denied(gl(friend, { n: 99 })), '인원 11명 이상 거부');
  ok(await denied(F.setDoc(friend.ref('guildlist', gid), { name: 'x', n: 1, exp: 0, at: F.serverTimestamp(), code: 'HACK' }, { merge: true })), '정해진 칸 말고 거부');
  ok(await allowed(gl(boss, { intro: '매일 토벌', minLv: 30 })), '문주는 소개·가입 레벨을 쓴다 (v345)');
  ok(await denied(gl(friend, { intro: '해킹' })), '문주가 아니면 소개 바꾸기 거부');
  ok(await denied(gl(friend, { minLv: 1 })), '문주가 아니면 가입 레벨 바꾸기 거부');
  ok(await denied(gl(boss, { intro: '가'.repeat(41) })), '소개 41자 거부');
  ok(await denied(gl(boss, { minLv: 999 })), '가입 레벨 200 넘게 거부');
  ok(await allowed(gl(friend, { n: 2 })), '(문파원이 인원만 고치면 소개는 그대로)');

  console.log('# 채팅');
  ok(await allowed(F.addDoc(F.collection(friend.db, 'guilds', gid, 'messages'), { uid: friend.uid, name: '친구', text: '안녕', type: 'chat', createdAt: F.serverTimestamp() })), '문파원 채팅');
  ok(await denied(F.addDoc(F.collection(friend.db, 'guilds', gid, 'messages'), { uid: boss.uid, name: '문주', text: '내가 문주다', type: 'chat' })), '남인 척 채팅 거부');
  ok(await denied(F.addDoc(F.collection(friend.db, 'guilds', gid, 'messages'), { uid: friend.uid, name: '가'.repeat(40), text: 'x', type: 'chat' })), '긴 이름 채팅 거부');
  ok(await denied(F.addDoc(F.collection(bad.db, 'guilds', gid, 'messages'), { uid: bad.uid, name: '나', text: 'x', type: 'chat' })), '문파원 아니면 채팅 거부');
  // v811 입막음은 문파 대화 · 새 게임 전체 대화에도 듣는다
  {
    const gsay = (u, o = {}) => F.addDoc(F.collection(u.db, 'guilds', gid, 'messages'), { uid: u.uid, name: '친구', text: '안녕', type: 'chat', createdAt: F.serverTimestamp(), ...o });
    const wsay = async (u) => { await new Promise((r) => setTimeout(r, 3200)); const b = F.writeBatch(u.db); b.set(u.ref('s2_chatlimit', u.uid), { at: F.serverTimestamp() }); b.set(F.doc(F.collection(u.db, 's2_chat', 'world', 'msgs')), { uid: u.uid, nick: '친구', text: '안녕', lv: 30, job: 'sword', at: F.serverTimestamp() }); await b.commit(); };
    const hold = (ms) => F.setDoc(F.doc(adminDb, 'mutes', friend.uid), { until: F.Timestamp.fromMillis(Date.now() + ms), by: 'x', reason: '욕', name: '친구' });
    const list = () => F.getDocs(F.query(F.collection(adminDb, 'mutes'), F.where('until', '>', F.Timestamp.now()), F.orderBy('until', 'desc'), F.limit(40))).then((s) => s.docs.map((d) => d.id));
    ok(await allowed(wsay(friend)), '(막히기 전 — 새 게임 전체 대화)');
    ok(await allowed(hold(3600e3)), '(운영자가 문파원을 1시간 입막음)');
    ok(await denied(gsay(friend)), '입막힌 동안은 문파 대화 거부(서버)');
    ok(await denied(gsay(friend, { type: 'system' })), '알림 글로 바꿔 말하기도 거부');
    { const { type, ...m } = { uid: friend.uid, name: '친구', text: '안녕', type: 'chat', createdAt: F.serverTimestamp() }; ok(await denied(F.addDoc(F.collection(friend.db, 'guilds', gid, 'messages'), m)), '종류를 빼고 말하기도 거부'); }
    ok(await denied(wsay(friend)), '입막힌 동안은 새 게임 전체 대화도 거부');
    ok(await allowed(F.getDocs(F.collection(friend.db, 'guilds', gid, 'messages'))), '막혀도 문파 대화는 읽는다');
    ok(await allowed(gsay(boss, { name: '문주' })), '막히지 않은 문파원은 그대로 말한다');
    ok((await list()).includes(friend.uid), '운영자가 막힌 무인 목록을 본다');
    ok(await allowed(hold(-1000)), '(기한이 지난 것으로)');
    ok(!(await list()).includes(friend.uid), '기한이 지나면 목록에서 빠진다');
    ok(await allowed(gsay(friend)), '기한이 지나면 문파 대화를 다시 쓴다');
    ok(await allowed(hold(3600e3)) && await denied(gsay(friend)) && await allowed(F.deleteDoc(F.doc(adminDb, 'mutes', friend.uid))) && await allowed(gsay(friend)), '운영자가 풀면 바로 다시 말한다');
  }

  // v812 신고된 말 지우기 — 새 게임 전체 · 문파 대화도 운영자만
  {
    const gm = await F.addDoc(F.collection(friend.db, 'guilds', gid, 'messages'), { uid: friend.uid, name: '친구', text: '지울 말', type: 'chat', createdAt: F.serverTimestamp() });
    await new Promise((r) => setTimeout(r, 3200)); const wm = F.doc(F.collection(friend.db, 's2_chat', 'world', 'msgs')), b = F.writeBatch(friend.db);
    b.set(friend.ref('s2_chatlimit', friend.uid), { at: F.serverTimestamp() }); b.set(wm, { uid: friend.uid, nick: '친구', text: '지울 말', lv: 30, job: 'sword', at: F.serverTimestamp() }); await b.commit();
    const as = (db, r) => F.doc(db, r.path), has = async (r) => (await F.getDoc(as(friend.db, r))).exists();
    ok(await denied(F.deleteDoc(gm)) && await denied(F.deleteDoc(wm)), '쓴 사람은 올린 말을 못 지운다(문파 · 새 게임 전체)');
    ok(await denied(F.deleteDoc(as(boss.db, gm))), '문주도 문파 말을 못 지운다');
    ok(await denied(F.getDoc(as(bad.db, gm))) && await denied(F.deleteDoc(as(bad.db, gm))), '문파원이 아니면 말 하나도 못 읽고 못 지운다');
    ok(await allowed(F.getDoc(as(adminDb, gm))) && await denied(F.getDocs(F.collection(adminDb, 'guilds', gid, 'messages'))), '운영자는 신고된 말 하나만 읽고 문파 대화 목록은 못 본다');
    ok(await denied(F.updateDoc(as(adminDb, gm), { text: '고침' })) && await denied(F.updateDoc(as(adminDb, wm), { text: '고침' })), '운영자도 남의 말을 고치지는 못한다');
    ok(await has(gm) && await has(wm) && await allowed(F.deleteDoc(as(adminDb, gm))) && await allowed(F.deleteDoc(as(adminDb, wm))) && !(await has(gm)) && !(await has(wm)), '운영자는 문파 말과 새 게임 전체 대화의 말을 지운다');
  }

  console.log('# 토벌');
  const rk = 'wk-2026-11-02';
  ok(await denied(F.setDoc(friend.ref('guilds', gid, 'raids', rk), { kind: 'world', maxHp: 1000, total: 1000, damage: { [friend.uid]: 1000 }, names: {}, claimed: {}, killedAt: null })), '처음부터 쓰러진 토벌 만들기 거부');
  ok(await allowed(F.setDoc(boss.ref('guilds', gid, 'raids', rk), { kind: 'world', maxHp: 1000, total: 0, damage: {}, names: {}, claimed: {}, killedAt: null, createdAt: F.serverTimestamp() })), '토벌 열기');
  ok(await denied(F.updateDoc(friend.ref('guilds', gid, 'raids', rk), { [`claimed.${friend.uid}`]: true })), '쓰러지기 전에 보상 받기 거부');
  ok(await denied(F.updateDoc(friend.ref('guilds', gid, 'raids', rk), { total: 500, [`damage.${friend.uid}`]: 10 })), '친 것보다 체력 더 깎기 거부');
  ok(await denied(F.updateDoc(friend.ref('guilds', gid, 'raids', rk), { total: 10, [`damage.${boss.uid}`]: 10 })), '남의 피해 고치기 거부');
  ok(await denied(F.updateDoc(friend.ref('guilds', gid, 'raids', rk), { maxHp: 1 })), '두목 체력 줄이기 거부');
  ok(await allowed(F.updateDoc(friend.ref('guilds', gid, 'raids', rk), { total: 300, [`damage.${friend.uid}`]: 300, [`names.${friend.uid}`]: '친구' })), '정상 일격');
  ok(await allowed(F.updateDoc(boss.ref('guilds', gid, 'raids', rk), { total: 1000, [`damage.${boss.uid}`]: 900, [`names.${boss.uid}`]: '문주', killedAt: F.serverTimestamp() })), '마무리 일격(넘친 피해는 체력까지만)');
  ok(await allowed(F.updateDoc(friend.ref('guilds', gid, 'raids', rk), { [`claimed.${friend.uid}`]: true })), '쓰러진 뒤 내 보상 표시');
  ok(await denied(F.updateDoc(friend.ref('guilds', gid, 'raids', rk), { [`claimed.${boss.uid}`]: true })), '남의 보상 표시 거부');

  console.log('# 칠대성 (v375)');
  {
    const boss = 'umawang';
    const H = 5000000000000;   // v432 마왕 체력은 3조~30조만 받는다
    const gen = (seq, o = {}) => ({ boss, seq, maxHp: H, total: 0, damage: {}, names: {}, claimed: {}, killedAt: null, killer: null, createdAt: F.serverTimestamp(), ...o });
    const open = async (u, seq, o = {}, first = seq === 1) => {
      const b = F.writeBatch(u.db);
      if (first) b.set(u.ref('wbp', boss), { seq }); else b.update(u.ref('wbp', boss), { seq });
      b.set(u.ref('wraid', `${boss}_${seq}`), gen(seq, o));
      return b.commit();
    };
    ok(await denied(F.setDoc(bad.ref('wraid', `${boss}_1`), gen(1))), '자리표(wbp) 없이 마왕 세우기 거부');
    ok(await denied(F.setDoc(bad.ref('wbp', boss), { seq: 1 })), '마왕 문서 없이 자리표만 거부');
    ok(await denied(open(bad, 1, { total: H })), '처음부터 쓰러진 마왕 거부');
    ok(await denied(open(bad, 1, { maxHp: 5 })), '체력 5짜리 마왕 거부');
    ok(await denied((async () => { const b = F.writeBatch(bad.db); b.set(bad.ref('wbp', 'hacker'), { seq: 1 }); b.set(bad.ref('wraid', 'hacker_1'), { ...gen(1), boss: 'hacker' }); return b.commit(); })()), '없는 마왕 거부');
    ok(await allowed(open(friend, 1)), '첫 마왕 세우기(문파 없이도)');
    ok(await denied(open(bad, 2, {}, false)), '살아 있는데 다음 마왕 세우기 거부');
    const id = `${boss}_1`;
    ok(await denied(F.updateDoc(bad.ref('wraid', id), { maxHp: 10000000 })), '체력 바꾸기 거부');
    ok(await denied(F.updateDoc(bad.ref('wraid', id), { [`claimed.${bad.uid}`]: true })), '쓰러지기 전에 받기 거부');
    ok(await denied(F.updateDoc(bad.ref('wraid', id), { total: 500000, [`damage.${bad.uid}`]: 10, [`names.${bad.uid}`]: '나쁜' })), '친 것보다 체력 더 깎기 거부');
    ok(await denied(F.updateDoc(bad.ref('wraid', id), { total: 10, [`damage.${friend.uid}`]: 10 })), '남의 피해 고치기 거부');
    ok(await allowed(F.updateDoc(bad.ref('wraid', id), { total: 100, [`damage.${bad.uid}`]: 100, [`names.${bad.uid}`]: '나쁜' })), '정상 일격');
    ok(await denied(F.updateDoc(friend.ref('wraid', id), { total: H, [`damage.${friend.uid}`]: H - 100, [`names.${friend.uid}`]: '친구' })), '마무리인데 killedAt·killer 없으면 거부');
    ok(await allowed(F.updateDoc(friend.ref('wraid', id), { total: H, [`damage.${friend.uid}`]: H - 100, [`names.${friend.uid}`]: '친구', killedAt: F.serverTimestamp(), killer: friend.uid })), '마무리 일격');
    ok(await denied(F.updateDoc(bad.ref('wraid', id), { total: H, [`damage.${bad.uid}`]: 200 })), '쓰러진 뒤 더 치기 거부');
    ok(await allowed(F.updateDoc(friend.ref('wraid', id), { [`claimed.${friend.uid}`]: true })), '쓰러진 뒤 내 보상 표시');
    ok(await denied(F.updateDoc(bad.ref('wraid', id), { [`claimed.${friend.uid}`]: false })), '남의 보상 표시 거부');
    ok(await denied(F.updateDoc(boss_.ref('wraid', id), { [`claimed.${boss_.uid}`]: true })), '안 친 사람은 보상 표시 거부');
    ok(await denied(open(bad, 3, {}, false)), '다음 마왕은 seq+1만');
    ok(await allowed(open(bad, 2, {}, false)), '쓰러졌으면 누구든 다음 마왕을 세운다');
    ok(await allowed(F.getDoc(boss_.ref('wraid', `${boss}_2`))), '누구나 읽는다');
    ok(await denied(F.deleteDoc(friend.ref('wraid', `${boss}_2`))), '지우기 거부');
  }

  console.log('# 서열 점검 결과 (v476)');
  ok(await denied(F.getDoc(bad.ref('flags', bad.uid))), '점검 결과는 운영자만 읽는다');
  ok(await denied(F.setDoc(bad.ref('flags', bad.uid), { ok: true })), '스스로 되살리기 거부');

  console.log('# 새 시즌 서열 · 월드보스 · 대결 · 문파 (v486)');
  {
    const sp = (extra = {}) => ({ season: 's2', nickname: '새무인', lv: 30, job: 'sword', power: 5000, pvpPower: 4000, pvpScore: 1000, wbScore: 0, guildId: null, tv: 's2-0.4', signed: true, updatedAt: F.serverTimestamp(), ...extra });
    ok(await allowed(F.setDoc(friend.ref('s2_players', friend.uid), sp())), '새 시즌 서열 문서 만들기');
    ok(await denied(F.setDoc(bad.ref('s2_players', friend.uid), sp())), '남의 서열 문서 거부');
    ok(await denied(F.setDoc(bad.ref('s2_players', bad.uid), sp({ lv: 151 }))), '없는 레벨 거부');
    ok(await denied(F.setDoc(bad.ref('s2_players', bad.uid), sp({ season: 's1' }))), '다른 시즌 표시 거부');
    ok(await denied(F.setDoc(bad.ref('s2_players', bad.uid), sp({ gold: 1 }))), '모르는 칸 거부');
    ok(await denied(F.setDoc(bad.ref('s2_players', bad.uid), sp({ updatedAt: 5 }))), '서버 시각 아니면 거부');
    ok(await denied(F.setDoc(friend.ref('s2_players', friend.uid), sp({ lv: 20 }))), '레벨 줄이기 거부');
    ok(await allowed(F.setDoc(friend.ref('s2_players', friend.uid), sp({ stage: 237 }))), 'v819 최고 칸 올리기');
    ok(await allowed(F.setDoc(friend.ref('s2_players', friend.uid), sp({ stage: 9999 }))), 'v819 최고 칸 끝(9999)까지');
    ok(await allowed(F.setDoc(friend.ref('s2_players', friend.uid), sp())), 'v819 최고 칸이 없는 옛 판도 그대로 올라간다');
    ok(await denied(F.setDoc(friend.ref('s2_players', friend.uid), sp({ stage: 10000 }))), 'v819 없는 칸(9999 넘음) 거부');
    ok(await denied(F.setDoc(friend.ref('s2_players', friend.uid), sp({ stage: 12.5 }))), 'v819 정수가 아닌 칸 거부');
    ok(await denied(F.setDoc(friend.ref('s2_players', friend.uid), sp({ stage: 0 }))), 'v819 0칸 거부');
    ok(await denied(F.setDoc(friend.ref('s2_players', friend.uid), sp({ stage: '237' }))), 'v819 글자로 된 칸 거부');
    // v820 익명 플레이 기록 — 임의 번호 문서 · 정해진 칸만 · 읽기는 운영자만 · 번호를 알면 지울 수 있다
    { const RID = 'a1b2c3d4e5f6a1b2c3d4e5f6', st = (extra = {}) => ({ d: 3, lv: 37, st: 41, w: 'gear:0,hero:0', v: 820, day: '2026-12-24', at: F.serverTimestamp(), ...extra });
      ok(await allowed(F.setDoc(friend.ref('s2_stat', RID), st())), 'v820 익명 기록 만들기');
      ok(await allowed(F.setDoc(friend.ref('s2_stat', RID), st({ d: 4, lv: 40, st: 9999, w: '' }))), 'v820 익명 기록 고치기');
      ok(await denied(F.getDoc(friend.ref('s2_stat', RID))), 'v820 익명 기록은 쓴 사람도 못 읽는다(운영자만)');
      ok(await denied(F.getDocs(F.collection(bad.db, 's2_stat'))), 'v820 익명 기록 목록은 못 읽는다');
      ok(await denied(F.setDoc(bad.ref('s2_stat', bad.uid), st())), 'v820 계정 번호를 문서 이름으로 못 쓴다(임의 번호 모양만)');
      ok(await denied(F.setDoc(bad.ref('s2_stat', 'A1B2C3D4E5F6A1B2C3D4E5F6'), st())), 'v820 번호 모양이 다르면 거부');
      const R2 = 'ffffffffffffffffffffffff';
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ uid: bad.uid }))), 'v820 계정 번호 칸 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ nickname: '이름' }))), 'v820 이름 칸 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ w: 'hero:0,<b>나</b>' }))), 'v820 창 목록에 다른 글자 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ w: 'a'.repeat(601) }))), 'v820 창 목록이 너무 길면 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ lv: 151 }))), 'v820 없는 레벨 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ st: 10000 }))), 'v820 없는 칸 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ d: 0 }))), 'v820 0일째 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ day: '오늘' }))), 'v820 날짜 모양이 아니면 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), st({ at: 5 }))), 'v820 서버 시각 아니면 거부');
      ok(await denied(F.setDoc(bad.ref('s2_stat', R2), (() => { const o = st(); delete o.w; return o; })())), 'v820 칸이 빠지면 거부');
      ok(await allowed(F.deleteDoc(friend.ref('s2_stat', RID))), 'v820 번호를 아는 기기는 지울 수 있다(설정에서 끄기)');
    }
    const wk = '2026-11-16', wb = (u, o = {}) => F.setDoc(u.ref('s2_wboss', wk, 'p', u.uid), { name: '새무인', score: 10000, tries: 1, best: 10000, at: F.serverTimestamp(), ...o });
    ok(await allowed(wb(friend)), '월드보스 첫 점수');
    ok(await denied(wb(friend, { score: 20000, tries: 2 })), '월드보스 너무 빨리 다시 치기 거부(60초)');
    ok(await denied(wb(bad, { score: 9e6, best: 9e6 })), '한 번 상한 넘는 점수 거부');
    ok(await denied(wb(bad, { tries: 2 })), '처음부터 2번째 거부');
    ok(await denied(F.setDoc(bad.ref('s2_wboss', wk, 'p', friend.uid), { name: 'x', score: 1, tries: 1, best: 1, at: F.serverTimestamp() })), '남의 월드보스 점수 거부');
    const pv = (u, o = {}) => F.setDoc(u.ref('s2_pvp', u.uid), { name: '새무인', deck: '{}', score: 1000, lv: 30, at: F.serverTimestamp(), ...o });
    ok(await allowed(pv(friend)), '대결 방어 덱 올리기');
    ok(await denied(pv(bad, { deck: 'x'.repeat(3001) })), '너무 긴 덱 거부');
    ok(await denied(pv(bad, { score: 100000 })), '말이 안 되는 대결 점수 거부');
    const lg = (o = {}) => F.addDoc(F.collection(bad.db, 's2_pvp', friend.uid, 'log'), { by: bad.uid, name: '나쁜', win: true, d: -8, seed: 3, at: F.serverTimestamp(), ...o });
    ok(await allowed(lg()), '공격 기록 남기기');
    ok(await denied(lg({ by: boss.uid })), '남의 이름으로 공격 기록 거부');
    ok(await denied(lg({ d: -500 })), '큰 점수 깎기 거부');
    ok(await denied(F.getDocs(F.collection(bad.db, 's2_pvp', friend.uid, 'log'))), '남의 공격 기록 읽기 거부');
    ok(await allowed(F.setDoc(friend.ref('guilds', gid, 's2', 'train'), { data: '{}', at: F.serverTimestamp() })), '문파원은 새 시즌 문파 콘텐츠를 쓴다');
    ok(await denied(F.setDoc(bad.ref('guilds', gid, 's2', 'train'), { data: '{}', at: F.serverTimestamp() })), '문파원 아니면 거부');
    ok(await denied(F.setDoc(friend.ref('guilds', gid, 's2', 'hack'), { data: '{}', at: F.serverTimestamp() })), '모르는 콘텐츠 거부');
    ok(await denied(F.setDoc(bad.ref('fame', 'level'), { rows: [] })), '명예의 전당은 운영자만 쓴다');
    ok(await allowed(F.getDoc(bad.ref('fame', 'level'))), '명예의 전당은 누구나 읽는다');
  }

  console.log('# 창고');
  ok(await denied(F.addDoc(F.collection(friend.db, 'guilds', gid, 'stash'), { kind: 'equip', type: 'weapon', grade: 99, uid: friend.uid })), '없는 등급 장비 넣기 거부');
  ok(await denied(F.addDoc(F.collection(friend.db, 'guilds', gid, 'stash'), { kind: 'equip', type: 'weapon', grade: 1, uid: boss.uid })), '남 이름으로 넣기 거부');

  console.log(fails ? `!! ${fails}개 실패` : '규칙 공격 시험 전부 통과');
  process.exit(fails ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
