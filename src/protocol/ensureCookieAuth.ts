import type { ExchangeRequest, ExchangeResponse } from '../options/index.js';
import { sendFailure } from './sendFailure.js';

/**
 * If cookieAuth is provided, run it and return true only when it resolves to true.
 * Otherwise return true. On false, send failure response and return false.
 */
export async function ensureCookieAuth(
  req: ExchangeRequest,
  res: ExchangeResponse,
  cookieAuth: ((req: ExchangeRequest) => Promise<boolean>) | undefined
): Promise<boolean> {
  if (!cookieAuth) return true;
  const ok = await cookieAuth(req);

  if (!ok) {
    sendFailure(res, 'Invalid or missing cookie');

    return false;
  }

  return true;
}
