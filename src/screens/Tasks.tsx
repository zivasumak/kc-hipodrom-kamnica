import { useState } from 'react';
import { View, Text } from 'react-native';
import { useDemo } from '../data/store';
import { employees } from '../data/fixtures';
import {
  TimelineRow,
  Action,
  Chips,
  Dialog,
  Form,
  Row,
  Tag,
  Title,
  dateField,
} from '../components/Controls';
import { Button } from '../components/Common';
import { HorseMini } from './Horses';
import { ui, color } from '../theme';
import { assigned, initials, stamp, timeValue } from '../logic/schedule';
import type { Task } from '../types/demo';

export function TaskEditor({
  close,
  task,
  manager = false,
}: {
  close: () => void;
  task?: Task;
  manager?: boolean;
}) {
  const { role, horses, tasks, setTasks } = useDemo();
  const choices = horses.filter((h) => manager || h.owner === role);
  return (
    <Dialog
      title={task ? 'Uredi opravilo' : manager ? 'Novo opravilo' : 'Zahtevek za opravilo'}
      close={close}
    >
      <Form
        fields={[
          [
            'horse',
            'Konj',
            choices.find((h) => h.id === task?.horse)?.name ?? choices[0].name,
            choices.map((h) => h.name),
          ],
          [
            'title',
            'Vrsta opravila',
            task?.title ?? 'Dodatno krtačenje',
            [
              'Dodatno krtačenje',
              'Izpust',
              'Sprehajalec',
              'Hranjenje',
              'Čiščenje boksa',
              ...(task ? [task.title] : []),
            ].filter((v, i, a) => a.indexOf(v) === i),
          ],
          dateField(task?.day ?? (manager ? 14 : 15)),
          ['time', 'Čas · HH:MM', task?.time ?? '15:00'],
          ['instructions', 'Navodila', task?.instructions ?? '', 'long'],
        ]}
        save={(v) => {
          if (!Number.isFinite(timeValue(v.time)) || !v.instructions)
            return 'Vnesi veljavno uro in navodila.';
          const item: Task = {
            ...task,
            request: task?.request ?? !manager,
            id: task?.id ?? String(Date.now()),
            horse: choices.find((h) => h.name === v.horse)!.id,
            title: v.title,
            day: +v.day,
            time: v.time,
            instructions: v.instructions,
            worker: task?.worker ?? 0,
            status: manager ? 'Načrtovano' : 'Čaka na potrditev',
          };
          setTasks(task ? tasks.map((t) => (t === task ? item : t)) : [...tasks, item]);
          close();
        }}
        label={manager ? 'Shrani opravilo' : 'Pošlji zahtevek'}
      >
        <Text style={ui.note}>
          {manager
            ? 'Dodeljeno konjarju v demo izmeni.'
            : 'Zahtevek bo v Sporočilih čakal na potrditev vodje.'}
        </Text>
      </Form>
    </Dialog>
  );
}
function Details({ task, close }: { task: Task; close: () => void }) {
  const { role, tasks, setTasks, horses, names } = useDemo();
  const horse = horses.find((h) => h.id === task.horse)!;
  const [mode, set] = useState('');
  const pending = task.status === 'Načrtovano';
  function change(fields: Partial<Task>) {
    setTasks(tasks.map((t) => (t === task ? { ...task, ...fields } : t)));
    close();
  }
  if (mode === 'edit') return <TaskEditor manager task={task} close={close} />;
  return (
    <Dialog title={task.title} close={close}>
      <HorseMini horse={horse} />
      <Tag value={task.status} />
      <Row
        title={task.day + '. maj · ' + task.time}
        sub={'Izvaja · ' + (task.worker ? employees[task.worker] : names.konjar)}
      />
      <Row title="Navodila" sub={task.instructions} />
      {!!task.note && <Row title={'Opomba lastnika · ' + task.noteAt} sub={task.note} />}
      {!!task.stamp && (
        <Text style={ui.note}>
          {task.status === 'Načrtovano' ? 'Potrjeno' : task.status} · {task.stamp}
        </Text>
      )}
      {pending &&
        role === horse.owner &&
        role !== 'vodja' &&
        (mode === 'note' ? (
          <Form
            fields={[['note', 'Opomba', task.note ?? '', 'long']]}
            label="Shrani opombo"
            save={(v) => change({ note: v.note, noteAt: stamp() })}
          />
        ) : (
          <Action label={task.note ? 'Uredi opombo' : 'Dodaj opombo'} run={() => set('note')} />
        ))}
      {pending && role === 'vodja' && <Action label="Uredi opravilo" run={() => set('edit')} />}
      {pending && (role === 'vodja' || role === horse.owner) && (
        <Action
          label="Prekliči opravilo"
          kind="danger"
          run={() => change({ status: 'Preklicano', stamp: stamp() })}
        />
      )}
    </Dialog>
  );
}
export function Tasks() {
  const { horses, role, tasks } = useDemo();
  const [filter, set] = useState('Danes');
  const [selected, select] = useState<Task>();
  const [creating, create] = useState(false);
  return (
    <>
      <Title caption="Moji konji" title="Opravila">
        <Action label="Novo opravilo" icon="plus" kind="dark" run={() => create(true)} />
      </Title>
      <Chips values={['Danes', 'Jutri', 'Ta teden']} value={filter} select={set} />
      {horses
        .filter((h) => h.owner === role)
        .map((h) => {
          const rows = tasks
            .filter(
              (t) =>
                t.horse === h.id &&
                (filter === 'Ta teden' || t.day === (filter === 'Danes' ? 14 : 15)),
            )
            .sort((a, b) => a.day - b.day || a.time.localeCompare(b.time));
          return (
            <View style={ui.card} key={h.id}>
              <HorseMini horse={h} />
              <Text style={ui.eyebrow}>
                {filter}
                {filter === 'Danes'
                  ? ' · 14. maj'
                  : filter === 'Jutri'
                    ? ' · 15. maj'
                    : ' · 12.–16. maj'}
              </Text>
              {!rows.length && <Text style={ui.note}>Ni načrtovanih opravil.</Text>}
              {rows.map((t) => (
                <TimelineRow
                  key={t.id}
                  title={t.title}
                  time={t.time}
                  subtitle={(filter === 'Ta teden' ? t.day + '. maj · ' : '') + t.instructions}
                  status={t.status}
                  run={() => select(t)}
                />
              ))}
            </View>
          );
        })}
      {selected && <Details task={selected} close={() => select(undefined)} />}
      {creating && <TaskEditor close={() => create(false)} />}
    </>
  );
}

