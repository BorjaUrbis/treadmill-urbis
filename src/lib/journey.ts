import { Session, Settings } from './types';
import { addDays, todayISO } from './dates';
import { fmt } from './calc';

/**
 * La ruta a pie de Hobbiton al Orodruin.
 * Las distancias son millas acumuladas desde Hobbiton, según las tablas de caminantes
 * hechas a partir del atlas de K. W. Fonstad (total: 1.779 millas ≈ 2.863 km).
 * Son mediciones sobre mapa: aproximadas.
 */
const KM = 1.609344;

export type Icon = 'house' | 'tree' | 'river' | 'tomb' | 'inn' | 'reeds' | 'ruin' | 'bridge' | 'stone' | 'haven' | 'peak' | 'gate' | 'cave' | 'lake' | 'gold' | 'boat' | 'pillars' | 'falls' | 'crag' | 'cross' | 'tower' | 'stairs' | 'fire' | 'ash';

export type Stop = {
  id: string;
  km: number;
  /** Nombre élfico si lo tiene; si no, en castellano */
  name: string;
  /** El otro nombre por el que se conoce */
  alt?: string;
  /** Con artículo, para las frases: "llegar a…" */
  to: string;
  /** Fecha del viaje original */
  date?: string;
  note: string;
  icon: Icon;
  /** 1 = se ve siempre; 2 y 3 aparecen al acercar */
  tier: 1 | 2 | 3;
};

const S = (mile: number, id: string, name: string, alt: string | undefined, to: string, date: string | undefined, icon: Icon, tier: 1 | 2 | 3, note: string): Stop => ({
  id, km: Math.round(mile * KM * 10) / 10, name, alt, to, date, icon, tier, note,
});

