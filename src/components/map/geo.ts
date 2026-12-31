/**
 * Mapa propio de la ruta: no copia ningún mapa publicado. El trazado es una senda
 * inventada en la que la longitud dibujada es proporcional a los km reales, así que
 * tu posición es exacta. El terreno se genera alrededor de cada tramo.
 */
import { STOPS, TOTAL_KM } from '../../lib/journey';

export const W = 1000;
export const H = 1640;
export type P = { x: number; y: number };

const CTRL: [number, number][] = [
  [105, 175], [215, 120], [330, 185], [440, 262], [560, 205], [690, 135], [820, 180], [885, 300], [820, 415],
  [680, 408], [560, 360], [430, 415], [300, 455], [170, 455], [105, 560], [150, 690], [270, 715],
  [390, 655], [520, 640], [640, 700], [760, 735], [865, 805], [895, 930], [815, 1030], [690, 1035],
  [560, 975], [430, 960], [300, 1010], [170, 1040], [105, 1150], [150, 1275], [280, 1310], [400, 1245],
  [520, 1200], [650, 1240], [700, 1350], [610, 1440], [640, 1525],
];

function catmull(p: [number, number][], per = 24): P[] {
  const out: P[] = [];
  for (let i = 0; i < p.length - 1; i++) {
    const a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)];
    for (let k = 0; k < per; k++) {
      const t = k / per, t2 = t * t, t3 = t2 * t;
      const f = (n: 0 | 1) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t2 + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t3);
      out.push({ x: f(0), y: f(1) });
    }
  }
  const l = p[p.length - 1];
  out.push({ x: l[0], y: l[1] });
  return out;
}

const RAW = catmull(CTRL);
const LEN: number[] = [0];
for (let i = 1; i < RAW.length; i++) LEN.push(LEN[i - 1] + Math.hypot(RAW[i].x - RAW[i - 1].x, RAW[i].y - RAW[i - 1].y));
const TOTAL_LEN = LEN[LEN.length - 1];

export function pointAt(km: number): P {
  const l = (Math.max(0, Math.min(TOTAL_KM, km)) / TOTAL_KM) * TOTAL_LEN;
  let lo = 0, hi = LEN.length - 1;
  while (hi - lo > 1) {
    const m = (lo + hi) >> 1;
    if (LEN[m] <= l) lo = m;
    else hi = m;
  }
  const t = (l - LEN[lo]) / (LEN[hi] - LEN[lo] || 1);
  return { x: RAW[lo].x + (RAW[hi].x - RAW[lo].x) * t, y: RAW[lo].y + (RAW[hi].y - RAW[lo].y) * t };
}

const r1 = (n: number) => Math.round(n * 10) / 10;
export const toD = (ps: P[]) => ps.map((p, i) => `${i ? 'L' : 'M'}${r1(p.x)} ${r1(p.y)}`).join('');

/** Trozo de senda entre dos km */
export function trail(a: number, b: number, step = 5): string {
  const ps: P[] = [];
  for (let k = a; k < b; k += step) ps.push(pointAt(k));
  ps.push(pointAt(b));
  return toD(ps);
}

function normalAt(km: number): P {
  const a = pointAt(km - 6), b = pointAt(km + 6);
  const l = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  return { x: -(b.y - a.y) / l, y: (b.x - a.x) / l };
}

/** Río que cruza la senda en un km */
function crossing(km: number, up: number, down: number, wob: number): string {
  const c = pointAt(km), n = normalAt(km);
  const ps: P[] = [];
  for (let t = -up; t <= down; t += 6) {
    const w = Math.sin(t / 23 + km) * wob * Math.min(1, Math.abs(t) / 30);
    ps.push({ x: c.x + n.x * t - n.y * w, y: c.y + n.y * t + n.x * w });
  }
  return toD(ps);
}

