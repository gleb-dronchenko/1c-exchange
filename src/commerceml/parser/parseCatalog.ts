import type { Buffer } from 'node:buffer';

import type { Catalog, CatalogGroup, CatalogProduct, CommercialInfoCatalog } from '../types.js';
import { defaultParser, getArrayFrom, isXmlRecord, safeStr, toArray } from './xmlParser.js';

export function parseCatalog(xml: string | Buffer): CommercialInfoCatalog | null {
  const str = typeof xml === 'string' ? xml : xml.toString('utf-8');
  const parsed: unknown = defaultParser.parse(str);

  if (!isXmlRecord(parsed)) return null;
  const root = parsed.КоммерческаяИнформация;

  if (!isXmlRecord(root)) return null;
  const result: CommercialInfoCatalog = {
    ВерсияСхемы: safeStr(root['@_ВерсияСхемы']),
    ДатаФормирования: safeStr(root['@_ДатаФормирования']),
  };
  const klass = root.Классификатор;

  if (isXmlRecord(klass)) {
    const группаArr = getArrayFrom(klass, 'Группы', 'Группа');

    result.Классификатор = {
      Ид: safeStr(klass['@_Ид'] ?? klass.Ид) ?? '',
      Наименование: safeStr(klass.Наименование) ?? '',
      Владелец: klass.Владелец,
      Группы: группаArr.length > 0 ? { Группа: группаArr.map(normalizeGroup) } : undefined,
      Категории: klass.Категории,
      ЕдиницыИзмерения: klass.ЕдиницыИзмерения,
    };
  }
  const catalogs = toArray(root.Каталог);

  if (catalogs.length > 0) {
    result.Каталог =
      catalogs.length === 1 ? normalizeCatalog(catalogs[0]) : catalogs.map(normalizeCatalog);
  }

  return result;
}

function normalizeGroup(g: unknown): CatalogGroup {
  if (!isXmlRecord(g)) {
    return { Ид: '', Наименование: '' };
  }
  const группаArr = getArrayFrom(g, 'Группы', 'Группа');

  return {
    Ид: String(g.Ид ?? g['@_Ид'] ?? ''),
    Наименование: String(g.Наименование ?? ''),
    Группы: группаArr.length > 0 ? { Группа: группаArr.map(normalizeGroup) } : undefined,
  };
}

function normalizeBaseUnit(
  raw: unknown
): { Код: string; НаименованиеПолное: string; МеждународноеСокращение: string } | undefined {
  if (!isXmlRecord(raw)) return undefined;

  return {
    Код: String(raw['@_Код'] ?? raw.Код ?? ''),
    НаименованиеПолное: String(raw['@_НаименованиеПолное'] ?? raw.НаименованиеПолное ?? ''),
    МеждународноеСокращение: String(
      raw['@_МеждународноеСокращение'] ?? raw.МеждународноеСокращение ?? ''
    ),
  };
}

function normalizeTaxRates(
  arr: unknown[]
): { СтавкаНалога: { Наименование: string; Ставка: number }[] } | undefined {
  if (arr.length === 0) return undefined;
  const items = arr.map((s) => {
    if (!isXmlRecord(s)) return { Наименование: '', Ставка: 0 };

    return {
      Наименование: String(s.Наименование ?? ''),
      Ставка: Number(s.Ставка ?? 0),
    };
  });

  return { СтавкаНалога: items };
}

function normalizeRequisites(
  arr: unknown[]
): { ЗначениеРеквизита: { Наименование: string; Значение: string }[] } | undefined {
  if (arr.length === 0) return undefined;
  const items = arr.map((r) => {
    if (!isXmlRecord(r)) return { Наименование: '', Значение: '' };

    return {
      Наименование: String(r.Наименование ?? ''),
      Значение: String(r.Значение ?? ''),
    };
  });

  return { ЗначениеРеквизита: items };
}

function normalizeProduct(p: unknown): CatalogProduct {
  if (!isXmlRecord(p)) {
    return { Ид: '', Наименование: '' };
  }
  const ставкаArr = getArrayFrom(p, 'СтавкиНалогов', 'СтавкаНалога');
  const реквизитыArr = getArrayFrom(p, 'ЗначенияРеквизитов', 'ЗначениеРеквизита');
  const группыRaw = p.Группы;
  const группыИд =
    isXmlRecord(группыRaw) && группыRaw.Ид != null ? toArray(группыRaw.Ид).map(String) : undefined;
  const картинкаArr = toArray(p.Картинка)
    .map((s) => String(s))
    .filter((s) => s !== '');

  return {
    Ид: String(p.Ид ?? p['@_Ид'] ?? ''),
    Артикул: safeStr(p.Артикул),
    Код: safeStr(p.Код),
    Наименование: String(p.Наименование ?? ''),
    БазоваяЕдиница: normalizeBaseUnit(p.БазоваяЕдиница),
    Группы: группыИд && группыИд.length > 0 ? { Ид: группыИд } : undefined,
    Категория: safeStr(p.Категория),
    Описание: safeStr(p.Описание),
    Картинка: картинкаArr.length > 0 ? картинкаArr : undefined,
    Страна: safeStr(p.Страна),
    СтавкиНалогов: normalizeTaxRates(ставкаArr),
    ЗначенияРеквизитов: normalizeRequisites(реквизитыArr),
  };
}

function normalizeCatalog(c: unknown): Catalog {
  if (!isXmlRecord(c)) {
    return { Ид: '' };
  }
  const товарыArr = getArrayFrom(c, 'Товары', 'Товар');

  return {
    Ид: String(c.Ид ?? c['@_Ид'] ?? ''),
    ИдКлассификатора: safeStr(c.ИдКлассификатора),
    Наименование: safeStr(c.Наименование),
    СодержитТолькоИзменения: safeStr(c['@_СодержитТолькоИзменения']),
    Товары: товарыArr.length > 0 ? { Товар: товарыArr.map(normalizeProduct) } : undefined,
  };
}
