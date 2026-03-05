import type { CommerceMLOrder } from '../types.js';
import { buildContragent } from './buildContragent.js';
import { buildOrderItem } from './buildOrderItem.js';
import { el } from './el.js';

export function buildDocument(order: CommerceMLOrder): string {
  let out =
    el('Ид', order.Ид) +
    el('Номер', order.Номер) +
    el('Дата', order.Дата) +
    el('ХозОперация', order.ХозОперация) +
    el('Роль', order.Роль) +
    el('Валюта', order.Валюта) +
    el('Курс', order.Курс) +
    el('Сумма', order.Сумма);
  const contragents = order.Контрагенты?.Контрагент
    ? Array.isArray(order.Контрагенты.Контрагент)
      ? order.Контрагенты.Контрагент
      : [order.Контрагенты.Контрагент]
    : [];

  out += '<Контрагенты>';
  for (const c of contragents) {
    out += buildContragent(c);
  }
  out += '</Контрагенты>';
  const items = order.Товары?.Товар
    ? Array.isArray(order.Товары.Товар)
      ? order.Товары.Товар
      : [order.Товары.Товар]
    : [];

  out += '<Товары>';
  for (const t of items) {
    out += buildOrderItem(t);
  }
  out += '</Товары>';
  if (order.Время) out += el('Время', order.Время);
  if (order.Комментарий) out += el('Комментарий', order.Комментарий);
  if (order.ЗначенияРеквизитов) {
    const list = Array.isArray(order.ЗначенияРеквизитов.ЗначениеРеквизита)
      ? order.ЗначенияРеквизитов.ЗначениеРеквизита
      : [order.ЗначенияРеквизитов.ЗначениеРеквизита];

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

  return '<Документ>' + out + '</Документ>';
}
