import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getMe } from '../../api/auth.api.js';
import { setClientHandlers } from '../../api/client.js';

// Bản tối thiểu để dashboard nghệ nhân chạy được; TV1 sở hữu và sẽ mở rộng (login/logout/register).
const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export default function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const refresh = useCallback(() => getMe().then(({ data }) => setUser(data.user)).catch(() => setUser(null)).finally(() => setReady(true)), []);
  useEffect(() => { refresh(); }, [refresh]);
  useEffect(() => setClientHandlers({ onUnauthorized: () => setUser(null) }), []);

  const value = useMemo(() => ({ user, ready, setUser, refresh }), [user, ready, refresh]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
