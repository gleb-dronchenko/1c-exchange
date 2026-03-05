import type { OrderContragent } from '../types.js';
import { buildAddress } from './buildAddress.js';
import { el } from './el.js';

export function buildContragent(c: OrderContragent): string {
  let out = el('Ид', c.Ид) + el('Наименование', c.Наименование) + el('Роль', c.Роль);

  if (c.ПолноеНаименование) out += el('ПолноеНаименование', c.ПолноеНаименование);
  if (c.Фамилия) out += el('Фамилия', c.Фамилия);
  if (c.Имя) out += el('Имя', c.Имя);
  if (c.АдресРегистрации) out += buildAddress(c.АдресРегистрации);
  if (c.Контакты?.Контакт) {
    const contacts = Array.isArray(c.Контакты.Контакт) ? c.Контакты.Контакт : [c.Контакты.Контакт];

    out += '<Контакты>';
    for (const k of contacts) {
      out += '<Контакт>' + el('Тип', k.Тип) + el('Значение', k.Значение) + '</Контакт>';
    }
    out += '</Контакты>';
  }

  return '<Контрагент>' + out + '</Контрагент>';
}
