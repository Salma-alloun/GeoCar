import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../contexts/AuthContext';

import MapScreen from '../screens/MapScreen';
import HistoryScreen from '../screens/HistoryScreen';
import AdminDashboardScreen from '../screens/AdminDashboardScreen';
import ManagerDashboardScreen from '../screens/ManagerDashboardScreen';
import ManagerVehiclesScreen from '../screens/ManagerVehiclesScreen';
import ManagerReservationsScreen from '../screens/ManagerReservationsScreen';
import ManagerVehicleHistoryScreen from '../screens/ManagerVehicleHistoryScreen'; // <-- Changement
import ProfileScreen from '../screens/ProfileScreen';

const Tab = createBottomTabNavigator();

export default function TabNavigator() {
  const { role } = useAuth();

  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: true,
        tabBarIcon: ({ color, size }) => {
          let iconName: any = 'home';
          if (route.name === 'Carte') iconName = 'map';
          if (route.name === 'Historique') iconName = 'receipt';
          if (route.name === 'Admin') iconName = 'settings';
          if (route.name === 'Manager') iconName = 'business';
          if (route.name === 'Mes Voitures') iconName = 'car';
          if (route.name === 'Réservations') iconName = 'list';
          if (route.name === 'Historique Trajets') iconName = 'time'; // <-- Changement
          if (route.name === 'Profil') iconName = 'person';
          return <Ionicons name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: '#0056b3',
      })}
    >
      {role === 'ADMIN' ? (
        <>
          <Tab.Screen name="Admin" component={AdminDashboardScreen} options={{ title: 'Dashboard' }} />
          <Tab.Screen name="Profil" component={ProfileScreen} />
        </>
      ) : role === 'MANAGER' ? (
        <>
          <Tab.Screen name="Manager" component={ManagerDashboardScreen} options={{ title: 'Dashboard' }} />
          <Tab.Screen name="Mes Voitures" component={ManagerVehiclesScreen} />
          <Tab.Screen name="Réservations" component={ManagerReservationsScreen} />
          
          {/* ✅ ONGLET HISTORIQUE (Trajets) dans la barre */}
          <Tab.Screen name="Historique Trajets" component={ManagerVehicleHistoryScreen} options={{ title: 'Historique' }} />
          
          <Tab.Screen name="Profil" component={ProfileScreen} />
        </>
      ) : (
        <>
          <Tab.Screen name="Carte" component={MapScreen} />
          <Tab.Screen name="Historique" component={HistoryScreen} />
          <Tab.Screen name="Profil" component={ProfileScreen} />
        </>
      )}
    </Tab.Navigator>
  );
}