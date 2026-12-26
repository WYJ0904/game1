import { useContext } from 'react';
import { AuthContext, type AuthContextValue } from './AuthContext';

const FALLBACK_AUTH: AuthContextValue = {
  isConfigured: false,
  session: { status: 'unconfigured' },
  loading: false,
  modalMode: null,
  openAuthModal: () => {},
  closeAuthModal: () => {},
  refreshSession: async () => ({ status: 'unconfigured' }),
  signIn: async () => ({ ok: false, reason: 'not_configured' }),
  register: async () => ({ ok: false, reason: 'not_configured' }),
  signOut: async () => ({ ok: true }),
};

export function useAuth(): AuthContextValue {
  return useContext(AuthContext) ?? FALLBACK_AUTH;
}
