import * as pdfjs from './lib/pdf.min.mjs';
import { t, lang } from './i18n.js';
import { CM, SHAPES, drawObject, drawPaper, drawInstrument, hit, inside, edgeAt, project, toLocal, toPage, whenImage, loadImage } from './draw.js';

const asset = p => new URL(p, location.href).href;
pdfjs.GlobalWorkerOptions.workerSrc = asset('lib/pdf.worker.min.mjs');
const $ = s => document.querySelector(s);
const [cPage, cHl, cInk, cTool, cVeil] = ['#cPage', '#cHl', '#cInk', '#cTool', '#cVeil'].map(s => $(s));
document.documentElement.lang = lang;
document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
document.querySelectorAll('[data-t]').forEach(e => { e.textContent = t(e.dataset.t); });

const PEN = ['#111111', '#5f6773', '#ffffff', '#0057d9', '#00a6e0', '#04123a', '#d6204f', '#ff3b30', '#ff5c93', '#0f8a43', '#35c759', '#00857a',
  '#ff8a00', '#ffcc00', '#8b5a2b', '#8b2fd6', '#4b3dff', '#c2189b'];
const HL = ['#ffe600', '#b8ff3d', '#5cff9d', '#4de8ff', '#7ab8ff', '#c79bff', '#ff8ad8', '#ff9a8a', '#ffb347', '#d0d6df'];
const WIDTHS = [1.2, 2.5, 5];
const S = {
  doc: null, bytes: null, key: '', name: 'cours', pages: [], objs: {}, hist: {}, n: 0,
  tool: 'pen', color: '#0057d9', hlColor: '#ffe600', width: 1, hidden: false, finger: false,
  view: { s: 1, x: 0, y: 0 }, live: null, instr: {}, compass: null, zoomBox: null,
  curtain: null, spot: null, laser: [], timer: null, proj: null
};
const dirty = { page: true, ink: true, tool: true, veil: true };
const redraw = (...k) => { (k.length ? k : Object.keys(dirty)).forEach(x => { dirty[x] = true; }); };
whenImage(() => redraw('ink'));
const page = () => S.pages[S.n];
const objects = () => S.objs[page().id] || [];
const say = k => { $('#msg').textContent = t(k); $('#msg').hidden = false; setTimeout(() => { $('#msg').hidden = true; }, 4000); };

// ---------- stockage local ----------
const db = new Promise((ok, ko) => {
  const r = indexedDB.open('orbacours', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('docs');
  r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
});
const store = async (mode, f) => {
  const d = await db;
  return new Promise((ok, ko) => { const r = f(d.transaction('docs', mode).objectStore('docs')); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); });
};
let saveTimer = 0;
function save() {
  clearTimeout(saveTimer);
  const key = S.key;
  saveTimer = setTimeout(() => store('readwrite', o => o.put({ pages: S.pages, objs: S.objs }, key)), 400);
}

// ---------- ouverture ----------
async function openPdf(bytes, name) {
  try {
    const doc = await pdfjs.getDocument({
      data: bytes.slice(), cMapUrl: asset('lib/cmaps/'), cMapPacked: true,
      standardFontDataUrl: asset('lib/standard_fonts/'), wasmUrl: asset('lib/wasm/')
    }).promise;
    const pages = [];
    for (let i = 1; i <= doc.numPages; i++) {
      const v = (await doc.getPage(i)).getViewport({ scale: 1 });
      pages.push({ id: 'p' + i, num: i, w: v.width, h: v.height });
    }
    S.doc = doc; S.bytes = bytes; S.name = name.replace(/\.pdf$/i, ''); S.key = doc.fingerprints[0];
    const saved = await store('readonly', o => o.get(S.key));
    S.pages = saved ? saved.pages : pages;
    S.objs = saved ? saved.objs : {};
    S.hist = {};
    $('#home').hidden = true;
    go(0);
  } catch (e) { console.error(e); say('failOpen'); }
}
const openFile = async f => f && openPdf(new Uint8Array(await f.arrayBuffer()), f.name);
$('#open').onclick = () => $('#file').click();
$('#file').onchange = e => openFile(e.target.files[0]);
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => {
  e.preventDefault();
  const f = e.dataTransfer.files[0];
  if (f?.type.startsWith('image/')) addImage(f); else openFile(f);
});

