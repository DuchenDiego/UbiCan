import { useEffect, useState } from 'react';
import { Alert, KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Text, View } from 'react-native';
import { getSession, signOut, type User } from './account';
import Button from './Button';
import DogForm from './DogForm';
import DogList from './DogList';
import { getDogs, type Dog } from './dogs';
import SignIn from './SignIn';
import SignUp from './SignUp';

export default function App() {
  const [user, setUser] = useState<User | null>();
  const [page, setPage] = useState<'home' | 'sign-up' | 'sign-in'>('home');
  const [signOutFailed, setSignOutFailed] = useState(false);
  const [sessionEnded, setSessionEnded] = useState(false);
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

  async function finishSigningIn() {
    await loadSession();
    setSessionEnded(false);
    setSignOutFailed(false);
    setPage('home');
  }

  function confirmSignOut() {
    Alert.alert('¿Cerrar tu sesión?', 'Se perderá lo que no hayas registrado.', [
      { text: 'Cancelar', style: 'cancel' },
      { text: 'Cerrar sesión', onPress: () => void closeSession() },
    ]);
  }

  async function closeSession() {
    setSignOutFailed(false);
    try {
      await signOut();
      setUser(null);
    } catch {
      setSignOutFailed(true);
    }
  }

  function endSession() {
    setUser(null);
    setSessionEnded(true);
  }

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      {/* La key distinta hace que cada pantalla empiece desde arriba, igual que el aviso de sesión terminada. */}
      <ScrollView
        key={sessionEnded ? `${page}-ended` : page}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.header}>
          <Text style={styles.title}>UbiCan</Text>
          {page !== 'home' && <Button text="Volver" onPress={() => setPage('home')} secondary />}
        </View>
        {user && (
          <View style={styles.header}>
            <Text style={styles.user}>{`Hola, ${user.fullName}`}</Text>
            <Button text="Cerrar sesión" onPress={confirmSignOut} secondary />
          </View>
        )}
        {user && signOutFailed && (
          <Text accessibilityRole="alert" style={styles.error}>
            No se pudo cerrar la sesión. Revisa tu conexión e inténtalo de nuevo.
          </Text>
        )}
        {user === null && page === 'home' && (
          <View style={styles.actions}>
            <Button text="Entrar" onPress={() => setPage('sign-in')} />
            <Button text="Crear cuenta" onPress={() => setPage('sign-up')} secondary />
          </View>
        )}
        {page === 'sign-in' && (
          <>
            <Text style={styles.heading}>Entra a tu cuenta</Text>
            <SignIn onSignedIn={finishSigningIn} />
            <Text style={styles.switch}>¿No tienes cuenta?</Text>
            <Button text="Crear cuenta" onPress={() => setPage('sign-up')} secondary />
          </>
        )}
        {page === 'sign-up' && (
          <>
            <Text style={styles.heading}>Crea tu cuenta</Text>
            <SignUp onCreated={finishSigningIn} />
            <Text style={styles.switch}>¿Ya tienes cuenta?</Text>
            <Button text="Entrar" onPress={() => setPage('sign-in')} secondary />
          </>
        )}
        {page === 'home' && (
          <>
            <Text style={styles.heading}>¿Viste un perrito en la calle?</Text>
            {user && <DogForm onRegistered={loadDogs} onSessionEnded={endSession} />}
            {user === null && !sessionEnded && <Text>Para registrar un perrito, entra o crea tu cuenta.</Text>}
            {user === null && sessionEnded && (
              <Text accessibilityRole="alert" style={styles.error}>Tu sesión terminó. Entra otra vez para registrar.</Text>
            )}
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
  actions: { flexDirection: 'row', gap: 12 },
  switch: { marginTop: 12 },
  user: { flexShrink: 1 },
  title: { fontSize: 30, fontWeight: '700', color: '#1f6f54' },
  heading: { fontSize: 20, fontWeight: '700', marginTop: 12 },
  error: { color: '#b3261e' },
});
