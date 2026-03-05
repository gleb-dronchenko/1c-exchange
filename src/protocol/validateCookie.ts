import type { ExchangeRequest } from '../options/index.js';
import { getCookieFromRequest } from './getCookieFromRequest.js';

/**
 * Validate that request has the cookie that was issued during CheckAuth.
 */
export function validateCookie(
  req: ExchangeRequest,
  expectedCookie: { cookieName: string; cookieValue: string }
): boolean {
  const sent = getCookieFromRequest(req);

  if (!sent) return false;

  return sent.name === expectedCookie.cookieName && sent.value === expectedCookie.cookieValue;
}