export const STOPS: Stop[] = [
  S(0, 'hobbiton', 'Hobbiton', 'Bolsón Cerrado', 'a Hobbiton', '23 sep', 'house', 1, 'La puerta de casa. Todo cuesta abajo, de momento.'),
  S(46, 'woodhall', 'Casa del Bosque', undefined, 'a Casa del Bosque', '24 sep', 'tree', 3, 'Caminos de campo y las primeras noches al raso.'),
  S(63, 'maggot', 'Granja de Maggot', undefined, 'a la granja de Maggot', '25 sep', 'house', 3, 'Tierra de setas. Cuidado con los perros.'),
  S(70, 'baranduin', 'Baranduin', 'Río Brandivino', 'al Baranduin, el río Brandivino', '25 sep', 'river', 1, 'Se cruza en balsa. Al otro lado se acaba la Comarca de siempre.'),
  S(75, 'oldforest', 'Bosque Viejo', undefined, 'al Bosque Viejo', '26 sep', 'tree', 2, 'Aquí los senderos no van a donde tú quieres.'),
  S(98, 'bombadil', 'Casa de Tom Bombadil', undefined, 'a casa de Tom Bombadil', '26 sep', 'house', 2, 'Techo, cena y dos noches de descanso.'),
  S(115, 'tyrn', 'Tyrn Gorthad', 'Quebradas de los Túmulos', 'a Tyrn Gorthad, los Túmulos', '28 sep', 'tomb', 2, 'Colinas peladas, piedras en pie y niebla. No te sientes.'),
  S(135, 'bree', 'Bree', 'El Poney Pisador', 'a El Poney Pisador, en Bree', '29 sep', 'inn', 1, 'Primera gran parada: posada, cerveza y cama.'),
  S(173, 'moscagua', 'Pantanos de Moscagua', undefined, 'a los pantanos de Moscagua', undefined, 'reeds', 2, 'Cuarenta kilómetros de barro y mosquitos.'),
  S(240, 'amonsul', 'Amon Sûl', 'Cima de los Vientos', 'a Amon Sûl, la Cima de los Vientos', '6 oct', 'ruin', 1, 'Una colina sola con una corona de ruinas. Se ve todo, y te ven.'),
  S(358, 'mitheithel', 'Mitheithel', 'El Último Puente', 'al Mitheithel, el Último Puente', '13 oct', 'bridge', 2, 'Tres arcos de piedra y no hay otro paso en leguas.'),
  S(393, 'trolls', 'Los Trolls de Piedra', undefined, 'a los Trolls de Piedra', '18 oct', 'stone', 3, 'Un claro con tres viejos conocidos de la familia.'),
  S(450, 'bruinen', 'Bruinen', 'Vado del Sonorona', 'al vado del Bruinen', '20 oct', 'river', 2, 'El último vado antes de estar a salvo.'),
  S(458, 'imladris', 'Imladris', 'Rivendel', 'a Imladris, Rivendel', '20 oct', 'haven', 1, 'Primer gran tramo hecho. Ellos se quedaron aquí dos meses.'),
  S(690, 'eregion', 'Eregion', 'Acebeda', 'a Eregion, la tierra de los acebos', '8 ene', 'ruin', 2, 'Acebos y piedras que recuerdan a sus herreros.'),
  S(742, 'caradhras', 'Caradhras', 'Cuerno Rojo', 'al pie del Caradhras', '11 ene', 'peak', 1, 'Demasiada nieve. Toca darse la vuelta y buscar otro camino.'),
  S(798, 'durin', 'Hadhodrond', 'Puertas de Moria', 'a las Puertas de Moria', '13 ene', 'gate', 1, 'Desde aquí se va por debajo. Lleva luz.'),
  S(839.3, 'puente', 'Khazad-dûm', 'El Puente', 'al Puente de Khazad-dûm', '15 ene', 'cave', 2, 'Estrecho, sin barandilla y sin fondo. Paso firme.'),
  S(841.5, 'kheled', 'Kheled-zâram', 'Lago Espejo', 'al Kheled-zâram, el Lago Espejo', '15 ene', 'lake', 3, 'Aire libre otra vez.'),
  S(856, 'nimrodel', 'Nimrodel', undefined, 'al arroyo Nimrodel', '15 ene', 'river', 3, 'Agua fría para los pies cansados.'),
  S(906, 'cerin', 'Cerin Amroth', undefined, 'a Cerin Amroth', '16 ene', 'gold', 3, 'Una loma con hierba verde en pleno invierno.'),
  S(920, 'caras', 'Caras Galadhon', 'Lothlórien', 'a Caras Galadhon, en Lothlórien', '17 ene', 'gold', 1, 'La ciudad en los árboles. Ellos descansaron un mes.'),
  S(1020, 'pardas', 'Tierras Pardas', undefined, 'a las Tierras Pardas', undefined, 'boat', 2, 'Orillas vacías. Este tramo ellos lo hicieron en barca; tú, a pie.'),
  S(1070, 'limclaro', 'Limclaro', undefined, 'a la boca del Limclaro', undefined, 'river', 3, 'Un afluente por la derecha y el Anduin que se ensancha.'),
  S(1267, 'sarn', 'Sarn Gebir', 'Los rápidos', 'a los rápidos de Sarn Gebir', '23 feb', 'river', 2, 'Aquí hasta ellos tuvieron que bajarse y andar.'),
  S(1288, 'argonath', 'Argonath', 'Las Puertas de los Reyes', 'a los Argonath', '25 feb', 'pillars', 1, 'La antigua frontera del norte, tallada en la roca.'),
  S(1309, 'rauros', 'Parth Galen', 'Saltos de Rauros', 'a Parth Galen, sobre los saltos de Rauros', '26 feb', 'falls', 1, 'A partir de aquí ya solo siguen dos.'),
  S(1317, 'emyn', 'Emyn Muil', undefined, 'a los riscos de Emyn Muil', '29 feb', 'crag', 2, 'Piedra afilada y vueltas en círculo.'),
  S(1411, 'cienagas', 'Ciénaga de los Muertos', undefined, 'a la Ciénaga de los Muertos', '1 mar', 'reeds', 1, 'No sigas las luces.'),
  S(1475, 'morannon', 'Morannon', 'La Puerta Negra', 'al Morannon, la Puerta Negra', '5 mar', 'gate', 1, 'Cerrada. Habrá que dar un rodeo por el sur.'),
  S(1499, 'ithilien', 'Ithilien', undefined, 'a Ithilien', '7 mar', 'tree', 2, 'Tomillo, laurel y un guiso de conejo que se hizo famoso.'),
  S(1533, 'henneth', 'Henneth Annûn', 'Ventana del Sol Poniente', 'a Henneth Annûn', '7 mar', 'falls', 2, 'Un refugio detrás de una cortina de agua.'),
  S(1590, 'cruce', 'La Encrucijada', undefined, 'a la Encrucijada', '10 mar', 'cross', 2, 'Cuatro caminos. El tuyo es el del este.'),
  S(1593, 'morgul', 'Minas Morgul', 'antes, Minas Ithil', 'a Minas Morgul', '10 mar', 'tower', 1, 'Pasa deprisa y sin mirar.'),
  S(1600, 'torech', 'Torech Ungol', 'Las Escaleras', 'a Torech Ungol, tras las Escaleras', '12 mar', 'stairs', 3, 'Dos escaleras y un túnel que huele fatal.'),
  S(1613, 'cirith', 'Cirith Ungol', undefined, 'a la torre de Cirith Ungol', '14 mar', 'tower', 1, 'El paso alto. Ya estás dentro.'),
  S(1680, 'durthang', 'Durthang', undefined, 'al camino de Durthang', '18 mar', 'tower', 3, 'Mal sitio para que te confundan con la tropa.'),
  S(1698, 'carach', 'Carach Angren', undefined, 'a Carach Angren', '18 mar', 'gate', 2, 'El desfiladero que abre la llanura de Gorgoroth.'),
  S(1747, 'gorgoroth', 'Gorgoroth', undefined, 'al desvío de Gorgoroth', '22 mar', 'ash', 2, 'Se deja el camino. Todo recto hacia el fuego.'),
  S(1775, 'orodruin', 'Orodruin', 'Monte del Destino', 'al pie del Orodruin', '24 mar', 'fire', 2, 'Solo queda subir.'),
  S(1779, 'naur', 'Sammath Naur', 'Las Grietas del Destino', 'a Sammath Naur', '25 mar', 'fire', 1, 'Fin del camino. Suéltalo ya.'),
];

