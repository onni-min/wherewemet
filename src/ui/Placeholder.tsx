import { StyleSheet, Text, View } from 'react-native';

type Props = { route: string };

/** Temporary screen body used by the T-001 route skeleton. Feature tasks replace it. */
export function Placeholder({ route }: Props) {
  return (
    <View style={styles.container} accessibilityLabel={`Placeholder for ${route}`}>
      <Text style={styles.text}>{route}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  text: { fontSize: 18 },
});
