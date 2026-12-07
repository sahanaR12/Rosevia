const LOCAL_DEV_ORIGINS = new Set(['http://localhost:5173', 'http://127.0.0.1:5173']);

export function getAllowedOrigins(): Set<string> {
  const allowed = new Set<string>();
  const appUrl = Deno.env.get('APP_URL')?.trim();
  if (appUrl) {
    try {
      allowed.add(new URL(appUrl).origin);
    } catch {
      // Ignore malformed APP_URL
    }
  }
  const extraOrigins = Deno.env.get('ALLOWED_ORIGINS')?.split(',') ?? [];
  for (const raw of extraOrigins) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    try {
      allowed.add(new URL(trimmed).origin);
    } catch {
      // Ignore invalid origin
    }
  }
  const appEnv = Deno.env.get('APP_ENV') ?? 'local';
  if (appEnv !== 'production') {
    for (const devOrigin of LOCAL_DEV_ORIGINS) {
      allowed.add(devOrigin);
    }
  }
  return allowed;
}

export function buildCorsHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get('origin') ?? '';
  const allowed = getAllowedOrigins();
  const allowOrigin = origin && allowed.has(origin) ? origin : '';

  const headers: Record<string, string> = {
    'Access-Control-Allow-Headers':
      'authorization, x-client-info, apikey, content-type, x-guest-token',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  };
  if (allowOrigin) {
    headers['Access-Control-Allow-Origin'] = allowOrigin;
  }
  return headers;
}

export function jsonResponse(req: Request, body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json',
      ...buildCorsHeaders(req),
    },
  });
}
