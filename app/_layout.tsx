import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

// Root layout (SPEC §5.5). T-005/T-010 add db init, migrations and the onboarding gate here.
export default function RootLayout() {
  const scheme = useColorScheme();
  return (
    <ThemeProvider value={scheme === 'light' ? DefaultTheme : DarkTheme}>
      <Stack>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="scan" options={{ presentation: 'fullScreenModal', title: 'Scan' }} />
        <Stack.Screen name="capture" options={{ presentation: 'modal', title: 'Quick capture' }} />
        <Stack.Screen
          name="event-start"
          options={{ presentation: 'modal', title: 'Start event' }}
        />
        <Stack.Screen name="my-qr" options={{ presentation: 'fullScreenModal', title: 'My QR' }} />
        <Stack.Screen name="onboarding" options={{ headerShown: false }} />
      </Stack>
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
