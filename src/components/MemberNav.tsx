import { View, Text, Pressable } from 'react-native';
import { Icon } from './Icon';
import { ui, color } from '../theme';
import type { Role } from '../types/demo';

export const tabs = {
  clan: ['home', 'school', 'tasks', 'messages', 'profile'],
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
              {role === 'clan' && tab === 'school' ? 'Termini' : labels[tab]}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
