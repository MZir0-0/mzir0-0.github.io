// Отдельный поток: вырезает вещь из фото и рисует белую обводку, как у головы и рук на экране 2027
let net;
const model = async () => net ??= (async () => {
  const ort = await import('./vendor/ort.wasm.min.mjs'); ort.env.wasm.numThreads = 1; ort.env.wasm.wasmPaths = new URL('vendor/', import.meta.url).href;
  return { ort, run: await ort.InferenceSession.create(new URL('vendor/u2netp.onnx', import.meta.url).href) };
})().catch(e => { net = null; throw e; });

// ровный фон: заливка от краёв. null, если фон не ровный
function flood(d, w, h) {
  const edge = []; for (let x = 0; x < w; x++) edge.push(x, (h - 1) * w + x); for (let y = 1; y < h - 1; y++) edge.push(y * w, y * w + w - 1);
  const mid = k => { const v = edge.map(i => d[i * 4 + k]).sort((a, b) => a - b); return v[v.length >> 1]; }, c = [mid(0), mid(1), mid(2)], far = i => Math.max(Math.abs(d[i * 4] - c[0]), Math.abs(d[i * 4 + 1] - c[1]), Math.abs(d[i * 4 + 2] - c[2]));
  const near = edge.filter(i => far(i) < 14); if (near.length < edge.length * .8) return null;
  const tol = Math.min(12, 5 + 3 * near.reduce((a, i) => a + far(i), 0) / near.length), a = new Float32Array(w * h).fill(1), q = near.filter(i => far(i) <= tol); q.forEach(i => { a[i] = 0; });
  for (let n = 0; n < q.length; n++) { const i = q[n], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && a[j]) { const f = far(j), step = Math.max(Math.abs(d[i * 4] - d[j * 4]), Math.abs(d[i * 4 + 1] - d[j * 4 + 1]), Math.abs(d[i * 4 + 2] - d[j * 4 + 2])); if (f <= tol || (f < 44 && step < 3)) { a[j] = 0; q.push(j); } } }
  return a;
}
async function guess(d, w, h) {
  const { ort, run } = await model(), S = 320, t = new Float32Array(3 * S * S), M = [.485, .456, .406], D = [.229, .224, .225]; let top = 1; for (let i = 0; i < d.length; i++) if (i % 4 < 3 && d[i] > top) top = d[i];
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const x0 = Math.floor(x * w / S), x1 = Math.max(x0 + 1, Math.floor((x + 1) * w / S)), y0 = Math.floor(y * h / S), y1 = Math.max(y0 + 1, Math.floor((y + 1) * h / S)); for (let k = 0; k < 3; k++) { let s = 0, n = 0; for (let v = y0; v < y1; v++) for (let u = x0; u < x1; u++) { s += d[(v * w + u) * 4 + k]; n++; } t[k * S * S + y * S + x] = (s / n / top - M[k]) / D[k]; } }
  const o = (await run.run({ [run.inputNames[0]]: new ort.Tensor('float32', t, [1, 3, S, S]) }))[run.outputNames[0]].data; let lo = 1e9, hi = -1e9; for (let i = 0; i < S * S; i++) { lo = Math.min(lo, o[i]); hi = Math.max(hi, o[i]); }
  const a = new Float32Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = Math.max(0, Math.min(S - 1.001, (x + .5) * S / w - .5)), v = Math.max(0, Math.min(S - 1.001, (y + .5) * S / h - .5)), i = u | 0, j = v | 0, p = u - i, r = v - j, g = (b, c) => o[c * S + b]; const m = (g(i, j) * (1 - p) + g(i + 1, j) * p) * (1 - r) + (g(i, j + 1) * (1 - p) + g(i + 1, j + 1) * p) * r; a[y * w + x] = Math.max(0, Math.min(1, ((m - lo) / (hi - lo) - .3) / .4)); }
  return a;
}
// мелкий мусор вокруг вещи
function tidy(a, w, h) {
  const lab = new Int32Array(w * h), size = [0]; for (let s = 0; s < w * h; s++) if (a[s] > .5 && !lab[s]) { const id = size.length, q = [s]; lab[s] = id; for (let n = 0; n < q.length; n++) { const i = q[n], x = i % w; for (const j of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (j >= 0 && j < w * h && a[j] > .5 && !lab[j]) { lab[j] = id; q.push(j); } } size.push(q.length); }
  const big = Math.max(...size), ok = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (size[lab[y * w + x]] > big * .03) for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2); v++) for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u++) ok[v * w + u] = 1;
  let n = 0; for (let i = 0; i < w * h; i++) { if (!ok[i]) a[i] = 0; if (a[i] > .5) n++; } return n / (w * h);
}
// размытие по Гауссу тремя проходами среднего
function blur(a, w, h, sigma) {
  const r = Math.max(1, Math.round(Math.sqrt(sigma * sigma + .25) - .5)), t = new Float32Array(Math.max(w, h)); const line = (at, step, n) => { let s = 0; for (let i = 0; i < n; i++) t[i] = a[at + i * step]; for (let i = -r; i <= r; i++) s += t[Math.max(0, Math.min(n - 1, i))]; for (let i = 0; i < n; i++) { a[at + i * step] = s / (2 * r + 1); s += t[Math.min(n - 1, i + r + 1)] - t[Math.max(0, i - r)]; } };
  for (let k = 0; k < 3; k++) { for (let y = 0; y < h; y++) line(y * w, 1, w); for (let x = 0; x < w; x++) line(x, w, h); } return a;
}
// ровный край вещи: зазубрины уходят, граница чуть внутрь, чтобы не осталось каймы от фона
const soften = (a, w, h, s) => { blur(a, w, h, s); for (let i = 0; i < a.length; i++) a[i] = Math.max(0, Math.min(1, (a[i] - .42) / .3)); return a; };
async function mask({ d, w, h, mode }) {
  let clear = 0; for (let i = 3; i < d.length; i += 4) if (d[i] < 128) clear++;
  if (clear > w * h * .03) { const a = new Float32Array(w * h); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3] / 255; if (mode !== 'keep' && tidy(a, w, h) > .01) return { a, how: 'alpha' }; }
  // заливка даёт точный край, а сеть возвращает то, что слилось с фоном (белый кроссовок на белом)
  if (mode === 'auto') { const a = flood(d, w, h); if (a) { let b = null; try { b = await guess(d, w, h); } catch (e) { console.warn('cut', e); } const k = tidy(a, w, h); if (k > .015 && k < .97) { if (b) { blur(b, w, h, Math.max(w, h) / 200); const n = tidy(b, w, h); let all = 0, lost = 0; for (let i = 0; i < a.length; i++) if (b[i] > .6) { all++; if (!a[i]) lost++; }
      // заливка въелась в саму вещь (чёрное на чёрном, белое на белом): её край рваный, берём ровный край сети
      if (lost > all * .015 && n > .03 && n < .97) return { a: soften(b, w, h, Math.max(w, h) / 320), how: 'net' }; for (let i = 0; i < a.length; i++) a[i] = Math.max(a[i], Math.min(1, Math.max(0, (b[i] - .5) * 2.5))); } return { a: soften(a, w, h, Math.max(w, h) / 420), how: 'flood' }; } } }
  if (mode !== 'keep') try { const a = blur(await guess(d, w, h), w, h, Math.max(w, h) / 200), k = tidy(a, w, h); if (k > .03 && k < .97) return { a: soften(a, w, h, Math.max(w, h) / 320), how: 'net' }; } catch (e) { console.warn('cut', e); }
  return { a: new Float32Array(w * h).fill(1), how: 'keep' };
}
// квадрат расстояния до ближайшей точки, где on
function dist(on, w, h) {
  const F = 1e9, g = new Float64Array(w * h), n = Math.max(w, h), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); for (let i = 0; i < g.length; i++) g[i] = on[i] ? 0 : F;
  const line = (at, step, len) => { for (let i = 0; i < len; i++) f[i] = g[at + i * step]; let k = 0; v[0] = 0; z[0] = -Infinity; z[1] = Infinity; for (let q = 1; q < len; q++) { let s; for (;;) { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * (q - p)); if (s > z[k] || !k) break; k--; } if (s <= z[k]) s = z[k]; v[++k] = q; z[k] = s; z[k + 1] = Infinity; } k = 0; for (let q = 0; q < len; q++) { while (z[k + 1] < q) k++; const p = v[k]; g[at + q * step] = (q - p) * (q - p) + f[p]; } };
  for (let x = 0; x < w; x++) line(x, w, h); for (let y = 0; y < h; y++) line(y * w, 1, w); return g;
}
// d: вещь с прозрачностью и полями вокруг. R толщина обводки, SHUT закрывает узкие щели, SOFT скругляет углы и ровняет сам контур
function outline({ d, w, h, R, SHUT, SOFT }) {
  const on = new Uint8Array(w * h), off = new Uint8Array(w * h); for (let i = 0; i < on.length; i++) on[i] = d[i * 4 + 3] > 115 ? 1 : 0;
  const a = dist(on, w, h), far = (R + SHUT) ** 2; for (let i = 0; i < off.length; i++) off[i] = a[i] > far ? 1 : 0; const b = dist(off, w, h), out = new Uint8Array(w * h); for (let i = 0; i < out.length; i++) out[i] = b[i] > SHUT * SHUT ? 1 : 0;
  // расстояние до контура со знаком: размытое, оно даёт плавную линию без ступенек
  const inn = out.map(v => 1 - v), p = dist(inn, w, h), q = dist(out, w, h), f = new Float32Array(w * h); for (let i = 0; i < f.length; i++) f[i] = Math.max(-R * 2, Math.min(R * 2, Math.sqrt(p[i]) - Math.sqrt(q[i]))); blur(f, w, h, SOFT);
  for (let i = 0; i < on.length; i++) { const t = d[i * 4 + 3] / 255, o = Math.max(0, Math.min(1, (f[i] + 1.2) / 1.8 + .5)); for (let k = 0; k < 3; k++) d[i * 4 + k] = d[i * 4 + k] * t + 255 * (1 - t); d[i * 4 + 3] = 255 * Math.max(o, t); }
  return { d };
}
onmessage = async ({ data }) => { try { const r = data.do === 'mask' ? await mask(data) : outline(data); postMessage({ id: data.id, ...r }); } catch (e) { postMessage({ id: data.id, error: String(e) }); } };
