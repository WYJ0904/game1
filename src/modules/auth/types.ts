/**
 * Optional Aeris unified account adapter boundary (Task 16).
 *
 * Scope strictly limited by the frozen product plan:
 * - Guest plays the entire game with ZERO login requirement.
 * - Only register, sign-in, minimal session read, and sign-out are permitted.
 * - NO independent password database, account settings, profile page, wallet, or billing.
 */
export type AuthKind = 'existing_login' | 'new_registration' | 'unverified';

export type AuthSessionState =
  | {
      readonly status: 'guest';
      readonly reason?: 'expired' | 'revoked' | 'service_unavailable';
    }
  | { readonly status: 'unconfigured' }
  | {
      readonly status: 'authenticated';
      /** Opaque server-verified session indicator; never trust client-supplied user_id. */
      readonly sessionActive: true;
      readonly displayHint: string;
      readonly authKind?: AuthKind;
    };

export type AuthActionErrorReason =
  | 'not_configured'
  | 'invalid_credentials'
  | 'password_mismatch'
  | 'terms_required'
  | 'rate_limited'
  | 'conflict'
  | 'network_error'
  | 'cancelled'
  | 'error';

export type AuthActionResult =
  | {
      readonly ok: true;
      readonly session?: AuthSessionState;
      readonly authKind?: AuthKind;
    }
  | { readonly ok: false; readonly reason: AuthActionErrorReason };

export interface SignInCredentials {
  readonly username: string;
  readonly password: string;
}

export interface RegisterCredentials {
  readonly username: string;
  readonly password: string;
  readonly confirmPassword: string;
  readonly termsAccepted: boolean;
}

export interface AerisAuthAdapter {
  readonly isConfigured: boolean;
  getSession: () => Promise<AuthSessionState>;
  startSignIn: (returnPath: string) => Promise<AuthActionResult>;
  startRegister: (returnPath: string) => Promise<AuthActionResult>;
  signInWithCredentials?: (creds: SignInCredentials) => Promise<AuthActionResult>;
  registerWithCredentials?: (creds: RegisterCredentials) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
}
