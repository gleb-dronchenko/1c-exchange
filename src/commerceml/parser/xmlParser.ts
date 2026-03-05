import { XMLParser } from 'fast-xml-parser';

export const defaultParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  isArray: (name) => {
    const arrays = [
      'Группа',
      'Товар',
      'Каталог',
      'Предложение',
      'ПакетПредложений',
      'ЗначениеРеквизита',
      'СтавкаНалога',
      'ЕдиницаИзмерения',
      'Документ',
      'Контрагент',
      'АдресноеПоле',
      'Контакт',
      'Картинка',
    ];

    return arrays.includes(name);
  },
});

export function toArray<T>(v: T | T[] | undefined): T[] {
  if (v === undefined || v === null) return [];

  return Array.isArray(v) ? v : [v];
}

export function isXmlRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === 'object' && v !== null && !Array.isArray(v);
}

export function safeStr(v: unknown): string | undefined {
  return v == null ? undefined : String(v);
}

export function safeNum(v: unknown): number | undefined {
  if (v == null) return undefined;
  const n = Number(v);

  return Number.isNaN(n) ? undefined : n;
}

/** Get array from obj[key] or from obj[key][subKey] when subKey is provided. */
export function getArrayFrom(
  obj: Record<string, unknown>,
  key: string,
  subKey?: string
): unknown[] {
  const v = obj[key];

  if (subKey !== undefined) {
    if (!isXmlRecord(v)) return [];

    return toArray(v[subKey]);
  }

  return toArray(v);
}
