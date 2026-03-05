import type { ExchangeRequest } from '../options/index.js';

/**
 * Get cookie name and value from request Cookie header.
 */
export function getCookieFromRequest(req: ExchangeRequest): { name: string; value: string } | null {
  const cookieHeader = req.headers.cookie;

  if (!cookieHeader || typeof cookieHeader !== 'string') return null;
  const parts = cookieHeader.split(';').map((s) => s.trim());

  for (const part of parts) {
    const eq = part.indexOf('=');

    if (eq === -1) continue;
    const name = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();

    if (name && value) return { name, value };
  }

  return null;
}
