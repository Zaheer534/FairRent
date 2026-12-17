import { StyleSheet, View } from 'react-native';

import { AppText } from '@/ui/components/AppText';
import { spacing } from '@/ui/theme';

// Temporary placeholder route (FR-101d), so the app opens on a screen with the native header.
// Replaced by the Home screen and tab navigation in FR-201.
export default function IndexRoute() {
  return (
    <View style={styles.container}>
      <AppText color="secondary">The Home screen will appear here.</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: spacing.lg,
  },
});
