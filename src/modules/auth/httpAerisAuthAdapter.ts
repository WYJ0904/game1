import type {
  AerisAuthAdapter,
  AuthActionErrorReason,
  AuthActionResult,
  AuthKind,
  AuthSessionState,
  RegisterCredentials,
  SignInCredentials,
} from './types';

function mapAuthError(status: number, code?: string): AuthActionErrorReason {
  if (status === 503 || code === 'aeris_not_configured') return 'not_configured';
  if (status === 429 || code === 'login_rate_limited') return 'rate_limited';
  if (status === 409) return 'conflict';
  if (code === 'password_mismatch') return 'password_mismatch';
  if (code === 'terms_required') return 'terms_required';
  if (status === 400 || status === 401 || status === 403) return 'invalid_credentials';
  return 'error';
}

function parseAuthKind(raw: unknown): AuthKind {
  if (raw === 'existing_login' || raw === 'new_registration' || raw === 'unverified') {
    return raw;
  }
  return 'unverified';
}

function parseSessionPayload(data: unknown): AuthSessionState {
  if (!data || typeof data !== 'object') return { status: 'guest' };
  const record = data as Record<string, unknown>;
  if (record.status === 'unconfigured') return { status: 'unconfigured' };
  if (record.status === 'authenticated' && record.sessionActive === true) {
    return {
      status: 'authenticated',
      sessionActive: true,
      displayHint:
        typeof record.displayHint === 'string' && record.displayHint.trim().length > 0
          ? record.displayHint.trim().slice(0, 32)
          : 'Aeris',
      authKind: parseAuthKind(record.authKind),
    };
  }
  if (
    record.reason === 'expired' ||
    record.reason === 'revoked' ||
    record.reason === 'service_unavailable'
  ) {
    return { status: 'guest', reason: record.reason };
  }
  return { status: 'guest' };
}

export interface HttpAerisAuthOptions {
  /** Same-origin BFF base URL (e.g., '' for relative /api/auth/*). */
  readonly baseUrl?: string;
  readonly fetchImpl?: typeof fetch;
}

/**
 * Same-origin BFF client for Aeris unified authentication (Task 16).
 * - Uses HttpOnly cookies (credentials: 'same-origin').
 * - NEVER stores credentials or tokens in localStorage, sessionStorage, URLs, or logs.
 * - Gracefully degrades to guest/unconfigured on network failure or disabled backend.
 */
export function createHttpAerisAuthAdapter(
  options: HttpAerisAuthOptions = {},
): AerisAuthAdapter {
  const baseUrl = (options.baseUrl ?? '').replace(/\/+$/, '');
  const fetchImpl = options.fetchImpl ?? globalThis.fetch.bind(globalThis);

  async function postCredentials(
    endpoint: string,
    payload: Record<string, unknown>,
  ): Promise<AuthActionResult> {
    try {
      const response = await fetchImpl(`${baseUrl}${endpoint}`, {
        method: 'POST',
        credentials: 'same-origin',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = (await response.json().catch(() => ({}))) as Record<string, unknown>;
      if (!response.ok) {
        return {
          ok: false,
          reason: mapAuthError(
            response.status,
            typeof data.error === 'string' ? data.error : undefined,
          ),
        };
      }
      const session = parseSessionPayload(data);
      const authKind =
        session.status === 'authenticated' ? session.authKind : 'unverified';
      return { ok: true, session, authKind };
    } catch {
      return { ok: false, reason: 'network_error' };
    }
  }

  return {
    isConfigured: true,
    async getSession(): Promise<AuthSessionState> {
      try {
        const response = await fetchImpl(`${baseUrl}/api/auth/session`, {
          method: 'GET',
          credentials: 'same-origin',
          cache: 'no-store',
        });
        if (!response.ok) {
          if (response.status === 503) {
            const body = (await response.json().catch(() => null)) as Record<
              string,
              unknown
            > | null;
            if (body?.reason === 'service_unavailable') {
              return { status: 'guest', reason: 'service_unavailable' };
            }
            return { status: 'unconfigured' };
          }
          return { status: 'guest' };
        }
        const data = await response.json().catch(() => null);
        return parseSessionPayload(data);
      } catch {
        return { status: 'guest' };
      }
    },
    async startSignIn(_returnPath: string): Promise<AuthActionResult> {
      return { ok: false, reason: 'not_configured' };
    },
    async startRegister(_returnPath: string): Promise<AuthActionResult> {
      return { ok: false, reason: 'not_configured' };
    },
    async signInWithCredentials(creds: SignInCredentials): Promise<AuthActionResult> {
      return postCredentials('/api/auth/sign-in', {
        username: creds.username,
        password: creds.password,
      });
    },
    async registerWithCredentials(creds: RegisterCredentials): Promise<AuthActionResult> {
      return postCredentials('/api/auth/register', {
        username: creds.username,
        password: creds.password,
        confirmPassword: creds.confirmPassword,
        termsAccepted: creds.termsAccepted,
      });
    },
    async signOut(): Promise<AuthActionResult> {
      try {
        const response = await fetchImpl(`${baseUrl}/api/auth/sign-out`, {
          method: 'POST',
          credentials: 'same-origin',
        });
        if (!response.ok) {
          return { ok: false, reason: 'error' };
        }
        return { ok: true, session: { status: 'guest' } };
      } catch {
        return { ok: false, reason: 'network_error' };
      }
    },
  };
}
