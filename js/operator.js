// v813 운영자 일 — 신고함(신고 보기 · 말 지우기 · 입막음 · 풀기). 옛 게임과 새 게임이 함께 쓴다.
//   operatorNet — 두 게임의 서버 이음(js/net.js · js/s2/ui/net.js)에 얹는 서버 함수. this.fs · this.db · this.uid만 본다
//   reportList — 신고함 창 안의 목록. 창 틀과 알림은 게임마다 제 것을 쓴다
import { ADMIN_UID } from './firebase-config.js';

const docAt = (net, path) => net.fs.doc(net.db, ...path);
// 신고(mid)가 가리키는 말의 자리 — 옛 전체 채팅은 id 그대로 · s2:id(새 게임 전체) · s2g:문파/id(새 게임 문파). 문파가 안 적힌 v811까지의 신고(s2g:id)는 찾을 수 없다(null)
function talkPath(mid) {
  const m = /^(s2g?):(?:([^/]+)\/)?([^/]+)$/.exec(mid || '');
  if (!m) return mid && !/[:/]/.test(mid) ? ['chat', mid] : null;
  return m[1] === 's2' ? ['s2_chat', 'world', 'msgs', m[3]] : m[2] ? ['guilds', m[2], 'messages', m[3]] : null;
}

export const operatorNet = {
  isAdmin() { return !!this.uid && this.uid === ADMIN_UID; },
  async reports() {
    if (!this.isAdmin()) return [];
    const { collection, query, orderBy, limit, getDocs } = this.fs;
    const snap = await getDocs(query(collection(this.db, 'reports'), orderBy('at', 'desc'), limit(60)));
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  },
  // 기다리는 신고 수 — 운영자가 아니면 서버에 묻지 않는다
  async reportCount() { return this.isAdmin() ? (await this.fs.getCountFromServer(this.fs.collection(this.db, 'reports'))).data().count : 0; },
  async dropReport(id) { if (this.isAdmin()) await this.fs.deleteDoc(docAt(this, ['reports', id])); },
  // 서버에 있는 그 말 — 지워졌으면 false · 찾을 수 없으면 null
  async talkGet(mid) { const p = talkPath(mid); if (!p) return null; const d = await this.fs.getDoc(docAt(this, p)); return d.exists() ? d.data() : false; },
  async deleteTalk(mid) { const p = talkPath(mid); if (this.isAdmin() && p) await this.fs.deleteDoc(docAt(this, p)); },
  // ms: 막을 시간(밀리초) · Infinity면 영구
  async mute(uid, name, ms, reason = '') {
    if (!this.isAdmin() || !uid || uid === this.uid) return false;
    const until = this.fs.Timestamp.fromMillis(Number.isFinite(ms) ? Date.now() + ms : 253402300799000);
    await this.fs.setDoc(docAt(this, ['mutes', uid]), { until, by: this.uid, reason: String(reason).slice(0, 60), name: String(name || '').slice(0, 12) });
    return true;
  },
  async unmute(uid) { if (this.isAdmin()) await this.fs.deleteDoc(docAt(this, ['mutes', uid])); },
  // 지금 막힌 무인 — 기한이 지난 것은 빼고 · 오래 막힌 순
  async mutes() {
    if (!this.isAdmin()) return [];
    const { collection, query, where, orderBy, limit, getDocs, Timestamp } = this.fs;
    const snap = await getDocs(query(collection(this.db, 'mutes'), where('until', '>', Timestamp.now()), orderBy('until', 'desc'), limit(40)));
    return snap.docs.map((d) => ({ uid: d.id, ...d.data() }));
  },
};

