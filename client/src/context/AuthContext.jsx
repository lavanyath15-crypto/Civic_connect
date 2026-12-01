import React, { createContext, useContext, useEffect, useState } from 'react';
import { api, tokenStore } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(Boolean(tokenStore.get()));

  useEffect(() => {
    if (!tokenStore.get()) return;
    api('/auth/me')
      .then(res => setUser(res.data.user))
      .catch(err => { if (err.status === 401 || err.status === 403) tokenStore.clear(); })
      .finally(() => setLoading(false));
  }, []);

  function startSession({ token, user: signedIn }) {
    tokenStore.set(token);
    setUser(signedIn);
  }

  const value = {
    user,
    loading,
    login: async credentials => startSession((await api('/auth/login', { method: 'POST', body: credentials })).data),
    register: async details => startSession((await api('/auth/register', { method: 'POST', body: details })).data),
    changePassword: async passwords => tokenStore.set((await api('/auth/change-password', { method: 'POST', body: passwords })).data.token),
    logout: async () => {
      try { await api('/auth/logout', { method: 'POST' }); } catch { /* the local session ends either way */ }
      tokenStore.clear();
      setUser(null);
    }
  };
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
