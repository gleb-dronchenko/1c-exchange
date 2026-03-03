import { handleCatalog } from './handleCatalog.js';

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
    getStatusCode: () => statusCode,
  } as any;
}

const baseOptions = {
  auth: async () => ({ cookieName: 'c', cookieValue: 'v' }),
  cookieAuth: async () => true,
  file_limit: 1000,
  zip: false,
  onCatalogFile: async () => {},
  onImport: async () => {},
  getOrders: async () => [],
  onSaleFile: async () => {},
};

describe('handleCatalog', () => {
  it('does nothing when type is not catalog', async () => {
    const req = { url: '/?type=sale&mode=checkauth', headers: {} } as any;
    const res = mockRes();
    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('');
  });

  it('checkauth: sends failure when auth returns null', async () => {
    const req = { url: '/?type=catalog&mode=checkauth', headers: {} } as any;
    const res = mockRes();
    await handleCatalog(req, res, { ...baseOptions, auth: async () => null });
    expect(res.getBody()).toBe('failure\nAuthentication failed');
  });

  it('checkauth: sends success and cookie when auth succeeds', async () => {
    const req = { url: '/?type=catalog&mode=checkauth', headers: {} } as any;
    const res = mockRes();
    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('success\nc\nv');
  });

  it('init: sends file_limit and zip', async () => {
    const req = { url: '/?type=catalog&mode=init', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('file_limit=1000\nzip=no');
  });

  it('file: sends failure when filename missing', async () => {
    const req = {
      url: '/?type=catalog&mode=file',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {},
    } as any;
    const res = mockRes();
    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('failure\nMissing filename');
  });

  it('file: calls onCatalogFile and sends success', async () => {
    const req = {
      url: '/?type=catalog&mode=file&filename=import.xml',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from('<xml/>');
      },
    } as any;
    const res = mockRes();
    let onCatalogFileCalls: [string, Buffer][] = [];
    const onCatalogFile = async (filename: string, content: Buffer) => {
      onCatalogFileCalls.push([filename, content]);
    };
    await handleCatalog(req, res, { ...baseOptions, onCatalogFile });
    expect(onCatalogFileCalls).toHaveLength(1);
    expect(onCatalogFileCalls[0][0]).toBe('import.xml');
    expect(onCatalogFileCalls[0][1].toString()).toBe('<xml/>');
    expect(res.getBody()).toBe('success');
  });

  it('file: sends failure when onCatalogFile throws', async () => {
    const req = {
      url: '/?type=catalog&mode=file&filename=x.xml',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {},
    } as any;
    const res = mockRes();
    await handleCatalog(req, res, {
      ...baseOptions,
      onCatalogFile: async () => {
        throw new Error('save failed');
      },
    });
    expect(res.getBody()).toBe('failure\nsave failed');
  });

  it('import: sends failure when filename missing', async () => {
    const req = { url: '/?type=catalog&mode=import', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('failure\nMissing filename');
  });

  it('import: sends success when onImport returns void', async () => {
    const req = { url: '/?type=catalog&mode=import&filename=import.xml', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('success');
  });

  it('import: sends progress when onImport returns progress', async () => {
    const req = { url: '/?type=catalog&mode=import&filename=import.xml', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();
    await handleCatalog(req, res, {
      ...baseOptions,
      onImport: async () => ({ progress: '50%' }),
    });
    expect(res.getBody()).toBe('progress\n50%');
  });
});
