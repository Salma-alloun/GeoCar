import React, { useEffect, useState } from 'react';
import { 
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, 
  TextInput, Alert, ScrollView 
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

type LocationMode = 'agency' | 'custom';

export default function ManagerVehiclesScreen({ navigation }: any) {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false); // <-- Contrôle l'affichage du formulaire

  // Formulaire
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [registration, setRegistration] = useState('');
  const [dailyPrice, setDailyPrice] = useState('');
  
  // Position
  const [locationMode, setLocationMode] = useState<LocationMode>('agency');
  const [agencyLocation, setAgencyLocation] = useState<{lat: number, lon: number} | null>(null);
  const [customLocation, setCustomLocation] = useState<{lat: number, lon: number} | null>(null);

  const [region, setRegion] = useState({
    latitude: 33.5731,
    longitude: -7.5898,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  });

  useEffect(() => {
    fetchVehicles();
    fetchAgencyLocation();
  }, []);

  const fetchVehicles = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/vehicles/manager');
      setVehicles(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const fetchAgencyLocation = async () => {
    try {
      const data = await apiFetch('/agencies/me');
      if (data.location && data.location.coordinates) {
        setAgencyLocation({
          lat: data.location.coordinates[1],
          lon: data.location.coordinates[0],
        });
      }
    } catch (error) {
      console.error("Impossible de charger la position de l'agence", error);
    }
  };

  const handleAddVehicle = async () => {
    if (!brand || !model || !registration || !dailyPrice) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs.');
      return;
    }

    let finalLocation = null;
    if (locationMode === 'agency' && agencyLocation) {
      finalLocation = agencyLocation;
    } else if (locationMode === 'custom' && customLocation) {
      finalLocation = customLocation;
    }

    if (!finalLocation) {
      Alert.alert('Erreur', 'Veuillez sélectionner une position.');
      return;
    }

    try {
      await apiFetch('/vehicles/manager', {
        method: 'POST',
        body: JSON.stringify({
          brand,
          model,
          registration_number: registration,
          daily_price: parseFloat(dailyPrice),
          location: {
            type: 'Point',
            coordinates: [finalLocation.lon, finalLocation.lat],
          },
        }),
      });

      Alert.alert('Succès', 'Voiture ajoutée avec succès !');
      setShowForm(false);
      setBrand(''); setModel(''); setRegistration(''); setDailyPrice('');
      setLocationMode('agency');
      setCustomLocation(null);
      fetchVehicles();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  // --- AFFICHAGE DU FORMULAIRE (PLEIN ÉCRAN) ---
  if (showForm) {
    return (
      <ScrollView style={styles.formContainer} showsVerticalScrollIndicator={false}>
        <TouchableOpacity style={styles.backBtn} onPress={() => setShowForm(false)}>
          <Ionicons name="arrow-back" size={24} color="#0056b3" />
          <Text style={styles.backText}>Retour</Text>
        </TouchableOpacity>

        <Text style={styles.modalTitle}>Ajouter une voiture</Text>

        <Text style={styles.label}>Marque</Text>
        <TextInput style={styles.input} value={brand} onChangeText={setBrand} placeholder="Ex: Dacia" />

        <Text style={styles.label}>Modèle</Text>
        <TextInput style={styles.input} value={model} onChangeText={setModel} placeholder="Ex: Logan" />

        <Text style={styles.label}>Plaque d'immatriculation</Text>
        <TextInput style={styles.input} value={registration} onChangeText={setRegistration} placeholder="Ex: 12345-A-1" />

        <Text style={styles.label}>Prix par jour (MAD)</Text>
        <TextInput style={styles.input} value={dailyPrice} onChangeText={setDailyPrice} keyboardType="numeric" placeholder="Ex: 250" />

        <View style={styles.divider} />

        <Text style={styles.sectionTitle}>Localisation de la voiture</Text>

        <TouchableOpacity 
          style={[styles.optionBtn, locationMode === 'agency' && styles.optionBtnActive]} 
          onPress={() => setLocationMode('agency')}
        >
          <Ionicons 
            name={locationMode === 'agency' ? 'radio-button-on' : 'radio-button-off'} 
            size={20} 
            color={locationMode === 'agency' ? '#0056b3' : '#999'} 
          />
          <Text style={[styles.optionText, locationMode === 'agency' && styles.optionTextActive]}>
            Utiliser la position de mon agence
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.optionBtn, locationMode === 'custom' && styles.optionBtnActive]} 
          onPress={() => setLocationMode('custom')}
        >
          <Ionicons 
            name={locationMode === 'custom' ? 'radio-button-on' : 'radio-button-off'} 
            size={20} 
            color={locationMode === 'custom' ? '#0056b3' : '#999'} 
          />
          <Text style={[styles.optionText, locationMode === 'custom' && styles.optionTextActive]}>
            Choisir sur la carte
          </Text>
        </TouchableOpacity>

        {/* CARTE (maintenant directement dans le ScrollView, sans Modal) */}
        {locationMode === 'custom' && (
          <>
            <View style={styles.mapContainer}>
              <MapView
                style={styles.miniMap}
                initialRegion={region}
                onPress={(e) => setCustomLocation({
                  lat: e.nativeEvent.coordinate.latitude,
                  lon: e.nativeEvent.coordinate.longitude,
                })}
              >
                {customLocation && (
                  <Marker coordinate={{ latitude: customLocation.lat, longitude: customLocation.lon }} />
                )}
              </MapView>
            </View>
            {customLocation && (
              <Text style={styles.coordsText}>
                📍 Position choisie : {customLocation.lat.toFixed(4)}, {customLocation.lon.toFixed(4)}
              </Text>
            )}
          </>
        )}

        {locationMode === 'agency' && agencyLocation && (
          <Text style={styles.infoText}>
            📍 La voiture sera placée à l'agence ({agencyLocation.lat.toFixed(4)}, {agencyLocation.lon.toFixed(4)})
          </Text>
        )}

        <TouchableOpacity style={styles.submitBtn} onPress={handleAddVehicle}>
          <Text style={styles.submitBtnText}>Ajouter la voiture</Text>
        </TouchableOpacity>

        <View style={{ height: 40 }} />
      </ScrollView>
    );
  }

  // --- AFFICHAGE DE LA LISTE ---
  return (
    <View style={styles.container}>
      {loading ? (
        <View style={styles.center}><ActivityIndicator size="large" color="#0056b3" /></View>
      ) : (
        <FlatList
          data={vehicles}
          keyExtractor={(item) => item.id.toString()}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text style={styles.carTitle}>{item.brand} {item.model}</Text>
                  <Text style={styles.carInfo}>Plaque : {item.registration_number}</Text>
                  <Text style={styles.carPrice}>{item.daily_price} MAD / jour</Text>
                </View>
                <View style={[styles.statusBadge, { backgroundColor: item.status === 'AVAILABLE' ? '#28a745' : '#dc3545' }]}>
                  <Text style={styles.statusText}>{item.status}</Text>
                </View>
              </View>
            </View>
          )}
          ListEmptyComponent={<Text style={styles.emptyText}>Aucune voiture dans votre flotte.</Text>}
        />
      )}

      <TouchableOpacity style={styles.fab} onPress={() => setShowForm(true)}>
        <Ionicons name="add" size={30} color="#fff" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 15 },
  formContainer: { flex: 1, backgroundColor: '#f5f5f5', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15, elevation: 3 },
  carTitle: { fontSize: 18, fontWeight: 'bold', color: '#333' },
  carInfo: { fontSize: 14, color: '#666', marginTop: 5 },
  carPrice: { fontSize: 16, color: '#0056b3', fontWeight: 'bold', marginTop: 5 },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12, alignSelf: 'flex-start' },
  statusText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 50 },

  fab: { position: 'absolute', bottom: 30, right: 20, backgroundColor: '#0056b3', width: 60, height: 60, borderRadius: 30, justifyContent: 'center', alignItems: 'center', elevation: 5 },
  
  backBtn: { flexDirection: 'row', alignItems: 'center', marginBottom: 20 },
  backText: { color: '#0056b3', fontWeight: 'bold', fontSize: 16, marginLeft: 5 },
  modalTitle: { fontSize: 22, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 5, marginTop: 10 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#ddd', padding: 15, borderRadius: 8 },
  divider: { height: 1, backgroundColor: '#eee', marginVertical: 20 },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 10 },

  optionBtn: { flexDirection: 'row', alignItems: 'center', padding: 15, borderRadius: 8, borderWidth: 1, borderColor: '#ddd', marginBottom: 10, backgroundColor: '#fff' },
  optionBtnActive: { borderColor: '#0056b3', backgroundColor: '#e8f4fd' },
  optionText: { fontSize: 14, color: '#666', marginLeft: 10 },
  optionTextActive: { color: '#0056b3', fontWeight: 'bold' },

  mapContainer: { height: 200, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#ddd', marginTop: 5 },
  miniMap: { flex: 1 },
  coordsText: { fontSize: 13, color: '#0056b3', fontWeight: 'bold', textAlign: 'center', marginTop: 10, marginBottom: 10 },
  infoText: { fontSize: 13, color: '#28a745', fontWeight: 'bold', textAlign: 'center', marginTop: 10, marginBottom: 10 },

  submitBtn: { backgroundColor: '#28a745', padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 20 },
  submitBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});