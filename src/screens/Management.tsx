import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { ImageBackground, View, Text } from 'react-native';
import { ui } from '../theme';
import { Action, Dialog, Form, Row, Title } from '../components/Controls';
import { useDemo } from '../data/store';
import { horseCount } from '../data/horses';
import { School } from './School';
import { Places } from './Places';
import { TaskEditor } from './Tasks';

export function Club() {
  const { club, setClub, names } = useDemo();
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
          sub="Pregled po vrstah in urejanje kapacitet"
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
