/**
 * 1c-exchange — Node.js library for 1C data exchange via CommerceML 2.
 * @packageDocumentation
 */

export {
  ATTACHMENT_EXTENSIONS,
  getAttachmentExtensions,
  getMimeFromRequest,
  isAttachmentByFilename,
} from './attachments/index.js';
export { buildOrdersXml, escapeXml } from './commerceml/orders/index.js';
export { parseCatalog, parseOffers, parseOrders } from './commerceml/parser/index.js';
export type {
  CommerceMLOrder,
  CommercialInfoCatalog,
  CommercialInfoOffers,
  OrderAddress,
  OrderContragent,
  OrderItem,
} from './commerceml/types.js';
export { createExchangeHandler } from './handler/index.js';
export type {
  AuthResult,
  ExchangeOptions,
  ExchangeRequest,
  ExchangeResponse,
  ImportResult,
} from './options/index.js';
export { getImportProgressMessage } from './options/index.js';
export { BodyTooLargeError, readRequestBody, toErrorMessage } from './request/index.js';
export { ordersPayloadToXml } from './sale/index.js';
export { isXmlEntryPath, isZipBuffer, unpackZipToEntries, ZipUnpackError } from './zip/index.js';
