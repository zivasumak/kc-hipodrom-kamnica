import { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { Action, Chips, Dialog, Form, Row, Tag, Title } from '../components/Controls';
import { useDemo } from '../data/store';
import { notices } from '../data/fixtures';
import { ui } from '../theme';
import { stamp } from '../logic/schedule';
import type { Task } from '../types/demo';

export function Messages() {
  const { role, horses, names, tasks, setTasks } = useDemo();
  const manager = role === 'vodja';
  const [filter, set] = useState('Vsa');
  const [compose, show] = useState(false);
  const [notice, open] = useState<(typeof notices)[number]>();
  const [selected, select] = useState<Task>();
  const requests = tasks.filter(
    (t) => t.request && (manager || horses.some((h) => h.id === t.horse && h.owner === role)),
  );
  function decide(approved: boolean) {
    setTasks(
      tasks.map((t) =>
        t === selected
          ? { ...t, status: approved ? 'Načrtovano' : 'Zavrnjeno', stamp: stamp() }
          : t,
      ),
    );
    select(undefined);
    Alert.alert(
      approved ? 'Zahtevek potrjen' : 'Zahtevek zavrnjen',
      approved ? 'Opravilo je na seznamu konjarja.' : 'Zahtevek ni postal opravilo.',
    );
  }
  return (
    <>
      <Title caption="Center za obvestila" title="Sporočila">
        <Action
          label={manager ? 'Objavi' : 'Novo'}
          icon="plus"
          kind="dark"
          run={() => show(true)}
        />
      </Title>
      <Chips values={['Vsa', 'Zahtevki', 'Obvestila']} value={filter} select={set} />
      <View style={ui.card}>
        {filter !== 'Obvestila' &&
          requests.map((t) => (
            <Row
              key={t.id}
              title={t.title}
              sub={
                horses.find((h) => h.id === t.horse)?.name + ' · ' + t.day + '. maj · ' + t.status
              }
              icon="tasks"
              run={() => select(t)}
            />
          ))}
        {filter === 'Zahtevki' && !requests.length && <Text style={ui.note}>Ni zahtevkov.</Text>}
        {filter !== 'Zahtevki' &&
          notices.map((n, i) => (
            <Row
              key={n.title}
              icon={i ? 'shield' : 'bell'}
              title={n.title}
              sub={n.from + ' · Demo\n' + n.body}
              run={() => open(n)}
            />
          ))}
      </View>
      <Text style={ui.note}>
        Zahtevki se obdelajo lokalno. Sporočila in obvestila so samo predstavitev.
      </Text>
      {notice && (
        <Dialog title={notice.title} close={() => open(undefined)}>
          <Text style={ui.eyebrow}>{notice.from} · Demo</Text>
          <Text style={ui.body}>{notice.body}</Text>
        </Dialog>
      )}
      {selected && (
        <Dialog title="Zahtevek za opravilo" close={() => select(undefined)}>
          <Text style={ui.eyebrow}>
            Zahteva · {horses.find((h) => h.id === selected.horse)?.name}
          </Text>
          <Text style={ui.section}>{selected.title}</Text>
          <Text style={ui.note}>
            {selected.day}. maj · {selected.time}
          </Text>
          <Row
            title={'Sporočilo · ' + names[horses.find((h) => h.id === selected.horse)!.owner]}
            sub={selected.instructions}
          />
          {manager && selected.status === 'Čaka na potrditev' ? (
            <>
              <Action label="Potrdi zahtevek" kind="dark" run={() => decide(true)} />
              <Action label="Zavrni" kind="danger" run={() => decide(false)} />
            </>
          ) : (
            <Tag value={selected.status === 'Načrtovano' ? 'Zahtevek potrjen' : selected.status} />
          )}
        </Dialog>
      )}
      {compose && (
        <Dialog title={manager ? 'Objavi obvestilo' : 'Novo sporočilo'} close={() => show(false)}>
          <Form
            fields={
              manager
                ? [
                    ['subject', 'Naslov', ''],
                    ['body', 'Sporočilo', '', 'long'],
                    ['to', 'Prejemniki', 'Vsi člani', ['Vsi člani', 'Zaposleni', 'Trenerji']],
                  ]
                : [
                    [
                      'to',
                      'Prejemnik',
                      'Pisarna kluba',
                      ['Pisarna kluba', 'Moj trener', 'Oskrba konj'],
                    ],
                    ['subject', 'Zadeva', ''],
                    ['body', 'Sporočilo', '', 'long'],
                  ]
            }
            label={manager ? 'Objavi obvestilo · demo' : 'Pošlji sporočilo · demo'}
            save={() => {
              show(false);
              Alert.alert('Predstavitev', 'Nič ni bilo poslano ali objavljeno.');
            }}
          >
            <Text style={ui.note}>Vizualni demo brez pošiljanja.</Text>
          </Form>
        </Dialog>
      )}
    </>
  );
}
