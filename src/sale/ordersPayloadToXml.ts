import type { CommerceMLOrder } from '../commerceml/types.js';
import { buildOrdersXml } from '../commerceml/orders/index.js';

/**
 * Convert getOrders() result to XML string (passthrough if already string).
 */
export function ordersPayloadToXml(payload: string | CommerceMLOrder[]): string {
  return typeof payload === 'string' ? payload : buildOrdersXml(payload);
}
