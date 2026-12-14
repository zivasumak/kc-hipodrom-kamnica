import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { DMSans_400Regular } from '@expo-google-fonts/dm-sans/400Regular';
import { DMSans_700Bold } from '@expo-google-fonts/dm-sans/700Bold';
import { Manrope_600SemiBold } from '@expo-google-fonts/manrope/600SemiBold';
import { Manrope_700Bold } from '@expo-google-fonts/manrope/700Bold';
import { color } from '../theme';

export default function Layout() {
  const [loaded, error] = useFonts({
    DM: DMSans_400Regular,
    Bold: DMSans_700Bold,
    Heading: Manrope_600SemiBold,
    Mark: Manrope_700Bold,
  });
  if (!loaded && !error) return null;
  return (
    <>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{ headerShown: false, contentStyle: { backgroundColor: color.paper } }}
      />
    </>
  );
}
