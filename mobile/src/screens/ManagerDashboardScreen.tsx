import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { apiFetch } from '../api/client';

export default function ManagerDashboardScreen({ navigation }: any) {
  const [stats, setStats] = useState({
    totalVehicles: 0,
    pendingReservations: 0,
    confirmedReservations: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
    const unsubscribe = navigation.addListener('focus', () => fetchStats());
    return unsubscribe;
  }, [navigation]);

  const fetchStats = async () => {
    setLoading(true);
    try {
      const vehicles = await apiFetch('/vehicles/manager');
      const reservations = await apiFetch('/reservations/manager');

      setStats({
        totalVehicles: vehicles.length || 0,
        pendingReservations: reservations.filter((r: any) => r.status === 'PENDING').length,
        confirmedReservations: reservations.filter((r: any) => r.status === 'CONFIRMED').length,
      });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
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
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Mon Agence</Text>
      <Text style={styles.subtitle}>Tableau de bord</Text>

      {/* Cartes de statistiques */}
      <View style={styles.statsRow}>
        <View style={[styles.statCard, { borderLeftColor: '#0056b3' }]}>
          <Ionicons name="car" size={28} color="#0056b3" />
          <Text style={styles.statNumber}>{stats.totalVehicles}</Text>
          <Text style={styles.statLabel}>Voitures</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#f0ad4e' }]}>
          <Ionicons name="time" size={28} color="#f0ad4e" />
          <Text style={styles.statNumber}>{stats.pendingReservations}</Text>
          <Text style={styles.statLabel}>En attente</Text>
        </View>
        <View style={[styles.statCard, { borderLeftColor: '#28a745' }]}>
          <Ionicons name="checkmark-circle" size={28} color="#28a745" />
          <Text style={styles.statNumber}>{stats.confirmedReservations}</Text>
          <Text style={styles.statLabel}>Confirmées</Text>
        </View>
      </View>

      {/* Actions rapides */}
      <Text style={styles.sectionTitle}>Actions rapides</Text>
      
      {/* ✅ NOUVEAU BOUTON : Suivre mes voitures (Historique) */}
     <TouchableOpacity 
  style={[styles.actionBtn, { backgroundColor: '#17a2b8' }]} 
  onPress={() => navigation.navigate('AgencyTrackingScreen')} // <-- C'EST ICI
>
  <Ionicons name="navigate" size={24} color="#fff" />
  <Text style={styles.actionText}>Suivre mes voitures (Temps Réel)</Text>
</TouchableOpacity>

      <TouchableOpacity 
        style={styles.actionBtn} 
        onPress={() => navigation.navigate('Mes Voitures')}
      >
        <Ionicons name="add-circle" size={24} color="#fff" />
        <Text style={styles.actionText}>Gérer mes voitures</Text>
      </TouchableOpacity>

      <TouchableOpacity 
        style={[styles.actionBtn, { backgroundColor: '#f0ad4e' }]} 
        onPress={() => navigation.navigate('Réservations')}
      >
        <Ionicons name="receipt" size={24} color="#fff" />
        <Text style={styles.actionText}>Voir les réservations</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f9', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  title: { fontSize: 28, fontWeight: 'bold', color: '#333' },
  subtitle: { fontSize: 14, color: '#666', marginBottom: 20 },

  statsRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 30 },
  statCard: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 15,
    borderRadius: 12,
    marginHorizontal: 5,
    alignItems: 'center',
    borderLeftWidth: 5,
    elevation: 3,
  },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: '#333', marginTop: 5 },
  statLabel: { fontSize: 12, color: '#666', marginTop: 2 },

  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 15 },
  actionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#0056b3',
    padding: 18,
    borderRadius: 12,
    marginBottom: 15,
    elevation: 3,
  },
  actionText: { color: '#fff', fontWeight: 'bold', fontSize: 16, marginLeft: 15 },
});