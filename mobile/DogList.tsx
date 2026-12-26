import { StyleSheet, Text, View } from 'react-native';
import { sexes, sizes, type Dog } from './dogs';

export default function DogList({ dogs }: { dogs: Dog[] }) {
  if (dogs.length === 0) return <Text>Todavía no hay perritos registrados.</Text>;

  return dogs.map((dog) => (
    <View key={dog.id} testID="dog" style={styles.card}>
      <Text style={styles.color}>{dog.color}</Text>
      <Text style={styles.place}>{`${dog.zone}, ${dog.city}`}</Text>
      <Text>
        {[sizes[dog.size], dog.breed, dog.sex && sexes[dog.sex], dog.collar && `Collar: ${dog.collar}`]
          .filter(Boolean)
          .join(' · ')}
      </Text>
      {dog.description ? <Text>{dog.description}</Text> : null}
    </View>
  ));
}

const styles = StyleSheet.create({
  card: { backgroundColor: 'white', borderWidth: 1, borderColor: '#cfd8d3', borderRadius: 8, padding: 16, gap: 4 },
  color: { fontSize: 17, fontWeight: '600' },
  place: { color: '#5b6b64' },
});
