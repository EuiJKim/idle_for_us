// v799 짐승 몹 — 사람 몹과 같은 화풍으로 새로 그린 옆보기 그림(art/s2/mob/z장a·b) · 몸마다 다르게 움직인다
//   [화면 키(사람 = 100), 움직임, 뜬 높이] quad 네발 달음질 · biped 두 발(사람 몹과 같은 허리 움직임) · many 여러 다리 종종걸음 · snake 고개를 흔드는 뱀 · wing 날갯짓 · swim 떠서 헤엄
export const BEAST = {
  z1a: [82, 'biped'], z1b: [72, 'quad'], z2a: [70, 'many'], z2b: [68, 'quad'], z3a: [76, 'quad'], z3b: [108, 'biped'], z4a: [72, 'quad'], z4b: [78, 'wing', 34], z5a: [80, 'quad'], z6a: [66, 'many'],
  z6b: [72, 'snake'], z7a: [70, 'quad'], z7b: [68, 'wing', 38], z8a: [64, 'quad'], z8b: [68, 'many'], z9a: [98, 'biped'], z9b: [102, 'quad'], z10a: [102, 'biped'], z10b: [88, 'wing', 38], z11a: [82, 'quad'],
  z11b: [80, 'quad'], z12a: [74, 'many'], z12b: [80, 'snake'], z13a: [92, 'biped'], z13b: [90, 'quad'], z14a: [74, 'many'], z14b: [80, 'wing', 34], z15a: [108, 'quad'], z15b: [108, 'quad'], z16a: [98, 'biped'],
  z16b: [104, 'quad'], z17a: [80, 'wing', 34], z17b: [76, 'wing', 38], z18a: [80, 'swim', 16], z18b: [86, 'quad'], z19a: [92, 'wing', 38], z19b: [86, 'quad'], z20a: [92, 'swim', 26], z20b: [92, 'quad'],
};
const SLOW = { r4: 5, r14: 5, r25: 5, z18b: 5, z13b: 8, z3b: 8, z15a: 9, z15b: 9 };   // 큰 놈은 걸음이 느리다
// 앞다리와 뒷다리가 갈리는 자리(그림 너비의 몫) — 발 언저리(아래 22%)가 가장 비어 있는 세로줄을 한 번만 찾아 둔다. 가운데를 그냥 자르면 먼 쪽 발이 두 동강 났다
const gapAt = new Map();
export function legGap(key, pic) {
  let g = gapAt.get(key); if (g) return g; g = 0.5;
  try { const W = 96, H = 72, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data; let best = 1e9;
    for (let i = Math.round(W * 0.3); i <= W * 0.72; i++) { let n = 0; for (let j = -2; j <= 2; j++) for (let y = Math.round(H * 0.78); y < H; y++) n += d[(y * W + i + j) * 4 + 3] > 60 ? 1 : 0; const v = n + Math.abs(i / W - 0.5) * 6; if (v < best) { best = v; g = (i + 0.5) / W; } } } catch { /* 못 읽으면 가운데 */ }
  gapAt.set(key, g); return g;
}
// v807 등줄기 높이(그림 위에서의 몫) — 뿔 · 꼬리 · 귀 말고 몸통이 너비의 38%를 채우기 시작하는 줄. 등을 대고 누울 때 여기가 땅에 닿는다
const backOf = new Map();
export function backLine(key, pic) {
  let f = backOf.get(key); if (f !== undefined) return f; f = 0.15;
  try { const W = 96, H = 72, c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(pic, 0, 0, W, H); const d = x.getImageData(0, 0, W, H).data;
    for (let y = 0; y < H; y++) { let n = 0; for (let i = 0; i < W; i++) n += d[(y * W + i) * 4 + 3] > 90 ? 1 : 0; if (n >= W * 0.38) { f = y / H; break; } } } catch { /* 못 읽으면 0.15 */ }
  backOf.set(key, f); return f;
}
// 그림 한 장을 몸에 맞게 나눠 움직인다. x · y = 발 자리(땅) · h 화면 키 · wind −0.5(움츠림)→1(내지름) · hurt 1→0
export function drawBeast(cx, pic, key, x, y, h, { t, moving, flip, wind = 0, atk = 0, hurt = 0, sc, sqx = 1, sqy = 1, noSh }, def = BEAST[key]) {
  const [, kind, lift0 = 0] = def, iw = pic.width, ih = pic.height, w = h * iw / ih, dir = flip ? -1 : 1, sp = SLOW[key] || 11, ph = t * sp, go = Math.max(0, wind);
  const lift = lift0 * sc * (1 - 0.35 * hurt) * (1 - go * 0.6), leap = kind === 'quad' || kind === 'many' ? go * 13 * sc : 0, adv = (atk > 0 ? wind * 20 * sc : 0) - hurt * 5 * sc;
  if (!noSh) { cx.save(); cx.fillStyle = '#000'; cx.globalAlpha *= lift0 ? 0.17 : 0.27; cx.beginPath(); cx.ellipse(x + dir * adv * 0.7, y + 1, Math.min(w, h * 1.5) * (lift0 ? 0.24 : 0.34) * (1 - leap / (60 * sc)), h * 0.055, 0, 0, 7); cx.fill(); cx.restore(); }
  cx.save(); cx.translate(x + dir * adv, y - lift - leap); cx.scale(dir * sqx, sqy);
  const tilt = atk > 0 ? (wind < 0 ? -wind * 0.16 : -wind * 0.15) : 0;   // 움츠릴 땐 머리를 낮추고 · 뛰어들 땐 앞을 든다
  const part = (sx, sy, sw, sh) => cx.drawImage(pic, sx, sy, sw, sh, -w / 2 + sx * w / iw, -h + sy * h / ih, sw * w / iw, sh * h / ih);
  if (kind === 'wing') {   // 날개(위쪽)만 접었다 편다 — 몸은 반 박자 늦게 오르내린다
    const f = Math.sin(ph * 0.85), cut = ih * 0.56, cy = -h + 0.56 * h; cx.translate(0, Math.cos(ph * 0.85) * 3.4 * sc + go * 8 * sc); cx.rotate(go * 0.22 - hurt * 0.3);
    part(0, cut - 1, iw, ih - cut + 1); cx.translate(0, cy); cx.scale(1 - f * 0.03, 0.86 + f * 0.24); cx.translate(0, -cy); part(0, 0, iw, cut + 1);
  } else if (kind === 'swim' || kind === 'snake') {   // 이어진 물결 — 조각마다 기울기를 이어 붙여 끊기지 않는다
    const n = 10, am = (kind === 'swim' ? 4.2 : moving ? 2.2 : 1.1) * sc; cx.rotate(tilt * 0.8 - hurt * 0.14);
    if (kind === 'swim') { cx.translate(0, Math.sin(t * 2.1) * 3 * sc); const at = (i) => Math.sin(t * (moving ? 6.5 : 3.6) - i * 0.62) * am; for (let i = 0; i < n; i++) { const a = at(i), sw = iw / n, dw = w / n; cx.save(); cx.translate(-w / 2 + i * dw, a); cx.transform(1, (at(i + 1) - a) / dw, 0, 1, 0, 0); cx.drawImage(pic, i * sw, 0, Math.min(sw + 1, iw - i * sw), ih, 0, -h, dw + 0.6, h); cx.restore(); } }
    else { const at = (v) => Math.sin(t * (moving ? 6 : 2.4) - v * 3.4) * am * 2.4 * v * v + go * 12 * sc * v * v; for (let i = 0; i < n; i++) { const v0 = 1 - i / n, v1 = 1 - (i + 1) / n, dh = h / n, sh = ih / n, a = at(v0); cx.save(); cx.translate(a, -h * v0); cx.transform(1, 0, (at(v1) - a) / dh, 1, 0, 0); cx.drawImage(pic, 0, i * sh, iw, Math.min(sh + 1, ih - i * sh), -w / 2, 0, w, dh + 0.6); cx.restore(); } }
  } else if (kind === 'man') {   // 사람(동료) — 벌린 다리가 모였다 벌어지며 걷는다(허리에서 발로 갈수록 크게) · 내지를 땐 윗몸이 앞으로 돈다
    const cut = ih * 0.5, cy = -h * 0.5, o = moving ? Math.abs(Math.cos(ph)) : 1;
    cx.translate(0, (o - 1) * 2.8 * sc); cx.save(); cx.translate(0, cy); cx.transform(1, 0, -go * 0.16, 1, 0, 0); cx.translate(0, -cy); stride(cx, pic, cut, w, h, cy, (legGap(key, pic) - 0.5) * w, 1 - (1 - o) * 0.42, o > 0.99 ? 1 : 14); cx.restore();
    cx.translate(0, cy); cx.rotate(go * 0.26 - hurt * 0.2 + (moving ? 0.05 + Math.sin(ph) * 0.03 : Math.sin(t * 1.7) * 0.014)); cx.translate(0, -cy); part(0, 0, iw, cut + ih * 0.02);
  } else {   // quad · biped · many — 윗몸은 출렁이고 앞다리 · 뒷다리가 엇갈려 뻗는다
    const many = kind === 'many', two = kind === 'biped', wy = many ? 0.5 : 0.56, cut = ih * wy, cy = -h * (1 - wy), run = moving ? 1 : 0, q = Math.sin(ph), brt = run ? 0 : Math.sin(t * 2.2) * 0.014;
    cx.translate(0, run ? -Math.abs(Math.cos(ph)) * (many ? 1.6 : 4.2) * sc : 0); cx.rotate(tilt - hurt * 0.16 + (run ? q * (many ? 0.012 : two ? 0.03 : 0.05) : 0));
    const leg = (x0, x1, sh) => { cx.save(); cx.translate(0, cy); cx.transform(1, 0, sh, 1, 0, 0); cx.translate(0, -cy); part(x0, cut - 1, x1 - x0, ih - cut + 1); cx.restore(); };
    if (many) { const N = 6, dw = iw / N; for (let i = 0; i < N; i++) leg(Math.max(0, i * dw - iw * 0.012), Math.min(iw, (i + 1) * dw + iw * 0.035), run * Math.sin(ph * 1.5 + i * 1.3) * 0.13); }
    else { const g = legGap(key, pic) * iw, sh = run * q * (two ? 0.22 : 0.3) + (atk > 0 ? go * 0.3 : 0);   // 뛰어들 땐 앞다리는 앞으로 · 뒷다리는 뒤로 쭉
      if (Math.abs(sh) > 0.02) part(iw * 0.22, cut - 1, iw * 0.56, (ih - cut) * 0.46);   // 다리가 벌어져도 배는 이어져 있게 — 제자리 배를 먼저 깐다
      leg(0, g, -sh); leg(g, iw, sh); }
    cx.translate(0, cy); cx.scale(1, 1 + brt); cx.translate(0, -cy); part(0, 0, iw, cut + 1);
  }
  cx.restore();
}

