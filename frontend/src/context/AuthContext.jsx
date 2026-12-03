import { createContext, useContext, useEffect, useState } from 'react';
import { api, store } from '../api.js';

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => store.get()?.user || null);

  useEffect(() => {
    const onLogout = () => setUser(null);
    window.addEventListener('tubelite-logout', onLogout);
    return () => window.removeEventListener('tubelite-logout', onLogout);
  }, []);

  const authenticate = async (path, body) => {
    const data = await api(path, { method: 'POST', body });
    store.set(data);
    setUser(data.user);
  };

  const login = (email, password) => authenticate('/auth/login', { email, password });
  const register = (name, email, password, role) => authenticate('/auth/register', { name, email, password, role });

  const logout = async () => {
    try { await api('/auth/logout', { method: 'POST' }); } catch { /* already logged out */ }
    store.set(null);
    setUser(null);
  };

  return <AuthContext.Provider value={{ user, login, register, logout }}>{children}</AuthContext.Provider>;
}