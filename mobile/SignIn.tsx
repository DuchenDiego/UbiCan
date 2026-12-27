import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { signIn } from './account';
import Button from './Button';
import Input from './Input';
import { useSubmit } from './useSubmit';

export default function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const { errors, failed, sending, submit: send } = useSubmit();

  const submit = () => send(() => signIn({ phone, password }), onSignedIn);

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
