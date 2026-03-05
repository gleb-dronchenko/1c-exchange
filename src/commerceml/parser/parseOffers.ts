import type { Buffer } from 'node:buffer';

import type { CommercialInfoOffers, Offer, OffersPackage } from '../types.js';
import {
  defaultParser,
  getArrayFrom,
  isXmlRecord,
  safeNum,
  safeStr,
  toArray,
} from './xmlParser.js';

export function parseOffers(xml: string | Buffer): CommercialInfoOffers | null {
  const str = typeof xml === 'string' ? xml : xml.toString('utf-8');
  const parsed: unknown = defaultParser.parse(str);

  if (!isXmlRecord(parsed)) return null;
  const root = parsed.КоммерческаяИнформация;

  if (!isXmlRecord(root)) return null;
  const result: CommercialInfoOffers = {
    ВерсияСхемы: safeStr(root['@_ВерсияСхемы']),
    ДатаФормирования: safeStr(root['@_ДатаФормирования']),
  };
  const packages = toArray(root.ПакетПредложений);

  if (packages.length > 0) {
    result.ПакетПредложений =
      packages.length === 1
        ? normalizeOffersPackage(packages[0])
        : packages.map(normalizeOffersPackage);
  }

  return result;
}

function normalizeOffer(o: unknown): Offer {
  if (!isXmlRecord(o)) {
    return { Ид: '' };
  }
  const warehousesRaw = o.Склад;
  const warehouseList =
    isXmlRecord(warehousesRaw) && warehousesRaw.Склад != null
      ? toArray(warehousesRaw.Склад).map((w) => {
          if (!isXmlRecord(w)) return { Ид: '', Количество: 0 };

          return {
            Ид: String(w['@_Ид'] ?? w.Ид ?? ''),
            Количество: Number(w.Количество ?? 0),
          };
        })
      : undefined;
  const реквизитыArr = getArrayFrom(o, 'ЗначенияРеквизитов', 'ЗначениеРеквизита');
  const картинкаArr = toArray(o.Картинка)
    .map((s) => String(s))
    .filter((s) => s !== '');

  return {
    Ид: String(o.Ид ?? o['@_Ид'] ?? ''),
    ИдТовара: safeStr(o.ИдТовара),
    Количество: safeNum(o.Количество),
    Цена: safeNum(o.Цена),
    ЦенаЗаЕдиницу: safeNum(o.ЦенаЗаЕдиницу),
    Склад: warehouseList,
    Картинка: картинкаArr.length > 0 ? картинкаArr : undefined,
    ЗначенияРеквизитов:
      реквизитыArr.length > 0
        ? {
            ЗначениеРеквизита: реквизитыArr.map((r) => {
              if (!isXmlRecord(r)) return { Наименование: '', Значение: '' };

              return {
                Наименование: String(r.Наименование ?? ''),
                Значение: String(r.Значение ?? ''),
              };
            }),
          }
        : undefined,
  };
}

function normalizeOffersPackage(p: unknown): OffersPackage {
  if (!isXmlRecord(p)) {
    return {};
  }
  const предложенияArr = getArrayFrom(p, 'Предложения', 'Предложение');

  return {
    Ид: safeStr(p.Ид) ?? safeStr(p['@_Ид']),
    ИдКаталога: safeStr(p.ИдКаталога),
    Наименование: safeStr(p.Наименование),
    Владелец: p.Владелец,
    Предложения:
      предложенияArr.length > 0 ? { Предложение: предложенияArr.map(normalizeOffer) } : undefined,
  };
}
