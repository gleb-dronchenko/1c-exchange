import { createExchangeHandler } from './handler/index.js';

function mockRes() {
  const chunks: Buffer[] = [];
  const headers: Record<string, string> = {};
  let statusCode = 200;

  return {
    setHeader(name: string, value: string) {
      headers[name] = value;
    },
    writeHead(code: number) {
      statusCode = code;
    },
    end(data?: string | Buffer) {
      if (data) chunks.push(Buffer.isBuffer(data) ? data : Buffer.from(data, 'utf-8'));
    },
    getBody() {
      return Buffer.concat(chunks).toString('utf-8');
    },
    getStatusCode() {
      return statusCode;
    },
  } as any;
}

describe('createExchangeHandler', () => {
  const cookieName = 'xc';
  const cookieValue = 'val';

  const options = {
    auth: async () => ({ cookieName, cookieValue }),
    cookieAuth: async (req: any) =>
      (req.headers?.cookie ?? '').includes(`${cookieName}=${cookieValue}`),
    file_limit: 1000,
    zip: false,
    onCatalogFile: async () => {},
    onImport: async () => {},
    getOrders: async () => [],
    onSaleFile: async () => {},
  };

  it('catalog checkauth returns success and cookie', async () => {
    const handler = createExchangeHandler(options);
    const req = { url: '/?type=catalog&mode=checkauth', headers: {}, method: 'GET' } as any;
    const res = mockRes();

    await handler(req, res);
    expect(res.getStatusCode()).toBe(200);
    expect(res.getBody()).toBe('success\nxc\nval');
  });

  it('catalog init returns file_limit and zip', async () => {
    const handler = createExchangeHandler(options);
    const req = {
      url: '/?type=catalog&mode=init',
      headers: { cookie: 'xc=val' },
      method: 'GET',
    } as any;
    const res = mockRes();

    await handler(req, res);
    expect(res.getBody()).toBe('file_limit=1000\nzip=no');
  });

  it('sale checkauth returns success and cookie', async () => {
    const handler = createExchangeHandler(options);
    const req = { url: '/?type=sale&mode=checkauth', headers: {}, method: 'GET' } as any;
    const res = mockRes();

    await handler(req, res);
    expect(res.getBody()).toBe('success\nxc\nval');
  });

  it('sale query returns CommerceML XML when getOrders returns array', async () => {
    const handler = createExchangeHandler(options);
    const req = {
      url: '/?type=sale&mode=query',
      headers: { cookie: 'xc=val' },
      method: 'GET',
    } as any;
    const res = mockRes();

    await handler(req, res);
    expect(res.getBody()).toContain('КоммерческаяИнформация');
    expect(res.getBody()).toContain('ВерсияСхемы');
  });

  it('returns failure for invalid type/mode', async () => {
    const handler = createExchangeHandler(options);
    const req = { url: '/?type=other&mode=checkauth', headers: {}, method: 'GET' } as any;
    const res = mockRes();

    await handler(req, res);
    expect(res.getBody()).toMatch(/^failure/);
  });

  it('returns failure when auth returns null', async () => {
    const handler = createExchangeHandler({
      ...options,
      auth: async () => null,
    });
    const req = { url: '/?type=catalog&mode=checkauth', headers: {}, method: 'GET' } as any;
    const res = mockRes();

    await handler(req, res);
    expect(res.getBody()).toMatch(/^failure/);
  });
});
