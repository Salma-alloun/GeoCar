import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { jwtDecode } from 'jwt-decode';

type AuthContextType = {
  token: string | null;
  role: string | null; // <-- On ajoute le rôle
  isLoading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null); // <-- État du rôle
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    SecureStore.getItemAsync('token')
      .then((savedToken) => {
        if (savedToken) {
          setToken(savedToken);
          try {
            const decoded: any = jwtDecode(savedToken);
            setRole(decoded.role); // <-- On lit le rôle dans le token
          } catch (e) {
            console.error("Token invalide", e);
          }
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (newToken: string) => {
    await SecureStore.setItemAsync('token', newToken);
    setToken(newToken);
    const decoded: any = jwtDecode(newToken);
    setRole(decoded.role); // <-- On met à jour le rôle à la connexion
  };

  const logout = async () => {
    await SecureStore.deleteItemAsync('token');
    setToken(null);
    setRole(null);
  };

  return (
    <AuthContext.Provider value={{ token, role, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth doit être utilisé dans un AuthProvider');
  return ctx;
}