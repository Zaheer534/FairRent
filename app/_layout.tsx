import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

// Root layout: the native Stack and its header (docs/ARCHITECTURE.md §5.6).
// App-level providers are added here when their phases need them: Redux (FR-200) and SQLite
// initialization (FR-301).
export default function RootLayout() {
  return (
    <>
      <Stack>
        <Stack.Screen name="index" options={{ title: 'FairRent' }} />
      </Stack>
      <StatusBar style="auto" />
    </>
  );
}
