import { useEffect, useState } from 'react';
import { Alert, AppState, Text, View } from 'react-native';
import { DayPicker, Times } from './ScheduleFields';
import { useProfile } from '../data/useAuth';
import { useForecast } from '../data/useForecast';
import { loadVisits, saveVisit, readReservations } from '../data/visits';
import { clubTime, daysFrom, time } from '../logic/occupancy';
import {
  forecastLabel,
  validate,
  reservationWarnings,
  type Visit,
  type Use,
} from '../logic/visits';
import { Action, Chips, Dialog } from './Controls';
import { ui } from '../theme';

type Data = Awaited<ReturnType<typeof loadVisits>>;
function today() {
  return clubTime(new Date()).day;
}
function range(v: Visit) {
  return v.arrival + '–' + v.departure;
}
function confirmReserved(warnings: string[]) {
  return new Promise<boolean>((resolve) =>
    Alert.alert(
      'Pozor! Rezerviran objekt',
      warnings.join('\n\n'),
      [
        { text: 'Uredi načrt', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Vseeno shrani', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

function Editor({
  data,
  first,
  close,
  done,
}: {
  data: Data;
  first: string;
  close: () => void;
  done: () => void;
}) {
  const days = daysFrom(first);
  const [day, setDay] = useState(first);
  const [drafts, setDrafts] = useState(data.visits);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [hour] = useState(() => Math.max(0, Math.min(68, clubTime(new Date()).index + 1)));
  const v = drafts[day] ?? { arrival: time(hour), departure: time(hour + 8), uses: [] };
  const issue = validate(v);
  const preview = JSON.stringify(issue ? [] : v.uses);
  const { snapshot, refresh, pending } = useForecast(day, preview);
  const places = snapshot?.places?.filter((p) => p.day.length) ?? [];
  function update(p: Partial<Visit>) {
    setError('');
    setDrafts({ ...drafts, [day]: { ...v, ...p } });
  }
  async function save(remove = false) {
    if (busy || (!remove && v.uses.length > 0 && pending)) return;
    if (!remove && issue) {
      setError(issue);
      return;
    }
    setBusy(true);
    try {
      if (!remove && v.uses.length) {
        const warnings = reservationWarnings(v.uses, await readReservations(day));
        if (warnings.length && !(await confirmReserved(warnings))) {
          setBusy(false);
          refresh();
          return;
        }
      }
      await saveVisit(day, remove ? false : v);
      done();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Poskusi znova.');
      setBusy(false);
    }
  }
  return (
    <Dialog
      title="Načrt obiska"
      close={() => {
        if (!busy) close();
      }}
    >
      <View pointerEvents={busy ? 'none' : 'auto'} style={{ gap: 12 }}>
        <DayPicker
          day={day}
          first={first}
          days={days}
          setDay={(next) => {
            setDay(next);
            setError('');
          }}
        />
        <Text style={ui.bold}>Ali prideš v klub?</Text>
        <Times
          labels={['Prihod', 'Odhod']}
          values={[v.arrival, v.departure]}
          change={(i, s) => update(i ? { departure: s } : { arrival: s })}
        />
        <Text style={ui.note}>
          05:00–24:00 · Vpiši štiri številke. Uporabo le napoveš, brez rezervacije.
        </Text>
        {snapshot?.error ? (
          <Action label="Zasedenost ni na voljo · Poskusi znova" run={refresh} />
        ) : !snapshot ? (
          <Text style={ui.note}>Nalagam objekte …</Text>
        ) : !places.length ? (
          <Text style={ui.note}>Ni časovnih objektov.</Text>
        ) : null}
        {v.uses.map((u, i) => {
          const change = (patch: Partial<Use>) =>
            update({ uses: v.uses.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
          const warnings = reservationWarnings([u], snapshot?.reservations ?? []);
          const place = places.find((p) => p.id === u.place);
          return (
            <View
              key={i}
              style={{ gap: 10, borderTopWidth: 1, borderColor: '#ddd6cb', paddingTop: 12 }}
            >
              <Text style={ui.eyebrow}>Uporaba {i + 1}</Text>
              <Chips
                values={places.map((p) => p.name)}
                value={place?.name ?? ''}
                select={(s) => change({ place: places.find((p) => p.name === s)!.id })}
              />
              <Times
                labels={['Začetek', 'Konec']}
                values={[u.a, u.b]}
                change={(j, s) => change(j ? { b: s } : { a: s })}
              />
              {warnings.length > 0 && (
                <View
                  accessibilityRole="alert"
                  accessibilityLiveRegion="polite"
                  style={{
                    padding: 14,
                    borderRadius: 12,
                    backgroundColor: '#fff0df',
                    borderLeftColor: '#ad481e',
                    borderLeftWidth: 4,
                    gap: 6,
                  }}
                >
                  <Text style={[ui.bold, { color: '#862d14' }]}>Pozor! Rezerviran objekt</Text>
                  {warnings.map((text) => (
                    <Text key={text} style={[ui.body, { color: '#742d17' }]}>
                      {text}
                    </Text>
                  ))}
                  <Text style={ui.note}>Napoved lahko vseeno shraniš.</Text>
                </View>
              )}
              <Text style={ui.note}>Konji · izbereš lahko več</Text>
              <View style={[ui.row, { flexWrap: 'wrap' }]}>
                {data.horses.map((h) => {
                  const picked = u.horses.includes(h.id);
                  return (
                    <Action
                      key={h.id}
                      kind={picked ? 'olive' : 'light'}
                      label={h.ime}
                      run={() =>
                        change({
                          horses: picked
                            ? u.horses.filter((id) => id !== h.id)
                            : [...u.horses, h.id],
                        })
                      }
                    />
                  );
                })}
              </View>
              {place && !issue && !pending && (
                <Text style={ui.bold}>{forecastLabel(place, u)}</Text>
              )}
              <Action
                label="Odstrani uporabo"
                run={() => update({ uses: v.uses.filter((_, j) => i !== j) })}
              />
            </View>
          );
        })}
        {!data.horses.length ? (
          <Text style={ui.note}>Nimaš konj. Obisk lahko shraniš brez uporabe objektov.</Text>
        ) : (
          places.length > 0 && (
            <Action
              label="+ Dodaj uporabo objekta"
              run={() =>
                update({
                  uses: [
                    ...v.uses,
                    {
                      place: places[0].id,
                      a: v.arrival,
                      b: v.departure,
                      horses: data.horses.length === 1 ? [data.horses[0].id] : [],
                    },
                  ],
                })
              }
            />
          )
        )}
        {(error || issue) && <Text style={[ui.body, { color: '#953723' }]}>{error || issue}</Text>}
        <Action
          kind="olive"
          label={
            pending && v.uses.length && !issue
              ? 'Preverjam zasedenost ...'
              : busy
                ? 'Shranjujem …'
                : 'Da · Shrani izbrani dan'
          }
          run={() => save()}
        />
        {data.visits[day] ? (
          <Action
            kind="danger"
            label="Ne pridem · Izbriši obisk"
            run={() =>
              Alert.alert('Izbrišem obisk in vse njegove napovedi?', day, [
                { text: 'Prekliči' },
                { text: 'Izbriši', onPress: () => save(true) },
              ])
            }
          />
        ) : (
          <Action label="Ne pridem" run={close} />
        )}
        <Action label="Preskoči" run={close} />
      </View>
    </Dialog>
  );
}

export function Planner() {
  const { id } = useProfile();
  const [day, setDay] = useState(today);
  useEffect(() => {
    const check = () => setDay(today());
    const timer = setInterval(check, 30000);
    const sub = AppState.addEventListener('change', check);
    return () => {
      clearInterval(timer);
      sub.remove();
    };
  }, []);
  return <VisitCard key={id + day} id={id} day={day} />;
}
function VisitCard({ id, day }: { id: string; day: string }) {
  const [attempt, retry] = useState(0);
  const [data, setData] = useState<Data | null>();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    let active = true;

    loadVisits(id, daysFrom(day))
      .then((result) => {
        if (!active) return;
        setData(result);
        const key = 'visit.prompt.' + id;
        if (localStorage.getItem(key) !== day) {
          localStorage.setItem(key, day);
          setOpen(!result.visits[day]);
        }
      })
      .catch(() => {
        if (active) setData(null);
      });
    return () => {
      active = false;
    };
  }, [day, id, attempt]);
  const current = data?.visits[day];
  return (
    <View style={ui.card}>
      <Text style={ui.eyebrow}>Moj obisk danes</Text>
      {!data ? (
        data === null ? (
          <Action label="Načrti niso na voljo · Poskusi znova" run={() => retry((n) => n + 1)} />
        ) : (
          <Text style={ui.note}>Nalagam načrt …</Text>
        )
      ) : (
        <>
          <Text style={ui.section}>{current ? range(current) : 'Še brez načrta'}</Text>
          {current && (
            <Text style={ui.note}>Načrtovane uporabe objektov · {current.uses.length}</Text>
          )}
          <Action
            kind="olive"
            label={current ? 'Preglej ali uredi načrt' : 'Načrtuj obisk'}
            run={() => setOpen(true)}
          />
          {open && (
            <Editor
              data={data}
              first={day}
              close={() => setOpen(false)}
              done={() => {
                setOpen(false);
                setData(undefined);
                retry((n) => n + 1);
              }}
            />
          )}
        </>
      )}
    </View>
  );
}
