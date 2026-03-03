import type { ExchangeResponse } from '../options/index.js';
import { sendProtocolLines } from './sendProtocolLines.js';

/**
 * Send failure response (first line "failure", then error message lines).
 */
export function sendFailure(res: ExchangeResponse, message: string): void {
  sendProtocolLines(res, ['failure', message]);
}