// ---------- vue et pages ----------
function fit() {
  if (!S.doc) return;
  const p = page(), side = document.body.dataset.side, bar = $('#bar').getBoundingClientRect();
  const left = side === 'left' ? bar.width + 12 : 8, right = side === 'right' ? bar.width + 12 : 8, bottom = side === 'bottom' ? bar.height + 12 : 8;
  const W = innerWidth - left - right, H = innerHeight - 8 - bottom;
  const s = Math.min(W / p.w, H / p.h);
  S.view = { s, x: left + (W - p.w * s) / 2, y: 8 + (H - p.h * s) / 2 };
  redraw();
}
function go(n) {
  if (!S.doc) return;
  S.n = Math.max(0, Math.min(S.pages.length - 1, n));
  S.live = S.compass = S.curtain = null; S.laser = [];
  $('#count').textContent = `${S.n + 1}/${S.pages.length}`;
  bitmap = null; fit();
}
function addPage(kind) {
  if (!S.doc) return;
  S.pages.splice(S.n + 1, 0, { id: 'b' + Date.now(), blank: kind, w: 842, h: 595 });
  go(S.n + 1); save();
}
function zoomAt(x, y, k) {
  const v = S.view, s = Math.max(.2, Math.min(12, v.s * k)), r = s / v.s;
  S.view = { s, x: x - (x - v.x) * r, y: y - (y - v.y) * r };
  redraw();
}

let bitmap = null, rendering = false;
async function renderBitmap() {
  const p = page();
  if (p.blank || rendering) return;
  const scale = Math.min(S.view.s * devicePixelRatio, 4096 / Math.max(p.w, p.h));
  if (bitmap && bitmap.id === p.id && Math.abs(bitmap.scale / scale - 1) < .15) return;
  rendering = true;
  try {
    const pg = await S.doc.getPage(p.num), viewport = pg.getViewport({ scale });
    const canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    // intent print : PDF.js n'attend pas requestAnimationFrame, arrete quand la fenetre est recouverte.
    await pg.render({ canvas, viewport, intent: 'print' }).promise;
    bitmap = { id: p.id, scale, canvas };
  } finally { rendering = false; }
  redraw('page');
}

// ---------- historique ----------
function commit(next) {
  const id = page().id, h = S.hist[id] ||= { u: [], r: [] };
  h.u.push(objects()); if (h.u.length > 100) h.u.shift();
  h.r = []; S.objs[id] = next; redraw('ink'); save();
}
function step(from, to) {
  if (!S.doc) return;
  const id = page().id, h = S.hist[id];
  if (!h?.[from].length) return;
  h[to].push(objects()); S.objs[id] = h[from].pop(); redraw('ink'); save();
}

// ---------- images ----------
async function addImage(file) {
  if (!S.doc || !file) return;
  const src = await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(file); });
  await loadImage(src);
  const bmp = await createImageBitmap(file), p = page();
  const k = Math.min(1, p.w * .6 / bmp.width, p.h * .6 / bmp.height);
  commit([...objects(), { t: 'img', src, x: (p.w - bmp.width * k) / 2, y: (p.h - bmp.height * k) / 2, w: bmp.width * k, h: bmp.height * k }]);
  setTool('hand');
}
$('#pic').onchange = e => { addImage(e.target.files[0]); e.target.value = ''; };
addEventListener('paste', e => addImage([...e.clipboardData.files].find(f => f.type.startsWith('image/'))));

// ---------- pointeur ----------
const pointers = new Map();
let gesture = null, penDown = false;
const at = e => [(e.clientX - S.view.x) / S.view.s, (e.clientY - S.view.y) / S.view.s];
const tol = () => 14 / S.view.s;
const pressure = e => e.pointerType === 'pen' ? e.pressure || .5 : .5;

function instrumentAt(x, y, drawing) {
  for (const kind of Object.keys(S.instr).reverse()) {
    const i = S.instr[kind], [lx, ly] = toLocal(i, x, y), [rx, ry] = SHAPES[kind].rot;
    if (Math.hypot(lx - rx, ly - ry) <= 14 + 4 / S.view.s) return { kind, i, mode: 'rotate' };
    const edge = drawing && edgeAt(kind, lx, ly, tol());
    if (edge) return { kind, i, mode: 'edge', edge };
    if (inside(kind, lx, ly)) return { kind, i, mode: 'move', dx: x - i.x, dy: y - i.y };
  }
  return null;
}

