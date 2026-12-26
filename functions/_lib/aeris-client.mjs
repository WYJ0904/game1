import { hmacBase64Url, randomOpaqueToken, unixSeconds } from './crypto.mjs';

/**
 * Signed server-to-server client matching Aeris's native identity backchannel protocol
 * (thewyj.uk/functions/_lib/game-native-api.mjs).
 *
 * Security invariants:
 * - Zero independent password database in game1.
 * - Enforces HTTPS outside localhost/127.0.0.1.
 * - Disables HTTP redirects (`redirect: 'error'`) to prevent SSRF/credential forwarding.
 * - Never embeds tokens or credentials in URLs, query strings, or logs.
 * - Fails closed (isConfigured: false) when any required secret is absent or invalid.
 */

const GAME_BACKCHANNEL_PATH = '/api/internal/game-identity/v1';

function parseStrictOrigin(raw, allowHttpLocalhost) {
  if (!raw) return null;
  let parsed;
  try {
    parsed = new URL(raw);
  } catch {
    return null;
  }
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return null;
  if (parsed.pathname !== '/' && parsed.pathname !== '') return null;
  const isLocal = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol === 'https:') return parsed.origin;
  if (parsed.protocol === 'http:' && allowHttpLocalhost && isLocal) return parsed.origin;
  return null;
}

export function resolveAerisConfig(env) {
  const enabled = String(env?.AERIS_GAME_SSO_ENABLED ?? '') === 'true';
  const appEnv = String(env?.GAME_ENV ?? 'production')
    .trim()
    .toLowerCase();
  const allowLocalHttp = appEnv === 'development' || appEnv === 'test';
  const issuer = parseStrictOrigin(
    String(env?.AERIS_GAME_SSO_ISSUER ?? '').trim(),
    allowLocalHttp,
  );
  const origin = parseStrictOrigin(
    String(env?.GAME_APP_ORIGIN ?? '').trim(),
    allowLocalHttp,
  );
  const clientId = String(env?.AERIS_GAME_SSO_CLIENT_ID ?? '').trim();
  const clientSecret = String(env?.AERIS_GAME_SSO_CLIENT_SECRET ?? '').trim();

  if (
    !enabled ||
    !issuer ||
    !origin ||
    issuer === origin ||
    !/^[A-Za-z0-9._-]{1,64}$/.test(clientId) ||
    !/^[A-Za-z0-9_-]{32,128}$/.test(clientSecret)
  ) {
    return null;
  }

  return { issuer, origin, clientId, clientSecret };
}

export function createAerisIdentityClient(env, options = {}) {
  const config = resolveAerisConfig(env);
  const fetchImpl = options.fetchImpl
    ? options.fetchImpl
    : (input, init) => globalThis.fetch(input, init);

  async function call(op, input, extra = {}) {
    if (!config) {
      return { ok: false, status: 503, code: 'aeris_not_configured', transient: false };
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
        redirect: 'error',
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
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const code =
          typeof data?.error === 'string' && /^[a-z0-9_]{1,64}$/.test(data.error)
            ? data.error
            : 'aeris_auth_failed';
        const transient = response.status >= 500 || response.status === 429;
        return { ok: false, status: response.status, code, transient };
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return {
          ok: false,
          status: 502,
          code: 'aeris_invalid_response',
          transient: true,
        };
      }
      return { ok: true, status: response.status, data, transient: false };
    } catch (err) {
      const errName = err instanceof Error ? err.name : 'fetch_error';
      const errMsg =
        err instanceof Error
          ? String(err.message).replace(config.clientSecret, '[REDACTED]').slice(0, 160)
          : '';
      console.error(
        JSON.stringify({ event: 'aeris_backchannel_error', op, errName, errMsg }),
      );
      return { ok: false, status: 503, code: 'aeris_unreachable', transient: true };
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
