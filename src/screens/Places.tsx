import { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Platform, Text, View } from 'react-native';
import { Action, Chips, Form, Row, type Field } from '../components/Controls';
import { Icon } from '../components/Icon';
import { useProfile } from '../data/useAuth';
import { useMapResource } from '../data/useMapResource';
import { loadFacilities, saveFacility } from '../data/facilities';
import {
  canEditFacility,
  facilityChanged,
  groupFacilities,
  type Facility,
} from '../logic/facilities';
import { color, ui } from '../theme';

function confirmReduction(warning: string) {
  if (Platform.OS === 'web')
    return Promise.resolve(window.confirm(warning + '\n\nVseeno shrani spremembe?'));
  return new Promise<boolean>((resolve) =>
    Alert.alert(
      'Napoved presega novo kapaciteto',
      warning,
      [
        { text: 'Nazaj', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Vseeno shrani', onPress: () => resolve(true) },
      ],
      { cancelable: true, onDismiss: () => resolve(false) },
    ),
  );
}

function Detail({
  item,
  latest = item,
  label,
  back,
  saved,
}: {
  item: Facility;
  latest?: Facility;
  label: string;
  back: () => void;
  saved: (name: string) => void;
}) {
  const { role } = useProfile();
  const [busy, wait] = useState(false);
  const [error, warn] = useState('');
  const changed = canEditFacility(role, item) && facilityChanged(item, latest);
  const lock = useRef(false);
  const fields: Field[] = [['name', 'Ime objekta', item.ime]];
  if (item.casovni)
    fields.push(['capacity', 'Kapaciteta · število konj', String(item.kapaciteta), 'numeric']);
  async function submit(values: Record<string, string>) {
    if (changed || lock.current) return;
    lock.current = true;
    wait(true);
    warn('');
    try {
      const name = await saveFacility(role, item, values.name, values.capacity, confirmReduction);
      if (name) saved(name);
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Preveri povezavo in poskusi znova.');
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return (
    <>
      <View style={[ui.card, { backgroundColor: color.paper, gap: 6 }]}>
        <Text style={[ui.eyebrow, { color: color.olive }]}>{label}</Text>
        <Text style={ui.section}>{latest.ime}</Text>
        <Text style={ui.note}>Trenutna kapaciteta · {latest.kapaciteta}</Text>
      </View>
      {canEditFacility(role, item) ? (
        <Form
          fields={fields}
          busy={busy}
          label={changed ? 'Vrni se na seznam' : 'Shrani spremembe'}
          save={(v) => {
            if (changed) back();
            else void submit(v);
          }}
        >
          {item.casovni && (
            <Text style={ui.note}>
              Nova kapaciteta velja za vse intervale. Obstoječe napovedi in rezervacije se ohranijo.
            </Text>
          )}
          {changed && !busy && (
            <Text accessibilityRole="alert" style={[ui.bold, { color: '#953723' }]}>
              Podatki so se med urejanjem spremenili. Vrni se na seznam in znova odpri objekt.
            </Text>
          )}
          {!changed && !!error && (
            <Text accessibilityRole="alert" style={[ui.bold, { color: '#953723' }]}>
              {error}
            </Text>
          )}
        </Form>
      ) : (
        <Text style={ui.note}>
          {item.vrsta === 'boks'
            ? 'Dodelitve boksov so v zavihku Konji.'
            : 'Podatki so na voljo samo za ogled.'}
        </Text>
      )}
      {!busy && !changed && <Action label="Nazaj na seznam" run={back} />}
    </>
  );
}

export function Places() {
  const { snapshot, refresh, live } = useMapResource(loadFacilities, 0);
  const [kind, select] = useState('');
  const [edit, open] = useState<{ item: Facility; label: string }>();
  const [message, notify] = useState('');
  if (edit)
    return (
      <Detail
        {...edit}
        latest={snapshot?.find((row) => row.id === edit.item.id)}
        back={() => {
          open(undefined);
          refresh();
        }}
        saved={(name) => {
          notify('Shranjeno · ' + name);
          open(undefined);
          refresh();
        }}
      />
    );
  if (snapshot === undefined)
    return <ActivityIndicator accessibilityLabel="Nalagam objekte" color={color.olive} />;
  if (snapshot === null)
    return <Action label="Objektov ni mogoče naložiti · Poskusi znova" run={refresh} />;
  if (!snapshot.length) return <Text style={ui.note}>Ni vpisanih objektov.</Text>;
  const groups = groupFacilities(snapshot);
  const current = groups.find((g) => g.kind === kind) ?? groups[0];
  return (
    <>
      {!!message && (
        <Text accessibilityLiveRegion="polite" style={[ui.bold, { color: color.olive }]}>
          {message}
        </Text>
      )}
      <Text style={ui.eyebrow}>Klubski objekti · {snapshot.length}</Text>
      <Chips
        values={groups.map((g) => g.label)}
        value={current.label}
        select={(label) => {
          select(groups.find((g) => g.label === label)!.kind);
          notify('');
        }}
      />
      {!live && <Action label="Osveži seznam" run={refresh} />}
      <View style={[ui.row, { justifyContent: 'space-between' }]}>
        <Text style={ui.bold}>
          {current.label} · {current.rows.length}
        </Text>
        <Text style={ui.note}>Kapaciteta</Text>
      </View>
      <View>
        {current.rows.map((item) => (
          <Row
            key={item.id}
            title={item.ime}
            run={() => {
              notify('');
              open({ item, label: current.label });
            }}
          >
            <View
              style={[
                ui.row,
                {
                  backgroundColor: '#edf0e9',
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: 12,
                  gap: 6,
                },
              ]}
            >
              <Icon name="horses" size={16} ink={color.olive} />
              <Text style={[ui.bold, { color: color.olive }]}>{item.kapaciteta}</Text>
            </View>
          </Row>
        ))}
      </View>
    </>
  );
}