// ── v800 따라다니는 영물 — 영물 창의 그림(art/s2/coll/relic-N)이 그대로 들판을 걷고 난다 ── [화면 키, 움직임, 뜬 높이]
//   여기 없는 것(산양 · 올빼미 · 참새 · 고양이 …)은 앉거나 접은 자세라 예전 그림(art/cr)이 더 잘 움직인다
export const RELIC_ART = { 0: [70, 'swim', 44], 1: [68, 'wing', 46], 2: [68, 'quad'], 3: [62, 'quad'], 4: [54, 'quad'], 5: [68, 'swim', 26], 6: [66, 'wing', 46], 7: [58, 'quad'], 8: [70, 'quad'], 9: [58, 'quad'],
  10: [48, 'swim', 34], 11: [62, 'quad'], 12: [54, 'quad'], 13: [62, 'biped'], 14: [36, 'quad'], 16: [56, 'wing', 44], 17: [42, 'quad'], 19: [44, 'quad'], 25: [32, 'quad'], 27: [40, 'quad'] };
// 벌린 다리가 모였다 벌어지게 — 아랫몸을 가는 줄로 나눠 허리에서 발로 갈수록 크게 오므린다(y0 = 허리의 화면 자리, gx = 두 다리 사이, f = 발 자리의 너비 몫)
export function stride(cx, pic, cut, w, h, y0, gx, f, n = 14) {
  const iw = pic.width, ih = pic.height, k = h / ih, sh = (ih - cut) / n, X = -w / 2 - gx, m = ih * 0.06;
  cx.drawImage(pic, 0, cut - m, iw, m + 1, -w / 2, y0 - m * k, w, (m + 1) * k);   // 허리띠 — 윗몸이 돌거나 솟아도 틈이 비치지 않게
  for (let i = 0; i < n; i++) { const q = 1 - (1 - f) * (i + 0.5) / n, s0 = cut + i * sh, sl = Math.min(ih, s0 + sh + 1) - s0; cx.drawImage(pic, 0, s0, iw, sl, gx + X * q, y0 + i * sh * k, w * q, sl * k); }
}
export const PAL_DEF = [62, 'man'];   // v801 동료 — 전신 그림(art/s2/pal/p번호)
const trims = new WeakMap();
export function trimmed(im) {   // 투명한 가장자리를 한 번만 잘라 둔다 — 발이 땅에 닿게
  let c = trims.get(im); if (c) return c; const W = im.width, H = im.height; c = document.createElement('canvas'); c.width = W; c.height = H; let x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  try { const d = x.getImageData(0, 0, W, H).data; let x0 = W, x1 = 0, y0 = H, y1 = 0; for (let i = 0; i < W * H; i++) if (d[i * 4 + 3] > 40) { const a = i % W, b = (i / W) | 0; if (a < x0) x0 = a; if (a > x1) x1 = a; if (b < y0) y0 = b; if (b > y1) y1 = b; }
    if (x1 > x0) { c = document.createElement('canvas'); c.width = x1 - x0 + 1; c.height = y1 - y0 + 1; c.getContext('2d').drawImage(im, -x0, -y0); } } catch { /* 못 읽으면 통째로 */ }
  trims.set(im, c); return c;
}