cVeil.addEventListener('pointerdown', e => {
  if (!S.doc) return;
  $('#menu').hidden = true;
  if (e.pointerType === 'pen') { penDown = true; if (gesture?.mode === 'pan') gesture = null; }
  const touch = e.pointerType === 'touch';
  if (touch && penDown) return; // paume
  cVeil.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (touch && pointers.size === 2) { gesture = { mode: 'pinch' }; S.live = null; redraw('ink', 'tool'); return; }
  const [x, y] = at(e);

  if (S.curtain !== null && Math.abs(e.clientY - S.curtain) < 40) { gesture = { mode: 'curtain', id: e.pointerId }; return; }
  if (touch && !S.finger) { gesture = { mode: 'pan', id: e.pointerId, x0: e.clientX, t0: Date.now(), y0: e.clientY }; return; }

  const erasing = S.tool === 'erase' || (e.pointerType === 'pen' && (e.buttons & 34));
  const drawing = !erasing && ['pen', 'hl', 'line', 'arrow'].includes(S.tool);
  const ins = instrumentAt(x, y, drawing);
  if (ins && ins.mode !== 'edge') { gesture = { ...ins, id: e.pointerId }; return; }
  if (erasing) { gesture = { mode: 'erase', id: e.pointerId, before: objects() }; erase(x, y); return; }
  if (S.tool === 'laser') { gesture = { mode: 'laser', id: e.pointerId }; S.laser.push([x, y, Date.now(), 1]); return; }
  if (S.tool === 'zoom') { gesture = { mode: 'zoom', id: e.pointerId }; S.zoomBox = [[x, y], [x, y]]; return; }
  if (S.tool === 'hand') {
    const img = [...objects()].reverse().find(o => o.t === 'img' && hit(o, x, y, 0));
    gesture = img
      ? { mode: Math.hypot(x - img.x - img.w, y - img.y - img.h) < 2 * tol() ? 'resize' : 'drag', id: e.pointerId, img, now: img, dx: x - img.x, dy: y - img.y, before: objects() }
      : { mode: 'pan', id: e.pointerId };
    return;
  }
  if (S.tool === 'compass') {
    const c = S.compass, d = c && Math.hypot(x - c.x, y - c.y);
    if (c && Math.abs(d - c.r) < 2 * tol()) {
      const a = Math.atan2(y - c.y, x - c.x);
      gesture = { mode: 'arc', id: e.pointerId, last: a };
      S.live = { t: 'arc', x: c.x, y: c.y, r: c.r, a0: a, a1: a, c: S.color, w: WIDTHS[S.width] };
    } else { S.compass = { x, y, r: 0 }; gesture = { mode: 'radius', id: e.pointerId }; }
    redraw('tool');
    return;
  }
  const hl = S.tool === 'hl';
  const style = { t: S.tool, c: hl ? S.hlColor : S.color, w: hl ? WIDTHS[S.width] * 6 : WIDTHS[S.width] };
  let edge = null;
  if (ins) edge = ins;
  const snap = (px, py) => edge ? toPage(edge.i, ...project(edge.edge, ...toLocal(edge.i, px, py))) : [px, py];
  const start = [...snap(x, y), pressure(e)];
  S.live = { ...style, pts: S.tool === 'pen' || hl ? [start] : [start, start] };
  gesture = { mode: 'draw', id: e.pointerId, snap };
  redraw('ink');
});

function erase(x, y) {
  const left = objects().filter(o => !hit(o, x, y, tol() / 2));
  if (left.length !== objects().length) { S.objs[page().id] = left; redraw('ink'); }
}

