export function securityHeaders(production = true) {
  const policies = [
    "default-src 'self'", "base-uri 'self'", "object-src 'none'", "frame-ancestors 'none'",
    "form-action 'self'", "worker-src 'self' blob:", "img-src 'self' data: blob:",
    "font-src 'self' data:", "style-src 'self' 'unsafe-inline'",
    "script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'" + (production ? '' : " 'unsafe-eval'"),
    "connect-src 'self'" + (production ? '' : ' ws: wss:'),
  ];
  return [
    { key: 'Content-Security-Policy', value: policies.join('; ') },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=()' },
    ...(production ? [{ key: 'Strict-Transport-Security', value: 'max-age=31536000' }] : []),
  ];
}

