import type { AerisAuthAdapter } from './types';

/** Allow-list game-internal return paths to prevent open redirects in Task 16+. */
export function sanitizeReturnPath(rawPath: string): string {
  if (!rawPath.startsWith('/') || rawPath.startsWith('//')) {
    return '/';
  }
  return rawPath;
}

/**
 * Task 01 unconfigured stub. Always operates in guest mode without external calls.
 */
export function createAerisAuthStub(): AerisAuthAdapter {
  return {
    isConfigured: false,
    async getSession() {
      return { status: 'guest' };
    },
    async startSignIn(_returnPath: string) {
      return { ok: false, reason: 'not_configured' };
    },
    async startRegister(_returnPath: string) {
      return { ok: false, reason: 'not_configured' };
    },
    async signOut() {
      return { ok: true };
    },
  };
}
