import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

export default function AgencyTrackingScreen({ navigation }: any) {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const mapRef = useRef<MapView>(null);

  useEffect(() => {
    fetchRentedVehicles();
    const interval = setInterval(fetchRentedVehicles, 10000);
    return () => clearInterval(interval);
  }, []);

  const fetchRentedVehicles = async () => {
    try {
      // ✅ CORRECTION ICI : on tape sur la route des réservations
      const data = await apiFetch('/reservations/manager/rented-vehicles');
      setVehicles(data);
    } catch (error) {
      console.error('Erreur chargement véhicules', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading && vehicles.length === 0) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#0056b3" /><Text style={styles.loadingText}>Chargement...</Text></View>;
  }

  return (
    <View style={styles.container}>
      <MapView ref={mapRef} style={styles.map} initialRegion={{ latitude: 33.5731, longitude: -7.5898, latitudeDelta: 0.1, longitudeDelta: 0.1 }}>
        {vehicles.map((vehicle) => (
          <Marker
            key={vehicle.id}
            coordinate={{ latitude: parseFloat(vehicle.current_lat), longitude: parseFloat(vehicle.current_lon) }}
            title={`${vehicle.brand} ${vehicle.model}`}
            description={`Client: ${vehicle.client_name || 'Inconnu'} | ${vehicle.registration_number}`}
          >
            <View style={styles.customMarker}><Ionicons name="car" size={20} color="#fff" /></View>
          </Marker>
        ))}
      </MapView>
      <View style={styles.overlay}>
        <View style={styles.infoCard}>
          <Text style={styles.title}>Suivi de la flotte</Text>
          <Text style={styles.subtitle}>{vehicles.length} voiture(s) en cours</Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 }, center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  map: { width: '100%', height: '100%' }, loadingText: { color: '#666', fontSize: 16, marginTop: 10 },
  customMarker: { backgroundColor: '#0056b3', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: '#fff', elevation: 4 },
  overlay: { position: 'absolute', top: 50, left: 20, right: 20, alignItems: 'center' },
  infoCard: { backgroundColor: '#fff', paddingVertical: 10, paddingHorizontal: 20, borderRadius: 20, elevation: 4, alignItems: 'center', flexDirection: 'row' },
  title: { fontSize: 16, fontWeight: 'bold', color: '#333', marginRight: 10 },
  subtitle: { fontSize: 14, color: '#0056b3', fontWeight: '600' },
});