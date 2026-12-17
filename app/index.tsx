import { AppScreen } from '@/ui/components/AppScreen';
import { AppText } from '@/ui/components/AppText';

// Temporary placeholder route (FR-101d), so the app opens on a screen with the native header.
// Replaced by the Home screen and tab navigation in FR-201.
export default function IndexRoute() {
  return (
    <AppScreen>
      <AppText color="secondary">The Home screen will appear here.</AppText>
    </AppScreen>
  );
}
