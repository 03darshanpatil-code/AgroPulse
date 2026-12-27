import app from './index';
import type { Env } from './env';

type EntryEnv = Env & { ALLOWED_ORIGINS?: string };

function normaliseHost(value: string | null): string {
  if (!value) return '';
  try {
    return new URL(value.includes('://') ? value : `https://${value}`).host.toLowerCase();
  } catch {
    return '';
  }
}

/**
 * Entry point for the bundled Worker.
 *
 * The frontend can run behind a reverse proxy (for example the Vercel rewrite
 * for /api/*). In that case the browser sends the public frontend host in
 * Origin, the proxy forwards the same host in X-Forwarded-Host, and this
 * Worker sees its own host in the request URL. When the Origin matches the
 * forwarded host, the request is same-origin from the user's point of view, so
 * the Origin is presented as the Worker's own origin to the app's CSRF check.
 * Extra trusted frontend hosts can be listed in ALLOWED_ORIGINS.
 */
const worker = {
  async fetch(request: Request, env: EntryEnv, ctx: ExecutionContext): Promise<Response> {
    const origin = request.headers.get('origin');
    if (origin) {
      let originHost = '';
      let originValue = '';
      try {
        const parsed = new URL(origin);
        originHost = parsed.host.toLowerCase();
        originValue = parsed.origin.toLowerCase();
      } catch {
        originHost = '';
        originValue = '';
      }
      const forwardedHost = normaliseHost(request.headers.get('x-forwarded-host')?.split(',')[0] ?? null);
      const allowedOrigins = (env.ALLOWED_ORIGINS || '')
        .split(',')
        .map((value) => value.trim().toLowerCase())
        .filter(Boolean);
      const trustedProxyOrigin =
        originHost !== '' &&
        (originHost === forwardedHost ||
          allowedOrigins.includes(originHost) ||
          allowedOrigins.includes(originValue));
      if (trustedProxyOrigin) {
        const requestUrl = new URL(request.url);
        const headers = new Headers(request.headers);
        headers.set('origin', `${requestUrl.protocol}//${requestUrl.host}`);
        request = new Request(request, { headers });
      }
    }
    return app.fetch(request, env, ctx);
  },
};

export default worker;
