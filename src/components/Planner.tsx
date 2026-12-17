import { useEffect, useState } from 'react';
import { Alert, AppState, Pressable, Text, TextInput, View } from 'react-native';
import { Icon } from './Icon';
import { useProfile } from '../data/useAuth';
import { useForecast } from '../data/useForecast';
import { loadVisits, saveVisit } from '../data/visits';
import { clubTime, daysFrom, time } from '../logic/occupancy';
import { forecastLabel, validate, type Visit, type Use } from '../logic/visits';
import { Action, Chips, Dialog } from './Controls';
import { ui, color } from '../theme';

type Data = Awaited<ReturnType<typeof loadVisits>>;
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
function today() {
  return clubTime(new Date()).day;
}
function range(v: Visit) {
  return v.arrival + '–' + v.departure;
}
function Times({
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
  const index = days.indexOf(day);
  const date = new Date(day);
  function dayArrow(step: -1 | 1) {
    const next = days[index + step];
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={step < 0 ? 'Prejšnji dan' : 'Naslednji dan'}
        accessibilityState={{ disabled: !next }}
        disabled={!next}
        onPress={() => {
          setDay(next);
          setError('');
        }}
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
        <View style={[ui.row, { backgroundColor: color.paper, borderRadius: 14, gap: 0 }]}>
          {dayArrow(-1)}
          <View accessibilityLiveRegion="polite" style={{ flex: 1, alignItems: 'center', paddingVertical: 8 }}>
            <Text style={[ui.eyebrow, { color: color.olive }]}>
              {index === 0 ? 'Danes' : index === 1 ? 'Jutri' : weekday.format(date)}
            </Text>
            <Text style={[ui.bold, { textAlign: 'center' }]}>{visitDate.format(date)}</Text>
          </View>
          {dayArrow(1)}
        </View>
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
