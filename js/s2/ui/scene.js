// v791 살아 있는 풍경 — 멈춘 배경 그림 위에 장마다 날씨 · 안개 · 빛을 얹는다(댓잎 · 눈 · 꽃잎 · 불티 · 물방울 · 비 …).
//   알갱이는 저마다 상태를 두지 않는다: 자리 = 시각과 번호의 셈 → 쌓이지 않고, 멈췄다 켜도 그대로. 그림은 처음 한 번만 굽고 되풀이해 쓴다.
//   sceneBack: 배경 바로 앞(발판 · 무인 뒤) · sceneFront: 무인 앞(크고 흐린 몇 개만). 그래픽 낮음 · 움직임 줄이기면 부르지 않는다.
const TAU = Math.PI * 2, fr = (v) => v - Math.floor(v), mod = (a, n) => ((a % n) + n) % n;
const rnd = (i, s) => fr(Math.sin(i * 127.1 + s * 311.7) * 43758.5453);
const rgba = (c, a) => { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
const baked = new Map();
function bake(key, w, h, paint) {
  let c = baked.get(key); if (c) return c;
  c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d'), w, h); baked.set(key, c); return c;
}
const dot = (col) => bake(`dot${col}`, 48, 48, (x) => { const q = x.createRadialGradient(24, 24, 0, 24, 24, 24); q.addColorStop(0, '#ffffff'); q.addColorStop(0.18, rgba(col, 0.95)); q.addColorStop(0.5, rgba(col, 0.28)); q.addColorStop(1, rgba(col, 0)); x.fillStyle = q; x.fillRect(0, 0, 48, 48); });
const flake = (col) => bake(`flk${col}`, 32, 32, (x) => { const q = x.createRadialGradient(16, 16, 0, 16, 16, 15); q.addColorStop(0, rgba(col, 1)); q.addColorStop(0.45, rgba(col, 0.85)); q.addColorStop(1, rgba(col, 0)); x.fillStyle = q; x.fillRect(0, 0, 32, 32); });
const bubble = (col) => bake(`bub${col}`, 48, 48, (x) => {
  const q = x.createRadialGradient(24, 24, 10, 24, 24, 21); q.addColorStop(0, rgba(col, 0.04)); q.addColorStop(0.8, rgba(col, 0.22)); q.addColorStop(1, rgba(col, 0.7)); x.fillStyle = q; x.beginPath(); x.arc(24, 24, 20, 0, 7); x.fill();
  x.fillStyle = 'rgba(255,255,255,.95)'; x.beginPath(); x.ellipse(17, 16, 5, 3, -0.7, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,.45)'; x.beginPath(); x.arc(31, 32, 2.4, 0, 7); x.fill();
});
const wisp = (col) => bake(`wsp${col}`, 48, 72, (x) => { x.save(); x.translate(24, 50); x.scale(1, 1.05); let q = x.createRadialGradient(0, 0, 0, 0, 0, 20); q.addColorStop(0, '#ffffff'); q.addColorStop(0.3, rgba(col, 0.9)); q.addColorStop(1, rgba(col, 0)); x.fillStyle = q; x.beginPath(); x.arc(0, 0, 20, 0, 7); x.fill(); x.restore(); q = x.createLinearGradient(0, 4, 0, 50); q.addColorStop(0, rgba(col, 0)); q.addColorStop(1, rgba(col, 0.55)); x.fillStyle = q; x.beginPath(); x.moveTo(24, 2); x.quadraticCurveTo(38, 34, 33, 52); x.lineTo(15, 52); x.quadraticCurveTo(12, 30, 24, 2); x.fill(); });
const lampArt = () => bake('lamp', 64, 80, (x) => {
  let q = x.createLinearGradient(0, 10, 0, 66); q.addColorStop(0, '#e2552a'); q.addColorStop(0.55, '#ff9a3c'); q.addColorStop(1, '#ffe08a'); x.fillStyle = q; x.beginPath(); x.moveTo(20, 10); x.quadraticCurveTo(32, 3, 44, 10); x.quadraticCurveTo(55, 34, 46, 64); x.lineTo(18, 64); x.quadraticCurveTo(9, 34, 20, 10); x.fill();
  x.strokeStyle = 'rgba(120,30,10,.45)'; x.lineWidth = 1.6; for (const d of [-9, 0, 9]) { x.beginPath(); x.moveTo(32 + d * 0.8, 8); x.quadraticCurveTo(32 + d * 2, 36, 32 + d * 1.2, 64); x.stroke(); }
  q = x.createRadialGradient(32, 58, 0, 32, 58, 22); q.addColorStop(0, 'rgba(255,252,220,.95)'); q.addColorStop(1, 'rgba(255,220,120,0)'); x.fillStyle = q; x.fillRect(8, 34, 48, 34); x.fillStyle = '#7a2412'; x.fillRect(17, 63, 30, 4);
});
// 돌아가는 잎 · 꽃잎 — 열두 각도를 한 줄로 구워 둔다(그릴 때 돌리지 않게). soft: 앞쪽(초점이 나간) 흐린 판
const FR = 12;
const SHAPE = {
  bamboo(x, c, c2) { const q = x.createLinearGradient(-20, 0, 20, 0); q.addColorStop(0, c); q.addColorStop(1, c2); x.fillStyle = q; x.beginPath(); x.moveTo(-21, 0); x.quadraticCurveTo(-2, -6.5, 21, 0); x.quadraticCurveTo(-2, 5, -21, 0); x.fill(); x.strokeStyle = 'rgba(255,255,255,.35)'; x.lineWidth = 0.9; x.beginPath(); x.moveTo(-18, 0); x.lineTo(16, 0); x.stroke(); },
  leaf(x, c, c2) { const q = x.createLinearGradient(-14, -6, 14, 8); q.addColorStop(0, c); q.addColorStop(1, c2); x.fillStyle = q; x.beginPath(); x.moveTo(-17, 1); x.quadraticCurveTo(-6, -12, 15, -2); x.quadraticCurveTo(2, 12, -17, 1); x.fill(); x.strokeStyle = 'rgba(0,0,0,.22)'; x.lineWidth = 1; x.beginPath(); x.moveTo(-19, 2); x.quadraticCurveTo(-2, 0, 13, -2); x.stroke(); },
  petal(x, c, c2) { const q = x.createRadialGradient(-8, 0, 1, 2, 0, 18); q.addColorStop(0, c2); q.addColorStop(1, c); x.fillStyle = q; x.beginPath(); x.moveTo(-14, 0); x.bezierCurveTo(-8, -12, 8, -12, 14, -3.5); x.lineTo(10.5, 0); x.lineTo(14, 3.5); x.bezierCurveTo(8, 12, -8, 12, -14, 0); x.fill(); },
};
const spin = (shape, c, c2, soft) => bake(`${shape}${c}${c2}${soft ? 's' : ''}`, 48 * FR, 48, (x) => {
  const cell = soft ? 14 : 48, tmp = document.createElement('canvas'); tmp.width = cell; tmp.height = cell; const y = tmp.getContext('2d');
  for (let f = 0; f < FR; f++) { y.setTransform(1, 0, 0, 1, 0, 0); y.clearRect(0, 0, cell, cell); y.translate(cell / 2, cell / 2); y.scale(cell / 48, cell / 48); y.rotate((f / FR) * TAU); SHAPE[shape](y, c, c2); x.drawImage(tmp, 0, 0, cell, cell, f * 48, 0, 48, 48); }
});
// 안개 한 자락 — 둥근 빛 여러 개를 겹쳐 가로로 길게
const mistArt = (col) => bake(`mist${col}`, 512, 160, (x) => { for (let i = 0; i < 26; i++) { const u = rnd(i, 1), px = 60 + u * 392, py = 80 + (rnd(i, 2) - 0.5) * 46, r = 34 + rnd(i, 3) * 44 * Math.sin(Math.PI * u); const q = x.createRadialGradient(px, py, 0, px, py, r); q.addColorStop(0, rgba(col, 0.2)); q.addColorStop(1, rgba(col, 0)); x.fillStyle = q; x.fillRect(px - r, py - r, r * 2, r * 2); } });
// 비스듬한 빛줄기
const shaftArt = (col) => bake(`shaft${col}`, 160, 256, (x, w, h) => { const im = x.createLinearGradient(0, 0, w, 0); im.addColorStop(0, rgba(col, 0)); im.addColorStop(0.35, rgba(col, 0.55)); im.addColorStop(0.5, rgba(col, 1)); im.addColorStop(0.7, rgba(col, 0.45)); im.addColorStop(1, rgba(col, 0)); x.fillStyle = im; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-in'; const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, 'rgba(0,0,0,1)'); v.addColorStop(0.55, 'rgba(0,0,0,.55)'); v.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = v; x.fillRect(0, 0, w, h); });

// 한 겹: [모양, 빛깔들, 몇 개, 크기, 가로 빠르기, 세로 빠르기(－ 위로), 흔들림, 진하기]
const L = (kind, cols, n, size, vx, vy, sway, a, o) => ({ kind, cols, n, size, vx, vy, sway, a, ...o });
const PINK = ['#f7a8c4', '#ffe3ec'], ROSE = ['#ff8fb5', '#ffd9e6'], RED = ['#c0261f', '#ff7a4a'], CRIM = ['#a3122e', '#ff5a6a'];
export const SCENE = [null,
  { haze: '#e4f6e2', mist: ['#ffffff', 0.5], shaft: ['#fbffd6', 0.26], far: [L('bamboo', [['#5f9438', '#b6db74'], ['#7fae48', '#d9ee9a']], 16, 17, -26, 30, 26, 0.95)], near: [L('bamboo', [['#6da23f', '#c3e283']], 4, 46, -62, 58, 40, 0.55)] },   // 1 죽림
  { haze: '#ffe6b0', mist: ['#f6d591', 0.42], sun: [0.9, 0.1, '#fff3c4', 0.3], far: [L('sand', ['#fff0c4'], 22, 26, -210, 10, 6, 0.55)], near: [L('flake', ['#ffe2a0'], 8, 7, -260, 22, 14, 0.5)] },   // 2 서역 사막
  { haze: '#6f9ad2', mist: ['#ffffff', 0.5], far: [L('flake', ['#ffffff'], 46, 5.5, -18, 40, 18, 0.95)], near: [L('flake', ['#ffffff'], 9, 17, -46, 92, 34, 0.55)] },   // 3 설산 빙궁
  { haze: '#ff8a5a', mist: ['#ff9d6b', 0.3], sun: [0.6, 0.2, '#ffcf6a', 0.32], far: [L('leaf', [RED, CRIM], 13, 14, -34, 26, 26, 0.95), L('dot', ['#ff9a3d'], 12, 7, -12, -34, 14, 0.9, { glow: 1 })], near: [L('leaf', [RED], 4, 40, -80, 48, 40, 0.5)] },   // 4 혈사곡
  { haze: '#fff0ea', mist: ['#ffffff', 0.26], shaft: ['#fff3cf', 0.2], far: [L('petal', [PINK, ROSE], 22, 11, -30, 28, 26, 1)], near: [L('petal', [PINK], 5, 34, -74, 54, 44, 0.55)] },   // 5 황궁 금위영
  { haze: '#e2f4ff', mist: ['#ffffff', 0.5], birds: '#34506b', far: [L('leaf', [['#6f9a3a', '#cfe08a']], 7, 12, -34, 22, 26, 0.9), L('dot', ['#fffbe0'], 12, 7, -6, -5, 6, 0.9, { glow: 1, top: 0.42, tw: 3 })], near: [L('leaf', [['#7fa044', '#d9e79a']], 3, 36, -72, 44, 40, 0.45)] },   // 6 장강 나루
  { haze: '#ffb067', mist: ['#ffb36b', 0.16], works: 1, far: [L('lamp', ['#ffb347'], 9, 24, 7, -13, 12, 0.95, { glow: 1, top: 0.02 }), L('petal', [ROSE], 9, 10, -22, 24, 22, 0.95)], near: [L('petal', [PINK], 4, 32, -60, 48, 40, 0.45)] },   // 7 낙양 야시장
  { haze: '#e2f8d6', mist: ['#ffffff', 0.46], shaft: ['#f3ffc4', 0.3], far: [L('leaf', [['#3f8a34', '#a6d65a']], 9, 14, -20, 26, 26, 0.95), L('dot', ['#eaff8a'], 18, 8, 5, -9, 22, 0.95, { glow: 1, tw: 2.4, top: 0.3 })], near: [L('leaf', [['#4f9a3c', '#b8e070']], 3, 44, -56, 46, 40, 0.5)] },   // 8 남만 밀림
  { haze: '#7fa9c8', mist: ['#ffffff', 0.72], birds: '#5b6f86', shaft: ['#ffffff', 0.16], far: [L('petal', [PINK], 10, 10, -26, 18, 24, 0.95), L('dot', ['#ffffff'], 12, 7, 6, -10, 14, 0.9, { glow: 1, tw: 2 })], near: [L('petal', [PINK], 3, 32, -62, 38, 44, 0.45)] },   // 9 곤륜 선경
  { haze: '#8fb4cc', mist: ['#ffffff', 0.6], birds: '#3d5266', far: [L('leaf', [['#5c8a3a', '#b9d47a'], ['#b98a3a', '#ecd48a']], 13, 13, -44, 24, 26, 0.95)], near: [L('leaf', [['#6c963f', '#c6dc86']], 4, 40, -92, 46, 40, 0.5)] },   // 10 사천 절벽
  { haze: '#8c1f3a', mist: ['#c2405c', 0.34], far: [L('dot', ['#ff5a3d', '#ff9a4a'], 22, 7.5, -14, -38, 18, 0.95, { glow: 1 }), L('leaf', [CRIM], 8, 13, -30, 22, 24, 0.9)], near: [L('dot', ['#ff6a4a'], 5, 18, -30, -74, 30, 0.6, { glow: 1 })] },   // 11 마교 총단
  { haze: '#7a5cc0', mist: ['#9bff8a', 0.24], sun: [0.71, 0.1, '#eafff0', 0.2], far: [L('dot', ['#9dff6a', '#c78bff'], 24, 9, 5, -13, 24, 0.95, { glow: 1, tw: 2 })], near: [L('dot', ['#a6ff7a'], 5, 22, 10, -24, 34, 0.45, { glow: 1 })] },   // 12 독곡
  { haze: '#a8a4b4', mist: ['#ffffff', 0.6], sun: [0.14, 0.24, '#ffd98a', 0.34], birds: '#5a5a66', far: [L('petal', [['#ff9ab0', '#fff0f4'], ROSE], 20, 11, -36, 24, 28, 1)], near: [L('petal', [ROSE], 5, 34, -84, 48, 44, 0.55)] },   // 13 화산 — 매화
  { haze: '#ff7a2a', mist: ['#ff8a3d', 0.26], heat: '#ff7a1e', far: [L('dot', ['#ffb03d', '#ff6a1e'], 34, 7.5, 8, -58, 18, 1, { glow: 1 })], near: [L('dot', ['#ff9a3d'], 7, 18, 14, -110, 30, 0.65, { glow: 1 })] },   // 14 지하 용암굴
  { haze: '#7c9cd0', mist: ['#ffffff', 0.66], shaft: ['#fff2b8', 0.34], far: [L('dot', ['#ffe08a', '#ffffff'], 26, 8, 5, -15, 16, 1, { glow: 1, tw: 2.6 })], near: [L('dot', ['#ffe9a8'], 5, 20, 10, -28, 26, 0.55, { glow: 1 })] },   // 15 천외천
  { haze: '#86aecb', mist: ['#ffffff', 0.66], birds: '#6b7f92', shaft: ['#fff6da', 0.18], far: [L('petal', [PINK, ROSE], 24, 11, -28, 24, 28, 1)], near: [L('petal', [PINK], 5, 36, -70, 48, 44, 0.55)] },   // 16 봉래 선도
  { haze: '#5a4a6a', mist: ['#7fe8c4', 0.24], far: [L('wisp', ['#5affc8'], 8, 26, 9, -10, 30, 0.95, { glow: 1, tw: 1.6, top: 0.24 }), L('petal', [['#c01830', '#ff6a70']], 14, 11, -24, 22, 26, 0.95)], near: [L('petal', [['#c01830', '#ff6a70']], 4, 34, -60, 44, 40, 0.5)] },   // 17 귀문관
  { haze: '#8ef0ff', mist: ['#c8fbff', 0.24], shaft: ['#dcffff', 0.36], far: [L('bubble', ['#dffcff'], 20, 13, 5, -36, 13, 0.95), L('dot', ['#c8fff6'], 14, 6, 9, -5, 18, 0.8, { glow: 1, tw: 2 })], near: [L('bubble', ['#e8feff'], 5, 32, 8, -76, 24, 0.6)] },   // 18 동해 용궁
  { haze: '#8f8ad0', mist: ['#c9c4ff', 0.36], bolt: '#d9ccff', rain: ['#cfd4ff', 0.42], far: [L('dot', ['#b79bff'], 10, 8, 12, -20, 22, 0.9, { glow: 1, tw: 5 })], near: [] },   // 19 천뢰봉
  { haze: '#5a3aa0', mist: ['#a884ff', 0.3], comet: 1, far: [L('dot', ['#ffd98a', '#c79bff', '#ffffff'], 34, 7.5, 7, -11, 18, 1, { glow: 1, tw: 2.8 })], near: [L('dot', ['#ffdf9a'], 5, 18, 12, -26, 26, 0.55, { glow: 1 })] },   // 20 무극천
];

function layer(cx, l, li, soft, W, H, gy, t, cam, k, qn) {
  const n = Math.max(1, Math.round(l.n * (soft ? 1 : 1.25) * Math.min(1.5, Math.max(0.75, W / 844)) * qn)), pad = 70 * k, pw = W + pad * 2, top = H * (l.top ?? -0.08), bot = l.vy < 0 ? gy + 6 * k : H * 1.02, ph = bot - top, up = l.vy < 0, par = soft ? 1.15 : 0.4;
  if (l.glow) cx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < n; i++) {
    const s = li * 17 + (soft ? 90 : 0), r1 = rnd(i, s + 1), r2 = rnd(i, s + 2), r3 = rnd(i, s + 3), r4 = rnd(i, s + 4), v = 0.65 + r2 * 0.7;
    const u = fr(r4 + (t * Math.abs(l.vy) * v * k) / ph), x = mod(r1 * pw + (t * l.vx * v + Math.sin(t * (0.5 + r3 * 0.6) + r3 * TAU) * l.sway + Math.sin(t * 0.23 + r1) * 46) * k - cam * par * (0.85 + r2 * 0.3), pw) - pad, y = up ? bot - u * ph : top + u * ph;
    const z = l.size * (soft ? 1 : l.glow ? 1.3 : 1.45) * k * (0.6 + r3 * 0.75), col = l.cols[i % l.cols.length];
    let a = l.a * (0.7 + r2 * 0.3); if (up) a *= Math.min(1, Math.sin(Math.PI * Math.min(1, u * 1.02)) * 1.5); if (l.tw) a *= 0.45 + 0.55 * Math.sin(t * l.tw * (0.7 + r2 * 0.6) + r1 * TAU);
    if (a < 0.03) continue; cx.globalAlpha = a;
    switch (l.kind) {
      case 'dot': cx.drawImage(dot(col), x - z, y - z, z * 2, z * 2); break;
      case 'lamp': { const q = z * 1.5; cx.drawImage(dot(col), x - q, y - q, q * 2, q * 2); cx.globalCompositeOperation = 'source-over'; cx.drawImage(lampArt(), x - z * 0.4, y - z * 0.5, z * 0.8, z); cx.globalCompositeOperation = 'lighter'; break; }
      case 'flake': cx.drawImage(flake(col), x - z / 2, y - z / 2, z, z); break;
      case 'bubble': { const w = 1 + Math.sin(t * 5 + r1 * 9) * 0.06; cx.drawImage(bubble(col), x - z / 2 * w, y - z / 2 / w, z * w, z / w); break; }
      case 'wisp': cx.drawImage(wisp(col), x - z / 2, y - z, z, z * 1.5 * (1 + Math.sin(t * 6 + r1 * 9) * 0.1)); break;
      case 'sand': cx.fillStyle = col; cx.fillRect(x, y, z * (1 + r1), 1.1 * k); break;
      default: { const f = Math.floor(mod(r1 * FR + t * (r2 - 0.5) * 11 + Math.sin(t * 1.1 + r3 * TAU) * 1.6, FR)), h = z * (0.42 + 0.58 * Math.abs(Math.cos(t * (0.9 + r2) + r3 * TAU))); cx.drawImage(spin(l.kind, col[0], col[1], soft), f * 48, 0, 48, 48, x - z / 2, y - h / 2, z, h); }
    }
  }
  if (l.glow) cx.globalCompositeOperation = 'source-over';
}
// 부드러운 것(해 · 빛줄기 · 안개 · 바램)은 작은 판(1/4) 한 장에 모아 그리고 한 번에 늘려 얹는다 — 넓은 반투명 그림을 하나씩 겹치면 느린 기기에서 프레임이 반 가까이 떨어졌다.
//   판은 0.07초마다 새로 그리고, 그 사이 카메라가 움직인 몫은 판째 밀어 매끄럽다(양옆 여유 SM)
const SOFT = { c: null, key: '', at: -9, cam: 0, gy: 0 }, SD = 4, SM = 56;
function softPaint(cx, S, W, H, gy, t, cam, k) {
  if (S.sun) { const [sx, sy, col, a] = S.sun, r = H * (0.42 + 0.03 * Math.sin(t * 0.8)); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = a * (0.8 + 0.2 * Math.sin(t * 0.6)); const x = W * sx - mod(cam * 0.02, W * 0.2); cx.drawImage(dot(col), x - r, H * sy - r, r * 2, r * 2); cx.globalCompositeOperation = 'source-over'; }
  if (S.shaft) { const im = shaftArt(S.shaft[0]); cx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 4; i++) { const a = S.shaft[1] * (0.45 + 0.55 * Math.sin(t * (0.22 + i * 0.07) + i * 1.9)); if (a < 0.02) continue; const x = mod(W * (0.08 + i * 0.29) - cam * 0.12 + Math.sin(t * 0.09 + i) * 26 * k, W * 1.3) - W * 0.12, w = (64 + i * 20) * k; cx.save(); cx.globalAlpha = a; cx.transform(1, 0, -0.42, 1, x + H * 0.2, -8); cx.drawImage(im, 0, 0, w, gy * 1.02); cx.restore(); } cx.globalCompositeOperation = 'source-over'; }
  if (S.mist) { const im = mistArt(S.mist[0]), pw = W * 1.9; for (let i = 0; i < 5; i++) { const lo = i % 2, w = W * (0.62 + rnd(i, 5) * 0.4), h = H * (0.24 + rnd(i, 6) * 0.14), x = mod(rnd(i, 7) * pw + t * (lo ? 13 : -8) * k - cam * (lo ? 0.42 : 0.3), pw) - w, y = gy - H * (lo ? 0.2 : 0.34) - h * 0.4 + Math.sin(t * 0.3 + i) * 5 * k; if (x > W) continue; cx.globalAlpha = S.mist[1] * (0.75 + 0.25 * Math.sin(t * 0.4 + i * 2)); cx.drawImage(im, x, y, w, h); } }
  { const g = cx.createLinearGradient(0, gy - H * 0.55, 0, gy + 4); g.addColorStop(0, rgba(S.haze, 0)); g.addColorStop(0.75, rgba(S.haze, 0.3)); g.addColorStop(1, rgba(S.haze, 0.38)); cx.globalAlpha = 1; cx.fillStyle = g; cx.fillRect(-SM, gy - H * 0.55, W + SM * 2, H * 0.55 + 4); }   // 먼 쪽을 살짝 바래게 — 앞에 선 무인 · 몹이 배경에서 떠오른다
  if (S.heat) { const p = 0.5 + 0.5 * Math.sin(t * 1.3) * Math.sin(t * 0.47 + 1); cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.16 + 0.16 * p; cx.drawImage(dot(S.heat), -W * 0.2, gy - H * 0.42, W * 1.4, H * 0.84); cx.globalCompositeOperation = 'source-over'; }
}
function softBlit(cx, S, W, H, gy, ch, t, cam, k) {
  const w = Math.ceil((W + SM * 2) / SD), h = Math.ceil((H + SM * 2) / SD), key = `${ch}|${w}|${h}`, F = SOFT; if (!F.c) F.c = document.createElement('canvas');
  if (F.key !== key) { F.c.width = w; F.c.height = h; F.key = key; F.at = -9; }
  if (t - F.at > 0.07 || t < F.at || Math.abs(cam - F.cam) * 0.36 > SM || Math.abs(gy - F.gy) > SM) {
    const x = F.c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; x.clearRect(0, 0, w, h); x.setTransform(1 / SD, 0, 0, 1 / SD, SM / SD, SM / SD);
    softPaint(x, S, W, H, gy, t, cam, k); F.at = t; F.cam = cam; F.gy = gy;
  }
  cx.globalAlpha = 1; cx.drawImage(F.c, -SM - (cam - F.cam) * 0.36, -SM + gy - F.gy, w * SD, h * SD);
}
export function sceneBack(cx, W, H, gy, ch, t, cam, k, qn = 1) {
  const S = SCENE[ch]; if (!S || qn <= 0 || typeof document === 'undefined') return;
  cx.save(); softBlit(cx, S, W, H, gy, ch, t, cam, k);
  if (S.works) works(cx, W, H, t, k);
  if (S.bolt) bolt(cx, W, H, t, k, S.bolt);
  if (S.comet) comet(cx, W, H, t, k);
  if (S.birds) birds(cx, W, H, t, k, S.birds, cam);
  S.far.forEach((l, i) => layer(cx, l, i, false, W, H, gy, t, cam, k, qn));
  if (S.rain) rain(cx, W, H, gy, t, cam, k, S.rain, qn);
  cx.restore();
}
export function sceneFront(cx, W, H, gy, ch, t, cam, k, qn = 1) {
  const S = SCENE[ch]; if (!S || !S.near.length || qn < 1 || typeof document === 'undefined') return;   // 느린 기기에선 앞쪽부터 뺀다
  cx.save(); S.near.forEach((l, i) => layer(cx, l, i, true, W, H, gy, t, cam, k, qn)); cx.restore();
}
function rain(cx, W, H, gy, t, cam, k, [col, a], qn) {
  cx.strokeStyle = col; cx.lineWidth = 1.1 * k; cx.globalAlpha = a; cx.beginPath(); const n = Math.round(54 * qn), ph = gy + 60 * k;
  for (let i = 0; i < n; i++) { const v = 0.8 + rnd(i, 41) * 0.5, u = fr(rnd(i, 42) + (t * 620 * v * k) / ph), y = u * ph - 40 * k, x = mod(rnd(i, 43) * (W + 80) - u * ph * 0.22 - cam * 0.6, W + 80) - 40, l = (16 + rnd(i, 44) * 16) * k; cx.moveTo(x, y); cx.lineTo(x - l * 0.22, y + l); }
  cx.stroke();
  cx.beginPath(); for (let i = 0; i < 12; i++) { const c = t * 2.4 + rnd(i, 45), u = fr(c), x = mod(rnd(i * 7 + Math.floor(c), 46) * W - cam, W), r = (2 + u * 8) * k; if (u > 0.85) continue; cx.moveTo(x + r, gy + 2 * k); cx.ellipse(x, gy + 2 * k, r, r * 0.28, 0, 0, TAU); } cx.globalAlpha = a * 0.7; cx.stroke();
}
// 먼 번개 — 11초에 한 번, 구름이 은은하게 한 번만 밝아진다(눈이 부시지 않게 낮은 밝기)
function bolt(cx, W, H, t, k, col) {
  const c = t / 11, u = fr(c) * 11, i = Math.floor(c); if (u > 0.9) return;
  const x = W * (0.15 + 0.7 * rnd(i, 51)), a = Math.min(1, u / 0.08) * (1 - u / 0.9) ** 1.6;
  cx.globalCompositeOperation = 'lighter'; cx.globalAlpha = 0.34 * a; const r = H * 0.62; cx.drawImage(dot(col), x - r * 1.5, -r * 0.8, r * 3, r * 1.7);
  if (u < 0.34) { cx.globalAlpha = 0.85 * (1 - u / 0.34); cx.strokeStyle = '#f4efff'; cx.lineJoin = 'round'; let px = x, py = 0; cx.beginPath(); cx.moveTo(px, py); for (let j = 1; j <= 7; j++) { px += (rnd(i * 9 + j, 52) - 0.5) * 44 * k; py += H * 0.062; cx.lineTo(px, py); } cx.lineWidth = 2 * k; cx.stroke(); cx.globalAlpha *= 0.35; cx.lineWidth = 7 * k; cx.strokeStyle = col; cx.stroke(); }
  cx.globalCompositeOperation = 'source-over';
}
function comet(cx, W, H, t, k) {
  const c = t / 6.5, u = fr(c) * 6.5, i = Math.floor(c); if (u > 1.1) return; const e = u / 1.1, x = W * (0.95 - rnd(i, 61) * 0.5) - e * W * 0.42, y = H * (0.04 + rnd(i, 62) * 0.14) + e * H * 0.2, l = 90 * k;
  const q = cx.createLinearGradient(x, y, x + l, y - l * 0.36); q.addColorStop(0, 'rgba(255,246,214,1)'); q.addColorStop(1, 'rgba(180,140,255,0)'); cx.globalAlpha = Math.sin(Math.PI * e); cx.strokeStyle = q; cx.lineWidth = 2.2 * k; cx.lineCap = 'round'; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x + l, y - l * 0.36); cx.stroke();
  cx.globalCompositeOperation = 'lighter'; cx.drawImage(dot('#ffe9b0'), x - 9 * k, y - 9 * k, 18 * k, 18 * k); cx.globalCompositeOperation = 'source-over';
}
const FW = ['#ffd15a', '#ff7ab8', '#7ad7ff', '#b79bff', '#8dffb0'];
function works(cx, W, H, t, k) {   // 야시장 불꽃놀이 — 쏘아 올라 둥글게 터지고 아래로 처지며 사라진다
  cx.globalCompositeOperation = 'lighter';
  for (let s = 0; s < 2; s++) {
    const T = 3.8 + s * 1.3, c = t / T + s * 0.45, u = fr(c) * T, i = Math.floor(c) * 2 + s, x = W * (0.2 + 0.6 * rnd(i, 71)), y = H * (0.1 + 0.17 * rnd(i, 72)), im = dot(FW[Math.floor(rnd(i, 73) * FW.length)]);
    if (u < 0.55) { const e = 1 - (1 - u / 0.55) ** 2, yy = H * 0.55 + (y - H * 0.55) * e; cx.globalAlpha = 0.8; cx.drawImage(im, x - 2.5 * k, yy - 9 * k, 5 * k, 18 * k); continue; }
    const q = (u - 0.55) / 1.7; if (q > 1) continue; const e = 1 - (1 - q) ** 3, R = (34 + 22 * rnd(i, 74)) * k;
    if (q < 0.16) { cx.globalAlpha = 0.5 * (1 - q / 0.16); cx.drawImage(im, x - R, y - R, R * 2, R * 2); }
    for (let j = 0; j < 22; j++) { const an = (j / 22) * TAU + i, rr = R * e * (j % 2 ? 1 : 0.62), z = (3.6 - q * 1.6) * k; cx.globalAlpha = (1 - q) ** 1.3 * (q > 0.55 ? 0.6 + 0.4 * Math.sin(t * 40 + j * 2) : 1); cx.drawImage(im, x + Math.cos(an) * rr - z, y + Math.sin(an) * rr + q * q * 20 * k - z, z * 2, z * 2); }
  }
  cx.globalCompositeOperation = 'source-over';
}
function birds(cx, W, H, t, k, col, cam) {   // 새 떼 — 28초마다 한 무리가 하늘을 가로지른다
  const c = t / 28 + 0.12, u = fr(c) * 28; if (u > 20) return; const i = Math.floor(c), dir = rnd(i, 81) > 0.5 ? 1 : -1, y0 = H * (0.12 + 0.12 * rnd(i, 82)), x0 = dir > 0 ? -70 * k + (u / 20) * (W + 160 * k) : W + 70 * k - (u / 20) * (W + 160 * k);
  cx.globalAlpha = 0.75; cx.strokeStyle = col; cx.lineWidth = 1.5 * k; cx.lineCap = 'round'; cx.beginPath();
  for (let j = 0; j < 5; j++) { const row = Math.ceil(j / 2), sd = j % 2 ? 1 : -1, x = x0 - dir * row * 15 * k - mod(cam * 0.02, 60), y = y0 + sd * row * 6 * k + Math.sin(t * 0.9 + j) * 3 * k, f = Math.sin(t * 7 + j * 0.9) * 3.4 * k, w = (6.4 - row * 0.5) * k; cx.moveTo(x - w, y - f); cx.quadraticCurveTo(x - w * 0.35, y - f * 0.3 - 2 * k, x, y); cx.quadraticCurveTo(x + w * 0.35, y - f * 0.3 - 2 * k, x + w, y - f); }
  cx.stroke();
}

