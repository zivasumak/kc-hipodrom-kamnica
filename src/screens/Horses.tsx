import { useEffect, useRef, useState } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useDemo } from '../data/store';
import { useProfile } from '../data/useAuth';
import { loadHorses, photoUrl, saveHorse, savePhoto } from '../data/horses';
import { roles } from '../data/fixtures';
import { Action, Dialog, Form, Row, Title } from '../components/Controls';
import { ui, color } from '../theme';
import { canEditHorse, horseFields, type Horse } from '../logic/horses';
import { initials } from '../logic/schedule';

// Obstoječa opravila še uporabljajo predstavitvene konje.
export { HorseMini } from '../components/DemoHorse';

const boxOptions = [
  { value: '', label: 'Brez boksa' },
  ...Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: `Boks ${i + 1}` })),
];

function horseCaption(horse: Horse) {
  return [horse.pasma, horse.letnica_rojstva].filter(Boolean).join(' · ');
}

function HorsePhoto({ horse, size }: { horse?: Horse; size?: number }) {
  const [uri, setUri] = useState('');
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!horse?.fotografija) return;
    let active = true;
    photoUrl(horse).then(
      (url) => {
        if (active) setUri(url);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [horse]);

  const style = size
    ? { width: size, height: size, borderRadius: 14 }
    : { width: '100%' as const, height: 165, borderRadius: 16 };
  if (uri && !failed)
    return <Image source={{ uri }} style={style} onError={() => setFailed(true)} />;
  const placeholder = horse?.fotografija ? 'Nalagam …' : 'Brez fotografije';
  const message = failed ? 'Fotografije ni mogoče prikazati.' : placeholder;
  return (
    <View
      style={[
        style,
        { backgroundColor: color.paper, alignItems: 'center', justifyContent: 'center' },
      ]}
    >
      <Text style={ui.note}>{size ? horse?.ime[0] : message}</Text>
    </View>
  );
}

type Selection = { horse?: Horse; box?: number };

function HorseDialog({
  horse,
  box,
  horses,
  close,
}: Selection & { horses: Horse[]; close: (refresh: boolean) => void }) {
  const profile = useProfile();
  const [editing, setEditing] = useState(!horse);
  const [photo, setPhoto] = useState<ImagePicker.ImagePickerAsset>();
  const [pickerError, setPickerError] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const savingNow = useRef(false);
  const [saved, setSaved] = useState<Horse>();

  async function pickPhoto() {
    setPickerError('');
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        preferredAssetRepresentationMode:
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
        quality: 0.8,
      });
      if (result.canceled) return;
      const asset = result.assets[0];
      if (asset.mimeType && !['image/jpeg', 'image/png', 'image/webp'].includes(asset.mimeType)) {
        setPickerError('Izberi sliko JPEG, PNG ali WebP.');
        return;
      }
      setError('');
      setPhoto(asset);
    } catch {
      setPickerError('Fotografije ni mogoče izbrati. Preveri dostop do galerije.');
    }
  }

  async function submit(values: Record<string, string>) {
    if (savingNow.current) return;
    const current = saved ?? horse;
    const fields = horseFields(values, horses, current?.id);
    if (typeof fields === 'string') {
      setError(fields);
      return;
    }

    savingNow.current = true;
    setSaving(true);
    setError('');
    try {
      const row = await saveHorse(profile, fields, current);
      // Če nalaganje slike ne uspe, ob ponovitvi uredimo že dodanega konja.
      setSaved(row);
      if (photo) {
        try {
          await savePhoto(row, photo);
        } catch {
          setError('Konj je shranjen, fotografija pa ne. Poskusi znova ali izberi drugo sliko.');
          return;
        }
      }
      close(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Shranjevanje ni uspelo.');
    } finally {
      savingNow.current = false;
      setSaving(false);
    }
  }

  return (
    <Dialog
      title={saved?.ime ?? horse?.ime ?? 'Dodaj konja'}
      close={() => {
        if (!savingNow.current) close(!!saved);
      }}
    >
      {photo ? (
        <Image
          source={{ uri: photo.uri }}
          style={{ height: 165, width: '100%', borderRadius: 16 }}
        />
      ) : (
        <HorsePhoto horse={horse} />
      )}
      {editing ? (
        <>
          {!saving && <Action label="Izberi fotografijo" run={pickPhoto} />}
          {!!pickerError && (
            <Text accessibilityRole="alert" style={ui.note}>
              {pickerError}
            </Text>
          )}
          <Form
            fields={[
              ['ime', 'Ime', horse?.ime ?? ''],
              ['pasma', 'Pasma', horse?.pasma ?? ''],
              [
                'letnica_rojstva',
                'Letnica rojstva',
                String(horse?.letnica_rojstva ?? ''),
                'numeric',
              ],
              [
                'boks',
                'Boks · Hlev A ima 10 boksov',
                String(horse?.boks ?? box ?? ''),
                { dropdown: boxOptions },
              ],
              ['prehrana', 'Hranjenje', horse?.prehrana ?? '', 'long'],
              ['navodila_izpust', 'Izpust', horse?.navodila_izpust ?? ''],
              ['navodila_sprehajalka', 'Sprehajalka', horse?.navodila_sprehajalka ?? ''],
              ['kompatibilnost', 'Združljivost · informativno', horse?.kompatibilnost ?? ''],
              ['posebna_nega', 'Posebna nega', horse?.posebna_nega ?? '', 'long'],
              ['opombe', 'Opombe', horse?.opombe ?? '', 'long'],
            ]}
            busy={saving}
            save={(values) => {
              void submit(values);
            }}
          >
            {!!error && (
              <Text accessibilityRole="alert" style={{ color: '#a03d32' }}>
                {error}
              </Text>
            )}
          </Form>
        </>
      ) : (
        horse && (
          <>
            <Title caption={horseCaption(horse)} title={horse.ime}>
              {canEditHorse(profile, horse) && (
                <Action icon="edit" label="Uredi" run={() => setEditing(true)} />
              )}
            </Title>
            <Text style={ui.note}>
              {horse.lastnik_id === null ? 'Klubski konj' : 'Zasebni konj'} ·{' '}
              {horse.boks ? 'Boks ' + horse.boks : 'Brez boksa'}
            </Text>
            <Row title="Hranjenje" sub={horse.prehrana || 'Ni podatka'} />
            <Row title="Izpust" sub={horse.navodila_izpust || 'Ni podatka'} />
            <Row title="Sprehajalka" sub={horse.navodila_sprehajalka || 'Ni podatka'} />
            <Row title="Združljivost" sub={horse.kompatibilnost || 'Ni podatka'} />
            <View style={[ui.card, { backgroundColor: '#f6efe5' }]}>
              <Text style={ui.bold}>Posebna nega</Text>
              <Text style={ui.note}>{horse.posebna_nega || 'Ni podatka'}</Text>
              <Text style={ui.bold}>Opombe</Text>
              <Text style={ui.note}>{horse.opombe || 'Ni opomb.'}</Text>
            </View>
          </>
        )
      )}
    </Dialog>
  );
}

