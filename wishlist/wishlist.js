// WROTHER Wishlist. Код борда стоит в адресе после решётки
import { sticker, pack, unpack, copy, open } from './sticker.js?v=3';
const API = window.WISH_API || 'https://fjuaruvfrrqdndbtnadk.supabase.co/functions/v1/wishlist', $ = s => document.querySelector(s), el = (t, o = {}, ...k) => { const e = Object.assign(document.createElement(t), o); e.append(...k.filter(x => x != null)); return e; };
const key = location.hash.slice(1).replace(/[^a-z0-9]/gi, ''), box = { get: k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { /* приватное окно */ } } };
const device = box.get('wish-device') || [...crypto.getRandomValues(new Uint8Array(16))].map(b => b.toString(16).padStart(2, '0')).join(''); box.set('wish-device', device);
const calm = matchMedia('(prefers-reduced-motion: reduce)'), note = $('#note'), board = $('#board'), plane = $('#plane'), planks = $('#planks'), page = $('#page'), hero = $('.hero'), info = $('.info'), back = $('.back'), sheet = $('.sheet'), thumbs = $('.thumbs'), tools = $('.tools-row');
const ICON = { photo: 'M4 5h16v14H4zM4 16l5-5 4 4 2-2 5 5M15.5 9.5h.01', cut: 'M6 9a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM6 21a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM20 4L8.1 15.9M14.5 14.5L20 20M8.1 8.1L12 12', out: 'M7 17L17 7M8 7h9v9' }, icon = n => { const t = document.createElement('template'); t.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[n]}"/></svg>`; return t.content.firstChild; }, busy = s => [el('i', { className: 'spin' }), s];
async function api(o, file) {
  const d = JSON.stringify({ key, device, ...o }), f = file && new FormData(); if (f) { f.append('data', d); f.append('file', file, 'wish.jpg'); }
  const c = new AbortController(), t = setTimeout(() => c.abort(), 45000);
  try { const r = await fetch(API, { method: 'POST', body: f || d, signal: c.signal, referrerPolicy: 'no-referrer', headers: f ? {} : { 'content-type': 'application/json' } }); if (!r.ok) throw Object.assign(Error('api'), { code: (await r.json().catch(() => ({}))).error }); return o.do === 'img' ? await r.blob() : await r.json(); } finally { clearTimeout(t); }
}

