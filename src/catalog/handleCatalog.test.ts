import archiver from 'archiver';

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
    const onCatalogFileCalls: [string, Buffer][] = [];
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
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from('<xml/>');
      },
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

  it('file: sends failure on parse error and does not call onCatalogFile or onCatalogParsed', async () => {
    const invalidXml = '<root><unclosed';
    const req = {
      url: '/?type=catalog&mode=file&filename=import.xml',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from(invalidXml, 'utf-8');
      },
    } as any;
    const res = mockRes();
    let onCatalogFileCalls = 0;
    let onCatalogParsedCalls = 0;

    await handleCatalog(req, res, {
      ...baseOptions,
      onCatalogFile: async () => {
        onCatalogFileCalls++;
      },
      onCatalogParsed: async () => {
        onCatalogParsedCalls++;
      },
    });
    expect(res.getBody()).toMatch(/^failure\n/);
    expect(onCatalogFileCalls).toBe(0);
    expect(onCatalogParsedCalls).toBe(0);
  });

  it('file: calls onCatalogParsed then onCatalogFile with valid CommerceML', async () => {
    const validCommerceMl = `<?xml version="1.0"?>
<КоммерческаяИнформация xmlns="urn:1C.ru:commerceml_2" ВерсияСхемы="2.08" ДатаФормирования="2024-01-01">
  <Каталог Ид="cat-1">
    <Товары>
      <Товар><Ид>p1</Ид><Наименование>Product 1</Наименование></Товар>
    </Товары>
  </Каталог>
</КоммерческаяИнформация>`;
    const req = {
      url: '/?type=catalog&mode=file&filename=import.xml',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from(validCommerceMl, 'utf-8');
      },
    } as any;
    const res = mockRes();
    const callOrder: string[] = [];
    const onCatalogParsed = async (filename: string, catalog: unknown, offers: unknown) => {
      callOrder.push('onCatalogParsed');
      expect(filename).toBe('import.xml');
      expect(catalog).not.toBeNull();
      expect(typeof offers).toBe('object');
    };
    const onCatalogFile = async (filename: string, content: Buffer) => {
      callOrder.push('onCatalogFile');
      expect(filename).toBe('import.xml');
      expect(content.toString()).toContain('КоммерческаяИнформация');
    };

    await handleCatalog(req, res, {
      ...baseOptions,
      onCatalogParsed,
      onCatalogFile,
    });
    expect(callOrder).toEqual(['onCatalogParsed', 'onCatalogFile']);
    expect(res.getBody()).toBe('success');
  });

  it('file: calls onCatalogAttachment for image by extension and sends success', async () => {
    const binaryBody = Buffer.from([0xff, 0xd8, 0xff]);
    const req = {
      url: '/?type=catalog&mode=file&filename=image.jpg',
      headers: { cookie: 'c=v', 'content-type': 'image/jpeg' },
      [Symbol.asyncIterator]: async function* () {
        yield binaryBody;
      },
    } as any;
    const res = mockRes();
    const received: { filename: string; content: Buffer; mimeType?: string }[] = [];
    const onCatalogAttachment = async (filename: string, content: Buffer, mimeType?: string) => {
      received.push({ filename, content, mimeType });
    };

    await handleCatalog(req, res, {
      ...baseOptions,
      onCatalogAttachment,
    });
    expect(received).toHaveLength(1);
    expect(received[0].filename).toBe('image.jpg');
    expect(Buffer.isBuffer(received[0].content)).toBe(true);
    expect(received[0].content.equals(binaryBody)).toBe(true);
    expect(received[0].mimeType).toBe('image/jpeg');
    expect(res.getBody()).toBe('success');
  });

  it('file: sends failure when attachment received but onCatalogAttachment not set', async () => {
    const req = {
      url: '/?type=catalog&mode=file&filename=photo.png',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from([0x89, 0x50, 0x4e]);
      },
    } as any;
    const res = mockRes();

    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('failure\nUnsupported file type');
  });

  it('file: sends failure when body exceeds file_limit', async () => {
    const req = {
      url: '/?type=catalog&mode=file&filename=import.xml',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.alloc(100);
        yield Buffer.alloc(100);
      },
    } as any;
    const res = mockRes();

    await handleCatalog(req, res, { ...baseOptions, file_limit: 150 });
    expect(res.getBody()).toMatch(/^failure\n/);
    expect(res.getBody()).toContain('file_limit');
  });

  it('import: sends failure when filename missing', async () => {
    const req = { url: '/?type=catalog&mode=import', headers: { cookie: 'c=v' } } as any;
    const res = mockRes();

    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('failure\nMissing filename');
  });

  it('import: sends success when onImport returns void', async () => {
    const req = {
      url: '/?type=catalog&mode=import&filename=import.xml',
      headers: { cookie: 'c=v' },
    } as any;
    const res = mockRes();

    await handleCatalog(req, res, baseOptions);
    expect(res.getBody()).toBe('success');
  });

  it('import: sends progress when onImport returns progress', async () => {
    const req = {
      url: '/?type=catalog&mode=import&filename=import.xml',
      headers: { cookie: 'c=v' },
    } as any;
    const res = mockRes();

    await handleCatalog(req, res, {
      ...baseOptions,
      onImport: async () => ({ progress: '50%' }),
    });
    expect(res.getBody()).toBe('progress\n50%');
  });

  it('file: when zip=true and body is invalid ZIP, sends failure (exchange error)', async () => {
    const req = {
      url: '/?type=catalog&mode=file&filename=import.zip',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from('not a zip');
      },
    } as any;
    const res = mockRes();

    await handleCatalog(req, res, { ...baseOptions, zip: true, onCatalogFile: async () => {} });
    expect(res.getBody()).toMatch(/^failure\n/);
  });

  it('file: when zip=true and body is ZIP, unpacks and calls callbacks then success', async () => {
    const minimalXml =
      '<?xml version="1.0"?><КоммерческаяИнформация xmlns="urn:1C.ru:commerceml_2" ВерсияСхемы="2.08"/>';
    const zipBuffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const archive = archiver('zip', { zlib: { level: 0 } });

      archive.on('data', (chunk: Buffer) => chunks.push(chunk));
      archive.on('error', reject);
      archive.on('end', () => resolve(Buffer.concat(chunks)));
      archive.append(minimalXml, { name: 'import.xml' });
      archive.append(Buffer.from([0xff, 0xd8]), { name: 'import_files/photo.jpg' });
      archive.finalize();
    });
    const req = {
      url: '/?type=catalog&mode=file&filename=import.zip',
      headers: { cookie: 'c=v' },
      [Symbol.asyncIterator]: async function* () {
        yield zipBuffer;
      },
    } as any;
    const res = mockRes();
    const catalogFiles: [string, Buffer][] = [];
    const archiveEntries: [string, Buffer][] = [];

    await handleCatalog(req, res, {
      ...baseOptions,
      zip: true,
      file_limit: 100000,
      onCatalogFile: async (name, content) => {
        catalogFiles.push([name, content]);
      },
      onCatalogArchiveEntry: async (pathInArchive, content) => {
        archiveEntries.push([pathInArchive, content]);
      },
    });
    expect(res.getBody()).toBe('success');
    expect(catalogFiles).toHaveLength(1);
    expect(catalogFiles[0][0]).toBe('import.xml');
    expect(archiveEntries).toHaveLength(1);
    expect(archiveEntries[0][0]).toBe('import_files/photo.jpg');
    expect(archiveEntries[0][1].equals(Buffer.from([0xff, 0xd8]))).toBe(true);
  });
});