export const TOTAL_KM = STOPS[STOPS.length - 1].km;

/** Los cuatro grandes tramos, con los días que tardaron ellos */
export const LEGS = [
  { name: 'De Hobbiton a Imladris', from: 'hobbiton', to: 'imladris', days: 27 },
  { name: 'De Imladris a Lothlórien', from: 'imladris', to: 'caras', days: 23 },
  { name: 'Por el Anduin hasta Rauros', from: 'caras', to: 'rauros', days: 10 },
  { name: 'De Rauros al Orodruin', from: 'rauros', to: 'naur', days: 29 },
];

export const stopById = (id: string) => STOPS.find((x) => x.id === id)!;

export type Journey = {
  km: number;
  pct: number;
  done: boolean;
  last: Stop;
  next: Stop;
  toNext: number;
  /** 0..1 entre la última parada y la siguiente */
  legProgress: number;
  /** km al día de las últimas 4 semanas */
  pace: number;
};

export function journeyKm(sessions: Session[], settings: Settings): number {
  const from = settings.journeyStart || '';
  const km = sessions.filter((x) => x.date >= from).reduce((a, x) => a + x.distanceKm, 0);
  return Math.round(km * 100) / 100;
}

export function journeyAt(km: number): Omit<Journey, 'pace'> {
  const k = Math.max(0, Math.min(TOTAL_KM, km));
  const done = km >= TOTAL_KM;
  let i = 0;
  while (i < STOPS.length - 2 && STOPS[i + 1].km <= k) i++;
  const last = done ? STOPS[STOPS.length - 1] : STOPS[i];
  const next = STOPS[i + 1];
  return { km: k, pct: (k / TOTAL_KM) * 100, done, last, next, toNext: Math.max(0, next.km - k), legProgress: (k - STOPS[i].km) / (next.km - STOPS[i].km) };
}

export function journey(sessions: Session[], settings: Settings, today = todayISO()): Journey {
  const from = addDays(today, -27);
  const recent = sessions.filter((x) => x.date >= from && x.date <= today);
  const first = sessions.reduce((m, x) => (x.date < m ? x.date : m), today);
  // Si llevas menos de 4 semanas, se divide solo entre los días que llevas
  let days = 28;
  if (first > from) {
    days = 1;
    while (days < 28 && addDays(first, days) <= today) days++;
  }
  const pace = recent.reduce((a, x) => a + x.distanceKm, 0) / Math.max(7, days);
  return { ...journeyAt(journeyKm(sessions, settings)), pace };
}

export const kmTxt = (v: number) => fmt(v, v < 100 ? 1 : 0);

/** El grito de ánimo según lo cerca que estés */
export function cheer(j: Omit<Journey, 'pace'>): { title: string; sub: string } {
  if (j.done) return { title: 'Lo has conseguido', sub: 'De Hobbiton a Sammath Naur, andando. Ya puedes soltarlo.' };
  const left = kmTxt(j.toNext);
  if (j.toNext <= 3) return { title: `¡Estás a nada de llegar ${j.next.to}!`, sub: `${left} km. Eso lo haces hoy.` };
  if (j.toNext <= 10) return { title: `Venga, va, que casi llegas ${j.next.to}`, sub: `Te quedan ${left} km, una buena sesión.` };
  if (j.toNext <= 30) return { title: `Ya te acercas ${j.next.to}`, sub: `Te quedan ${left} km. No aflojes.` };
  if (j.legProgress < 0.15) return { title: `Dejas atrás ${j.last.name}`, sub: `Ahora toca ir ${j.next.to}: ${left} km.` };
  return { title: `Rumbo ${j.next.to}`, sub: `Te quedan ${left} km. Paso a paso.` };
}

/** Fecha en la que llegarías a un km al ritmo de las últimas semanas */
export function etaDays(j: Journey, km: number): number | null {
  if (j.pace <= 0 || km <= j.km) return null;
  return Math.ceil((km - j.km) / j.pace);
}

/** Paradas cruzadas entre dos posiciones */
export function crossed(fromKm: number, toKm: number): Stop[] {
  return STOPS.filter((x) => x.km > fromKm && x.km <= toKm);
}
