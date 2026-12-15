import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ImageBackground, View, Text } from 'react-native';
import { ui } from '../theme';
import {
  TimelineRow,
  Action,
  Dialog,
  Form,
  Row,
  Title,
  DayStrip,
  dateField,
} from '../components/Controls';
import { useDemo } from '../data/store';
import { horseCount } from '../data/horses';
import { clock, conflict, timeValue } from '../logic/schedule';
import type { Session } from '../types/demo';
import type { Facility } from '../types/club';
import { TaskEditor } from './Tasks';

export function School() {
  const { places, sessions, setSessions, names } = useDemo();
  const [day, setDay] = useState(14);
  const [edit, set] = useState<Session>();
  const list = sessions.filter((t) => t.day === day).sort((a, b) => a.start - b.start);
  const existing = edit && sessions.includes(edit);
  function save(v: Record<string, string>) {
    if (!edit) return;
    const start = timeValue(v.start),
      end = timeValue(v.end);
    if (!(start < end && Number.isInteger(+v.size) && +v.size > 0))
      return 'Preveri čas (HH:MM) in število udeležencev.';
    const item = {
      ...edit,
      name: v.name,
      day: +v.day,
      start,
      end,
      size: +v.size,
      id: places.find((p) => p.name === v.place)!.id,
      exclusive: v.exclusive === 'true',
    };
    if (conflict(item, sessions)) return 'Termin se prekriva z izključno uporabo objekta.';
    setSessions([...sessions.filter((s) => s.key !== edit.key), item]);
    setDay(item.day);
    set(undefined);
  }
  return (
    <>
      <Title caption="Moj urnik" title="Šola in treningi">
        <Action
          label="Nov termin"
          icon="plus"
          kind="dark"
          run={() =>
            set({
              key: String(Date.now()),
              day,
              start: 19,
              end: 20,
              id: 'small',
              name: 'Dresurni trening',
              size: 3,
              exclusive: false,
            })
          }
        />
      </Title>
      <DayStrip day={day} set={setDay} />
      <Text style={ui.bold}>
        {day}. maj · {names.trener}
      </Text>
      {!list.length && <Text style={ui.note}>Za ta dan ni terminov.</Text>}
      {list.map((s) => (
        <TimelineRow
          key={s.key}
          title={s.name}
          time={clock(s.start)}
          duration={Math.round(60 * (s.end - s.start))}
          subtitle={places.find((f) => f.id === s.id)?.name + ' · Št. udeležencev: ' + s.size}
          status={s.exclusive ? 'Izključna rezervacija' : undefined}
          run={() => set(s)}
        />
      ))}
      {edit && (
        <Dialog title={existing ? 'Uredi termin' : 'Nov termin'} close={() => set(undefined)}>
          <Form
            fields={[
              dateField(edit.day),
              [
                'name',
                'Vrsta aktivnosti',
                edit.name,
                ['Dresurni trening', 'Jahalna šola', 'Individualni trening', 'Trening'],
              ],
              ['start', 'Začetek', clock(edit.start)],
              ['end', 'Konec', clock(edit.end)],
              [
                'place',
                'Objekt',
                places.find((p) => p.id === edit.id)!.name,
                places.map((f) => f.name),
              ],
              ['size', 'Število udeležencev', String(edit.size)],
              ['exclusive', 'Izključna uporaba', String(edit.exclusive), 'toggle'],
            ]}
            save={save}
            label={existing ? 'Shrani' : 'Ustvari termin'}
          >
            <Text style={ui.note}>
              Neizključni termin prispeva k napovedani zasedenosti objekta.
            </Text>
          </Form>
          {existing && (
            <Action
              kind="danger"
              label="Izbriši termin"
              run={() => {
                setSessions(sessions.filter((s) => s !== edit));
                set(undefined);
              }}
            />
          )}
        </Dialog>
      )}
    </>
  );
}

