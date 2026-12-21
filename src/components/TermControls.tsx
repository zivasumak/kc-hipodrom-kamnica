import { useState, type ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Icon } from './Icon';
import { filters } from '../logic/enrollment';
import { color, ui } from '../theme';

export function TermTabs<T extends string>({
  values,
  value,
  select,
}: {
  values: readonly T[];
  value: T;
  select: (value: T) => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: color.line,
        borderRadius: 16,
        padding: 3,
        gap: 3,
      }}
    >
      {values.map((label) => {
        const active = value === label;
        return (
          <Pressable
            key={label}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => select(label)}
            style={({ pressed }) => [
              {
                flex: 1,
                minHeight: 44,
                justifyContent: 'center',
                paddingVertical: 7,
                borderRadius: 13,
                backgroundColor: active ? color.olive : 'transparent',
                borderWidth: 1,
                borderColor: 'transparent',
              },
              pressed && ui.pressed,
            ]}
          >
            <Text
              style={[
                ui.bold,
                {
                  textAlign: 'center',
                  color: active ? 'white' : color.ink,
                  fontSize: 12,
                },
              ]}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

type Filter = (typeof filters)[number];
const filterLabels: Record<Filter, string> = {
  Vse: 'Vsi termini',
  Treningi: 'Samo treningi',
  'Jahalna šola': 'Samo jahalna šola',
};

export function TermFilter({ value, select }: { value: Filter; select: (v: Filter) => void }) {
  const [expanded, setExpanded] = useState(false);
  return (
    <View style={{ alignSelf: 'flex-end', alignItems: 'flex-end', gap: 4 }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={'Filter terminov, ' + filterLabels[value]}
        accessibilityState={{ expanded }}
        onPress={() => setExpanded(!expanded)}
        style={({ pressed }) => [
          ui.row,
          {
            minHeight: 44,
            paddingHorizontal: 14,
            backgroundColor: 'white',
            borderRadius: 14,
            borderWidth: 1,
            borderColor: expanded ? color.olive : color.line,
          },
          pressed && ui.pressed,
        ]}
      >
        <Text style={[ui.bold, { color: color.olive }]}>{filterLabels[value]}</Text>
        <View style={{ transform: [{ rotate: expanded ? '-90deg' : '90deg' }] }}>
          <Icon name="chevron" size={16} ink={color.olive} />
        </View>
      </Pressable>
      {expanded && (
        <View style={[ui.card, { padding: 4, gap: 0, borderRadius: 14 }]}>
          {filters.map((option) => (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: option === value }}
              onPress={() => {
                select(option);
                setExpanded(false);
              }}
              style={({ pressed }) => [
                ui.row,
                { justifyContent: 'space-between', minHeight: 44, paddingHorizontal: 12 },
                pressed && ui.pressed,
              ]}
            >
              <Text style={ui.bold}>{filterLabels[option]}</Text>
              {option === value && <Icon name="check" size={16} ink={color.olive} />}
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

export function TermCard({
  kind,
  open,
  children,
}: {
  kind: 'trening' | 'jahalna_sola' | 'individualni';
  open?: () => void;
  children: ReactNode;
}) {
  const school = kind === 'jahalna_sola';
  const content = (
    <>
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <View
          style={{
            backgroundColor: school ? '#f6eadf' : '#e7efdf',
            borderRadius: 10,
            paddingHorizontal: 10,
            paddingVertical: 5,
          }}
        >
          <Text style={[ui.bold, { color: school ? '#754c30' : '#425338' }]}>
            {school ? 'Jahalna šola' : kind === 'individualni' ? 'Individualni trening' : 'Trening'}
          </Text>
        </View>
        {open && <Text style={ui.note}>Odpri ›</Text>}
      </View>
      {children}
    </>
  );
  const style = [
    ui.card,
    { gap: 10, borderLeftWidth: 4, borderLeftColor: school ? color.brown : color.olive },
  ];
  return open ? (
    <Pressable
      accessibilityRole="button"
      onPress={open}
      style={({ pressed }) => [style, pressed && ui.pressed]}
    >
      {content}
    </Pressable>
  ) : (
    <View style={style}>{content}</View>
  );
}
