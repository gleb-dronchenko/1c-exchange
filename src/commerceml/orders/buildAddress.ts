import type { OrderContragent } from '../types.js';
import { el } from './el.js';

export function buildAddress(addr: OrderContragent['АдресРегистрации']): string {
  if (!addr) return '';
  let out = '';

  if (addr.Представление) out += el('Представление', addr.Представление);
  if (addr.АдресноеПоле) {
    const fields = Array.isArray(addr.АдресноеПоле) ? addr.АдресноеПоле : [addr.АдресноеПоле];

    for (const f of fields) {
      out += '<АдресноеПоле>' + el('Тип', f.Тип) + el('Значение', f.Значение) + '</АдресноеПоле>';
    }
  }
  if (!out) return '';

  return '<АдресРегистрации>' + out + '</АдресРегистрации>';
}
