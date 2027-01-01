// The land under the markers: what is drawn at which zoom, and where the names stand. No React here; Land.jsx puts it on the screen.
// the world (coarse), Europe (countries and regions) and, fetched when it is needed, Sweden close up (parishes).
import { code } from './again';
import world from './geo/world';
import europe from './geo/europe';
import './geo/words';
import { t } from './i18n';

// From which zoom each set is drawn, and how a border comes in: [first seen, fully drawn].
export const LEVELS = { europe: 3, sweden: 24, fetch: 9, regions: [3.6, 6.5], rivers: [4.5, 8], parishes: [24, 42], parishNames: 30 };

// ---- Unpacking. A line is a chain of steps; a sign is 5 bits and one that says whether more follows (pack() in build.mjs).
export function unpack(text, step) {
  const lines = [];
  let line = [], x = 0, y = 0, value = 0, size = 1, half = 0, first = true;
  for (let i = 0; i <= text.length; i += 1) {
    const c = text.charCodeAt(i);
    if (c === 32 || i === text.length) { if (line.length) lines.push(line); line = []; continue; }
    const v = c > 92 ? c - 36 : c - 35;
    value += (v & 31) * size;
    if (v >= 32) { size *= 32; continue; }
    half = value % 2 ? -(value + 1) / 2 : value / 2;
    value = 0; size = 1;
    if (first) x += half; else { y += half; line.push(x * step, y * step); }
    first = !first;
  }
  return lines;
}
function boxOf(points, box = [Infinity, Infinity, -Infinity, -Infinity]) {
  for (let i = 0; i < points.length; i += 2) {
    if (points[i] < box[0]) box[0] = points[i];
    if (points[i] > box[2]) box[2] = points[i];
    if (points[i + 1] < box[1]) box[1] = points[i + 1];
    if (points[i + 1] > box[3]) box[3] = points[i + 1];
  }
  return box;
}
function trace(path, points, closed) {
  path.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) path.lineTo(points[i], points[i + 1]);
  if (closed) path.closePath();
}
// Far out within a level the points stand closer than a pixel. Then a thinner copy is drawn: points nearer to each other than gap are left out, the ends stay.
function thin(points, gap) {
  const out = [points[0], points[1]], n = points.length;
  let x = points[0], y = points[1];
  for (let i = 2; i < n; i += 2) {
    if (i < n - 2 && Math.abs(points[i] - x) + Math.abs(points[i + 1] - y) < gap) continue;
    out.push(x = points[i], y = points[i + 1]);
  }
  return out;
}
// Borders are gathered in squares, so that a few strokes draw all that is on the screen.
function gather(text, step, size, gap = 0) {
  const cells = new Map();
  for (const full of unpack(text, step)) {
    const line = gap ? thin(full, gap) : full;
    const box = boxOf(line), key = `${Math.floor((box[0] + box[2]) / 2 / size)},${Math.floor((box[1] + box[3]) / 2 / size)}`;
    let cell = cells.get(key);
    if (!cell) cells.set(key, cell = { box, path: new Path2D() });
    else cell.box = [Math.min(cell.box[0], box[0]), Math.min(cell.box[1], box[1]), Math.max(cell.box[2], box[2]), Math.max(cell.box[3], box[3])];
    trace(cell.path, line);
  }
  return [...cells.values()];
}
const areas = (text, step) => unpack(text, step).map(ring => {
  const path = new Path2D();
  trace(path, ring, true);
  return { box: boxOf(ring), path };
});
// The land lies in squares a little larger than their places. Where a square cuts the land there is no shore.
function squares(set, gap) {
  const edge = set.size / 64;
  return Object.entries(set.land).map(([key, text]) => {
    const [i, j] = key.split(',').map(Number), box = [i * set.size - edge, j * set.size - edge, (i + 1) * set.size + edge, (j + 1) * set.size + edge];
    let made;
    return { box, get made() { return made ??= square(text, set.q, box, gap); } };
  });
}
function square(text, step, box, gap) {
  const fill = new Path2D(), shore = new Path2D(), near = (a, b) => Math.abs(a - b) < step;
  const cut = (ax, ay, bx, by) => (near(ax, box[0]) && near(bx, box[0])) || (near(ax, box[2]) && near(bx, box[2])) || (near(ay, box[1]) && near(by, box[1])) || (near(ay, box[3]) && near(by, box[3]));
  for (const full of unpack(text, step)) {
    const ring = gap ? thin(full, gap) : full;
    trace(fill, ring, true);
    let pen = false;
    for (let i = 0; i < ring.length; i += 2) {
      const k = (i + 2) % ring.length;
      if (cut(ring[i], ring[i + 1], ring[k], ring[k + 1])) { pen = false; continue; }
      if (!pen) shore.moveTo(ring[i], ring[i + 1]);
      shore.lineTo(ring[k], ring[k + 1]);
      pen = true;
    }
  }
  return { fill, shore };
}
// Each part of a set is unpacked the first time it is drawn.
function lazy(make) {
  const out = {};
  for (const [name, f] of Object.entries(make)) { let made; Object.defineProperty(out, name, { get: () => made ??= f() }); }
  return out;
}
const WORLD = lazy({ land: () => areas(world.land, world.q), countries: () => gather(world.lines, world.q, 120) });
const parts = (set, size, gap) => lazy({
  land: () => squares(set, gap), lakes: () => areas(set.lakes, set.q), isles: () => areas(set.isles, set.q),
  countries: () => gather(set.countries, set.q, size * 2, gap), counties: () => gather(set.counties, set.q, size, gap),
  regions: () => set.regions ? gather(set.regions, set.q, size, gap) : [], parishes: () => set.parishes ? gather(set.parishes, set.q, size, gap) : [],
});
// until: up to this zoom the thinner copy is drawn; gap is about two thirds of a pixel there.
const open = (set, size, until) => ({ rect: set.rect, until, fine: parts(set, size, 0), thin: parts(set, size, 0.66 / until) });
const EUROPE = open(europe, 24, 9), RIVERS = lazy({ all: () => gather(europe.rivers, europe.q, 24, 0.06) });
export const FRAME = europe.rect;
let sweden = null, asked = null;
// The parishes are a file of their own. They are asked for once; when the file cannot be had, the regions stay.
export const closeUp = () => sweden;
export function fetchCloseUp() {
  return asked ??= code(() => import('./geo/parishes')).then(({ default: set }) => { sweden = { ...open(set, 8, 64), names: set.names, lakeNames: set.lakeNames }; }, () => { asked = null; });
}

