import { useProfile } from '../data/useAuth';
import { canHidePresence, attendanceLabel } from '../logic/presence';
import { useEffect, useState } from 'react';
import { Text, View } from 'react-native';
import { usePresence } from '../data/usePresence';
import { readHistory } from '../data/presence';
import { color, ui } from '../theme';
import { Action, Row } from './Controls';
import { Icon } from './Icon';

const local = new Intl.DateTimeFormat('sl-SI', {
  timeZone: 'Europe/Ljubljana',
  day: 'numeric',
  month: 'numeric',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
});
function History({ id, version }: { id: string; version: string }) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof readHistory>> | null>();
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    readHistory(id, controller.signal)
      .then(
        (result) => {
          if (active) setRows(result);
        },
        () => {
          if (active) setRows(null);
        },
      )
      .finally(() => clearTimeout(timer));
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, version, attempt]);
  if (rows === null)
    return <Action label="Zgodovina ni na voljo · Poskusi znova" run={() => retry((n) => n + 1)} />;
  if (!rows) return <Text style={ui.note}>Nalagam zgodovino …</Text>;
  return (
    <>
      <Text style={ui.eyebrow}>Moji zadnji obiski</Text>
      {!rows.length && <Text style={ui.note}>Ni še zabeleženih prihodov.</Text>}
      {rows.map((r) => (
        <Row
          key={r.id}
          title={'Prihod · ' + local.format(new Date(r.prihod))}
          sub={r.odhod ? 'Odhod · ' + local.format(new Date(r.odhod)) : 'Na klubu · Active'}
        />
      ))}
    </>
  );
}

export function Presence({ settings = false }: { settings?: boolean }) {
  const optional = canHidePresence(useProfile().role);
  const { state, busy, message, refresh, change } = usePresence();
  if (!state)
    return state === null ? (
      <Action label="Prisotnost ni na voljo · Poskusi znova" run={refresh} />
    ) : (
      <Text style={ui.note}>Preverjam prisotnost …</Text>
    );
  const { mine, visible, total } = state;
  return (
    <View style={settings ? { gap: 12 } : ui.card}>
      <View style={ui.row}>
        <View style={{ backgroundColor: '#edf0e9', padding: 12, borderRadius: 15 }}>
          <Icon name={mine.aktiven ? 'check' : 'club'} ink={color.olive} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[ui.eyebrow, { color: color.olive }]}>Moja prisotnost</Text>
          <Text style={ui.bold}>
            {mine.aktiven ? 'Na klubu · Active' : 'Trenutno nisi na klubu'}
          </Text>
          <Text style={ui.note}>
            {!optional
              ? 'Vedno vidno vsem uporabnikom'
              : mine.vidno
                ? 'Vidno vsem uporabnikom'
                : 'Vidno samo tebi'}
          </Text>
        </View>
      </View>
      {!!message && <Text style={ui.note}>{message}</Text>}
      {busy ? (
        <Text style={ui.note}>Shranjujem …</Text>
      ) : (
        <>
          {!settings && (
            <Action
              kind={mine.aktiven ? 'light' : 'olive'}
              label={mine.aktiven ? 'Zapustil sem klub' : 'Sem na klubu'}
              run={() => change('attendance')}
            />
          )}
          {optional && (
            <Action
              label={mine.vidno ? 'Skrij mojo prisotnost' : 'Pokaži mojo prisotnost drugim'}
              run={() => change('visibility')}
            />
          )}
        </>
      )}
      {settings ? (
        <History id={mine.id} version={mine.verzija} />
      ) : (
        <>
          <Text style={ui.bold}>Kdo je še na klubu?</Text>
          <Text style={[ui.section, { color: color.olive }]}>{attendanceLabel(total)}</Text>
          <Text style={ui.note}>
            {visible.length ? 'Javno vidni uporabniki' : 'Ni javno vidnih uporabnikov.'}
          </Text>
          {visible.map((person) => (
            <View key={person.id} style={ui.row}>
              <Text style={[ui.body, { flex: 1 }]}>{person.ime || 'Uporabnik'}</Text>
              <Text style={[ui.bold, { color: color.olive }]}>Active</Text>
            </View>
          ))}
        </>
      )}
    </View>
  );
}
