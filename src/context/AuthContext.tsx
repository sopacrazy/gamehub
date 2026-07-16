import React, { createContext, useState, useEffect, useContext, ReactNode } from 'react';
import api from '../services/api';
import { User } from '../types';
import { connectSocket, disconnectSocket } from '../services/socket';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (username: string, email: string, password: string) => Promise<void>;
  logout: () => void;
  updateUser: (updatedUser: User) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState<boolean>(true);

  // Verificar sessão ao carregar a página
  useEffect(() => {
    async function checkAuth() {
      const token = localStorage.getItem('gamehub_access_token');
      if (token) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data.user);
          connectSocket(res.data.user.id);
        } catch (err) {
          console.error('[AuthCheck] Falha ao recuperar sessão:', err);
          // O interceptor tratará o refresh se necessário, mas se falhar por completo limpamos
          localStorage.removeItem('gamehub_access_token');
          localStorage.removeItem('gamehub_refresh_token');
        }
      }
      setLoading(false);
    }
    checkAuth();
    
    return () => {
      disconnectSocket();
    };
  }, []);

  const login = async (email: string, password: string) => {
    const res = await api.post('/auth/login', { email, password });
    const { accessToken, refreshToken, user: loggedUser } = res.data;
    
    localStorage.setItem('gamehub_access_token', accessToken);
    localStorage.setItem('gamehub_refresh_token', refreshToken);
    setUser(loggedUser);
    
    connectSocket(loggedUser.id);
  };

  const register = async (username: string, email: string, password: string) => {
    const res = await api.post('/auth/register', { username, email, password });
    const { accessToken, refreshToken, user: loggedUser } = res.data;
    
    localStorage.setItem('gamehub_access_token', accessToken);
    localStorage.setItem('gamehub_refresh_token', refreshToken);
    setUser(loggedUser);
    
    connectSocket(loggedUser.id);
  };

  const logout = () => {
    localStorage.removeItem('gamehub_access_token');
    localStorage.removeItem('gamehub_refresh_token');
    setUser(null);
    disconnectSocket();
  };

  const updateUser = (updatedUser: User) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth deve ser usado dentro de um AuthProvider');
  }
  return context;
};
