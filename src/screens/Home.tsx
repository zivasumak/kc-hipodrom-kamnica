import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View, Text } from 'react-native';
import { useDemo } from '../data/store';
import { useProfile } from '../data/useAuth';
import { visiblePeople, weather } from '../data/fixtures';
import { ClubMap } from '../components/ClubMap';
import { Action, Dialog, Form, Row, dateField } from '../components/Controls';
import { Icon } from '../components/Icon';
import { ui, color } from '../theme';
import { clock, stamp, timeValue, initials } from '../logic/schedule';
import type { Plan } from '../types/demo';
import { getForecast } from '../data/club';
import { loadProgress, pendingRequestCount } from '../data/tasks';
import { localDate, displayDate } from '../logic/tasks';
import { Places } from './Management';

function Presence() {
  const { role, names, attendance, setAttendance, visible } = useDemo();
  const current = attendance.find((a) => a.role === role && !a.departure);
  const people = [
    ...attendance
      .filter((a) => !a.departure && (visible[a.role] || a.role === role))
      .map((a) => (a.role === role ? 'Ti' : names[a.role])),
    ...visiblePeople,
  ];
  function toggle() {
    setAttendance(
      current
        ? attendance.map((a) => (a === current ? { ...a, departure: stamp() } : a))
        : [...attendance, { role, arrival: stamp() }],
    );
  }
  return (
    <View style={[ui.card, { padding: 0, overflow: 'hidden' }]}>
      <View style={{ padding: 16, gap: 12 }}>
        <View style={ui.row}>
          <View style={{ backgroundColor: '#edf0e9', padding: 12, borderRadius: 15 }}>
            <Icon name={current ? 'check' : 'club'} ink={color.olive} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[ui.eyebrow, { color: color.olive }]}>Moja prisotnost</Text>
            <Text style={ui.bold}>{current ? 'Trenutno si na klubu' : 'Si pravkar prispela?'}</Text>
            <Text style={ui.note}>
              {current
                ? visible[role]
                  ? 'Vidno članom kluba'
                  : 'Vidno samo tebi'
                : 'Ob prihodu označi svojo prisotnost.'}
            </Text>
          </View>
        </View>
        <Action
          label={current ? 'Zapustil sem klub' : 'Prišel sem na klub'}
          kind={current ? 'light' : 'olive'}
          run={toggle}
        />
      </View>
      <View style={{ backgroundColor: '#faf9f7', padding: 16, gap: 8 }}>
        <View style={ui.row}>
          <View style={{ flex: 1 }}>
            <Text style={ui.bold}>Kdo je na klubu?</Text>
            <Text style={ui.note}>Vidnih oseb · {people.length}</Text>
          </View>
          {people.map((p, i) => (
            <Text
              key={i}
              style={[ui.bold, { backgroundColor: '#e9e4dc', borderRadius: 18, padding: 8 }]}
            >
              {initials(p)}
            </Text>
          ))}
        </View>
        <Text style={ui.note}>{people.join('  ·  ')}</Text>
        <Text style={ui.note}>Prikazane so le vidne prisotnosti drugih članov.</Text>
      </View>
    </View>
  );
}
function Planner() {
  const { role, plans, setPlans, places, horses, sessions, skipped, setSkipped } = useDemo();
  const [edit, set] = useState<Plan>();
  const mine = plans.filter((p) => p.role === role);
  const own = horses.filter((h) => h.owner === role);
  const [warning, warn] = useState('');
  const close = () => {
    set(undefined);
    warn('');
  };
  function save(v: Record<string, string>) {
    if (!edit) return;
    const [arrival, start, end, departure] = [v.arrival, v.start, v.end, v.departure].map(
      timeValue,
    );
    if (!(arrival <= start && start < end && end <= departure))
      return 'Uporabi HH:MM. Uporaba mora biti med prihodom in odhodom.';
    const place = places.find((p) => p.name === v.place)!;
    const horse = own.find((h) => h.name === v.horse);
    const plan = {
      ...edit,
      arrival,
      departure,
      start,
      end,
      day: +v.day,
      id: place.id,
      horse: horse?.id ?? '',
    };
    const next = [...plans.filter((p) => p.key !== plan.key), plan];
    const slots = getForecast(place.id, plan.day, sessions, next).slice(
      Math.floor(start * 2),
      Math.ceil(end * 2),
    );
    warn(
      slots.some((s) => s.session?.exclusive)
        ? 'Pozor, v tem času je predvidena izključna uporaba.'
        : slots.some((s) => s.count > place.capacity)
          ? 'Pozor, napoved presega kapaciteto.'
          : '',
    );
    setPlans(next);
    set(undefined);
  }
  return (
    <View style={ui.card}>
      <Text style={ui.eyebrow}>{mine.length ? 'Načrt shranjen' : 'Načrtuj obisk'}</Text>
      <Text style={ui.section}>
        {mine.length
          ? 'Moji obiski'
          : skipped.includes(role)
            ? 'Načrt obiska'
            : 'Ali danes prideš na klub?'}
      </Text>
      {mine.map((p) => (
        <Row
          key={p.key}
          title={p.day + '. maj · ' + clock(p.arrival) + '–' + clock(p.departure)}
          sub={
            places.find((f) => f.id === p.id)?.name + ' · ' + clock(p.start) + '–' + clock(p.end)
          }
          icon="calendar"
          run={() => set(p)}
        />
      ))}
      {!!warning && <Text style={ui.bold}>{warning}</Text>}
      <Action
        kind="dark"
        icon="calendar"
        label="Načrtuj obisk"
        run={() =>
          set({
            role,
            key: String(Date.now()),
            id: places[0].id,
            arrival: 16,
            departure: 18,
            start: 16.5,
            end: 17.5,
            day: 14,
            horse: '',
          })
        }
      />
      {!mine.length && !skipped.includes(role) && (
        <Action label="Preskoči za danes" run={() => setSkipped([...skipped, role])} />
      )}
      {edit && (
        <Dialog title="Kdaj prideš?" close={close}>
          <Form
            fields={[
              dateField(edit.day),
              ['arrival', 'Prihod', clock(edit.arrival)],
              ['departure', 'Odhod', clock(edit.departure)],
              [
                'place',
                'Objekt',
                places.find((p) => p.id === edit.id)!.name,
                places.map((f) => f.name),
              ],
              ['start', 'Začetek uporabe', clock(edit.start)],
              ['end', 'Konec uporabe', clock(edit.end)],
              [
                'horse',
                'Konj',
                own.find((h) => h.id === edit.horse)?.name ?? 'Brez konja',
                ['Brez konja', ...own.map((h) => h.name)],
              ],
            ]}
            label="Shrani načrt"
            save={save}
          >
            <Text style={ui.note}>Napoved uporabe ni rezervacija.</Text>
          </Form>
          {mine.includes(edit) && (
            <Action
              kind="danger"
              label="Izbriši načrt"
              run={() => {
                setPlans(plans.filter((p) => p !== edit));
                close();
              }}
            />
          )}
        </Dialog>
      )}
    </View>
  );
}

