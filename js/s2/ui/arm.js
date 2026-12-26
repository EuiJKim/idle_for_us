// v847 무인의 두 팔과 손 — 몸 그림에는 빈 소매가 둘 그려져 있다. 그 소매에서 손이 나와 무기를 감아쥔다.
//   전엔 살색 공 하나가 무기 자리에 떠 있었고(팔이 이어지지 않았다), 장갑을 껴도 맨손이었다. 다른 손은 아예 없었다.
//   battle.js drawFighter가 새 게임 무인(o.arms)일 때만 부른다 — 옛 게임은 그대로.
//   좌표: 몸 좌표(발밑 0,0 · 오른쪽을 볼 때 · 위가 -). 자세의 손 자리는 전처럼 앞 어깨(SH)에서 [각도, 길이]
import { putWeapon } from '../../art.js';

const SH = [9, -58], JOINT = [[-7, -56.5], [9, -57]], CUFF = [[-9.6, -39.8], [13, -38.8]];   // 어깨(가까운 · 앞) · 그려진 소매 끝(가까운 · 앞)
const INK = 'rgba(26,17,11,0.92)', TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)), ss = (v) => { const q = clamp(v); return q * q * (3 - 2 * q); }, mix = (a, b, k) => a + (b - a) * k;
// 옷 등급마다 — 소매 빛깔 [밝음, 바탕, 그늘] · 몸 그림에서 오려 낼 아래 소매(다각형 · 팔꿈치 · 소맷부리 — 그림 px). 새 그림 없이 그 옷의 소매가 팔을 따라 돈다
const SLV = [['#8a7a69', '#786858', '#3b3229'], ['#45664b', '#304b35', '#17261a'], ['#7387ab', '#536486', '#2f3b55'], ['#5d4370', '#452f55', '#1e1228'], ['#f6ecd6', '#e6d6b8', '#a88a55'], ['#9c3a26', '#7a2519', '#3c1009'], ['#efe9de', '#d9d1c5', '#8d8478']];
const CUT = [
  [[84, 62, 70, 92, 57, 116, 46, 135, 56, 147, 68, 154, 88, 163, 109, 165, 114, 144, 118, 118, 119, 88, 121, 62], 100, 72, 79, 150],
  [[82, 68, 76, 84, 72, 104, 66, 124, 60, 141, 66, 150, 76, 156, 94, 160, 98, 142, 102, 122, 109, 106, 113, 92, 114, 70], 99, 74, 79, 150],
  [[84, 62, 66, 98, 50, 132, 62, 140, 63, 146, 74, 158, 90, 167, 110, 171, 114, 152, 121, 120, 123, 92, 126, 64], 104, 72, 84, 150],
  [[82, 80, 72, 100, 56, 127, 66, 138, 80, 147, 96, 154, 113, 155, 118, 136, 123, 118, 126, 94, 127, 78], 104, 84, 87, 141],
  [[80, 64, 66, 92, 49, 139, 56, 148, 68, 152, 66, 160, 84, 170, 108, 176, 112, 158, 117, 132, 120, 100, 123, 66], 100, 76, 82, 156],
  [[80, 84, 70, 102, 53, 134, 62, 144, 78, 154, 96, 162, 114, 165, 117, 146, 122, 124, 126, 104, 127, 82], 103, 90, 86, 149],
  [[82, 62, 66, 96, 51, 137, 60, 146, 76, 156, 96, 164, 118, 166, 120, 146, 123, 118, 124, 92, 126, 62], 103, 74, 85, 151]];
const PX = 50 / 276, cuts = [];   // 그림 1px = 몸 좌표
function sleeveCut(g, im) {
  if (cuts[g] || !im || !CUT[g] || typeof document === 'undefined') return cuts[g];
  const [P, ax, ay, bx, by] = CUT[g], len = Math.hypot(bx - ax, by - ay), c = document.createElement('canvas'); c.width = Math.ceil(len + 52); c.height = 104; const x = c.getContext('2d');
  x.translate(18, 52); x.rotate(-Math.atan2(by - ay, bx - ax)); x.translate(-ax, -ay);
  const path = (i0, n) => { x.beginPath(); for (let i = i0; i < i0 + n; i += 2) x.lineTo(P[i], P[i + 1]); };
  x.save(); path(0, P.length); x.closePath(); x.clip(); x.drawImage(im, 0, 0); x.restore();
  x.strokeStyle = INK; x.lineWidth = 4; x.lineJoin = 'round'; path(P.length - 10, 10); x.stroke();   // 몸에 붙어 있던 쪽은 먹선이 없다
  x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'destination-out'; const f = x.createLinearGradient(6, 0, 22, 0); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = f; x.fillRect(0, 0, 22, 104);   // 팔꿈치 쪽은 위팔로 스며든다
  return (cuts[g] = { c, len, ox: 18, oy: 52 });
}

