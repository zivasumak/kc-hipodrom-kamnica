import { useState } from 'react';
import { View, Text, Image } from 'react-native';
import { useDemo } from '../data/store';
import { Action, Dialog, Form, Row, Title } from './Controls';
import { ui } from '../theme';
import type { Horse } from '../types/demo';

const portrait = require('../../assets/aurora.jpg');
export function HorseMini({ horse }: { horse: Horse }) {
  const [open, set] = useState(false);
  return (
    <>
      <View style={ui.row}>
        <Image source={portrait} style={{ width: 50, height: 50, borderRadius: 14 }} />
        <View style={{ flex: 1 }}>
          <Row title={horse.name} sub={horse.breed} run={() => set(true)} />
        </View>
      </View>
      {open && <DemoHorseDialog horse={horse} close={() => set(false)} />}
    </>
  );
}

function DemoHorseDialog({
  horse,
  close,
  box = 0,
}: {
  horse?: Horse;
  close: () => void;
  box?: number;
}) {
  const { role, horses, setHorses } = useDemo();
  const [editing, set] = useState(!horse);
  const available = Array.from({ length: 10 }, (_, i) => String(i + 1)).filter(
    (n) => !horses.some((h) => h !== horse && h.box === +n),
  );
  return (
    <Dialog title={horse ? horse.name : 'Dodaj konja'} close={close}>
      <Image source={portrait} style={{ height: 165, width: '100%', borderRadius: 16 }} />
      {editing ? (
        <Form
          fields={[
            ['name', 'Ime', horse?.name ?? ''],
            ['breed', 'Pasma · letnica', horse?.breed ?? ''],
            ['box', 'Boks · Hlev A', String(horse?.box ?? box), ['0', ...available]],
            ['feed', 'Hranjenje', horse?.feed ?? '', 'long'],
            ['field', 'Izpust', horse?.field ?? ''],
            ['walker', 'Sprehajalec', horse?.walker ?? ''],
            ['friends', 'Združljivost · informativno', horse?.friends ?? ''],
            ['care', 'Posebna nega in opombe', horse?.care ?? '', 'long'],
          ]}
          save={(v) => {
            if (!v.name) return 'Vnesi ime konja.';
            if (horses.some((h) => h !== horse && h.name === v.name))
              return 'Za predstavitev izberi drugo ime.';
            const item: Horse = {
              id: horse?.id ?? String(Date.now()),
              owner: role,
              name: v.name,
              breed: v.breed,
              feed: v.feed,
              field: v.field,
              walker: v.walker,
              friends: v.friends,
              care: v.care,
              box: +v.box,
            };
            setHorses(horse ? horses.map((h) => (h === horse ? item : h)) : [...horses, item]);
            close();
          }}
        >
          <Text style={ui.note}>0 pomeni brez določenega boksa. Fotografija je vzorčna.</Text>
        </Form>
      ) : (
        horse && (
          <>
            <Title caption={horse.breed} title={horse.name}>
              {horse.owner === role && <Action icon="edit" label="Uredi" run={() => set(true)} />}
            </Title>
            <Text style={ui.note}>
              {horse.owner === 'vodja' ? 'Klubski konj' : 'Zasebni konj'} ·{' '}
              {horse.box ? 'Boks ' + horse.box : 'Brez boksa'}
            </Text>
            <Row title="Hranjenje" sub={horse.feed} />
            <Row title="Izpust" sub={horse.field} />
            <Row title="Sprehajalec" sub={horse.walker} />
            <Row title="Združljivost" sub={horse.friends || 'Ni podatka'} />
            <View style={[ui.card, { backgroundColor: '#f6efe5' }]}>
              <Text style={ui.bold}>Posebna nega</Text>
              <Text style={ui.note}>{horse.care || 'Ni opomb.'}</Text>
            </View>
          </>
        )
      )}
    </Dialog>
  );
}
