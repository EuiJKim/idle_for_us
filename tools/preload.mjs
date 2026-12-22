// v755 첫 화면이 부르는 모듈 전부를 index.html에 미리 받기(modulepreload)로 적는다 — 이어 부르느라 왕복이 겹치지 않게.
//   모듈을 더하거나 빼면: node tools/preload.mjs (안 하면 tests/wiring.mjs가 알려 준다)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), A = '<!-- 미리 받기 -->', B = '<!-- /미리 받기 -->';
export function graph(entry = 'js/s2/ui/app.js') {   // 정적 import만 — 가까운 것부터
  const seen = [], q = [entry];
  while (q.length) {
    const f = q.shift(); if (seen.includes(f)) continue; seen.push(f);
    for (const x of fs.readFileSync(path.join(R, f), 'utf8').matchAll(/(?:^|\n)\s*(?:import|export)\s[^'"\n;]*?from\s*'([^']+)'|(?:^|\n)\s*import\s*'([^']+)'/g)) { const p = x[1] || x[2]; if (p.startsWith('.')) q.push(path.posix.join(path.posix.dirname(f), p)); }
  }
  return seen;
}
export const listed = (html) => [...html.slice(html.indexOf(A), html.indexOf(B)).matchAll(/modulepreload" href="([^"]+)"/g)].map((x) => x[1]);
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const f = path.join(R, 'index.html'), h = fs.readFileSync(f, 'utf8'), i = h.indexOf(A), j = h.indexOf(B); if (i < 0 || j < 0) throw new Error('표시 줄이 없음');
  const L = graph(); fs.writeFileSync(f, h.slice(0, i + A.length) + '\n  ' + L.map((x) => `<link rel="modulepreload" href="${x}">`).join('') + '\n  ' + h.slice(j)); console.log(`${L.length}개`);
}
