import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { View, Text } from 'react-native';
import { Presence } from '../components/Presence';
import { useProfile } from '../data/useAuth';
import { weather } from '../data/fixtures';
import { ClubMap } from '../components/ClubMap';
import { Action, Dialog, Row } from '../components/Controls';
import { ui, color } from '../theme';
import { Planner } from '../components/Planner';
import { loadProgress, pendingRequestCount } from '../data/tasks';
import { localDate, displayDate } from '../logic/tasks';
import { Places } from './Management';

function TodayProgress({ manager = false }) {
  const [progress, setProgress] = useState<Awaited<ReturnType<typeof loadProgress>> | null>();
  const today = localDate();
  useEffect(() => {
    let active = true;
    loadProgress(today).then(
      (result) => {
        if (active) setProgress(result);
      },
      () => {
        if (active) setProgress(null);
      },
    );
    return () => {
      active = false;
    };
  }, [today]);
  const message = progress === null ? 'Napredek ni na voljo.' : 'Nalagam opravila …';
  if (manager)
    return (
      <Text style={ui.body}>{progress ? `Opravljenih nalog · ${progress.percent}%` : message}</Text>
    );
  return (
    <Text style={[ui.bold, { color: 'white', flex: 1 }]}>
      {progress ? `Danes · ${progress.total} opravil\nŠe čaka · ${progress.pending}` : message}
    </Text>
  );
}

function PendingRequests() {
  const [count, setCount] = useState<number | null>();
  useEffect(() => {
    let active = true;
    pendingRequestCount().then(
      (value) => {
        if (active) setCount(value);
      },
      () => {
        if (active) setCount(null);
      },
    );
    return () => {
      active = false;
    };
  }, []);
  return (
    <Row
      title="Zahtevki, ki čakajo na potrditev"
      sub={
        count === undefined ? 'Nalagam …' : count === null ? 'Število ni na voljo.' : String(count)
      }
      run={() => router.setParams({ tab: 'messages' })}
    />
  );
}

export function Home() {
  const { name, email, role } = useProfile();
  const [editing, set] = useState(false);
  const member = role === 'clan' || role === 'trener';
  return (
    <>
      <View style={ui.row}>
        <View style={{ flex: 1 }}>
          <Text style={ui.note}>{displayDate(localDate())}</Text>
          <Text style={ui.title}>Dobro jutro, {name.split(' ')[0] || email}.</Text>
        </View>
        <View>
          <Text style={ui.section}>{weather}</Text>
          <Text style={[ui.note, { fontSize: 10 }]}>Delno oblačno · demo</Text>
        </View>
      </View>
      {member && <Planner />}
      <Presence />
      {role === 'konjar' && (
        <View style={[ui.card, ui.row, { backgroundColor: color.ink }]}>
          <TodayProgress />
          <Action label="Odpri seznam" icon="arrow" run={() => router.setParams({ tab: 'todo' })} />
        </View>
      )}
      {role === 'vodja' && <Action icon="edit" label="Uredi objekte" run={() => set(true)} />}
      {editing && (
        <Dialog title="Objekti" close={() => set(false)}>
          <Places />
        </Dialog>
      )}
      <ClubMap />
      {role === 'vodja' && (
        <View style={ui.card}>
          <Text style={ui.eyebrow}>Današnji pregled</Text>
          <Text style={ui.section}>Klub danes</Text>
          <TodayProgress manager />
          <PendingRequests />
        </View>
      )}
    </>
  );
}
