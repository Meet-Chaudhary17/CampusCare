import { useEffect, useState } from 'react';
import * as authService from '../services/auth.service';

import { AuthContext } from '../hooks/useAuth';

function restore() {
  try {
    const user = JSON.parse(sessionStorage.getItem('user'));
    return user?.id && sessionStorage.getItem('token') ? user : null;
  } catch { return null; }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(restore);
  const role = user?.role === 'ADMINISTRATOR' ? 'ADMIN' : user?.role;
  const clear = () => {
    sessionStorage.removeItem('user');
    sessionStorage.removeItem('token');
    setUser(null);
  };
  useEffect(() => {
    for (const key of ['user', 'token', 'role']) localStorage.removeItem(key);
    window.addEventListener('campuscare:signout', clear);
    return () => window.removeEventListener('campuscare:signout', clear);
  }, []);

  const login = async (identifier, password) => {
    const response = await authService.login(identifier.trim(), password);
    const { user, token } = response.data;
    sessionStorage.setItem('user', JSON.stringify(user));
    sessionStorage.setItem('token', token);
    setUser(user);
    return response;
  };

  const logout = async () => {
    try { await authService.logout(); }
    catch { /* Clear this tab even if the server cannot be reached. */ }
    finally { clear(); }
  };

  return <AuthContext.Provider value={{
    ...authService, user, role, isAuthenticated: !!user, loading: false, login, logout
  }}>{children}</AuthContext.Provider>;
}