cVeil.addEventListener('pointermove', e => {
  if (S.spot) { S.spot = [e.clientX, e.clientY]; redraw('veil'); }
  const prev = pointers.get(e.pointerId);
  if (!prev || !gesture) return;
  const now = [e.clientX, e.clientY];
  if (gesture.mode === 'pinch') {
    const other = [...pointers].find(([id]) => id !== e.pointerId)?.[1];
    pointers.set(e.pointerId, now);
    if (!other) return;
    const d0 = Math.hypot(prev[0] - other[0], prev[1] - other[1]), d1 = Math.hypot(now[0] - other[0], now[1] - other[1]);
    zoomAt((now[0] + other[0]) / 2, (now[1] + other[1]) / 2, d1 / (d0 || d1));
    S.view.x += (now[0] - prev[0]) / 2; S.view.y += (now[1] - prev[1]) / 2;
    return;
  }
  pointers.set(e.pointerId, now);
  if (gesture.id !== e.pointerId) return;
  const [x, y] = at(e), g = gesture;
  if (g.mode === 'pan') { S.view.x += now[0] - prev[0]; S.view.y += now[1] - prev[1]; redraw(); }
  else if (g.mode === 'curtain') { S.curtain = e.clientY; redraw('veil'); }
  else if (g.mode === 'move') { g.i.x = x - g.dx; g.i.y = y - g.dy; redraw('tool'); }
  else if (g.mode === 'rotate') {
    const [rx, ry] = SHAPES[g.kind].rot;
    const a = Math.atan2(y - g.i.y, x - g.i.x) - Math.atan2(ry, rx);
    g.i.a = Math.round(a * 360 / Math.PI) * Math.PI / 360;
    redraw('tool');
  }
  else if (g.mode === 'erase') erase(x, y);
  else if (g.mode === 'laser') S.laser.push([x, y, Date.now()]);
  else if (g.mode === 'zoom') { S.zoomBox[1] = [x, y]; redraw('tool'); }
  else if (g.mode === 'drag' || g.mode === 'resize') {
    const o = g.img;
    const next = g.mode === 'drag' ? { ...o, x: x - g.dx, y: y - g.dy } : { ...o, w: Math.max(20, x - o.x), h: Math.max(20, x - o.x) * o.h / o.w };
    S.objs[page().id] = objects().map(q => q === g.now ? next : q); g.now = next; redraw('ink');
  }
  else if (g.mode === 'radius') { S.compass.r = Math.hypot(x - S.compass.x, y - S.compass.y); redraw('tool'); }
  else if (g.mode === 'arc') {
    const a = Math.atan2(y - S.compass.y, x - S.compass.x);
    let d = a - g.last; d = Math.atan2(Math.sin(d), Math.cos(d));
    g.last = a; S.live.a1 = S.live.a0 + Math.max(-2 * Math.PI, Math.min(2 * Math.PI, S.live.a1 - S.live.a0 + d)); redraw('ink', 'tool');
  }
  else if (g.mode === 'draw' && S.live) {
    if (S.live.t === 'pen' || S.live.t === 'hl') {
      for (const c of e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e]) S.live.pts.push([...g.snap(...at(c)), pressure(c)]);
    } else S.live.pts[1] = [...g.snap(x, y), .5];
    redraw('ink');
  }
});

function up(e) {
  if (e.pointerType === 'pen') penDown = false;
  if (!pointers.delete(e.pointerId) || !gesture) return;
  const g = gesture;
  if (g.mode === 'pinch') { if (!pointers.size) gesture = null; return; }
  if (g.id !== e.pointerId) return;
  gesture = null;
  if (g.mode === 'pan' && g.t0 && Date.now() - g.t0 < 400 && Math.abs(e.clientX - g.x0) > 80 && Math.abs(e.clientY - g.y0) < 80 && page().w * S.view.s <= innerWidth) {
    go(S.n + (e.clientX < g.x0 ? 1 : -1)); return;
  }
  if ((g.mode === 'draw' || g.mode === 'arc') && S.live) {
    const o = S.live; S.live = null;
    if (o.t !== 'arc' || Math.abs(o.a1 - o.a0) > .02) commit([...objects(), o]); else redraw('ink');
  }
  if (g.mode === 'erase' || g.mode === 'drag' || g.mode === 'resize') {
    const after = objects();
    if (after !== g.before && (after.length !== g.before.length || after.some((o, i) => o !== g.before[i]))) { S.objs[page().id] = g.before; commit(after); }
  }
  if (g.mode === 'zoom') {
    const [[ax, ay], [bx, by]] = S.zoomBox; S.zoomBox = null;
    const w = Math.abs(bx - ax), h = Math.abs(by - ay);
    if (w > 10 && h > 10) {
      const s = Math.min(12, innerWidth / w, innerHeight / h) * .92;
      S.view = { s, x: innerWidth / 2 - (ax + bx) / 2 * s, y: innerHeight / 2 - (ay + by) / 2 * s };
      redraw();
    }
  }
}
cVeil.addEventListener('pointerup', up);
cVeil.addEventListener('pointercancel', up);
cVeil.addEventListener('contextmenu', e => e.preventDefault());
cVeil.addEventListener('wheel', e => {
  e.preventDefault();
  if (e.ctrlKey) zoomAt(e.clientX, e.clientY, Math.exp(-e.deltaY / 300));
  else { S.view.x -= e.deltaX; S.view.y -= e.deltaY; redraw(); }
}, { passive: false });

