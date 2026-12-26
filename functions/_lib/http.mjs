const SECURE_COOKIE_NAME = '__Host-cf_game_session';
const LOCAL_COOKIE_NAME = 'cf_game_session';
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60;

export const PRIVATE_NO_STORE_HEADERS = {
  'Cache-Control': 'no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Content-Type-Options': 'nosniff',
  Vary: 'Cookie, Origin',
};

export function jsonResponse(body, status = 200, extraHeaders = {}) {
  return Response.json(body, {
    status,
    headers: {
      ...PRIVATE_NO_STORE_HEADERS,
      ...extraHeaders,
    },
  });
}

export function errorResponse(code, message, status = 400, extra = {}) {
  return jsonResponse({ ok: false, error: code, message, ...extra }, status);
}

export async function readBoundedJson(request, maxBytes = 16384) {
  const contentType = request.headers.get('Content-Type') || '';
  if (!/^application\/json(?:\s*;|$)/i.test(contentType)) {
    return { ok: false, status: 415, code: 'unsupported_media_type' };
  }
  const declaredLen = Number(request.headers.get('Content-Length') || '0');
  if (Number.isFinite(declaredLen) && declaredLen > maxBytes) {
    return { ok: false, status: 413, code: 'payload_too_large' };
  }
  const reader = request.body?.getReader();
  if (!reader) {
    return { ok: false, status: 400, code: 'invalid_json' };
  }
  const buffer = new Uint8Array(maxBytes);
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (total + value.byteLength > maxBytes) {
        await reader.cancel();
        return { ok: false, status: 413, code: 'payload_too_large' };
      }
      buffer.set(value, total);
      total += value.byteLength;
    }
  } finally {
    reader.releaseLock();
  }
  try {
    const raw = new TextDecoder().decode(buffer.subarray(0, total));
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { ok: false, status: 400, code: 'invalid_json' };
    }
    return { ok: true, value: parsed };
  } catch {
    return { ok: false, status: 400, code: 'invalid_json' };
  }
}

export function isSameOriginMutationAllowed(request) {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') return true;
  const reqOrigin = new URL(request.url).origin;
  const originHeader = request.headers.get('Origin');
  const fetchSite = request.headers.get('Sec-Fetch-Site');
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') {
    return false;
  }
  if (originHeader && originHeader !== reqOrigin) {
    return false;
  }
  return true;
}

export function sessionCookieName(request) {
  try {
    return new URL(request.url).protocol === 'https:'
      ? SECURE_COOKIE_NAME
      : LOCAL_COOKIE_NAME;
  } catch {
    return SECURE_COOKIE_NAME;
  }
}

export function readSessionCookie(request) {
  const cookieHeader = request.headers.get('Cookie') || '';
  const target = `${sessionCookieName(request)}=`;
  const parts = cookieHeader.split(';').map((entry) => entry.trim());
  const matches = parts.filter((entry) => entry.startsWith(target));
  if (matches.length !== 1) return '';
  const token = matches[0].slice(target.length).trim();
  return /^[A-Za-z0-9_-]{32,128}$/.test(token) ? token : '';
}

export function buildSessionCookie(request, token, maxAge = SESSION_TTL_SECONDS) {
  const name = sessionCookieName(request);
  const age = Math.max(0, Math.min(SESSION_TTL_SECONDS, Math.floor(Number(maxAge) || 0)));
  const secure = name === SECURE_COOKIE_NAME ? '; Secure' : '';
  const safeToken = String(token).replace(/[^A-Za-z0-9_-]/g, '');
  return `${name}=${safeToken}; Path=/; Max-Age=${age}${secure}; HttpOnly; SameSite=Lax`;
}

export function buildClearSessionCookie(request) {
  const name = sessionCookieName(request);
  const secure = name === SECURE_COOKIE_NAME ? '; Secure' : '';
  return `${name}=; Path=/; Max-Age=0${secure}; HttpOnly; SameSite=Lax; Expires=Thu, 01 Jan 1970 00:00:00 GMT`;
}

export function getSessionTtlSeconds() {
  return SESSION_TTL_SECONDS;
}
