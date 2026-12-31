import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import { useStore } from '../lib/store';
import { cheer, etaDays, Journey, journey, kmTxt, LEGS, Stop, stopById, STOPS, TOTAL_KM } from '../lib/journey';
import { addDays, fromISODate, shortDate, todayISO } from '../lib/dates';
import { JourneyMap } from './map/JourneyMap';
import { Segmented } from './ui';
import { C, SERIF, themed } from './theme';

export function etaText(j: Journey, km: number): string | null {
  const d = etaDays(j, km);
  if (d === null || d > 20000) return null;
  const iso = addDays(todayISO(), d);
  const y = fromISODate(iso).getFullYear();
  return `${shortDate(iso)}${y !== fromISODate(todayISO()).getFullYear() ? ` ${y}` : ''}`;
}

export function MapScreen() {
  const { sessions, settings } = useStore();
  const [view, setView] = useState<'map' | 'stops'>('map');
  const [size, setSize] = useState({ w: 0, h: 0 });
  const [sel, setSel] = useState<Stop | null>(null);
  const j = journey(sessions, settings);

  return (
    <View style={{ flex: 1 }}>
      <View style={s.head}>
        <Segmented value={view} options={[['map', 'Mapa'], ['stops', 'Etapas']]} onChange={setView} />
      </View>
      {view === 'map' ? (
        <View style={{ flex: 1 }} onLayout={(e) => setSize({ w: Math.round(e.nativeEvent.layout.width), h: Math.round(e.nativeEvent.layout.height) })}>
          {size.w > 0 && size.h > 0 ? (
            <JourneyMap width={size.w} height={size.h} km={j.km} nextId={j.done ? null : j.next.id} selectedId={sel?.id} onSelect={setSel} padBottom={150} />
          ) : null}
          <View style={s.sheet}>{sel ? <StopInfo stop={sel} j={j} onClose={() => setSel(null)} /> : <Now j={j} />}</View>
        </View>
      ) : (
        <Stops j={j} />
      )}
    </View>
  );
}

function Now({ j }: { j: Journey }) {
  const c = cheer(j);
  return (
    <View>
      <Text style={s.title}>{c.title}</Text>
      <Text style={s.sub}>{c.sub}</Text>
      <View style={s.bar}><View style={[s.barOn, { width: `${j.done ? 100 : Math.max(2, j.legProgress * 100)}%` }]} /></View>
      <View style={s.ends}>
        <Text style={s.small}>{kmTxt(j.km)} km andados</Text>
        <Text style={s.small}>{kmTxt(TOTAL_KM - j.km)} km al final</Text>
      </View>
    </View>
  );
}

function StopInfo({ stop, j, onClose }: { stop: Stop; j: Journey; onClose: () => void }) {
  const d = stop.km - j.km;
  const eta = etaText(j, stop.km);
  return (
    <View>
      <View style={{ flexDirection: 'row' }}>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{stop.name}</Text>
          {stop.alt ? <Text style={s.alt}>{stop.alt}</Text> : null}
        </View>
        <Pressable accessibilityLabel="Cerrar" onPress={onClose} hitSlop={12} style={{ padding: 4 }}><X size={20} color={C.sub} /></Pressable>
      </View>
      <Text style={s.sub}>{stop.note}</Text>
      <View style={s.facts}>
        <Fact label={d > 0 ? 'Te quedan' : 'Lo pasaste hace'} value={`${kmTxt(Math.abs(d))} km`} />
        <Fact label="Desde Hobbiton" value={`${kmTxt(stop.km)} km`} />
        {d > 0 && eta ? <Fact label="A tu ritmo" value={eta} /> : stop.date ? <Fact label="Ellos llegaron" value={stop.date} /> : null}
      </View>
    </View>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <View style={{ flex: 1 }}>
      <Text style={s.small}>{label}</Text>
      <Text style={s.fact}>{value}</Text>
    </View>
  );
}