function TodayProgress({ manager = false }) {
  const [progress, setProgress] = useState<Awaited<ReturnType<typeof loadProgress>> | null>();
  const today = localDate();
  useEffect(() => {
    let active = true;
    loadProgress(today).then(
      (result) => {
        if (active) setProgress(result);
      },
      () => {
        if (active) setProgress(null);
      },
    );
    return () => {
      active = false;
    };
  }, [today]);
  const message = progress === null ? 'Napredek ni na voljo.' : 'Nalagam opravila …';
  if (manager)
    return (
      <Text style={ui.body}>{progress ? `Opravljenih nalog · ${progress.percent}%` : message}</Text>
    );
  return (
    <Text style={[ui.bold, { color: 'white', flex: 1 }]}>
      {progress ? `Danes · ${progress.total} opravil\nŠe čaka · ${progress.pending}` : message}
    </Text>
  );
}

function PendingRequests() {
  const [count, setCount] = useState<number | null>();
  useEffect(() => {
    let active = true;
    pendingRequestCount().then(
      (value) => {
        if (active) setCount(value);
      },
      () => {
        if (active) setCount(null);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  return (
    <Row
      title="Zahtevki, ki čakajo na potrditev"
      sub={
        count === undefined ? 'Nalagam …' : count === null ? 'Število ni na voljo.' : String(count)
      }
      run={() => router.setParams({ tab: 'messages' })}
    />
  );
}

export function Home() {
  const { name, email, role } = useProfile();
  const { plans } = useDemo();
  const [editing, set] = useState(false);
  const member = role === 'clan' || role === 'trener';
  return (
    <>
      <View style={ui.row}>
        <View style={{ flex: 1 }}>
          <Text style={ui.note}>{member ? 'Sreda, 14. maj · Demo' : displayDate(localDate())}</Text>
          <Text style={ui.title}>Dobro jutro, {name.split(' ')[0] || email}.</Text>
        </View>
        <View>
          <Text style={ui.section}>{weather}</Text>
          <Text style={[ui.note, { fontSize: 10 }]}>Delno oblačno · demo</Text>
        </View>
      </View>
      {member && <Presence />}
      {role === 'konjar' && (
        <View style={[ui.card, ui.row, { backgroundColor: color.ink }]}>
          <TodayProgress />
          <Action label="Odpri seznam" icon="arrow" run={() => router.setParams({ tab: 'todo' })} />
        </View>
      )}
      {role === 'vodja' && <Action icon="edit" label="Uredi objekte" run={() => set(true)} />}
      {editing && (
        <Dialog title="Objekti" close={() => set(false)}>
          <Places />
        </Dialog>
      )}
      <ClubMap />
      {member && <Planner />}
      {role === 'vodja' && (
        <View style={ui.card}>
          <Text style={ui.eyebrow}>Današnji pregled</Text>
          <Text style={ui.section}>Klub danes</Text>
          <Text style={ui.body}>
            Načrtovani obiski članov v demu · {plans.filter((p) => p.day === 14).length}
          </Text>
          <TodayProgress manager />
          <PendingRequests />
        </View>
      )}
    </>
  );
}
