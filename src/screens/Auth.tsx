import { RoleMenu } from '../components/MemberNav';
import { roles } from '../data/fixtures';
import type { Role } from '../types/demo';

import { useState } from 'react';
import { router } from 'expo-router';
import { Alert, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Logo } from '../components/Common';
import { color, ui } from '../theme';

type FieldProps = {
  label: string;
  hint: string;
  value: string;
  change: (value: string) => void;
  type?: 'email' | 'password';
};

function Field({ label, hint, value, change, type }: FieldProps) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ flexGrow: 1, flexBasis: 110, gap: 7 }}>
      <Text style={ui.bold}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        value={value}
        onChangeText={change}
        placeholder={hint}
        placeholderTextColor={color.muted}
        autoComplete="off"
        importantForAutofill="no"
        autoCorrect={false}
        autoCapitalize={type ? 'none' : 'words'}
        secureTextEntry={type === 'password'}
        keyboardType={type === 'email' ? 'email-address' : 'default'}
        onFocus={() => setFocus(true)}
        onBlur={() => setFocus(false)}
        style={[ui.body, styles.input, focus && { borderColor: color.brown }]}
      />
    </View>
  );
}

export function Auth({ register = false }) {
  const [role, setRole] = useState<Role>('clan');
  const [menu, show] = useState(false);
  const enter = () => router.replace({ pathname: '/domov', params: { demo: role } });
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');

  function preview() {
    if (register && (!name.trim() || !surname.trim())) return setError('Vnesi ime in priimek.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
      return setError('Preveri e-poštni naslov.');
    if (password.length < 8) return setError('Geslo naj ima vsaj 8 znakov.');
    if (register && password !== repeat) return setError('Gesli se ne ujemata.');
    enter();
  }

  return (
    <SafeAreaView style={ui.page}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[ui.column, styles.content]}
      >
        <View style={{ marginBottom: 28 }}>
          <Logo />
        </View>
        <View>
          <Text style={ui.eyebrow}>{register ? 'Nov član' : 'Dobrodošli nazaj'}</Text>
          <Text style={[ui.title, { fontSize: 32 }]}>
            {register ? 'Ustvarite račun' : 'Prijava'}
          </Text>
          <Text style={[ui.note, { marginTop: 8 }]}>
            {register
              ? 'Pridružite se digitalnemu domu našega kluba.'
              : 'Vstopite v svet Konjeniškega centra Kamnica.'}
          </Text>
        </View>
        <View style={styles.demo}>
          {__DEV__ && (
            <Pressable accessibilityRole="button" onPress={() => show(true)}>
              <Text style={ui.bold}>Izberi razvojno vlogo ▾</Text>
            </Pressable>
          )}
          {menu && (
            <RoleMenu
              role={role}
              close={() => show(false)}
              choose={(r) => {
                setRole(r);
                show(false);
              }}
            />
          )}
          <Text style={[ui.eyebrow, { color: color.olive }]}>Demo način · {roles[role]}</Text>
          <Text style={ui.note}>
            Uporabi izmišljene podatke. Prijava in registracija sta simulirani. Podatki se ne
            shranijo.
          </Text>
        </View>
        {register && (
          <View style={[ui.row, { flexWrap: 'wrap' }]}>
            <Field label="Ime" hint="Nina" value={name} change={setName} />
            <Field label="Priimek" hint="Kovač" value={surname} change={setSurname} />
          </View>
        )}
        <View style={{ gap: 16, flexDirection: 'row' }}>
          <Field
            label="E-poštni naslov"
            hint="ime@example.com"
            value={email}
            change={setEmail}
            type="email"
          />
        </View>
        <View style={ui.row}>
          <Field
            label="Geslo"
            hint="Najmanj 8 znakov"
            value={password}
            change={setPassword}
            type="password"
          />
        </View>
        {register && (
          <View style={ui.row}>
            <Field
              label="Potrditev gesla"
              hint="Ponovite geslo"
              value={repeat}
              change={setRepeat}
              type="password"
            />
          </View>
        )}
        {!register && (
          <Pressable
            onPress={() => Alert.alert('Demo', 'Ponastavitev gesla ni povezana z e-pošto.')}
          >
            <Text style={[ui.note, { textAlign: 'right', color: color.brown }]}>
              Ste pozabili geslo?
            </Text>
          </Pressable>
        )}
        {!!error && (
          <Text accessibilityRole="alert" style={[ui.bold, { color: '#963830' }]}>
            {error}
          </Text>
        )}
        <Button label={register ? 'Ustvari račun · demo' : 'Prijava · demo'} onPress={preview} />
        {!register && (
          <>
            <Text style={[ui.note, { textAlign: 'center' }]}>ali nadaljujte z</Text>
            <Pressable
              style={[styles.input, styles.link]}
              onPress={() =>
                Alert.alert('Google · demo', 'Brez povezave z Googlom.', [
                  { text: 'Zapri' },
                  { text: 'Ogled dema', onPress: enter },
                ])
              }
            >
              <Text style={ui.bold}>G Google · demo</Text>
            </Pressable>
          </>
        )}
        <Pressable
          accessibilityRole="link"
          style={styles.link}
          onPress={() => router.replace(register ? '/' : '/registracija')}
        >
          <Text style={ui.note}>
            {register ? 'Že imate račun?  ' : 'Še niste član?  '}
            <Text style={ui.bold}>{register ? 'Prijava' : 'Registracija'}</Text>
          </Text>
        </Pressable>
        <Button label="Ogled brez vnosa podatkov" onPress={() => enter()} />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 24, paddingVertical: 38 },
  input: {
    borderWidth: 1,
    borderColor: color.line,
    backgroundColor: 'white',
    borderRadius: 12,
    paddingHorizontal: 14,
    minHeight: 48,
  },
  demo: { padding: 13, borderRadius: 12, backgroundColor: '#eaece5' },
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
