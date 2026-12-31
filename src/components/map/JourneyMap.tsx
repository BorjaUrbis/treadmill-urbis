import React, { memo, useMemo, useRef, useState } from 'react';
import { PanResponder, Pressable, StyleSheet, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { LocateFixed, Minus, Plus } from 'lucide-react-native';
import { C, currentTheme, SERIF, themed } from '../theme';
import { Icon, Stop, TOTAL_KM } from '../../lib/journey';
import { Biome, H, LAKES, pointAt, RIVERS, STOP_POINTS, TERRAIN, TINTS, trail, W } from './geo';

type Ink = { paper: string; ink: string; soft: string; water: string; road: string; halo: string; tint: Record<Biome, string>; fill: Record<Biome, string> };

const DAY: Ink = {
  paper: '#EFE4CB', ink: '#5B4630', soft: '#A08B6B', water: '#7FA3A8', road: '#8A7252', halo: '#EFE4CB',
  tint: { fields: '#C9CF94', forest: '#A9BB84', downs: '#D3CD9A', marsh: '#B4C3A6', hills: '#D9C695', pines: '#AEBB92', mountains: '#CDBFA8', gold: '#E6C65F', bare: '#DCC79C', crags: '#C9B391', ash: '#B9A08D' },
  fill: { fields: '#C3CB8C', forest: '#9DB27A', downs: '#DAD3A4', marsh: '#B4C3A6', hills: '#DECD9F', pines: '#9FB088', mountains: '#F1E8D6', gold: '#E9C24E', bare: '#DCC79C', crags: '#D8C6A6', ash: '#A98F7D' },
};
const NIGHT: Ink = {
  paper: '#1D1914', ink: '#C9B48F', soft: '#7D6D54', water: '#4C7480', road: '#9A8462', halo: '#1D1914',
  tint: { fields: '#3A3F24', forest: '#2C3A22', downs: '#3B3823', marsh: '#2B382F', hills: '#3F3521', pines: '#2A3626', mountains: '#38322A', gold: '#5C4A17', bare: '#3E3424', crags: '#3B3226', ash: '#3A2620' },
  fill: { fields: '#444A2B', forest: '#33452A', downs: '#3F3B27', marsh: '#2B382F', hills: '#433925', pines: '#2F3E2B', mountains: '#3A342C', gold: '#7A611C', bare: '#3E3424', crags: '#40372B', ash: '#4A2F27' },
};
const EMBER = '#C4501F';

/** Dibujos de las paradas, en una caja de 24×24 con la base en y=22 */
const ICONS: Record<Icon, string> = {
  house: 'M3 22Q3 9 12 8Q21 9 21 22ZM9 22V17A3 3 0 0 1 15 17V22M17 8V4',
  tree: 'M12 22V13M12 15Q3 16 4 9Q6 3 12 3Q18 3 20 9Q21 16 12 15',
  river: 'M2 11Q7 6 12 11T22 11M2 17Q7 12 12 17T22 17',
  tomb: 'M2 22Q12 6 22 22ZM11 14V5H14V13M5 18V12M19 18V13',
  inn: 'M4 22V11L12 4L20 11V22ZM10 22V16H14V22M20 9H23V13',
  reeds: 'M3 21H21M8 21Q8 13 5 9M12 21V5M16 21Q16 14 19 9',
  ruin: 'M3 22V12H6V9H9V14H12V7H15V12H18V15H21V22Z',
  bridge: 'M2 12H22V22H19Q19 16 16 16T13 22H11Q11 16 8 16T5 22H2Z',
  stone: 'M4 22V13Q6 8 9 13V22ZM10 22V9Q13 4 15 9V22ZM16 22V14Q19 10 21 14V22Z',
  haven: 'M3 22V13L8 8L13 13V22ZM13 22V10L17 4L21 10V22M7 22V17H9V22',
  peak: 'M1 22L9 7L12 3L16 10L23 22ZM8 10L11 12L13 9L16 11',
  gate: 'M3 22V5H7V8H17V5H21V22ZM8 22V15Q12 10 16 15V22M12 13V22',
  cave: 'M2 22Q3 5 12 5T22 22ZM8 22Q8 13 12 13T16 22',
  lake: 'M2 15Q2 10 12 10T22 15T12 20T2 15M7 15H12M13 17H17',
  gold: 'M12 22V12M12 14Q2 14 5 7Q8 1 12 3Q17 1 19 7Q22 14 12 14M9 22H15',
  boat: 'M2 14H22Q19 20 12 20T2 14M12 14V3L18 11H12',
  pillars: 'M3 22V8L6 4L9 8V22ZM15 22V8L18 4L21 8V22ZM2 22H10M14 22H22',
  falls: 'M2 7H8V22M22 7H16V22M10 7V19M12 7V22M14 7V19',
  crag: 'M2 22L6 10L10 14L14 4L22 22ZM14 4L13 15',
  cross: 'M12 22V3M4 7H19L22 9.500L19 12H4ZM12 14H5L3 16L5 18H12',
  tower: 'M7 22L8 9H6V4H9V6H11V4H13V6H15V4H18V9H16L17 22ZM11 14H13V17H11Z',
  stairs: 'M2 22H7V18H11V14H15V10H19V6H22V22Z',
  fire: 'M1 22L9 9H15L23 22ZM9 9Q8 5 11 4M15 9Q17 6 14 2M12 9V5',
  ash: 'M2 20L8 17L13 20L22 16M6 13L11 11L16 14M12 6L18 8',
};
const FILLED: Partial<Record<Icon, boolean>> = { river: false, reeds: false, ash: false, falls: false, tree: true, gold: true };

const Terrain = memo(function Terrain({ night }: { night: boolean }) {
  const k = night ? NIGHT : DAY;
  return (
    <G>
      <Rect x={-600} y={-600} width={W + 1200} height={H + 1200} fill={k.paper} />
      {[190, 120].map((w) => (
        <G key={w} opacity={0.33}>
          {TINTS.map((t, i) => (
            <Path key={i} d={t.d} stroke={k.tint[t.biome]} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" fill="none" />
          ))}
        </G>
      ))}
      {RIVERS.map((r, i) => (
        <Path key={i} d={r.d} stroke={k.water} strokeWidth={r.w} strokeLinecap="round" strokeLinejoin="round" fill="none" opacity={0.8} />
      ))}
      {LAKES.map((l, i) => (
        <Ellipse key={i} cx={l.x} cy={l.y} rx={l.rx} ry={l.ry} fill={k.water} stroke={k.ink} strokeWidth={0.7} />
      ))}
      {(Object.keys(TERRAIN) as Biome[]).map((b) => {
        const t = TERRAIN[b]!;
        return (
          <G key={b}>
            {t.line ? <Path d={t.line} stroke={k.ink} strokeWidth={0.9} strokeLinecap="round" fill="none" opacity={0.55} /> : null}
            {t.body ? <Path d={t.body} fill={k.fill[b]} stroke={k.ink} strokeWidth={0.95} strokeLinejoin="round" opacity={0.92} /> : null}
            {t.shade ? <Path d={t.shade} stroke={k.ink} strokeWidth={0.7} strokeLinecap="round" fill="none" opacity={0.5} /> : null}
          </G>
        );
      })}
      <Volcano night={night} />
      <Compass k={k} />
      <Rect x={12} y={12} width={W - 24} height={H - 24} fill="none" stroke={k.ink} strokeWidth={2} opacity={0.6} />
      <Rect x={19} y={19} width={W - 38} height={H - 38} fill="none" stroke={k.ink} strokeWidth={0.8} opacity={0.6} />
      <SvgText x={W / 2} y={72} fill={k.ink} fontFamily={SERIF} fontSize={34} fontWeight="700" textAnchor="middle" letterSpacing={3}>
        De Hobbiton al Orodruin
      </SvgText>
    </G>
  );
});

function Volcano({ night }: { night: boolean }) {
  const k = night ? NIGHT : DAY;
  const { x, y } = pointAt(TOTAL_KM);
  return (
    <G x={x} y={y}>
      <Circle cx={0} cy={-22} r={58} fill={EMBER} opacity={0.1} />
      <Circle cx={0} cy={-26} r={34} fill={EMBER} opacity={0.16} />
      <Path d="M-9 -44Q-22 -60 -6 -68Q-14 -82 6 -84Q24 -80 14 -68Q26 -58 9 -44Z" fill={k.soft} opacity={0.55} />
      <Path d="M-68 26Q-34 4 -13 -42L-5 -38L3 -43L13 -42Q34 4 68 26Z" fill={night ? '#3B2721' : '#8D7263'} stroke={k.ink} strokeWidth={1.4} strokeLinejoin="round" />
      <Path d="M-13 -42L-5 -38L3 -43L13 -42L8 -34L0 -32L-8 -34Z" fill={EMBER} />
      <Path d="M-4 -33Q-10 -14 -18 -4M3 -33Q6 -20 17 -10Q24 -2 26 8" stroke={EMBER} strokeWidth={2.4} strokeLinecap="round" fill="none" />
      <Path d="M-24 -10L-34 10M-14 4L-22 20M30 0L42 16M12 6L16 20" stroke={k.ink} strokeWidth={0.9} opacity={0.6} fill="none" />
    </G>
  );
}

function Compass({ k }: { k: Ink }) {
  return (
    <G x={862} y={1525} opacity={0.8}>
      <Circle r={46} fill="none" stroke={k.ink} strokeWidth={1} />
      <Circle r={41} fill="none" stroke={k.ink} strokeWidth={0.5} />
      <Path d="M0 -60L8 -8L0 0L-8 -8ZM60 0L8 8L0 0L8 -8ZM0 60L-8 8L0 0L8 8ZM-60 0L-8 -8L0 0L-8 8Z" fill={k.paper} stroke={k.ink} strokeWidth={1} />
      <Path d="M0 -60L8 -8L0 0ZM60 0L8 8L0 0ZM0 60L-8 8L0 0ZM-60 0L-8 -8L0 0Z" fill={k.ink} />
    </G>
  );
}

type View2 = { x: number; y: number; z: number };
type Label = { s: Stop & { x: number; y: number }; tx: number; ty: number; anchor: 'start' | 'middle' | 'end'; size: number };

/** Coloca los nombres sin que se pisen: primero los importantes */
function layout(v: View2, vw: number, vh: number, km: number, nextId: string | null, compact: boolean, ix: number): { labels: Label[]; dots: (Stop & { x: number; y: number })[] } {
  const maxTier = compact ? 1 : v.z < 0.62 ? 1 : v.z < 1.15 ? 2 : 3;
  const px = (x: number) => (x - v.x) * v.z + vw / 2;
  const py = (y: number) => (y - v.y) * v.z + vh / 2;
  const boxes: [number, number, number, number][] = [];
  const me = pointAt(km);
  boxes.push([px(me.x) - 12, py(me.y) - 32, px(me.x) + 12, py(me.y) + 8]);
  const vis = STOP_POINTS.filter((q) => (q.tier <= maxTier || q.id === nextId) && px(q.x) > -140 && px(q.x) < vw + 140 && py(q.y) > -80 && py(q.y) < vh + 80);
  const order = [...vis].sort((a, b) => (a.id === nextId ? -1 : b.id === nextId ? 1 : a.tier - b.tier));
  for (const q of vis) boxes.push([px(q.x) - 9, py(q.y) - 22, px(q.x) + 9, py(q.y) + 5]);
  const labels: Label[] = [];
  for (const q of order) {
    const size = q.tier === 1 || q.id === nextId ? 14 : 12;
    const w = q.name.length * size * 0.56;
    const x = px(q.x), y = py(q.y);
    const opts: [number, number, Label['anchor']][] = [[x, y + size + 6, 'middle'], [x + 13, y, 'start'], [x - 13, y, 'end'], [x, y - 26, 'middle'], [x + 10, y + size + 4, 'start'], [x - 10, y + size + 4, 'end']];
    for (const [tx, ty, anchor] of opts) {
      const l = anchor === 'middle' ? tx - w / 2 : anchor === 'start' ? tx : tx - w;
      const b: [number, number, number, number] = [l - 2, ty - size, l + w + 2, ty + 4];
      const seen = x > ix && x < vw - ix;
      if (seen && (l < ix + 6 || l + w > vw - ix - 6)) continue;
      if (boxes.some((o) => b[0] < o[2] && b[2] > o[0] && b[1] < o[3] && b[3] > o[1])) continue;
      boxes.push(b);
      labels.push({ s: q, tx, ty, anchor, size });
      break;
    }
  }
  return { labels, dots: vis };
}

const OVER = 1.5;
const MAXZ = 4;

type Props = {
  width: number;
  height: number;
  km: number;
  nextId: string | null;
  /** Vista fija y pequeña para la portada */
  still?: boolean;
  zoom?: number;
  selectedId?: string | null;
  onSelect?: (s: Stop | null) => void;
  /** Alto que tapa la tarjeta de abajo: el mapa se puede subir por encima de ella */
  padBottom?: number;
};

export function JourneyMap({ width, height, km, nextId, still, zoom = 1.25, selectedId, onSelect, padBottom = 0 }: Props) {
  const fit = Math.min(width / W, (height - padBottom) / H);
  const minZ = fit * 0.98;
  const clamp = (v: View2): View2 => {
    const z = Math.max(minZ, Math.min(MAXZ, v.z));
    const hw = width / 2 / z, hh = height / 2 / z;
    return {
      z,
      x: hw * 2 >= W ? W / 2 : Math.max(hw, Math.min(W - hw, v.x)),
      y: hh * 2 - padBottom / z >= H ? H / 2 + padBottom / 2 / z : Math.max(hh, Math.min(H - hh + padBottom / z, v.y)),
    };
  };
  const at = (k: number, z: number): View2 => {
    const p = pointAt(k);
    return clamp({ x: p.x, y: p.y + padBottom / 2 / z, z });
  };
  const start = at(km, zoom);
  // `drawn` es lo pintado; `live` lo que ve el dedo. Al soltar se vuelve a pintar nítido.
  const [st, setSt] = useState({ drawn: start, live: start });
  const { drawn, live } = still ? { drawn: start, live: start } : st;
  const go = (v: View2) => {
    const c = clamp(v);
    setSt({ drawn: c, live: c });
  };

  const ref = useRef({ st, clamp, go, onSelect, width, height });
  Object.assign(ref.current, { st, clamp, go, onSelect, width, height });
  const g = useRef({ base: start, d0: 0, mx: 0, my: 0, n: 0, moved: false, lastTap: 0 });

  const pan = useMemo(() => {
    type T = readonly { readonly locationX: number; readonly locationY: number }[];
    const read = (ts: T) => {
      const [a, b] = ts;
      if (!b) return { x: a.locationX, y: a.locationY, d: 0 };
      return { x: (a.locationX + b.locationX) / 2, y: (a.locationY + b.locationY) / 2, d: Math.hypot(a.locationX - b.locationX, a.locationY - b.locationY) };
    };
    const rebase = (ts: T) => {
      const p = read(ts);
      Object.assign(g.current, { base: ref.current.st.live, d0: p.d, mx: p.x, my: p.y, n: ts.length });
    };
    const touches = (e: { nativeEvent: { touches: T; locationX: number; locationY: number } }) =>
      e.nativeEvent.touches?.length ? e.nativeEvent.touches.slice(0, 2) : [{ locationX: e.nativeEvent.locationX, locationY: e.nativeEvent.locationY }];
    const end = () => {
      const r = ref.current;
      if (g.current.moved) {
        r.go(r.st.live);
        return;
      }
      // Toque: elegir parada, o doble toque para acercar
      const v = r.st.live;
      const x = (g.current.mx - r.width / 2) / v.z + v.x, y = (g.current.my - r.height / 2) / v.z + v.y;
      const maxTier = v.z < 0.62 ? 1 : v.z < 1.15 ? 2 : 3;
      let best: Stop | null = null, bd = 30 / v.z;
      for (const q of STOP_POINTS) {
        const d = Math.hypot(q.x - x, q.y - 5 / v.z - y);
        if (q.tier <= maxTier && d < bd) { bd = d; best = q; }
      }
      const now = Date.now();
      if (!best && now - g.current.lastTap < 320) r.go({ x: v.x + (x - v.x) / 2, y: v.y + (y - v.y) / 2, z: v.z * 2 });
      g.current.lastTap = now;
      r.onSelect?.(best);
    };
    return PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (e) => {
        g.current.moved = false;
        rebase(touches(e));
      },
      onPanResponderMove: (e, gs) => {
        const ts = touches(e);
        if (ts.length !== g.current.n) return rebase(ts);
        if (!g.current.moved && ts.length < 2 && Math.hypot(gs.dx, gs.dy) < 6) return;
        g.current.moved = true;
        const p = read(ts), b = g.current.base, r = ref.current;
        const z = Math.max(0.05, Math.min(MAXZ, b.z * (p.d && g.current.d0 ? p.d / g.current.d0 : 1)));
        // El punto del mapa bajo los dedos se queda bajo los dedos
        const wx = (g.current.mx - r.width / 2) / b.z + b.x, wy = (g.current.my - r.height / 2) / b.z + b.y;
        const v = r.clamp({ z, x: 0, y: 0 });
        const next = r.clamp({ z: v.z, x: wx - (p.x - r.width / 2) / v.z, y: wy - (p.y - r.height / 2) / v.z });
        setSt((s) => {
          // Si el dedo se sale de lo pintado, se repinta sobre la marcha
          const far = Math.abs(next.x - s.drawn.x) * s.drawn.z > (r.width * (OVER - 1)) / 2 || Math.abs(next.y - s.drawn.y) * s.drawn.z > (r.height * (OVER - 1)) / 2 || next.z / s.drawn.z < 0.7;
          return { drawn: far ? next : s.drawn, live: next };
        });
      },
      onPanResponderRelease: end,
      onPanResponderTerminate: end,
    });
  }, []);

  const night = currentTheme() === 'dark';
  const k = night ? NIGHT : DAY;
  const over = still ? 1 : OVER;
  const sw = width * over, sh = height * over;
  const z = drawn.z;
  const me = pointAt(km);
  const { labels, dots } = useMemo(() => layout(drawn, width * over, height * over, km, nextId, !!still && z < 0.5, (width * (over - 1)) / 2), [drawn, width, height, km, nextId, still, over, z]);
  const done = useMemo(() => trail(0, km), [km]);
  const todo = useMemo(() => trail(km, TOTAL_KM), [km]);
  const u = 1 / z; // un píxel de pantalla, en unidades del mapa
  const iconS = (tier: number) => (tier === 1 ? 1 : 0.8) * Math.max(0.75, Math.min(1.35, 0.6 + z * 0.4)) * u;
  const rel = live.z / drawn.z;
  const left = width / 2 - (live.x - drawn.x) * live.z - sw / 2;
  const top = height / 2 - (live.y - drawn.y) * live.z - sh / 2;

  const drawing = (
    <Svg width={sw} height={sh} viewBox={`${drawn.x - sw / 2 / z} ${drawn.y - sh / 2 / z} ${sw / z} ${sh / z}`}>
      <Terrain night={night} />
      <Path d={todo} stroke={k.halo} strokeWidth={5 * u} fill="none" opacity={0.7} strokeLinecap="round" />
      <Path d={todo} stroke={k.road} strokeWidth={2.4 * u} strokeDasharray={`${6 * u} ${5 * u}`} fill="none" strokeLinecap="round" />
      <Path d={done} stroke={k.halo} strokeWidth={7 * u} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Path d={done} stroke={EMBER} strokeWidth={4 * u} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {dots.map((q) => {
        const past = q.km <= km;
        const s0 = iconS(q.tier) * 0.85;
        const hot = q.id === nextId || q.id === selectedId;
        return (
          <G key={q.id}>
            {q.id !== 'naur' ? (
              <Path d={ICONS[q.icon]} transform={`translate(${q.x - 12 * s0} ${q.y - 27 * s0}) scale(${s0})`} fill={FILLED[q.icon] === false ? 'none' : k.paper} stroke={hot ? EMBER : k.ink} strokeWidth={1.7} strokeLinejoin="round" strokeLinecap="round" />
            ) : null}
            <Circle cx={q.x} cy={q.y} r={(q.tier === 1 ? 4.2 : 3.2) * u} fill={past ? EMBER : k.paper} stroke={past ? k.paper : hot ? EMBER : k.ink} strokeWidth={1.5 * u} />
          </G>
        );
      })}
      {labels.map((l) => {
        const x = (l.tx - sw / 2) * u + drawn.x, y = (l.ty - sh / 2) * u + drawn.y;
        const hot = l.s.id === nextId || l.s.id === selectedId;
        const p = { x, y, fontFamily: SERIF, fontSize: l.size * u, fontWeight: (l.s.tier === 1 || hot ? '700' : '500') as '700' | '500', textAnchor: l.anchor };
        return (
          <G key={l.s.id}>
            <SvgText {...p} stroke={k.halo} strokeWidth={3.5 * u} strokeLinejoin="round" fill={k.halo}>{l.s.name}</SvgText>
            <SvgText {...p} fill={hot ? EMBER : k.ink}>{l.s.name}</SvgText>
          </G>
        );
      })}
      <Circle cx={me.x} cy={me.y} r={15 * u} fill={EMBER} opacity={0.2} />
      <Path d="M0 0Q-9 -11 -9 -18A9 9 0 0 1 9 -18Q9 -11 0 0Z" transform={`translate(${me.x} ${me.y}) scale(${u * 1.15})`} fill={EMBER} stroke={k.paper} strokeWidth={1.8} />
      <Circle cx={me.x} cy={me.y - 18 * 1.15 * u} r={3.6 * u} fill={k.paper} />
    </Svg>
  );

  if (still) return <View pointerEvents="none" style={{ width, height, overflow: 'hidden' }}>{drawing}</View>;

  return (
    <View
      style={{ width, height, overflow: 'hidden', backgroundColor: k.paper }}
    >
      <View {...pan.panHandlers} style={StyleSheet.absoluteFill} collapsable={false}>
        <View pointerEvents="none" style={{ position: 'absolute', left, top, width: sw, height: sh, transform: [{ scale: rel }] }}>
          {drawing}
        </View>
      </View>
      <View style={s.tools}>
        <Tool label="Acercar" onPress={() => go({ ...live, z: live.z * 1.6 })}><Plus size={20} color={C.text} /></Tool>
        <Tool label="Alejar" onPress={() => go({ ...live, z: live.z / 1.6 })}><Minus size={20} color={C.text} /></Tool>
        <Tool label="Ir a mi posición" onPress={() => go(at(km, Math.max(1.4, live.z)))}><LocateFixed size={20} color={C.lime} /></Tool>
      </View>
    </View>
  );
}

function Tool({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => [s.tool, pressed && { opacity: 0.7 }]}>
      {children}
    </Pressable>
  );
}

const s = themed(() =>
  StyleSheet.create({
    tools: { position: 'absolute', right: 12, top: 12, gap: 8 },
    tool: { width: 44, height: 44, borderRadius: 14, backgroundColor: C.card, borderWidth: 1, borderColor: C.line, alignItems: 'center', justifyContent: 'center' },
  }),
);
