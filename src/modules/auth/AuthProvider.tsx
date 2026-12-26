import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { createAerisAuthStub } from './aerisAuthAdapter';
import { AuthContext, type AuthContextValue, type AuthModalMode } from './AuthContext';
import type {
  AerisAuthAdapter,
  AuthActionResult,
  AuthSessionState,
  RegisterCredentials,
  SignInCredentials,
} from './types';

export interface AuthProviderProps {
  readonly adapter?: AerisAuthAdapter;
  readonly onAuthenticated?: (session: AuthSessionState) => void;
  readonly onSignedOut?: () => void;
  readonly onAuthEntry?: (mode: 'sign_in' | 'register') => void;
  readonly children: ReactNode;
}

export function AuthProvider({
  adapter,
  onAuthenticated,
  onSignedOut,
  onAuthEntry,
  children,
}: AuthProviderProps) {
  const effectiveAdapter = useMemo<AerisAuthAdapter>(
    () => adapter ?? createAerisAuthStub(),
    [adapter],
  );
  const [session, setSession] = useState<AuthSessionState>(() =>
    effectiveAdapter.isConfigured ? { status: 'guest' } : { status: 'unconfigured' },
  );
  const [loading, setLoading] = useState<boolean>(effectiveAdapter.isConfigured);
  const [modalMode, setModalMode] = useState<AuthModalMode>(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshSession = useCallback(async (): Promise<AuthSessionState> => {
    if (!effectiveAdapter.isConfigured) {
      const state: AuthSessionState = { status: 'unconfigured' };
      if (mountedRef.current) {
        setSession(state);
        setLoading(false);
      }
      return state;
    }
    try {
      const next = await effectiveAdapter.getSession();
      if (mountedRef.current) {
        setSession(next);
        setLoading(false);
      }
      return next;
    } catch {
      const fallback: AuthSessionState = { status: 'guest' };
      if (mountedRef.current) {
        setSession(fallback);
        setLoading(false);
      }
      return fallback;
    }
  }, [effectiveAdapter]);

  useEffect(() => {
    if (!effectiveAdapter.isConfigured) return;
    let cancelled = false;
    effectiveAdapter
      .getSession()
      .then((next) => {
        if (!cancelled && mountedRef.current) {
          setSession(next);
          setLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled && mountedRef.current) {
          setSession({ status: 'guest' });
          setLoading(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [effectiveAdapter]);

  const openAuthModal = useCallback(
    (mode: 'sign_in' | 'register') => {
      onAuthEntry?.(mode);
      setModalMode(mode);
    },
    [onAuthEntry],
  );

  const closeAuthModal = useCallback(() => {
    setModalMode(null);
  }, []);

  const signIn = useCallback(
    async (creds: SignInCredentials): Promise<AuthActionResult> => {
      if (!effectiveAdapter.signInWithCredentials) {
        return { ok: false, reason: 'not_configured' };
      }
      const result = await effectiveAdapter.signInWithCredentials(creds);
      if (result.ok) {
        const next: AuthSessionState = result.session ?? {
          status: 'authenticated',
          sessionActive: true,
          displayHint: creds.username.slice(0, 32),
          authKind: result.authKind ?? 'existing_login',
        };
        if (mountedRef.current) {
          setSession(next);
          setModalMode(null);
        }
        onAuthenticated?.(next);
      }
      return result;
    },
    [effectiveAdapter, onAuthenticated],
  );

  const register = useCallback(
    async (creds: RegisterCredentials): Promise<AuthActionResult> => {
      if (!effectiveAdapter.registerWithCredentials) {
        return { ok: false, reason: 'not_configured' };
      }
      const result = await effectiveAdapter.registerWithCredentials(creds);
      if (result.ok) {
        const next: AuthSessionState = result.session ?? {
          status: 'authenticated',
          sessionActive: true,
          displayHint: creds.username.slice(0, 32),
          authKind: result.authKind ?? 'new_registration',
        };
        if (mountedRef.current) {
          setSession(next);
          setModalMode(null);
        }
        onAuthenticated?.(next);
      }
      return result;
    },
    [effectiveAdapter, onAuthenticated],
  );

  const signOut = useCallback(async (): Promise<AuthActionResult> => {
    const result = await effectiveAdapter.signOut();
    if (mountedRef.current) {
      setSession({ status: 'guest' });
    }
    onSignedOut?.();
    return result;
  }, [effectiveAdapter, onSignedOut]);

  const value = useMemo<AuthContextValue>(
    () => ({
      isConfigured: effectiveAdapter.isConfigured,
      session,
      loading,
      modalMode,
      openAuthModal,
      closeAuthModal,
      refreshSession,
      signIn,
      register,
      signOut,
    }),
    [
      effectiveAdapter.isConfigured,
      session,
      loading,
      modalMode,
      openAuthModal,
      closeAuthModal,
      refreshSession,
      signIn,
      register,
      signOut,
    ],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