export type Biome = 'fields' | 'forest' | 'downs' | 'marsh' | 'hills' | 'pines' | 'mountains' | 'gold' | 'bare' | 'crags' | 'ash';
const ZONES: [number, Biome][] = [
  [112, 'fields'], [165, 'forest'], [205, 'downs'], [262, 'fields'], [325, 'marsh'], [420, 'hills'], [575, 'pines'], [700, 'pines'], [770, 'hills'],
  [1090, 'downs'], [1140, 'hills'], [1370, 'mountains'], [1500, 'gold'], [1780, 'bare'], [2010, 'hills'], [2115, 'crags'], [2262, 'crags'],
  [2325, 'marsh'], [2400, 'ash'], [2552, 'forest'], [2640, 'mountains'], [TOTAL_KM + 1, 'ash'],
];
const biomeAt = (km: number): Biome => ZONES.find((z) => km < z[0])![1];

export const TINTS: { biome: Biome; d: string }[] = [];
{
  let a = 0;
  for (const [b, biome] of ZONES) {
    TINTS.push({ biome, d: trail(a, Math.min(b, TOTAL_KM), 8) });
    a = b;
  }
}

/** El Anduin acompaña a la senda durante todo el tramo de barca */
const anduin: P[] = [];
for (let k = 1480; k <= 2107; k += 6) {
  const p = pointAt(k), n = normalAt(k), o = 13 + Math.sin(k / 31) * 4;
  anduin.push({ x: p.x + n.x * o, y: p.y + n.y * o });
}
export const RIVERS: { d: string; w: number }[] = [
  { d: crossing(112.7, 78, 78, 7), w: 6 },
  { d: crossing(576, 80, 95, 8), w: 5 },
  { d: crossing(724, 60, 80, 7), w: 5 },
  { d: crossing(1378, 50, 60, 6), w: 3 },
  { d: crossing(1722, 0, 85, 7), w: 4 },
  { d: toD(anduin), w: 11 },
];

const lp = pointAt(1354), ln = normalAt(1354);
const ep = pointAt(2107), en = normalAt(2107);
export const LAKES = [
  { x: lp.x + ln.x * 26, y: lp.y + ln.y * 26, rx: 13, ry: 7 },
  { x: ep.x + en.x * 20, y: ep.y + en.y * 20, rx: 24, ry: 14 },
];

// ---------- Terreno ----------
const seed = { v: 20261 };
const rnd = () => {
  seed.v = (seed.v * 16807) % 2147483647;
  return seed.v / 2147483647;
};

const SAMPLES: (P & { km: number })[] = [];
for (let k = 0; k <= TOTAL_KM; k += 9) SAMPLES.push({ ...pointAt(k), km: k });
const nearest = (x: number, y: number) => {
  let best = 1e9, km = 0;
  for (const q of SAMPLES) {
    const d = (q.x - x) ** 2 + (q.y - y) ** 2;
    if (d < best) { best = d; km = q.km; }
  }
  return { d: Math.sqrt(best), km };
};

type Glyphs = { body: string; line: string; shade: string };
export const TERRAIN: Partial<Record<Biome, Glyphs>> = {};
const GAP: Record<Biome, number> = { fields: 34, forest: 17, downs: 30, marsh: 22, hills: 30, pines: 20, mountains: 31, gold: 18, bare: 33, crags: 23, ash: 29 };

