// v854 방치 보상이 다 차면 알림 하나 — 설정에서 켠 사람만. 서버도 바깥 연결도 쓰지 않는다.
//   ① 게임이 뒤에 켜져 있으면(컴퓨터의 다른 탭 · 최소화) 이 페이지의 시계가 12시간 뒤에 띄운다
//   ② 앱으로 설치한 크롬(안드로이드 · 컴퓨터)이면 브라우저가 하루 한두 번 깨우는 서비스워커(periodicsync — sw.js의 capCheck)가 띄운다. 언제 깨울지는 브라우저가 정해 늦을 수 있다
//   마지막으로 게임을 본 때는 IndexedDB에 적는다(서비스워커는 localStorage를 못 읽는다). 아이폰 · 설치 안 한 손전화는 둘 다 안 되어 설정에 줄이 없다
import { OFFLINE_CAP_H } from '../tables/economy.js';
const TAG = 'cap', FROM_H = 8;   // 이 시간부터는 다 차지 않았어도 「N시간 몫」으로 알린다 — 다음에 깨워 줄 때는 12시간 넘게 뒤라서
function db(fn) {
  return new Promise((ok, no) => {
    const r = indexedDB.open('ifu-note', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('kv');
    r.onerror = () => no(r.error);
    r.onsuccess = () => { const d = r.result, t = d.transaction('kv', 'readwrite'), q = fn(t.objectStore('kv')); t.oncomplete = () => { d.close(); ok(q.result); }; t.onerror = t.onabort = () => { d.close(); no(t.error); }; };
  });
}
const put = (v) => db((s) => s.put(v, TAG)).catch(() => {});
const reg = () => navigator.serviceWorker.getRegistration().catch(() => null);
const has = typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator && 'indexedDB' in window && typeof ServiceWorkerRegistration !== 'undefined' && 'showNotification' in ServiceWorkerRegistration.prototype;
const deep = has && 'periodicSync' in ServiceWorkerRegistration.prototype;
// 이 기기에서 할 수 있는 길 — 'app' 꺼 두어도 · 'page' 뒤에 켜져 있는 동안 · '' 없음
export const noteKind = (app) => (!has ? '' : app && deep ? 'app' : matchMedia('(pointer: coarse)').matches ? '' : 'page');
export const noteDenied = () => has && Notification.permission === 'denied';
let on = false, timer = 0;
async function wake() { try { const r = await reg(); await r.periodicSync.register(TAG, { minInterval: 12 * 3600e3 }); return true; } catch { return false; } }   // 설치 안 했거나 아직 드물게 연 앱이면 거절한다
const stamp = () => (on ? put({ on: true, at: Date.now(), cap: OFFLINE_CAP_H, from: FROM_H }) : null);
const clear = async () => { try { for (const n of await (await reg())?.getNotifications({ tag: TAG }) || []) n.close(); } catch { /* 없음 */ } };
// 켜기 · 끄기 — 'on' 꺼 두어도 온다 · 'page' 뒤에 켜져 있는 동안만 · 'denied' 막혀 있음 · 'off'
export async function noteSet(v) {
  if (!v) { on = false; clearTimeout(timer); await put({ on: false }); try { await (await reg())?.periodicSync?.unregister(TAG); } catch { /* 없음 */ } return 'off'; }
  if (Notification.permission !== 'granted' && await Notification.requestPermission() !== 'granted') return 'denied';
  on = true; await stamp(); return deep && await wake() ? 'on' : 'page';
}
// 켤 때 · 돌아왔을 때 — 떠 있던 알림을 걷고 본 때를 새로 적는다
export function noteBack(v) {
  on = !!v && has && Notification.permission === 'granted'; clearTimeout(timer); if (!on) return;
  stamp(); clear(); if (deep) wake();
}
// 자리를 비울 때 — 페이지가 살아 있으면 12시간 뒤에 직접
export function noteAway(ms = OFFLINE_CAP_H * 3600e3) {
  if (!on) return; stamp(); clearTimeout(timer);
  timer = setTimeout(async () => { if (!document.hidden) return; try { (await reg())?.active?.postMessage({ type: 'CAP' }); } catch { /* 없음 */ } }, ms);
}
export const noteTick = () => { if (on && !document.hidden) stamp(); };
