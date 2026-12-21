import { TermCard, TermFilter, TermTabs } from '../components/TermControls';
import { Moves } from '../components/Moves';
import { useProfile } from '../data/useAuth';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Text, View } from 'react-native';
import { Action, Title } from '../components/Controls';
import { useMapResource } from '../data/useMapResource';
import { Horse, Assignment } from '../components/Assignment';
import { lessons, ownedHorses, schoolHorses, enroll, type Lesson } from '../data/enrollment';
import {
  tabs,
  filters,
  matchesTerm,
  enrollmentIssue,
  lateMessage,
  isLate,
  type HorseMode,
  choiceIssue,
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

function Owned({ value, choose }: { value: Choice; choose: (id: number) => void }) {
  const { id } = useProfile();
  const load = useCallback((signal: AbortSignal) => ownedHorses(id, signal), [id]);
  const { snapshot, refresh } = useMapResource(load, 0);
  if (snapshot === undefined) return <ActivityIndicator />;
  if (!snapshot) return <Action label="Ponovno naloži moje konje" run={refresh} />;
  if (!snapshot.length) return <Text style={ui.note}>Nimaš vpisanega lastnega konja.</Text>;
  return (
    <View style={[ui.row, { flexWrap: 'wrap' }]}>
      {snapshot.map((h) => (
        <Horse key={h.id} horse={h} chosen={value === h.id} select={() => choose(h.id)} />
      ))}
    </View>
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
  const [ride, choose] = useState<HorseMode>();
  const [own, pick] = useState<Choice>(null);
  const [mode, show] = useState<Operation>();
  const [error, warn] = useState('');
  const [busy, wait] = useState(false);
  const [late, setLate] = useState(false);
  const lock = useRef(false);
  const school = row.vrsta === 'jahalna_sola';
  const free = row.mesta === null ? 0 : row.mesta - row.prijavljeni;
  const start = new Date(row.zacetek),
    end = new Date(row.konec);
  function open(op?: Operation) {
    choose(undefined);
    pick(null);
    first(row.prva);
    second(row.druga);
    warn('');
    show(op);
    setLate(isLate(row.zacetek, Date.now()));
  }
  async function save(op: Operation) {
    if (lock.current) return;
    const problem =
      (!school && op === 'prijava' ? choiceIssue(ride, own) : undefined) ??
      enrollmentIssue(row.zacetek, free, op, a, b, Date.now());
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
      await enroll(row, op, a, b, op === 'odjava' && late, ride, own ?? undefined);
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
    <TermCard kind={row.vrsta}>
      <Text style={ui.eyebrow}>{date.format(start)}</Text>
      <Text style={ui.section}>
        {time.format(start)}–{time.format(end)} · {(end.getTime() - start.getTime()) / 60000} min
      </Text>
      <Text style={ui.bold}>
        {row.objekt} · {row.trener || 'Inštruktor'}
      </Text>
      <Text style={[ui.bold, { color: row.moja ? color.olive : color.brown }]}>
        {row.moja ? '✓ Potrjena prijava' : 'Brez prijave'} ·{' '}
        {row.mesta === null
          ? 'Prijave še niso odprte'
          : 'Prijavljeni · ' + row.prijavljeni + ' / ' + row.mesta + ' · Prosta mesta · ' + free}
      </Text>
      {row.moja != null && <Assignment row={row} first={row.zelja1} second={row.zelja2} />}
      {busy ? (
        <ActivityIndicator />
      ) : mode ? (
        <>
          {mode === 'odjava' ? (
            <Text accessibilityRole="alert" style={ui.bold}>
              {late ? lateMessage : 'Želite potrditi odjavo s termina?'}
            </Text>
          ) : (
            <>
              {!school && mode === 'prijava' && (
                <View style={[ui.row, { flexWrap: 'wrap' }]}>
                  {(['lastni', 'klubski'] as const).map((v) => (
                    <Action
                      key={v}
                      label={v === 'lastni' ? 'Lastni konj' : 'Klubski konj'}
                      kind={ride === v ? 'olive' : 'light'}
                      run={() => {
                        choose(v);
                        warn('');
                        first(null);
                        second(null);
                        pick(null);
                      }}
                    />
                  ))}
                </View>
              )}
              {ride === 'lastni' ? (
                <Owned value={own} choose={pick} />
              ) : (
                (school || mode === 'zelje' || ride === 'klubski') && (
                  <Wishes a={a} b={b} first={first} second={second} />
                )
              )}
            </>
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
          {!row.lastni && <Action label="Moje želje" run={() => open('zelje')} />}
          <Action label="Odjava" kind="danger" run={() => open('odjava')} />
        </View>
      ) : (
        free > 0 && <Action label="Prijavi se" kind="olive" run={() => open('prijava')} />
      )}
    </TermCard>
  );
}
export function Enrollments() {
  const { snapshot, refresh, live } = useMapResource(lessons, 0);
  const [tab, choose] = useState<(typeof tabs)[number]>(tabs[0]);
  const [filter, select] = useState<(typeof filters)[number]>(filters[0]);
  const [message, set] = useState('');
  const [now, tick] = useState(Date.now);
  useEffect(() => {
    const timer = setInterval(() => tick(Date.now()), 10000);
    return () => clearInterval(timer);
  }, []);
  const rows = snapshot?.filter((r) => Date.parse(r.zacetek) > now && matchesTerm(r, tab, filter));
  return (
    <>
      <Title caption="Prihodnji termini" title="Termini" />
      <TermTabs
        values={tabs}
        value={tab}
        select={(v) => {
          choose(v);
          select(filters[0]);
          set('');
        }}
      />
      {tab === tabs[2] ? (
        <Moves />
      ) : (
        <>
          <TermFilter
            key={tab}
            value={filter}
            select={(v) => {
              select(v);
              set('');
            }}
          />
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
                  {filter !== filters[0]
                    ? 'Ni terminov za izbrani filter.'
                    : tab === tabs[0]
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
      )}
    </>
  );
}
