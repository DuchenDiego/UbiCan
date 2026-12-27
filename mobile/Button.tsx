import { Pressable, StyleSheet, Text } from 'react-native';

type Props = { text: string; onPress: () => void; disabled?: boolean; secondary?: boolean };

export default function Button({ text, onPress, disabled, secondary }: Props) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={[styles.button, secondary && styles.secondary, disabled && styles.disabled]}
    >
      <Text style={[styles.text, secondary && styles.secondaryText]}>{text}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { alignItems: 'center', paddingVertical: 14, paddingHorizontal: 18, borderRadius: 6, borderWidth: 1, borderColor: '#1f6f54', backgroundColor: '#1f6f54' },
  secondary: { backgroundColor: 'transparent' },
  disabled: { opacity: 0.6 },
  text: { color: 'white', fontWeight: '600' },
  secondaryText: { color: '#1f6f54' },
});
