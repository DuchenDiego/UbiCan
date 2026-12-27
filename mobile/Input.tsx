import { StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

export type FieldProps = { label: string; value: string; error?: string; onChange: (value: string) => void };

type Props = FieldProps & { hint?: string } & Omit<TextInputProps, keyof FieldProps>;

export default function Input({ label, value, error, hint, onChange, ...input }: Props) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <TextInput {...input} accessibilityLabel={label} value={value} onChangeText={onChange} style={styles.input} />
      {hint && <Text style={styles.hint}>{hint}</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  field: { gap: 4 },
  label: { fontWeight: '600' },
  input: { backgroundColor: 'white', borderWidth: 1, borderColor: '#cfd8d3', borderRadius: 6, padding: 12, fontSize: 16 },
  hint: { color: '#5b6b64', fontSize: 13 },
  error: { color: '#b3261e' },
});
