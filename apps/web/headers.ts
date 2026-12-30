/**
 * What the browser may do on this site. Anything that isn't listed here is refused, so even a
 * script that somehow got into the page couldn't load or send anything elsewhere.
 *
 * The browser tests run with these rules too. On the real site a CloudFront Function adds them,
 * which is in `infra/`.
 */
const CONTENT_SECURITY_POLICY = {
  'default-src': ["'none'"],
  'script-src': ["'self'"],
  'style-src': ["'self'"],
  'font-src': ["'self'"],
  // MapLibre's styles hold a few pictures of their own.
  'img-src': ["'self'", 'data:'],
  'connect-src': ["'self'", 'https://tiles.openfreemap.org'],
  // The map is worked out in the background.
  'worker-src': ["'self'"],
  'base-uri': ["'none'"],
  'form-action': ["'none'"],
  'frame-ancestors': ["'none'"],
};

export const SECURITY_HEADERS: Readonly<Record<string, string>> = {
  'content-security-policy': Object.entries(CONTENT_SECURITY_POLICY)
    .map(([what, sources]) => `${what} ${sources.join(' ')}`)
    .join('; '),
  'cross-origin-opener-policy': 'same-origin',
  'permissions-policy': 'camera=(), geolocation=(), microphone=(), payment=(), usb=()',
};