// ---- борд
const U = () => Math.max(.9, Math.min(1.25, innerWidth / 402)), CX = 245, CY = 280, spots = [[0, 0]];
for (let r = 1; spots.length < 301; r++) { let q = 0, s = -r; for (const [a, b] of [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]) for (let i = 0; i < r; i++) { spots.push([q + s / 2, s]); q += a; s += b; } }
const rnd = (n, k) => { const v = Math.sin(n * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v) - .5; }, place = n => [spots[n][0] * CX + rnd(n, 1) * 28, spots[n][1] * CY + rnd(n, 2) * 32];
const V = { x: 0, y: 0, k: 1, vx: 0, vy: 0 }, items = new Map(), down = new Map(); let raf = 0, moved = false, pinch = 0, area = [0, 0, 0, 0], to = null, last = 0;
const scale = () => V.k * U();
function edges() { const P = [...items.values()].map(i => i.at); area = P.length ? [Math.min(...P.map(p => p[0])), Math.max(...P.map(p => p[0])), Math.min(...P.map(p => p[1])), Math.max(...P.map(p => p[1]))] : [0, 0, 0, 0]; }
const over = (v, a, b) => (v < a ? v - a : v > b ? v - b : 0), outX = () => over(V.x, area[0], area[1]), outY = () => over(V.y, area[2], area[3]);
function draw() { const s = scale(), m = (v, n) => ((v % n) + n) % n; plane.style.transform = `translate3d(${-V.x * s}px,${-V.y * s}px,0) scale(${s})`; planks.style.transform = `translate3d(${m(-V.x * s * .45, 760)}px,${m(-V.y * s * .45, 920)}px,0)`; }
function tick(t) {
  raf = 0; const dt = Math.min(40, t - last || 16); last = t; let go = false;
  if (to) { const e = calm.matches ? 1 : 1 - Math.exp(-dt / 130); V.x += (to[0] - V.x) * e; V.y += (to[1] - V.y) * e; go = Math.hypot(to[0] - V.x, to[1] - V.y) > .4; if (!go) to = null; }
  else if (!down.size) { const f = Math.exp(-dt / 320), b = 1 - Math.exp(-dt / 110), ox = outX(), oy = outY(); V.x += V.vx * dt; V.y += V.vy * dt; V.vx *= ox ? f * .8 : f; V.vy *= oy ? f * .8 : f; V.x -= ox * b; V.y -= oy * b; go = Math.hypot(V.vx, V.vy) > .01 || Math.hypot(ox, oy) > .3; }
  draw(); if (go) kick();
}
const kick = () => { raf ||= requestAnimationFrame(tick); }, zoom = (k, px, py) => { const s = scale(), cx = px - innerWidth / 2, cy = py - innerHeight / 2, wx = V.x + cx / s, wy = V.y + cy / s; V.k = Math.max(.35, Math.min(1.8, k)); V.x = wx - cx / scale(); V.y = wy - cy / scale(); };
board.addEventListener('pointerdown', e => { if (e.button) return; if (!down.size) moved = false; down.set(e.pointerId, { x: e.clientX, y: e.clientY, t: e.timeStamp, sx: e.clientX, sy: e.clientY }); V.vx = V.vy = 0; to = null; pinch = 0; });
addEventListener('pointermove', e => {
  const p = down.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y, dt = Math.max(1, e.timeStamp - p.t);
  if (!moved && down.size < 2 && Math.hypot(e.clientX - p.sx, e.clientY - p.sy) < 7) return; if (!moved) { moved = true; board.classList.add('held'); }
  if (down.size > 1) { p.x = e.clientX; p.y = e.clientY; const [a, b] = [...down.values()], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch) zoom(V.k * d / pinch, (a.x + b.x) / 2, (a.y + b.y) / 2); pinch = d; V.x -= dx / 2 / scale(); V.y -= dy / 2 / scale(); return kick(); }
  const s = scale(), ease = o => 1 / (1 + Math.abs(o) / 90), mx = -dx / s * ease(outX()), my = -dy / s * ease(outY()), w = Math.min(1, dt / 50); V.x += mx; V.y += my; V.vx = V.vx * (1 - w) + mx / dt * w; V.vy = V.vy * (1 - w) + my / dt * w; p.x = e.clientX; p.y = e.clientY; p.t = e.timeStamp; kick();
});
const up = e => { const p = down.get(e.pointerId); if (!p) return; down.delete(e.pointerId); pinch = 0; if (e.timeStamp - p.t > 80 || calm.matches) V.vx = V.vy = 0; if (!down.size) board.classList.remove('held'); last = performance.now(); kick(); }; addEventListener('pointerup', up); addEventListener('pointercancel', up);
board.addEventListener('wheel', e => { e.preventDefault(); to = null; if (e.ctrlKey) zoom(V.k * Math.exp(-e.deltaY / 140), e.clientX, e.clientY); else { V.x += e.deltaX / scale(); V.y += e.deltaY / scale(); } last = performance.now(); kick(); }, { passive: false });
board.addEventListener('click', e => { if (moved) { e.stopPropagation(); e.preventDefault(); moved = false; } }, true); board.addEventListener('dragstart', e => e.preventDefault()); board.addEventListener('scroll', () => { board.scrollTop = board.scrollLeft = 0; });
addEventListener('keydown', e => { if (!page.hidden) { if (e.key === 'Escape') history.back(); else if (e.key === 'Tab') { const F = [...page.querySelectorAll('button,a[href],input,textarea')].filter(x => x.offsetParent !== null && !x.disabled), i = F.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === F.length - 1) { e.preventDefault(); F.at(e.shiftKey ? -1 : 0).focus(); } } return; } const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d) { to = [V.x + d[0] * CX, V.y + d[1] * CY]; to[0] -= over(to[0], area[0], area[1]); to[1] -= over(to[1], area[2], area[3]); last = performance.now(); kick(); } });
addEventListener('resize', draw);

