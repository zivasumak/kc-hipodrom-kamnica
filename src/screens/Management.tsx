import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ImageBackground, View, Text } from 'react-native';
import { ui } from '../theme';
import { Action, Dialog, Form, Row, Title } from '../components/Controls';
import { useDemo } from '../data/store';
import { horseCount } from '../data/horses';
import { School } from './School';
import type { Facility } from '../types/club';
import { TaskEditor } from './Tasks';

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
        <TaskEditor close={close} />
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
