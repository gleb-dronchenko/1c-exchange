import type { Buffer } from 'node:buffer';

import type { CommerceMLOrder, OrderContragent, OrderItem } from '../types.js';
import { defaultParser, getArrayFrom, isXmlRecord, safeStr, toArray } from './xmlParser.js';

/**
 * Parse CommerceML orders XML (КоммерческаяИнформация with Документ elements) into CommerceMLOrder[].
 */
export function parseOrders(xml: string | Buffer): CommerceMLOrder[] {
  const str = typeof xml === 'string' ? xml : xml.toString('utf-8');
  const parsed: unknown = defaultParser.parse(str);

  if (!isXmlRecord(parsed)) return [];
  const root = parsed.КоммерческаяИнформация;

  if (!isXmlRecord(root) || root.Документ == null) return [];
  const docs = toArray(root.Документ);

  return docs.map(normalizeOrder);
}

function normalizeOrder(d: unknown): CommerceMLOrder {
  if (!isXmlRecord(d)) {
    return {
      Ид: '',
      Номер: '',
      Дата: '',
      ХозОперация: '',
      Роль: '',
      Валюта: '',
      Курс: 1,
      Сумма: 0,
      Контрагенты: { Контрагент: [] },
      Товары: { Товар: [] },
    };
  }
  const contragents = getArrayFrom(d, 'Контрагенты', 'Контрагент').map(normalizeContragent);
  const items = getArrayFrom(d, 'Товары', 'Товар').map(normalizeOrderItem);
  const reqRequisites = getArrayFrom(d, 'ЗначенияРеквизитов', 'ЗначениеРеквизита').map((r) => {
    if (!isXmlRecord(r)) return { Наименование: '', Значение: '' };

    return { Наименование: String(r.Наименование ?? ''), Значение: String(r.Значение ?? '') };
  });

  return {
    Ид: String(d.Ид ?? ''),
    Номер: String(d.Номер ?? ''),
    Дата: String(d.Дата ?? ''),
    ХозОперация: String(d.ХозОперация ?? ''),
    Роль: String(d.Роль ?? ''),
    Валюта: String(d.Валюта ?? ''),
    Курс: Number(d.Курс ?? 1),
    Сумма: Number(d.Сумма ?? 0),
    Контрагенты: { Контрагент: contragents },
    Товары: { Товар: items },
    ЗначенияРеквизитов: reqRequisites.length > 0 ? { ЗначениеРеквизита: reqRequisites } : undefined,
    Время: safeStr(d.Время),
    Комментарий: safeStr(d.Комментарий),
  };
}

function normalizeContragent(c: unknown): OrderContragent {
  if (!isXmlRecord(c)) {
    return { Ид: '', Наименование: '', Роль: '' };
  }
  const addr = c.АдресРегистрации;
  const addressFields =
    isXmlRecord(addr) && addr.АдресноеПоле != null
      ? toArray(addr.АдресноеПоле).map((f) => {
          if (!isXmlRecord(f)) return { Тип: '', Значение: '' };

          return { Тип: String(f.Тип ?? ''), Значение: String(f.Значение ?? '') };
        })
      : undefined;
  const contacts = getArrayFrom(c, 'Контакты', 'Контакт').map((k) => {
    if (!isXmlRecord(k)) return { Тип: '', Значение: '' };

    return { Тип: String(k.Тип ?? ''), Значение: String(k.Значение ?? '') };
  });
  const addrPresentation =
    isXmlRecord(addr) && addr.Представление != null ? String(addr.Представление) : undefined;

  return {
    Ид: String(c.Ид ?? ''),
    Наименование: String(c.Наименование ?? ''),
    Роль: String(c.Роль ?? ''),
    ПолноеНаименование: safeStr(c.ПолноеНаименование),
    Фамилия: safeStr(c.Фамилия),
    Имя: safeStr(c.Имя),
    АдресРегистрации:
      addr != null || (addressFields != null && addressFields.length > 0)
        ? { Представление: addrPresentation, АдресноеПоле: addressFields }
        : undefined,
    Контакты: contacts.length > 0 ? { Контакт: contacts } : undefined,
    Представление: safeStr(c.Представление),
  };
}

function normalizeOrderItem(t: unknown): OrderItem {
  if (!isXmlRecord(t)) {
    return {
      Ид: '',
      Наименование: '',
      Количество: 0,
      ЦенаЗаЕдиницу: 0,
      Сумма: 0,
    };
  }
  const reqRequisites = getArrayFrom(t, 'ЗначенияРеквизитов', 'ЗначениеРеквизита').map((r) => {
    if (!isXmlRecord(r)) return { Наименование: '', Значение: '' };

    return { Наименование: String(r.Наименование ?? ''), Значение: String(r.Значение ?? '') };
  });

  return {
    Ид: String(t.Ид ?? ''),
    Наименование: String(t.Наименование ?? ''),
    Количество: Number(t.Количество ?? 0),
    ЦенаЗаЕдиницу: Number(t.ЦенаЗаЕдиницу ?? 0),
    Сумма: Number(t.Сумма ?? 0),
    Единица: safeStr(t.Единица),
    ЗначенияРеквизитов: reqRequisites.length > 0 ? { ЗначениеРеквизита: reqRequisites } : undefined,
  };
}
