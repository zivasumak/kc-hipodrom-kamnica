import { memo, useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import {
  GestureDetector,
  GestureStateManager,
  useManualGesture,
} from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN, scheduleOnUI } from 'react-native-worklets';
import { ui, color } from '../theme';
import { move, initial, contains, focus, layerTransform, type Camera } from '../logic/map';
import type { Place } from '../logic/occupancy';
import { MapDrawing } from './MapDrawing';

const center = { x: 600, y: 800 };
type Content = { places: Place[]; index: number };

// Celoten zemljevid zapolni tudi robove, ki pri premiku pridejo v pogled.
// Na povečavi dodamo oster izrez velikosti zaslona, brez ogromne teksture.
const Layer = memo(function Layer({
  base,
  camera,
  width,
  places,
  index,
}: Content & {
  base: Camera;
  camera: SharedValue<Camera>;
  width: SharedValue<number>;
}) {
  const style = useAnimatedStyle(() => ({
    transform: layerTransform(base, camera.value, width.value),
  }));
  return (
    <Animated.View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { transformOrigin: 'left top' }, style]}
    >
      <MapDrawing places={places} index={index} camera={base} />
    </Animated.View>
  );
});

export function MapViewport({ places, index, select }: Content & { select: (id: number) => void }) {
  const [settled, commit] = useState(initial);
  const camera = useSharedValue(initial);
  const width = useSharedValue(1);
  const previous = useSharedValue<ReturnType<typeof focus> | null>(null);
  const tapping = useSharedValue(false);

  function pick(x: number, y: number) {
    const target = places.find((p) => p.day.length && contains(p, x, y));
    if (target) select(target.id);
  }

  // Ena gesta za en ali dva prsta. Ob menjavi števila prstov obnovimo
  // sidro, da premik težišča ne premakne samega zemljevida.
  const gesture = useManualGesture({
    onTouchesDown(e) {
      'worklet';
      const point = focus(e.allTouches, width.value);
      previous.value = point;
      tapping.value = point.count === 1;
      if (point.count === 2 || camera.value.zoom > 1) GestureStateManager.activate(e.handlerTag);
    },
    onTouchesMove(e) {
      'worklet';
      if (!e.allTouches.length) return;
      const next = focus(e.allTouches, width.value);
      const last = previous.value;
      if (!last || last.count !== next.count) {
        previous.value = next;
        return;
      }
      if (tapping.value && (Math.hypot(next.x - last.x, next.y - last.y) * width.value) / 1200 < 6)
        return;
      tapping.value = false;
      if (next.count === 1 && camera.value.zoom === 1) {
        GestureStateManager.fail(e.handlerTag);
        return;
      }
      previous.value = next;
      const scale = last.distance > 1 && next.distance > 1 ? next.distance / last.distance : 1;
      camera.value = move(camera.value, last, next, scale);
    },
    onTouchesUp(e) {
      'worklet';
      if (e.numberOfTouches > 0) {
        const left = e.allTouches.filter((t) => !e.changedTouches.some((c) => c.id === t.id));
        previous.value = left.length ? focus(left, width.value) : null;
        return;
      }
      const point = previous.value;
      const c = camera.value;
      if (tapping.value && point) {
        scheduleOnRN(pick, c.x + point.x / c.zoom, c.y + point.y / c.zoom);
      } else {
        scheduleOnRN(commit, c);
      }
      previous.value = null;
      GestureStateManager.deactivate(e.handlerTag);
    },
    onTouchesCancel(e) {
      'worklet';
      previous.value = null;
      scheduleOnRN(commit, camera.value);
      GestureStateManager.fail(e.handlerTag);
    },
  });

  function changeZoom(button: number) {
    'worklet';
    const next =
      button === 1 ? initial : move(camera.value, center, center, button === 2 ? 2 : 0.5);
    camera.value = next;
    scheduleOnRN(commit, next);
  }
  return (
    <>
      <GestureDetector gesture={gesture} touchAction={settled.zoom > 1 ? 'none' : 'pan-y'}>
        <View
          collapsable={false}
          style={{ aspectRatio: 3 / 4, width: '100%', overflow: 'hidden', borderRadius: 18 }}
          onLayout={(e) => {
            width.value = Math.max(1, e.nativeEvent.layout.width);
          }}
        >
          <Layer places={places} index={index} base={initial} camera={camera} width={width} />
          {settled.zoom > 1 && (
            <Layer places={places} index={index} base={settled} camera={camera} width={width} />
          )}
        </View>
      </GestureDetector>
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        {['−', 'Celoten klub', '+'].map((label, i) => (
          <Pressable
            key={label}
            accessibilityRole="button"
            accessibilityLabel={['Pomanjšaj', label, 'Povečaj'][i]}
            style={{
              minWidth: 48,
              minHeight: 44,
              backgroundColor: color.paper,
              borderRadius: 14,
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: 12,
            }}
            onPress={() => scheduleOnUI(changeZoom, i)}
          >
            <Text style={i === 1 ? ui.bold : ui.section}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}