// ---------- affichage ----------
function prepare(cv) {
  const r = devicePixelRatio;
  if (cv.width !== Math.round(innerWidth * r) || cv.height !== Math.round(innerHeight * r)) {
    cv.width = Math.round(innerWidth * r); cv.height = Math.round(innerHeight * r);
  }
  const c = cv.getContext('2d');
  c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, cv.width, cv.height);
  c.setTransform(r * S.view.s, 0, 0, r * S.view.s, r * S.view.x, r * S.view.y);
  return c;
}

// Rideau et projecteur, en pixels ecran ; opaques pour les eleves.
function veil(c, alpha) {
  c.fillStyle = `rgba(3,9,30,${alpha})`;
  if (S.curtain !== null) {
    c.fillRect(0, S.curtain, innerWidth, innerHeight);
    c.fillStyle = '#00E5FF'; c.fillRect(0, S.curtain - 3, innerWidth, 6); c.fillRect(innerWidth / 2 - 40, S.curtain - 10, 80, 20);
  }
  if (S.spot) { c.beginPath(); c.rect(0, 0, innerWidth, innerHeight); c.moveTo(S.spot[0] + 140, S.spot[1]); c.arc(S.spot[0], S.spot[1], 140, 0, 2 * Math.PI); c.fill('evenodd'); }
}

let lastSecond = -1;
function frame() {
  requestAnimationFrame(frame);
  draw();
}
function draw() {
  if (!S.doc) return;
  if (S.laser.length) { S.laser = S.laser.filter(p => Date.now() - p[2] < 900); dirty.tool = true; }
  if (S.timer) { const left = Math.max(0, Math.ceil((S.timer - Date.now()) / 1000)); if (left !== lastSecond) { lastSecond = left; dirty.tool = true; } }
  const changed = dirty.page || dirty.ink || dirty.tool || dirty.veil;
  const p = page();
  if (dirty.page) {
    dirty.page = false;
    const c = prepare(cPage);
    c.fillStyle = '#fff'; c.fillRect(0, 0, p.w, p.h);
    if (p.blank) drawPaper(c, p.blank, p.w, p.h);
    else {
      if (bitmap?.id === p.id) c.drawImage(bitmap.canvas, 0, 0, p.w, p.h);
      renderBitmap();
    }
  }
  if (dirty.ink) {
    dirty.ink = false;
    const hl = prepare(cHl), ink = prepare(cInk);
    if (!S.hidden) for (const o of S.live ? [...objects(), S.live] : objects()) drawObject(o.t === 'hl' ? hl : ink, o);
    if (S.tool === 'hand') for (const o of objects()) if (o.t === 'img') { ink.fillStyle = '#00E5FF'; ink.beginPath(); ink.arc(o.x + o.w, o.y + o.h, 8 / S.view.s, 0, 7); ink.fill(); }
  }
  if (dirty.tool) {
    dirty.tool = false;
    const c = prepare(cTool);
    for (const [kind, i] of Object.entries(S.instr)) drawInstrument(c, kind, i);
    if (S.compass && S.tool === 'compass') {
      const k = S.compass;
      c.strokeStyle = '#4B3DFF'; c.lineWidth = 1 / S.view.s; c.setLineDash([6 / S.view.s, 6 / S.view.s]);
      c.beginPath(); c.arc(k.x, k.y, k.r, 0, 7); c.stroke(); c.setLineDash([]);
      c.beginPath(); c.moveTo(k.x - 8, k.y); c.lineTo(k.x + 8, k.y); c.moveTo(k.x, k.y - 8); c.lineTo(k.x, k.y + 8); c.stroke();
      c.fillStyle = '#4B3DFF'; c.font = `${14 / S.view.s}px sans-serif`; c.fillText((k.r / CM).toFixed(1) + ' cm', k.x + 8, k.y - 8);
    }
    if (S.zoomBox) { const [a, b] = S.zoomBox; c.strokeStyle = '#0078FF'; c.lineWidth = 2 / S.view.s; c.strokeRect(a[0], a[1], b[0] - a[0], b[1] - a[1]); }
    c.fillStyle = '#FF5C93';
    for (const [x, y, time] of S.laser) { c.globalAlpha = Math.max(0, 1 - (Date.now() - time) / 900); c.beginPath(); c.arc(x, y, 7 / S.view.s, 0, 7); c.fill(); }
    c.globalAlpha = 1;
    if (S.timer) {
      const left = Math.max(0, lastSecond), r = devicePixelRatio;
      c.setTransform(r, 0, 0, r, 0, 0);
      c.fillStyle = left ? 'rgba(5,12,38,.92)' : '#FF5C93'; c.beginPath(); c.roundRect(innerWidth - 190, 12, 120, 52, 16); c.fill();
      c.fillStyle = '#fff'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center';
      c.fillText(`${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`, innerWidth - 130, 49); c.textAlign = 'start';
    }
  }
  if (dirty.veil) {
    dirty.veil = false;
    const c = prepare(cVeil), r = devicePixelRatio;
    c.setTransform(r, 0, 0, r, 0, 0); veil(c, .6);
  }
  if (changed || S.projDirty) project2();
}

