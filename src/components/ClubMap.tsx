import { useDemo } from '../data/store';
import { DayStrip } from './Controls';
import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, Pattern, Rect } from 'react-native-svg';
import { getForecast } from '../data/club';

import { occupancy } from '../logic/occupancy';
import { color, states, ui } from '../theme';
import type { Facility } from '../types/club';
import { FacilitySheet } from './FacilitySheet';

function Ground() {
  return (
    <>
      <Svg width="100%" height="100%" style={StyleSheet.absoluteFill} pointerEvents="none">
        <Defs>
          <Pattern id="dots" width={16} height={16} patternUnits="userSpaceOnUse">
            <Circle cx={8} cy={8} r={1} fill="#dcd8cf" />
          </Pattern>
        </Defs>
        <Rect width="100%" height="100%" fill="url(#dots)" />
        <Ellipse
          cx="50%"
          cy="59%"
          rx="40%"
          ry="18%"
          stroke="white"
          strokeWidth={11}
          opacity={0.65}
          fill="none"
        />
      </Svg>
      <Text style={{ position: 'absolute', top: 10, right: 12, fontSize: 11 }}>N ↑</Text>
      <Text style={{ position: 'absolute', bottom: 6, right: 15, fontSize: 9 }}>VHOD</Text>
      {['A', 'B'].map((name, i) => (
        <View
          key={name}
          style={[styles.stable, i === 1 && { left: '63%', top: '68%', width: '33%' }]}
        >
          {Array.from({ length: 5 - i }, (_, j) => (
            <View key={j} style={{ flex: 1, backgroundColor: '#efede8', borderRadius: 2 }} />
          ))}
          <Text style={styles.stableLabel}>HLEV {name}</Text>
        </View>
      ))}
    </>
  );
}

export function ClubMap() {
  const [day, setDay] = useState(14);
  const [slot, setSlot] = useState(33);
  const [selected, select] = useState<Facility>();
  const { places, sessions, plans } = useDemo();
  const times = getForecast('large', day, sessions, plans);
  return (
    <View style={ui.card}>
      <View>
        <Text style={ui.eyebrow}>Napovedana zasedenost · Demo</Text>
        <Text style={ui.section}>Zemljevid kluba</Text>
      </View>
      <DayStrip day={day} set={setDay} />
      <View
        style={[
          ui.row,
          { justifyContent: 'space-between', backgroundColor: color.paper, borderRadius: 12 },
        ]}
      >
        {[-1, 0, 1].map((step) => {
          if (!step)
            return (
              <Text key={0} style={ui.bold}>
                {day}. maj · {times[slot].time}
              </Text>
            );
          const disabled = !times[slot + step];
          return (
            <Pressable
              key={step}
              disabled={disabled}
              accessibilityRole="button"
              accessibilityLabel={step < 0 ? 'Pol ure prej' : 'Pol ure pozneje'}
              style={styles.arrow}
              onPress={() => setSlot(slot + step)}
            >
              <Text style={{ fontSize: 22, opacity: disabled ? 0.2 : 1 }}>
                {step < 0 ? '‹' : '›'}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={styles.surface}>
        <Ground />
        {places.slice(0, 5).map((f, index) => {
          const current = getForecast(f.id, day, sessions, plans)[slot];
          const state = states[occupancy(current, f.capacity)];
          return (
            <Pressable
              key={f.id}
              accessibilityRole="button"
              onPress={() => select(f)}
              accessibilityLabel={
                f.name + ', ' + state.label + ', ' + current.count + ' od ' + f.capacity
              }
              style={({ pressed }) => [
                styles.object,
                [styles.large, styles.small, styles.walker, styles.a, styles.b][index],
                { backgroundColor: state.fill, borderColor: state.border },
                pressed && ui.pressed,
              ]}
            >
              {f.id === 'walker' && <View style={styles.ring} />}
              <Text
                numberOfLines={2}
                adjustsFontSizeToFit
                style={[styles.name, { color: state.ink }]}
              >
                {f.name}
              </Text>
              <Text
                maxFontSizeMultiplier={1.2}
                style={[ui.body, { fontSize: 11, color: state.ink }]}
              >
                ● {current.count}/{f.capacity}
              </Text>
            </Pressable>
          );
        })}
      </View>
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        {places.slice(5).map((f) => {
          const current = getForecast(f.id, day, sessions, plans)[slot];
          return (
            <Pressable
              key={f.id}
              onPress={() => select(f)}
              style={[ui.card, { backgroundColor: states[occupancy(current, f.capacity)].fill }]}
            >
              <Text style={ui.bold}>
                {f.name} · {current.count}/{f.capacity}
              </Text>
            </Pressable>
          );
        })}
        {Object.values(states).map((s) => (
          <Text style={[ui.bold, { color: s.ink, fontSize: 11 }]} key={s.label}>
            ● {s.label}
          </Text>
        ))}
      </View>
      <Text style={ui.note}>
        Začasni podatki. Razmerje kaže napovedano število konj in kapaciteto, ne dejanske
        prisotnosti. Za podrobnosti izberi objekt.
      </Text>
      {selected && (
        <FacilitySheet
          facility={selected}
          day={day}
          slot={slot}
          setSlot={setSlot}
          close={() => select(undefined)}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  day: { flex: 1, minHeight: 52, borderRadius: 13, alignItems: 'center', justifyContent: 'center' },
  arrow: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  surface: {
    height: 315,
    borderRadius: 17,
    backgroundColor: '#efede8',
    overflow: 'hidden',
    borderColor: '#e2ded6',
    borderWidth: 1,
  },
  stable: {
    position: 'absolute',
    left: '5%',
    top: '44%',
    width: '42%',
    height: 42,
    backgroundColor: '#363633',
    borderRadius: 7,
    flexDirection: 'row',
    gap: 3,
    padding: 7,
  },
  stableLabel: { position: 'absolute', bottom: -16, fontSize: 9, letterSpacing: 1 },
  object: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    borderRadius: 13,
    borderWidth: 2,
    padding: 3,
    boxShadow: '0 4px 12px #1e281914',
  },
  name: { fontFamily: 'Bold', textAlign: 'center', fontSize: 11 },
  large: { left: '5%', top: '9%', width: '42%', height: '29%' },
  small: { left: '53%', top: '9%', width: '30%', height: '22%' },
  walker: { right: '4%', top: '35%', width: 88, height: 88, borderRadius: 44 },
  ring: {
    position: 'absolute',
    inset: 5,
    borderWidth: 1,
    borderStyle: 'dashed',
    borderRadius: 42,
    borderColor: '#786c8266',
  },
  a: { left: '5%', bottom: '8%', width: '26%', height: '25%', borderTopLeftRadius: 28 },
  b: { left: '34%', bottom: '7%', width: '26%', height: '24%', borderTopRightRadius: 28 },
});
