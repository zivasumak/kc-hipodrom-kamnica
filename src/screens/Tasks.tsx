import { usePresence } from '../data/usePresence';
import { useEffect, useRef, useState } from 'react';
import { router } from 'expo-router';
import { View, Text } from 'react-native';
import {
  TimelineRow,
  Action,
  Chips,
  Dialog,
  Form,
  Row,
  Tag,
  Title,
  type Field,
} from '../components/Controls';
import { Button } from '../components/Common';
import { useProfile } from '../data/useAuth';
import { loadHorses } from '../data/horses';
import {
  cancelTask,
  completeTask,
  loadTasks,
  saveNote,
  saveTask,
  submitRequest,
} from '../data/tasks';
import { horseBox, type Horse } from '../logic/horses';
import {
  canRequest,
  displayDate,
  eventTime,
  localDate,
  parseDate,
  saveOnce,
  shiftDay,
  taskActions,
  taskFields,
  taskProgress,
  taskRange,
  taskStatuses,
  taskTypes,
  type Task,
} from '../logic/tasks';
import { horseCaption, HorsePhoto } from './Horses';
import { ui, color } from '../theme';

function horseLabel(horse: Horse) {
  const box = horseBox(horse);
  return [horse.ime, horse.lastnik_id === null ? 'Klubski' : 'Zasebni', box, '#' + horse.id].join(
    ' · ',
  );
}

function HorseMini({ horse }: { horse: Horse }) {
  const caption = horseCaption(horse);
  return (
    <View style={ui.row}>
      <HorsePhoto horse={horse} size={50} />
      <View style={{ flex: 1 }}>
        <Text style={ui.bold}>{horseLabel(horse)}</Text>
        {!!caption && <Text style={ui.note}>{caption}</Text>}
      </View>
    </View>
  );
}

function useTasks(from: string, to: string) {
  const { role } = useProfile();
  const [attempt, retry] = useState(0);
  const [warning, setWarning] = useState<{ from: string; to: string }>();
  if (warning && (warning.from !== from || warning.to !== to)) setWarning(undefined);
  type Data = { tasks: Task[]; horses: Horse[] };
  const key = `${from}/${to}/${attempt}`;
  const [result, setResult] = useState<{ key: string; data: Data | null }>();
  const data = result?.key === key ? result.data : undefined;

  useEffect(() => {
    let active = true;
    Promise.all([loadHorses(), loadTasks(from, to)]).then(
      ([horses, tasks]) => {
        if (active) setResult({ key, data: { horses, tasks } });
      },
      () => {
        if (active) setResult({ key, data: null });
      },
    );
    return () => {
      active = false;
    };
  }, [from, to, key]);

  function reload(conflict = false) {
    setWarning(conflict ? { from, to } : undefined);
    retry((n) => n + 1);
  }

  const conflict = warning && (
    <Text accessibilityRole="alert" style={ui.bold}>
      Sprememba ni dovoljena ali pa opravilo ni več načrtovano. Preveri osveženi seznam.
    </Text>
  );
  const feedback = (
    <>
      {conflict && role === 'konjar' ? (
        <Dialog title="Izvedba ni bila shranjena" close={() => setWarning(undefined)}>
          {conflict}
        </Dialog>
      ) : (
        conflict
      )}
      {data === null ? (
        <View style={[ui.card, { width: '100%' }]}>
          <Text style={ui.note}>Opravil ni mogoče naložiti. Preveri povezavo.</Text>
          <Action label="Poskusi znova" run={() => reload()} />
        </View>
      ) : !data ? (
        <Text style={ui.note}>Nalagam opravila …</Text>
      ) : (
        <Action label="Osveži seznam" run={() => reload()} />
      )}
    </>
  );
  return { data, feedback, reload };
}

export function useTaskSave(
  onConflict?: () => void,
  denied = 'Opravilo lahko ustvari samo vodja.',
) {
  const saving = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  async function submit(action: () => Promise<void>, success: () => void) {
    setError('');
    try {
      await saveOnce(saving, action, success, setBusy);
    } catch (e) {
      // Obstoječe funkcije ob zavrnjeni spremembi sprožijo RAISE EXCEPTION.
      if (e && typeof e === 'object' && 'code' in e && e.code === 'P0001') {
        if (onConflict) onConflict();
        else setError(denied);
      } else {
        setError('Shranjevanje ni uspelo. Preveri povezavo in poskusi znova.');
      }
    }
  }
  const alert = !!error && (
    <Text accessibilityRole="alert" style={{ color: '#a03d32' }}>
      {error}
    </Text>
  );
  return { busy, submit, alert, clearError: () => setError('') };
}

