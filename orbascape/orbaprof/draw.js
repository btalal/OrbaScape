// Dessin en unites de page (points PDF) : annotations, papiers, instruments.
export const CM = 72 / 2.54;
const images = new Map();
let onImage = () => {};
export const whenImage = f => { onImage = f; };

function image(src) {
  let im = images.get(src);
  if (!im) { im = new Image(); im.onload = () => onImage(); im.src = src; images.set(src, im); }
  return im;
}
export const loadImage = src => { const im = image(src); return im.decode().catch(() => {}); };

export function drawObject(c, o) {
  if (o.t === 'img') { const im = image(o.src); if (im.complete && im.naturalWidth) c.drawImage(im, o.x, o.y, o.w, o.h); return; }
  c.save();
  c.strokeStyle = c.fillStyle = o.c;
  c.lineWidth = o.w;
  c.lineCap = c.lineJoin = 'round';
  const p = o.pts;
  if (o.t === 'pen') {
    if (p.length === 1) { c.beginPath(); c.arc(p[0][0], p[0][1], o.w * (.4 + 1.2 * p[0][2]) / 2, 0, 7); c.fill(); }
    for (let i = 1; i < p.length; i++) {
      c.lineWidth = o.w * (.4 + 1.2 * (p[i - 1][2] + p[i][2]) / 2);
      c.beginPath(); c.moveTo(p[i - 1][0], p[i - 1][1]); c.lineTo(p[i][0], p[i][1]); c.stroke();
    }
  } else if (o.t === 'hl') {
    c.globalAlpha = .4; c.lineCap = 'butt';
    c.beginPath(); c.moveTo(p[0][0], p[0][1]);
    for (let i = 1; i < p.length; i++) c.lineTo(p[i][0], p[i][1]);
    c.stroke();
  } else if (o.t === 'arc') {
    c.beginPath(); c.arc(o.x, o.y, o.r, o.a0, o.a1, o.a1 < o.a0); c.stroke();
  } else {
    const [a, b] = p;
    c.beginPath();
    if (o.t === 'rect') c.rect(a[0], a[1], b[0] - a[0], b[1] - a[1]);
    else if (o.t === 'ellipse') c.ellipse((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.abs(b[0] - a[0]) / 2, Math.abs(b[1] - a[1]) / 2, 0, 0, 7);
    else { c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); }
    c.stroke();
    if (o.t === 'arrow') {
      const an = Math.atan2(b[1] - a[1], b[0] - a[0]), h = 6 + o.w * 3;
      c.beginPath(); c.moveTo(b[0], b[1]);
      for (const s of [-.45, .45]) { c.lineTo(b[0] - h * Math.cos(an + s), b[1] - h * Math.sin(an + s)); c.moveTo(b[0], b[1]); }
      c.stroke();
    }
  }
  c.restore();
}

function segDist(x, y, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy;
  const k = l ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l)) : 0;
  return Math.hypot(x - a[0] - k * dx, y - a[1] - k * dy);
}

export function hit(o, x, y, tol) {
  if (o.t === 'img') return x >= o.x && x <= o.x + o.w && y >= o.y && y <= o.y + o.h;
  const d = tol + o.w / 2;
  if (o.t === 'arc') return Math.abs(Math.hypot(x - o.x, y - o.y) - o.r) <= d;
  let p = o.pts;
  if (o.t === 'rect') { const [a, b] = p; p = [a, [b[0], a[1]], b, [a[0], b[1]], a]; }
  if (o.t === 'ellipse') {
    const [a, b] = p;
    p = Array.from({ length: 41 }, (_, i) => [(a[0] + b[0]) / 2 + (b[0] - a[0]) / 2 * Math.cos(i * Math.PI / 20), (a[1] + b[1]) / 2 + (b[1] - a[1]) / 2 * Math.sin(i * Math.PI / 20)]);
  }
  if (p.length === 1) return Math.hypot(x - p[0][0], y - p[0][1]) <= d;
  return p.some((q, i) => i && segDist(x, y, p[i - 1], q) <= d);
}

export function drawPaper(c, kind, w, h) {
  c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
  const mm = CM / 10;
  const lines = (step, color, width, vertical = true, horizontal = true, ox = 0, oy = 0) => {
    c.strokeStyle = color; c.lineWidth = width; c.beginPath();
    if (vertical) for (let x = ox % step; x <= w; x += step) { c.moveTo(x, 0); c.lineTo(x, h); }
    if (horizontal) for (let y = oy % step; y <= h; y += step) { c.moveTo(0, y); c.lineTo(w, y); }
    c.stroke();
  };
  if (kind === 'seyes') {
    lines(2 * mm, '#d5dcf2', .4, false);
    lines(8 * mm, '#8f9fdc', .8);
    c.strokeStyle = '#e0607e'; c.lineWidth = 1; c.beginPath(); c.moveTo(32 * mm, 0); c.lineTo(32 * mm, h); c.stroke();
  } else if (kind === 'grid') lines(5 * mm, '#b9c6e8', .6);
  else if (kind === 'mm') { lines(mm, '#f6dcc4', .2); lines(5 * mm, '#efbd91', .4); lines(CM, '#e39452', .7); }
  else if (kind === 'axes') {
    const ox = w / 2, oy = h / 2;
    lines(CM, '#c9d3ea', .6, true, true, ox, oy);
    c.strokeStyle = c.fillStyle = '#111'; c.lineWidth = 1.2; c.font = '9px sans-serif';
    c.beginPath(); c.moveTo(0, oy); c.lineTo(w, oy); c.moveTo(ox, h); c.lineTo(ox, 0);
    c.moveTo(w - 7, oy - 4); c.lineTo(w, oy); c.lineTo(w - 7, oy + 4); c.moveTo(ox - 4, 7); c.lineTo(ox, 0); c.lineTo(ox + 4, 7); c.stroke();
    for (let n = -Math.floor(ox / CM); n * CM < ox; n++) if (n) c.fillText(n, ox + n * CM - 3, oy + 11);
    for (let n = -Math.floor(oy / CM); n * CM < oy; n++) if (n) c.fillText(-n, ox - 14, oy + n * CM + 3);
    c.fillText('0', ox - 9, oy + 11);
  }
}

