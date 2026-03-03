import type { ExchangeResponse } from '../options/index.js';
import { sendProtocolLines } from './sendProtocolLines.js';

/**
 * Send Init response: file_limit=<n>, zip=yes|no.
 */
export function sendInitSuccess(res: ExchangeResponse, fileLimit: number, zip: boolean): void {
  sendProtocolLines(res, [`file_limit=${fileLimit}`, `zip=${zip ? 'yes' : 'no'}`]);
}