function put(w, ready) {
  const at = place(w.slot), b = el('button', { type: 'button', className: 'it' }), i = { w, at, b, c: null }; b.setAttribute('aria-label', [w.title, w.price].filter(Boolean).join(', ')); b.style.cssText = `left:${at[0]}px;top:${at[1]}px;--r:${(rnd(w.slot, 3) * 11).toFixed(1)}deg;width:10px;height:10px;visibility:hidden`; items.set(w.id, i); plane.append(b);
  const show = c => { i.c = c; const k = Math.min(Math.sqrt(150 * 150 / c.width / c.height), 184 / Math.max(c.width, c.height)); b.style.width = c.width * k + 'px'; b.style.height = c.height * k + 'px'; b.style.visibility = ''; b.replaceChildren(c); if (!calm.matches) b.animate([{ scale: '.6', opacity: 0 }, { scale: '1', opacity: 1 }], { duration: 420, easing: 'cubic-bezier(.2,1.3,.4,1)' }); };
  b.addEventListener('click', () => { if (i.c) look(i); }); b.addEventListener('focus', () => { if (!quiet && b.matches(':focus-visible')) { to = [...at]; last = performance.now(); kick(); } }); i.done = ready ? Promise.resolve(show(ready)) : unpack(w.img).then(show).catch(() => { b.remove(); items.delete(w.id); edges(); }); return i;
}
async function load() {
  if (!key) { note.textContent = 'Ссылка неполная. Попроси у Максима новую'; return; }
  try {
    const L = await api({ do: 'list' }), ids = new Set(L.map(w => w.id)); for (const [id, i] of items) if (!ids.has(id) && !i.b.classList.contains('away')) { i.b.remove(); items.delete(id); } for (const w of L) if (!items.has(w.id)) put(w);
    $('#add').hidden = false; empty(); edges(); kick();
  } catch (e) { if (!items.size) { note.style.pointerEvents = 'auto'; note.replaceChildren(e.code === 'denied' ? 'Ссылка неполная. Попроси у Максима новую' : 'Борд не загрузился. ', e.code === 'denied' ? '' : el('button', { type: 'button', className: 'btn', textContent: 'Попробовать ещё раз', onclick: () => { note.textContent = 'Загружаю'; load(); } })); } }
}
const empty = () => { note.textContent = items.size ? '' : 'Пока пусто. Добавь первую вещь по ссылке из магазина'; };

