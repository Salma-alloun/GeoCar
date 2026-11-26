import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

export default function TrackingScreen({ route, navigation }: any) {
  const { reservation } = route.params;
  const [location, setLocation] = useState<Location.LocationObject | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  const [isTracking, setIsTracking] = useState(true); // <-- Gère l'état du suivi

  useEffect(() => {
    let locationSubscription: Location.LocationSubscription | null = null;
    let intervalId: NodeJS.Timeout;

    if (!isTracking) return; // Si on arrête le suivi, on coupe tout

    (async () => {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setErrorMsg('Permission de localisation refusée.');
        return;
      }

      let initialLocation = await Location.getCurrentPositionAsync({});
      setLocation(initialLocation);

      locationSubscription = await Location.watchPositionAsync(
        { accuracy: Location.Accuracy.High, timeInterval: 10000, distanceInterval: 10 },
        (newLocation) => setLocation(newLocation)
      );

      intervalId = setInterval(async () => {
        if (initialLocation) {
          sendPositionToBackend(reservation.id, initialLocation.coords.latitude, initialLocation.coords.longitude);
        }
      }, 10000);
    })();

    return () => {
      if (locationSubscription) locationSubscription.remove();
      if (intervalId) clearInterval(intervalId);
    };
  }, [reservation.id, isTracking]); // Ajout de isTracking dans les dépendances

  const sendPositionToBackend = async (reservationId: string, lat: number, lon: number) => {
    try {
      setIsSending(true);
      await apiFetch('/gps', {
        method: 'POST',
        body: JSON.stringify({ reservation_id: reservationId, lat, lon }),
      });
    } catch (error) {
      console.error('Erreur envoi GPS', error);
    } finally {
      setIsSending(false);
    }
  };

   const handleStopTracking = () => {
    Alert.alert("Arrêter le suivi", "Arrêter de partager votre position ?", [
      { text: "Annuler", style: "cancel" },
      { text: "Oui", style: "destructive", onPress: async () => {
          try {
            await apiFetch(`/reservations/${reservation.id}/stop`, { method: 'PATCH' });
            navigation.goBack();
          } catch (e: any) { Alert.alert('Erreur', e.message); }
      }}
    ]);
  };

  if (errorMsg) return <View style={styles.center}><Ionicons name="warning" size={50} color="#dc3545" /><Text style={styles.errorText}>{errorMsg}</Text></View>;
  if (!location) return <View style={styles.center}><ActivityIndicator size="large" color="#0056b3" /><Text style={styles.loadingText}>Recherche de votre position...</Text></View>;

  return (
    <View style={styles.container}>
      <MapView style={styles.map} showsUserLocation={true} followsUserLocation={true} initialRegion={{ latitude: location.coords.latitude, longitude: location.coords.longitude, latitudeDelta: 0.01, longitudeDelta: 0.01 }}>
        <Marker coordinate={{ latitude: location.coords.latitude, longitude: location.coords.longitude }} title="Ma position">
          <View style={styles.customMarker}><Ionicons name="car" size={24} color="#fff" /></View>
        </Marker>
      </MapView>
      
      <View style={styles.overlay}>
        <TouchableOpacity style={styles.backBtn} onPress={() => navigation.goBack()}>
          <Ionicons name="arrow-back" size={24} color="#333" />
        </TouchableOpacity>
        
        <View style={styles.infoCard}>
          <Text style={styles.carTitle}>{reservation.vehicle_brand} {reservation.vehicle_model}</Text>
          <Text style={styles.carPlate}>{reservation.registration_number}</Text>
          <View style={styles.statusRow}>
            <View style={[styles.dot, { backgroundColor: isSending ? '#f0ad4e' : '#28a745' }]} />
            <Text style={styles.statusText}>{isSending ? 'Envoi...' : 'Position synchronisée'}</Text>
          </View>

          {/* ✅ BOUTON ARRÊTER LE SUIVI */}
          <TouchableOpacity style={styles.stopBtn} onPress={handleStopTracking}>
            <Ionicons name="stop-circle" size={18} color="#fff" />
            <Text style={styles.stopBtnText}>Arrêter le suivi GPS</Text>
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 }, 
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 20 },
  map: { width: '100%', height: '100%' }, 
  errorText: { color: '#dc3545', fontSize: 16, marginTop: 10 },
  loadingText: { color: '#666', fontSize: 16, marginTop: 10 },
  customMarker: { backgroundColor: '#0056b3', padding: 8, borderRadius: 20, borderWidth: 2, borderColor: '#fff' },
  overlay: { position: 'absolute', top: 50, left: 20, right: 20 },
  backBtn: { backgroundColor: '#fff', width: 40, height: 40, borderRadius: 20, justifyContent: 'center', alignItems: 'center', elevation: 4, marginBottom: 15 },
  infoCard: { backgroundColor: '#fff', padding: 15, borderRadius: 12, elevation: 4 },
  carTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  carPlate: { fontSize: 14, color: '#666', marginTop: 4, letterSpacing: 1 },
  statusRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  dot: { width: 10, height: 10, borderRadius: 5, marginRight: 8 },
  statusText: { fontSize: 13, color: '#555', fontWeight: '600' },
  
  stopBtn: {
    backgroundColor: '#dc3545',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginTop: 15,
    gap: 8,
  },
  stopBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
});