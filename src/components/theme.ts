/**
 * Tema de la app: paleta clara y oscura, sobria, con un único color de acento.
 * `C` es un objeto mutable: al cambiar de tema se reescriben sus valores y la app
 * se vuelve a montar, así que todo lo que lee `C` al pintar se actualiza.
 * Las hojas de estilo se crean con `themed(() => StyleSheet.create(...))` para que
 * se regeneren con la paleta nueva.
 */
export type ThemeMode = 'light' | 'dark';

type Palette = {
  bg: string;
  bg2: string;
  card: string;
  cardHi: string;
  line: string;
  text: string;
  sub: string;
  dim: string;
  /** acento principal */
  lime: string;
  /** acento secundario, apagado (semana, segundas series) */
  cyan: string;
  /** neutros con un toque de color para repartos */
  pink: string;
  orange: string;
  violet: string;
  danger: string;
  onAccent: string;
  accentSoft: string;
  overlay: string;
};

const LIGHT: Palette = {
  bg: '#F5EFE2',
  bg2: '#FBF7EE',
  card: '#FCF9F2',
  cardHi: '#EDE5D3',
  line: '#E0D6C1',
  text: '#2B2319',
  sub: '#6F6350',
  dim: '#9A8E79',
  lime: '#A8441A',
  cyan: '#5F7F80',
  pink: '#C2708A',
  orange: '#A97A22',
  violet: '#7A72B8',
  danger: '#B3362B',
  onAccent: '#FFFFFF',
  accentSoft: '#A8441A1A',
  overlay: '#0008',
};

const DARK: Palette = {
  bg: '#14110D',
  bg2: '#1A1612',
  card: '#1F1A15',
  cardHi: '#2A241D',
  line: '#352D24',
  text: '#F2E9D8',
  sub: '#B3A58D',
  dim: '#82765F',
  lime: '#E8814A',
  cyan: '#7FA0A2',
  pink: '#D58BA3',
  orange: '#D9A95A',
  violet: '#9C95D4',
  danger: '#EC7163',
  onAccent: '#1E0E05',
  accentSoft: '#E8814A22',
  overlay: '#000B',
};

export const PALETTES: Record<ThemeMode, Palette> = { light: LIGHT, dark: DARK };

export const C: Palette = { ...DARK };
/** Antes era un degradado; ahora es color plano (mismo color dos veces) */
export const GRAD: [string, string] = [DARK.lime, DARK.lime];
export const R = 20;
/** Letra con remates del sistema, para títulos y para el mapa */
export const SERIF = 'serif';

let version = 0;
let current: ThemeMode = 'dark';

export function applyTheme(mode: ThemeMode) {
  if (mode === current && version > 0) return;
  current = mode;
  Object.assign(C, PALETTES[mode]);
  GRAD[0] = C.lime;
  GRAD[1] = C.lime;
  version++;
}

export function currentTheme() {
  return current;
}

/** Hoja de estilos que se regenera cuando cambia el tema */
export function themed<T extends object>(factory: () => T): T {
  let cache: { v: number; val: T } | null = null;
  return new Proxy({} as T, {
    get(_t, key) {
      if (!cache || cache.v !== version) cache = { v: version, val: factory() };
      return (cache.val as Record<string | symbol, unknown>)[key];
    },
  });
}
