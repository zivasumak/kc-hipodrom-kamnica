import { TermCard } from './TermControls';
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useProfile } from '../data/useAuth';
import { answer, propose, useMoves, type Individual, type Move } from '../data/moves';
import { useForecast } from '../data/useForecast';
import { clubTime, daysFrom, time, slots } from '../logic/occupancy';
import {
  canPropose,
  deadlineMessage,
  durationOf,
  moveLabel,
  moveStatus,
  localMinute,
} from '../logic/moves';
import { forecastLabel, minutes } from '../logic/visits';
import { trainingEnd } from '../logic/training';
import { ui, color } from '../theme';
import { Action, Dialog, Row, Tag } from './Controls';
import { DayPicker, Times } from './ScheduleFields';
import { MapViewport } from './MapViewport';
import { FacilitySheet } from './FacilitySheet';

const context = createContext<(ReturnType<typeof useMoves> & { now: Date }) | null>(null);
export function MoveProvider({ children }: { children: ReactNode }) {
  const [now, tick] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 15000);
    return () => clearInterval(timer);
  }, []);
  const value = { ...useMoves(), now };
  return <context.Provider value={value}>{children}</context.Provider>;
}
const labels: Record<string, string> = {
  čaka: 'Čaka na odgovor',
  potekel: 'Potekel',
  potrjen: 'Potrjen',
  zavrnjen: 'Zavrnjen',
  umaknjen: 'Umaknjen',
};