function glyph(b: Biome, x: number, y: number, s: number): Glyphs {
  const f = (dx: number, dy: number) => `${r1(x + dx * s)} ${r1(y + dy * s)}`;
  const mound = `M${f(-12, 3)}Q${f(-5, -9)} ${f(1, -6)}Q${f(8, -4)} ${f(12, 3)}`;
  switch (b) {
    case 'forest':
    case 'gold':
      return { body: `M${f(-6, 0)}Q${f(-8, -8)} ${f(-2, -10)}Q${f(4, -13)} ${f(6, -6)}Q${f(9, 0)} ${f(3, 1)}Q${f(-2, 3)} ${f(-6, 0)}Z`, line: `M${f(0, 1)}L${f(0, 6)}`, shade: `M${f(2, -8)}Q${f(5, -4)} ${f(2, -1)}` };
    case 'pines':
      return { body: `M${f(0, -13)}L${f(5, 3)}L${f(-5, 3)}Z`, line: `M${f(0, 3)}L${f(0, 6)}`, shade: `M${f(1, -7)}L${f(3, 1)}` };
    case 'mountains': {
      const k = 0.8 + rnd() * 0.6;
      return { body: `M${f(-15, 6)}L${f(-5, -9 * k)}L${f(-1, -19 * k)}L${f(6, -7 * k)}L${f(15, 6)}Z`, line: '', shade: `M${f(-1, -19 * k)}L${f(1, -8 * k)}L${f(-1, -2)}M${f(3, -9 * k)}L${f(5, 2)}M${f(7, -4 * k)}L${f(10, 3)}` };
    }
    case 'crags':
      return { body: `M${f(-9, 4)}L${f(-6, -7)}L${f(-1, -4)}L${f(3, -11)}L${f(9, 4)}Z`, line: '', shade: `M${f(3, -9)}L${f(3, 0)}M${f(-5, -5)}L${f(-4, 1)}` };
    case 'marsh':
      return { body: '', line: `M${f(-8, 3)}L${f(8, 3)}M${f(-3, 3)}L${f(-5, -5)}M${f(0, 3)}L${f(0, -7)}M${f(3, 3)}L${f(5, -4)}`, shade: `M${f(-4, 6)}L${f(4, 6)}` };
    case 'ash':
      return rnd() < 0.35
        ? { body: `M${f(-7, 4)}L${f(-2, -6)}L${f(3, -3)}L${f(8, 4)}Z`, line: '', shade: `M${f(-1, -4)}L${f(1, 1)}` }
        : { body: '', line: `M${f(-7, 0)}L${f(-2, 3)}L${f(2, -1)}L${f(7, 2)}`, shade: `M${f(-2, 3)}L${f(-3, 7)}` };
    case 'bare':
      return { body: '', line: `M${f(-9, 1)}Q${f(-3, -3)} ${f(3, 1)}T${f(11, 0)}`, shade: `M${f(-3, 5)}L${f(3, 5)}` };
    case 'fields':
      return rnd() < 0.4
        ? { body: `M${f(-4, 0)}Q${f(-6, -7)} ${f(0, -8)}Q${f(6, -7)} ${f(4, 0)}Z`, line: `M${f(0, 0)}L${f(0, 4)}`, shade: '' }
        : { body: '', line: `M${f(-9, 2)}Q${f(0, -5)} ${f(9, 2)}`, shade: `M${f(-3, 5)}L${f(3, 5)}` };
    default:
      return { body: mound + 'Z', line: '', shade: `M${f(5, -3)}L${f(8, 1)}M${f(2, -4)}L${f(5, 1)}` };
  }
}

{
  const placed: (P & { g: number })[] = [];
  const items: { b: Biome; x: number; y: number; s: number }[] = [];
  const marks = STOPS.map((q) => pointAt(q.km));
  for (let n = 0; n < 9000; n++) {
    const x = 26 + rnd() * (W - 52), y = 40 + rnd() * (H - 70);
    const { d, km } = nearest(x, y);
    const b = biomeAt(km);
    // Más denso junto a la senda, más ralo lejos
    const g = GAP[b] * (1 + Math.max(0, d - 60) / 130);
    if (d < (b === 'mountains' ? 21 : 15)) continue;
    if (km > 1470 && km < 2115 && d < 34) continue;
    if (marks.some((m) => Math.abs(m.x - x) < 17 && m.y - y < 34 && m.y - y > -16)) continue;
    if (LAKES.some((l) => Math.hypot(l.x - x, l.y - y) < l.rx + 12)) continue;
    // Hueco para el volcán, el título y la rosa de los vientos
    const e = pointAt(TOTAL_KM);
    if (Math.abs(x - e.x) < 80 && y > e.y - 85) continue;
    if (x > 745 && y > 1430) continue;
    if (y < 96 && x > 235 && x < 765) continue;
    if (placed.some((q) => (q.x - x) ** 2 + (q.y - y) ** 2 < Math.min(g, q.g) ** 2)) continue;
    placed.push({ x, y, g });
    items.push({ b, x, y, s: 0.85 + rnd() * 0.35 });
  }
  items.sort((a, b) => a.y - b.y);
  for (const i of items) {
    const g = glyph(i.b, i.x, i.y, i.s);
    const t = (TERRAIN[i.b] ??= { body: '', line: '', shade: '' });
    t.body += g.body;
    t.line += g.line;
    t.shade += g.shade;
  }
}

export const STOP_POINTS = STOPS.map((q) => ({ ...q, ...pointAt(q.km) }));