// Vue eleves : la fenetre du professeur recopie ses calques, sans barre d'outils.
function project2() {
  const w = S.proj;
  S.projDirty = false;
  if (!w || w.closed) return;
  const cv = w.document.getElementById('c');
  if (!cv) { S.projDirty = true; return; }
  const W = Math.round(w.innerWidth * w.devicePixelRatio), H = Math.round(w.innerHeight * w.devicePixelRatio);
  if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; }
  const c = cv.getContext('2d'), k = Math.min(W / cPage.width, H / cPage.height);
  c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
  c.setTransform(k, 0, 0, k, (W - cPage.width * k) / 2, (H - cPage.height * k) / 2);
  c.beginPath(); c.rect(0, 0, cPage.width, cPage.height); c.clip();
  c.drawImage(cPage, 0, 0);
  c.globalCompositeOperation = 'multiply'; c.drawImage(cHl, 0, 0);
  c.globalCompositeOperation = 'source-over'; c.drawImage(cInk, 0, 0); c.drawImage(cTool, 0, 0);
  c.scale(devicePixelRatio, devicePixelRatio); veil(c, 1);
}
function openProjection() {
  S.proj = window.open('projection.html', 'orbaprojection', 'popup,width=960,height=600');
  if (!S.proj) return say('popup');
  S.projDirty = true;
}
// Secours : requestAnimationFrame s'arrete quand la fenetre du professeur est recouverte (Edge).
setInterval(() => { if (S.proj && !S.proj.closed) { if (document.hidden) draw(); project2(); } }, 500);

// ---------- export ----------
function layer(p, list, scale, paper) {
  const cv = document.createElement('canvas');
  cv.width = Math.round(p.w * scale); cv.height = Math.round(p.h * scale);
  const c = cv.getContext('2d'); c.scale(scale, scale);
  if (paper) drawPaper(c, p.blank, p.w, p.h);
  list.forEach(o => drawObject(c, o));
  return cv.toDataURL('image/png');
}
async function exportBytes() {
  const { PDFDocument, BlendMode, degrees } = window.PDFLib;
  const pdf = await PDFDocument.load(S.bytes);
  for (let i = 0; i < S.pages.length; i++) {
    const p = S.pages[i], list = S.objs[p.id] || [];
    await Promise.all(list.filter(o => o.t === 'img').map(o => loadImage(o.src)));
    const marks = list.filter(o => o.t === 'hl'), ink = list.filter(o => o.t !== 'hl');
    const target = p.blank ? pdf.insertPage(i, [p.w, p.h]) : pdf.getPage(i);
    const box = target.getCropBox(), rot = ((target.getRotation().angle % 360) + 360) % 360;
    const turned = rot === 90 || rot === 270;
    const place = {
      x: box.x + (rot === 90 || rot === 180 ? box.width : 0), y: box.y + (rot === 180 || rot === 270 ? box.height : 0),
      width: turned ? box.height : box.width, height: turned ? box.width : box.height, rotate: degrees(rot)
    };
    const stamp = async (url, extra) => target.drawImage(await pdf.embedPng(url), { ...place, ...extra });
    if (p.blank) await stamp(layer(p, [], 3, true));
    if (marks.length) await stamp(layer(p, marks, 2), { blendMode: BlendMode.Multiply });
    if (ink.length) await stamp(layer(p, ink, 3));
  }
  return pdf.save();
}
async function exportPdf() {
  if (!S.doc) return;
  try {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([await exportBytes()], { type: 'application/pdf' }));
    a.download = S.name + '-annote.pdf'; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
  } catch (e) { console.error(e); say('failExport'); }
}

