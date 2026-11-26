import React, { useEffect, useState } from 'react';
import { 
  View, Text, StyleSheet, FlatList, ActivityIndicator, TouchableOpacity, Alert 
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

type TabType = 'upcoming' | 'ongoing' | 'past' | 'cancelled';

export default function HistoryScreen({ navigation }: any) {
  const [reservations, setReservations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabType>('upcoming');
  const [currentTime, setCurrentTime] = useState(new Date());

  useEffect(() => {
    const interval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    fetchReservations();
    const unsubscribe = navigation.addListener('focus', () => {
      fetchReservations();
    });
    return unsubscribe;
  }, [navigation]);

  const fetchReservations = async () => {
    setLoading(true);
    try {
      const data = await apiFetch('/reservations');
      setReservations(data);
    } catch (error) {
      console.error(error);
      Alert.alert('Erreur', 'Impossible de charger les réservations.');
    } finally {
      setLoading(false);
    }
  };

  const handlePay = async (reservationId: string) => {
    try {
      await apiFetch(`/reservations/${reservationId}/pay`, { method: 'PATCH' });
      Alert.alert('Succès', 'Votre réservation est confirmée !');
      fetchReservations();
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  // ✅ DÉMARRER LE SUIVI
  const handleStart = async (item: any) => {
    try {
      await apiFetch(`/reservations/${item.id}/start`, { method: 'PATCH' });
      fetchReservations();
      navigation.navigate('TrackingScreen', { reservation: { ...item, status: 'ONGOING' } });
    } catch (error: any) {
      Alert.alert('Erreur', error.message);
    }
  };

  // ✅ ARRÊTER LE SUIVI
  const handleStop = async (item: any) => {
    Alert.alert(
      "Arrêter le suivi",
      "Voulez-vous arrêter de partager votre position ?",
      [
        { text: "Annuler", style: "cancel" },
        {
          text: "Oui, arrêter",
          style: "destructive",
          onPress: async () => {
            try {
              await apiFetch(`/reservations/${item.id}/stop`, { method: 'PATCH' });
              fetchReservations(); // Rafraîchit la liste pour repasser en CONFIRMED
            } catch (error: any) {
              Alert.alert('Erreur', error.message);
            }
          }
        }
      ]
    );
  };

  const getTimeRemaining = (deadline: string) => {
    if (!deadline) return null;
    const now = currentTime.getTime();
    const end = new Date(deadline).getTime();
    const diff = end - now;
    if (diff <= 0) return 'Expiré';
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    return `${minutes}m ${seconds}s`;
  };

  const formatDate = (dateString: string) => {
    const d = new Date(dateString);
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  // ✅ CORRECTION : Filtre mis à jour pour prendre en compte le statut ONGOING
  const filteredReservations = reservations.filter((r) => {
    const now = new Date();
    const start = new Date(r.start_date);
    const end = new Date(r.end_date);

    if (r.status === 'CANCELLED') return activeTab === 'cancelled';
    if (r.status === 'COMPLETED') return activeTab === 'past';
    
    // Si le statut est ONGOING, on le met dans "En cours" peu importe les dates
    if (r.status === 'ONGOING') return activeTab === 'ongoing';

    // Si le statut est CONFIRMED (payé) mais les dates sont en cours
    if (r.status === 'CONFIRMED' && start <= now && end >= now) return activeTab === 'ongoing';
    
    if (start > now) return activeTab === 'upcoming';
    return activeTab === 'past';
  });

  const getStatusInfo = (reservation: any) => {
    if (reservation.status === 'CANCELLED') return { color: '#dc3545', text: 'Annulée' };
    if (reservation.status === 'COMPLETED') return { color: '#0056b3', text: 'Terminée' };
    if (reservation.status === 'ONGOING') return { color: '#0056b3', text: 'Suivi actif' }; // ✅
    if (reservation.payment_status === 'PAID') return { color: '#28a745', text: 'Payée' };
    return { color: '#f0ad4e', text: 'En attente' };
  };

  if (loading) return <View style={styles.center}><ActivityIndicator size="large" color="#0056b3" /></View>;

  return (
    <View style={styles.container}>
      <View style={styles.tabsContainer}>
        {['upcoming', 'ongoing', 'past', 'cancelled'].map((tab) => (
          <TouchableOpacity key={tab} style={[styles.tab, activeTab === tab && styles.tabActive]} onPress={() => setActiveTab(tab as TabType)}>
            <Text style={[styles.tabText, activeTab === tab && styles.tabTextActive]}>
              {tab === 'upcoming' ? 'À venir' : tab === 'ongoing' ? 'En cours' : tab === 'past' ? 'Terminées' : 'Annulées'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filteredReservations}
        keyExtractor={(item) => item.id.toString()}
        renderItem={({ item }) => {
          const statusInfo = getStatusInfo(item);
          const timeLeft = getTimeRemaining(item.payment_deadline);
          const isPending = item.status === 'PENDING' && item.payment_status === 'UNPAID';

          return (
            <View style={styles.card}>
              <View style={styles.headerRow}>
                <Text style={styles.cardTitle}>{item.vehicle_brand || 'Véhicule'} {item.vehicle_model || ''}</Text>
                <View style={[styles.statusBadge, { backgroundColor: statusInfo.color }]}>
                  <Text style={styles.statusText}>{statusInfo.text}</Text>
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

              {isPending && (
                <View style={styles.payBlock}>
                  <View style={styles.timerRow}>
                    <Ionicons name="time" size={16} color="#f0ad4e" />
                    <Text style={styles.timerText}>{timeLeft === 'Expiré' ? 'Délai expiré' : `Temps restant : ${timeLeft}`}</Text>
                  </View>
                  {timeLeft !== 'Expiré' && (
                    <TouchableOpacity style={styles.payBtn} onPress={() => handlePay(item.id)}>
                      <Text style={styles.payBtnText}>Payer maintenant</Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}

              {/* ✅ BOUTON DÉMARRER (si Confirmé et Payé) */}
              {item.status === 'CONFIRMED' && item.payment_status === 'PAID' && (
                <TouchableOpacity style={[styles.payBtn, { backgroundColor: '#0056b3', marginTop: 10 }]} onPress={() => handleStart(item)}>
                  <Ionicons name="play" size={16} color="#fff" />
                  <Text style={styles.payBtnText}>Démarrer GPS</Text>
                </TouchableOpacity>
              )}

              {/* ✅ BOUTONS SUIVRE & ARRÊTER (si suivi actif) */}
              {item.status === 'ONGOING' && (
                <View style={{ marginTop: 10, gap: 8 }}>
                  <TouchableOpacity style={[styles.payBtn, { backgroundColor: '#28a745' }]} onPress={() => navigation.navigate('TrackingScreen', { reservation: item })}>
                    <Ionicons name="navigate" size={16} color="#fff" />
                    <Text style={styles.payBtnText}>Suivre ma voiture</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity style={[styles.payBtn, { backgroundColor: '#dc3545' }]} onPress={() => handleStop(item)}>
                    <Ionicons name="stop-circle" size={16} color="#fff" />
                    <Text style={styles.payBtnText}>Arrêter le suivi</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.center}>
            <Ionicons name="car-outline" size={60} color="#ccc" />
            <Text style={styles.emptyText}>Aucune réservation dans cette catégorie.</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50 },
  emptyText: { fontSize: 16, color: '#999', marginTop: 10 },
  tabsContainer: { flexDirection: 'row', backgroundColor: '#fff', paddingHorizontal: 5, paddingTop: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  tab: { flex: 1, paddingVertical: 10, alignItems: 'center', borderBottomWidth: 3, borderBottomColor: 'transparent' },
  tabActive: { borderBottomColor: '#0056b3' },
  tabText: { fontSize: 13, fontWeight: '600', color: '#999' },
  tabTextActive: { color: '#0056b3' },
  card: { backgroundColor: '#fff', padding: 15, marginHorizontal: 15, marginTop: 15, borderRadius: 12, elevation: 2 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  cardTitle: { fontSize: 16, fontWeight: 'bold', color: '#333', flex: 1 },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 4, borderRadius: 12, marginLeft: 10 },
  statusText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  infoRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  infoText: { fontSize: 14, color: '#555', marginLeft: 8 },
  payBlock: { marginTop: 15, paddingTop: 10, borderTopWidth: 1, borderTopColor: '#eee' },
  timerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 10 },
  timerText: { color: '#f0ad4e', fontWeight: 'bold', marginLeft: 5 },
  payBtn: { backgroundColor: '#28a745', paddingVertical: 10, borderRadius: 8, alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 5 },
  payBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15, marginLeft: 5 },
});