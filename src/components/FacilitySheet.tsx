import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { loadBoxHorse } from '../data/horses';
import { assignmentText } from '../logic/horses';
import { displayDay, intervalsFrom, slots, summary, type Place } from '../logic/occupancy';
import { color, ui } from '../theme';
import { Action, Dialog } from './Controls';

function BoxAssignment({ id }: { id: number }) {
  const [attempt, retry] = useState(0);
  const [text, setText] = useState('Nalagam dodelitev …');
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;
    loadBoxHorse(id).then(
      (horse) => {
        if (active) setText(assignmentText(horse));
      },
      () => {
        if (active) setFailed(true);
      },
    );
    return () => {
      active = false;
    };
  }, [id, attempt]);

  if (failed)
    return (
      <>
        <Text style={ui.note}>Dodelitve ni mogoče naložiti.</Text>
        <Action
          label="Poskusi znova"
          run={() => {
            setFailed(false);
            retry((n) => n + 1);
          }}
        />
      </>
    );
  return <Text style={ui.bold}>{text}</Text>;
}

export function FacilitySheet({
  place,
  day,
  index,
  choose,
  close,
}: {
  place: Place;
  day: string;
  index: number;
  choose: (i: number) => void;
  close: () => void;
}) {
  if (place.kind === 'boks')
    return (
      <Dialog title={place.name} close={close}>
        <BoxAssignment key={place.id} id={place.id} />
        <Text style={ui.note}>Dodelitev boksa ne potrjuje trenutne prisotnosti konja.</Text>
      </Dialog>
    );

  const current = summary(place, index);
  return (
    <Dialog title={place.name} close={close}>
      <Text style={ui.note}>
        {displayDay(day)} · Kapaciteta (konji) {place.capacity}
      </Text>
      <View style={{ padding: 14, borderRadius: 14, backgroundColor: current.state.fill }}>
        <Text style={[ui.bold, { color: current.state.ink }]}>Napoved · {slots[index]}</Text>
        <Text style={[ui.section, { color: current.state.ink }]}>
          {current.ratio} · {current.details}
        </Text>
      </View>
      <Text style={ui.eyebrow}>Dnevni pregled</Text>
      <View style={{ gap: 4 }}>
        {intervalsFrom(index).map(({ label: time, index: i }) => {
          const info = summary(place, i);
          return (
            <Pressable
              key={time}
              accessibilityRole="button"
              accessibilityState={{ selected: i === index }}
              onPress={() => {
                choose(i);
                close();
              }}
              style={[
                ui.row,
                {
                  minHeight: 44,
                  padding: 6,
                  borderRadius: 10,
                  backgroundColor: info.state.fill,
                  borderWidth: 2,
                  borderColor: i === index ? color.ink : 'transparent',
                },
              ]}
            >
              <Text style={[ui.bold, { color: info.state.ink }]}>{time}</Text>
              <Text style={[ui.bold, { color: info.state.ink, flex: 1 }]}>
                {info.ratio} · {info.details}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </Dialog>
  );
}
