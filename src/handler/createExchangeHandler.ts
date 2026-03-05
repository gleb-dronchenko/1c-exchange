import { handleCatalog } from '../catalog/index.js';
import type { ExchangeOptions, ExchangeRequest, ExchangeResponse } from '../options/index.js';
import { parseExchangeQuery, sendFailure } from '../protocol/index.js';
import { handleSale } from '../sale/index.js';

/**
 * Create an HTTP request handler for 1C exchange (CommerceML 2 protocol).
 */
export function createExchangeHandler(
  options: ExchangeOptions
): (req: ExchangeRequest, res: ExchangeResponse) => Promise<void> {
  return async function exchangeHandler(
    req: ExchangeRequest,
    res: ExchangeResponse
  ): Promise<void> {
    const parsed = parseExchangeQuery(req);

    if (!parsed) {
      sendFailure(res, 'Invalid request: missing or invalid type/mode');

      return;
    }
    if (parsed.type === 'catalog') {
      return handleCatalog(req, res, options);
    }
    if (parsed.type === 'sale') {
      return handleSale(req, res, options);
    }
    sendFailure(res, 'Unknown type');
  };
}
