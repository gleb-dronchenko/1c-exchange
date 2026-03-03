import { handleSale } from './handleSale.js';

function mockRes() {
  const headers: Record<string, string> = {};
  let statusCode = 0;
  let body = '';
  return {
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
    writeHead(code: number) {
      statusCode = code;
    },
    end(data: string) {
      body = data;
    },
    getBody: () => body,
    getHeaders: () => headers,
  } as any;
}

const baseOptions = {
  auth: async () => ({ cookieName: 'c', cookieValue: 'v' }),
  cookieAuth: async () => true,
  file_limit: 1000,
  zip: false,
  onCatalogFile: async () => {},
  onImport: async () => {},
  getOrders: async () => [] as const,
  onSaleFile: async () => {},
};

describe('handleSale', () => {
  it('does nothing when type is not sale', async () => {
    const req = { url: '/?type=catalog&mode=checkauth', headers: {} } as any;
    const res = mockRes();
    await handleSale(req, res, baseOptions);
    expect(res.getBody()).toBe('');
  });

  it('checkauth: sends failure when auth returns null', async () => {
    const req = { url: '/?type=sale&mode=checkauth', headers: {} } as any;
    const res = mockRes();
    await handleSale(req, res, { ...baseOptions, auth: async () => null });
    expect(res.getBody()).toBe('failure\nAuthentication failed');
  });

  it('checkauth: sends success and cookie when auth succeeds', async () => {
    const req = { url: '/?type=sale&mode=checkauth', headers: {} } as any;
    const res = mockRes();
    await handleSale(req, res, baseOptions);
    expect(res.getBody()).toBe('success\nc\nv');
  });

  it('init: sends file_limit and zip', async () => {
    const req = { url: '/?type=sale&mode=init', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    await handleSale(req, res, baseOptions);
    expect(res.getBody()).toBe('file_limit=1000\nzip=no');
  });

  it('query: sends XML from getOrders array', async () => {
    const req = { url: '/?type=sale&mode=query', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    await handleSale(req, res, baseOptions);
    expect(res.getHeaders()['Content-Type']).toBe('application/xml; charset=utf-8');
    expect(res.getBody()).toContain('КоммерческаяИнформация');
  });

  it('query: sends raw XML when getOrders returns string', async () => {
    const req = { url: '/?type=sale&mode=query', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    const customXml = '<CustomRoot/>';
    await handleSale(req, res, { ...baseOptions, getOrders: async () => customXml });
    expect(res.getBody()).toBe(customXml);
  });

  it('query: sends failure when getOrders throws', async () => {
    const req = { url: '/?type=sale&mode=query', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    await handleSale(req, res, {
      ...baseOptions,
      getOrders: async () => {
        throw new Error('db error');
      },
    });
    expect(res.getBody()).toBe('failure\ndb error');
  });

  it('success: sends success and calls onSuccess when provided', async () => {
    const req = { url: '/?type=sale&mode=success', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    let onSuccessCalled: string | undefined;
    const onSuccess = async (type: 'sale') => {
      onSuccessCalled = type;
    };
    await handleSale(req, res, { ...baseOptions, onSuccess });
    expect(onSuccessCalled).toBe('sale');
    expect(res.getBody()).toBe('success');
  });

  it('success: sends failure when onSuccess throws', async () => {
    const req = { url: '/?type=sale&mode=success', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    await handleSale(req, res, {
      ...baseOptions,
      onSuccess: async () => {
        throw new Error('fail');
      },
    });
    expect(res.getBody()).toBe('failure\nfail');
  });

  it('file: sends failure when filename missing', async () => {
    const req = {
      url: '/?type=sale&mode=file',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {},
    } as any;
    const res = mockRes();
    await handleSale(req, res, baseOptions);
    expect(res.getBody()).toBe('failure\nMissing filename');
  });

  it('file: calls onSaleFile and sends success', async () => {
    const req = {
      url: '/?type=sale&mode=file&filename=orders.xml',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from('<orders/>');
      },
    } as any;
    const res = mockRes();
    let onSaleFileCalls: [string, Buffer][] = [];
    const onSaleFile = async (filename: string, content: Buffer) => {
      onSaleFileCalls.push([filename, content]);
    };
    await handleSale(req, res, { ...baseOptions, onSaleFile });
    expect(onSaleFileCalls).toHaveLength(1);
    expect(onSaleFileCalls[0][0]).toBe('orders.xml');
    expect(onSaleFileCalls[0][1].toString()).toBe('<orders/>');
    expect(res.getBody()).toBe('success');
  });

  it('file: sends failure on parse error and does not call onSaleFile or onSaleFileParsed', async () => {
    const invalidXml = '<root><unclosed';
    const req = {
      url: '/?type=sale&mode=file&filename=orders.xml',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from(invalidXml, 'utf-8');
      },
    } as any;
    const res = mockRes();
    let onSaleFileCalls = 0;
    let onSaleFileParsedCalls = 0;
    await handleSale(req, res, {
      ...baseOptions,
      onSaleFile: async () => {
        onSaleFileCalls++;
      },
      onSaleFileParsed: async () => {
        onSaleFileParsedCalls++;
      },
    });
    expect(res.getBody()).toMatch(/^failure\n/);
    expect(onSaleFileCalls).toBe(0);
    expect(onSaleFileParsedCalls).toBe(0);
  });

  it('file: calls onSaleFileParsed then onSaleFile with valid CommerceML orders', async () => {
    const validOrdersXml = `<?xml version="1.0"?>
<КоммерческаяИнформация xmlns="urn:1C.ru:commerceml_2" ВерсияСхемы="2.08">
  <Документ Ид="order-1">
    <Номер>100</Номер>
    <Дата>2024-01-15</Дата>
    <ХозОперация>Заказ товара</ХозОперация>
    <Роль>Продавец</Роль>
    <Валюта>RUB</Валюта>
    <Курс>1</Курс>
    <Сумма>1500</Сумма>
    <Контрагенты><Контрагент><Ид>c1</Ид><Наименование>Buyer</Наименование><Роль>Покупатель</Роль></Контрагент></Контрагенты>
    <Товары><Товар><Ид>p1</Ид><Наименование>Product 1</Наименование><Количество>2</Количество><ЦенаЗаЕдиницу>500</ЦенаЗаЕдиницу><Сумма>1000</Сумма></Товар></Товары>
  </Документ>
</КоммерческаяИнформация>`;
    const req = {
      url: '/?type=sale&mode=file&filename=orders.xml',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from(validOrdersXml, 'utf-8');
      },
    } as any;
    const res = mockRes();
    const callOrder: string[] = [];
    const onSaleFileParsed = async (filename: string, orders: unknown[]) => {
      callOrder.push('onSaleFileParsed');
      expect(filename).toBe('orders.xml');
      expect(Array.isArray(orders)).toBe(true);
      if (orders.length > 0) {
        const first = orders[0] as Record<string, unknown>;
        expect(first.Номер).toBe('100');
      }
    };
    const onSaleFile = async (filename: string, content: Buffer) => {
      callOrder.push('onSaleFile');
      expect(filename).toBe('orders.xml');
      expect(content.toString()).toContain('КоммерческаяИнформация');
    };
    await handleSale(req, res, {
      ...baseOptions,
      onSaleFileParsed,
      onSaleFile,
    });
    expect(callOrder).toEqual(['onSaleFileParsed', 'onSaleFile']);
    expect(res.getBody()).toBe('success');
  });
});
