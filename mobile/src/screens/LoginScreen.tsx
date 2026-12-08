import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, ActivityIndicator, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../contexts/AuthContext';
import { apiFetch } from '../api/client';

// 🎨 THÈME GLOBAL
const COLORS = {
  primary: '#0056b3',
  background: '#f8f9fa',
  surface: '#ffffff',
  text: '#333333',
  textLight: '#666666',
  border: '#e0e0e0',
};

export default function LoginScreen() {
  const navigation = useNavigation<any>();
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      Alert.alert('Erreur', 'Veuillez remplir tous les champs');
      return;
    }

    setLoading(true);
    try {
      const response = await apiFetch<{ token: string }>('/users/login', {
        method: 'POST',
        body: JSON.stringify({ email: cleanEmail, password: cleanPassword }),
      });

      if (!response || !response.token) {
        throw new Error("Le serveur n'a pas renvoyé de token");
      }

      await login(response.token);
      
    } catch (error: any) {
      console.error("Détail de l'erreur de connexion :", error);
      Alert.alert('Erreur', error.message || "Une erreur est survenue");
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView 
      style={styles.mainContainer} 
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      
      {/* 🚗 HEADER / NAVBAR (Hauteur augmentée à 100) */}
      <View style={styles.header}>
        <Text style={styles.logoText}>GeoCar</Text>
        <TouchableOpacity style={styles.profileButton}>
          <Ionicons name="person-circle-outline" size={36} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* 📜 SCROLLVIEW pour faire défiler le contenu */}
      <ScrollView 
        contentContainerStyle={styles.scrollContainer}
        showsVerticalScrollIndicator={true}
      >
        
        {/* LOGO ET BIENVENUE */}
        <View style={styles.logoContainer}>
          <Ionicons name="car-sport" size={80} color={COLORS.primary} />
          <Text style={styles.title}>Bienvenue sur GeoCar</Text>
          <Text style={styles.subtitle}>Connectez-vous pour continuer</Text>
        </View>

        {/* FORMULAIRE */}
        <View style={styles.formContainer}>
          
          <Text style={styles.label}>Email</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="mail-outline" size={20} color={COLORS.textLight} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="votre@email.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              placeholderTextColor={COLORS.textLight}
            />
          </View>

          <Text style={styles.label}>Mot de passe</Text>
          <View style={styles.inputContainer}>
            <Ionicons name="lock-closed-outline" size={20} color={COLORS.textLight} style={styles.inputIcon} />
            <TextInput
              style={styles.input}
              placeholder="••••••••"
              value={password}
              onChangeText={setPassword}
              secureTextEntry={!showPassword}
              placeholderTextColor={COLORS.textLight}
            />
            <TouchableOpacity onPress={() => setShowPassword(!showPassword)} style={styles.eyeIcon}>
              <Ionicons name={showPassword ? 'eye-off-outline' : 'eye-outline'} size={20} color={COLORS.textLight} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity style={styles.button} onPress={handleLogin} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.buttonText}>Se connecter</Text>}
          </TouchableOpacity>

          <TouchableOpacity style={styles.registerLink} onPress={() => navigation.navigate('Register')}>
            <Text style={styles.registerText}>Pas encore de compte ? <Text style={styles.registerTextBold}>S'inscrire</Text></Text>
          </TouchableOpacity>
        </View>
        
        {/* Espace pour que le contenu ne soit pas caché par le footer */}
        <View style={{ height: 20 }} /> 
      </ScrollView>

      {/* 📄 FOOTER (Hauteur augmentée à 80) */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>© 2026 GeoCar - Tous droits réservés</Text>
        <View style={styles.footerLinks}>
          <Text style={styles.footerLink}>Aide</Text>
          <Text style={styles.footerLink}>Confidentialité</Text>
        </View>
      </View>

    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  mainContainer: { flex: 1, backgroundColor: COLORS.background },
  
  // Header avec hauteur 100
  header: {
    height: 100, // ✅ Hauteur augmentée
    backgroundColor: COLORS.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 20, 
    elevation: 4,
  },
  logoText: { fontSize: 26, fontWeight: 'bold', color: '#fff' }, 
  profileButton: { padding: 5 },

  // Scroll Content
  scrollContainer: { 
    flexGrow: 1, 
    justifyContent: 'center', 
    padding: 20,
    paddingBottom: 40, // ✅ Espace en bas pour le défilement
  },
  
  logoContainer: { alignItems: 'center', marginBottom: 30, marginTop: 20 },
  title: { fontSize: 26, fontWeight: 'bold', color: COLORS.primary, marginTop: 10 },
  subtitle: { fontSize: 14, color: COLORS.textLight, marginTop: 5 },

  // Formulaire
  formContainer: { backgroundColor: COLORS.surface, padding: 20, borderRadius: 12, elevation: 3 },
  label: { fontSize: 14, fontWeight: '600', color: COLORS.text, marginBottom: 8 },
  
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    borderRadius: 8,
    marginBottom: 20,
    backgroundColor: '#fff',
  },
  inputIcon: { paddingLeft: 15 },
  input: { flex: 1, padding: 15, color: COLORS.text },
  eyeIcon: { padding: 15 },

  button: { backgroundColor: COLORS.primary, padding: 16, borderRadius: 8, alignItems: 'center', marginTop: 10 },
  buttonText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },

  registerLink: { marginTop: 20, alignItems: 'center' },
  registerText: { color: COLORS.textLight, fontSize: 14 },
  registerTextBold: { color: COLORS.primary, fontWeight: 'bold' },

  // Footer avec hauteur 80
  footer: {
    height: 200, // ✅ Hauteur augmentée
    backgroundColor: COLORS.surface,
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerText: { fontSize: 14, color: COLORS.textLight, marginBottom: 8 }, // Texte plus grand
  footerLinks: { flexDirection: 'row', gap: 20 },
  footerLink: { fontSize: 14, color: COLORS.primary, fontWeight: '600' }, // Texte plus grand
});