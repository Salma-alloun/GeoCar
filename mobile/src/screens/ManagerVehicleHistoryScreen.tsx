import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, TouchableOpacity, FlatList, Modal } from 'react-native';
import MapView, { Marker, Polyline } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

export default function ManagerVehicleHistoryScreen({ navigation }: any) {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    fetchVehicles();
  }, []);

  const fetchVehicles = async () => {
    try {
      const data = await apiFetch('/vehicles/manager');
      setVehicles(data);
      if (data.length > 0) {
        handleSelectVehicle(data[0]);
      }
    } catch (error) {
      console.error('Erreur chargement véhicules', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectVehicle = async (vehicle: any) => {
    setSelectedVehicle(vehicle);
    setModalVisible(false);
    setLoading(true);
    try {
      // Appel à la nouvelle route backend
      const historyData = await apiFetch(`/gps-history/manager/vehicle/${vehicle.id}`);
      setHistory(historyData);
    } catch (error) {
      console.error('Erreur chargement historique', error);
      setHistory([]);
    } finally {
      setLoading(false);
    }
  };

  // Convertir l'historique en coordonnées pour la carte
  const coordinates = history.map((h: any) => ({
    latitude: parseFloat(h.latitude),
    longitude: parseFloat(h.longitude),
  }));

  if (loading && vehicles.length === 0) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#0056b3" /></View>;
  }

  return (
    <View style={styles.container}>
      {/* Sélecteur de voiture */}
      <TouchableOpacity style={styles.selector} onPress={() => setModalVisible(true)}>
        <Ionicons name="car" size={20} color="#0056b3" />
        <Text style={styles.selectorText}>
          {selectedVehicle ? `${selectedVehicle.brand} ${selectedVehicle.model} (${selectedVehicle.registration_number})` : 'Choisir une voiture'}
        </Text>
        <Ionicons name="chevron-down" size={20} color="#666" />
      </TouchableOpacity>

      {/* Carte */}
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#0056b3" /><Text>Chargement du trajet...</Text></View>
      ) : coordinates.length > 0 ? (
        <MapView
          style={styles.map}
          initialRegion={{
            latitude: coordinates[0].latitude,
            longitude: coordinates[0].longitude,
            latitudeDelta: 0.05,
            longitudeDelta: 0.05,
          }}
        >
          {/* Ligne du trajet */}
          <Polyline coordinates={coordinates} strokeColor="#0056b3" strokeWidth={4} />
          
          {/* Point de départ */}
          <Marker coordinate={coordinates[coordinates.length - 1]} title="Départ" pinColor="green" />
          
          {/* Point d'arrivée (dernière position) */}
          <Marker coordinate={coordinates[0]} title="Dernière position" pinColor="red" />
        </MapView>
      ) : (
        <View style={styles.center}><Text>Aucun historique pour cette voiture.</Text></View>
      )}

      {/* Modal de sélection */}
      <Modal visible={modalVisible} animationType="slide" transparent>
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Choisir une voiture</Text>
            <FlatList
              data={vehicles}
              keyExtractor={(item) => item.id.toString()}
              renderItem={({ item }) => (
                <TouchableOpacity style={styles.vehicleItem} onPress={() => handleSelectVehicle(item)}>
                  <Text style={styles.vehicleText}>{item.brand} {item.model} - {item.registration_number}</Text>
                </TouchableOpacity>
              )}
            />
            <TouchableOpacity style={styles.closeBtn} onPress={() => setModalVisible(false)}>
              <Text style={styles.closeBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  selector: { flexDirection: 'row', alignItems: 'center', padding: 15, backgroundColor: '#f5f5f5', borderBottomWidth: 1, borderBottomColor: '#ddd' },
  selectorText: { flex: 1, marginLeft: 10, fontSize: 16, fontWeight: 'bold', color: '#333' },
  map: { flex: 1 },
  modalContainer: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', padding: 20, borderTopLeftRadius: 20, borderTopRightRadius: 20, maxHeight: '50%' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  vehicleItem: { padding: 15, borderBottomWidth: 1, borderBottomColor: '#eee' },
  vehicleText: { fontSize: 16 },
  closeBtn: { marginTop: 15, backgroundColor: '#dc3545', padding: 15, borderRadius: 8, alignItems: 'center' },
  closeBtnText: { color: '#fff', fontWeight: 'bold' },
});