function Stops({ j }: { j: Journey }) {
  return (
    <ScrollView contentContainerStyle={{ padding: 20, paddingTop: 8, paddingBottom: 40 }}>
      {LEGS.map((l, li) => {
        const a = stopById(l.from).km, b = stopById(l.to).km;
        const list = STOPS.filter((x) => (li === 0 ? x.km >= a : x.km > a) && x.km <= b);
        return (
          <View key={l.name} style={{ marginBottom: 18 }}>
            <Text style={s.leg}>{l.name}</Text>
            <Text style={s.small}>{kmTxt(b - a)} km. Ellos tardaron {l.days} días{li === 2 ? ', en barca' : ''}.</Text>
            <View style={{ marginTop: 10 }}>
              {list.map((x) => {
                const past = x.km <= j.km, next = !j.done && x.id === j.next.id;
                const eta = past ? null : etaText(j, x.km);
                return (
                  <View key={x.id} style={s.stop}>
                    <View style={s.rail}>
                      <View style={[s.railLine, past && { backgroundColor: C.lime }]} />
                      <View style={[s.dot, past && { backgroundColor: C.lime, borderColor: C.lime }, next && { borderColor: C.lime }]}>
                        {past ? <Check size={10} color={C.onAccent} strokeWidth={3.5} /> : null}
                      </View>
                    </View>
                    <View style={{ flex: 1, paddingBottom: 16 }}>
                      <Text style={[s.stopName, next && { color: C.lime }]}>{x.name}</Text>
                      {x.alt ? <Text style={s.small}>{x.alt}</Text> : null}
                      {next ? <Text style={[s.sub, { marginTop: 4 }]}>{x.note}</Text> : null}
                    </View>
                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={s.stopKm}>{past ? `km ${kmTxt(x.km)}` : `faltan ${kmTxt(x.km - j.km)}`}</Text>
                      {eta ? <Text style={s.small}>{eta}</Text> : null}
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
        );
      })}
      <Text style={s.small}>
        Distancias aproximadas, medidas sobre el atlas de K. W. Fonstad. Las fechas de llegada salen de tus km al día de las últimas cuatro semanas.
      </Text>
    </ScrollView>
  );
}

const s = themed(() =>
  StyleSheet.create({
    head: { paddingHorizontal: 20, paddingVertical: 10 },
    sheet: { position: 'absolute', left: 12, right: 12, bottom: 12, backgroundColor: C.card, borderRadius: 20, borderWidth: 1, borderColor: C.line, padding: 16 },
    title: { color: C.text, fontSize: 19, lineHeight: 25, fontWeight: '700', fontFamily: SERIF },
    alt: { color: C.sub, fontSize: 13, marginTop: 1 },
    sub: { color: C.sub, fontSize: 14, lineHeight: 20, marginTop: 4 },
    small: { color: C.sub, fontSize: 12, lineHeight: 17 },
    bar: { height: 6, borderRadius: 3, backgroundColor: C.cardHi, marginTop: 12, overflow: 'hidden' },
    barOn: { height: 6, borderRadius: 3, backgroundColor: C.lime },
    ends: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 8 },
    facts: { flexDirection: 'row', gap: 10, marginTop: 12, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.line },
    fact: { color: C.text, fontSize: 16, fontWeight: '700', marginTop: 1 },
    leg: { color: C.text, fontSize: 20, fontWeight: '700', fontFamily: SERIF },
    stop: { flexDirection: 'row', gap: 12 },
    rail: { width: 18, alignItems: 'center' },
    railLine: { position: 'absolute', top: 4, bottom: -4, width: 2, backgroundColor: C.line },
    dot: { width: 18, height: 18, borderRadius: 9, marginTop: 2, borderWidth: 2, borderColor: C.dim, backgroundColor: C.bg, alignItems: 'center', justifyContent: 'center' },
    stopName: { color: C.text, fontSize: 16, fontWeight: '600', fontFamily: SERIF },
    stopKm: { color: C.text, fontSize: 13, fontWeight: '600', lineHeight: 22 },
  }),
);