// ── v793 두목 예고 — 납작한 붉은 네모 대신, 땅에 번지는 붉은 진 + 솟아오르는 기운. 범위(x0 ~ x1)는 양 끝 빛기둥으로 또렷하게 ──
//   o: { x0, x1, y(땅), hh(높이), p(0→1 차오름), t, k, col, im(땅 그림), name, minY(글이 이보다 위로 안 감) }
export function tellZone(cx, o) {
  const { x0, x1, y, hh, p, t, k, col } = o, w = x1 - x0, mx = (x0 + x1) / 2, ry = Math.min(15, 7 + w * 0.014) * k, late = p > 0.7, bl = 0.5 + 0.5 * Math.sin(t * (late ? 22 : 8)), up = 1 - (1 - Math.min(1, p / 0.16)) ** 3, h = hh * up;
  cx.save();
  // 땅 — 어두운 붉은 진이 먼저 깔리고, 가운데부터 두목 빛깔로 차오른다
  cx.globalAlpha = 0.62; cx.fillStyle = '#5a0610'; cx.beginPath(); cx.ellipse(mx, y, w / 2, ry, 0, 0, TAU); cx.fill();
  let q = cx.createLinearGradient(0, y, 0, y - h); q.addColorStop(0, 'rgba(255,58,40,.66)'); q.addColorStop(0.4, 'rgba(226,24,40,.3)'); q.addColorStop(1, 'rgba(190,0,30,0)'); cx.globalAlpha = 0.8 + 0.2 * bl; cx.fillStyle = q; cx.fillRect(x0, y - h, w, h);
  cx.globalCompositeOperation = 'lighter';
  { const cw = w * p; q = cx.createLinearGradient(0, y, 0, y - h * 0.62); q.addColorStop(0, rgba(col, 0.62)); q.addColorStop(1, rgba(col, 0)); cx.globalAlpha = late ? 0.7 + 0.3 * bl : 0.75; cx.fillStyle = q; cx.fillRect(mx - cw / 2, y - h * 0.62, cw, h * 0.62); cx.fillStyle = rgba(col, 0.75); cx.beginPath(); cx.ellipse(mx, y, cw / 2, ry * 0.8, 0, 0, TAU); cx.fill(); }
  if (o.im) { const g = Math.min(w, 230 * k); cx.save(); cx.globalAlpha = 0.4 + 0.45 * p; cx.translate(mx, y); cx.scale(1, 0.3); cx.rotate(t * 0.9 + p * 2); cx.drawImage(o.im, -g / 2, -g / 2, g, g); cx.restore(); }
  // 기어오르는 빗금 — 위험한 자리임을 움직임으로
  cx.save(); cx.beginPath(); cx.rect(x0, y - h, w, h); cx.clip(); q = cx.createLinearGradient(0, y, 0, y - h * 0.9); q.addColorStop(0, 'rgba(255,150,110,.5)'); q.addColorStop(1, 'rgba(255,60,60,0)'); cx.strokeStyle = q; cx.lineWidth = 5 * k; cx.globalAlpha = 0.75; cx.beginPath(); const st = 30 * k, of = mod(t * 34 * k, st); for (let x = x0 - h * 0.6 + of; x < x1 + st; x += st) { cx.moveTo(x, y + 4); cx.lineTo(x + h * 0.55, y - h); } cx.stroke(); cx.restore();
  // 양 끝 빛기둥과 땅 테두리
  q = cx.createLinearGradient(0, y, 0, y - h); q.addColorStop(0, 'rgba(255,226,200,1)'); q.addColorStop(0.25, 'rgba(255,96,72,.85)'); q.addColorStop(1, 'rgba(255,40,40,0)'); cx.globalAlpha = 0.85 + 0.15 * bl; cx.fillStyle = q; for (const x of [x0, x1]) { cx.fillRect(x - 1.4 * k, y - h, 2.8 * k, h); } cx.globalAlpha = 0.4; for (const x of [x0, x1]) cx.fillRect(x - 5 * k, y - h * 0.7, 10 * k, h * 0.7);
  cx.globalAlpha = late ? 0.65 + 0.35 * bl : 0.85; cx.strokeStyle = late ? '#fff0e0' : '#ff7a5c'; cx.lineWidth = (late ? 2.8 : 2) * k; cx.beginPath(); cx.ellipse(mx, y, w / 2, ry, 0, 0, TAU); cx.stroke();
  // 솟는 불티
  const im = dot('#ff8a5a'), n = Math.min(14, 5 + Math.round(w / (26 * k))); for (let i = 0; i < n; i++) { const u = fr(rnd(i, 91) + t * (0.7 + rnd(i, 92) * 0.6)), z = (2.4 + rnd(i, 93) * 3) * k * (1 - u * 0.5); cx.globalAlpha = Math.sin(Math.PI * u) * up; cx.drawImage(im, x0 + rnd(i, 94) * w + Math.sin(t * 5 + i) * 3 * k - z, y - u * h * 0.95 - z, z * 2, z * 2); }
  cx.globalCompositeOperation = 'source-over';
  if (o.name) tellName(cx, mx, Math.max(o.minY || 0, y - hh + 12 * k), o.name, p, k, up);
  cx.restore();
}
function tellName(cx, x, y, name, p, k, a) {   // 이름 + 남은 만큼 줄어드는 줄
  const fs = Math.round(16 * k); cx.globalAlpha = a; cx.font = `900 ${fs}px system-ui`; cx.textAlign = 'center'; cx.lineJoin = 'round'; cx.lineWidth = 5; cx.strokeStyle = '#3a0408'; cx.strokeText(name, x, y); cx.fillStyle = '#ffe3d6'; cx.fillText(name, x, y);
  const w = Math.max(44 * k, cx.measureText(name).width), r = 1 - p; cx.fillStyle = 'rgba(40,2,6,.8)'; cx.fillRect(x - w / 2 - 1, y + 5 * k, w + 2, 4 * k); cx.fillStyle = r < 0.3 ? '#fff2dc' : '#ff6a4a'; cx.fillRect(x - (w * r) / 2, y + 6 * k, w * r, 2 * k);
}
// 필살 — 화면 전체가 붉게 끓고 안전한 자리만 금빛 기둥으로 남는다
export function tellUlt(cx, o) {
  const { s0, s1, W, H, gy, p, t, k, left } = o, bl = 0.5 + 0.5 * Math.sin(t * 7);
  cx.save();
  let q = cx.createLinearGradient(0, H, 0, 0); q.addColorStop(0, `rgba(196,16,24,${0.5 + 0.18 * p})`); q.addColorStop(0.55, `rgba(150,8,20,${0.26 + 0.2 * p})`); q.addColorStop(1, `rgba(110,0,16,${0.2 + 0.18 * p})`);
  cx.fillStyle = q; cx.globalAlpha = 0.86 + 0.14 * bl; if (s0 > 0) cx.fillRect(0, 0, s0, H); if (s1 < W) cx.fillRect(s1, 0, W - s1, H);
  cx.globalCompositeOperation = 'lighter';
  cx.save(); cx.beginPath(); cx.rect(0, 0, Math.max(0, s0), H); cx.rect(s1, 0, Math.max(0, W - s1), H); cx.clip(); q = cx.createLinearGradient(0, H, 0, H * 0.15); q.addColorStop(0, 'rgba(255,110,80,.34)'); q.addColorStop(1, 'rgba(255,40,40,0)'); cx.strokeStyle = q; cx.lineWidth = 11 * k; cx.beginPath(); const st = 58 * k, of = mod(t * 46 * k, st); for (let x = -H * 0.6 + of; x < W + st; x += st) { cx.moveTo(x, H); cx.lineTo(x + H * 0.6, 0); } cx.stroke(); cx.restore();
  // 안전한 자리
  const w = s1 - s0, mx = (s0 + s1) / 2; q = cx.createLinearGradient(0, gy, 0, 0); q.addColorStop(0, 'rgba(255,224,120,.62)'); q.addColorStop(0.6, 'rgba(255,214,110,.2)'); q.addColorStop(1, 'rgba(255,214,110,0)'); cx.globalAlpha = 0.72 + 0.28 * bl; cx.fillStyle = q; cx.fillRect(s0, 0, w, gy);
  q = cx.createLinearGradient(0, gy, 0, 0); q.addColorStop(0, 'rgba(255,248,220,1)'); q.addColorStop(1, 'rgba(255,214,110,.1)'); cx.fillStyle = q; for (const x of [s0, s1]) cx.fillRect(x - 1.6 * k, 0, 3.2 * k, gy);
  cx.globalAlpha = 0.9; cx.strokeStyle = '#ffeeb0'; cx.lineWidth = 2.6 * k; cx.beginPath(); cx.ellipse(mx, gy, w / 2, 12 * k, 0, 0, TAU); cx.stroke(); cx.globalAlpha = 0.4 + 0.3 * bl; cx.fillStyle = 'rgba(255,224,120,.8)'; cx.fill();
  const im = dot('#ffe08a'); for (let i = 0; i < 12; i++) { const u = fr(rnd(i, 95) + t * (0.35 + rnd(i, 96) * 0.3)), z = (3 + rnd(i, 97) * 3.4) * k; cx.globalAlpha = Math.sin(Math.PI * u); cx.drawImage(im, s0 + rnd(i, 98) * w - z, gy - u * gy * 0.8 - z, z * 2, z * 2); }
  cx.globalCompositeOperation = 'source-over'; cx.globalAlpha = 1; cx.textAlign = 'center'; cx.lineJoin = 'round';
  // 남은 초 — 줄어드는 고리
  const cy = H * 0.47, R = 25 * k, near = Math.abs(mx - W / 2) < w / 2 + R + 10 * k, rx = !near ? W / 2 : mx + w / 2 + R * 2 + 14 * k < W - 90 * k ? mx + w / 2 + R + 18 * k : mx - w / 2 - R - 18 * k; cx.fillStyle = 'rgba(40,2,6,.72)'; cx.beginPath(); cx.arc(rx, cy, R, 0, TAU); cx.fill(); cx.lineCap = 'round'; cx.lineWidth = 4.4 * k; cx.strokeStyle = 'rgba(255,255,255,.16)'; cx.beginPath(); cx.arc(rx, cy, R, 0, TAU); cx.stroke(); cx.strokeStyle = left <= 1 ? '#fff2dc' : '#ff6a4a'; cx.beginPath(); cx.arc(rx, cy, R, -Math.PI / 2, -Math.PI / 2 + TAU * (1 - p)); cx.stroke();
  const f = fr(left), pop = 1 + 0.3 * Math.max(0, (f - 0.75) / 0.25); cx.save(); cx.translate(rx, cy); cx.scale(pop, pop); cx.font = `900 ${Math.round(25 * k)}px system-ui`; cx.fillStyle = '#fff'; cx.fillText(String(Math.max(0, Math.ceil(left))), 0, 9 * k); cx.restore();
  cx.font = `900 ${Math.round(17 * k)}px system-ui`; cx.lineWidth = 5; cx.strokeStyle = '#3b0000'; cx.fillStyle = '#ffd9cc'; cx.strokeText('필살', rx, cy - R - 9 * k); cx.fillText('필살', rx, cy - R - 9 * k);
  cx.font = `900 ${Math.round(15 * k)}px system-ui`; cx.fillStyle = '#fff3c0'; cx.strokeStyle = '#4a2c00'; const sy = Math.max(o.minY || 0, gy - 150 * k) + Math.sin(t * 5) * 3 * k; cx.strokeText('이 안으로', mx, sy); cx.fillText('이 안으로', mx, sy); cx.beginPath(); cx.moveTo(mx - 8 * k, sy + 7 * k); cx.lineTo(mx + 8 * k, sy + 7 * k); cx.lineTo(mx, sy + 17 * k); cx.closePath(); cx.fill();
  cx.restore();
}

