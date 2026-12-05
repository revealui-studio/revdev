const UPSTREAM =
  'https://github.com/revealui-studio/revdev/releases/download/studio-latest/latest.json';

export const config = { runtime: 'edge' };

// Keep these values in lockstep with the headers block in apps/releases/vercel.json.
const CONTENT_SECURITY_POLICY = [
  "default-src 'none'",
  "script-src 'none'",
  "style-src 'none'",
  "img-src 'self'",
  "font-src 'none'",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
  'upgrade-insecure-requests',
].join('; ');

const PERMISSIONS_POLICY = [
  'geolocation=()',
  'microphone=()',
  'camera=()',
  'payment=()',
  'usb=()',
].join(', ');

const SECURITY_HEADERS = {
  'Content-Security-Policy': CONTENT_SECURITY_POLICY,
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': PERMISSIONS_POLICY,
  'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
};

/**
 * Baked-in Studio updater URL must return JSON, not a GitHub asset 302.
 * GitHub `studio-latest` stays the authored feed. This host is the stable edge.
 */
export default async function handler() {
  const upstream = await fetch(UPSTREAM, {
    headers: { 'user-agent': 'revealui-studio-releases' },
    redirect: 'follow',
  });
  if (!upstream.ok) {
    return jsonResponse(
      { error: 'updater feed unavailable', status: upstream.status },
      { status: 502 },
    );
  }

  const body = await upstream.text();
  try {
    JSON.parse(body);
  } catch {
    return jsonResponse({ error: 'updater feed was not JSON' }, { status: 502 });
  }

  return jsonResponse(body, {
    status: 200,
    raw: true,
    extraHeaders: {
      'cache-control': 'public, max-age=60, s-maxage=60',
    },
  });
}

function jsonResponse(body, { status = 200, raw = false, extraHeaders = {} } = {}) {
  return new Response(raw ? body : JSON.stringify(body), {
    status,
    headers: {
      ...SECURITY_HEADERS,
      'content-type': 'application/json; charset=utf-8',
      ...extraHeaders,
    },
  });
}
