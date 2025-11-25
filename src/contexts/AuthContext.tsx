// contexts/AuthContext.tsx
import React, { createContext, useContext, useState, useEffect } from 'react';

export type UserRole = 'superadmin' | 'manager' | 'admin';

export interface User {
  id: string;
  username: string;
  role: UserRole;
  clientId?: string;
}

interface AuthContextType {
  user: User | null;
  login: (username: string, password: string) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const mockUsers: User[] = [
  { id: '1', username: 'superadmin', role: 'superadmin' },
  { id: '2', username: 'manager1', role: 'manager' },
  { id: '3', username: 'client1', role: 'admin', clientId: 'CLIENT-001' },
  { id: '4', username: 'client2', role: 'admin', clientId: 'CLIENT-002' },
  { id: '5', username: 'client3', role: 'admin', clientId: 'CLIENT-003' },
  { id: '6', username: 'client4', role: 'admin', clientId: 'CLIENT-004' },
];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
    setIsLoading(false);
  }, []);

  const login = async (username: string, password: string): Promise<boolean> => {
    setIsLoading(true);
    
    return new Promise((resolve) => {
      setTimeout(() => {
        const foundUser = mockUsers.find(u => u.username === username && password === 'password');
        if (foundUser) {
          setUser(foundUser);
          localStorage.setItem('user', JSON.stringify(foundUser));
          resolve(true);
        } else {
          resolve(false);
        }
        setIsLoading(false);
      }, 1000);
    });
  };

  const logout = () => {
    setUser(null);
    localStorage.removeItem('user');
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoading }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};