export function Horses() {
  const { role } = useProfile();
  const [horses, setHorses] = useState<Horse[]>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selection, select] = useState<Selection>();
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    let active = true;
    loadHorses().then(
      (rows) => {
        if (active) setHorses(rows);
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [attempt]);

  function reload() {
    setFailed(false);
    setHorses(undefined);
    setAttempt((n) => n + 1);
  }

  if (failed)
    return (
      <View style={ui.card}>
        <Text style={ui.note}>Konjev ni mogoče naložiti. Preveri povezavo.</Text>
        <Action label="Poskusi znova" run={reload} />
      </View>
    );
  if (!horses) return <Text style={ui.note}>Nalagam konje …</Text>;

  const dialog = selection && (
    <HorseDialog
      {...selection}
      horses={horses}
      close={(refresh) => {
        select(undefined);
        if (refresh) reload();
      }}
    />
  );
  const empty = !horses.length && <Text style={ui.note}>Ni še dodanih konj.</Text>;
  function row(horse: Horse) {
    return (
      <View style={ui.row} key={horse.id}>
        <HorsePhoto horse={horse} size={50} />
        <View style={{ flex: 1 }}>
          <Row
            title={horse.ime}
            sub={horseCaption(horse)}
            run={() => {
              setShowAll(false);
              select({ horse });
            }}
          />
        </View>
      </View>
    );
  }

  if (role === 'clan' || role === 'trener')
    return (
      <View style={ui.card}>
        <View style={[ui.row, { justifyContent: 'space-between' }]}>
          <Text style={ui.section}>Moji konji</Text>
          {horses.length > 2 && <Action label="Prikaži vse" run={() => setShowAll(true)} />}
        </View>
        {empty}
        {horses.slice(0, 2).map(row)}
        <Action label="Dodaj konja" icon="plus" run={() => select({})} />
        {showAll && (
          <Dialog title="Moji konji" close={() => setShowAll(false)}>
            {horses.map(row)}
          </Dialog>
        )}
        {dialog}
      </View>
    );

  const outside = horses.filter((h) => h.boks === null);
  const total = horses.length - outside.length;
  return (
    <>
      <Title caption="Hlev A" title="Konji in boksi">
        {role === 'vodja' && (
          <Action icon="plus" label="Dodaj konja" kind="dark" run={() => select({})} />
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
              const horse = horses.find((h) => h.boks === i);
              return (
                <Pressable
                  key={i}
                  accessibilityRole="button"
                  disabled={!horse && role !== 'vodja'}
                  onPress={() => select({ horse, box: i })}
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
                    {horse ? (
                      <HorsePhoto horse={horse} size={36} />
                    ) : (
                      <Text
                        style={[
                          ui.bold,
                          { backgroundColor: '#e6e9df', padding: 8, borderRadius: 16 },
                        ]}
                      >
                        –
                      </Text>
                    )}
                    <Text style={[ui.bold, { flex: 1 }]}>{horse?.ime ?? 'Prosto'}</Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {empty}
      {outside.map(row)}
      {dialog}
    </>
  );
}

export function Profile() {
  const { name, email, role } = useProfile();
  const { visible, setVisible, attendance } = useDemo();
  const [panel, set] = useState('');
  const close = () => set('');
  return (
    <>
      <Title caption={role === 'konjar' ? 'Zaposleni' : 'Članski profil'} title="Moj profil" />
      <View style={[ui.card, ui.row, { backgroundColor: color.ink }]}>
        <Text style={[ui.section, { backgroundColor: '#ebe4da', padding: 16, borderRadius: 40 }]}>
          {initials(name || email)}
        </Text>
        <View style={{ flex: 1 }}>
          <Text style={[ui.section, { color: 'white' }]}>{name || email}</Text>
          <Text style={[ui.note, { color: '#ddd' }]}>{roles[role]}</Text>
        </View>
      </View>
      {role !== 'konjar' && <Horses />}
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
        <Row icon="profile" title="E-poštni naslov" sub={email} />
      </View>
      {!!panel && (
        <Dialog title={panel} close={close}>
          {panel === 'Obvestila' ? (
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
      )}
    </>
  );
}
