import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { signIn } from './account';
import type { FieldErrors } from './api';
import Button from './Button';
import Input from './Input';

export default function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState(false);

  async function submit() {
    setSending(true);
    setFailed(false);
    try {
      const found = await signIn({ phone, password });
      setErrors(found);
      if (Object.keys(found).length === 0) onSignedIn();
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <View style={styles.form}>
      <Input
        label="Celular"
        keyboardType="phone-pad"
        autoComplete="tel"
        value={phone}
        onChange={setPhone}
        error={errors.phone?.join(' ')}
      />
      <Input
        label="Contraseña"
        secureTextEntry
        autoCapitalize="none"
        autoComplete="current-password"
        value={password}
        onChange={setPassword}
        error={errors.password?.join(' ')}
      />
      {failed && (
        <Text accessibilityRole="alert" style={styles.error}>
          No se pudo entrar. Revisa tu conexión e inténtalo de nuevo.
        </Text>
      )}
      <Button text="Entrar" onPress={() => void submit()} disabled={sending} />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  error: { color: '#b3261e' },
});
