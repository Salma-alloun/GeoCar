import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

export default function ManagerReservationsScreen({ navigation }: any) {
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReservations();
    const unsubscribe = navigation.addListener('focus', () => fetchReservations());
    return unsubscribe;
  }, [navigation]);

  const fetchReservations = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/reservations/manager');
      setReservations(data);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await apiFetch(`/reservations/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      Alert.alert('Succès', `Réservation ${status === 'CONFIRMED' ? 'confirmée' : 'annulée'}.`);
      fetchReservations();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading) {
    return <View style={styles.center}><ActivityIndicator size="large" color="#0056b3" /></View>;
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={reservations}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => (
          <View style={styles.card}>
            <View style={styles.headerRow}>
              <Text style={styles.cardTitle}>
                {item.vehicle_brand} {item.vehicle_model}
              </Text>
              <View style={[styles.statusBadge, { 
                backgroundColor: item.status === 'CONFIRMED' ? '#28a745' : 
                                 item.status === 'CANCELLED' ? '#dc3545' : '#f0ad4e' 
              }]}>
                <Text style={styles.statusText}>{item.status}</Text>
              </View>
            </View>

            <View style={styles.infoRow}>
              <Ionicons name="person" size={16} color="#666" />
              <Text style={styles.infoText}>Client : {item.user_id}</Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="calendar" size={16} color="#666" />
              <Text style={styles.infoText}>
                Du {formatDate(item.start_date)} au {formatDate(item.end_date)}
              </Text>
            </View>
            <View style={styles.infoRow}>
              <Ionicons name="cash" size={16} color="#666" />
              <Text style={styles.infoText}>Total : {item.total_price} MAD</Text>
            </View>

            {/* Boutons d'action si la réservation est en attente */}
            {item.status === 'PENDING' && (
              <View style={styles.actionRow}>
                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: '#28a745' }]}
                  onPress={() => handleUpdateStatus(item.id, 'CONFIRMED')}
                >
                  <Ionicons name="checkmark" size={18} color="#fff" />
                  <Text style={styles.actionBtnText}>Confirmer</Text>
                </TouchableOpacity>
                <TouchableOpacity 
                  style={[styles.actionBtn, { backgroundColor: '#dc3545' }]}
                  onPress={() => handleUpdateStatus(item.id, 'CANCELLED')}
                >
                  <Ionicons name="close" size={18} color="#fff" />
                  <Text style={styles.actionBtnText}>Annuler</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
        ListEmptyComponent={<Text style={styles.emptyText}>Aucune réservation pour le moment.</Text>}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 15 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  card: { backgroundColor: '#fff', padding: 15, borderRadius: 12, marginBottom: 15, elevation: 3 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  infoText: { fontSize: 14, color: '#555', marginLeft: 8 },
  actionRow: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 15 },
  actionBtn: { flex: 1, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', padding: 10, borderRadius: 8, marginHorizontal: 5 },
  actionBtnText: { color: '#fff', fontWeight: 'bold', marginLeft: 5 },
  emptyText: { textAlign: 'center', color: '#999', marginTop: 50 },
});