import type { CommerceMLOrder } from '../types.js';
import { buildDocument } from './buildDocument.js';
import { escapeXml } from './escapeXml.js';

const XML_DECL = '<?xml version="1.0" encoding="UTF-8"?>';
const NS = 'urn:1C.ru:commerceml_2';
const NS_XSI = 'http://www.w3.org/2001/XMLSchema-instance';

/**
 * Build CommerceML 2 orders XML from array of order objects.
 */
export function buildOrdersXml(
  orders: CommerceMLOrder[],
  options?: { schemaVersion?: string; dateFormed?: string }
): string {
  const version = options?.schemaVersion ?? '2.03';
  const dateFormed = options?.dateFormed ?? new Date().toISOString().slice(0, 10);
  let body = '';

  for (const order of orders) {
    body += buildDocument(order);
  }

  return (
    XML_DECL +
    '\n' +
    `<КоммерческаяИнформация xmlns="${NS}" xmlns:xsi="${NS_XSI}" ВерсияСхемы="${escapeXml(version)}" ДатаФормирования="${escapeXml(dateFormed)}">` +
    body +
    '</КоммерческаяИнформация>'
  );
}