const types = Object.entries(taskTypes).map(([value, label]) => ({ value, label }));

export function TaskEditor({
  close,
  task,
  day = localDate(),
  horses,
  onConflict,
}: {
  close: (savedDay?: string) => void;
  task?: Task;
  day?: string;
  horses?: Horse[];
  onConflict?: () => void;
}) {
  const { role } = useProfile();
  const manager = role === 'vodja';
  const [choices, setChoices] = useState<Horse[] | null | undefined>(horses);
  const [attempt, retry] = useState(0);
  const { busy, submit, alert } = useTaskSave(
    onConflict,
    manager ? undefined : 'Zahtevek lahko oddaš samo za svojega konja.',
  );

  // Bližnjica v zavihku Klub še nima seznama konj.
  useEffect(() => {
    if (horses) return;
    let active = true;
    loadHorses().then(
      (rows) => {
        if (active) setChoices(rows);
      },
      () => {
        if (active) setChoices(null);
      },
    );
    return () => {
      active = false;
    };
  }, [horses, attempt]);

  const fields: Field[] = [
    [
      'vrsta',
      'Vrsta opravila',
      task?.vrsta ?? '',
      {
        dropdown: [{ value: '', label: 'Izberi vrsto' }, ...types],
      },
    ],
    ['datum', 'Datum · DD.MM.LLLL', displayDate(task?.datum ?? day)],
    ['predvideni_cas', 'Čas · HH:MM', task?.predvideni_cas.slice(0, 5) ?? '15:00'],
    ['navodila', 'Navodila', task?.navodila ?? '', 'long'],
  ];
  if (!task && choices) {
    fields.unshift([
      'konj_id',
      'Konj',
      '',
      {
        dropdown: [
          { value: '', label: 'Izberi konja' },
          ...choices.map((h) => ({ value: String(h.id), label: horseLabel(h) })),
        ],
      },
    ]);
  }
  const horse = choices?.find((h) => h.id === task?.konj_id);
  return (
    <Dialog
      title={task ? 'Uredi opravilo' : manager ? 'Novo opravilo' : 'Zahtevek za opravilo'}
      close={() => {
        if (!busy) close();
      }}
    >
      {choices === null ? (
        <>
          <Text style={ui.note}>Konjev ni mogoče naložiti. Preveri povezavo.</Text>
          <Action
            label="Poskusi znova"
            run={() => {
              setChoices(undefined);
              retry((n) => n + 1);
            }}
          />
        </>
      ) : !choices ? (
        <Text style={ui.note}>Nalagam konje …</Text>
      ) : !choices.length ? (
        <Text style={ui.note}>Ni še dodanih konj.</Text>
      ) : (
        <>
          {horse && <HorseMini horse={horse} />}
          {!manager && <Text style={ui.note}>Opravilo bo na seznamu šele po potrditvi vodje.</Text>}
          <Form
            fields={fields}
            busy={busy}
            label={manager ? 'Shrani opravilo' : 'Oddaj zahtevek'}
            save={(values) => {
              const input = task ? { ...values, konj_id: String(task.konj_id) } : values;
              const result = taskFields(input, choices);
              if (typeof result === 'string') return result;
              void submit(
                () => (manager ? saveTask(result, task?.id) : submitRequest(result)),
                () => close(result.datum),
              );
            }}
          >
            {alert}
          </Form>
        </>
      )}
    </Dialog>
  );
}

type DetailProps = {
  task: Task;
  horse: Horse;
  reload: (conflict?: boolean) => void;
  close?: () => void;
  saved?: (day: string) => void;
};