export function Places() {
  const { places, setPlaces } = useDemo();
  const [edit, set] = useState<Facility>();
  if (edit)
    return (
      <>
        <Form
          fields={[
            ['name', 'Ime objekta', edit.name],
            ['kind', 'Vrsta', edit.kind],
            ['capacity', 'Kapaciteta', String(edit.capacity)],
          ]}
          save={(v) => {
            if (!v.name || !v.kind || !Number.isInteger(+v.capacity) || +v.capacity < 1)
              return 'Vnesi ime, vrsto in pozitivno celo kapaciteto.';
            if (places.some((p) => p !== edit && p.name === v.name))
              return 'Ime je že uporabljeno.';
            const value = { id: edit.id, name: v.name, kind: v.kind, capacity: +v.capacity };
            setPlaces(
              places.includes(edit)
                ? places.map((p) => (p === edit ? value : p))
                : [...places, value],
            );
            set(undefined);
          }}
        />
        <Action label="Nazaj" run={() => set(undefined)} />
      </>
    );
  return (
    <>
      {places.map((p) => (
        <Row
          key={p.id}
          title={p.name}
          sub={p.kind + ' · Kapaciteta ' + p.capacity}
          run={() => set(p)}
          icon="map"
        />
      ))}
      <Action
        label="Dodaj objekt"
        icon="plus"
        run={() => set({ id: String(Date.now()), name: '', kind: 'Izpust', capacity: 4 })}
      />
      <Text style={ui.note}>Novi objekti so navedeni pod tlorisom. Položaji še niso potrjeni.</Text>
    </>
  );
}

export function Club() {
  const { club, setClub, names, places } = useDemo();
  const [count, setCount] = useState<number | null>(null);
  useEffect(() => {
    void horseCount().then(setCount);
  }, []);
  const [panel, set] = useState('');
  const close = () => set('');
  return (
    <>
      <Title caption="Upravljanje" title="Klub">
        <Action icon="edit" label="Uredi" run={() => set('Podatki kluba')} />
      </Title>
      <ImageBackground
        source={require('../../assets/club.jpg')}
        style={{ height: 260, justifyContent: 'flex-end', borderRadius: 23, overflow: 'hidden' }}
      >
        <View style={{ padding: 20, backgroundColor: '#16130e88' }}>
          <Text style={[ui.section, { color: 'white' }]}>eKCKamnica</Text>
          <Text style={[ui.note, { color: 'white' }]}>
            Uradni digitalni prostor Konjeniškega centra Hipodrom Kamnica.
          </Text>
        </View>
      </ImageBackground>
      <View style={ui.card}>
        <Text style={ui.bold}>Podatki kluba</Text>
        <Row title="Naslov" sub={club.address} />
        <Row title="Telefon" sub={club.phone} />
        <Row title="E-pošta" sub={club.email} />
      </View>
      <View style={ui.card}>
        <Row
          icon="map"
          title="Objekti"
          sub={places.length + ' aktivnih'}
          run={() => set('Objekti')}
        />
        <Row icon="employees" title="Člani" sub="Demo pregled" run={() => set('Člani')} />
        <Row
          icon="horses"
          title="Konji"
          sub={count === null ? 'Pregled konj' : count + ' konj'}
          run={() => router.setParams({ tab: 'horses' })}
        />
        <Row icon="school" title="Organizirani termini" run={() => set('Termini')} />
        <Row icon="tasks" title="Novo opravilo" run={() => set('Opravilo')} />
      </View>
      {panel === 'Opravilo' ? (
        <TaskEditor close={close} manager />
      ) : (
        !!panel && (
          <Dialog title={panel} close={close}>
            {panel === 'Objekti' ? (
              <Places />
            ) : panel === 'Termini' ? (
              <School />
            ) : panel === 'Člani' ? (
              <>
                <Text style={ui.note}>Predstavitveni seznam</Text>
                <Row title={names.clan} />
                <Row title={names.trener} />
              </>
            ) : (
              <Form
                fields={[
                  ['address', 'Naslov', club.address],
                  ['phone', 'Telefon', club.phone],
                  ['email', 'E-pošta', club.email],
                ]}
                save={(v) => {
                  if (!v.address || !v.phone || !v.email.includes('@'))
                    return 'Preveri kontaktne podatke.';
                  setClub({ address: v.address, phone: v.phone, email: v.email });
                  close();
                }}
              />
            )}
          </Dialog>
        )
      )}
    </>
  );
}
