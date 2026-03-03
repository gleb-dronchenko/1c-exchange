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
});