function Forecast({
  day,
  start,
  end,
  place,
  set,
}: {
  day: string;
  start: string;
  end: string;
  place: number;
  set: (v: string) => void;
}) {
  const { snapshot, refresh } = useForecast(day);
  const [id, select] = useState<number>();
  const places = snapshot?.places;
  const target = places?.find((p) => p.id === place);
  const selected = places?.find((p) => p.id === id);
  const index = Math.floor((minutes(start) - 300) / 15);
  if (!daysFrom(clubTime(new Date()).day).includes(day))
    return (
      <Text style={ui.note}>
        Napoved A01 je na voljo za danes in naslednjih sedem dni. Konflikte preverimo ob dodajanju.
      </Text>
    );
  if (!places || !target)
    return snapshot ? (
      <Action label="Napoved ni na voljo · Osveži" run={refresh} />
    ) : (
      <Text style={ui.note}>Nalagam tloris …</Text>
    );
  return (
    <>
      <Text style={ui.bold}>
        {target.name} · {start}–{end}
      </Text>
      <Text style={ui.body}>
        Napoved za celoten termin · {forecastLabel(target, { a: start, b: end })}
      </Text>
      <Text style={ui.note}>
        Gneča je opozorilo. Rezervacije in prekrivanja preverimo ob dodajanju in potrditvi.
      </Text>
      <Text style={ui.eyebrow}>Tloris · {slots[index]}</Text>
      <GestureHandlerRootView style={{ flexGrow: 0 }}>
        <MapViewport places={places} select={select} index={index} />
      </GestureHandlerRootView>
      <Action label={'Pregled · ' + target.name} run={() => select(place)} />
      {selected && (
        <FacilitySheet
          place={selected}
          day={day}
          index={index}
          choose={(i) => set(time(i))}
          close={() => select(undefined)}
        />
      )}
    </>
  );
}
type Run = (task: () => Promise<void>, finish?: boolean) => void;
function Proposal({ entry, run }: { entry: Individual; run: Run }) {
  const today = clubTime(new Date()).day;
  const [day, setDay] = useState(entry.zacetek.slice(0, 10));
  const [start, set] = useState(entry.zacetek.slice(11, 16));
  const [options, change] = useState<string[]>([]);
  const [reason, write] = useState('');
  const duration = durationOf(entry);
  const end = trainingEnd(start, duration);
  const candidate = day + 'T' + start;
  const duplicate = options.includes(candidate) || candidate === localMinute(entry.zacetek);
  return (
    <>
      <DayPicker day={day} first={today} minimum={today} setDay={setDay} />
      <Times labels={['Novi začetek']} values={[start]} change={(_, v) => set(v)} />
      {end ? (
        <Forecast day={day} start={start} end={end} place={entry.objekt} set={set} />
      ) : (
        <Text style={ui.note}>Celoten trening mora biti med 05.00 in 24.00.</Text>
      )}
      {end &&
        (duplicate ? (
          <Text style={ui.note}>Izberi drug datum ali uro.</Text>
        ) : (
          <Action
            label="Dodaj možnost"
            kind="olive"
            run={() =>
              run(async () => {
                await propose(entry, [candidate], '', true);
                change([...options, candidate]);
              }, false)
            }
          />
        ))}
      {options.map((v) => (
        <View key={v} style={ui.row}>
          <Text style={[ui.bold, { flex: 1 }]}>{moveLabel(v, duration)}</Text>
          <Action label="Odstrani" run={() => change(options.filter((x) => x !== v))} />
        </View>
      ))}
      <TextInput
        multiline
        placeholder="Razlog za prestavitev (neobvezno)"
        accessibilityLabel="Razlog"
        style={[ui.body, { backgroundColor: color.paper, padding: 12, borderRadius: 12 }]}
        value={reason}
        onChangeText={write}
      />
      <Text style={ui.note}>
        Predlagani termini niso rezervirani. Do potrditve velja prvotni trening.
      </Text>
      {!!options.length && (
        <Action
          label="Oddaj zahtevek"
          kind="dark"
          run={() => run(() => propose(entry, options, reason))}
        />
      )}
    </>
  );
}
function Decision({ request: r, status, run }: { request: Move; status: string; run: Run }) {
  const { id } = useProfile();
  const author = id === r.avtor;
  const decide = !author && (id === r.clan || id === r.trener) && status === 'čaka';
  return (
    <>
      <View style={ui.row}>
        <Tag value={labels[status]} />
      </View>
      <Text style={ui.bold}>Predlagatelj · {r.ime}</Text>
      {!!r.razlog && <Text style={ui.body}>{r.razlog}</Text>}
      {![r.clan, r.trener].includes(r.avtor) && (
        <Text style={ui.note}>
          Član in trener morata potrditi isto možnost. Do takrat lahko spremenita izbiro.
        </Text>
      )}
      {r.moznosti.map((v) => {
        const votes = [
          r.izbira_clana && localMinute(r.izbira_clana) === localMinute(v) && 'član',
          r.izbira_trenerja && localMinute(r.izbira_trenerja) === localMinute(v) && 'trener',
        ]
          .filter(Boolean)
          .join(', ');
        return (
          <View style={ui.card} key={v}>
            <Text style={ui.bold}>{moveLabel(v, durationOf(r))}</Text>
            {!!votes && <Text style={ui.note}>Izbira · {votes}</Text>}
            {decide && (
              <Action
                label="Potrdi to možnost"
                kind="olive"
                run={() => run(() => answer(r.id, 'potrdi', v))}
              />
            )}
          </View>
        );
      })}
      {decide && (
        <Action
          label="Zavrni zahtevek"
          kind="danger"
          run={() => run(() => answer(r.id, 'zavrni'))}
        />
      )}
      {author && status === 'čaka' && (
        <Action label="Umakni zahtevek" run={() => run(() => answer(r.id, 'umik'))} />
      )}
    </>
  );
}
export function Moves({ training, inbox = false }: { training?: number; inbox?: boolean }) {
  const { snapshot, refresh, now } = useContext(context)!;
  const [selected, open] = useState<{
    request?: number;
    entry?: number;
    rev?: string;
    proposing?: boolean;
  }>();
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  const [error, warn] = useState('');

  if (!snapshot)
    return snapshot === null ? (
      <Action label="Prestavitve niso na voljo · Osveži" run={refresh} />
    ) : null;
  const requests = snapshot.requests.filter((r) => !training || r.termin === training);
  const entries = snapshot.entries.filter((t) => !training || t.termin === training);
  const request = requests.find((r) => r.id === selected?.request);
  const entry = entries.find((t) => t.termin === selected?.entry && t.rev === selected.rev);
  const history = requests.filter((r) => r.termin === entry?.termin);
  const active = history.find((r) => moveStatus(r, now) === 'čaka');
  const original = request ?? entry;
  function close() {
    open(undefined);
    warn('');
  }
  const run: Run = async (task, finish = true) => {
    if (lock.current) return;
    lock.current = true;
    wait(true);
    warn('');
    try {
      await task();
      if (finish) {
        close();
        refresh();
      }
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Preveri povezavo.');
    } finally {
      lock.current = false;
      wait(false);
    }
  };
  if (!inbox && !training && !entries.length)
    return <Text style={ui.note}>Nimaš prihodnjih individualnih treningov.</Text>;
  return (
    <View style={inbox ? ui.card : { gap: 10 }}>
      {inbox ? (
        <>
          <Text style={ui.section}>Prestavitve treningov</Text>
          {!requests.length && <Text style={ui.note}>Ni zahtevkov za prestavitev.</Text>}
          {requests.map((r) => (
            <Row
              key={r.id}
              title={labels[moveStatus(r, now)] + ' · ' + moveLabel(r.zacetek, durationOf(r))}
              sub={r.opis + ' · ' + r.ime}
              run={() => open({ request: r.id })}
            />
          ))}
        </>
      ) : (
        entries.map((t) => {
          const latest = requests.find((r) => r.termin === t.termin);
          return (
            <TermCard
              key={t.termin}
              kind="individualni"
              open={() => open({ entry: t.termin, rev: t.rev })}
            >
              <Text style={ui.bold}>{moveLabel(t.zacetek, durationOf(t))}</Text>
              <Text style={ui.body}>{t.opis}</Text>
              {latest && (
                <Text style={ui.note}>Prestavitev · {labels[moveStatus(latest, now)]}</Text>
              )}
            </TermCard>
          );
        })
      )}
      {selected && (
        <Dialog
          title={request || selected.proposing ? 'Prestavitev treninga' : 'Individualni trening'}
          close={() => {
            if (!lock.current) close();
          }}
        >
          {original ? (
            <View pointerEvents={busy ? 'none' : 'auto'} style={{ gap: 10 }}>
              <Text style={ui.eyebrow}>Prvotni termin</Text>
              <Text style={ui.bold}>{moveLabel(original.zacetek, durationOf(original))}</Text>
              <Text style={ui.body}>{original.opis}</Text>
              {request ? (
                <Decision request={request} status={moveStatus(request, now)} run={run} />
              ) : (
                entry &&
                (active ? (
                  <Decision request={active} status="čaka" run={run} />
                ) : selected.proposing ? (
                  <Proposal entry={entry} run={run} />
                ) : (
                  <>
                    <Text style={ui.note}>Trajanje · {durationOf(entry)} min</Text>
                    <Action
                      label="Predlagaj prestavitev"
                      kind="olive"
                      run={() => {
                        if (!entry.lahko || !canPropose(entry.zacetek, new Date())) {
                          warn(deadlineMessage);
                          return;
                        }
                        warn('');
                        open({ ...selected, proposing: true });
                      }}
                    />
                    {history.map((r) => (
                      <Row
                        key={r.id}
                        title={
                          labels[moveStatus(r, now)] + ' · ' + moveLabel(r.zacetek, durationOf(r))
                        }
                        sub={r.ime}
                        run={() => {
                          warn('');
                          open({ request: r.id });
                        }}
                      />
                    ))}
                  </>
                ))
              )}
            </View>
          ) : (
            <Text style={ui.note}>Trening se je spremenil. Ponovno odpri podrobnosti.</Text>
          )}
          {busy && <Text style={ui.note}>Preverjam …</Text>}
          {!!error && (
            <Text accessibilityRole="alert" style={ui.bold}>
              {error}
            </Text>
          )}
        </Dialog>
      )}
    </View>
  );
}
