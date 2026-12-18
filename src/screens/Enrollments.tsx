import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { Action, Chips, Title } from '../components/Controls';
import { useMapResource } from '../data/useMapResource';
import { photoUrl } from '../data/horses';
import { lessons, schoolHorses, enroll, type Lesson, type Pony } from '../data/enrollment';
import {
  enrollmentIssue,
  lateMessage,
  isLate,
  type Operation,
  type Choice,
} from '../logic/enrollment';
import { color, ui } from '../theme';

const date = new Intl.DateTimeFormat('sl-SI', { timeZone: 'Europe/Ljubljana', dateStyle: 'full' });
const time = new Intl.DateTimeFormat('sl-SI', {
  timeZone: 'Europe/Ljubljana',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

function Horse({ horse, chosen, select }: { horse: Pony; chosen: boolean; select: () => void }) {
  const [url, set] = useState<string>();
  useEffect(() => {
    let active = true;
    if (horse.fotografija)
      void photoUrl({ id: horse.id, fotografija: horse.fotografija }).then(
        (u) => {
          if (active) set(u);
        },
        () => {},
      );
    return () => {
      active = false;
    };
  }, [horse.id, horse.fotografija]);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ checked: chosen }}
      onPress={select}
      style={[
        ui.row,
        {
          padding: 9,
          borderRadius: 16,
          backgroundColor: chosen ? color.olive : color.paper,
          gap: 6,
        },
      ]}
    >
      {url && <Image source={{ uri: url }} style={{ width: 36, height: 36, borderRadius: 18 }} />}
      <Text style={[ui.bold, { color: chosen ? color.paper : color.ink }]}>
        {chosen ? '✓ ' : ''}
        {horse.ime}
      </Text>
    </Pressable>
  );
}
function Wishes({
  a,
  b,
  first,
  second,
}: {
  a: Choice;
  b: Choice;
  first: (n: Choice) => void;
  second: (n: Choice) => void;
}) {
  const { snapshot, refresh } = useMapResource(schoolHorses, 0);
  if (snapshot === undefined) return <ActivityIndicator />;
  if (!snapshot) return <Action label="Konji niso na voljo · Poskusi znova" run={refresh} />;
  return (
    <>
      <Text style={ui.note}>
        Izbira konja predstavlja vašo željo in ne zagotavlja, da boste tega konja tudi dobili.
      </Text>
      {[first, second].map((set, i) => {
        const value = i ? b : a;
        return (
          <View key={i} style={{ gap: 8 }}>
            <Text style={ui.bold}>{i ? 'Druga izbira' : 'Prva izbira'} · neobvezno</Text>
            <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
              <Action
                label="Brez želje"
                kind={value === null ? 'olive' : 'light'}
                run={() => set(null)}
              />
              {snapshot
                .filter((h) => h.id !== (i ? a : b))
                .map((h) => (
                  <Horse key={h.id} horse={h} chosen={value === h.id} select={() => set(h.id)} />
                ))}
            </View>
          </View>
        );
      })}
    </>
  );
}
function Card({ row, done }: { row: Lesson; done: (s: string) => void }) {
  const [a, first] = useState(row.prva),
    [b, second] = useState(row.druga);
  const [mode, show] = useState<Operation>();
  const [error, warn] = useState('');
  const [busy, wait] = useState(false);
  const [late, setLate] = useState(false);
  const lock = useRef(false);
  const free = row.mesta - row.prijavljeni;
  const start = new Date(row.zacetek),
    end = new Date(row.konec);
  function open(op?: Operation) {
    first(row.prva);
    second(row.druga);
    warn('');
    show(op);
    setLate(isLate(row.zacetek, Date.now()));
  }
  async function save(op: Operation) {
    if (lock.current) return;
    const problem = enrollmentIssue(row.zacetek, free, op, a, b, Date.now());
    if (problem) {
      warn(problem);
      return;
    }
    if (op === 'odjava' && !late && isLate(row.zacetek, Date.now())) {
      setLate(true);
      return;
    }
    lock.current = true;
    wait(true);
    warn('');
    try {
      await enroll(row, op, a, b, op === 'odjava' && late);
      done(
        op === 'odjava'
          ? 'Odjava je potrjena.'
          : op === 'prijava'
            ? 'Prijava je potrjena.'
            : 'Želje so shranjene.',
      );
    } catch (e) {
      if (e instanceof Error && e.message === lateMessage) setLate(true);
      else warn(e instanceof Error ? e.message : 'Preveri povezavo.');
    } finally {
      wait(false);
      lock.current = false;
    }
  }
  return (
    <View
      style={[
        ui.card,
        { gap: 10, borderLeftWidth: 4, borderLeftColor: row.moja ? color.olive : color.brown },
      ]}
    >
      <Text style={ui.eyebrow}>{date.format(start)}</Text>
      <Text style={ui.section}>
        {time.format(start)}–{time.format(end)} · {(end.getTime() - start.getTime()) / 60000} min
      </Text>
      <Text style={ui.bold}>
        {row.objekt} · {row.trener || 'Inštruktor'}
      </Text>
      <Text style={[ui.bold, { color: row.moja ? color.olive : color.brown }]}>
        {row.moja ? '✓ Potrjena prijava' : 'Brez prijave'} ·{' '}
        {free ? 'Prosta mesta · ' + free + ' / ' + row.mesta : 'Zasedeno'}
      </Text>
      {busy ? (
        <ActivityIndicator />
      ) : mode ? (
        <>
          {mode === 'odjava' ? (
            <Text accessibilityRole="alert" style={ui.bold}>
              {late ? lateMessage : 'Želite potrditi odjavo s termina?'}
            </Text>
          ) : (
            <Wishes a={a} b={b} first={first} second={second} />
          )}
          {!!error && (
            <Text accessibilityRole="alert" style={[ui.bold, { color: '#953723' }]}>
              {error}
            </Text>
          )}
          <Action
            kind={mode === 'odjava' ? 'danger' : 'olive'}
            label={
              mode === 'odjava'
                ? 'Potrdi odjavo'
                : mode === 'prijava'
                  ? 'Potrdi prijavo'
                  : 'Shrani želje'
            }
            run={() => void save(mode)}
          />
          <Action label="Prekliči" run={() => open()} />
        </>
      ) : row.moja ? (
        <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
          <Action label="Moje želje" run={() => open('zelje')} />
          <Action label="Odjava" kind="danger" run={() => open('odjava')} />
        </View>
      ) : (
        free > 0 && <Action label="Prijavi se" kind="olive" run={() => open('prijava')} />
      )}
    </View>
  );
}
export function Enrollments() {
  const { snapshot, refresh, live } = useMapResource(lessons, 0);
  const [filter, select] = useState('Vsi termini');
  const [message, set] = useState('');
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const rows = snapshot?.filter(
    (r) => Date.parse(r.zacetek) > now && (filter === 'Vsi termini' || r.moja),
  );
  return (
    <>
      <Title caption="Prihodnji termini" title="Jahalna šola" />
      <Chips values={['Vsi termini', 'Moje prijave']} value={filter} select={select} />
      {!!message && (
        <Text accessibilityRole="alert" style={ui.bold}>
          {message}
        </Text>
      )}
      {snapshot === undefined ? (
        <ActivityIndicator />
      ) : !snapshot ? (
        <Action label="Termini niso na voljo · Poskusi znova" run={refresh} />
      ) : (
        <>
          {!live && <Action label="Povezovanje · Osveži" run={refresh} />}
          {!rows?.length && (
            <Text style={ui.note}>
              {filter === 'Vsi termini'
                ? 'Trenutno ni razpisanih terminov.'
                : 'Nimaš prihodnjih prijav.'}
            </Text>
          )}
          {rows?.map((row) => (
            <Card
              key={[row.id, row.moja, row.prva, row.druga, row.zacetek].join('-')}
              row={row}
              done={(s) => {
                set(s);
                refresh();
              }}
            />
          ))}
        </>
      )}
    </>
  );
}
