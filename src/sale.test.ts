import type { CommerceMLOrder } from './commerceml/types.js';
import { ordersPayloadToXml } from './sale/index.js';

describe('ordersPayloadToXml', () => {
  it('returns string as-is when payload is string', () => {
    const xml = '<КоммерческаяИнформация></КоммерческаяИнформация>';

    expect(ordersPayloadToXml(xml)).toBe(xml);
  });

  it('builds XML when payload is array of orders', () => {
    const orders: CommerceMLOrder[] = [
      {
        Ид: '1',
        Номер: '1',
        Дата: '2024-01-01',
        ХозОперация: 'Заказ товара',
        Роль: 'Продавец',
        Валюта: 'RUB',
        Курс: 1,
        Сумма: 100,
        Контрагенты: { Контрагент: [{ Ид: 'c1', Наименование: 'Buyer', Роль: 'Покупатель' }] },
        Товары: {
          Товар: [{ Ид: 'p1', Наименование: 'P', Количество: 1, ЦенаЗаЕдиницу: 100, Сумма: 100 }],
        },
      },
    ];
    const xml = ordersPayloadToXml(orders);

    expect(xml).toContain('КоммерческаяИнформация');
    expect(xml).toContain('<Ид>1</Ид>');
  });

  it('returns empty document when payload is empty array', () => {
    const xml = ordersPayloadToXml([]);

    expect(xml).toContain('КоммерческаяИнформация');
    expect(xml).toContain('ВерсияСхемы');
  });
});
