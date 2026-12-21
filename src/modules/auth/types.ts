/**
 * Optional Aeris unified account adapter boundary (Task 16).
 *
 * Scope strictly limited by the frozen product plan:
 * - Guest plays the entire game with ZERO login requirement.
 * - Only register, sign-in, minimal session read, and sign-out are permitted.
 * - NO independent password database, account settings, profile page, wallet, or billing.
 */
export type AuthSessionState =
  | { readonly status: 'guest' }
  | { readonly status: 'unconfigured' }
  | {
      readonly status: 'authenticated';
      /** Opaque server-verified session indicator; never trust client-supplied user_id. */
      readonly sessionActive: true;
      readonly displayHint: string;
    };

export type AuthActionResult =
  | { readonly ok: true }
  | { readonly ok: false; readonly reason: 'not_configured' | 'cancelled' | 'error' };

export interface AerisAuthAdapter {
  readonly isConfigured: boolean;
  getSession: () => Promise<AuthSessionState>;
  startSignIn: (returnPath: string) => Promise<AuthActionResult>;
  startRegister: (returnPath: string) => Promise<AuthActionResult>;
  signOut: () => Promise<AuthActionResult>;
}
