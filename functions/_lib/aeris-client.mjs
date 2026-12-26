import { hmacBase64Url, randomOpaqueToken, unixSeconds } from './crypto.mjs';

/**
 * Signed server-to-server client matching Aeris's existing native identity backchannel
 * pattern (see thewyj.uk/functions/_lib/ds-native-api.mjs).
 *
 * Security invariants:
 * - Zero independent password database in game1.
 * - Credentials travel only over HTTPS POST backchannel to Aeris.
 * - Never embeds tokens or credentials in URLs, query strings, or logs.
 * - Fails closed (configured: false) when any required secret is absent.
 */

const GAME_BACKCHANNEL_PATH = '/api/internal/game-identity/v1';

export function resolveAerisConfig(env) {
  const enabled = String(env?.AERIS_GAME_SSO_ENABLED ?? '') === 'true';
  const issuer = String(env?.AERIS_GAME_SSO_ISSUER ?? '').trim();
  const origin = String(env?.GAME_APP_ORIGIN ?? '').trim();
  const clientId = String(env?.AERIS_GAME_SSO_CLIENT_ID ?? '').trim();
  const clientSecret = String(env?.AERIS_GAME_SSO_CLIENT_SECRET ?? '').trim();

  if (
    !enabled ||
    !/^https?:\/\/[^/\s]+$/.test(issuer) ||
    !/^https?:\/\/[^/\s]+$/.test(origin) ||
    !/^[A-Za-z0-9._-]{1,64}$/.test(clientId) ||
    !/^[A-Za-z0-9_-]{32,128}$/.test(clientSecret)
  ) {
    return null;
  }

  return { issuer, origin, clientId, clientSecret };
}

export function createAerisIdentityClient(env, options = {}) {
  const config = resolveAerisConfig(env);
  const fetchImpl = options.fetchImpl ?? globalThis.fetch;

  async function call(op, input, extra = {}) {
    if (!config) {
      return { ok: false, status: 503, code: 'aeris_not_configured' };
    }
    const timestamp = String(unixSeconds());
    const nonce = randomOpaqueToken(32);
    const body = JSON.stringify({
      op,
      input,
      ...(extra.grant ? { grant: extra.grant } : {}),
    });
    const message = [
      'game-native-v1',
      config.issuer,
      config.origin,
      config.clientId,
      timestamp,
      nonce,
      body,
    ].join('\n');
    const proof = await hmacBase64Url(config.clientSecret, message);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetchImpl(`${config.issuer}${GAME_BACKCHANNEL_PATH}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Game-Client': config.clientId,
          'X-Game-Time': timestamp,
          'X-Game-Nonce': nonce,
          'X-Game-Proof': proof,
        },
        body,
        signal: controller.signal,
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) {
        const code =
          typeof data?.error === 'string' && /^[a-z0-9_]{1,64}$/.test(data.error)
            ? data.error
            : 'aeris_auth_failed';
        return { ok: false, status: response.status, code };
      }
      return { ok: true, status: response.status, data };
    } catch {
      return { ok: false, status: 502, code: 'aeris_unreachable' };
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    isConfigured: config !== null,
    async signIn(username, password) {
      return call('login', { username, secret: password });
    },
    async register(username, password, confirmPassword, termsAccepted) {
      return call('register', {
        username,
        secret: password,
        confirm_secret: confirmPassword,
        terms_accepted: termsAccepted,
      });
    },
    async introspect(grant) {
      return call('introspect', {}, { grant });
    },
    async revoke(grant) {
      return call('revoke', {}, { grant });
    },
  };
}
