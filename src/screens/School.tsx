import { Moves, MoveProvider } from '../components/Moves';
import { RiderCard } from '../components/Assignment';
import { Enrollments } from './Enrollments';
import { useMapResource } from '../data/useMapResource';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Pressable, Switch, Text, TextInput, View } from 'react-native';
import { Action, Chips, Dialog, Title } from '../components/Controls';
import { DayPicker, Times } from '../components/ScheduleFields';
import { usePresence } from '../data/usePresence';
import { useProfile } from '../data/useAuth';
import { useForecast } from '../data/useForecast';
import { loadSchedule, writeTraining, type Schedule } from '../data/training';
import { clubTime, daysFrom, type Place } from '../logic/occupancy';
import { shiftDay } from '../logic/tasks';
import { forecastLabel } from '../logic/visits';
import {
  canManage,
  draftFor,
  newTrainingDay,
  trainingTimeIssue,
  trainingEnd,
  kinds,
  validateTraining,
  type Draft,
  type Training,
} from '../logic/training';
import { color, ui } from '../theme';

function Dates({ day, set, minimum }: { day: string; minimum?: string; set: (d: string) => void }) {
  const today = clubTime(new Date()).day;
  return (
    <>
      <DayPicker day={day} minimum={minimum} first={today} setDay={set} />
      <View style={[ui.row, { justifyContent: 'space-between', gap: 2 }]}>
        {[-7, 0, 7].map((n) => (
          <Pressable
            key={n}
            disabled={!!minimum && n < 0 && shiftDay(day, n) < minimum}
            accessibilityRole="button"
            onPress={() => set(n ? shiftDay(day, n) : today)}
            style={{
              padding: 8,
              opacity: minimum && n < 0 && shiftDay(day, n) < minimum ? 0.35 : 1,
            }}
          >
            <Text style={[ui.bold, { color: color.olive, fontSize: 13 }]}>
              {n === 0 ? 'Danes' : n < 0 ? '− 7 dni' : '+ 7 dni'}
            </Text>
          </Pressable>
        ))}
      </View>
    </>
  );
}

function Choices<T extends string | number>({
  items,
  value,
  select,
}: {
  items: { id: T; ime: string }[];
  value: T;
  select: (id: T) => void;
}) {
  return (
    <View style={[ui.row, { flexWrap: 'wrap', gap: 6 }]}>
      {items.map((item, i) => (
        <Action
          key={item.id}
          kind={item.id === value ? 'olive' : 'light'}
          label={
            (item.ime || 'Trener') +
            (items.some((x) => x !== item && x.ime === item.ime) ? ' · ' + (i + 1) : '')
          }
          run={() => select(item.id)}
        />
      ))}
    </View>
  );
}

