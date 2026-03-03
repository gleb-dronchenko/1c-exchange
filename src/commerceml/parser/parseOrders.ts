import type { Buffer } from 'node:buffer';
import type { CommerceMLOrder, OrderContragent, OrderItem } from '../types.js';
import { defaultParser, toArray } from './xmlParser.js';

/**
 * Parse CommerceML orders XML (КоммерческаяИнформация with Документ elements) into CommerceMLOrder[].
 */
export function parseOrders(xml: string | Buffer): CommerceMLOrder[] {
  const str = typeof xml === 'string' ? xml : xml.toString('utf-8');
  const parsed = defaultParser.parse(str);
  const root = parsed?.КоммерческаяИнформация;
  if (!root?.Документ) return [];
  const docs = toArray(root.Документ);
  return docs.map(normalizeOrder);
}

function normalizeOrder(d: unknown): CommerceMLOrder {
  const x = d as Record<string, unknown>;
  const contragents = x.Контрагенты
    ? toArray((x.Контрагенты as { Контрагент: unknown }).Контрагент).map(normalizeContragent)
    : [];
  const items = x.Товары
    ? toArray((x.Товары as { Товар: unknown }).Товар).map(normalizeOrderItem)
    : [];
  const reqRequisites = x.ЗначенияРеквизитов
    ? toArray(
        (x.ЗначенияРеквизитов as { ЗначениеРеквизита: unknown }).ЗначениеРеквизита
      ).map((r: unknown) => {
        const t = r as Record<string, unknown>;
        return { Наименование: String(t.Наименование ?? ''), Значение: String(t.Значение ?? '') };
      })
    : undefined;
  return {
    Ид: String(x.Ид ?? ''),
    Номер: String(x.Номер ?? ''),
    Дата: String(x.Дата ?? ''),
    ХозОперация: String(x.ХозОперация ?? ''),
    Роль: String(x.Роль ?? ''),
    Валюта: String(x.Валюта ?? ''),
    Курс: Number(x.Курс ?? 1),
    Сумма: Number(x.Сумма ?? 0),
    Контрагенты: { Контрагент: contragents },
    Товары: { Товар: items },
    ЗначенияРеквизитов: reqRequisites?.length
      ? { ЗначениеРеквизита: reqRequisites }
      : undefined,
    Время: x.Время != null ? String(x.Время) : undefined,
    Комментарий: x.Комментарий != null ? String(x.Комментарий) : undefined,
  };
}

function normalizeContragent(c: unknown): OrderContragent {
  const x = c as Record<string, unknown>;
  const addr = x.АдресРегистрации as Record<string, unknown> | undefined;
  const addressFields = addr?.АдресноеПоле
    ? toArray(addr.АдресноеПоле).map((f: unknown) => {
        const t = f as Record<string, unknown>;
        return { Тип: String(t.Тип ?? ''), Значение: String(t.Значение ?? '') };
      })
    : undefined;
  const contacts = x.Контакты
    ? toArray((x.Контакты as { Контакт: unknown }).Контакт).map((k: unknown) => {
        const t = k as Record<string, unknown>;
        return { Тип: String(t.Тип ?? ''), Значение: String(t.Значение ?? '') };
      })
    : undefined;
  return {
    Ид: String(x.Ид ?? ''),
    Наименование: String(x.Наименование ?? ''),
    Роль: String(x.Роль ?? ''),
    ПолноеНаименование: x.ПолноеНаименование != null ? String(x.ПолноеНаименование) : undefined,
    Фамилия: x.Фамилия != null ? String(x.Фамилия) : undefined,
    Имя: x.Имя != null ? String(x.Имя) : undefined,
    АдресРегистрации:
      addr || addressFields
        ? { Представление: addr?.Представление as string | undefined, АдресноеПоле: addressFields }
        : undefined,
    Контакты: contacts?.length ? { Контакт: contacts } : undefined,
    Представление: x.Представление != null ? String(x.Представление) : undefined,
  };
}

function normalizeOrderItem(t: unknown): OrderItem {
  const x = t as Record<string, unknown>;
  const reqRequisites = x.ЗначенияРеквизитов
    ? toArray(
        (x.ЗначенияРеквизитов as { ЗначениеРеквизита: unknown }).ЗначениеРеквизита
      ).map((r: unknown) => {
        const rr = r as Record<string, unknown>;
        return { Наименование: String(rr.Наименование ?? ''), Значение: String(rr.Значение ?? '') };
      })
    : undefined;
  return {
    Ид: String(x.Ид ?? ''),
    Наименование: String(x.Наименование ?? ''),
    Количество: Number(x.Количество ?? 0),
    ЦенаЗаЕдиницу: Number(x.ЦенаЗаЕдиницу ?? 0),
    Сумма: Number(x.Сумма ?? 0),
    Единица: x.Единица != null ? String(x.Единица) : undefined,
    ЗначенияРеквизитов: reqRequisites?.length
      ? { ЗначениеРеквизита: reqRequisites }
      : undefined,
  };
}
