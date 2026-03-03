import type { ExchangeResponse } from '../options/index.js';
import { sendProtocolLines } from './sendProtocolLines.js';

/**
 * Send progress for import step (1C will repeat the request).
 */
export function sendProgress(res: ExchangeResponse, progressMessage: string): void {
  sendProtocolLines(res, ['progress', progressMessage]);
}
