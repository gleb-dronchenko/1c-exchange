import type { Buffer } from 'node:buffer';
import type { CommercialInfoOffers, OffersPackage, Offer } from '../types.js';
import { defaultParser, toArray } from './xmlParser.js';

export function parseOffers(xml: string | Buffer): CommercialInfoOffers | null {
  const str = typeof xml === 'string' ? xml : xml.toString('utf-8');
  const parsed = defaultParser.parse(str);
  const root = parsed?.КоммерческаяИнформация;
  if (!root) return null;
  const result: CommercialInfoOffers = {
    ВерсияСхемы: root['@_ВерсияСхемы'],
    ДатаФормирования: root['@_ДатаФормирования'],
  };
  if (root.ПакетПредложений) {
    const packages = toArray(root.ПакетПредложений);
    result.ПакетПредложений =
      packages.length === 1 ? normalizeOffersPackage(packages[0]) : packages.map(normalizeOffersPackage);
  }
  return result;
}

function normalizeOffer(o: unknown): Offer {
  const x = o as Record<string, unknown>;
  const warehouses = x.Склад as { Склад?: unknown } | undefined;
  const warehouseList = warehouses?.Склад
    ? toArray(warehouses.Склад).map((w: unknown) => {
        const t = w as Record<string, unknown>;
        return { Ид: String(t['@_Ид'] ?? t.Ид ?? ''), Количество: Number(t.Количество ?? 0) };
      })
    : undefined;
  return {
    Ид: String(x.Ид ?? x['@_Ид'] ?? ''),
    ИдТовара: x.ИдТовара != null ? String(x.ИдТовара) : undefined,
    Количество: x.Количество != null ? Number(x.Количество) : undefined,
    Цена: x.Цена != null ? Number(x.Цена) : undefined,
    ЦенаЗаЕдиницу: x.ЦенаЗаЕдиницу != null ? Number(x.ЦенаЗаЕдиницу) : undefined,
    Склад: warehouseList,
    Картинка: (() => {
      const arr = toArray(x.Картинка).map((s) => String(s)).filter((s) => s !== '');
      return arr.length > 0 ? arr : undefined;
    })(),
    ЗначенияРеквизитов: x.ЗначенияРеквизитов
      ? {
          ЗначениеРеквизита: toArray(
            (x.ЗначенияРеквизитов as { ЗначениеРеквизита: unknown }).ЗначениеРеквизита
          ).map((r: unknown) => {
            const t = r as Record<string, unknown>;
            return { Наименование: String(t.Наименование ?? ''), Значение: String(t.Значение ?? '') };
          }),
        }
      : undefined,
  };
}

function normalizeOffersPackage(p: unknown): OffersPackage {
  const x = p as Record<string, unknown>;
  return {
    Ид: x.Ид != null ? String(x.Ид) : x['@_Ид'] != null ? String(x['@_Ид']) : undefined,
    ИдКаталога: x.ИдКаталога != null ? String(x.ИдКаталога) : undefined,
    Наименование: x.Наименование != null ? String(x.Наименование) : undefined,
    Владелец: x.Владелец,
    Предложения: x.Предложения
      ? {
          Предложение: toArray((x.Предложения as { Предложение: unknown }).Предложение).map(
            normalizeOffer
          ),
        }
      : undefined,
  };
}
