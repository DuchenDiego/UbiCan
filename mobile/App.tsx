import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, ScrollView, StatusBar, StyleSheet, Text } from 'react-native';
import DogForm from './DogForm';
import DogList from './DogList';
import { getDogs, type Dog } from './dogs';

export default function App() {
  const [dogs, setDogs] = useState<Dog[]>();
  const [failed, setFailed] = useState(false);

  async function loadDogs() {
    try {
      setDogs(await getDogs());
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    void loadDogs();
  }, []);

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <StatusBar barStyle="dark-content" />
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.title}>UbiCan</Text>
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
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: '#f5f7f5' },
  content: { padding: 16, paddingTop: (StatusBar.currentHeight ?? 0) + 16, paddingBottom: 64, gap: 12 },
  title: { fontSize: 30, fontWeight: '700', color: '#1f6f54' },
  heading: { fontSize: 20, fontWeight: '700', marginTop: 12 },
  error: { color: '#b3261e' },
});
