import { Camera, Map, Marker } from '@maplibre/maplibre-react-native';
import { StyleSheet, View } from 'react-native';

const TACNA: [number, number] = [-70.2485, -17.9856];

const MAP_STYLE = 'https://tiles.openfreemap.org/styles/liberty';

export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Map style={styles.map} mapStyle={MAP_STYLE}>
        <Camera initialViewState={{ center: TACNA, zoom: 13 }} />
        <Marker lngLat={TACNA} anchor="center">
          <View style={styles.bus} />
        </Marker>
      </Map>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { flex: 1 },
  bus: {
    width: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: '#1B6BFF',
    borderWidth: 2,
    borderColor: '#fff',
  },
});
