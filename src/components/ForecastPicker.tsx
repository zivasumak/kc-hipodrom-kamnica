import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { intervalsFrom, slots, time } from '../logic/occupancy';
import { color, ui } from '../theme';
import { Dialog } from './Controls';
import { Icon } from './Icon';
import { PickerRow } from './ScheduleFields';

const dateLabel = new Intl.DateTimeFormat('sl-SI', {
  weekday: 'short',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});
const monthLabel = new Intl.DateTimeFormat('sl-SI', {
  month: 'long',
  year: 'numeric',
  timeZone: 'UTC',
});

function Calendar({
  days,
  day,
  select,
}: {
  days: string[];
  day: string;
  select: (value: string) => void;
}) {
  const months = [...new Set(days.map((d) => d.slice(0, 7)))];
  return (
    <>
      {months.map((month) => {
        const start = new Date(month + '-01');
        const offset = (start.getUTCDay() + 6) % 7;
        const end = new Date(start);
        end.setUTCMonth(end.getUTCMonth() + 1, 0);
        const count = end.getUTCDate();
        return (
          <View key={month} style={{ gap: 4 }}>
            <Text style={[ui.bold, { textAlign: 'center', color: color.olive }]}>
              {monthLabel.format(start)}
            </Text>
            <View style={{flexDirection:'row'}}>
              {['Po', 'To', 'Sr', 'Če', 'Pe', 'So', 'Ne'].map((name) => (
                <Text key={name} style={[ui.note, { flex: 1, textAlign: 'center' }]}>
                  {name}
                </Text>
              ))}
            </View>
            {Array.from({ length: Math.ceil((offset + count) / 7) }, (_, week) => (
              <View key={week} style={{ flexDirection: 'row' }}>
                {Array.from({ length: 7 }, (_, column) => {
                  const n = week * 7 + column - offset + 1;
                  const value = month + '-' + String(n).padStart(2, '0');
                  const selected = value === day;
                  const enabled = days.includes(value);
                  if (n < 1 || n > count) return <View key={column} style={{ flex: 1 }} />;
                  return (
                    <Pressable
                      key={column}
                      disabled={!enabled}
                      accessibilityRole="button"
                      accessibilityLabel={dateLabel.format(new Date(value))}
                      accessibilityState={{ selected, disabled: !enabled }}
                      onPress={() => select(value)}
                      style={{
                        flex: 1,
                        alignItems: 'center',
                        justifyContent: 'center',
                        height: 40,
                        borderRadius: 12,
                        backgroundColor: selected
                          ? color.olive
                          : enabled
                            ? '#edf0e9'
                            : 'transparent',
                      }}
                    >
                      <Text
                        style={[
                          ui.bold,
                          { color: selected ? 'white' : enabled ? color.ink : '#aaa69f' },
                        ]}
                      >
                        {n}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>
        );
      })}
    </>
  );
}

function TimeGrid({
  first,
  index,
  choose,
}: {
  first: number;
  index: number;
  choose: (i: number) => void;
}) {
  const [hour, setHour] = useState(Math.floor(index / 4));
  const current = Math.max(hour, Math.floor(first / 4));
  const options = intervalsFrom(first);
  const hours = [...new Set(options.map((item) => Math.floor(item.index / 4)))];
  return (
    <>
      <Text style={ui.eyebrow}>Ura</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {hours.map((h) => (
          <Pressable
            key={h}
            accessibilityRole="button"
            accessibilityState={{ selected: h === current }}
            onPress={() => setHour(h)}
            style={{ width: '20%', padding: 3 }}
          >
            <Text
              style={[
                ui.bold,
                {
                  textAlign: 'center',
                  paddingVertical: 13,
                  borderRadius: 12,
                  overflow: 'hidden',
                  color: h === current ? 'white' : color.ink,
                  backgroundColor: h === current ? color.olive : color.paper,
                },
              ]}
            >
              {time(h * 4).slice(0, 2)}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={ui.eyebrow}>Izberi 15-minutni interval</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
        {options
          .filter((item) => Math.floor(item.index / 4) === current)
          .map((item) => (
            <Pressable
              key={item.index}
              accessibilityRole="button"
              accessibilityState={{ selected: item.index === index }}
              onPress={() => choose(item.index)}
              style={{ width: '50%', padding: 3 }}
            >
              <Text
                style={[
                  ui.bold,
                  {
                    textAlign: 'center',
                    paddingVertical: 14,
                    borderRadius: 12,
                    overflow: 'hidden',
                    color: item.index === index ? 'white' : color.ink,
                    backgroundColor: item.index === index ? color.olive : '#edf0e9',
                  },
                ]}
              >
                {item.label}
              </Text>
            </Pressable>
          ))}
      </View>
    </>
  );
}

type Props = {
  days: string[];
  day: string;
  first: number;
  index: number;
  choose: (i: number) => void;
  setDay: (d: string) => void;
};
export function ForecastPicker({ days, day, first, index, choose, setDay }: Props) {
  const [picker, open] = useState<'day' | 'time'>();
  const position = days.indexOf(day);
  function center(kind: 'day' | 'time', label: string) {
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={(kind === 'day' ? 'Izberi datum, ' : 'Izberi čas, ') + label}
        onPress={() => open(kind)}
        style={({ pressed }) => [
          ui.row,
          { flex: 1, justifyContent: 'center', minHeight: 44, gap: 6 },
          pressed && ui.pressed,
        ]}
      >
        <Icon name={kind === 'day' ? 'calendar' : 'clock'} size={17} ink={color.olive} />
        <Text style={[ui.bold, { textAlign: 'center', flexShrink: 1 }]}>{label}</Text>
        <Text style={{ color: color.olive }}>▾</Text>
      </Pressable>
    );
  }
  return (
    <View style={{ gap: 5 }}>
      <PickerRow
        labels={['Prejšnji dan', 'Naslednji dan']}
        previous={position > 0 ? () => setDay(days[position - 1]) : undefined}
        following={position < days.length - 1 ? () => setDay(days[position + 1]) : undefined}
      >
        {center('day', dateLabel.format(new Date(day)))}
      </PickerRow>
      <PickerRow
        labels={['Prejšnjih 15 minut', 'Naslednjih 15 minut']}
        previous={index > first ? () => choose(index - 1) : undefined}
        following={index < slots.length - 1 ? () => choose(index + 1) : undefined}
      >
        {center('time', slots[index])}
      </PickerRow>
      {picker && (
        <Dialog
          title={picker === 'day' ? 'Izberi datum' : 'Izberi čas'}
          close={() => open(undefined)}
        >
          {picker === 'day' ? (
            <Calendar
              day={day}
              days={days}
              select={(d) => {
                setDay(d);
                open(undefined);
              }}
            />
          ) : (
            <TimeGrid
              first={first}
              index={index}
              choose={(i) => {
                choose(i);
                open(undefined);
              }}
            />
          )}
        </Dialog>
      )}
    </View>
  );
}
