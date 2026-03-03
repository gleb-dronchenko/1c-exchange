/**
 * 1c-exchange — Node.js library for 1C data exchange via CommerceML 2.
 * @packageDocumentation
 */

export { createExchangeHandler } from './handler/index.js';
export type { ExchangeOptions, ExchangeRequest, ExchangeResponse, AuthResult, ImportResult } from './options/index.js';
export { getImportProgressMessage } from './options/index.js';
export { toErrorMessage, readRequestBody } from './request/index.js';
export { ordersPayloadToXml } from './sale/index.js';
export type {
  CommerceMLOrder,
  OrderItem,
  OrderContragent,
  OrderAddress,
  CommercialInfoCatalog,
  CommercialInfoOffers,
} from './commerceml/types.js';
export { parseCatalog, parseOffers, parseOrders } from './commerceml/parser/index.js';
export { buildOrdersXml, escapeXml } from './commerceml/orders/index.js';
