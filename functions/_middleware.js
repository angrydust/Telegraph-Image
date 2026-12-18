const ALLOWED_ROOT_DOMAIN = 'billroy.eu.org';

function isAllowedOrigin(origin) {
  if (!origin) return false;
  try {
    const { protocol, hostname } = new URL(origin);
    if (protocol !== 'https:' && protocol !== 'http:') return false;
    const host = hostname.toLowerCase();
    return host === ALLOWED_ROOT_DOMAIN || host.endsWith(`.${ALLOWED_ROOT_DOMAIN}`);
  } catch {
    return false;
  }
}

function appendVary(headers, value) {
  const existing = headers.get('Vary');
  if (!existing) {
    headers.set('Vary', value);
    return;
  }
  const parts = existing.split(',').map((v) => v.trim().toLowerCase());
  if (!parts.includes(value.toLowerCase())) {
    headers.set('Vary', `${existing}, ${value}`);
  }
}

function applyCorsHeaders(headers, request, origin) {
  const reqHeaders = request.headers.get('Access-Control-Request-Headers');
  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Access-Control-Allow-Credentials', 'true');
  headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS, HEAD');
  headers.set(
    'Access-Control-Allow-Headers',
    reqHeaders || 'Content-Type, Authorization, X-Requested-With'
  );
  headers.set('Access-Control-Max-Age', '86400');
  appendVary(headers, 'Origin');
}

export async function onRequest(context) {
  const { request, next } = context;
  const origin = request.headers.get('Origin');
  const allowed = isAllowedOrigin(origin);

  if (request.method === 'OPTIONS') {
    if (allowed) {
      const headers = new Headers();
      applyCorsHeaders(headers, request, origin);
      return new Response(null, { status: 204, headers });
    }
    return new Response(null, { status: 403 });
  }

  const response = await next();
  const headers = new Headers(response.headers);

  if (allowed) {
    applyCorsHeaders(headers, request, origin);
  } else if (origin) {
    headers.delete('Access-Control-Allow-Origin');
    headers.delete('Access-Control-Allow-Credentials');
    appendVary(headers, 'Origin');
  }

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}
