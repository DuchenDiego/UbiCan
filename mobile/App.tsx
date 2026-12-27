import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { getSession, type User } from './account';
import Button from './Button';
import DogForm from './DogForm';
import DogList from './DogList';
import { getDogs, type Dog } from './dogs';
import SignUp from './SignUp';

export default function App() {
  const [user, setUser] = useState<User | null>();
  const [signingUp, setSigningUp] = useState(false);
  const [dogs, setDogs] = useState<Dog[]>();
  const [failed, setFailed] = useState(false);

  async function loadSession() {
    try {
      setUser(await getSession());
    } catch {
      setUser(null);
    }
  }

  async function loadDogs() {
    try {
      setDogs(await getDogs());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    void loadSession();
    void loadDogs();
  }, []);

  async function finishSignUp() {
    await loadSession();
    setSigningUp(false);
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      {/* La key distinta hace que cada pantalla empiece desde arriba. */}
      <ScrollView
        key={signingUp ? 'sign-up' : 'home'}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>UbiCan</Text>
          {user && <Text style={styles.user}>{`Hola, ${user.fullName}`}</Text>}
          {user === null && !signingUp && <Button text="Crear cuenta" onPress={() => setSigningUp(true)} />}
          {signingUp && <Button text="Volver" onPress={() => setSigningUp(false)} secondary />}
        </View>
        {signingUp ? (
          <>
            <Text style={styles.heading}>Crea tu cuenta</Text>
            <SignUp onCreated={finishSignUp} />
          </>
        ) : (
          <>
            <Text style={styles.heading}>¿Viste un perrito en la calle?</Text>
            <DogForm onRegistered={loadDogs} />
            <Text style={styles.heading}>Extravíos</Text>
            {failed && (
              <Text accessibilityRole="alert" style={styles.error}>
                No se pudo cargar la lista. Revisa tu conexión y vuelve a abrir la app.
              </Text>
            )}
            {!dogs && !failed && <Text>Cargando…</Text>}
            {dogs && <DogList dogs={dogs} />}
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f5f7f5' },
  content: { padding: 16, paddingTop: (StatusBar.currentHeight ?? 0) + 16, paddingBottom: 64, gap: 12 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  user: { flexShrink: 1 },
  title: { fontSize: 30, fontWeight: '700', color: '#1f6f54' },
  heading: { fontSize: 20, fontWeight: '700', marginTop: 12 },
  error: { color: '#b3261e' },
});
