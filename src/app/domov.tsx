import { useRef, useState } from 'react';
import { Pressable, View, ScrollView, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { router, useLocalSearchParams } from 'expo-router';
import { MemberNav, RoleMenu, tabs, type Tab } from '../components/MemberNav';
import { Logo } from '../components/Common';
import { Icon } from '../components/Icon';
import { ui, color } from '../theme';
import { DemoContext, useDemoState } from '../data/store';
import { roleKeys, roles } from '../data/fixtures';
import { Home } from '../screens/Home';
import { Tasks, Todo, Employees } from '../screens/Tasks';
import { Messages } from '../screens/Messages';
import { Profile, Horses } from '../screens/Horses';
import { Club, School } from '../screens/Management';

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
export default function Demo() {
  const { demo } = useLocalSearchParams<{ demo?: string }>();
  const store = useDemoState(__DEV__ ? (roleKeys.find((r) => r === demo) ?? 'clan') : 'clan');
  const { role, setRole } = store;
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
            <Text style={[ui.bold, { fontSize: 11, flexShrink: 1 }]}>Demo · {roles[role]} ▾</Text>
          </Pressable>
          <Pressable
            accessibilityLabel="Obvestila · demo"
            accessibilityRole="button"
            hitSlop={6}
            onPress={() => go('messages')}
          >
            <Icon name="bell" />
            <View
              style={{
                position: 'absolute',
                right: 1,
                width: 7,
                height: 7,
                borderRadius: 4,
                backgroundColor: color.brown,
              }}
            />
          </Pressable>
        </View>
        <ScrollView
          key={role + active}
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[ui.column, { padding: 14, paddingBottom: 32 }]}
        >
          <Screen />
        </ScrollView>
        <MemberNav role={role} active={active} go={go} />
        {menu && (
          <RoleMenu
            role={role}
            close={() => show(false)}
            choose={(r) => {
              if (__DEV__) setRole(r);
              router.setParams({ tab: 'home', demo: r });
              show(false);
            }}
            exit={() => router.replace('/')}
          />
        )}
      </SafeAreaView>
    </DemoContext.Provider>
  );
}