// 맨주먹 — 권갑 그림과 같은 시점(손등 · 위가 마디 · 엄지는 왼쪽). 한 번만 그려 둔다
let bare = null;
function bareFist() {
  if (bare || typeof document === 'undefined') return bare;
  const c = document.createElement('canvas'); c.width = 96; c.height = 100; const x = c.getContext('2d'), rr = (a, b, w, h, r) => { x.beginPath(); x.roundRect(a, b, w, h, r); };
  x.lineJoin = x.lineCap = 'round'; x.strokeStyle = '#2c1b11'; x.lineWidth = 9;
  const shape = () => { rr(20, 50, 56, 48, 12); x.fill(); x.stroke(); rr(10, 26, 78, 52, 18); x.fill(); x.stroke(); [[12, 14], [31, 8], [50, 9], [69, 16]].forEach(([a, b]) => { rr(a, b, 18, 40, 9); x.fill(); x.stroke(); }); };
  x.fillStyle = '#e6c298'; shape();
  const g = x.createLinearGradient(10, 6, 80, 96); g.addColorStop(0, '#f6dcb8'); g.addColorStop(0.5, '#e6c298'); g.addColorStop(1, '#c08f63');
  x.fillStyle = g; x.strokeStyle = 'rgba(0,0,0,0)'; shape();
  x.strokeStyle = 'rgba(92,54,30,0.75)'; x.lineWidth = 4;
  for (const [a, b] of [[30.5, 16], [49.5, 14], [68.5, 18]]) { x.beginPath(); x.moveTo(a, b); x.lineTo(a, 46); x.stroke(); }
  x.lineWidth = 3; x.beginPath(); x.moveTo(16, 50); x.quadraticCurveTo(48, 60, 84, 50); x.stroke();
  // 엄지
  x.save(); x.translate(17, 50); x.rotate(0.5); x.fillStyle = '#eccba2'; x.strokeStyle = '#2c1b11'; x.lineWidth = 5; rr(-9, -22, 19, 40, 9.5); x.fill(); x.stroke(); x.restore();
  bare = c; return c;
}
// 주먹 — 손 자리(0,0) · 날은 -y. 권갑 그림의 위쪽(주먹)만 잘라 옆으로 눕혀 자루를 감아쥔 모양으로(마디는 날의 오른쪽 · 엄지는 날 쪽)
const FW = 8.4;
// 무기 그림의 자루가 그림 한가운데가 아니다(술 · 날개가 한쪽으로 나온다) — 그 자루가 손안에 오게 옮길 몫 [옆, 날 반대쪽]
export const GRIP = { 'wp-spear': [11.2, 0], 'wp-sword': [4.6, 4.8], 'wp-s2-spear-0': [1.3, 0], 'wp-s2-spear-1': [1.3, 0], 'wp-s2-spear-2': [1.3, 0], 'wp-s2-spear-3': [2.5, 0], 'wp-s2-spear-4': [2.8, 0], 'wp-s2-spear-5': [1.2, 0], 'wp-s2-spear-6': [2.4, 0], 'wp-s2-staff-1': [0.6, 0], 'wp-s2-staff-2': [1.5, 0] };
function fist(ctx, im) {
  ctx.save(); ctx.rotate(Math.PI / 2);
  if (im) { const w = FW * 1.02, sh = im.height * 0.47, h = w * sh / im.width; ctx.drawImage(im, 0, 0, im.width, sh, -w / 2, -h * 0.56, w, h); }
  else { const b = bareFist(); if (b) { const h = FW * b.height / b.width; ctx.drawImage(b, -FW / 2, -h * 0.5, FW, h); } }
  ctx.restore();
}
function elbow(s, h, l1, l2) {
  const dx = h[0] - s[0], dy = h[1] - s[1], d = Math.max(1e-3, Math.hypot(dx, dy)), k = Math.max(1, d / ((l1 + l2) * 0.985)), a = l1 * k, b = l2 * k, c = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1), th = Math.atan2(dy, dx) + Math.acos(c);
  return [s[0] + Math.cos(th) * a, s[1] + Math.sin(th) * a];
}
// 팔 하나 — 어깨 s → 손목 w. 그려진 소매 끝(cuff)에서 멀수록 소매를 덧그린다(가까우면 그려진 소매에서 손목만 나온다)
function limb(ctx, s, w, cuff, C, armIm, cut) {
  const far = Math.hypot(w[0] - cuff[0], w[1] - cuff[1]), vis = ss((far - 7.6) / 5);
  let from = cuff;
  if (vis > 0) {
    const e = elbow(s, w, 12.5, 15), fa = Math.atan2(w[1] - e[1], w[0] - e[0]), L = Math.hypot(w[0] - e[0], w[1] - e[1]), ua = Math.atan2(e[1] - s[1], e[0] - s[0]), cf = Math.cos(fa), sf = Math.sin(fa), q = cut ? 0.7 : 0.74;
    const c = [e[0] + cf * L * q, e[1] + sf * L * q], ux = Math.cos(ua), uy = Math.sin(ua), r0 = 4.4, r1 = 4.7;
    ctx.save(); ctx.globalAlpha *= vis; ctx.lineJoin = ctx.lineCap = 'round'; ctx.strokeStyle = INK;
    // 위팔 — 어깨 쪽은 옷으로 스며들게(빛깔 · 먹선이 옅게 시작한다)
    ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(ua); const ul = Math.hypot(e[0] - s[0], e[1] - s[1]), dn = ux >= 0 ? 1 : -1, along = (col, a) => { const g = ctx.createLinearGradient(-2, 0, ul + r1, 0); g.addColorStop(0, col + '00'); g.addColorStop(0.45, col + a); g.addColorStop(1, col + a); return g; };
    const tube = () => { ctx.beginPath(); ctx.moveTo(-3, -r0 + 0.8); ctx.quadraticCurveTo(ul * 0.5, -r1 - 0.3, ul, -r1); ctx.arc(ul, 0, r1, -Math.PI / 2, Math.PI / 2); ctx.quadraticCurveTo(ul * 0.5, r1 + 0.3, -3, r0 - 0.8); };
    ctx.fillStyle = along(C[1], 'ff'); tube(); ctx.fill();
    ctx.fillStyle = along(C[2], '8c'); ctx.beginPath(); ctx.moveTo(-3, (r0 - 0.8) * dn); ctx.quadraticCurveTo(ul * 0.5, (r1 + 0.3) * dn, ul, r1 * dn); ctx.lineTo(ul + r1 * 0.7, r1 * 0.7 * dn); ctx.quadraticCurveTo(ul * 0.5, 0.6 * dn, -3, 1.6 * dn); ctx.fill();   // 아래쪽 그늘
    ctx.fillStyle = along(C[0], '73'); ctx.beginPath(); ctx.moveTo(-1, -2.8 * dn); ctx.quadraticCurveTo(ul * 0.5, -(r1 - 0.8) * dn, ul, -(r1 - 1) * dn); ctx.quadraticCurveTo(ul * 0.5, -(r1 - 2.6) * dn, -1, -1.6 * dn); ctx.fill();   // 위쪽 빛
    ctx.strokeStyle = along('#1a110b', 'e0'); ctx.lineWidth = 0.95; tube(); ctx.stroke(); ctx.restore();
    // 아래팔 소매
    ctx.translate(e[0], e[1]); ctx.rotate(fa); const m = cf >= 0 ? 1 : -1;
    if (cut) { ctx.scale(L * q / cut.len, PX * 0.9 * m); ctx.drawImage(cut.c, -cut.ox, -cut.oy); }
    else {
      const x1 = L * q, a = 5, b = 6.4; ctx.scale(1, m); ctx.strokeStyle = INK;
      const g2 = ctx.createLinearGradient(0, -a, 0, b); g2.addColorStop(0, C[0]); g2.addColorStop(0.42, C[1]); g2.addColorStop(1, C[2]); ctx.fillStyle = g2;
      ctx.beginPath(); ctx.moveTo(-1.5, -r1 + 0.4); ctx.quadraticCurveTo(x1 * 0.5, -r1 - 0.2, x1, -a); ctx.lineTo(x1 - 1.6, b); ctx.quadraticCurveTo(x1 * 0.4, r1 + 0.6, -1.5, r1 - 0.4); ctx.closePath(); ctx.fill();
      ctx.lineWidth = 1.15; ctx.beginPath(); ctx.moveTo(-0.5, -r1 + 0.3); ctx.quadraticCurveTo(x1 * 0.5, -r1 - 0.2, x1, -a); ctx.lineTo(x1 - 1.6, b); ctx.quadraticCurveTo(x1 * 0.4, r1 + 0.6, -0.5, r1 - 0.3); ctx.stroke();
      ctx.strokeStyle = C[2]; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(1, 1.4); ctx.quadraticCurveTo(x1 * 0.5, 0.6, x1 - 2.6, 2.6); ctx.moveTo(2, -1.6); ctx.quadraticCurveTo(x1 * 0.5, -2, x1 - 4, -1); ctx.stroke();
      ctx.strokeStyle = C[3] || C[2]; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x1 - 1.6, -a + 0.7); ctx.quadraticCurveTo(x1 - 3.6, 0.6, x1 - 3.1, b - 0.8); ctx.stroke();
      ctx.beginPath(); ctx.ellipse(x1 - 0.8, 0.7, 1.9, 5.5, 0.14, 0, TAU); ctx.fillStyle = C[2]; ctx.fill(); ctx.fillStyle = 'rgba(8,5,3,0.5)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 0.9; ctx.stroke();
    }
    ctx.restore(); from = [mix(cuff[0], c[0], vis), mix(cuff[1], c[1], vis)];
  }
  // 손목 — 보호대 그림(없으면 살)
  const L = Math.hypot(w[0] - from[0], w[1] - from[1]) + 2.4;
  ctx.save(); ctx.translate(from[0], from[1]); ctx.rotate(Math.atan2(w[1] - from[1], w[0] - from[0]));
  if (armIm) { const h = 6.6, k = armIm.width * 0.62; ctx.drawImage(armIm, armIm.width - k, 0, k, armIm.height, -0.6, -h / 2, L, h); }
  else { ctx.fillStyle = '#d9b186'; ctx.strokeStyle = INK; ctx.lineWidth = 1.1; ctx.beginPath(); ctx.roundRect(-0.6, -2.5, L, 5, 1.6); ctx.fill(); ctx.stroke(); }
  ctx.restore();
}
// 자세가 없을 때(창 · 카드) — 앞 소매 끝에 무기를 들고 선다. lunge(1 → 0)면 앞으로 내질렀다 돌아온다
const REST = { sword: [[1.32, 24.6], -1], spear: [[1.3, 24.4], -1.4], staff: [[1.3, 24.4], -1.4], fist: [[1.0, 21], -0.5], bow: [[1.0, 24], 0] };
const HIT = { sword: [[0.12, 29], 0.12], spear: [[0.02, 31], 0], staff: [[0.1, 30], -0.4], fist: [[-0.05, 32], -0.05], bow: [[0.7, 25], 0] };
export function restPose(weapon, t = 0, lunge = 0, run = false) {
  const R = REST[weapon] || REST.sword, H = HIT[weapon] || HIT.sword, k = ss(Math.min(1, lunge * 1.3)), br = Math.sin(t * 2.2);
  return { hand: [mix(R[0][0] + br * 0.02 + (run ? Math.sin(t * 14) * 0.14 : 0), H[0][0], k), mix(R[0][1] + br * 0.4, H[0][1], k)], blade: mix(R[1] + br * 0.03 + (run ? Math.sin(t * 14) * 0.08 : 0), H[1], k), wscale: 1, pull: lunge };
}
export function drawArms(ctx, { look, o, t, P, weapon, key, vec, col }) {
  const p = P || restPose(weapon, t, o.lunge || 0, o.run), two = weapon === 'spear' || weapon === 'staff', isFist = weapon === 'fist', isBow = weapon === 'bow';
  const cut = look.slv >= 0 ? sleeveCut(look.slv, look.slvIm) : null, C = look.slv >= 0 ? SLV[look.slv] : [col.light, col.main, col.dark, look.band || col.dark], armIm = look.s2arm || null, fIm = look.s2fist || null;
  const swing = P?.swing || (o.run ? Math.sin(t * 14) * 6 : 0);
  let hx, hy, bl = p.blade;
  const pull = isBow ? Math.min(1, (P ? (P.pull ?? 0) : (o.lunge || 0)) * 1.4) : 0;
  if (isBow) { const aim = p.aim || 0, q = Math.max(ss(pull / 0.4), ss(Math.abs(aim) / 0.5)), ux = mix(10.5, 16 + pull * 2, q), uy = mix(22, 19, q), a = Math.atan2(uy, ux) + aim, l = Math.hypot(ux, uy); hx = SH[0] + Math.cos(a) * l; hy = SH[1] + Math.sin(a) * l + Math.sin(t * 2.2) * 0.5 + (o.run ? Math.sin(t * 14) * 0.8 : 0); bl = aim; }
  else { hx = SH[0] + Math.cos(p.hand[0]) * p.hand[1]; hy = SH[1] + Math.sin(p.hand[0]) * p.hand[1]; }
  const bx = Math.cos(bl), by = Math.sin(bl), H = [hx, hy];
  // 어깨 — 손이 몸 뒤쪽이면 가까운 어깨에서, 앞이면 앞 어깨에서(사이는 이어진다)
  const k = ss((hx + 3) / 13), s = [mix(JOINT[0][0], JOINT[1][0], k), mix(JOINT[0][1], JOINT[1][1], k)], cuff = k > 0.5 ? CUFF[1] : CUFF[0];
  // 다른 손 — 쉬면 가까운 소매 끝에. 두 손 무기면 자루 뒤쪽을, 궁사면 시위를, 권사면 가슴 앞에서 주먹을 쥔다
  const rest = [CUFF[0][0] - 0.6 - swing * 0.35, CUFF[0][1] + 5 + Math.sin(t * 2.2 + 1) * 0.3];
  let O = rest, ob = 1.2, ow = 0;
  if (two) { const g = 15, T = [hx - bx * g, hy - by * g], d = Math.hypot(T[0] - JOINT[0][0], T[1] - JOINT[0][1]); ow = ss((34 - d) / 6) * ss((T[0] + 22) / 8); O = [mix(rest[0], T[0], ow), mix(rest[1], T[1], ow)]; ob = bl; }
  else if (isBow) { const n = 0.72 * ((o.bowArt ? Math.max(12, 60 * o.bowArt.height / o.bowArt.width) * 0.85 - 2 : 8) + pull * 14) + 1.5; ow = ss(pull / 0.35); O = [mix(rest[0], hx - bx * n, ow), mix(rest[1], hy - by * n, ow)]; ob = bl - Math.PI / 2; }
  else if (isFist) { const q = P ? clamp((P.crouch || 0) * 3) : 0.4; O = [mix(rest[0], -1, q), mix(rest[1], -47, q)]; ob = mix(1.2, -0.5, q); ow = q; }
  const farOff = Math.hypot(hx - rest[0], hy - rest[1]) < 7 && !two && !isBow;   // 두 손이 겹치면 다른 손은 그리지 않는다
  const grip = (at, ang, im) => { ctx.save(); ctx.translate(at[0], at[1]); ctx.rotate(ang + Math.PI / 2); fist(ctx, im); ctx.restore(); };
  const wrist = (at, from, r) => { const d = Math.max(0.01, Math.hypot(at[0] - from[0], at[1] - from[1])); return [at[0] - (at[0] - from[0]) / d * r, at[1] - (at[1] - from[1]) / d * r]; };
  const offArm = () => { if (isFist) { const w = [O[0] - Math.cos(ob) * 6, O[1] - Math.sin(ob) * 6]; limb(ctx, JOINT[0], ow > 0.2 ? w : wrist(O, CUFF[0], 4), CUFF[0], C, armIm, cut); } else limb(ctx, JOINT[0], wrist(O, ow > 0.3 ? JOINT[0] : CUFF[0], 2.4), CUFF[0], C, armIm, cut); };
  const offHand = () => { if (isFist) { ctx.save(); ctx.translate(O[0], O[1]); ctx.rotate(ob + Math.PI / 2); if (!(key && putWeapon(ctx, key))) { ctx.rotate(-Math.PI / 2); fist(ctx, fIm); } ctx.restore(); } else grip(O, two ? mix(1.2, ob, ow) : isBow ? mix(1.2, ob, ow) : ob - Math.PI / 2 + Math.PI / 2, fIm); };
  if (!farOff && !isBow) { offArm(); if (!two || ow < 0.6) offHand(); }
  limb(ctx, s, isFist ? [hx - bx * 6, hy - by * 6] : wrist(H, s, 2.4), cuff, C, armIm, cut);
  // 무기
  ctx.save(); ctx.translate(hx, hy); ctx.rotate(isBow ? Math.PI / 2 - 0.06 + bl : bl + Math.PI / 2);
  const pic = !o.noWeapon && !isBow && key;
  ctx.save();
  if (p.wscale && p.wscale !== 1 && !isBow) { const q = pic ? 1 + (p.wscale - 1) * 0.25 : p.wscale; ctx.scale(q, q); }
  if (!o.noWeapon) { const G = pic && GRIP[key]; if (G) ctx.translate(G[0], G[1]); if (!(pic && putWeapon(ctx, key))) vec(ctx, weapon, o, t, isBow ? pull / 1.4 : 0); if (G) ctx.translate(-G[0], -G[1]); if (o.wfx) o.wfx(ctx, weapon, t); }
  ctx.restore();
  if (!isFist || !pic) { if (isBow) ctx.rotate(-Math.PI / 2 + 0.06 + Math.PI); fist(ctx, fIm); }
  ctx.restore();
  if (two && ow >= 0.6) offHand();
  if (isBow) { offArm(); offHand(); }
}
