import { parseCatalog, parseOffers } from './parser/index.js';

describe('parseCatalog', () => {
  it('returns null for non-CommerceML root', () => {
    expect(parseCatalog('<root><x/></root>')).toBeNull();
  });

  it('parses minimal CommercialInfo catalog', () => {
    const xml = `<?xml version="1.0"?>
    <КоммерческаяИнформация xmlns="urn:1C.ru:commerceml_2" ВерсияСхемы="2.08" ДатаФормирования="2024-01-01">
      <Каталог Ид="cat-1">
        <Товары>
          <Товар>
            <Ид>p1</Ид>
            <Наименование>Product 1</Наименование>
          </Товар>
        </Товары>
      </Каталог>
    </КоммерческаяИнформация>`;
    const out = parseCatalog(xml);

    expect(out).not.toBeNull();
    expect(out!.ВерсияСхемы).toBe('2.08');
    expect(out!.Каталог).toBeDefined();
    const cat = Array.isArray(out!.Каталог) ? out!.Каталог[0] : out!.Каталог;

    expect(cat).toBeDefined();
    if (!cat) return;
    expect(cat.Ид).toBe('cat-1');
    expect(cat.Товары?.Товар).toHaveLength(1);
    expect(cat.Товары!.Товар[0].Ид).toBe('p1');
    expect(cat.Товары!.Товар[0].Наименование).toBe('Product 1');
  });

  it('parses Картинка as string[] from tag value (one or multiple)', () => {
    const xml = `<?xml version="1.0"?>
    <КоммерческаяИнформация xmlns="urn:1C.ru:commerceml_2" ВерсияСхемы="2.08">
      <Каталог Ид="cat-1">
        <Товары>
          <Товар>
            <Ид>p1</Ид>
            <Наименование>Product 1</Наименование>
            <Картинка>import_files/f8/photo.jpg</Картинка>
          </Товар>
          <Товар>
            <Ид>p2</Ид>
            <Наименование>Product 2</Наименование>
            <Картинка>import_files/a/img1.png</Картинка>
            <Картинка>import_files/a/img2.png</Картинка>
          </Товар>
        </Товары>
      </Каталог>
    </КоммерческаяИнформация>`;
    const out = parseCatalog(xml);

    expect(out).not.toBeNull();
    const cat = Array.isArray(out!.Каталог) ? out!.Каталог[0] : out!.Каталог;

    expect(cat?.Товары?.Товар).toHaveLength(2);
    expect(cat!.Товары!.Товар[0].Картинка).toEqual(['import_files/f8/photo.jpg']);
    expect(cat!.Товары!.Товар[1].Картинка).toEqual([
      'import_files/a/img1.png',
      'import_files/a/img2.png',
    ]);
  });
});

describe('parseOffers', () => {
  it('returns null for non-CommerceML root', () => {
    expect(parseOffers('<root><x/></root>')).toBeNull();
  });

  it('parses minimal OffersPackage', () => {
    const xml = `<?xml version="1.0"?>
    <КоммерческаяИнформация xmlns="urn:1C.ru:commerceml_2" ВерсияСхемы="2.08">
      <ПакетПредложений Ид="pack-1">
        <Предложения>
          <Предложение Ид="offer-1">
            <ИдТовара>p1</ИдТовара>
            <Количество>10</Количество>
            <ЦенаЗаЕдиницу>100</ЦенаЗаЕдиницу>
          </Предложение>
        </Предложения>
      </ПакетПредложений>
    </КоммерческаяИнформация>`;
    const out = parseOffers(xml);

    expect(out).not.toBeNull();
    expect(out!.ПакетПредложений).toBeDefined();
    const pack = Array.isArray(out!.ПакетПредложений)
      ? out!.ПакетПредложений[0]
      : out!.ПакетПредложений;

    expect(pack).toBeDefined();
    if (!pack) return;
    expect(pack.Предложения?.Предложение).toHaveLength(1);
    const offer = Array.isArray(pack.Предложения!.Предложение)
      ? pack.Предложения!.Предложение[0]
      : pack.Предложения!.Предложение;

    expect(offer).toBeDefined();
    if (!offer) return;
    expect(offer.Ид).toBe('offer-1');
    expect(offer.ИдТовара).toBe('p1');
    expect(offer.Количество).toBe(10);
    expect(offer.ЦенаЗаЕдиницу).toBe(100);
  });

  it('parses Картинка on Предложение as string[] from tag value', () => {
    const xml = `<?xml version="1.0"?>
    <КоммерческаяИнформация xmlns="urn:1C.ru:commerceml_2" ВерсияСхемы="2.08">
      <ПакетПредложений Ид="pack-1">
        <Предложения>
          <Предложение Ид="offer-1">
            <ИдТовара>p1</ИдТовара>
            <Картинка>import_files/f8/offer.jpg</Картинка>
          </Предложение>
        </Предложения>
      </ПакетПредложений>
    </КоммерческаяИнформация>`;
    const out = parseOffers(xml);

    expect(out).not.toBeNull();
    const pack = Array.isArray(out!.ПакетПредложений)
      ? out!.ПакетПредложений[0]
      : out!.ПакетПредложений;
    const offer = Array.isArray(pack!.Предложения!.Предложение)
      ? pack!.Предложения!.Предложение[0]
      : pack!.Предложения!.Предложение;

    expect(offer).toBeDefined();
    expect(offer.Картинка).toEqual(['import_files/f8/offer.jpg']);
  });
});
