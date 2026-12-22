import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { api, setAccessToken } from '../lib/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [shop, setShop] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(true);

  const applySession = useCallback((data) => {
    if (data.accessToken) setAccessToken(data.accessToken);
    setUser(data.user || null);
    setShop(data.shop || null);
    setSubscription(data.subscription || null);
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const data = await api.refreshSession();
        if (active) applySession(data);
      } catch {
        if (active) {
          setAccessToken(null);
          setUser(null);
          setShop(null);
          setSubscription(null);
        }
      } finally {
        if (active) setLoading(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [applySession]);

  const login = async (credentials) => {
    const data = await api.post('/auth/login', credentials);
    applySession(data);
    return data;
  };

  const signup = async (payload) => {
    const data = await api.post('/auth/signup', payload);
    applySession(data);
    return data;
  };

  const logout = async () => {
    try {
      await api.post('/auth/logout');
    } catch {
      // clear client session even if network fails
    }
    setAccessToken(null);
    setUser(null);
    setShop(null);
    setSubscription(null);
  };

  const refreshMe = async () => {
    const data = await api.get('/auth/me');
    setUser(data.user);
    setShop(data.shop);
    setSubscription(data.subscription);
    return data;
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        shop,
        subscription,
        loading,
        isAuthenticated: Boolean(user),
        login,
        signup,
        logout,
        refreshMe,
        setShop,
        setSubscription,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