// ---- Drawing
const meets = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const holds = (a, b) => a[0] <= b[0] && a[1] <= b[1] && a[2] >= b[2] && a[3] >= b[3];
const ramp = (zoom, [from, to]) => Math.min(1, Math.max(0, (zoom - from) / (to - from)));
export function draw(ctx, camera, width, height, scale, ink) {
  const { x, y, zoom } = camera, view = [x - width / 2 / zoom, y - height / 2 / zoom, x + width / 2 / zoom, y + height / 2 / zoom];
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.globalAlpha = 1;
  ctx.fillStyle = ink.water;
  ctx.fillRect(0, 0, width, height);
  ctx.setTransform(zoom * scale, 0, 0, zoom * scale, (width / 2 - x * zoom) * scale, (height / 2 - y * zoom) * scale);
  ctx.lineJoin = 'bevel';
  const stroke = (cells, colour, wide, alpha = 1, pathOf = cell => cell.path) => {
    if (alpha <= 0) return;
    ctx.globalAlpha = alpha; ctx.strokeStyle = colour; ctx.lineWidth = wide / zoom;
    for (const cell of cells) if (meets(cell.box, view)) ctx.stroke(pathOf(cell));
    ctx.globalAlpha = 1;
  };
  // A lake or an island that is only a speck says nothing.
  const fill = (list, colour, specks = 5) => { const least = specks / zoom; ctx.fillStyle = colour; return list.filter(a => meets(a.box, view) && a.box[2] - a.box[0] + a.box[3] - a.box[1] > least && (ctx.fill(a.path), true)); };
  const closer = zoom >= LEVELS.europe && meets(EUROPE.rect, view), close = sweden && zoom >= LEVELS.sweden && meets(sweden.rect, view) ? sweden : null;
  if (!closer || !holds(EUROPE.rect, view)) {
    const seen = fill(WORLD.land, ink.land);
    stroke(seen, ink.shore, 0.9);
    stroke(WORLD.countries, ink.country, 1);
  }
  const lay = (set, under) => {
    const parts = zoom < set.until ? set.thin : set.fine, land = parts.land.filter(s => meets(s.box, view) && !(under && holds(under.rect, s.box)));
    ctx.save();
    ctx.beginPath(); ctx.rect(set.rect[0], set.rect[1], set.rect[2] - set.rect[0], set.rect[3] - set.rect[1]); ctx.clip();
    ctx.fillStyle = ink.water; ctx.fillRect(...view.slice(0, 2), view[2] - view[0], view[3] - view[1]);
    ctx.fillStyle = ink.land; for (const s of land) ctx.fill(s.made.fill);
    stroke(land, ink.shore, 1, 1, s => s.made.shore);
    const lakes = fill(parts.lakes, ink.water, 22); stroke(lakes, ink.shore, 0.9);
    stroke(fill(parts.isles, ink.land, 14), ink.shore, 0.9);
    stroke(RIVERS.all, ink.river, 1, ramp(zoom, LEVELS.rivers));
    stroke(parts.parishes, ink.parish, 0.8, ramp(zoom, LEVELS.parishes));
    stroke(parts.regions, ink.region, 1, ramp(zoom, LEVELS.regions));
    stroke(parts.counties, ink.region, zoom > 24 ? 1.8 : 1.1, ramp(zoom, LEVELS.regions));
    stroke(parts.countries, ink.country, zoom > 8 ? 2 : 1.3);
    ctx.restore();
  };
  if (closer && !(close && holds(close.rect, view))) lay(EUROPE, close);
  if (close) lay(close);
}

