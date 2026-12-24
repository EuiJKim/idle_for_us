// 새 시즌 익명 플레이 기록(v820) — 어디서 그만두는지 · 어느 창을 안 여는지 알려고 모은다.
//   기기마다 임의 번호 하나(문서 이름 · 계정과 이어지지 않는다). 이름 · 계정 · 기기 정보는 담지 않는다.
//   보내는 것: 며칠째(d) · 레벨(lv) · 가장 멀리 간 칸(st) · 열어 본 창(w) · 판 번호(v) · 보낸 날(day) · 서버가 받은 시각(at). 설정에서 끄면 보낸 기록도 지운다.
//   화면에 적는 글(안내 창 · 설정 줄 · 소식)은 이 일곱 칸을 빠짐없이 말해야 한다 — 「보낸 날짜와 시각」이 day · at이다(v823)
//   안내를 본 기기에서만 보낸다(ok · v822) — 소식 창의 익명 기록 글 · 안내 창 · 설정 스위치 가운데 하나를 거친 기기
export const STAT_KEY = 'ifu.s2.stat';
export const STAT_GAP = { day: 30 * 60000, leave: 5 * 60000 };   // 같은 날에는 30분에 한 번 · 화면을 떠날 때는 5분에 한 번(바뀐 것이 있을 때만)
export const STAT_WINS = 60;   // 열어 본 창은 60개까지(지금 37개)
export const STAT_ASK = { lv: 5, ms: 10 * 60000 };   // v822 안내 창 — 새로 시작한 판은 Lv 5가 되거나 10분이 지난 뒤(첫 몇 분은 길 안내에 맡긴다)
export const STAT_NEWS = [820, 822, 823];   // 익명 기록을 알린 소식 글 — 소식 창에서 이 글을 본 기기는 안내를 본 것
const RID = /^[a-f0-9]{24}$/, WKEY = /^[a-z0-9]+:[0-9]+$/;
export const newRid = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return [...a].map((x) => x.toString(16).padStart(2, '0')).join(''); };
const blank = () => ({ rid: '', day: '', at: 0, sig: '', w: [], del: [], ok: 0 });
export function statLoad() {
  try {
    const o = JSON.parse(localStorage.getItem(STAT_KEY) || '{}');
    return { rid: RID.test(o.rid) ? o.rid : '', day: typeof o.day === 'string' ? o.day : '', at: +o.at || 0, sig: typeof o.sig === 'string' ? o.sig : '',
      w: Array.isArray(o.w) ? o.w.filter((k) => WKEY.test(k)).slice(0, STAT_WINS) : [], del: Array.isArray(o.del) ? o.del.filter((r) => RID.test(r)).slice(-5) : [], ok: o.ok ? 1 : 0 };
  } catch { return blank(); }
}
export function statSave(o) { try { localStorage.setItem(STAT_KEY, JSON.stringify(o)); } catch { /* 못 쓰면 이번만 */ } }
// 보내는 한 줄 — 규칙(firestore.rules s2_stat)과 같은 칸 · 같은 범위
export const STAT_KEYS = ['d', 'lv', 'st', 'w', 'v', 'day', 'at'];
export function statDoc({ created, now, lv, top, w, build, day }) {
  return { d: Math.max(1, Math.min(9999, created > 1e12 ? Math.floor((now - created) / 86400000) + 1 : 1)), lv: Math.max(1, Math.min(150, lv | 0)), st: Math.max(1, Math.min(9999, top | 0)),
    w: [...w].filter((k) => WKEY.test(k)).sort().join(',').slice(0, 600), v: Math.max(820, Math.min(99999, build | 0)), day };
}
// 운영자 요약 — 그만둔 기기(마지막으로 보낸 지 quitDays일 넘음)가 며칠째에 멈췄는지 · 그때 레벨 · 칸(가운데 값) · 창마다 열어 본 기기 수
export const STAT_BUCKETS = [[1, 1, '1일째'], [2, 3, '2~3일째'], [4, 7, '4~7일째'], [8, 14, '8~14일째'], [15, 30, '15~30일째'], [31, 1e9, '31일째부터']];
export function statSummary(rows, today, quitDays = 3) {
  const dayN = (s) => Math.floor(Date.parse(`${s}T00:00:00Z`) / 86400000), t = dayN(today);
  const med = (a) => { if (!a.length) return 0; const s = [...a].sort((x, y) => x - y); return s[Math.floor((s.length - 1) / 2)]; };
  const ok = (rows || []).filter((r) => r && r.d >= 1 && /^\d{4}-\d{2}-\d{2}$/.test(r.day || ''));
  const quit = ok.filter((r) => t - dayN(r.day) > quitDays), live = ok.filter((r) => t - dayN(r.day) <= quitDays);
  const by = (list) => STAT_BUCKETS.map(([lo, hi, name]) => { const L = list.filter((r) => r.d >= lo && r.d <= hi); return { name, n: L.length, lv: med(L.map((r) => r.lv | 0)), st: med(L.map((r) => r.st | 0)) }; });
  const count = (list) => { const o = {}; for (const r of list) for (const k of new Set(String(r.w || '').split(','))) if (k) o[k] = (o[k] || 0) + 1; return o; };
  const q1 = quit.filter((r) => r.d <= 1);
  return { n: ok.length, live: live.length, quit: quit.length, quitBy: by(quit), liveBy: by(live), wins: count(ok), q1: q1.length, wins1: count(q1) };
}
