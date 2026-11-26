import React, { useState } from 'react';
import { 
  View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Platform 
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker'; // <-- Import
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

export default function ReservationScreen({ route, navigation }: any) {
  const vehicle = route?.params?.vehicle;
  
  // Dates par défaut : Aujourd'hui et Demain
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(tomorrow);
  
  // États pour afficher/masquer les calendriers
  const [showStartPicker, setShowStartPicker] = useState(false);
  const [showEndPicker, setShowEndPicker] = useState(false);
  const [loading, setLoading] = useState(false);

  if (!vehicle) {
    return (
      <View style={styles.center}>
        <Text style={styles.errorText}>Erreur : Véhicule introuvable.</Text>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Text style={styles.backBtnText}>Retour à la carte</Text>
        </TouchableOpacity>
      </View>
    );
  }

  // Calcul du nombre de jours et du prix estimé
  const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  const totalPrice = diffDays * parseFloat(vehicle.daily_price);

  // Gestion du changement de date
  const onStartDateChange = (event: any, selectedDate?: Date) => {
    setShowStartPicker(Platform.OS === 'ios'); // Sur iOS, on garde le picker ouvert
    if (selectedDate) {
      setStartDate(selectedDate);
      // Si la date de fin devient antérieure, on la repousse
      if (endDate <= selectedDate) {
        const newEndDate = new Date(selectedDate);
        newEndDate.setDate(newEndDate.getDate() + 1);
        setEndDate(newEndDate);
      }
    }
  };

  const onEndDateChange = (event: any, selectedDate?: Date) => {
    setShowEndPicker(Platform.OS === 'ios');
    if (selectedDate) {
      setEndDate(selectedDate);
    }
  };

  const handleReserve = async () => {
  if (endDate <= startDate) {
    Alert.alert('Erreur', 'La date de fin doit être après la date de début.');
    return;
  }

  setLoading(true);
  try {
    const startISO = startDate.toISOString();
    const endISO = endDate.toISOString();

    const response = await apiFetch('/reservations', {
      method: 'POST',
      body: JSON.stringify({
        vehicle_id: vehicle.id,
        start_date: startISO,
        end_date: endISO,
      }),
    });

    // La réservation est créée, on affiche l'écran de paiement
    Alert.alert(
      'Réservation enregistrée ✅',
      `Vous avez 15 minutes pour payer.\nTotal : ${totalPrice} MAD.`,
      [
        { 
          text: 'Payer maintenant', 
          onPress: () => handlePayment(response.id) 
        },
        { text: 'Plus tard', style: 'cancel', onPress: () => navigation.goBack() }
      ]
    );
  } catch (error: any) {
    Alert.alert('Erreur', error.message);
  } finally {
    setLoading(false);
  }
};

// Fonction pour simuler le paiement
const handlePayment = async (reservationId: string) => {
  try {
    setLoading(true);
    await apiFetch(`/reservations/${reservationId}/pay`, { method: 'PATCH' });
    Alert.alert(
      'Paiement réussi 🎉',
      'Votre réservation est confirmée !',
      [{ text: 'OK', onPress: () => navigation.goBack() }]
    );
  } catch (error: any) {
    Alert.alert('Erreur', error.message);
  } finally {
    setLoading(false);
  }
};

  // Formatage de la date pour l'affichage (ex: 20 Nov 2026)
  const formatDate = (date: Date) => {
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <View style={styles.container}>
      {/* En-tête : Infos de la voiture */}
      <View style={styles.headerCard}>
        <Text style={styles.carTitle}>{vehicle.brand} {vehicle.model}</Text>
        <View style={styles.priceRow}>
          <Ionicons name="pricetag" size={20} color="#0056b3" />
          <Text style={styles.price}>{vehicle.daily_price} MAD / jour</Text>
        </View>
        <Text style={styles.agency}>Agence : {vehicle.agency_name}</Text>
      </View>

      <Text style={styles.sectionTitle}>Période de location</Text>

      {/* Sélecteur Date de début */}
      <Text style={styles.label}>Date de début</Text>
      <TouchableOpacity style={styles.dateInput} onPress={() => setShowStartPicker(true)}>
        <Ionicons name="calendar" size={20} color="#0056b3" />
        <Text style={styles.dateText}>{formatDate(startDate)}</Text>
      </TouchableOpacity>
      {showStartPicker && (
        <DateTimePicker
          value={startDate}
          mode="date"
          display="default"
          minimumDate={new Date()} // Empêche de choisir une date passée
          onChange={onStartDateChange}
        />
      )}

      {/* Sélecteur Date de fin */}
      <Text style={styles.label}>Date de fin</Text>
      <TouchableOpacity style={styles.dateInput} onPress={() => setShowEndPicker(true)}>
        <Ionicons name="calendar" size={20} color="#0056b3" />
        <Text style={styles.dateText}>{formatDate(endDate)}</Text>
      </TouchableOpacity>
      {showEndPicker && (
        <DateTimePicker
          value={endDate}
          mode="date"
          display="default"
          minimumDate={startDate} // Empêche de choisir une date avant le début
          onChange={onEndDateChange}
        />
      )}

      {/* Récapitulatif du prix */}
      <View style={styles.summaryCard}>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Durée :</Text>
          <Text style={styles.summaryValue}>{diffDays} jour(s)</Text>
        </View>
        <View style={styles.summaryRow}>
          <Text style={styles.summaryLabel}>Prix total estimé :</Text>
          <Text style={styles.summaryPrice}>{totalPrice.toFixed(2)} MAD</Text>
        </View>
      </View>

      <TouchableOpacity style={styles.button} onPress={handleReserve} disabled={loading}>
        {loading ? (
          <ActivityIndicator color="#fff" />
        ) : (
          <Text style={styles.buttonText}>Confirmer la réservation</Text>
        )}
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorText: { fontSize: 18, color: 'red', marginBottom: 20 },
  backBtn: { backgroundColor: '#0056b3', padding: 10, borderRadius: 8 },
  backBtnText: { color: '#fff', fontWeight: 'bold' },
  
  headerCard: {
    backgroundColor: '#fff',
    padding: 20,
    borderRadius: 12,
    marginBottom: 30,
    elevation: 3,
    borderLeftWidth: 5,
    borderLeftColor: '#0056b3',
  },
  carTitle: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  priceRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10 },
  price: { fontSize: 18, color: '#0056b3', fontWeight: 'bold', marginLeft: 5 },
  agency: { fontSize: 14, color: '#666', marginTop: 10 },
  
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  label: { fontSize: 14, fontWeight: '600', color: '#444', marginBottom: 5, marginTop: 10 },
  
  // Style des champs de date
  dateInput: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ddd',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  dateText: { fontSize: 16, marginLeft: 10, color: '#333', fontWeight: '500' },

  // Récapitulatif
  summaryCard: {
    backgroundColor: '#e8f4fd',
    padding: 15,
    borderRadius: 10,
    marginTop: 10,
    marginBottom: 20,
  },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginVertical: 4 },
  summaryLabel: { fontSize: 15, color: '#555' },
  summaryValue: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  summaryPrice: { fontSize: 18, fontWeight: 'bold', color: '#0056b3' },

  button: {
    backgroundColor: '#28a745',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 10,
    elevation: 3,
  },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
});