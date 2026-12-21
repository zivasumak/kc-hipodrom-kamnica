import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Image, Pressable, Text, View } from 'react-native';
import { Action } from './Controls';
import { photoUrl } from '../data/horses';
import { schoolHorses, type Pony } from '../data/enrollment';
import { assignHorse, type Rider } from '../data/training';
import { useMapResource } from '../data/useMapResource';
import { color, ui } from '../theme';

function Portrait({ horse }: { horse: Pony }) {
  const [url, set] = useState<string>();
  useEffect(() => {
    let active = true;
    if (horse.fotografija)
      void photoUrl({ id: horse.id, fotografija: horse.fotografija }).then(
        (u) => {
          if (active) set(u);
        },
        () => {},
      );
    return () => {
      active = false;
    };
  }, [horse.id, horse.fotografija]);

  return url && horse.fotografija ? (
    <Image source={{ uri: url }} style={{ width: 40, height: 40, borderRadius: 20 }} />
  ) : null;
}

export function Horse({
  horse,
  chosen,
  select,
  busy = false,
  wish,
}: {
  busy?: boolean;
  wish?: number;
  horse: Pony;
  chosen: boolean;
  select: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="radio"
      disabled={busy}
      accessibilityState={{ checked: chosen, disabled: busy }}
      onPress={select}
      style={[
        ui.row,
        {
          padding: 9,
          opacity: busy ? 0.65 : 1,
          borderRadius: 16,
          backgroundColor: chosen ? color.olive : color.paper,
          gap: 6,
        },
      ]}
    >
      <Portrait horse={horse} />
      <Text style={[ui.bold, { flexShrink: 1, color: chosen ? color.paper : color.ink }]}>
        {chosen ? '✓ ' : ''}
        {horse.ime}
        {wish ? ' · ' + wish + '. želja' : ''}
        {busy ? ' · Zaseden' : ''}
      </Text>
    </Pressable>
  );
}

export function Assignment({
  row,
  first,
  second,
}: {
  row: Pick<Rider, 'konj' | 'fotografija' | 'dodeljen' | 'lastni'>;
  first: string | null;
  second: string | null;
}) {
  if (row.lastni) return <Text style={ui.bold}>Lastni konj · {row.konj}</Text>;
  return (
    <View style={{ gap: 6 }}>
      <Text style={ui.bold}>Klubski konj</Text>
      <Text style={ui.note}>
        1. {first || 'Brez želje'} · 2. {second || 'Brez želje'}
      </Text>
      {row.dodeljen != null && row.konj ? (
        <View style={[ui.row, { gap: 8 }]}>
          <Portrait
            key={row.dodeljen}
            horse={{ id: row.dodeljen, ime: row.konj, fotografija: row.fotografija }}
          />
          <Text style={[ui.bold, { color: color.olive, flexShrink: 1 }]}>
            Dodeljen konj · {row.konj}
          </Text>
        </View>
      ) : (
        <Text style={ui.note}>Konj še ni dodeljen</Text>
      )}
    </View>
  );
}

function Options({ row, save }: { row: Rider; save: (id: number | null) => void }) {
  const { snapshot, refresh } = useMapResource(schoolHorses, 0);
  return (
    <>
      {snapshot === undefined ? (
        <ActivityIndicator />
      ) : snapshot === null ? (
        <Action label="Ponovno naloži konje" run={refresh} />
      ) : snapshot.length === 0 ? (
        <Text style={ui.note}>Ni klubskih konj.</Text>
      ) : (
        snapshot.map((h) => (
          <Horse
            key={h.id}
            horse={h}
            chosen={row.dodeljen === h.id}
            busy={row.zasedeni.includes(h.id)}
            wish={row.prva_id === h.id ? 1 : row.druga_id === h.id ? 2 : undefined}
            select={() => save(h.id)}
          />
        ))
      )}
      {row.dodeljen != null && (
        <Action label="Odstrani dodelitev" kind="danger" run={() => save(null)} />
      )}
    </>
  );
}

export function RiderCard({ row, reload }: { row: Rider; reload: () => void }) {
  const [open, toggle] = useState(false);
  const [busy, wait] = useState(false);
  const [error, warn] = useState('');
  const [started, setStarted] = useState(() => Date.now() >= Date.parse(row.zacetek));
  const lock = useRef(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    function check() {
      const remaining = Date.parse(row.zacetek) - Date.now();
      setStarted(remaining <= 0);
      if (remaining > 0) timer = setTimeout(check, Math.min(remaining, 86400000));
    }
    check();
    return () => clearTimeout(timer);
  }, [row.zacetek]);
  async function save(id: number | null) {
    if (lock.current || id === row.dodeljen) return;
    lock.current = true;
    wait(true);
    warn('');
    try {
      await assignHorse(row, id);
      toggle(false);
      reload();
    } catch (e) {
      warn(e instanceof Error ? e.message : 'Dodelitve ni mogoče potrditi.');
    } finally {
      lock.current = false;
      wait(false);
    }
  }
  return (
    <View style={{ gap: 8, paddingVertical: 10, borderTopWidth: 1, borderTopColor: color.paper }}>
      <Text style={ui.bold}>{row.clan || 'Član'}</Text>
      <Assignment row={row} first={row.prva} second={row.druga} />
      {!!error && (
        <>
          <Text accessibilityRole="alert" style={ui.bold}>
            {error}
          </Text>
          <Action label="Osveži seznam" run={reload} />
        </>
      )}
      {busy ? (
        <ActivityIndicator />
      ) : (
        !started &&
        !row.lastni && (
          <>
            {open && <Options row={row} save={save} />}
            <Action
              kind={open ? 'light' : 'olive'}
              label={
                open ? 'Zapri izbiro' : row.dodeljen == null ? 'Dodeli konja' : 'Spremeni dodelitev'
              }
              run={() => {
                warn('');
                toggle(!open);
              }}
            />
          </>
        )
      )}
    </View>
  );
}
