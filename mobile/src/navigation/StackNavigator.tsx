import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { View, ActivityIndicator } from 'react-native';
import { useAuth } from '../contexts/AuthContext';

import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import ReservationScreen from '../screens/ReservationScreen';
import TrackingScreen from '../screens/TrackingScreen';
import AgencyTrackingScreen from '../screens/AgencyTrackingScreen';
import ManagerVehicleHistoryScreen from '../screens/ManagerVehicleHistoryScreen';
import TabNavigator from './TabNavigator';

const Stack = createNativeStackNavigator();

export default function StackNavigator() {
  const { token, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" color="#0056b3" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {token == null ? (
        <>
          <Stack.Screen name="Login" component={LoginScreen} />
          {/* ✅ Register est accessible depuis Login */}
          <Stack.Screen 
            name="Register" 
            component={RegisterScreen} 
            options={{ presentation: 'modal', headerShown: true, title: 'Inscription' }}
          />
        </>
      ) : (
        <>
          <Stack.Screen name="App" component={TabNavigator} />
          <Stack.Screen 
            name="Reservation" 
            component={ReservationScreen} 
            options={{ presentation: 'modal', headerShown: true, title: 'Réservation' }} 
          />
          <Stack.Screen 
            name="TrackingScreen" 
            component={TrackingScreen} 
            options={{ headerShown: true, title: 'Suivi GPS' }} 
          />
          <Stack.Screen 
            name="AgencyTrackingScreen" 
            component={AgencyTrackingScreen} 
            options={{ headerShown: true, title: 'Suivi de la flotte (Temps Réel)' }} 
          />
          <Stack.Screen 
            name="ManagerVehicleHistoryScreen" 
            component={ManagerVehicleHistoryScreen} 
            options={{ headerShown: true, title: 'Historique des trajets' }} 
          />
        </>
      )}
    </Stack.Navigator>
  );
}