const demoDates: Record<string, number> = {
  '12. maj': 12,
  '13. maj': 13,
  Danes: 14,
  Jutri: 15,
  '16. maj': 16,
};
export function Todo() {
  const { tasks, setTasks, horses, names } = useDemo();
  const [day, set] = useState('Danes');
  const list = tasks
    .filter((t) => assigned(t) && !t.worker && t.day === demoDates[day])
    .sort((a, b) => a.time.localeCompare(b.time));
  const total = list.filter((t) => t.status !== 'Preklicano').length;
  const done = list.filter((t) => t.status === 'Opravljeno').length;
  const percent = Math.round((100 * done) / Math.max(1, total));
  return (
    <>
      <Title
        caption={day === 'Danes' ? 'Sreda, 14. maj' : day === 'Jutri' ? 'Četrtek, 15. maj' : day}
        title={
          day === 'Danes' ? 'Današnji to-do' : day === 'Jutri' ? 'Jutrišnji to-do' : 'Dnevni to-do'
        }
      />
      <Chips values={Object.keys(demoDates)} value={day} select={set} />
      <View style={[ui.card, ui.row, { backgroundColor: color.ink }]}>
        <Text style={[ui.bold, { color: 'white' }]}>
          {done} od {total} opravljenih
        </Text>
        <View style={{ flex: 1, height: 6, borderRadius: 4, backgroundColor: '#484745' }}>
          <View
            style={{
              width: (percent + '%') as `${number}%`,
              height: 6,
              backgroundColor: '#adba9d',
            }}
          />
        </View>
        <Text style={{ color: 'white' }}>{percent}%</Text>
      </View>
      {!list.length && <Text style={ui.note}>Ni potrjenih opravil.</Text>}
      {['Popoldne', 'Dopoldne'].map((part) => (
        <View key={part} style={{ gap: 12 }}>
          {list
            .filter((t) => t.time >= '12:00' === (part === 'Popoldne'))
            .map((t, i) => {
              const h = horses.find((h) => h.id === t.horse)!;
              return (
                <View key={t.id} style={{ gap: 10 }}>
                  {i === 0 && <Text style={ui.bold}>{part}</Text>}
                  <View style={ui.card}>
                    <View style={[ui.row, { justifyContent: 'space-between' }]}>
                      <Text style={ui.bold}>{t.time}</Text>
                      <Tag value={t.status} />
                    </View>
                    <Text style={ui.section}>{t.title}</Text>
                    <HorseMini horse={h} />
                    <Text style={ui.body}>{t.instructions}</Text>
                    {!!h.care && <Text style={ui.note}>{h.care}</Text>}
                    {!!t.note && (
                      <View style={[ui.card, { backgroundColor: '#f6efe5' }]}>
                        <Text style={ui.bold}>Opomba lastnika · {t.noteAt}</Text>
                        <Text style={ui.note}>{t.note}</Text>
                      </View>
                    )}
                    {t.status === 'Načrtovano' ? (
                      <Button
                        label="✓  Označi kot opravljeno"
                        onPress={() =>
                          setTasks(
                            tasks.map((x) =>
                              x === t ? { ...x, status: 'Opravljeno', stamp: stamp() } : x,
                            ),
                          )
                        }
                      />
                    ) : (
                      <Text style={ui.note}>
                        {t.status === 'Preklicano'
                          ? 'Preklicano · opravila ni mogoče zaključiti'
                          : 'Opravil ' + names.konjar}{' '}
                        · {t.stamp}
                      </Text>
                    )}
                  </View>
                </View>
              );
            })}
        </View>
      ))}
    </>
  );
}
function Summary({ tasks }: { tasks: Task[] }) {
  return (
    <View style={[ui.card, ui.row, { flexWrap: 'wrap' }]}>
      {['Vseh', 'Opravljeno', 'Načrtovano', 'Preklicano'].map((s) => (
        <View key={s}>
          <Text style={ui.section}>
            {tasks.filter((t) => s === 'Vseh' || t.status === s).length}
          </Text>
          <Text style={[ui.note, { fontSize: 11 }]}>{s}</Text>
        </View>
      ))}
    </View>
  );
}
export function Employees() {
  const { tasks, names, horses } = useDemo();
  const [worker, set] = useState<number>();
  const [selected, select] = useState<Task>();
  const [create, show] = useState(false);
  const [day, choose] = useState('Danes');
  const list = tasks.filter((t) => assigned(t) && t.day === demoDates[day]);
  const team = [names.konjar, ...employees.slice(1)];
  const rows = list.filter((t) => t.worker === worker);
  return (
    <>
      <Title caption="Operativni pregled" title="Zaposleni">
        <Action label="Novo opravilo" icon="plus" kind="dark" run={() => show(true)} />
      </Title>
      <Chips values={Object.keys(demoDates)} value={day} select={choose} />
      <Summary tasks={list} />
      <Text style={ui.bold}>V izmeni</Text>
      {team.map((name, i) => (
        <View key={i} style={ui.card}>
          <Row
            title={name}
            sub={initials(name) + ' · ' + list.filter((t) => t.worker === i).length + ' opravil'}
            run={i < 2 ? () => set(i) : undefined}
          >
            <Tag value={i < 2 ? 'V izmeni' : 'Prost'} />
          </Row>
        </View>
      ))}
      <Text style={ui.note}>
        Napredek temelji na ročno označenih opravilih. Demo ne sledi zaposlenim.
      </Text>
      {worker !== undefined && !selected && (
        <Dialog title={team[worker]} close={() => set(undefined)}>
          <Text style={ui.note}>06:30–20:00 · demo izmena</Text>
          <Summary tasks={rows} />
          {rows.map((t) => (
            <Row
              key={t.id}
              title={t.time + ' · ' + t.title}
              sub={horses.find((h) => h.id === t.horse)?.name}
              run={() => select(t)}
            >
              <Tag value={t.status} />
            </Row>
          ))}
        </Dialog>
      )}
      {selected && <Details task={selected} close={() => select(undefined)} />}
      {create && <TaskEditor manager close={() => show(false)} />}
    </>
  );
}
