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
