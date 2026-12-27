import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { createAccount, requestCode } from './account';
import type { FieldErrors } from './api';
import Button from './Button';
import Input from './Input';

const idCardHint =
  'Solo lo usamos para identificarte si hay un abuso; nadie lo ve en la app. Si borras tu cuenta, lo guardamos 6 meses y después lo eliminamos.';

/** Primero se piden los datos; al enviarse el código aparece el campo para escribirlo. */
export default function SignUp({ onCreated }: { onCreated: () => void }) {
  const [data, setData] = useState<Record<string, string>>({});
  const [codeSentTo, setCodeSentTo] = useState<string>();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [failed, setFailed] = useState(false);
  const [sending, setSending] = useState(false);

  async function send(action: typeof requestCode, onDone: () => void) {
    setSending(true);
    setFailed(false);
    try {
      const found = await action(data);
      setErrors(found);
      if (Object.keys(found).length === 0) onDone();
    } catch {
      setFailed(true);
    } finally {
      setSending(false);
    }
  }

  const sendCode = () =>
    send(requestCode, () => {
      setCodeSentTo(data.phone);
      setData((current) => ({ ...current, code: '' }));
    });

  const field = (name: string) => ({
    value: data[name] ?? '',
    error: errors[name]?.join(' '),
    onChange: (value: string) => setData((current) => ({ ...current, [name]: value })),
  });

  return (
    <View style={styles.form}>
      <Input label="Carnet" hint={idCardHint} autoCapitalize="characters" {...field('idCard')} />
      <Input label="Nombre completo" autoCapitalize="words" autoComplete="name" {...field('fullName')} />
      <Input label="Celular" keyboardType="phone-pad" autoComplete="tel" {...field('phone')} />
      <Input
        label="Contraseña"
        hint="Mínimo 8 caracteres."
        secureTextEntry
        autoCapitalize="none"
        autoComplete="new-password"
        {...field('password')}
      />
      <Input
        label="Email (opcional)"
        keyboardType="email-address"
        autoCapitalize="none"
        autoComplete="email"
        {...field('email')}
      />
      {codeSentTo && (
        <>
          <Text accessibilityLiveRegion="polite">Enviamos un código al {codeSentTo}. Vence en 10 minutos.</Text>
          <Input label="Código" keyboardType="number-pad" autoComplete="sms-otp" {...field('code')} />
        </>
      )}
      {failed && (
        <Text accessibilityRole="alert" style={styles.error}>
          No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.
        </Text>
      )}
      {codeSentTo ? (
        <>
          <Button text="Crear cuenta" onPress={() => void send(createAccount, onCreated)} disabled={sending} />
          <Button text="Enviar otro código" onPress={() => void sendCode()} disabled={sending} secondary />
        </>
      ) : (
        <Button text="Enviar código" onPress={() => void sendCode()} disabled={sending} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  error: { color: '#b3261e' },
});
