import React, { useEffect, useState } from 'react';
import { 
  View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, ScrollView, ActivityIndicator 
} from 'react-native';
import MapView, { Marker } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

export default function AdminDashboardScreen() {
  const [stats, setStats] = useState({ agencies: 0, vehicles: 0, reservations: 0 });
  const [loading, setLoading] = useState(true);
  
  // Champs Agence
  const [name, setName] = useState('');
  const [agencyPhone, setAgencyPhone] = useState('');
  const [agencyEmail, setAgencyEmail] = useState('');

  // Position GPS via la carte
  const [locationCoords, setLocationCoords] = useState<{lat: number, lon: number} | null>(null);

  // Champs Manager
  const [managerName, setManagerName] = useState('');
  const [managerEmail, setManagerEmail] = useState('');
  const [managerPassword, setManagerPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  // Région de la mini-carte (centrée sur le Maroc)
  const [region, setRegion] = useState({
    latitude: 31.7917,
    longitude: -7.0926,
    latitudeDelta: 5,
    longitudeDelta: 5,
  });

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const data = await apiFetch('/admin/stats');
      setStats(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAgency = async () => {
    if (!name || !managerName || !managerEmail || !managerPassword) {
      Alert.alert('Erreur', 'Veuillez remplir les champs obligatoires');
      return;
    }
    if (!locationCoords) {
      Alert.alert('Erreur', 'Veuillez placer un marqueur sur la carte pour définir la position de l\'agence.');
      return;
    }

    setLoading(true);
    
    try {
      await apiFetch('/agencies', {
        method: 'POST',
        body: JSON.stringify({
          name: name,
          address: "Maroc", // Valeur par défaut
          phone: agencyPhone,
          email: agencyEmail,
          location: {
            type: 'Point',
            coordinates: [locationCoords.lon, locationCoords.lat]
          },
          manager_full_name: managerName,
          manager_email: managerEmail,
          manager_password: managerPassword,
        }),
      });
      Alert.alert('Succès', 'Agence et Manager créés avec succès !');
      
      // Réinitialiser
      setName(''); setAgencyPhone(''); setAgencyEmail('');
      setManagerName(''); setManagerEmail(''); setManagerPassword(''); setLocationCoords(null);
      fetchStats(); 
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      
      {/* STATS */}
      <View style={styles.statsRow}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.agencies}</Text>
          <Text style={styles.statLabel}>Agences</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.vehicles}</Text>
          <Text style={styles.statLabel}>Voitures</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.reservations}</Text>
          <Text style={styles.statLabel}>Réservations</Text>
        </View>
      </View>

      {/* FORMULAIRE */}
      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Créer une Agence</Text>
        
        <Text style={styles.label}>Nom de l'agence *</Text>
        <TextInput style={styles.input} placeholder="Ex: GeoCar Centre" value={name} onChangeText={setName} />

        <Text style={styles.label}>Téléphone de l'agence</Text>
        <TextInput style={styles.input} placeholder="Ex: 0522000000" value={agencyPhone} onChangeText={setAgencyPhone} keyboardType="phone-pad" />

        <Text style={styles.label}>Email de l'agence</Text>
        <TextInput style={styles.input} placeholder="contact@agence.com" value={agencyEmail} onChangeText={setAgencyEmail} autoCapitalize="none" keyboardType="email-address" />
        
        <View style={styles.divider} />
        
        <Text style={styles.sectionTitle}>Position de l'agence</Text>
        <Text style={styles.subtitle}>Cliquez sur la carte pour placer le marqueur (limitée au Maroc).</Text>
        
        {/* MINI-CARTE INTERACTIVE */}
        <View style={styles.mapContainer}>
          <MapView 
            style={styles.miniMap}
            initialRegion={region}
            // Limite le zoom pour rester sur le Maroc
            minZoomLevel={5}
            maxZoomLevel={18}
            onPress={(e) => {
              setLocationCoords({
                lat: e.nativeEvent.coordinate.latitude,
                lon: e.nativeEvent.coordinate.longitude
              });
            }}
          >
            {locationCoords && (
              <Marker 
                coordinate={{ latitude: locationCoords.lat, longitude: locationCoords.lon }}
                pinColor="#0056b3"
              />
            )}
          </MapView>
        </View>
        {locationCoords && (
          <Text style={styles.coordsText}>
            📍 Position enregistrée : {locationCoords.lat.toFixed(4)}, {locationCoords.lon.toFixed(4)}
          </Text>
        )}

        <View style={styles.divider} />
        
        <Text style={styles.sectionTitle}>Compte du Gérant (Manager)</Text>
        
        <Text style={styles.label}>Nom complet *</Text>
        <TextInput style={styles.input} placeholder="Ex: Ahmed Benali" value={managerName} onChangeText={setManagerName} />

        <Text style={styles.label}>Email *</Text>
        <TextInput style={styles.input} placeholder="manager@geocar.com" value={managerEmail} onChangeText={setManagerEmail} autoCapitalize="none" keyboardType="email-address" />

        <Text style={styles.label}>Mot de passe *</Text>
        <View style={styles.passwordContainer}>
          <TextInput 
            style={styles.passwordInput} 
            placeholder="••••••••" 
            value={managerPassword} 
            onChangeText={setManagerPassword} 
            secureTextEntry={!showPassword}
          />
          <TouchableOpacity style={styles.eyeIcon} onPress={() => setShowPassword(!showPassword)}>
            <Ionicons name={showPassword ? 'eye-off' : 'eye'} size={22} color="#666" />
          </TouchableOpacity>
        </View>

        <TouchableOpacity style={styles.button} onPress={handleCreateAgency} disabled={loading}>
          {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Créer l'Agence</Text>}
        </TouchableOpacity>
      </View>
      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f9', padding: 20 },
  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 25 },
  statCard: { flex: 1, backgroundColor: '#fff', paddingVertical: 20, borderRadius: 12, marginHorizontal: 5, alignItems: 'center', elevation: 3 },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: '#0056b3' },
  statLabel: { fontSize: 12, color: '#666', marginTop: 5, fontWeight: '600' },
  
  formCard: { backgroundColor: '#fff', borderRadius: 12, padding: 20, elevation: 3 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  subtitle: { fontSize: 13, color: '#888', marginBottom: 10 },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 5, marginTop: 10 },
  input: { backgroundColor: '#f9f9f9', borderWidth: 1, borderColor: '#e0e0e0', padding: 15, borderRadius: 8, fontSize: 15 },
  
  mapContainer: { height: 200, borderRadius: 8, overflow: 'hidden', borderWidth: 1, borderColor: '#e0e0e0', marginBottom: 10 },
  miniMap: { width: '100%', height: '100%' },
  coordsText: { fontSize: 13, color: '#0056b3', fontWeight: 'bold', textAlign: 'center', marginBottom: 10 },

  divider: { height: 1, backgroundColor: '#eee', marginVertical: 20 },
  
  passwordContainer: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#f9f9f9', borderWidth: 1, borderColor: '#e0e0e0', borderRadius: 8 },
  passwordInput: { flex: 1, padding: 15, fontSize: 15 },
  eyeIcon: { padding: 15 },

  button: { backgroundColor: '#0056b3', paddingVertical: 16, borderRadius: 8, alignItems: 'center', marginTop: 25, elevation: 4 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});