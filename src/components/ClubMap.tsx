import { useEffect, useState } from 'react';
import { AppState, ActivityIndicator, Pressable, Text, View } from 'react-native';
import {
  clubTime,
  daysFrom,
  displayDay,
  intervalSelection,
  intervalsFrom,
  slots,
  states,
  summary,
} from '../logic/occupancy';
import { useForecast } from '../data/useForecast';
import { ui } from '../theme';
import { Action, Dialog } from './Controls';
import { FacilitySheet } from './FacilitySheet';
import { MapViewport } from './MapViewport';

function useClubClock() {
  const [now, set] = useState(() => clubTime(new Date()));
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function tick() {
      clearTimeout(timer);
      set(clubTime(new Date()));
      // Četrt ure se v Ljubljani začne na isti minuti kot v UTC.
      timer = setTimeout(tick, 900000 - (Date.now() % 900000) + 50);
    }
    tick();
    const listener = AppState.addEventListener('change', (s) => {
      if (s === 'active') tick();
    });
    return () => {
      clearTimeout(timer);
      listener.remove();
    };
  }, []);
  return now;
}

export function ClubMap() {
  const now = useClubClock();
  const [manual, set] = useState<{ day: string; index: number }>();
  const [picker, open] = useState<'day' | 'time' | 'list'>();
  const [id, select] = useState<number>();
  const days = daysFrom(now.day);
  const liveTime = !manual || !days.includes(manual.day);
  const day = liveTime ? now.day : manual.day;
  const { first, index } = intervalSelection(now, day, liveTime ? now.index : manual.index);
  const { snapshot, live, refresh } = useForecast(day);
  const places = snapshot?.places;
  const timed = places?.filter((p) => p.day.length);
  const selected = places?.find((p) => p.id === id);
  function choose(i: number) {
    set({ day, index: i });
    open(undefined);
  }
  return (
    <View style={[ui.card, { padding: 12 }]}>
      <View style={ui.row}>
        <Text style={[ui.section, { flex: 1 }]}>Napovedana zasedenost</Text>
        <Action label="Zdaj" kind={liveTime ? 'olive' : 'light'} run={() => set(undefined)} />
      </View>
      {now.index < 0 && (
        <Text style={ui.bold}>Klub do 05.00 ne obratuje. Prikazani so intervali obratovanja.</Text>
      )}
      <View style={[ui.row, { flexWrap: 'wrap' }]}>
        <Action label={displayDay(day) + ' ▾'} run={() => open('day')} />
        <Action label={slots[index] + ' ▾'} run={() => open('time')} />
      </View>
      {picker && picker !== 'list' && (
        <Dialog
          title={picker === 'day' ? 'Izberi datum' : 'Izberi interval'}
          close={() => open(undefined)}
        >
          <View style={[ui.row, { flexWrap: 'wrap' }]}>
            {picker === 'day'
              ? days.map((value) => (
                  <Action
                    key={value}
                    kind={day === value ? 'olive' : 'light'}
                    label={displayDay(value)}
                    run={() => {
                      set({ day: value, index: intervalSelection(now, value, index).index });
                      open(undefined);
                    }}
                  />
                ))
              : intervalsFrom(first).map(({ label, index: i }) => (
                  <Action
                    key={i}
                    kind={index === i ? 'olive' : 'light'}
                    label={label}
                    run={() => choose(i)}
                  />
                ))}
          </View>
        </Dialog>
      )}
      {!snapshot ? (
        <ActivityIndicator accessibilityLabel="Nalaganje tlorisa" />
      ) : snapshot.error ? (
        <Text style={ui.body}>
          Napovedi ni mogoče pridobiti. Preveri povezavo in dostop do baze.
        </Text>
      ) : !places?.length ? (
        <Text style={ui.note}>Za prikaz še ni objektov.</Text>
      ) : (
        <>
          <MapViewport places={places} select={select} index={index} />
          <Text style={ui.note}>
            Za številke boksov in izpustov povečaj pogled. R označuje rezervacijo.
          </Text>
          <View style={[ui.row, { flexWrap: 'wrap' }]}>
            {Object.values(states).map((s) => (
              <Text
                key={s.label}
                style={[
                  ui.bold,
                  { backgroundColor: s.fill, color: s.ink, padding: 6, borderRadius: 6 },
                ]}
              >
                {s.label}
              </Text>
            ))}
          </View>
          {timed?.some((p) => summary(p, index).over) && (
            <Text accessibilityRole="alert" style={[ui.bold, { color: states.over.ink }]}>
              Presežena kapaciteta ·{' '}
              {timed
                .filter((p) => summary(p, index).over)
                .map((p) => p.name)
                .join(', ')}
            </Text>
          )}
          <Action label="Pregled objektov" run={() => open('list')} />
          {picker === 'list' && (
            <Dialog title={slots[index]} close={() => open(undefined)}>
              {timed?.map((p) => {
                const info = summary(p, index);
                return (
                  <Pressable
                    key={p.id}
                    accessibilityRole="button"
                    onPress={() => {
                      open(undefined);
                      select(p.id);
                    }}
                    style={{ padding: 12, backgroundColor: info.state.fill, borderRadius: 12 }}
                  >
                    <Text style={[ui.bold, { color: info.state.ink }]}>
                      {p.name} · {info.ratio}
                    </Text>
                    <Text style={[ui.body, { color: info.state.ink }]}>{info.details}</Text>
                  </Pressable>
                );
              })}
            </Dialog>
          )}
          {selected && (
            <FacilitySheet
              place={selected}
              day={day}
              index={index}
              choose={choose}
              close={() => select(undefined)}
            />
          )}
        </>
      )}
      {!!snapshot && (!live || snapshot.error || !places?.length) && (
        <>
          {!live && (
            <Text style={ui.note}>
              Povezava v živo ni vzpostavljena. Osvežujem vsakih 30 sekund.
            </Text>
          )}
          <Action label="Osveži" run={refresh} />
        </>
      )}
      <Text style={ui.note}>
        Napoved prikazuje največje sočasno število konj v intervalu. Prisotnost se vodi ločeno.
      </Text>
    </View>
  );
}
