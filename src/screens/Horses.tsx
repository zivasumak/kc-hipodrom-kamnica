import { useState } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import { useDemo } from '../data/store';
import { roles } from '../data/fixtures';
import { Action, Dialog, Form, Row, Title } from '../components/Controls';
import { ui, color } from '../theme';
import type { Horse } from '../types/demo';
import { initials } from '../logic/schedule';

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
      {open && <HorseDialog horse={horse} close={() => set(false)} />}
    </>
  );
}

function HorseDialog({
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
export function Horses() {
  const { horses, role } = useDemo();
  const [box, set] = useState<number>();
  const total = horses.filter((h) => h.box).length;
  return (
    <>
      <Title caption="Hlev A" title="Konji in boksi">
        {role === 'vodja' && (
          <Action icon="plus" label="Dodaj konja" kind="dark" run={() => set(0)} />
        )}
      </Title>
      <View style={[ui.card, ui.row]}>
        <Text style={ui.bold}>{total} konj v hlevu</Text>
        <Text style={ui.note}>Prosti boksi · {10 - total}</Text>
      </View>
      <View style={[ui.card, { backgroundColor: '#e5e1db' }]}>
        <Text style={[ui.eyebrow, { textAlign: 'center' }]}>Hodnik · Hlev A</Text>
        {[1, 3, 5, 7, 9].map((n) => (
          <View key={n} style={ui.row}>
            {[n, n + 1].map((i) => {
              const horse = horses.find((h) => h.box === i);
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  disabled={!horse && role !== 'vodja'}
                  onPress={() => set(i)}
                  style={{
                    flex: 1,
                    minHeight: 92,
                    padding: 12,
                    borderRadius: 8,
                    borderColor: '#c9bfb3',
                    borderWidth: 1,
                    backgroundColor: horse ? '#faf8f4' : 'transparent',
                  }}
                >
                  <Text style={ui.eyebrow}>Boks {i}</Text>
                  <View style={ui.row}>
                    <Text
                      style={[
                        ui.bold,
                        { backgroundColor: '#e6e9df', padding: 8, borderRadius: 16 },
                      ]}
                    >
                      {horse?.name[0] ?? '–'}
                    </Text>
                    <Text style={[ui.bold, { flex: 1 }]}>{horse?.name ?? 'Prosto'}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {horses
        .filter((h) => !h.box)
        .map((h) => (
          <HorseMini key={h.id} horse={h} />
        ))}
      {box !== undefined && (
        <HorseDialog
          box={box}
          horse={horses.find((h) => box && h.box === box)}
          close={() => set(undefined)}
        />
      )}
    </>
  );
}
export function Profile() {
  const { role, names, setNames, horses, visible, setVisible, attendance } = useDemo();
  const [panel, set] = useState('');
  const close = () => set('');
  const mine = horses.filter((h) => h.owner === role);
  return (
    <>
      <Title caption={role === 'konjar' ? 'Zaposleni' : 'Članski profil'} title="Moj profil">
        <Action icon="edit" label="Uredi" run={() => set('Osebni podatki')} />
      </Title>
      <View style={[ui.card, ui.row, { backgroundColor: color.ink }]}>
        <Text style={[ui.section, { backgroundColor: '#ebe4da', padding: 16, borderRadius: 40 }]}>
          {initials(names[role])}
        </Text>
        <View style={{ flex: 1 }}>
          <Text style={[ui.section, { color: 'white' }]}>{names[role]}</Text>
          <Text style={[ui.note, { color: '#ddd' }]}>
            {roles[role]} · {role === 'konjar' ? 'od marca 2023' : 'od septembra 2021'}
          </Text>
        </View>
      </View>
      {role !== 'konjar' && (
        <View style={ui.card}>
          <View style={[ui.row, { justifyContent: 'space-between' }]}>
            <Text style={ui.section}>Moji konji</Text>
            <Action label="Prikaži vse" run={() => set('Moji konji')} />
          </View>
          {mine.slice(0, 2).map((h) => (
            <HorseMini key={h.id} horse={h} />
          ))}
          <Action label="Dodaj konja" icon="plus" run={() => set('Dodaj')} />
        </View>
      )}
      <View style={ui.card}>
        <Text style={ui.section}>Nastavitve</Text>
        <Row
          icon="bell"
          title="Obvestila"
          sub="Potisna obvestila in e-pošta · demo"
          run={() => set('Obvestila')}
        />
        {role !== 'konjar' && (
          <Row
            icon="shield"
            title="Zasebnost prisotnosti"
            sub={visible[role] ? 'Vidno članom kluba' : 'Samo jaz'}
            run={() => set('Zasebnost prisotnosti')}
          />
        )}
        <Row
          icon="profile"
          title="Osebni podatki"
          sub="Ime in priimek"
          run={() => set('Osebni podatki')}
        />
      </View>
      {panel === 'Dodaj' ? (
        <HorseDialog close={close} />
      ) : (
        !!panel && (
          <Dialog title={panel} close={close}>
            {panel === 'Moji konji' ? (
              mine.map((h) => <HorseMini key={h.id} horse={h} />)
            ) : panel === 'Obvestila' ? (
              <Form
                fields={[
                  ['push', 'Potisna obvestila', 'false', 'toggle'],
                  ['mail', 'E-pošta', 'false', 'toggle'],
                ]}
                label="Zapri predstavitev"
                save={close}
              >
                <Text style={ui.note}>Demo · obvestila se ne pošiljajo.</Text>
              </Form>
            ) : panel === 'Osebni podatki' ? (
              <Form
                fields={[['name', 'Ime in priimek', names[role]]]}
                save={(v) => {
                  if (!v.name) return 'Vnesi ime.';
                  setNames({ ...names, [role]: v.name });
                  close();
                }}
              />
            ) : (
              <>
                <Form
                  fields={[['visible', 'Vidno članom kluba', String(visible[role]), 'toggle']]}
                  save={(v) => {
                    setVisible({ ...visible, [role]: v.visible === 'true' });
                    close();
                  }}
                />
                {attendance
                  .filter((a) => a.role === role)
                  .map((a, i) => (
                    <Row
                      key={i}
                      title={'Prihod · ' + a.arrival}
                      sub={a.departure ? 'Odhod · ' + a.departure : 'Na klubu'}
                    />
                  ))}
              </>
            )}
          </Dialog>
        )
      )}
    </>
  );
}
