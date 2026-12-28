import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { requestSignInCode, signIn, signInWithCode } from './account';
import Button from './Button';
import Input from './Input';
import { useSubmit } from './useSubmit';

/** Se entra con contraseña o con un código, sin volver a escribir el celular. */
export default function SignIn({ onSignedIn }: { onSignedIn: () => void }) {
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [withCode, setWithCode] = useState(false);
  const [code, setCode] = useState('');
  const [codeSentTo, setCodeSentTo] = useState<string>();
  const { errors, failed, sending, submit: send } = useSubmit();

  const sendCode = () =>
    send(
      () => requestSignInCode({ phone }),
      () => {
        setCodeSentTo(phone);
        setCode('');
      },
    );

  const submit = () =>
    send(() => (withCode ? signInWithCode({ phone, code }) : signIn({ phone, password })), onSignedIn);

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
      {!withCode && (
        <Input
          label="Contraseña"
          secureTextEntry
          autoCapitalize="none"
          autoComplete="current-password"
          value={password}
          onChange={setPassword}
          error={errors.password?.join(' ')}
        />
      )}
      {withCode && codeSentTo && (
        <>
          <Text accessibilityLiveRegion="polite">Enviamos un código al {codeSentTo}. Vence en 10 minutos.</Text>
          <Input
            label="Código"
            keyboardType="number-pad"
            autoComplete="sms-otp"
            value={code}
            onChange={setCode}
            error={errors.code?.join(' ')}
          />
        </>
      )}
      {failed && (
        <Text accessibilityRole="alert" style={styles.error}>
          No se pudo entrar. Revisa tu conexión e inténtalo de nuevo.
        </Text>
      )}
      {withCode && !codeSentTo ? (
        <Button text="Enviar código" onPress={() => void sendCode()} disabled={sending} />
      ) : (
        <Button text="Entrar" onPress={() => void submit()} disabled={sending} />
      )}
      {withCode && codeSentTo && (
        <Button text="Enviar otro código" onPress={() => void sendCode()} disabled={sending} secondary />
      )}
      <Button
        text={withCode ? 'Entrar con contraseña' : 'Entrar con un código'}
        onPress={() => setWithCode(!withCode)}
        disabled={sending}
        secondary
      />
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  error: { color: '#b3261e' },
});