const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids.filter((k) => k !== null)); return e; };
const when = (t) => t?.toDate?.().toLocaleString('ko-KR', { month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit' }) || '';
const till = (t) => { const d = t?.toDate?.(); return !d ? '' : d.getFullYear() > 9000 ? '영구' : `${when(t)}까지`; };
const why = (err) => err?.code || err?.message || '';
const SRC = (mid) => (/^s2g:/.test(mid || '') ? '새 게임 문파' : /^s2:/.test(mid || '') ? '새 게임' : '');   // 입막음은 두 게임의 전체 · 문파 대화에 모두 듣는다
const MUTES = [['1시간', 3600e3], ['1일', 86400e3], ['영구', Infinity]];

// 신고함 목록 — 신고(같은 말은 한 줄로) 아래에 지금 막힌 무인. 단추를 누르면 그 줄을 잠그고, 끝나면 목록을 다시 읽는다
export function reportList(net, toast) {
  const list = el('div', 'report-list', el('p', 'muted', '불러오는 중…'));
  let seq = 0;   // 겹쳐 읽으면 나중에 시작한 것만 그린다
  const btn = (label, cls, run) => {
    const b = el('button', `btn ${cls}`, label); b.type = 'button';
    b.onclick = async () => { for (const x of b.parentNode.children) x.disabled = true; try { toast(await run()); } catch (err) { toast(`하지 못했어요 — ${why(err)}`); } paint(); };
    return b;
  };
  // 지우기와 입막음을 이어서 할 수 있게, 하나가 남아 있으면(left) 신고를 남겨 둔다 — 둘 다 했거나 넘기면 사라진다
  const done = async (r, msg, left) => { if (!left) for (const id of r.ids) await net.dropReport(id); return msg; };
  const row = (r, now) => {
    const own = r.uid === net.uid, name = r.name || '무명', src = SRC(r.mid);   // 운영자 자신의 말이 신고되면 막을 수는 없다
    // 신고 글은 보낸 사람이 적은 것이라 서버에 있는 실제 말과 견준다
    const other = r.real && (r.real.uid !== r.uid || String(r.real.text || '').slice(0, 200) !== r.text);
    const state = [now.has(r.uid) ? '입막음 중' : '', r.real === false ? '지워진 말' : r.real ? '' : '지울 말을 못 찾음'];
    return el('div', 'report-row',
      el('div', '', el('b', '', name), el('small', 'muted', ` · ${[`신고 ${r.ids.length}명`, src, when(r.at), ...state].filter(Boolean).join(' · ')}`)),
      el('p', 'report-text', r.text || '(빈 말)'),
      other ? el('p', 'report-text', el('b', '', '신고 글이 실제 말과 달라요'), ` — 실제는 ${r.real.name || r.real.nick || '무명'}: ${r.real.text}`) : null,
      el('div', 'btn-row',
        own ? null : el('small', 'muted', '입막음'), ...(own ? [] : MUTES.map(([t, ms]) => btn(t, '', async () => { await net.mute(r.uid, r.name, ms, r.text); return done(r, `${name} — ${t} 입막음`, !!r.real); }))),
        r.real ? btn('말 지우기', 'danger', async () => { await net.deleteTalk(r.mid); return done(r, '말을 지웠어요', !own && !now.has(r.uid)); }) : null,
        btn('넘기기', '', () => done(r, '넘겼어요'))));
  };
  const held = (m) => el('div', 'report-row held',
    el('div', '', el('b', '', m.name || '무명'), el('small', 'muted', ` · ${till(m.until)}`)),
    el('p', 'report-text', m.reason || ''),
    el('div', 'btn-row', btn('풀기', '', async () => { await net.unmute(m.uid); return `${m.name || '무명'} — 입막음을 풀었어요`; })));
  async function paint() {
    const my = ++seq;
    const [R, M] = await Promise.all([net.reports().catch((err) => ({ err })), net.mutes().catch((err) => ({ err }))]);
    if (my !== seq) return;
    if (R.err) { list.replaceChildren(el('p', 'muted', `불러오지 못했어요 — ${why(R.err)}`)); return; }
    // 같은 말을 여럿이 신고했으면 하나로(몇 명이 했는지)
    const by = new Map(); for (const r of R) { const k = r.mid || r.id, o = by.get(k); if (o) o.ids.push(r.id); else by.set(k, { ...r, ids: [r.id] }); }
    const rows = [...by.values()], now = new Set(M.err ? [] : M.map((m) => m.uid));
    await Promise.all(rows.map(async (r) => { r.real = await net.talkGet(r.mid).catch(() => null); }));
    if (my !== seq) return;
    list.replaceChildren(...(rows.length ? rows.map((r) => row(r, now)) : [el('p', 'muted', '신고가 없어요 👍')]),
      ...(M.err ? [el('p', 'muted', `입막음 목록을 불러오지 못했어요 — ${why(M.err)}`)] : M.length ? [el('b', '', `입막음 중 ${M.length}명`), ...M.map(held)] : []));
  }
  paint();
  return list;
}
