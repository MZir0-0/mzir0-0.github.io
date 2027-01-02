// Фото → наклейка с белой обводкой. Хранится одним JPEG: сверху цвет, снизу маска
const BIG = 640, R = 36, SHUT = 34, SOFT = 16, PAD = R + SHUT + 8, wk = new Worker(new URL('cut.js?v=3', import.meta.url), { type: 'module' }), wait = new Map(); let n = 0;
wk.onmessage = ({ data }) => { const w = wait.get(data.id); wait.delete(data.id); data.error ? w[1](Error(data.error)) : w[0](data); }; wk.onerror = () => { for (const w of wait.values()) w[1](Error('worker')); wait.clear(); };
const ask = (o, t) => new Promise((ok, no) => { o.id = ++n; wait.set(o.id, [ok, no]); wk.postMessage(o, t); });
const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); const x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; return [c, x]; };
export const open = blob => new Promise((ok, no) => { const i = new Image(), u = URL.createObjectURL(blob); i.onload = () => { ok(i); setTimeout(() => URL.revokeObjectURL(u), 1e4); }; i.onerror = () => { URL.revokeObjectURL(u); no(Error('picture')); }; i.src = u; });
// mode: auto, net (вырезать по-другому), keep (фото целиком)
export async function sticker(img, mode = 'auto') {
  const W = img.naturalWidth, H = img.naturalHeight, k = Math.min(1, 1000 / Math.max(W, H)), [c, x] = canvas(W * k, H * k), w = c.width, h = c.height; x.drawImage(img, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, { a, how } = await ask({ do: 'mask', d, w, h, mode }); let l = w, t = h, r = 0, b = 0; for (let i = 0; i < a.length; i++) if (a[i] > .4) { const u = i % w, v = i / w | 0; l = Math.min(l, u); r = Math.max(r, u + 1); t = Math.min(t, v); b = Math.max(b, v + 1); }
  const [m, mx] = canvas(w, h), md = mx.createImageData(w, h); for (let i = 0; i < a.length; i++) md.data[i * 4 + 3] = a[i] * 255; mx.putImageData(md, 0, 0);
  const s = BIG / Math.max(r - l, b - t), pw = (r - l) * s, ph = (b - t) * s, [o, ox] = canvas(pw + PAD * 2, ph + PAD * 2);
  ox.drawImage(img, l / w * W, t / h * H, (r - l) / w * W, (b - t) / h * H, PAD, PAD, pw, ph); ox.globalCompositeOperation = 'destination-in';
  if (how === 'keep') { ox.beginPath(); ox.roundRect(PAD, PAD, pw, ph, 28); ox.fill(); } else ox.drawImage(m, l, t, r - l, b - t, PAD, PAD, pw, ph);
  const q = ox.getImageData(0, 0, o.width, o.height), e = await ask({ do: 'outline', d: q.data, w: o.width, h: o.height, R, SHUT, SOFT }); q.data.set(e.d); ox.globalCompositeOperation = 'source-over'; ox.putImageData(q, 0, 0); const z = SHUT, [f, fx] = canvas(o.width - z * 2, o.height - z * 2); fx.drawImage(o, -z, -z); return { canvas: f, how };
}
export const pack = c => new Promise((ok, no) => {
  const w = c.width, h = c.height, [o, x] = canvas(w, h * 2), m = c.getContext('2d').getImageData(0, 0, w, h); x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.drawImage(c, 0, 0);
  for (let i = 0; i < m.data.length; i += 4) { m.data[i] = m.data[i + 1] = m.data[i + 2] = m.data[i + 3]; m.data[i + 3] = 255; } x.putImageData(m, 0, h); o.toBlob(b => b ? ok(b) : no(Error('picture')), 'image/jpeg', .88);
});
export async function unpack(url) {
  const r = await fetch(url, { referrerPolicy: 'no-referrer' }); if (!r.ok) throw Error(r.status); const i = await open(await r.blob()), w = i.naturalWidth, h = i.naturalHeight >> 1, [c, x] = canvas(w, h), [, y] = canvas(w, h);
  x.drawImage(i, 0, 0, w, h, 0, 0, w, h); y.drawImage(i, 0, h, w, h, 0, 0, w, h); const d = x.getImageData(0, 0, w, h), m = y.getImageData(0, 0, w, h).data; for (let k = 0; k < m.length; k += 4) d.data[k + 3] = Math.max(0, Math.min(255, (m[k] - 10) * 1.09)); x.putImageData(d, 0, 0); return c;
}
export const copy = c => { const [o, x] = canvas(c.width, c.height); x.drawImage(c, 0, 0); return o; };