// ---- Names
const CONTINENTS = [['North America', -473.6, -251.9], ['South America', -263.6, 72.4], ['Africa', 89.4, -31.4], ['Asia', 402.1, -225.6], ['Australia', 598.7, 120.4]];
// Every kind has its own size and letter, set once more in places.css. [font, room between the letters, height of a line]
const TYPE = {
  country: ['500 14px Source, Georgia, serif', 2.6, 18], region: ['600 11px Inter, system-ui, Arial, sans-serif', 1.1, 14], province: ['italic 400 18px Source, Georgia, serif', 0.6, 22],
  marker: ['400 14px Source, Georgia, serif', 0, 18], parish: ['400 12px Inter, system-ui, Arial, sans-serif', 0, 15], town: ['400 12px Inter, system-ui, Arial, sans-serif', 0, 15], sea: ['italic 400 14px Source, Georgia, serif', 0.7, 18], lake: ['italic 400 13px Source, Georgia, serif', 0.2, 16],
};
const CAPITALS = new Set(['country', 'region']);
let pen = null;
const widths = new Map();
export const forgetWidths = () => widths.clear();
function widthOf(kind, text) {
  const key = kind + text;
  let w = widths.get(key);
  if (w === undefined) {
    pen ??= document.createElement('canvas').getContext('2d');
    pen.font = TYPE[kind][0];
    widths.set(key, w = pen.measureText(text).width + text.length * TYPE[kind][1] + 2);
  }
  return w;
}
// One line, or two when it has to be narrow.
function shapes(kind, name) {
  const text = CAPITALS.has(kind) ? name.toUpperCase() : name, one = { lines: [text], w: widthOf(kind, text), h: TYPE[kind][2] };
  if (!text.includes(' ') || kind === 'town') return [one];
  let best = null;
  for (let i = text.indexOf(' '); i > 0; i = text.indexOf(' ', i + 1)) {
    const lines = [text.slice(0, i), text.slice(i + 1)], w = Math.max(...lines.map(l => widthOf(kind, l)));
    if (!best || w < best.w) best = { lines, w, h: TYPE[kind][2] * 2 };
  }
  return [one, best];
}
// The width of a marker's own name, so that it is cut only when it is very long.
export const markerName = name => Math.min(170, Math.ceil(widthOf('marker', name)) + 12);
export const plainName = name => String(name).replace(/\s*\(.*\)|,.*/g, '').trim().toLowerCase();

