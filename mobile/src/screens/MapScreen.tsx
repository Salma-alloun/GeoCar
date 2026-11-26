import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, StyleSheet, ActivityIndicator, Text, Alert, TouchableOpacity, Modal, ScrollView, TextInput, Keyboard
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import axios from 'axios'; // <-- Nouvel import
import { apiFetch } from '../api/client';

export default function MapScreen({ navigation }: any) {
  const [agencies, setAgencies] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedAgency, setSelectedAgency] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [userLoc, setUserLoc] = useState<{ lat: number, lon: number } | null>(null);
  const [isSearching, setIsSearching] = useState(false); // État pour le chargement de la recherche

  const mapRef = React.useRef<MapView>(null);

  const [region, setRegion] = useState({
    latitude: 31.7917,
    longitude: -7.0926,
    latitudeDelta: 5,
    longitudeDelta: 5,
  });

  useEffect(() => {
    initMap();
  }, []);

  const initMap = async () => {
    setLoading(true);
    try {
      let { status } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        let location = await Location.getCurrentPositionAsync({});
        setUserLoc({ lat: location.coords.latitude, lon: location.coords.longitude });
        setRegion({
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          latitudeDelta: 2,
          longitudeDelta: 2,
        });
      }

      const agenciesData = await apiFetch('/agencies');
      setAgencies(agenciesData);
    } catch (error) {
      console.error(error);
      Alert.alert('Erreur', 'Impossible de charger les agences.');
    } finally {
      setLoading(false);
    }
  };

  // --- FONCTION DE RECHERCHE PAR VILLE / RUE ---
  const handleSearch = async () => {
    if (!searchQuery.trim()) return;
    Keyboard.dismiss();
    setIsSearching(true);

    try {
      // Appel à l'API OpenStreetMap pour trouver les coordonnées de la ville
      const response = await axios.get(
        `https://nominatim.openstreetmap.org/search?q=${searchQuery},Morocco&format=json&limit=1`,
        { headers: { 'User-Agent': 'GeoCarApp/1.0' } } // Obligatoire pour Nominatim
      );

      if (response.data && response.data.length > 0) {
        const { lat, lon, display_name } = response.data[0];
        
        // 1. Centrer la carte sur la ville trouvée
        if (mapRef.current) {
          mapRef.current.animateToRegion({
            latitude: parseFloat(lat),
            longitude: parseFloat(lon),
            latitudeDelta: 0.1, // Zoom sur la ville
            longitudeDelta: 0.1,
          }, 1000);
        }
        
        Alert.alert('Ville trouvée', `Localisation : ${display_name.split(',')[0]}`);
      } else {
        Alert.alert('Non trouvé', 'Ville ou rue introuvable au Maroc.');
      }
    } catch (error) {
      console.error(error);
      Alert.alert('Erreur', 'Impossible de rechercher cette ville.');
    } finally {
      setIsSearching(false);
    }
  };

  const handleSelectAgency = async (agency: any) => {
    setSelectedAgency({ ...agency, vehicles: [] }); 
    try {
      const allVehicles = await apiFetch('/vehicles/available');
      const agencyVehicles = allVehicles.filter((v: any) => v.agency_name === agency.name);
      setSelectedAgency({ ...agency, vehicles: agencyVehicles });
    } catch (error) {
      console.error("Erreur chargement voitures", error);
    }
  };

  const calculateDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
    const R = 6371;
    const dLat = (lat2 - lat1) * (Math.PI / 180);
    const dLon = (lon2 - lon1) * (Math.PI / 180);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(lat1 * (Math.PI / 180)) * Math.cos(lat2 * (Math.PI / 180)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  };

  // Filtrer les agences selon la ville tapée (recherche dans l'adresse)
  const filteredAgencies = useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return agencies;
    // On filtre si le nom de l'agence OU son adresse contient le mot recherché
    return agencies.filter(a => 
      a.name.toLowerCase().includes(query) || 
      a.address?.toLowerCase().includes(query)
    );
  }, [agencies, searchQuery]);

  const handleFindClosest = () => {
    if (!userLoc) {
      Alert.alert('Info', 'Position non disponible.');
      return;
    }
    if (agencies.length === 0) {
      Alert.alert('Info', 'Aucune agence enregistrée.');
      return;
    }

    let closestAgency = null;
    let minDistance = Infinity;

    agencies.forEach(agency => {
      const coords = agency.location?.coordinates;
      const lat = coords ? Number(coords[1]) : Number(agency.latitude);
      const lon = coords ? Number(coords[0]) : Number(agency.longitude);
      
      if (!isNaN(lat) && !isNaN(lon)) {
        const dist = calculateDistance(userLoc.lat, userLoc.lon, lat, lon);
        if (dist < minDistance) {
          minDistance = dist;
          closestAgency = { ...agency, lat, lon, distance: dist };
        }
      }
    });

    if (closestAgency) {
      if (mapRef.current) {
        mapRef.current.animateToRegion({
          latitude: closestAgency.lat,
          longitude: closestAgency.lon,
          latitudeDelta: 0.05,
          longitudeDelta: 0.05,
        }, 1000);
      }
      Alert.alert('Agence la plus proche', `${closestAgency.name}\nÀ ${closestAgency.distance.toFixed(1)} km de vous.`);
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0056b3" />
        <Text style={styles.loadingText}>Chargement des agences...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <MapView ref={mapRef} style={styles.map} region={region} showsUserLocation={true}>
        {filteredAgencies.map((agency) => {
          const coords = agency.location?.coordinates;
          const lat = coords ? Number(coords[1]) : Number(agency.latitude);
          const lon = coords ? Number(coords[0]) : Number(agency.longitude);

          if (isNaN(lat) || isNaN(lon) || lat === 0 || lon === 0) return null;

          return (
            <Marker
              key={agency.id}
              coordinate={{ latitude: lat, longitude: lon }}
              onPress={() => handleSelectAgency(agency)}
            >
              <View style={styles.markerAgency}>
                <Ionicons name="business" size={20} color="#fff" />
              </View>
            </Marker>
          );
        })}
      </MapView>

      {/* BARRE DE RECHERCHE PAR VILLE / RUE */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#666" />
        <TextInput
          style={styles.searchInput}
          placeholder="Rechercher une ville ou rue"
          value={searchQuery}
          onChangeText={setSearchQuery}
          onSubmitEditing={handleSearch} // <-- Cherche quand on appuie sur Entrée
          returnKeyType="search"
        />
        {isSearching ? (
          <ActivityIndicator size="small" color="#0056b3" />
        ) : (
          <TouchableOpacity onPress={handleSearch}>
            <Ionicons name="arrow-forward-circle" size={24} color="#0056b3" />
          </TouchableOpacity>
        )}
      </View>

      <TouchableOpacity style={styles.closestBtn} onPress={handleFindClosest}>
        <Ionicons name="locate" size={24} color="#fff" />
      </TouchableOpacity>

      {/* MODAL DÉTAILS AGENCE + VOITURES */}
      <Modal visible={!!selectedAgency} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            {selectedAgency && (
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text style={styles.modalTitle}>{selectedAgency.name}</Text>
                <Text style={styles.infoText}>{selectedAgency.address}</Text>
                
                {userLoc && selectedAgency.location && (
                  <View style={styles.distanceBadge}>
                    <Ionicons name="navigate" size={16} color="#fff" />
                    <Text style={styles.distanceText}>
                      À {calculateDistance(
                        userLoc.lat, userLoc.lon,
                        Number(selectedAgency.location.coordinates[1]), 
                        Number(selectedAgency.location.coordinates[0])
                      ).toFixed(1)} km de vous
                    </Text>
                  </View>
                )}

                <View style={styles.divider} />

                <Text style={styles.sectionTitle}>Voitures disponibles</Text>
                {selectedAgency.vehicles && selectedAgency.vehicles.length > 0 ? (
                  selectedAgency.vehicles.map((vehicle: any) => (
                    <View key={vehicle.id} style={styles.vehicleCard}>
                      <View style={{ flex: 1 }}>
                        <Text style={styles.vehicleName}>{vehicle.brand} {vehicle.model}</Text>
                        <Text style={styles.vehiclePrice}>{vehicle.daily_price} MAD / jour</Text>
                      </View>
                      <TouchableOpacity 
                        style={styles.reserveBtnSmall}
                        onPress={() => {
                          setSelectedAgency(null);
                          navigation.navigate('Reservation', { vehicle });
                        }}
                      >
                        <Text style={styles.reserveBtnTextSmall}>Réserver</Text>
                      </TouchableOpacity>
                    </View>
                  ))
                ) : (
                  <Text style={styles.emptyText}>Aucune voiture disponible pour le moment.</Text>
                )}
              </ScrollView>
            )}

            <TouchableOpacity style={styles.closeBtn} onPress={() => setSelectedAgency(null)}>
              <Text style={styles.closeBtnText}>Fermer</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  map: { width: '100%', height: '100%' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: '#fff' },
  loadingText: { marginTop: 15, color: '#666', fontSize: 16 },
  markerAgency: { backgroundColor: '#0056b3', padding: 10, borderRadius: 25, borderWidth: 3, borderColor: '#fff', elevation: 5 },
  searchContainer: {
    position: 'absolute',
    top: 50,
    left: 20,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 30,
    elevation: 5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.2, shadowRadius: 3,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 16 },
  closestBtn: {
    position: 'absolute',
    bottom: 30,
    right: 20,
    backgroundColor: '#0056b3',
    padding: 15,
    borderRadius: 50,
    elevation: 5,
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.3, shadowRadius: 4,
  },
  modalOverlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 25, minHeight: 300, maxHeight: '85%' },
  modalTitle: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  infoText: { fontSize: 16, color: '#666', marginTop: 5 },
  distanceBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#28a745', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 20, alignSelf: 'flex-start', marginTop: 10 },
  distanceText: { color: '#fff', fontWeight: 'bold', marginLeft: 6, fontSize: 14 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  vehicleCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9f9f9', padding: 15, borderRadius: 10, marginBottom: 10, borderWidth: 1, borderColor: '#eee' },
  vehicleName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  vehiclePrice: { fontSize: 14, color: '#0056b3', marginTop: 3, fontWeight: '600' },
  reserveBtnSmall: { backgroundColor: '#0056b3', paddingVertical: 10, paddingHorizontal: 15, borderRadius: 8 },
  reserveBtnTextSmall: { color: '#fff', fontWeight: 'bold', fontSize: 14 },
  emptyText: { color: '#999', fontStyle: 'italic' },
  closeBtn: { backgroundColor: '#eee', padding: 15, borderRadius: 12, alignItems: 'center', marginTop: 15 },
  closeBtnText: { color: '#444', fontWeight: 'bold', fontSize: 16 },
});