function Details({ task, horse, reload, close, saved }: DetailProps) {
  const { badge } = usePresence();
  const profile = useProfile();
  const allowed = taskActions(profile, horse.lastnik_id, task.status);
  const [mode, set] = useState<'view' | 'note' | 'edit' | 'cancel'>('view');
  function refresh(conflict = false) {
    close?.();
    reload(conflict);
  }
  const onConflict = () => refresh(true);
  const { busy, submit, alert, clearError } = useTaskSave(onConflict);
  const title = taskTypes[task.vrsta];
  const time = task.predvideni_cas.slice(0, 5);
  const status = <Tag value={taskStatuses[task.status]} />;
  if (mode === 'edit' && allowed.edit) {
    return (
      <TaskEditor
        task={task}
        horses={[horse]}
        close={(date) => (date ? saved?.(date) : close?.())}
        onConflict={onConflict}
      />
    );
  }
  if (mode === 'cancel' && allowed.cancel) {
    return (
      <Dialog
        title="Prekliči opravilo?"
        close={() => {
          if (!busy) set('view');
        }}
      >
        <Text style={ui.body}>
          {horse.ime} · {title} · {displayDate(task.datum)} · {time}
        </Text>
        <Text style={ui.note}>Preklica ni mogoče razveljaviti.</Text>
        {alert}
        {busy ? (
          <Text style={ui.note}>Preklicujem …</Text>
        ) : (
          <>
            <Action
              label="Potrdi preklic"
              kind="danger"
              run={() => submit(() => cancelTask(task.id), refresh)}
            />
            <Action label="Nazaj" run={() => set('view')} />
          </>
        )}
      </Dialog>
    );
  }
  const content = (
    <>
      {close ? (
        <View style={ui.row}>
          <Text style={ui.bold}>
            {displayDate(task.datum)} · {time}
          </Text>
          {status}
        </View>
      ) : (
        <>
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <Text style={ui.bold}>{time}</Text>
            {status}
          </View>
          <Text style={ui.section}>{title}</Text>
        </>
      )}
      <HorseMini horse={horse} />
      {!!task.preklicano_ob && (
        <Text style={[ui.bold, { color: '#9e4335' }]}>
          Preklicano · {task.preklical_id === horse.lastnik_id ? 'Lastnik konja' : 'Vodja'} ·{' '}
          {eventTime(task.preklicano_ob)}
          {'\n'}Opravila ni dovoljeno izvesti.
        </Text>
      )}
      <Row title="Navodila" sub={task.navodila} />
      {!!task.opomba_lastnika && (
        <View style={[ui.card, { backgroundColor: '#f6efe5' }]}>
          <Text style={ui.bold}>
            Opomba lastnika · {task.opomba_ob && eventTime(task.opomba_ob)}
          </Text>
          <Text style={ui.body}>{task.opomba_lastnika}</Text>
        </View>
      )}
      {profile.role === 'konjar' && (
        <View style={{ gap: 5 }}>
          {!!horse.prehrana && <Text style={ui.note}>Prehrana · {horse.prehrana}</Text>}
          {!!horse.navodila_izpust && <Text style={ui.note}>Izpust · {horse.navodila_izpust}</Text>}
          {!!horse.navodila_sprehajalka && (
            <Text style={ui.note}>Sprehajalka · {horse.navodila_sprehajalka}</Text>
          )}
          {!!horse.kompatibilnost && (
            <Text style={ui.note}>Združljivost · {horse.kompatibilnost}</Text>
          )}
          {!!horse.posebna_nega && <Text style={ui.bold}>Posebna nega · {horse.posebna_nega}</Text>}
          {!!horse.opombe && <Text style={ui.bold}>Opombe in opozorila · {horse.opombe}</Text>}
        </View>
      )}
      {!!task.performer && !!task.opravljeno_ob && (
        <Row
          title="Izvedba"
          sub={task.performer + badge(task.opravil_id) + ' · ' + eventTime(task.opravljeno_ob)}
        />
      )}
      {profile.role === 'konjar' && (busy || alert) ? (
        <Dialog
          title={busy ? 'Shranjujem izvedbo …' : 'Napaka pri shranjevanju'}
          close={() => {
            if (!busy) clearError();
          }}
        >
          <Text style={ui.body}>
            {horse.ime} · {title} · {time}
          </Text>
          {alert}
        </Dialog>
      ) : (
        alert
      )}
      {allowed.note &&
        (mode === 'note' ? (
          <Form
            fields={[['note', 'Opomba', task.opomba_lastnika ?? '', 'long']]}
            busy={busy}
            label="Shrani opombo"
            save={({ note }) => {
              if (!note) return 'Vnesi opombo.';
              void submit(() => saveNote(task.id, note), refresh);
            }}
          />
        ) : (
          <Action
            label={task.opomba_lastnika ? 'Uredi opombo' : 'Dodaj opombo'}
            run={() => set('note')}
          />
        ))}
      {allowed.edit && !busy && <Action label="Uredi opravilo" run={() => set('edit')} />}
      {allowed.complete && (
        <Button
          label={busy ? 'Shranjujem …' : '✓  Označi kot opravljeno'}
          disabled={busy}
          onPress={() => submit(() => completeTask(task.id), refresh)}
        />
      )}
      {allowed.cancel && !busy && (
        <Action label="Prekliči opravilo" kind="danger" run={() => set('cancel')} />
      )}
    </>
  );
  return close ? (
    <Dialog
      title={title}
      close={() => {
        if (!busy) close();
      }}
    >
      {content}
    </Dialog>
  ) : (
    <View style={ui.card}>{content}</View>
  );
}