// ---- страница
let cur = null, turn = 0, quiet = false; const T = () => (calm.matches ? 1 : page.classList.contains('small') ? 320 : 460), E = 'cubic-bezier(.23,1,.32,1)';
// место вещи на борде относительно её места на странице. Меряем без сдвига от пальца и без анимации, иначе она улетит мимо
function fly(c, i, out) {
  const now = getComputedStyle(c).transform; c.getAnimations().forEach(a => a.cancel()); c.style.transform = 'none'; const a = i.b.getBoundingClientRect(), b = c.getBoundingClientRect(), far = `translate(${a.left + a.width / 2 - b.left - b.width / 2}px,${a.top + a.height / 2 - b.top - b.height / 2}px) rotate(${i.b.style.getPropertyValue('--r')}) scale(${i.b.offsetWidth * scale() / b.width})`; c.style.transform = '';
  return c.animate(out ? [{ transform: now }, { transform: far }] : [{ transform: far }, { transform: 'none' }], { duration: out ? (calm.matches ? 1 : 300) : T(), easing: E, fill: 'both' });
}
const outer = () => [back, sheet, hero.firstElementChild, tools, thumbs], calmEase = 'cubic-bezier(.32,.72,0,1)';
function rise(name, small) {
  const was = page.hidden, top = was ? 0 : sheet.getBoundingClientRect().top, grew = !was && page.classList.contains('small') && !small; page.hidden = false; page.classList.toggle('small', !!small); page.scrollTop = 0; page.setAttribute('aria-label', name); document.querySelectorAll('header,footer,#board').forEach(e => { e.inert = true; });
  if (grew) { back.animate([{ transform: 'translateY(100vh)' }, { transform: 'none' }], { duration: T(), easing: E }); sheet.animate([{ transform: `translateY(${top - sheet.getBoundingClientRect().top}px)` }, { transform: 'none' }], { duration: T(), easing: E }); return; }
  if (!was) return; history.pushState({ page: 1 }, ''); back.animate(small ? [{ opacity: 0 }, { opacity: 1 }] : [{ transform: 'translateY(100vh)' }, { transform: 'none' }], { duration: T(), easing: E }); sheet.animate([{ transform: `translateY(${small ? 'calc(100% + 48px)' : '100vh'})` }, { transform: 'none' }], { duration: T(), easing: E });
  if (!small) sheet.querySelector(getComputedStyle($('.x')).display === 'none' ? '.grab' : '.x').focus({ preventScroll: true });
}
function bare() { hero.className = 'hero'; tools.hidden = thumbs.hidden = true; tools.replaceChildren(); thumbs.replaceChildren(); }
function look(i) {
  const w = i.w, c = copy(i.c); cur = i; turn++; bare(); hero.replaceChildren(c); const D = el('dl'), row = (a, b) => { if (b) D.append(el('div', {}, el('dt', { textContent: a }), el('dd', { textContent: b }))); }; row('Кто хочет', w.who); row('Магазин', w.shop);
  const end = el('div', { className: 'end' }); if (/^https?:/.test(w.url)) end.append(el('a', { className: 'btn main', href: w.url, target: '_blank', rel: 'noopener noreferrer' }, 'Открыть в магазине', icon('out')));
  if (w.mine) {
    const b = el('button', { type: 'button', className: 'btn warn', textContent: 'Убрать с борда' }); let sure = 0; const calmDown = () => { sure = 0; b.className = 'btn warn'; b.textContent = 'Убрать с борда'; };
    b.addEventListener('click', async () => { if (sure === 2) return; if (!sure) { sure = 1; b.className = 'btn sure'; b.textContent = 'Да, убрать'; setTimeout(() => { if (sure === 1) calmDown(); }, 4000); return; } sure = 2; b.replaceChildren(...busy('Убираю…')); try { await api({ do: 'remove', id: w.id }); i.gone = true; if (cur === i) history.back(); else drop(i); } catch { calmDown(); b.textContent = 'Не получилось, попробуй ещё раз'; } }); end.append(b);
  }
  info.replaceChildren(...[w.price && el('p', { className: 'price', textContent: w.price }), el('h2', { textContent: w.title }), D.childNodes.length ? D : null, w.note && el('p', { className: 'text', textContent: w.note }), end].filter(Boolean)); rise(w.title); i.b.classList.add('away'); fly(c, i);
}
const drop = i => { i.b.remove(); items.delete(i.w.id); edges(); empty(); kick(); };
async function shut() {
  if (page.hidden) return; const i = cur, small = page.classList.contains('small'), c = small ? null : hero.querySelector('canvas'), my = ++turn, from = `translateY(${pull}px)`, far = { transform: small ? 'translateY(calc(100% + 48px))' : 'translateY(100vh)' }, o = { duration: calm.matches ? 1 : small ? 200 : 260, easing: pull ? calmEase : 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' }; cur = null; page.style.pointerEvents = 'none'; document.activeElement?.blur();
  const A = [sheet.animate([{ transform: from }, far], o), back.animate(small ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: from }, far], o)]; if (!small) { for (const e of [tools, thumbs]) A.push(e.animate([{ transform: from }, far], o)); const h = hero.firstElementChild; if (c && i && !i.gone && i.b.isConnected) { const f = fly(c, i, true); A.push(f); f.finished.then(() => { i.b.classList.remove('away'); c.style.visibility = 'hidden'; }, () => {}); } else if (h) A.push(h.animate([{ transform: from }, far], o)); }
  await Promise.all(A.map(a => a.finished.catch(() => {}))); page.style.pointerEvents = ''; pull = 0; if (my === turn) { page.hidden = true; hero.replaceChildren(); info.replaceChildren(); bare(); } A.forEach(a => a.cancel()); for (const e of outer()) if (e) e.style.transform = ''; document.querySelectorAll('header,footer,#board').forEach(e => { e.inert = false; }); if (i) { i.b.classList.remove('away'); if (i.gone) drop(i); else { quiet = true; i.b.focus({ preventScroll: true }); quiet = false; } } else $('#add').focus({ preventScroll: true });
}
addEventListener('popstate', shut); $('.x').addEventListener('click', () => history.back()); $('.grab').addEventListener('click', e => { if (!e.detail) history.back(); }); page.addEventListener('click', e => { if (page.classList.contains('small') && !page.hidden && !e.target.closest('.sheet') && e.target.isConnected) history.back(); });
// тянуть вниз: лист добавления за любое место, страницу вещи за наклейку и за ручку
let pull = 0; { let p = null, ate = false; const shift = d => { const small = page.classList.contains('small'); for (const e of small ? [sheet] : outer()) if (e) { if (e.tagName === 'CANVAS') e.getAnimations().forEach(a => a.cancel()); e.style.transform = d ? `translateY(${d}px)` : ''; } };
  page.addEventListener('pointerdown', e => { ate = false; if (e.button || p) return; const g = e.target.closest('.grab'), small = page.classList.contains('small'); if (!g && (e.target.closest('input,textarea') || !(small ? e.target.closest('.sheet') : e.target.closest('.hero')))) return; p = { id: e.pointerId, y: e.clientY, g, on: false, log: [[e.timeStamp, e.clientY]] }; });
  addEventListener('pointermove', e => { if (!p || e.pointerId !== p.id) return; const d = e.clientY - p.y; if (!p.on && Math.abs(d) <= 4) return; p.on = true; p.log.push([e.timeStamp, e.clientY]); pull = d > 0 ? d : page.classList.contains('small') ? -(1 - 1 / (-d * .55 / 32 + 1)) * 32 : 0; shift(pull); });
  const end = e => { if (!p || e.pointerId !== p.id) return; const q = p, L = q.log.filter(x => e.timeStamp - x[0] < 100), v = L.length > 1 ? (e.clientY - L[0][1]) / Math.max(1, e.timeStamp - L[0][0]) : 0; p = null; if (!q.on) { if (q.g && e.type === 'pointerup') history.back(); return; } ate = true; const d = pull; if (e.type === 'pointerup' && (d > Math.min(64, sheet.offsetHeight * .15) || (d > 0 && v > .11))) return history.back(); pull = 0; shift(0); if (d && !calm.matches) for (const x of page.classList.contains('small') ? [sheet] : outer()) if (x) x.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: 400, easing: calmEase }); };
  addEventListener('pointerup', end); addEventListener('pointercancel', end); page.addEventListener('click', e => { if (ate) { ate = false; e.preventDefault(); e.stopPropagation(); } }, true); }
