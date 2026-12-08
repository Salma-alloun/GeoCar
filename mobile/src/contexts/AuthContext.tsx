import React, { createContext, useContext, useEffect, useState } from 'react';
import * as SecureStore from 'expo-secure-store';
import { jwtDecode } from 'jwt-decode';

type AuthContextType = {
  token: string | null;
  role: string | null;
  isLoading: boolean;
  login: (token: string) => Promise<void>;
  logout: () => Promise<void>;
};

const AuthContext = createContext<AuthContextType | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    SecureStore.getItemAsync('token')
      .then((savedToken) => {
        if (savedToken) {
          setToken(savedToken);
          try {
            const decoded: any = jwtDecode(savedToken);
            setRole(decoded.role);
          } catch (e) {
            console.error("Token invalide", e);
            // Token invalide, on le supprime
            SecureStore.deleteItemAsync('token');
            setToken(null);
          }
        }
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (newToken: string) => {
    await SecureStore.setItemAsync('token', newToken);
    setToken(newToken);
    const decoded: any = jwtDecode(newToken);
    setRole(decoded.role);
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