// ── v794 칸이 바뀔 때 — 먹붓이 한 번 지나가고 그 위에 글이 한 자씩 앉는다. 화면은 무인 자리부터 둥글게 열린다 ──
const brushArt = (col) => bake(`brush${col}`, 760, 120, (x) => {
  x.lineCap = 'round'; for (let i = 0; i < 150; i++) { const v = (rnd(i, 101) - 0.5) * 2, y = 60 + v * 40, ed = 1 - Math.abs(v) ** 3, a0 = 16 + rnd(i, 102) * 70 * (0.4 + Math.abs(v)), a1 = 744 - rnd(i, 103) * 150 * (0.35 + Math.abs(v)); x.strokeStyle = rgba(col, 0.28 + ed * 0.5); x.lineWidth = 1.4 + rnd(i, 104) * 5.5 * ed; x.beginPath(); x.moveTo(a0, y + 6); x.quadraticCurveTo(200 + rnd(i, 105) * 300, y - 7 + rnd(i, 106) * 6, a1, y - 3 + (rnd(i, 107) - 0.5) * 8); x.stroke(); }
  for (let i = 0; i < 26; i++) { x.fillStyle = rgba(col, 0.5 + rnd(i, 108) * 0.4); x.beginPath(); x.arc(20 + rnd(i, 109) * 726, 60 + (rnd(i, 110) - 0.5) * 108, 0.8 + rnd(i, 111) * 2.6, 0, TAU); x.fill(); }
});
export const WIPE_S = 1.35;
export function stageWipe(cx, W, H, q, o) {   // q: 지난 초 · o: { title, sub, boss, x, y(무인 자리), calm(움직임 줄이기) }
  if (q < 0 || q > WIPE_S) return; const eo = (v) => 1 - (1 - Math.max(0, Math.min(1, v))) ** 3;
  cx.save();
  if (q < 0.5) {
    if (o.calm) { cx.fillStyle = `rgba(0,0,0,${0.85 * Math.max(0, 1 - q / 0.35)})`; cx.fillRect(0, 0, W, H); }
    else { const D = Math.hypot(W, H), r = D * (q / 0.5) ** 1.7, g = cx.createRadialGradient(o.x, o.y, r * 0.72, o.x, o.y, r + 34); g.addColorStop(0, 'rgba(6,5,8,0)'); g.addColorStop(1, `rgba(6,5,8,${0.94 - 0.3 * (q / 0.5)})`); cx.fillStyle = g; cx.fillRect(0, 0, W, H); }
  }
  if (!o.title) { cx.restore(); return; }   // v850 이름은 등장 컷 · 던전 띠가 따로 보인다 — 먹붓 띠는 겹쳐 그리지 않는다
  const bw = Math.min(W * 0.64, 560), bh = Math.min(92, bw * 0.17), x0 = (W - bw) / 2, cy = H * (o.boss ? 0.48 : 0.345), inn = eo((q - 0.06) / 0.3), out = eo((q - (WIPE_S - 0.34)) / 0.34) ** 1.4;
  if (inn > 0 && out < 1) { cx.save(); cx.beginPath(); cx.rect(x0 + bw * out, cy - bh, bw * (inn - out), bh * 2); cx.clip(); cx.globalAlpha = 0.92; cx.drawImage(brushArt(o.boss ? '#4d0812' : '#0c0a0e'), x0, cy - bh / 2, bw, bh); cx.restore(); }
  cx.textAlign = 'center'; cx.lineJoin = 'round'; const fade = 1 - eo((q - (WIPE_S - 0.4)) / 0.22);
  if (o.sub && q > 0.16) { cx.globalAlpha = eo((q - 0.16) / 0.25) * fade; cx.font = '800 14px system-ui, sans-serif'; cx.fillStyle = o.boss ? '#ffb39a' : '#e8c26a'; cx.fillText(o.sub, W / 2, cy - 12); }
  const T = [...o.title]; cx.font = '900 27px system-ui, sans-serif'; const ws = T.map((c) => cx.measureText(c).width), all = ws.reduce((a, b) => a + b, 0); let x = W / 2 - all / 2;
  T.forEach((c, i) => { const e = eo((q - 0.14 - i * 0.03) / 0.22), px = x + ws[i] / 2; x += ws[i]; if (e <= 0) return; cx.save(); cx.globalAlpha = e * fade; cx.translate(px + (o.calm ? 0 : (1 - e) * 14), cy + 18); const z = o.calm ? 1 : 1 + (1 - e) * 0.55; cx.scale(z, z); cx.lineWidth = 4; cx.strokeStyle = o.boss ? '#2a0308' : '#000'; cx.strokeText(c, 0, 0); cx.fillStyle = o.boss ? '#ffe6da' : '#fff'; cx.fillText(c, 0, 0); cx.restore(); });
  cx.restore();
}

