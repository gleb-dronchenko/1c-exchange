import type { ExchangeResponse } from '../options/index.js';

/**
 * Send XML body (for mode=query orders response).
 */
export function sendXml(res: ExchangeResponse, xml: string): void {
  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.writeHead(200);
  res.end(xml);
}