export function Tasks() {
  const profile = useProfile();
  const [filter, set] = useState('Danes');
  const [selected, select] = useState<number>();
  const [creating, create] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const { from, to } = taskRange(filter);
  const { data, feedback, reload } = useTasks(from, to);
  const horses = data?.horses.filter((h) => canRequest(profile, h.lastnik_id));
  const task = data?.tasks.find((t) => t.id === selected);
  const horse = horses?.find((h) => h.id === task?.konj_id);
  return (
    <>
      <Title caption="Moji konji" title="Opravila">
        {!!horses?.length && (
          <Action label="Nov zahtevek" icon="plus" kind="dark" run={() => create(true)} />
        )}
      </Title>
      <View style={[ui.row, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
        <Chips values={['Danes', 'Jutri', 'Ta teden']} value={filter} select={set} />
        {feedback}
      </View>
      {horses?.length === 0 && <Text style={ui.note}>V profilu še nimaš dodanega konja.</Text>}
      {data &&
        horses?.map((h) => {
          const rows = data.tasks.filter((t) => t.konj_id === h.id);
          return (
            <View style={ui.card} key={h.id}>
              <HorseMini horse={h} />
              <Text style={ui.eyebrow}>
                {filter} · {displayDate(from)}
                {from !== to && ' – ' + displayDate(to)}
              </Text>
              {!rows.length && <Text style={ui.note}>Za to obdobje ni opravil.</Text>}
              {rows.map((t) => (
                <TimelineRow
                  key={t.id}
                  title={taskTypes[t.vrsta]}
                  time={t.predvideni_cas.slice(0, 5)}
                  subtitle={(from !== to ? displayDate(t.datum) + ' · ' : '') + t.navodila}
                  status={taskStatuses[t.status]}
                  run={() => select(t.id)}
                />
              ))}
            </View>
          );
        })}
      {task && horse && (
        <Details task={task} horse={horse} close={() => select(undefined)} reload={reload} />
      )}
      {creating && horses && (
        <TaskEditor
          horses={horses}
          day={from}
          close={(savedDay) => {
            create(false);
            if (savedDay) {
              setSubmitted(true);
              reload();
            }
          }}
        />
      )}
      {submitted && (
        <Dialog title="Zahtevek je oddan" close={() => setSubmitted(false)}>
          <Text style={ui.body}>
            Zahtevek čaka na potrditev vodje. Status lahko preveriš v Sporočilih.
          </Text>
          <Action
            label="Odpri sporočila"
            kind="dark"
            run={() => router.setParams({ tab: 'messages' })}
          />
        </Dialog>
      )}
    </>
  );
}

function Progress({ tasks }: { tasks: Task[] }) {
  const { done, total, percent } = taskProgress(tasks);
  return (
    <View style={[ui.card, ui.row, { backgroundColor: color.ink }]}>
      <Text style={[ui.bold, { color: 'white' }]}>
        {done} od {total} opravljenih
      </Text>
      <View style={{ flex: 1, height: 6, borderRadius: 4, backgroundColor: '#484745' }}>
        <View style={{ width: `${percent}%`, height: 6, backgroundColor: '#adba9d' }} />
      </View>
      <Text style={{ color: 'white' }}>{percent}%</Text>
    </View>
  );
}

function DailyTasks() {
  const { badge } = usePresence();
  const { role } = useProfile();
  const manager = role === 'vodja';
  const [day, choose] = useState(() => localDate());
  const [picking, pick] = useState(false);
  const [selected, select] = useState<number>();
  const [creating, create] = useState(false);
  const { data, feedback, reload } = useTasks(day, day);
  const horses = new Map(data?.horses.map((h) => [h.id, h]));
  const task = data?.tasks.find((t) => t.id === selected);
  const horse = task && horses.get(task.konj_id);
  const today = localDate();
  const days: Record<string, string> = {
    '‹ Prejšnji': shiftDay(day, -1),
    Danes: today,
    Jutri: shiftDay(today, 1),
    'Naslednji ›': shiftDay(day, 1),
  };
  function saved(date?: string) {
    select(undefined);
    create(false);
    if (date) {
      choose(date);
      reload();
    }
  }
  return (
    <>
      <Title caption={displayDate(day)} title={manager ? 'Skupna opravila' : 'Dnevni to-do'}>
        {manager && !!data?.horses.length && (
          <Action label="Novo opravilo" icon="plus" kind="dark" run={() => create(true)} />
        )}
      </Title>
      <Chips
        values={Object.keys(days)}
        value={day === today ? 'Danes' : day === days.Jutri ? 'Jutri' : ''}
        select={(label) => choose(days[label])}
      />
      <View style={[ui.row, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
        <Action label="Izberi datum" icon="calendar" run={() => pick(true)} />
        {feedback}
      </View>
      {picking && (
        <Dialog title="Izberi datum" close={() => pick(false)}>
          <Form
            fields={[['datum', 'Datum · DD.MM.LLLL', displayDate(day)]]}
            label="Prikaži opravila"
            save={({ datum }) => {
              const next = parseDate(datum);
              if (!next) return 'Vnesi veljaven datum v obliki DD.MM.LLLL.';
              choose(next);
              pick(false);
            }}
          />
        </Dialog>
      )}
      {data && <Progress tasks={data.tasks} />}
      {data && !data.tasks.length && (
        <Text style={ui.note}>
          {!horses.size ? 'Ni še dodanih konj.' : 'Za ta dan ni opravil.'}
        </Text>
      )}
      {data &&
        ['Dopoldne', 'Popoldne'].map((part) => {
          const rows = data.tasks.filter((t) =>
            part === 'Dopoldne' ? t.predvideni_cas < '12:00' : t.predvideni_cas >= '12:00',
          );
          if (!rows.length) return null;
          return (
            <View key={part} style={{ gap: 12 }}>
              <Text style={ui.bold}>{part}</Text>
              {rows.map((task) => {
                const h = horses.get(task.konj_id);
                if (!h) return null;
                return manager ? (
                  <View key={task.id} style={ui.card}>
                    <Row
                      title={task.predvideni_cas.slice(0, 5) + ' · ' + taskTypes[task.vrsta]}
                      sub={horseLabel(h)}
                      run={() => select(task.id)}
                    >
                      <Tag value={taskStatuses[task.status]} />
                    </Row>
                    <Text style={ui.note}>{task.navodila}</Text>
                    {!!task.opomba_lastnika && (
                      <Text style={ui.bold}>Opomba lastnika · {task.opomba_lastnika}</Text>
                    )}
                    {!!task.performer && !!task.opravljeno_ob && (
                      <Text style={ui.note}>
                        {task.performer}
                        {badge(task.opravil_id)} · {eventTime(task.opravljeno_ob)}
                      </Text>
                    )}
                  </View>
                ) : (
                  <Details key={task.id} task={task} horse={h} reload={reload} />
                );
              })}
            </View>
          );
        })}
      {task && horse && (
        <Details
          task={task}
          horse={horse}
          close={() => select(undefined)}
          saved={saved}
          reload={reload}
        />
      )}
      {creating && data && <TaskEditor day={day} horses={data.horses} close={saved} />}
    </>
  );
}

// Obe vlogi imata isti dnevni seznam, dejanja določa prijavljeni profil.
export { DailyTasks as Todo, DailyTasks as Employees };