// клавиатура телефона не закрывает лист
if (window.visualViewport) { const fit = () => page.style.setProperty('--kb', Math.max(0, Math.round(innerHeight - visualViewport.height - visualViewport.offsetTop)) + 'px'); visualViewport.addEventListener('resize', fit); visualViewport.addEventListener('scroll', fit); }

// ---- новая вещь
const MODES = ['auto', 'net', 'keep'];
function start() {
  cur = null; turn++; bare(); hero.replaceChildren(); const inp = el('input', { type: 'url', inputMode: 'url', autocomplete: 'off', placeholder: 'https://', enterKeyHint: 'go' }), say = el('p', { className: 'say', id: 'bad' }), ok = el('button', { className: 'btn main', textContent: 'Найти', disabled: true }), own = file('Загрузить фото', b => edit({ blob: b })); say.setAttribute('role', 'alert'); inp.setAttribute('aria-describedby', 'bad');
  const f = el('form', { className: 'start', noValidate: true }, el('h2', { textContent: 'Добавить вещь' }), el('label', { className: 'ask' }, el('span', { textContent: 'Ссылка из магазина' }), inp), say, el('div', { className: 'end' }, ok, own));
  const go = () => { if (inp.disabled) return; const m = inp.value.match(/https?:\/\/\S+/i), s = m ? m[0] : /^[^\s/]+\.[a-zа-я]{2,}(\/\S*)?$/i.test(inp.value.trim()) ? 'https://' + inp.value.trim() : ''; if (!s) { say.textContent = 'Тут нет ссылки. Скопируй её в магазине целиком'; inp.classList.add('bad'); inp.focus(); return; } inp.disabled = ok.disabled = true; ok.replaceChildren(...busy('Ищу…')); find(s); };
  f.addEventListener('submit', e => { e.preventDefault(); go(); }); inp.addEventListener('input', () => { ok.disabled = !inp.value.trim(); say.textContent = ''; inp.classList.remove('bad'); }); inp.addEventListener('paste', () => setTimeout(() => { if (/https?:\/\/\S+\.\S+/i.test(inp.value)) go(); })); info.replaceChildren(f); rise('Добавить вещь', true); inp.focus({ preventScroll: true });
}
function file(text, on, cls = 'btn') { const i = el('input', { type: 'file', accept: 'image/*' }); i.setAttribute('aria-label', text); i.addEventListener('change', () => { if (i.files[0]) on(i.files[0]); i.value = ''; }); return el('label', { className: cls }, icon('photo'), text, i); }
async function find(url) {
  const my = ++turn; document.activeElement?.blur(); let g;
  try { g = await api({ do: 'look', url }); } catch { g = { url, images: [], fail: true }; try { g.shop = new URL(url).hostname.replace(/^www\./, ''); } catch { /* кривая ссылка */ } } if (my === turn) edit(g);
}
function edit(g) {
  const my = ++turn; let img = null, art = null, mode = 0, job = 0; const pics = g.images || [], say = el('p', { className: 'say tell' }), word = el('span', { textContent: 'Вырезать по-другому' }), how = el('button', { type: 'button', className: 'btn pill', hidden: true }, icon('cut'), word), ok = el('button', { className: 'btn main', textContent: 'Положить на борд', disabled: true }); say.setAttribute('role', 'status'); bare(); thumbs.hidden = pics.length < 2; hero.className = pics.length > 1 ? 'hero tools many' : 'hero tools';
  const field = (name, o, tag = 'input') => { const i = el(tag, { autocomplete: 'off', ...o }); return [i, el('label', { className: 'ask' }, el('span', { textContent: name }), i)]; }, [title, a] = field('Название', { value: g.title || '', maxLength: 160, className: 'short' }, 'textarea'), [price, b] = field('Цена', { value: g.price || '', maxLength: 40, placeholder: '120 €' }), [who, c] = field('Кто хочет', { value: box.get('wish-who'), maxLength: 40, placeholder: 'Имя' }), [text, d] = field('О вещи', { value: g.note || '', maxLength: 600, placeholder: 'Размер, цвет, что важно' }, 'textarea');
  const mine = file('Своё фото', b => own(b), 'btn pill'), none = () => { mine.hidden = true; art = null; ok.disabled = true; how.hidden = true; hero.replaceChildren(file('Загрузить фото или скриншот', own)); }, wait = s => { mine.hidden = false; art = null; ok.disabled = true; how.disabled = true; hero.replaceChildren(el('p', { className: 'wait' }, ...busy(s))); };
  const make = async () => { const n = ++job; wait('Вырезаю…'); try { const r = await sticker(img, MODES[mode]); if (n !== job || my !== turn) return; art = r.canvas; hero.replaceChildren(art); ok.disabled = false; how.hidden = false; how.disabled = false; mode = Math.max(mode, r.how === 'keep' ? 2 : r.how === 'net' ? 1 : 0); word.textContent = mode === 1 ? 'Оставить фото целиком' : mode === 2 ? 'Вырезать вещь' : 'Вырезать по-другому'; if (!calm.matches) art.animate([{ transform: 'scale(.8)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,1.3,.4,1)' }); } catch { if (n === job && my === turn) { say.textContent = 'Это фото не открылось. Попробуй другое'; none(); } } };
  const own = async blob => { const n = ++job; say.textContent = ''; wait('Открываю фото…'); [...thumbs.children].forEach(t => t.setAttribute('aria-pressed', false)); try { const i = await open(blob); if (n !== job || my !== turn) return; img = i; mode = 0; make(); } catch { if (n === job && my === turn) { say.textContent = 'Это фото не открылось. Попробуй другое'; none(); } } };
  const pick = async (k, auto) => { const n = ++job; wait('Беру картинку…'); [...thumbs.children].forEach((t, j) => t.setAttribute('aria-pressed', j === k)); try { const i = await open(await api({ do: 'img', url: pics[k], from: g.url })); if (n !== job || my !== turn) return; img = i; mode = 0; make(); } catch { if (n !== job || my !== turn) return; if (auto && k + 1 < pics.length) return pick(k + 1, true); say.textContent = 'Картинка из магазина не открылась. Загрузи фото или скриншот'; none(); } };
  pics.forEach((u, k) => { const t = el('button', { type: 'button' }, el('img', { src: u, alt: '', referrerPolicy: 'no-referrer', onerror: () => t.remove() })); t.setAttribute('aria-label', 'Картинка ' + (k + 1)); t.addEventListener('click', () => pick(k)); thumbs.append(t); });
  how.addEventListener('click', () => { mode = (mode + 1) % 3; make(); }); tools.replaceChildren(how, mine); tools.hidden = false;
  const f = el('form', { noValidate: true }, say, a, el('div', { className: 'two' }, b, c), d, el('div', { className: 'end', style: 'padding-top:4px' }, ok));
  f.addEventListener('submit', async e => {
    e.preventDefault(); if (!art || ok.disabled) return; if (!title.value.trim()) { say.textContent = 'Впиши название'; title.classList.add('bad'); title.focus(); return; } ok.disabled = true; ok.replaceChildren(...busy('Кладу на борд…')); box.set('wish-who', who.value.trim()); const pic = art;
    try { const w = await api({ do: 'add', url: g.url || '', shop: g.shop || '', title: title.value, price: price.value, who: who.value, note: text.value }, await pack(pic)); const i = put(w, copy(pic)); edges(); empty(); V.x = i.at[0]; V.y = i.at[1]; V.vx = V.vy = 0; to = null; draw(); if (my === turn && !page.hidden) { cur = i; i.b.classList.add('away'); history.back(); } }
    catch (x) { ok.disabled = false; ok.textContent = 'Положить на борд'; say.textContent = x.code === 'full' ? 'Борд полный, больше 300 вещей не влезет' : 'Не получилось положить. Проверь интернет и попробуй ещё раз'; say.scrollIntoView({ block: 'center' }); }
  });
  title.addEventListener('input', () => title.classList.remove('bad')); info.replaceChildren(f); rise('Новая вещь');
  if (g.blob) own(g.blob); else if (pics.length) pick(0, true); else { say.textContent = g.fail ? 'Магазин не пустил за картинкой. Загрузи фото или скриншот, остальное впиши вручную' : 'По ссылке нет картинки. Загрузи фото или скриншот'; none(); }
}
$('#add').addEventListener('click', start); addEventListener('hashchange', () => location.reload()); document.addEventListener('visibilitychange', () => { if (!document.hidden && page.hidden) load(); });
if (history.state?.page) history.replaceState(null, ''); note.textContent = 'Загружаю'; draw(); load();
