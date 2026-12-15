import { useState, type ReactNode } from 'react';
import {
  View,
  Text,
  Pressable,
  Modal,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Switch,
} from 'react-native';
import { color, ui } from '../theme';
import { Button } from './Common';
import { Icon, type SymbolName } from './Icon';
import { days } from '../data/demo';

export function Title({
  caption,
  title,
  children,
}: {
  caption: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <View style={[ui.row, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
      <View>
        <Text style={ui.eyebrow}>{caption}</Text>
        <Text style={ui.title}>{title}</Text>
      </View>
      {children}
    </View>
  );
}
export function Action({
  label,
  run,
  kind = 'light',
  icon,
}: {
  label: string;
  run: () => void;
  kind?: 'dark' | 'light' | 'olive' | 'danger';
  icon?: SymbolName;
}) {
  const ink = kind === 'danger' ? '#9e4335' : kind === 'light' ? color.ink : 'white';
  return (
    <Pressable
      accessibilityRole="button"
      onPress={run}
      style={({ pressed }) => [
        ui.row,
        {
          backgroundColor:
            kind === 'dark' ? color.ink : kind === 'olive' ? color.olive : color.paper,
          borderRadius: 12,
          paddingHorizontal: 12,
          minHeight: 44,
          justifyContent: 'center',
          gap: 5,
        },
        pressed && ui.pressed,
      ]}
    >
      {icon && <Icon name={icon} ink={ink} size={16} />}
      <Text style={[ui.bold, { fontSize: 12, color: ink, flexShrink: 1 }]}>{label}</Text>
    </Pressable>
  );
}
export function Row({
  title,
  sub,
  run,
  icon,
  children,
}: {
  title: string;
  sub?: string;
  run?: () => void;
  icon?: SymbolName;
  children?: ReactNode;
}) {
  return (
    <Pressable
      disabled={!run}
      accessibilityRole={run ? 'button' : undefined}
      onPress={run}
      style={({ pressed }) => [
        ui.row,
        { paddingVertical: 10, minHeight: 48, borderTopWidth: 1, borderColor: color.line },
        pressed && ui.pressed,
      ]}
    >
      {icon && <Icon name={icon} />}
      <View style={{ flex: 1 }}>
        <Text style={ui.bold}>{title}</Text>
        {!!sub && <Text style={ui.note}>{sub}</Text>}
      </View>
      {children}
      {run && <Icon name="chevron" size={16} ink={color.muted} />}
    </Pressable>
  );
}
export function Tag({ value }: { value: string }) {
  const done = ['Opravljeno', 'Aktiven', 'V izmeni'].includes(value);
  return (
    <Text
      style={[
        ui.bold,
        {
          fontSize: 11,
          paddingVertical: 5,
          paddingHorizontal: 8,
          borderRadius: 9,
          overflow: 'hidden',
          color: done ? color.olive : '#76583b',
          backgroundColor: done ? '#e6ebdf' : '#f3eae1',
        },
      ]}
    >
      {value}
    </Text>
  );
}
export function Dialog({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  return (
    <Modal animationType="fade" transparent onRequestClose={close}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, justifyContent: 'center', backgroundColor: '#17151277', padding: 16 }}
      >
        <Pressable
          style={{ position: 'absolute', inset: 0 }}
          accessibilityLabel="Zapri ozadje"
          onPress={close}
        />
        <View style={[ui.column, ui.card, { maxHeight: '90%' }]}>
          <View style={ui.row}>
            <Text style={[ui.section, { flex: 1 }]}>{title}</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Zapri"
              onPress={close}
              hitSlop={12}
            >
              <Icon name="close" />
            </Pressable>
          </View>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            contentContainerStyle={{ gap: 14, paddingBottom: 8 }}
          >
            {children}
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export function Chips({
  values,
  value,
  select,
}: {
  values: string[];
  value: string;
  select: (x: string) => void;
}) {
  return (
    <View style={[ui.row, { gap: 6, flexWrap: 'wrap' }]}>
      {values.map((v) => (
        <Pressable
          accessibilityRole="button"
          accessibilityState={{ selected: v === value }}
          key={v}
          onPress={() => select(v)}
          style={{
            padding: 10,
            borderWidth: 1,
            borderColor: color.line,
            backgroundColor: value === v ? color.ink : 'white',
            borderRadius: 22,
          }}
        >
          <Text style={[ui.bold, { fontSize: 12, color: v === value ? 'white' : color.ink }]}>
            {v}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export function DayStrip({ day, set }: { day: number; set: (v: number) => void }) {
  return (
    <View style={[ui.row, { gap: 5 }]}>
      {days.map((d) => (
        <Pressable
          key={d.date}
          accessibilityRole="button"
          accessibilityState={{ selected: d.date === day }}
          onPress={() => set(d.date)}
          style={{
            flex: 1,
            alignItems: 'center',
            paddingVertical: 8,
            backgroundColor: d.date === day ? color.ink : 'white',
            borderRadius: 13,
          }}
        >
          <Text style={[ui.bold, { fontSize: 10, color: d.date === day ? 'white' : color.muted }]}>
            {d.label}
          </Text>
          <Text style={[ui.section, { color: d.date === day ? 'white' : color.ink }]}>
            {d.date}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
export type Field = [
  key: string,
  label: string,
  initial: string,
  options?:
    | string[]
    | 'toggle'
    | 'long'
    | 'numeric'
    | { dropdown: { value: string; label: string }[] },
];
export const dateField = (day: number): Field => [
  'day',
  'Datum · maj',
  String(day),
  days.map((d) => String(d.date)),
];
export function Form({
  fields,
  save,
  busy = false,
  label = 'Shrani',
  children,
}: {
  fields: Field[];
  save: (v: Record<string, string>) => string | void;
  busy?: boolean;
  label?: string;
  children?: ReactNode;
}) {
  const [values, set] = useState<Record<string, string>>(() =>
    Object.fromEntries(fields.map(([k, , v]) => [k, v])),
  );
  const [error, setError] = useState('');
  const [expanded, setExpanded] = useState<string>();
  return (
    <View style={{ gap: 14 }} pointerEvents={busy ? 'none' : 'auto'}>
      {fields.map(([key, title, , options]) => {
        const update = (s: string) => {
          set({ ...values, [key]: s });
          setError('');
        };
        return (
          <View key={key} style={{ gap: 6 }}>
            <Text style={ui.bold}>{title}</Text>
            {Array.isArray(options) ? (
              <Chips values={options} value={values[key]} select={update} />
            ) : typeof options === 'object' ? (
              <>
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: expanded === key }}
                  onPress={() => setExpanded(expanded === key ? undefined : key)}
                  style={[ui.row, { backgroundColor: color.paper, padding: 12, borderRadius: 12 }]}
                >
                  <Text style={[ui.body, { flex: 1 }]}>
                    {options.dropdown.find((item) => item.value === values[key])?.label}
                  </Text>
                  <Text style={ui.bold}>{expanded === key ? '▴' : '▾'}</Text>
                </Pressable>
                {expanded === key &&
                  options.dropdown.map(({ value, label }) => (
                    <Action
                      key={value}
                      label={label}
                      kind={value === values[key] ? 'dark' : 'light'}
                      run={() => {
                        update(value);
                        setExpanded(undefined);
                      }}
                    />
                  ))}
              </>
            ) : options === 'toggle' ? (
              <Switch
                accessibilityLabel={title}
                value={values[key] === 'true'}
                onValueChange={(v) => update(String(v))}
                trackColor={{ true: color.olive }}
              />
            ) : (
              <TextInput
                editable={!busy}
                inputMode={options === 'numeric' ? 'numeric' : undefined}
                accessibilityLabel={title}
                value={values[key]}
                onChangeText={update}
                multiline={options === 'long'}
                style={[
                  ui.body,
                  {
                    backgroundColor: color.paper,
                    padding: 12,
                    borderColor: color.line,
                    borderWidth: 1,
                    borderRadius: 12,
                    minHeight: options === 'long' ? 85 : 46,
                  },
                ]}
              />
            )}
          </View>
        );
      })}
      {children}
      {!!error && (
        <Text accessibilityRole="alert" style={{ color: '#a03d32' }}>
          {error}
        </Text>
      )}
      <Button
        label={busy ? 'Shranjujem …' : label}
        disabled={busy}
        onPress={() =>
          setError(
            save(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim()]))) || '',
          )
        }
      />
    </View>
  );
}

type TimelineProps = {
  time: string;
  title: string;
  subtitle: string;
  duration?: number;
  status?: string;
  run: () => void;
};
export function TimelineRow({ time, title, subtitle, duration, status, run }: TimelineProps) {
  const cancelled = status === 'Preklicano';
  const accent = duration
    ? status
      ? color.brown
      : color.olive
    : status === 'Opravljeno'
      ? color.olive
      : color.brown;
  return (
    <Pressable
      onPress={run}
      accessibilityRole="button"
      style={({ pressed }) => [
        ui.row,
        duration
          ? { ...ui.card, padding: 14, borderRadius: 15 }
          : { borderTopWidth: 1, borderColor: color.line, minHeight: 66, paddingVertical: 9 },
        cancelled && { opacity: 0.6 },
        pressed && ui.pressed,
      ]}
    >
      <View style={{ width: duration ? 48 : 40 }}>
        <Text style={[ui.bold, { fontSize: duration ? 13 : 11 }]}>{time}</Text>
        {!!duration && <Text style={[ui.note, { fontSize: 10 }]}>{duration} min</Text>}
      </View>
      <View
        style={{
          width: duration ? 3 : 1,
          alignSelf: 'stretch',
          backgroundColor: accent,
          borderRadius: 3,
        }}
      />
      <View style={{ flex: 1, gap: 3 }}>
        <Text
          style={[
            ui.bold,
            { fontSize: 13, textDecorationLine: cancelled ? 'line-through' : 'none' },
          ]}
        >
          {title}
        </Text>
        <Text style={[ui.note, { fontSize: 12 }]} numberOfLines={2}>
          {subtitle}
        </Text>
        {!!duration && !!status && (
          <Text style={[ui.bold, { color: color.brown, fontSize: 11 }]}>{status}</Text>
        )}
      </View>
      {duration ? (
        <Icon name="chevron" size={17} />
      ) : status ? (
        <View style={{ maxWidth: '33%' }}>
          <Tag value={status} />
        </View>
      ) : null}
    </Pressable>
  );
}
