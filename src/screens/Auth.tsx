import { useRef, useState } from 'react';
import { router } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Logo } from '../components/Common';
import { authenticate, requestPasswordReset, signOut } from '../data/auth';
import { emailError } from '../logic/auth';
import { color, ui } from '../theme';

type FieldProps = {
  label: string;
  hint: string;
  value: string;
  change: (value: string) => void;
  type?: 'email' | 'password';
  disabled: boolean;
};

function Field({ label, hint, value, change, type, disabled }: FieldProps) {
  const [focus, setFocus] = useState(false);
  return (
    <View style={{ flexGrow: 1, flexBasis: 110, gap: 7 }}>
      <Text style={ui.bold}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        editable={!disabled}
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
  const submitting = useRef(false);
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [name, setName] = useState('');
  const [surname, setSurname] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [repeat, setRepeat] = useState('');
  const [error, setError] = useState('');

  function toggleRecovery() {
    setForgot(!forgot);
    setPassword('');
    setError('');
    setCheckEmail(false);
  }

  const action = forgot ? 'Pošlji povezavo' : register ? 'Ustvari račun' : 'Prijava';

  async function submit() {
    if (submitting.current) return;
    if (register && (!name.trim() || !surname.trim())) return setError('Vnesi ime in priimek.');
    const invalidEmail = emailError(email);
    if (invalidEmail) return setError(invalidEmail);
    if (!forgot && !password) return setError('Vnesi geslo.');
    if (register && password.length < 8) return setError('Geslo naj ima vsaj 8 znakov.');
    if (register && !repeat) return setError('Ponovi geslo.');
    if (register && password !== repeat) return setError('Gesli se ne ujemata.');
    submitting.current = true;
    setBusy(true);
    setError('');
    try {
      if (forgot) {
        const message = await requestPasswordReset(email.trim());
        if (message) setError(message);
        else setCheckEmail(true);
        return;
      }
      const fullName = register ? name.trim() + ' ' + surname.trim() : undefined;
      const result = await authenticate(email.trim(), password, fullName);
      if (result.error) setError(result.error);
      if (result.confirmEmail) {
        setPassword('');
        setRepeat('');
        setCheckEmail(true);
      }
    } catch {
      setError('Preveri internetno povezavo in poskusi znova.');
    } finally {
      submitting.current = false;
      setBusy(false);
    }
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
            {register ? 'Ustvarite račun' : forgot ? 'Pozabljeno geslo' : 'Prijava'}
          </Text>
          <Text style={[ui.note, { marginTop: 8 }]}>
            {forgot
              ? 'Vnesite e-poštni naslov, ki ste ga uporabili ob registraciji.'
              : register
                ? 'Pridružite se digitalnemu domu našega kluba.'
                : 'Vstopite v svet Konjeniškega centra Kamnica.'}
          </Text>
        </View>
        {checkEmail ? (
          <View style={ui.card}>
            <Text accessibilityRole="alert" style={ui.body}>
              {forgot
                ? 'Če račun s tem e-poštnim naslovom obstaja, boste prejeli povezavo za ponastavitev gesla.'
                : `Preveri pošto na naslovu ${email.trim()}. Če prejmeš potrditveno povezavo, jo odpri in se nato prijavi v aplikaciji. Če račun že imaš, se lahko prijaviš takoj.`}
            </Text>
            <Button label="Na prijavo" onPress={forgot ? toggleRecovery : () => router.replace('/')} />
          </View>
        ) : (
          <>
            {register && (
              <View style={[ui.row, { flexWrap: 'wrap' }]}>
                <Field disabled={busy} label="Ime" hint="Nina" value={name} change={setName} />
                <Field
                  disabled={busy}
                  label="Priimek"
                  hint="Kovač"
                  value={surname}
                  change={setSurname}
                />
              </View>
            )}
            <View style={{ gap: 16, flexDirection: 'row' }}>
              <Field
                disabled={busy}
                label="E-poštni naslov"
                hint="ime@example.com"
                value={email}
                change={setEmail}
                type="email"
              />
            </View>
            {!forgot && (
              <View style={ui.row}>
                <Field
                  disabled={busy}
                  label="Geslo"
                  hint={register ? 'Najmanj 8 znakov' : 'Vnesite geslo'}
                  value={password}
                  change={setPassword}
                  type="password"
                />
              </View>
            )}
            {register && (
              <View style={ui.row}>
                <Field
                  disabled={busy}
                  label="Potrditev gesla"
                  hint="Ponovite geslo"
                  value={repeat}
                  change={setRepeat}
                  type="password"
                />
              </View>
            )}
            {!!error && (
              <Text accessibilityRole="alert" style={[ui.bold, { color: '#963830' }]}>
                {error}
              </Text>
            )}
            <Button
              label={busy ? 'Počakajte …' : action}
              disabled={busy}
              onPress={submit}
            />
            {!register && (
              <Pressable
                disabled={busy}
                accessibilityRole="link"
                style={styles.link}
                onPress={toggleRecovery}
              >
                <Text style={ui.bold}>{forgot ? 'Na prijavo' : 'Pozabljeno geslo?'}</Text>
              </Pressable>
            )}
            {!forgot && (
              <Pressable
                disabled={busy}
                accessibilityRole="link"
                style={styles.link}
                onPress={() => router.replace(register ? '/' : '/registracija')}
              >
                <Text style={ui.note}>
                  {register ? 'Že imate račun?  ' : 'Še niste član?  '}
                  <Text style={ui.bold}>{register ? 'Prijava' : 'Registracija'}</Text>
                </Text>
              </Pressable>
            )}
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  async function exit() {
    if (busy) return;
    setBusy(true);
    setError(false);
    try {
      await signOut();
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {error && (
        <Text accessibilityRole="alert" style={ui.body}>
          Odjava ni uspela. Poskusi znova.
        </Text>
      )}
      <Button label={busy ? 'Odjavljanje …' : 'Odjava'} onPress={exit} disabled={busy} />
    </>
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
  link: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
