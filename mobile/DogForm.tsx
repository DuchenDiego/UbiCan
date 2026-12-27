import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { FieldErrors } from './api';
import Button from './Button';
import { registerDog, sexes, sizes } from './dogs';
import Input, { type FieldProps } from './Input';

export default function DogForm({ onRegistered }: { onRegistered: () => void }) {
  const [data, setData] = useState<Record<string, string>>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit() {
    setSending(true);
    setFailed(false);
    try {
      const found = await registerDog(data);
      setErrors(found);
      if (Object.keys(found).length > 0) return;
      setData({});
      onRegistered();
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  const field = (name: string) => ({
    value: data[name] ?? '',
    error: errors[name]?.join(' '),
    onChange: (value: string) => setData((current) => ({ ...current, [name]: value })),
  });

  return (
    <View style={styles.form}>
      <Choice label="Tamaño" options={sizes} {...field('size')} />
      <Input label="Color" {...field('color')} />
      <Input label="Raza (opcional)" {...field('breed')} />
      <Choice label="Sexo (opcional)" options={{ ...sexes, '': 'No sé' }} {...field('sex')} />
      <Input label="Collar (opcional)" {...field('collar')} />
      <Input label="Descripción (opcional)" {...field('description')} />
      <Input label="Dirección (opcional)" {...field('address')} />
      <Input label="Zona" {...field('zone')} />
      <Input label="Ciudad" {...field('city')} />
      {failed && (
        <Text accessibilityRole="alert" style={styles.error}>
          No se pudo registrar. Revisa tu conexión e inténtalo de nuevo.
        </Text>
      )}
      <Button text="Registrar perrito" onPress={submit} disabled={sending} />
    </View>
  );
}

function Choice({ label, value, error, onChange, options }: FieldProps & { options: Record<string, string> }) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>{label}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={label} style={styles.options}>
        {Object.entries(options).map(([option, text]) => (
          <Pressable
            key={option}
            accessibilityRole="radio"
            accessibilityState={{ checked: value === option }}
            onPress={() => onChange(option)}
            style={[styles.option, value === option && styles.chosen]}
          >
            <Text style={value === option && styles.chosenText}>{text}</Text>
          </Pressable>
        ))}
      </View>
      {error && <Text style={styles.error}>{error}</Text>}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  field: { gap: 4 },
  label: { fontWeight: '600' },
  options: { flexDirection: 'row', gap: 8 },
  option: { flex: 1, alignItems: 'center', padding: 12, backgroundColor: 'white', borderWidth: 1, borderColor: '#cfd8d3', borderRadius: 6 },
  chosen: { backgroundColor: '#1f6f54', borderColor: '#1f6f54' },
  error: { color: '#b3261e' },
  chosenText: { color: 'white', fontWeight: '600' },
});
