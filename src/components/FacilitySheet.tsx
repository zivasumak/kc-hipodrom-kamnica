import { useDemo } from '../data/store';
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { getForecast } from '../data/club';
import { occupancy } from '../logic/occupancy';
import { color, states, ui } from '../theme';
import type { Facility } from '../types/club';
import { Button } from './Common';

type Props = {
  facility: Facility;
  day: number;
  slot: number;
  setSlot: (index: number) => void;
  close: () => void;
};

export function FacilitySheet({ facility, day, slot, setSlot, close }: Props) {
  const { bottom } = useSafeAreaInsets();
  const { sessions, plans } = useDemo();
  const forecast = getForecast(facility.id, day, sessions, plans);
  const offset = Math.min(38, Math.max(0, slot - 5));
  const current = forecast[slot];
  const status = occupancy(current, facility.capacity);
  const state = states[status];
  const peak = Math.max(facility.capacity, ...forecast.map((s) => s.count));

  return (
    <Modal transparent animationType="slide" onRequestClose={close}>
      <View style={styles.overlay}>
        <Pressable
          style={StyleSheet.absoluteFill}
          onPress={close}
          accessibilityLabel="Zapri podrobnosti"
        />
        <View style={[ui.column, styles.sheet]}>
          <ScrollView contentContainerStyle={{ padding: 20, paddingBottom: 20 + bottom, gap: 14 }}>
            <View style={styles.grabber} />
            <View style={ui.row}>
              <View style={{ flex: 1 }}>
                <Text style={[ui.eyebrow, { color: state.ink }]}>{state.label} · Demo</Text>
                <Text style={ui.title}>{facility.name}</Text>
                <Text style={ui.note}>
                  {facility.kind} · Kapaciteta konj: {facility.capacity}
                </Text>
              </View>
              <Pressable
                onPress={close}
                accessibilityRole="button"
                accessibilityLabel="Zapri"
                hitSlop={12}
              >
                <Text style={ui.title}>×</Text>
              </Pressable>
            </View>
            <Text style={ui.section}>Napoved zasedenosti</Text>
            <Text style={ui.note}>Za izbiro polurnega intervala se dotakni stolpca.</Text>
            <View style={styles.chart}>
              {forecast.slice(offset, offset + 10).map((s, index) => {
                const i = offset + index;
                const bar = states[occupancy(s, facility.capacity)];
                return (
                  <Pressable
                    key={s.time}
                    accessibilityRole="button"
                    accessibilityState={{ selected: i === slot }}
                    accessibilityLabel={s.time + ', ' + s.count + ', ' + bar.label}
                    onPress={() => setSlot(i)}
                    style={[styles.bar, i === slot && { backgroundColor: bar.fill }]}
                  >
                    <Text style={[ui.bold, { fontSize: 11 }]}>{s.count}</Text>
                    <View
                      style={{
                        height: 4 + (72 * s.count) / peak,
                        width: '65%',
                        borderRadius: 4,
                        backgroundColor: bar.border,
                      }}
                    />
                    <Text style={{ fontSize: 10 }} maxFontSizeMultiplier={1.2}>
                      {s.time.replace(':', '\n')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <View style={{ backgroundColor: state.fill, borderRadius: 12, padding: 14, gap: 5 }}>
              <Text style={[ui.bold, { color: state.ink }]}>
                {day}. maj · {current.time}–{forecast[slot + 1]?.time ?? '24:00'} · {current.count}{' '}
                / {facility.capacity}
              </Text>
              {current.session && (
                <Text style={ui.body}>
                  {current.session.name}
                  {current.session.exclusive ? ' · Izključna uporaba' : ' · Skupna uporaba'}
                </Text>
              )}
              {status === 'over' && (
                <Text style={[ui.bold, { color: state.ink }]}>
                  Napoved presega kapaciteto objekta.
                </Text>
              )}
            </View>
            <Text style={ui.note}>
              Napoved obiska ne pomeni rezervacije. Objekt je lahko rezerviran samo za izključni
              organizirani termin.
            </Text>
            <Button label="Razumem" onPress={close} />
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: '#19171166', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: 'white',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '90%',
  },
  grabber: {
    width: 42,
    height: 4,
    backgroundColor: color.line,
    borderRadius: 4,
    alignSelf: 'center',
  },
  chart: { flexDirection: 'row', gap: 2 },
  bar: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
    borderRadius: 6,
    paddingVertical: 6,
  },
});
