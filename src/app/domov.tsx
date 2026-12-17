import { PresenceContext, useClubPresence } from '../data/usePresence';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { useContext, useRef, useState } from 'react';
import { Pressable, View, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { MemberNav, tabs, type Tab } from '../components/MemberNav';
import { Logo } from '../components/Common';
import { Icon } from '../components/Icon';
import { ui, color } from '../theme';
import { DemoContext, useDemoState } from '../data/store';
import { Dialog } from '../components/Controls';
import { roles } from '../data/fixtures';
import { ProfileContext, useProfile } from '../data/useAuth';
import { SignOutButton } from '../screens/Auth';
import { Home } from '../screens/Home';
import { Tasks, Todo, Employees } from '../screens/Tasks';
import { Messages } from '../screens/Messages';
import { Profile, Horses } from '../screens/Horses';
import { School } from '../screens/School';
import { Club } from '../screens/Management';

const screens = {
  home: Home,
  tasks: Tasks,
  profile: Profile,
  horses: Horses,
  todo: Todo,
  employees: Employees,
  messages: Messages,
  club: Club,
  school: School,
} satisfies Record<Tab, React.ComponentType>;
export default function Domov() {
  const profile = useContext(ProfileContext);
  if (!profile) return null;
  return <MemberArea key={profile.id + profile.role} />;
}

function MemberArea() {
  const { id, role, name, email } = useProfile();
  const presence = useClubPresence(id);
  const store = useDemoState(role);
  const { tab } = useLocalSearchParams<{ tab?: string }>();
  const active = tabs[role].find((item) => item === tab) ?? 'home';
  const [menu, show] = useState(false);
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const Screen = screens[active];
  function go(value: Tab) {
    router.setParams({ tab: value });
    scroll.current?.scrollTo({ y: 0 });
  }
  return (
    <DemoContext.Provider value={store}>
      <GestureHandlerRootView style={ui.page}>
        <SafeAreaView style={ui.page}>
          <View
            style={[
              ui.column,
              ui.row,
              { paddingHorizontal: 12, minHeight: 64, gap: 7, justifyContent: 'space-between' },
            ]}
          >
            <Logo compact />
            <Pressable
              accessibilityRole="button"
              onPress={() => show(true)}
              style={[
                ui.row,
                {
                  flexShrink: 1,
                  gap: 3,
                  backgroundColor: 'white',
                  borderRadius: 22,
                  borderWidth: 1,
                  borderColor: color.line,
                  padding: 9,
                },
              ]}
            >
              <Text style={[ui.bold, { fontSize: 11, flexShrink: 1 }]}>{roles[role]} ▾</Text>
            </Pressable>
            <Pressable
              accessibilityLabel="Odpri sporočila"
              accessibilityRole="button"
              hitSlop={6}
              onPress={() => go('messages')}
            >
              <Icon name="bell" />
            </Pressable>
          </View>
          <ScrollView
            key={role + active}
            ref={scroll}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[ui.column, { padding: 14, paddingBottom: 32 }]}
          >
            <PresenceContext.Provider value={presence}>
              <Screen />
            </PresenceContext.Provider>
          </ScrollView>
          <MemberNav role={role} active={active} go={go} />
          {menu && (
            <Dialog title="Moj račun" close={() => show(false)}>
              {!!name && (
                <Text style={ui.section}>
                  {name}
                  {presence.badge(id)}
                </Text>
              )}
              <Text style={ui.body}>{email}</Text>
              <Text style={ui.note}>{roles[role]}</Text>
              <SignOutButton />
            </Dialog>
          )}
        </SafeAreaView>
      </GestureHandlerRootView>
    </DemoContext.Provider>
  );
}
