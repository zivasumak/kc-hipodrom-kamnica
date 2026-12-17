import { Pressable, Text, TextInput, View } from 'react-native';
import { Icon } from './Icon';
import { ui, color } from '../theme';
import { shiftDay } from '../logic/tasks';
const visitDate = new Intl.DateTimeFormat('sl-SI', {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'Europe/Ljubljana',
});
const weekday = new Intl.DateTimeFormat('sl-SI', {
  weekday: 'long',
  timeZone: 'Europe/Ljubljana',
});
export function Times({
  labels,
  values,
  change,
}: {
  labels: string[];
  values: string[];
  change: (i: number, v: string) => void;
}) {
  return (
    <View style={ui.row}>
      {labels.map((label, i) => (
        <View key={label} style={{ flex: 1 }}>
          <Text style={ui.note}>{label}</Text>
          <TextInput
            accessibilityLabel={label}
            selectTextOnFocus
            keyboardType="number-pad"
            value={values[i]}
            placeholder="HH:MM"
            style={[ui.bold, { backgroundColor: color.paper, borderRadius: 12, padding: 12 }]}
            onChangeText={(s) => {
              const digits = s.replace(/\D/g, '').slice(0, 4);
              change(i, digits.length > 2 ? digits.slice(0, 2) + ':' + digits.slice(2) : digits);
            }}
          />
        </View>
      ))}
    </View>
  );
}

export function DayPicker({
  day,
  first,
  days,
  minimum,
  setDay,
}: {
  day: string;
  first: string;
  days?: string[];
  minimum?: string;
  setDay: (day: string) => void;
}) {
  const index = day === first ? 0 : day === shiftDay(first, 1) ? 1 : -1;
  const date = new Date(day);
  const adjacent = (step: number) => (days ? days[days.indexOf(day) + step] : shiftDay(day, step));
  const before = adjacent(-1),
    after = adjacent(1);
  return (
    <PickerRow
      labels={['Prejšnji dan', 'Naslednji dan']}
      previous={before && (!minimum || before >= minimum) ? () => setDay(before) : undefined}
      following={after && (!minimum || after >= minimum) ? () => setDay(after) : undefined}
    >
      <View
        accessibilityLiveRegion="polite"
        style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}
      >
        <Text style={[ui.eyebrow, { color: color.olive }]}>
          {index === 0 ? 'Danes' : index === 1 ? 'Jutri' : weekday.format(date)}
        </Text>
        <Text style={[ui.bold, { textAlign: 'center' }]}>{visitDate.format(date)}</Text>
      </View>
    </PickerRow>
  );
}

export function PickerRow({
  labels,
  previous,
  following,
  children,
}: {
  labels: [string, string];
  previous?: () => void;
  following?: () => void;
  children: React.ReactNode;
}) {
  function arrow(step: -1 | 1) {
    const next = step < 0 ? previous : following;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={labels[step < 0 ? 0 : 1]}
        accessibilityState={{ disabled: !next }}
        disabled={!next}
        onPress={next}
        style={({ pressed }) => ({
          width: 44,
          height: 44,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: !next ? 0.22 : pressed ? 0.55 : 1,
          transform: [{ scaleX: step }],
        })}
      >
        <Icon name="arrow" ink={color.olive} />
      </Pressable>
    );
  }
  return (
    <View style={[ui.row, { backgroundColor: color.paper, borderRadius: 14, gap: 0 }]}>
      {arrow(-1)}
      {children}
      {arrow(1)}
    </View>
  );
}
