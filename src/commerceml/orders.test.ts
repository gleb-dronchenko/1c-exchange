import { buildOrdersXml, escapeXml } from './orders/index.js';
import type { CommerceMLOrder } from './types.js';

describe('escapeXml', () => {
  it('escapes ampersand', () => {
    expect(escapeXml('A & B')).toBe('A &amp; B');
  });

  it('escapes less and greater than', () => {
    expect(escapeXml('<tag>')).toBe('&lt;tag&gt;');
  });

  it('escapes quotes', () => {
    expect(escapeXml('"x"')).toBe('&quot;x&quot;');
    expect(escapeXml("'y'")).toBe('&apos;y&apos;');
  });

  it('returns empty string for empty input', () => {
    expect(escapeXml('')).toBe('');
  });
});

describe('buildOrdersXml', () => {
  const minimalOrder: CommerceMLOrder = {
    Ид: '1',
    Номер: '100',
    Дата: '2024-01-15',
    ХозОперация: 'Заказ товара',
    Роль: 'Продавец',
    Валюта: 'RUB',
    Курс: 1,
    Сумма: 1500,
    Контрагенты: {
      Контрагент: [
        {
          Ид: 'cust-1',
          Наименование: 'Test Buyer',
          Роль: 'Покупатель',
        },
      ],
    },
    Товары: {
      Товар: [
        {
          Ид: 'prod-1',
          Наименование: 'Product 1',
          Количество: 2,
          ЦенаЗаЕдиницу: 500,
          Сумма: 1000,
        },
      ],
    },
  };

  it('builds valid XML with one order', () => {
    const xml = buildOrdersXml([minimalOrder]);
    expect(xml).toContain('<?xml version="1.0" encoding="UTF-8"?>');
    expect(xml).toContain('КоммерческаяИнформация');
    expect(xml).toContain('ВерсияСхемы="2.03"');
    expect(xml).toContain('<Документ>');
    expect(xml).toContain('<Ид>1</Ид>');
    expect(xml).toContain('<Номер>100</Номер>');
    expect(xml).toContain('<Контрагент>');
    expect(xml).toContain('<Товар>');
    expect(xml).toContain('</КоммерческаяИнформация>');
  });

  it('builds XML with multiple orders', () => {
    const xml = buildOrdersXml([minimalOrder, { ...minimalOrder, Ид: '2', Номер: '101' }]);
    expect(xml).toContain('<Ид>1</Ид>');
    expect(xml).toContain('<Ид>2</Ид>');
  });

  it('escapes XML special characters', () => {
    const orderWithAmp: CommerceMLOrder = {
      ...minimalOrder,
      Контрагенты: {
        Контрагент: [
          { ...minimalOrder.Контрагенты.Контрагент[0], Наименование: 'A & B Co' },
        ],
      },
    };
    const xml = buildOrdersXml([orderWithAmp]);
    expect(xml).toContain('A &amp; B Co');
  });

  it('accepts custom schema version and date', () => {
    const xml = buildOrdersXml([minimalOrder], {
      schemaVersion: '2.08',
      dateFormed: '2024-02-01',
    });
    expect(xml).toContain('ВерсияСхемы="2.08"');
    expect(xml).toContain('ДатаФормирования="2024-02-01"');
  });
});
