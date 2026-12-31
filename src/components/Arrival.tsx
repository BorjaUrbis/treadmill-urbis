import React, { useEffect, useState } from 'react';
import { Modal, StyleSheet, Text, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { useStore } from '../lib/store';
import { crossed, journey, kmTxt, Stop } from '../lib/journey';
import { JourneyMap } from './map/JourneyMap';
import { Button } from './ui';
import { C, SERIF, themed } from './theme';

/** Celebra las paradas que has alcanzado desde la última vez que miraste */
export function Arrival({ onOpenMap }: { onOpenMap: () => void }) {
  const { ready, sessions, settings, updateSettings } = useStore();
  const [got, setGot] = useState<Stop[]>([]);
  const j = journey(sessions, settings);
  const seen = settings.journeySeenKm;

  useEffect(() => {
    if (!ready || seen === j.km) return;
    const news = seen === null ? [] : crossed(seen, j.km);
    if (news.length) {
      setGot(news);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    }
    updateSettings({ journeySeenKm: j.km });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, seen, j.km]);

  const last = got[got.length - 1];
  if (!last) return null;
  const others = got.slice(0, -1).map((x) => x.name);
  const close = () => setGot([]);

  return (
    <Modal visible transparent animationType="fade" onRequestClose={close} statusBarTranslucent>
      <View style={s.bg}>
        <View style={s.card}>
          <JourneyMap still width={300} height={190} km={last.km} nextId={last.id} zoom={1.6} />
          <View style={s.body}>
            <Text style={s.title}>Has llegado {last.to}</Text>
            <Text style={s.sub}>{last.note}</Text>
            {others.length ? <Text style={s.sub}>De camino has pasado por {others.join(', ')}.</Text> : null}
            {!j.done ? <Text style={s.next}>Siguiente parada: {j.next.name}, a {kmTxt(j.toNext)} km.</Text> : null}
            <Button title="Ver en el mapa" onPress={() => { close(); onOpenMap(); }} style={{ marginTop: 16 }} />
            <Button title="Seguir andando" variant="ghost" onPress={close} style={{ marginTop: 8 }} />
          </View>
        </View>
      </View>
    </Modal>
  );
}

const s = themed(() =>
  StyleSheet.create({
    bg: { flex: 1, backgroundColor: C.overlay, alignItems: 'center', justifyContent: 'center' },
    card: { width: 302, borderRadius: 22, overflow: 'hidden', backgroundColor: C.card, borderWidth: 1, borderColor: C.line },
    body: { padding: 20 },
    title: { color: C.text, fontSize: 23, lineHeight: 29, fontWeight: '700', fontFamily: SERIF },
    sub: { color: C.sub, fontSize: 15, lineHeight: 21, marginTop: 6 },
    next: { color: C.text, fontSize: 14, lineHeight: 20, marginTop: 12 },
  }),
);
