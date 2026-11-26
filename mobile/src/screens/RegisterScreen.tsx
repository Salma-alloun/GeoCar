import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

export default function ReservationsScreen({ navigation }: any) {
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReservations();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchReservations(); // Recharge à chaque retour sur l'onglet
    });
    return unsubscribe;
  }, [navigation]);

  const fetchReservations = async () => {
    setLoading(true);
    try {
      // On récupère TOUTES les réservations et on filtre côté client
      // (Idéalement, on ferait un GET /reservations/me)
      const data = await apiFetch('/reservations');
      
      // ⚠️ Filtrage temporaire : on ne garde que les réservations de l'utilisateur 1
      // (Plus tard, le backend filtrera par l'ID du token)
      const myReservations = data.filter((r: any) => r.user_id === "1");
      
      setReservations(myReservations);
    } catch (error) {
      console.error(error);
      Alert.alert('Erreur', 'Impossible de charger les réservations.');
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleDateString('fr-FR');
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return '#28a745';
      case 'PENDING': return '#f0ad4e';
      case 'CANCELLED': return '#dc3545';
      case 'COMPLETED': return '#0056b3';
      default: return '#999';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'CONFIRMED': return 'Confirmée';
      case 'PENDING': return 'En attente';
      case 'CANCELLED': return 'Annulée';
      case 'COMPLETED': return 'Terminée';
      default: return status;
    }
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0056b3" />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={reservations}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.cardTitle}>Réservation #{item.id}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
                <Text style={styles.statusText}>{getStatusText(item.status)}</Text>
              </View>
            </View>
            
            <View style={styles.infoRow}>
              <Ionicons name="calendar" size={16} color="#666" />
              <Text style={styles.infoText}>Du {formatDate(item.start_date)} au {formatDate(item.end_date)}</Text>
            </View>
            
            <View style={styles.infoRow}>
              <Ionicons name="cash" size={16} color="#666" />
              <Text style={styles.infoText}>Total : {item.total_price} MAD</Text>
            </View>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="car-outline" size={60} color="#ccc" />
            <Text style={styles.emptyText}>Vous n'avez aucune réservation pour le moment.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 15 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50 },
  emptyText: { fontSize: 16, color: '#999', marginTop: 10 },
  
  card: {
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 2,
  },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  infoText: { fontSize: 14, color: '#555', marginLeft: 8 },
});