// ── v795 또렷하게 — 밝은 장에서 흰옷 몹 · 더하기 빛(무공)이 흰 구름에 묻히던 것 ──
//   BRIGHT: 장의 밝기(1 밝음 · 0.4 어두움). 큰 무공이 터지는 동안 배경만 어둡게 깔아 빛깔이 살고, 몹 뒤에는 옅은 그늘을 둔다
export const BRIGHT = [1, 0.7, 0.85, 1, 0.45, 0.85, 0.85, 0.35, 0.75, 1, 0.9, 0.35, 0.35, 0.9, 0.35, 1, 1, 0.35, 0.8, 0.45, 0.35];
const DIM_T = [0, 0, 0.14, 0.24, 0.34, 0.44];
export const dimFor = (tier, ch) => (DIM_T[Math.max(0, Math.min(5, tier | 0))] || 0) * (BRIGHT[ch] ?? 1);
export function backShade(cx, x, y, w, h, ch, a = 1) { const v = Math.max(0, (BRIGHT[ch] ?? 1) - 0.8) * 1.5 * a; if (v < 0.03) return; const im = bake('shade', 64, 64, (q) => { const g = q.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(24,34,66,1)'); g.addColorStop(0.55, 'rgba(24,34,66,.55)'); g.addColorStop(1, 'rgba(24,34,66,0)'); q.fillStyle = g; q.fillRect(0, 0, 64, 64); }), o = cx.globalAlpha; cx.globalAlpha = o * v; cx.drawImage(im, x - w / 2, y - h / 2, w, h); cx.globalAlpha = o; }

// ── v796 흙먼지 — 납작한 타원 대신 뭉게뭉게 피어 흩어지는 먼지(장마다 눈 · 모래 · 흙 빛깔) ──
const DUST = ['#d8cbb0', '#d3dcae', '#f2d69e', '#ffffff', '#dd9f78', '#eadcc0', '#dfcfa8', '#cfa982', '#d3dfac', '#f4f7ee', '#e2d4b0', '#a8646e', '#ab92d6', '#eae0ca', '#c8926e', '#ffffff', '#f2eace', '#9a8a9e', '#dcfcff', '#b2b2d8', '#ae98de'];
export const DUST_MS = [430, 620];
export function puff(cx, x, y, a, k, ch, land, seed, dir = 0) {   // a: 0→1 지난 몫 · dir: 뒤로 날리는 쪽
  const im = flake(DUST[ch] || DUST[0]), n = land ? 8 : 4, e = 1 - (1 - a) ** 2.4;
  for (let i = 0; i < n; i++) {
    const r1 = rnd(i + seed, 121), r2 = rnd(i + seed, 122), sd = land ? (i % 2 ? 1 : -1) : -dir, far = (land ? 10 + 30 * r1 : 4 + 15 * r1) * k, z = (land ? 11 + 9 * r2 : 7 + 6 * r2) * k * (0.45 + 0.75 * e);
    cx.globalAlpha = (land ? 0.6 : 0.5) * (1 - a) ** 1.3 * (0.6 + 0.4 * r2); cx.drawImage(im, x + sd * far * e - z / 2, y - z * 0.42 - (land ? 7 : 9) * r2 * e * k - z / 2 + z * 0.2, z, z * 0.82);
  }
}