// ---------- barre d'outils ----------
const I = {
  open: 'M3 7h6l2 2h10v10H3z', export: 'M12 3v12M7 10l5 5 5-5M4 20h16', prev: 'M15 5l-7 7 7 7', next: 'M9 5l7 7-7 7', add: 'M6 3h9l4 4v14H6zM12 10v7M9 13.5h6',
  pen: 'M4 20l1-5L16 4l4 4L9 19zM14 6l4 4', hl: 'M4 21h16M8 15l8-11 4 3-8 11H8z', erase: 'M4 16l9-11 7 6-7 9H8zM8 11l7 6M13 20h8', line: 'M5 19L19 5', arrow: 'M5 19L19 5M9 5h10v10',
  rect: 'M4 6h16v12H4z', ellipse: 'M12 6c12 0 12 12 0 12S0 6 12 6z', laser: 'M12 9a3 3 0 100 6 3 3 0 100-6M12 2v3M12 19v3M2 12h3M19 12h3', hand: 'M12 3v18M3 12h18M12 3l-3 3M12 3l3 3M12 21l-3-3M12 21l3-3M3 12l3-3M3 12l3 3M21 12l-3-3M21 12l-3 3',
  undo: 'M9 7L4 12l5 5M4 12h11a5 5 0 010 10', redo: 'M15 7l5 5-5 5M20 12H9a5 5 0 000 10', hide: 'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 100 6 3 3 0 100-6M4 4l16 16',
  curtain: 'M3 3h18M5 3v12h14V3M12 15v6', spot: 'M12 3l8 18H4zM9 14h6', zoom: 'M10 4a6 6 0 100 12 6 6 0 100-12M15 15l6 6M10 7v6M7 10h6', fit: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5',
  ruler: 'M2 9h20v7H2zM6 9v3M10 9v3M14 9v3M18 9v3', square: 'M4 4v16h16zM8 13v3h3', prot: 'M3 17a9 9 0 0118 0zM12 17v-5', compass: 'M12 4L6 20M12 4l6 16M9 13h6M12 2v2',
  image: 'M3 5h18v14H3zM3 16l5-5 5 5 3-3 5 5M16 9h.1', timer: 'M12 6a8 8 0 100 16 8 8 0 100-16M12 10v4l3 2M9 2h6', proj: 'M2 4h20v12H2zM12 16v5M7 21h10',
  finger: 'M9 12V4a2 2 0 014 0v7l6 2v4l-2 5h-7l-5-8 2-2z', side: 'M3 4h18v16H3zM8 4v16', full: 'M3 8V3h5M16 3h5v5M21 16v5h-5M8 21H3v-5M9 9h6v6H9z'
};
const bar = $('#bar');
function button(id, action, label = t(id)) {
  const b = document.createElement('button');
  b.id = 'b-' + id; b.title = label; b.setAttribute('aria-label', label);
  b.innerHTML = I[id] ? `<svg viewBox="0 0 24 24"><path d="${I[id]}"/></svg>` : '';
  b.onclick = action; bar.append(b); return b;
}
function menu(entries) {
  const m = $('#menu');
  m.replaceChildren(...entries.map(([label, f]) => {
    const b = document.createElement('button'); b.textContent = label;
    b.onclick = () => { m.hidden = true; f(); }; return b;
  }));
  m.className = ''; m.hidden = false;
}
function mark() {
  document.querySelectorAll('#bar button').forEach(b => b.classList.remove('on'));
  const on = [S.tool, S.hidden && 'hide', S.finger && 'finger', S.curtain !== null && 'curtain', S.spot && 'spot', ...Object.keys(S.instr)];
  on.filter(Boolean).forEach(id => $('#b-' + id)?.classList.add('on'));
  $('#b-color i').style.background = S.tool === 'hl' ? S.hlColor : S.color;
  $('#b-width i').style.transform = `scale(${[.35, .65, 1][S.width]})`;
}
function setTool(k) { S.tool = k; S.live = null; mark(); redraw('ink', 'tool'); }
function toggleInstrument(kind) {
  if (!S.doc) return;
  if (S.instr[kind]) delete S.instr[kind];
  else {
    const [x, y] = [(innerWidth / 2 - S.view.x) / S.view.s, (innerHeight / 2 - S.view.y) / S.view.s];
    S.instr[kind] = { x: kind === 'ruler' ? x - 10 * CM : kind === 'square' ? x - 6 * CM : x, y, a: 0 };
    if (S.tool !== 'pen' && S.tool !== 'hl') S.tool = 'pen';
  }
  mark(); redraw('tool');
}
const toggle = f => () => { f(); mark(); redraw(); };

