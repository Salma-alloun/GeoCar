import React, { useEffect, useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../api/client';
import { jwtDecode } from 'jwt-decode';

export default function ProfileScreen() {
  const { token, role, logout } = useAuth();
  const [userInfo, setUserInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchUserInfo();
  }, []);

  const fetchUserInfo = async () => {
    try {
      // 1. On décode le token pour récupérer l'email et l'id
      if (!token) return;
      const decoded: any = jwtDecode(token);
      
      // 2. On récupère les infos complètes depuis le backend
      // Note : on utilise l'email pour identifier l'utilisateur
      // Idéalement, on créerait une route GET /users/me
      // Pour l'instant, on utilise les infos du token
      
      setUserInfo({
        email: decoded.email,
        role: decoded.role,
        id: decoded.sub,
      });
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Déconnexion',
      'Voulez-vous vraiment vous déconnecter ?',
      [
        { text: 'Annuler', style: 'cancel' },
        { text: 'Oui', onPress: logout }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator size="large" color="#0056b3" />
      </View>
    );
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'CLIENT': return 'Client';
      case 'ADMIN': return 'Administrateur';
      case 'MANAGER': return 'Gérant d\'agence';
      case 'AGENT': return 'Agent d\'agence';
      default: return role;
    }
  };

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      
      {/* En-tête du profil */}
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Ionicons name="person" size={50} color="#0056b3" />
        </View>
        <Text style={styles.name}>{userInfo?.email?.split('@')[0] || 'Utilisateur'}</Text>
        <View style={styles.roleBadge}>
          <Text style={styles.roleText}>{getRoleLabel(userInfo?.role || '')}</Text>
        </View>
      </View>

      {/* Informations */}
      <View style={styles.infoCard}>
        <Text style={styles.sectionTitle}>Mes informations</Text>
        
        <View style={styles.infoRow}>
          <Ionicons name="mail" size={20} color="#666" />
          <Text style={styles.infoLabel}>Email</Text>
          <Text style={styles.infoValue}>{userInfo?.email || 'Non renseigné'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="key" size={20} color="#666" />
          <Text style={styles.infoLabel}>Identifiant</Text>
          <Text style={styles.infoValue}>#{userInfo?.id || 'N/A'}</Text>
        </View>

        <View style={styles.infoRow}>
          <Ionicons name="shield-checkmark" size={20} color="#666" />
          <Text style={styles.infoLabel}>Rôle</Text>
          <Text style={styles.infoValue}>{getRoleLabel(userInfo?.role || '')}</Text>
        </View>
      </View>

      {/* Bouton de déconnexion */}
      <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
        <Ionicons name="log-out" size={20} color="#fff" />
        <Text style={styles.logoutText}>Se déconnecter</Text>
      </TouchableOpacity>

      <Text style={styles.version}>GeoCar v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 20 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  // En-tête
  header: { alignItems: 'center', marginTop: 20, marginBottom: 30 },
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#e8f4fd',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 15,
    borderWidth: 3,
    borderColor: '#0056b3',
  },
  name: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  roleBadge: {
    backgroundColor: '#0056b3',
    paddingHorizontal: 15,
    paddingVertical: 5,
    borderRadius: 20,
    marginTop: 8,
  },
  roleText: { color: '#fff', fontSize: 13, fontWeight: 'bold' },

  // Carte d'informations
  infoCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 30,
    elevation: 3,
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', color: '#333', marginBottom: 20 },
  
  infoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  infoLabel: { fontSize: 14, color: '#666', marginLeft: 10, width: 100 },
  infoValue: { fontSize: 14, color: '#333', fontWeight: '500', flex: 1, textAlign: 'right' },

  // Bouton déconnexion
  logoutBtn: {
    flexDirection: 'row',
    backgroundColor: '#dc3545',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
  },
  logoutText: { color: '#fff', fontWeight: 'bold', fontSize: 16, marginLeft: 10 },

  version: { textAlign: 'center', color: '#999', fontSize: 12, marginTop: 20, marginBottom: 10 },
});