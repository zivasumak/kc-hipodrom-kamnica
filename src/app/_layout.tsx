import { Stack } from 'expo-router';
import { ActivityIndicator, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { Button, Logo } from '../components/Common';
import { ProfileContext, useAuthState } from '../data/useAuth';
import { SignOutButton } from '../screens/Auth';
import { color, ui } from '../theme';

export default function Layout() {
  const auth = useAuthState();
  const [loaded, error] = useFonts({
    DM: DMSans_400Regular,
    Bold: DMSans_700Bold,
    Heading: Manrope_600SemiBold,
    Mark: Manrope_700Bold,
  });
  if ((!loaded && !error) || auth.loading) {
    return <ActivityIndicator style={ui.page} color={color.brown} accessibilityLabel="Nalaganje" />;
  }
  if (auth.error) {
    return (
      <View style={[ui.page, ui.column, { padding: 24, justifyContent: 'center' }]}>
        <Logo />
        <Text accessibilityRole="alert" style={ui.body}>{auth.error}</Text>
        <Button label="Poskusi znova" onPress={auth.retry} />
        <SignOutButton />
      </View>
    );
  }
  return (
    <ProfileContext.Provider value={auth.profile}>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}
      >
        <Stack.Protected guard={!auth.profile}>
          <Stack.Screen name="index" />
          <Stack.Screen name="registracija" />
        </Stack.Protected>
        <Stack.Protected guard={!!auth.profile}>
          <Stack.Screen name="domov" />
        </Stack.Protected>
      </Stack>
    </ProfileContext.Provider>
  );
}
