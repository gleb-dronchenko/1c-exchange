import type { ExchangeResponse } from '../options/index.js';
import { sendProtocolLines } from './sendProtocolLines.js';

/**
 * Send success for file/import/success steps.
 */
export function sendSuccess(res: ExchangeResponse, extraLines?: string[]): void {
  const lines = ['success', ...(extraLines ?? [])];

  sendProtocolLines(res, lines);
}
