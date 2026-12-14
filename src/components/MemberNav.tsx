import { View, Text, Pressable } from 'react-native';
import { Icon } from './Icon';
import { ui, color } from '../theme';
import { descriptions, roleKeys, roles } from '../data/fixtures';
import { Dialog, Row } from './Controls';
import type { Role } from '../types/demo';

export const tabs = {
  clan: ['home', 'tasks', 'messages', 'profile'],
  trener: ['home', 'school', 'tasks', 'messages', 'profile'],
  konjar: ['home', 'horses', 'todo', 'messages', 'profile'],
  vodja: ['home', 'employees', 'horses', 'messages', 'club'],
} as const;
export type Tab = (typeof tabs)[Role][number];
const labels = {
  home: 'Domov',
  tasks: 'Opravila',
  messages: 'Sporočila',
  profile: 'Profil',
  school: 'Šola/trening',
  horses: 'Konji',
  todo: 'To-do',
  employees: 'Zaposleni',
  club: 'Klub',
};
export function MemberNav({
  role,
  active,
  go,
}: {
  role: Role;
  active: Tab;
  go: (tab: Tab) => void;
}) {
  return (
    <View
      style={[
        ui.column,
        {
          flexDirection: 'row',
          backgroundColor: 'white',
          gap: 0,
          borderColor: color.line,
          borderWidth: 1,
          borderTopLeftRadius: 22,
          borderTopRightRadius: 22,
        },
      ]}
    >
      {tabs[role].map((tab) => {
        const selected = tab === active,
          ink = selected ? color.ink : color.muted;
        return (
          <Pressable
            key={tab}
            accessibilityRole="tab"
            aria-selected={selected}
            onPress={() => go(tab)}
            style={{
              flex: 1,
              minHeight: 70,
              alignItems: 'center',
              paddingTop: 14,
              paddingBottom: 8,
              gap: 5,
            }}
          >
            {selected && (
              <View
                style={{
                  position: 'absolute',
                  top: 1,
                  width: 24,
                  height: 3,
                  backgroundColor: color.brown,
                }}
              />
            )}
            <Icon name={tab} ink={ink} />
            <Text
              adjustsFontSizeToFit
              numberOfLines={1}
              style={[ui.bold, { color: ink, fontSize: 11 }]}
            >
              {labels[tab]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
export function RoleMenu({
  role,
  choose,
  close,
  exit,
}: {
  role: Role;
  choose: (r: Role) => void;
  close: () => void;
  exit?: () => void;
}) {
  return (
    <Dialog title="Razvojni način" close={close}>
      <Text style={ui.note}>Vzorčni podatki · brez prijave in povezave z bazo.</Text>
      {__DEV__ &&
        roleKeys.map((r) => (
          <Row key={r} title={roles[r]} sub={descriptions[r]} run={() => choose(r)}>
            {role === r && <Icon name="check" ink={color.olive} />}
          </Row>
        ))}
      {exit && <Row title="Izhod iz dema" sub="Ponastavi lokalne spremembe" run={exit} />}
    </Dialog>
  );
}