button('open', () => $('#file').click());
button('export', exportPdf);
button('prev', () => go(S.n - 1));
const count = document.createElement('div'); count.id = 'count'; count.textContent = '–'; bar.append(count);
button('next', () => go(S.n + 1));
button('add', () => menu(['plain', 'seyes', 'grid', 'mm', 'axes'].map(k => [t(k), () => addPage(k)])));
for (const k of ['pen', 'hl', 'erase', 'line', 'arrow', 'rect', 'ellipse', 'compass', 'laser', 'hand']) button(k, () => setTool(k));
// Palette : couleurs du stylo ou du surligneur selon l'outil, plus une couleur libre.
function palette() {
  const m = $('#menu'), hl = S.tool === 'hl', key = hl ? 'hlColor' : 'color';
  const pick = v => { S[key] = v; mark(); };
  const swatches = (hl ? HL : PEN).map(v => {
    const b = document.createElement('button');
    b.className = 'swatch' + (S[key] === v ? ' on' : ''); b.title = v; b.style.background = v;
    b.onclick = () => { m.hidden = true; pick(v); }; return b;
  });
  const free = document.createElement('input');
  free.type = 'color'; free.value = S[key]; free.title = t('custom'); free.setAttribute('aria-label', t('custom'));
  free.oninput = () => pick(free.value);
  free.onchange = () => { m.hidden = true; };
  m.className = 'swatches'; m.replaceChildren(...swatches, free); m.hidden = false;
}
const color = button('color', () => { if ($('#menu').hidden) palette(); else $('#menu').hidden = true; });
color.classList.add('dot'); color.innerHTML = '<i></i>';
const width = button('width', () => { S.width = (S.width + 1) % 3; mark(); });
width.classList.add('dot'); width.innerHTML = '<i style="background:#fff"></i>';
button('undo', () => step('u', 'r'));
button('redo', () => step('r', 'u'));
button('hide', toggle(() => { S.hidden = !S.hidden; }));
button('curtain', toggle(() => { S.curtain = S.curtain === null ? innerHeight * .25 : null; }));
button('spot', toggle(() => { S.spot = S.spot ? null : [innerWidth / 2, innerHeight / 2]; }));
button('zoom', () => setTool('zoom'));
button('fit', fit);
for (const k of ['ruler', 'square', 'prot']) button(k, () => toggleInstrument(k));
button('image', () => $('#pic').click());
button('timer', () => menu([...[1, 2, 5, 10, 15].map(m => [`${m} min`, () => { S.timer = Date.now() + m * 60000; lastSecond = -1; }]), [t('stop'), () => { S.timer = null; redraw('tool'); }]]));
button('proj', openProjection);
button('finger', toggle(() => { S.finger = !S.finger; }));
button('side', () => { const o = ['left', 'right', 'bottom']; document.body.dataset.side = o[(o.indexOf(document.body.dataset.side) + 1) % 3]; fit(); });
button('full', () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen());
mark();

addEventListener('keydown', e => {
  if (e.ctrlKey && e.key.toLowerCase() === 'z') { e.preventDefault(); return step(e.shiftKey ? 'r' : 'u', e.shiftKey ? 'u' : 'r'); }
  if (e.ctrlKey && e.key.toLowerCase() === 'y') { e.preventDefault(); return step('r', 'u'); }
  if (e.ctrlKey || e.altKey || !S.doc) return;
  if (['ArrowRight', 'PageDown'].includes(e.key)) { e.preventDefault(); go(S.n + 1); }
  else if (['ArrowLeft', 'PageUp'].includes(e.key)) { e.preventDefault(); go(S.n - 1); }
  else if (e.key === 'p') setTool('pen');
  else if (e.key === 'h') setTool('hl');
  else if (e.key === 'e') setTool('erase');
  else if (e.key === 'Escape') { $('#menu').hidden = true; S.curtain = S.spot = null; mark(); redraw(); }
});
addEventListener('resize', fit);
addEventListener('beforeunload', () => { S.proj?.close(); });
requestAnimationFrame(frame);

// Ouverture par le bouton de l'extension sur un onglet PDF.
const src = new URLSearchParams(location.search).get('src');
if (src) fetch(src, { credentials: 'include' })
  .then(r => { if (!r.ok && r.status) throw new Error(r.status); return r.arrayBuffer(); })
  .then(b => openPdf(new Uint8Array(b), decodeURIComponent(src.split(/[?#]/)[0].split('/').pop()) || 'cours'))
  .catch(() => say('failOpen'));

// Pour les essais automatiques.
window.orbaTest = { S, go, addPage, openPdf, exportBytes, toggleInstrument, setTool, openProjection };
