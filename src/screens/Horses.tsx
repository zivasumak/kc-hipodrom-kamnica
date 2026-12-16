import { useEffect, useRef, useState } from 'react';
import { View, Text, Image, Pressable } from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { useDemo } from '../data/store';
import { useProfile } from '../data/useAuth';
import { assignBox, loadBoxes, loadHorses, photoUrl, saveHorse, savePhoto } from '../data/horses';
import { roles } from '../data/fixtures';
import { Action, Dialog, Form, Row, Title } from '../components/Controls';
import { ui, color } from '../theme';
import {
  availableBoxes,
  boxLabel,
  canAssignBox,
  canEditHorse,
  groupBoxes,
  horseBox,
  horseFields,
  type Box,
  type Horse,
} from '../logic/horses';
import { saveOnce } from '../logic/tasks';
import { initials } from '../logic/schedule';

export function horseCaption(horse: Horse) {
  return [horse.pasma, horse.letnica_rojstva].filter(Boolean).join(' · ');
}

export function HorsePhoto({ horse, size }: { horse?: Horse; size?: number }) {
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

type Selection = { horse?: Horse };

function HorseDialog({
  horse,
  boxes,
  horses,
  close,
}: Selection & { boxes: Box[]; horses: Horse[]; close: (refresh: boolean) => void }) {
  const profile = useProfile();
  const [mode, setMode] = useState<'view' | 'edit' | 'box'>(horse ? 'view' : 'edit');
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

  async function save(action: () => Promise<void>) {
    setError('');
    try {
      await saveOnce(savingNow, action, () => close(true), setSaving);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Shranjevanje ni uspelo.');
    }
  }

  function submit(values: Record<string, string>) {
    const fields = horseFields(values);
    if (typeof fields === 'string') {
      setError(fields);
      return;
    }

    void save(async () => {
      const row = await saveHorse(profile, fields, saved ?? horse);
      // Če nalaganje slike ne uspe, ob ponovitvi uredimo že dodanega konja.
      setSaved(row);
      if (photo) {
        try {
          await savePhoto(row, photo);
        } catch {
          throw new Error(
            'Konj je shranjen, fotografija pa ne. Poskusi znova ali izberi drugo sliko.',
          );
        }
      }
    });
  }

  if (mode === 'box' && horse) {
    const options = availableBoxes(boxes, horses, horse.id).map((box) => ({
      value: String(box.id),
      label: boxLabel(box),
    }));
    options.unshift({ value: '', label: 'Brez boksa' });
    return (
      <Dialog
        title={horse.ime + ' #' + horse.id}
        close={() => {
          if (!savingNow.current) close(!!error);
        }}
      >
        <Text style={ui.note}>Trenutno · {horseBox(horse)}</Text>
        <Form
          fields={[['box', 'Dodelitev boksa', String(horse.boks_id ?? ''), { dropdown: options }]]}
          busy={saving}
          save={({ box }) => void save(() => assignBox(horse.id, box === '' ? null : Number(box)))}
        >
          {options.length === 1 && <Text style={ui.note}>Ni nedodeljenih boksov.</Text>}
          {!!error && (
            <>
              <Text accessibilityRole="alert" style={{ color: '#a03d32' }}>
                {error}
              </Text>
              <Action label="Osveži pregled" run={() => close(true)} />
            </>
          )}
        </Form>
      </Dialog>
    );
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
      {mode === 'edit' ? (
        <>
          <Text style={ui.note}>{horse ? horseBox(horse) : 'Nov konj bo dodan brez boksa.'}</Text>
          <Text style={ui.note}>
            {canAssignBox(profile.role)
              ? 'Boks lahko dodeliš v profilu shranjenega konja.'
              : 'Bokse dodeljuje vodja kluba.'}
          </Text>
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
              ['prehrana', 'Hranjenje', horse?.prehrana ?? '', 'long'],
              ['navodila_izpust', 'Izpust', horse?.navodila_izpust ?? ''],
              ['navodila_sprehajalka', 'Sprehajalka', horse?.navodila_sprehajalka ?? ''],
              ['kompatibilnost', 'Združljivost · informativno', horse?.kompatibilnost ?? ''],
              ['posebna_nega', 'Posebna nega', horse?.posebna_nega ?? '', 'long'],
              ['opombe', 'Opombe', horse?.opombe ?? '', 'long'],
            ]}
            busy={saving}
            save={submit}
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
                <Action icon="edit" label="Uredi" run={() => setMode('edit')} />
              )}
            </Title>
            <Text style={ui.note}>
              {horse.lastnik_id === null ? 'Klubski konj' : 'Zasebni konj'} · {horseBox(horse)}
            </Text>
            {canAssignBox(profile.role) && (
              <Action label="Upravljaj boks" run={() => setMode('box')} />
            )}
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
  const staff = role === 'vodja' || role === 'konjar';
  const [data, setData] = useState<{ horses: Horse[]; boxes: Box[] }>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selection, select] = useState<Selection>();
  const [showAll, setShowAll] = useState(false);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});

  useEffect(() => {
    let active = true;
    Promise.all([loadHorses(), staff ? loadBoxes() : []]).then(
      ([horses, boxes]) => {
        if (active) setData({ horses, boxes });
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [attempt, staff]);

  function reload() {
    setFailed(false);
    setData(undefined);
    setAttempt((n) => n + 1);
  }

  if (failed)
    return (
      <View style={ui.card}>
        <Text style={ui.note}>
          Podatkov o konjih in boksih ni mogoče naložiti. Preveri povezavo.
        </Text>
        <Action label="Poskusi znova" run={reload} />
      </View>
    );
  if (!data) return <Text style={ui.note}>Nalagam konje …</Text>;

  const { horses, boxes } = data;
  const dialog = selection && (
    <HorseDialog
      {...selection}
      horses={horses}
      boxes={boxes}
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
            title={horse.ime + ' #' + horse.id}
            sub={[horseCaption(horse), horseBox(horse)].filter(Boolean).join(' · ')}
            run={() => {
              setShowAll(false);
              select({ horse });
            }}
          />
        </View>
      </View>
    );
  }

  if (!staff)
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

  const outside = horses.filter((h) => h.boks_id === null);
  const assigned = new Map(horses.filter((h) => h.boks_id !== null).map((h) => [h.boks_id, h]));
  return (
    <>
      <Title caption="Hlev" title="Konji in boksi">
        {role === 'vodja' && (
          <Action icon="plus" label="Dodaj konja" kind="dark" run={() => select({})} />
        )}
      </Title>
      <View style={ui.card}>
        <Text style={ui.bold}>Konji brez dodeljenega boksa · {outside.length}</Text>
        {empty}
        {outside.map(row)}
      </View>
      <View style={ui.card}>
        <View style={[ui.row, { flexWrap: 'wrap', justifyContent: 'space-between' }]}>
          <Text style={ui.bold}>
            Dodeljeni boksi · {assigned.size} od {boxes.length}
          </Text>
          <Action label="Osveži" run={reload} />
        </View>
        <Text style={ui.note}>Dodelitev ne potrjuje trenutne prisotnosti konja.</Text>
        {!boxes.length && <Text style={ui.note}>Ni še dodanih boksov.</Text>}
      </View>
      {groupBoxes(boxes).map(({ name, boxes: stableBoxes }, index) => {
        const open = expanded[name] ?? (index === 0);
        const count = stableBoxes.filter((box) => assigned.has(box.id)).length;
        return (
          <View key={name} style={[ui.card, { backgroundColor: '#e5e1db' }]}>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: open }}
              onPress={() => setExpanded({ ...expanded, [name]: !open })}
              style={[ui.row, { minHeight: 44 }]}
            >
              <Text style={[ui.bold, { flex: 1 }]}>{name}</Text>
              <Text style={ui.note}>
                Dodeljeni · {count} od {stableBoxes.length}
              </Text>
              <Text style={ui.bold}>{open ? '▴' : '▾'}</Text>
            </Pressable>
            {open && stableBoxes.length > 0 && (
              <View style={[ui.row, { flexWrap: 'wrap', alignItems: 'stretch' }]}>
                {stableBoxes.map((box) => {
                  const horse = assigned.get(box.id);
                  return (
                    <Pressable
                      key={box.id}
                      accessibilityRole={horse ? 'button' : undefined}
                      disabled={!horse}
                      onPress={() => select({ horse })}
                      style={{
                        flexBasis: '45%',
                        flexGrow: 1,
                        minHeight: 92,
                        padding: 12,
                        borderRadius: 8,
                        borderColor: '#c9bfb3',
                        borderWidth: 1,
                        backgroundColor: horse ? '#faf8f4' : 'transparent',
                      }}
                    >
                      <Text style={ui.eyebrow}>{box.ime}</Text>
                      <View style={ui.row}>
                        {horse ? (
                          <HorsePhoto key={horse.id} horse={horse} size={36} />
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
                        <Text style={[ui.bold, { flex: 1 }]}>{horse?.ime ?? 'Nedodeljen'}</Text>
                      </View>
                    </Pressable>
                  );
                })}
                {stableBoxes.length % 2 === 1 && <View style={{ flexBasis: '45%', flexGrow: 1 }} />}
              </View>
            )}
          </View>
        );
      })}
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