type Edit = { schedule: Schedule; row?: Training };
function Editor({
  edit,
  close,
  done,
}: {
  edit: Edit;
  close: () => void;
  done: (day: string) => void;
}) {
  const { schedule, row } = edit;
  const profile = useProfile();
  const [now, tick] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => tick(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  const today = clubTime(now).day;
  const [draft, set] = useState(() => {
    const base = draftFor(
      schedule.day,
      schedule.trainers.length === 1 ? schedule.trainers[0].id : '',
      schedule.places[0]?.id ?? 0,
      row,
    );
    return row ? base : { ...base, ...newTrainingDay(schedule.day, now) };
  });
  const [custom, setCustom] = useState(() => !['30', '45', '60'].includes(draft.duration));
  const finish = trainingEnd(draft.start, draft.duration);
  const [error, warn] = useState('');
  const [busy, wait] = useState(false);
  const lock = useRef(false);
  const place = schedule.places.find((p) => p.id === draft.place);
  const trainer = schedule.trainers.find((p) => p.id === draft.trainer);
  const timeIssue = trainingTimeIssue(draft, now);
  const issue = validateTraining(draft, now);
  function patch(fields: Partial<Draft>) {
    set({ ...draft, ...fields });
    warn('');
  }
  async function save(remove = false) {
    if (lock.current) return;
    const problem = validateTraining(draft, new Date());
    if (!remove && (problem || !place || !trainer || !canManage(profile, draft.trainer))) {
      warn(problem || 'Preveri objekt in trenerja.');
      return;
    }
    lock.current = true;
    wait(true);
    try {
      await writeTraining(draft, row, remove);
      done(remove ? schedule.day : draft.day);
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Preveri povezavo.');
      lock.current = false;
      wait(false);
    }
  }
  return (
    <Dialog
      title={row ? 'Uredi termin' : 'Nov termin'}
      close={() => {
        if (!lock.current) close();
      }}
    >
      <View pointerEvents={busy ? 'none' : 'auto'} style={{ gap: 10 }}>
        <Chips
          values={Object.values(kinds)}
          value={kinds[draft.kind]}
          select={(s) => patch({ kind: s === kinds.trening ? 'trening' : 'jahalna_sola' })}
        />
        {draft.kind === 'trening' && (
          <>
            <View style={[ui.row, { justifyContent: 'space-between' }]}>
              <Text style={ui.bold}>Individualni trening</Text>
              <Switch
                accessibilityLabel="Individualni trening"
                value={draft.individual}
                onValueChange={(individual) => patch({ individual, member: '' })}
                trackColor={{ true: color.olive }}
              />
            </View>
            {draft.individual && (
              <>
                <Text style={ui.note}>Član</Text>
                {!schedule.pairs ? (
                  <Text style={ui.note}>Seznam članov ni na voljo.</Text>
                ) : (
                  <Choices
                    items={schedule.pairs
                      .filter((p) => p.konj === null)
                      .map((p) => ({ id: p.clan, ime: p.ime }))}
                    value={draft.member}
                    select={(member) => patch({ member })}
                  />
                )}
              </>
            )}
          </>
        )}
        {row?.clan_id ? (
          <Text style={ui.note}>Za spremembo začetka uporabi »Prestavitev« v urniku.</Text>
        ) : (
          <>
            <Dates minimum={today} day={draft.day} set={(day) => patch({ day })} />
            <Times
              labels={['Začetek']}
              values={[draft.start]}
              change={(_, start) => patch({ start })}
            />
          </>
        )}
        <Text style={ui.bold}>Trajanje</Text>
        <Chips
          disabled={(value) => value !== 'Drugo' && !trainingEnd(draft.start, value.split(' ')[0])}
          values={['30 min', '45 min', '60 min', 'Drugo']}
          value={custom ? 'Drugo' : draft.duration + ' min'}
          select={(choice) => {
            const other = choice === 'Drugo';
            setCustom(other);
            patch({ duration: other ? (custom ? draft.duration : '') : choice.split(' ')[0] });
          }}
        />
        {custom && (
          <TextInput
            accessibilityLabel="Trajanje v minutah"
            placeholder="Vpišite trajanje v minutah"
            keyboardType="number-pad"
            value={draft.duration}
            onChangeText={(duration) => patch({ duration })}
            style={[ui.bold, { backgroundColor: color.paper, padding: 12, borderRadius: 12 }]}
          />
        )}
        <View style={[ui.row, { justifyContent: 'space-between' }]}>
          <Text style={ui.note}>Konec termina</Text>
          <Text style={[ui.bold, { color: color.olive }]}>{finish || '—'}</Text>
        </View>
        {timeIssue && (
          <Text accessibilityRole="alert" style={[ui.bold, { color: '#953723' }]}>
            {timeIssue}
          </Text>
        )}
        <Text style={ui.bold}>Objekt</Text>
        <Choices items={schedule.places} value={draft.place} select={(place) => patch({ place })} />
        {(draft.kind === 'jahalna_sola' || !draft.individual) && (
          <>
            <Text style={ui.note}>Največje število udeležencev</Text>
            <TextInput
              accessibilityLabel="Največje število udeležencev"
              keyboardType="number-pad"
              placeholder="Število mest"
              value={draft.seats}
              onChangeText={(seats) => patch({ seats })}
              style={[ui.bold, { backgroundColor: color.paper, padding: 12, borderRadius: 12 }]}
            />
          </>
        )}
        <Text style={ui.bold}>Odgovorni trener ali inštruktor</Text>
        {profile.role === 'vodja' ? (
          <Choices
            items={schedule.trainers}
            value={draft.trainer}
            select={(trainer) => patch({ trainer })}
          />
        ) : (
          <Text style={ui.body}>{profile.name || profile.email}</Text>
        )}
        <View
          style={{
            backgroundColor: draft.exclusive ? '#e7efdf' : color.paper,
            borderRadius: 14,
            padding: 14,
            gap: 10,
          }}
        >
          <View style={ui.row}>
            <Text style={[ui.bold, { flex: 1 }]}>Želite rezervirati celoten objekt?</Text>
            <Switch
              accessibilityLabel="Želite rezervirati celoten objekt?"
              value={draft.exclusive}
              onValueChange={(exclusive) => patch({ exclusive })}
              trackColor={{ false: '#767676', true: '#425a28' }}
              thumbColor="#ffffff"
              ios_backgroundColor="#767676"
              style={{ transform: [{ scale: 1.15 }] }}
            />
          </View>
          <Text style={ui.note}>
            V času termina bo celoten objekt rezerviran za vaš trening oziroma jahalno šolo.
          </Text>
        </View>
        {!!(error || issue) && (error || issue) !== timeIssue && (
          <Text style={[ui.bold, { color: '#953723' }]}>{error || issue}</Text>
        )}
        <Action kind="olive" label={busy ? 'Shranjujem …' : 'Shrani termin'} run={() => save()} />
        {row && (
          <Action
            kind="danger"
            label="Izbriši termin"
            run={() =>
              Alert.alert('Izbrišem termin?', schedule.day, [
                { text: 'Prekliči' },
                { text: 'Izbriši', onPress: () => save(true) },
              ])
            }
          />
        )}
      </View>
    </Dialog>
  );
}

function Entry({
  reload,
  row,
  schedule,
  places,
  open,
}: {
  reload: () => void;
  row: Training;
  schedule: Schedule;
  places?: Place[];
  open: () => void;
}) {
  const p = places?.find((p) => p.id === row.objekt_id);
  const capacity = schedule.places.find((item) => item.id === row.objekt_id)?.kapaciteta;
  const { badge } = usePresence();
  const coach = schedule.trainers.find((t) => t.id === row.trener_id);
  const riders = schedule.riders.filter((r) => r.termin === row.id);
  const count = row.clan_id ? 1 : riders.length;
  const school = row.vrsta === 'jahalna_sola';
  const a = row.zacetek.slice(0, 5),
    b = row.konec.slice(0, 5);
  const label =
    p && !row.ekskluzivno
      ? forecastLabel(p, { a, b })
      : capacity && !row.ekskluzivno && count > capacity
        ? 'Presežena kapaciteta objekta'
        : '';
  return (
    <View style={ui.card}>
      <Pressable
        accessibilityRole="button"
        onPress={open}
        style={({ pressed }) => [
          {
            paddingLeft: 10,
            borderLeftWidth: 4,
            borderLeftColor: school ? color.brown : color.olive,
          },
          pressed && ui.pressed,
        ]}
      >
        <Text style={[ui.eyebrow, { color: school ? color.brown : color.olive }]}>
          {school ? kinds.jahalna_sola : kinds.trening} · {a}–{b}
        </Text>
        <Text style={ui.bold}>
          {schedule.places.find((p) => p.id === row.objekt_id)?.ime || 'Objekt'}
        </Text>
        <Text style={ui.note}>
          {coach?.ime || 'Trener'}
          {badge(row.trener_id)} ·{' '}
          {row.ekskluzivno
            ? 'Rezerviran celoten objekt'
            : 'Skupna uporaba · število konj ' + count}
        </Text>
        {!row.clan_id && (
          <>
            <Text style={ui.bold}>
              {row.stevilo_udelezencev
                ? 'Prijave · ' +
                  riders.length +
                  ' / ' +
                  row.stevilo_udelezencev +
                  '   ·   Prosta mesta · ' +
                  (row.stevilo_udelezencev - riders.length)
                : 'Za prijave določi število mest'}
            </Text>
          </>
        )}
        {!!label && <Text style={[ui.bold, { color: color.brown }]}>Zasedenost · {label}</Text>}
      </Pressable>
      {!!row.clan_id && <Moves training={row.id} />}
      {riders.map((r) => (
        <RiderCard key={r.vpis} row={r} reload={reload} />
      ))}
    </View>
  );
}

export function School() {
  const { role } = useProfile();
  return (
    <MoveProvider>
      {role === 'clan' ? (
        <>
          <Enrollments />
        </>
      ) : (
        <StaffSchedule />
      )}
    </MoveProvider>
  );
}
function StaffSchedule() {
  const profile = useProfile();
  const [day, setDay] = useState(() => clubTime(new Date()).day);
  const [edit, setEdit] = useState<Edit>();
  const { snapshot, refresh } = useForecast(day);
  const load = useCallback((signal: AbortSignal) => loadSchedule(day, signal), [day]);
  const { snapshot: result, refresh: reload } = useMapResource(load, 0);
  if (!canManage(profile, profile.id)) return null;
  const schedule = result?.day === day ? result : undefined;
  function retry() {
    reload();
    refresh();
  }
  const available = schedule && schedule.trainers.length > 0 && schedule.places.length > 0;
  return (
    <>
      <Title
        caption={profile.role === 'vodja' ? 'Vsi trenerji' : 'Moj urnik'}
        title="Šola in treningi"
      />
      <Dates day={day} set={setDay} />
      {!schedule ? (
        result === null ? (
          <Action label="Urnik ni na voljo · Poskusi znova" run={retry} />
        ) : (
          <Text style={ui.note}>Nalagam urnik …</Text>
        )
      ) : (
        <>
          {available ? (
            <Action label="Nov termin" icon="plus" kind="olive" run={() => setEdit({ schedule })} />
          ) : (
            <Text style={ui.note}>Za nov termin potrebujemo časovni objekt in trenerja.</Text>
          )}
          {!schedule.rows.length && <Text style={ui.note}>Za ta dan ni terminov.</Text>}
          {snapshot?.error ? (
            <Action label="Zasedenost ni na voljo · Poskusi znova" run={refresh} />
          ) : (
            !daysFrom(clubTime(new Date()).day).includes(day) && (
              <Text style={ui.note}>Skupna zasedenost je vidna od danes do sedem dni vnaprej.</Text>
            )
          )}
          {schedule.rows.map((row) => (
            <Entry
              reload={reload}
              key={row.id}
              row={row}
              schedule={schedule}
              places={snapshot?.places}
              open={() => setEdit({ schedule, row })}
            />
          ))}
        </>
      )}
      {edit && (
        <Editor
          edit={
            schedule
              ? {
                  ...edit,
                  schedule: { ...edit.schedule, places: schedule.places, riders: schedule.riders },
                }
              : edit
          }
          close={() => setEdit(undefined)}
          done={(next) => {
            setEdit(undefined);
            setDay(next);
            retry();
          }}
        />
      )}
    </>
  );
}
