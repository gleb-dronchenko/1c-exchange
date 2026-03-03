import type { ExchangeResponse } from '../options/index.js';
import { PROTOCOL_LINE_SEP } from './types.js';

/**
 * Send protocol text response (content-type text/plain, lines joined by \n).
 */
export function sendProtocolLines(res: ExchangeResponse, lines: string[]): void {
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.writeHead(200);
  res.end(lines.join(PROTOCOL_LINE_SEP));
}
