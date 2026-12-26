import { createContext } from 'react';
import type {
  AuthActionResult,
  AuthSessionState,
  RegisterCredentials,
  SignInCredentials,
} from './types';

export type AuthModalMode = 'sign_in' | 'register' | null;

export interface AuthContextValue {
  readonly isConfigured: boolean;
  readonly session: AuthSessionState;
  readonly loading: boolean;
  readonly modalMode: AuthModalMode;
  readonly openAuthModal: (mode: 'sign_in' | 'register') => void;
  readonly closeAuthModal: () => void;
  readonly refreshSession: () => Promise<AuthSessionState>;
  readonly signIn: (creds: SignInCredentials) => Promise<AuthActionResult>;
  readonly register: (creds: RegisterCredentials) => Promise<AuthActionResult>;
  readonly signOut: () => Promise<AuthActionResult>;
}

export const AuthContext = createContext<AuthContextValue | null>(null);
