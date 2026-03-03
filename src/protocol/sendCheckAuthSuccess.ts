import type { ExchangeResponse } from '../options/index.js';
import { sendProtocolLines } from './sendProtocolLines.js';

/**
 * Send success response for CheckAuth: success, cookie name, cookie value.
 */
export function sendCheckAuthSuccess(
  res: ExchangeResponse,
  cookieName: string,
  cookieValue: string
): void {
  sendProtocolLines(res, ['success', cookieName, cookieValue]);
}
