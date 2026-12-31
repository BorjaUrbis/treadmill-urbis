import React, { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { StatsSection } from './Dashboard';
import { DataScreen } from './DataScreen';
import { Segmented } from './ui';

/** Estadísticas y tabla de sesiones, juntas en una pestaña */
export function ProgressScreen({ onOpenSettings }: { onOpenSettings: () => void }) {
  const [view, setView] = useState<'stats' | 'data'>('stats');
  return (
    <View style={{ flex: 1 }}>
      <View style={s.head}>
        <Segmented value={view} options={[['stats', 'Estadísticas'], ['data', 'Datos']]} onChange={setView} />
      </View>
      {view === 'stats' ? <StatsSection /> : <DataScreen onOpenSettings={onOpenSettings} />}
    </View>
  );
}

const s = StyleSheet.create({ head: { paddingHorizontal: 20, paddingTop: 10 } });