// Instruments : repere local, bord de trace passant par (0,0).
export const SHAPES = {
  ruler: { pts: [[0, 0], [20 * CM, 0], [20 * CM, 2 * CM], [0, 2 * CM]], edges: [0, 2], rot: [19.2 * CM, CM] },
  square: { pts: [[0, 0], [12 * CM, 0], [0, -8 * CM]], edges: [0, 1, 2], rot: [7.5 * CM, -1.4 * CM] },
  prot: { pts: Array.from({ length: 37 }, (_, i) => [7 * CM * Math.cos(Math.PI - i * Math.PI / 36), -7 * CM * Math.sin(Math.PI - i * Math.PI / 36)]), edges: [36], rot: [0, -3 * CM] }
};

export const toLocal = (i, x, y) => {
  const dx = x - i.x, dy = y - i.y, c = Math.cos(i.a), s = Math.sin(i.a);
  return [dx * c + dy * s, -dx * s + dy * c];
};
export const toPage = (i, x, y) => {
  const c = Math.cos(i.a), s = Math.sin(i.a);
  return [i.x + x * c - y * s, i.y + x * s + y * c];
};

export function inside(kind, x, y) {
  const p = SHAPES[kind].pts; let r = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) r = !r;
  return r;
}

export function edgeAt(kind, x, y, tol) {
  const p = SHAPES[kind].pts;
  for (const n of SHAPES[kind].edges) {
    const a = p[n], b = p[(n + 1) % p.length];
    if (segDist(x, y, a, b) <= tol) return [a, b];
  }
  return null;
}

export function project([a, b], x, y) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const k = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)));
  return [a[0] + k * dx, a[1] + k * dy];
}

export function drawInstrument(c, kind, i) {
  const s = SHAPES[kind];
  c.save(); c.translate(i.x, i.y); c.rotate(i.a);
  c.beginPath(); s.pts.forEach(([x, y], n) => c[n ? 'lineTo' : 'moveTo'](x, y)); c.closePath();
  c.fillStyle = 'rgba(90,169,255,.22)'; c.fill();
  c.strokeStyle = '#0a3b8f'; c.lineWidth = 1; c.stroke();
  c.fillStyle = '#04123a'; c.font = '9px sans-serif'; c.textAlign = 'center';
  c.beginPath();
  if (kind === 'prot') {
    const R = 7 * CM;
    for (let d = 0; d <= 180; d++) {
      const a = d * Math.PI / 180, len = d % 10 ? (d % 5 ? 4 : 7) : 11;
      c.moveTo(R * Math.cos(a), -R * Math.sin(a)); c.lineTo((R - len) * Math.cos(a), -(R - len) * Math.sin(a));
      if (d % 10 === 0) c.fillText(d, (R - 20) * Math.cos(a), -(R - 20) * Math.sin(a) + (d % 180 ? 3 : -3));
    }
    c.moveTo(-8, 0); c.lineTo(8, 0); c.moveTo(0, -8); c.lineTo(0, 4);
  } else {
    const max = kind === 'ruler' ? 200 : 115, dir = kind === 'ruler' ? 1 : -1;
    for (let m = 0; m <= max; m++) {
      const x = m * CM / 10, len = m % 10 ? (m % 5 ? 4 : 6) : 9;
      c.moveTo(x, 0); c.lineTo(x, dir * len);
      if (m % 10 === 0 && m && (kind === 'ruler' || m <= 100)) c.fillText(m / 10, x, dir > 0 ? 19 : -12);
    }
  }
  c.stroke();
  const [rx, ry] = s.rot;
  c.beginPath(); c.arc(rx, ry, 11, 0, 7); c.fillStyle = '#4B3DFF'; c.fill();
  c.fillStyle = '#fff'; c.fillText('↻', rx, ry + 3);
  const deg = ((-i.a * 180 / Math.PI) % 360 + 360) % 360;
  c.fillStyle = '#04123a'; c.fillText(deg.toFixed(deg % 1 ? 1 : 0) + '°', rx - 30, ry + 3);
  c.restore();
}
