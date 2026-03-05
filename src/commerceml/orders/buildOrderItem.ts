import type { CommerceMLOrder } from '../types.js';
import { el } from './el.js';

export function buildOrderItem(item: CommerceMLOrder['Товары']['Товар'][number]): string {
  let out =
    el('Ид', item.Ид) +
    el('Наименование', item.Наименование) +
    el('Количество', item.Количество) +
    el('ЦенаЗаЕдиницу', item.ЦенаЗаЕдиницу) +
    el('Сумма', item.Сумма);

  if (item.Единица) out += el('Единица', item.Единица);
  if (item.ЗначенияРеквизитов) {
    const list = Array.isArray(item.ЗначенияРеквизитов.ЗначениеРеквизита)
      ? item.ЗначенияРеквизитов.ЗначениеРеквизита
      : [item.ЗначенияРеквизитов.ЗначениеРеквизита];

    out += '<ЗначенияРеквизитов>';
    for (const r of list) {
      out +=
        '<ЗначениеРеквизита>' +
        el('Наименование', r.Наименование) +
        el('Значение', r.Значение) +
        '</ЗначениеРеквизита>';
    }
    out += '</ЗначенияРеквизитов>';
  }

  return '<Товар>' + out + '</Товар>';
}