// Which names stand where. taken: what is on the map already, as [left, top, right, bottom] on the screen. shown: the names the markers carry. last: the place each name had, so that it does not jump.
export function placeNames(camera, width, height, taken, shown, last) {
  const { x, y, zoom } = camera, out = [], full = taken.slice(), said = new Set(shown), used = new Map();
  const on = (px, py) => [(px - x) * zoom + width / 2, (py - y) * zoom + height / 2];
  const free = (a, b, c, d) => a >= 4 && c <= width - 4 && b >= 4 && d <= height - 4 && !full.some(r => a < r[2] && c > r[0] && b < r[3] && d > r[1]);
  const seen = (px, py, m = 0) => { const [sx, sy] = on(px, py); return sx > -m && sx < width + m && sy > -m && sy < height + m; };
  const put = (kind, key, shape, cx, cy, more) => {
    const a = cx - shape.w / 2, b = cy - shape.h / 2;
    if (!free(a, b, a + shape.w, b + shape.h)) return false;
    full.push([a - 3, b - 2, a + shape.w + 3, b + shape.h + 2]);
    out.push({ kind, key: `${kind} ${key}`, lines: shape.lines, x: (cx - width / 2) / zoom + x, y: (cy - height / 2) / zoom + y, step: TYPE[kind][2], ...more });
    return true;
  };
  // A name with one or more places [x, y, free width]. The one it had is tried first; then a little up or down, and to the sides as far as its width allows.
  const area = (kind, row, slack, rows = [0]) => {
    const [key, ...n] = row, name = t(key), id = `${key} ${n[0]}`, order = []; // two countries can have a region of the same name
    for (let i = 0; i < n.length; i += 3) if (seen(n[i], n[i + 1], 40)) order.push(i);
    if (!order.length) return false;
    // Close up the land is larger than the screen: then the name follows the middle of the screen.
    const off = i => Math.hypot((n[i] - x) * zoom / width, (n[i + 1] - y) * zoom / height);
    if (zoom > 14 && order.length > 1) order.sort((a, b) => off(a) - off(b));
    const old = last.get(id), before = old ? order.indexOf(old[0]) : -1, had = before >= 0 && (zoom <= 14 || off(old[0]) < 0.36) ? old : null;
    if (had && before > 0) order.unshift(...order.splice(before, 1));
    for (const i of order) {
      const wide = n[i + 2] * zoom * slack, [cx, cy] = on(n[i], n[i + 1]);
      for (const shape of shapes(kind, name)) {
        if (shape.w > wide) continue;
        const side = Math.min(90, (wide - shape.w) / 2), sides = side > 12 && rows.length > 1 ? [0, -side / 2, side / 2, -side, side] : [0];
        if (had?.[0] === i && put(kind, id, shape, cx + had[1], cy + had[2])) { used.set(id, had); return true; }
        for (const dy of rows) for (const dx of sides) if (put(kind, id, shape, cx + dx, cy + dy)) { used.set(id, [i, dx, dy]); return true; }
      }
    }
    return false;
  };
  if (zoom < 2) { for (const [name, px, py] of [...CONTINENTS, ...(zoom < 1.5 ? [['Europe', 71.5, -252.4]] : [])]) put('country', name, shapes('country', t(name))[0], ...on(px, py)); if (zoom < 1.5) return { names: out, used }; }
  const names = sweden && zoom >= LEVELS.parishNames && meets(sweden.rect, [x - width / 2 / zoom, y - height / 2 / zoom, x + width / 2 / zoom, y + height / 2 / zoom]) ? sweden : null;
  const seas = () => { for (const [name, px, py, from, to] of europe.seas) if (zoom >= from && zoom < to && seen(px, py, 60)) { const s = shapes('sea', t(name)), [cx, cy] = on(px, py); s.some(shape => put('sea', name, shape, cx, cy)); } };
  if (zoom < 16) for (const row of europe.countryNames) area('country', row, zoom >= 3 ? 1.15 : row === europe.countryNames[0] ? 2 : 1.3, [0, -18, 18]);
  if (zoom < 7) seas();
  if (zoom >= 4.6) {
    // Inside its borders if it can; otherwise a little over them, because a county without its name is worse.
    const rows = zoom > 24 ? [0, -22, 22, -44, 44, -66, 66] : [0, -14, 14, -28, 28], left = europe.countyNames.filter(row => !area('region', row, zoom > 40 ? 9 : 1.1, rows));
    for (const row of left) area('region', row, 1.85, rows);
  }
  if (zoom >= 5.5) for (const row of europe.regionNames) area('region', row, 1, zoom > 24 ? [0, -22, 22, -44, 44] : [0, -14, 14, -28, 28]);
  if (zoom >= 7) seas();
  if (zoom >= 10 && zoom < 30) for (const [name, px, py] of europe.provinces) if (seen(px, py)) { const s = shapes('province', name)[0]; [0, -24, 24, -48, 48].some(d => put('province', name, s, on(px, py)[0], on(px, py)[1] + d)); }
  const towns = () => {
    for (const [key, px, py, from] of europe.towns) {
      if (zoom < from) break;
      if (!seen(px, py)) continue;
      const name = t(key), [cx, cy] = on(px, py), same = plainName(name);
      if (said.has(same) || !free(cx - 4, cy - 4, cx + 4, cy + 4)) continue;
      const s = shapes('town', name)[0], ok = [[cx + 7 + s.w / 2, cy], [cx - 7 - s.w / 2, cy], [cx, cy - 13], [cx, cy + 13]].some(([nx, ny]) => free(nx - s.w / 2, ny - s.h / 2, nx + s.w / 2, ny + s.h / 2) && put('town', name, s, nx, ny, { dot: [px, py] }));
      if (ok) { full.push([cx - 5, cy - 5, cx + 5, cy + 5]); said.add(same); }
    }
  };
  if (!names) towns();
  // The markers and the parishes say the same name only once.
  if (names) for (const row of names.names) if (seen(row[1], row[2]) && !said.has(plainName(row[0])) && area('parish', row, 1.02, [0, -13, 13, -26, 26])) said.add(plainName(row[0]));
  if (names) towns();
  if (zoom >= 6) for (const row of europe.lakeNames) area('lake', row, 1.2);
  if (names) for (const row of names.lakeNames) area('lake', row, 1.2);
  return { names: out, used };
}
