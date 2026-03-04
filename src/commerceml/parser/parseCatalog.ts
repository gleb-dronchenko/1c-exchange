import type { Buffer } from 'node:buffer';
import type { CommercialInfoCatalog, Catalog, CatalogProduct, CatalogGroup } from '../types.js';
import { defaultParser, toArray } from './xmlParser.js';

export function parseCatalog(xml: string | Buffer): CommercialInfoCatalog | null {
  const str = typeof xml === 'string' ? xml : xml.toString('utf-8');
  const parsed = defaultParser.parse(str);
  const root = parsed?.КоммерческаяИнформация;
  if (!root) return null;
  const result: CommercialInfoCatalog = {
    ВерсияСхемы: root['@_ВерсияСхемы'],
    ДатаФормирования: root['@_ДатаФормирования'],
  };
  if (root.Классификатор) {
    const c = root.Классификатор;
    result.Классификатор = {
      Ид: c['@_Ид'] ?? c.Ид,
      Наименование: c.Наименование,
      Владелец: c.Владелец,
      Группы: c.Группы ? { Группа: toArray(c.Группы.Группа).map(normalizeGroup) } : undefined,
      Категории: c.Категории,
      ЕдиницыИзмерения: c.ЕдиницыИзмерения,
    };
  }
  if (root.Каталог) {
    const catalogs = toArray(root.Каталог);
    result.Каталог =
      catalogs.length === 1 ? normalizeCatalog(catalogs[0]) : catalogs.map(normalizeCatalog);
  }
  return result;
}

function normalizeGroup(g: unknown): CatalogGroup {
  const x = g as Record<string, unknown>;
  return {
    Ид: String(x.Ид ?? x['@_Ид'] ?? ''),
    Наименование: String(x.Наименование ?? ''),
    Группы: x.Группы
      ? { Группа: toArray((x.Группы as { Группа: unknown }).Группа).map(normalizeGroup) }
      : undefined,
  };
}

function normalizeProduct(p: unknown): CatalogProduct {
  const x = p as Record<string, unknown>;
  const baseUnit = x.БазоваяЕдиница as Record<string, string> | undefined;
  return {
    Ид: String(x.Ид ?? x['@_Ид'] ?? ''),
    Артикул: x.Артикул != null ? String(x.Артикул) : undefined,
    Код: x.Код != null ? String(x.Код) : undefined,
    Наименование: String(x.Наименование ?? ''),
    БазоваяЕдиница: baseUnit
      ? {
          Код: baseUnit['@_Код'] ?? baseUnit.Код ?? '',
          НаименованиеПолное: baseUnit['@_НаименованиеПолное'] ?? baseUnit.НаименованиеПолное ?? '',
          МеждународноеСокращение:
            baseUnit['@_МеждународноеСокращение'] ?? baseUnit.МеждународноеСокращение ?? '',
        }
      : undefined,
    Группы: x.Группы ? { Ид: toArray((x.Группы as { Ид: unknown }).Ид).map(String) } : undefined,
    Категория: x.Категория != null ? String(x.Категория) : undefined,
    Описание: x.Описание != null ? String(x.Описание) : undefined,
    Картинка: (() => {
      const arr = toArray(x.Картинка).map((s) => String(s)).filter((s) => s !== '');
      return arr.length > 0 ? arr : undefined;
    })(),
    Страна: x.Страна != null ? String(x.Страна) : undefined,
    СтавкиНалогов: x.СтавкиНалогов
      ? {
          СтавкаНалога: toArray((x.СтавкиНалогов as { СтавкаНалога: unknown }).СтавкаНалога).map(
            (s: unknown) => {
              const t = s as Record<string, unknown>;
              return { Наименование: String(t.Наименование ?? ''), Ставка: Number(t.Ставка ?? 0) };
            }
          ),
        }
      : undefined,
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

function normalizeCatalog(c: unknown): Catalog {
  const x = c as Record<string, unknown>;
  return {
    Ид: String(x.Ид ?? x['@_Ид'] ?? ''),
    ИдКлассификатора: x.ИдКлассификатора != null ? String(x.ИдКлассификатора) : undefined,
    Наименование: x.Наименование != null ? String(x.Наименование) : undefined,
    СодержитТолькоИзменения:
      x['@_СодержитТолькоИзменения'] != null
        ? String(x['@_СодержитТолькоИзменения'])
        : undefined,
    Товары: x.Товары
      ? { Товар: toArray((x.Товары as { Товар: unknown }).Товар).map(normalizeProduct) }
      : undefined,
  };
}
