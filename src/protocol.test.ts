import {
  ensureCookieAuth,
  getCookieFromRequest,
  parseExchangeQuery,
  sendCheckAuthSuccess,
  sendFailure,
  sendInitSuccess,
  sendProgress,
  sendProtocolLines,
  sendSuccess,
  sendXml,
  validateCookie,
} from './protocol/index.js';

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
    getHeaders: () => headers,
    getStatusCode: () => statusCode,
    getBody: () => body,
  } as any;
}

describe('parseExchangeQuery', () => {
  it('parses catalog checkauth', () => {
    const req = { url: '/exchange?type=catalog&mode=checkauth' } as any;

    expect(parseExchangeQuery(req)).toEqual({ type: 'catalog', mode: 'checkauth' });
  });

  it('parses catalog init', () => {
    const req = { url: '/exchange?type=catalog&mode=init' } as any;

    expect(parseExchangeQuery(req)).toEqual({ type: 'catalog', mode: 'init' });
  });

  it('parses catalog file with filename', () => {
    const req = { url: '/exchange?type=catalog&mode=file&filename=import.xml' } as any;

    expect(parseExchangeQuery(req)).toEqual({
      type: 'catalog',
      mode: 'file',
      filename: 'import.xml',
    });
  });

  it('parses sale query', () => {
    const req = { url: '/exchange?type=sale&mode=query' } as any;

    expect(parseExchangeQuery(req)).toEqual({ type: 'sale', mode: 'query' });
  });

  it('parses sale file with filename', () => {
    const req = { url: '/exchange?type=sale&mode=file&filename=orders_20.xml' } as any;

    expect(parseExchangeQuery(req)).toEqual({
      type: 'sale',
      mode: 'file',
      filename: 'orders_20.xml',
    });
  });

  it('returns null when type is missing', () => {
    const req = { url: '/exchange?mode=checkauth' } as any;

    expect(parseExchangeQuery(req)).toBeNull();
  });

  it('returns null when mode is invalid', () => {
    const req = { url: '/exchange?type=catalog&mode=invalid' } as any;

    expect(parseExchangeQuery(req)).toBeNull();
  });

  it('returns null when type is invalid', () => {
    const req = { url: '/exchange?type=other&mode=checkauth' } as any;

    expect(parseExchangeQuery(req)).toBeNull();
  });

  it('returns null when url has no query', () => {
    const req = { url: '/exchange' } as any;

    expect(parseExchangeQuery(req)).toBeNull();
  });
});

describe('getCookieFromRequest', () => {
  it('parses single cookie', () => {
    const req = { headers: { cookie: 'name=value' } } as any;

    expect(getCookieFromRequest(req)).toEqual({ name: 'name', value: 'value' });
  });

  it('parses first cookie when multiple', () => {
    const req = { headers: { cookie: 'a=1; b=2' } } as any;

    expect(getCookieFromRequest(req)).toEqual({ name: 'a', value: '1' });
  });

  it('returns null when no cookie header', () => {
    const req = { headers: {} } as any;

    expect(getCookieFromRequest(req)).toBeNull();
  });
});

describe('ensureCookieAuth', () => {
  it('returns true when cookieAuth is undefined', async () => {
    const req = { headers: {} } as any;
    const res = mockRes();

    expect(await ensureCookieAuth(req, res, undefined)).toBe(true);
    expect(res.getBody()).toBe('');
  });

  it('returns true when cookieAuth returns true', async () => {
    const req = { headers: { cookie: 'x=y' } } as any;
    const res = mockRes();
    const ok = await ensureCookieAuth(req, res, async () => true);

    expect(ok).toBe(true);
    expect(res.getBody()).toBe('');
  });

  it('returns false and sends failure when cookieAuth returns false', async () => {
    const req = { headers: {} } as any;
    const res = mockRes();
    const ok = await ensureCookieAuth(req, res, async () => false);

    expect(ok).toBe(false);
    expect(res.getBody()).toBe('failure\nInvalid or missing cookie');
  });
});

describe('validateCookie', () => {
  it('returns true when cookie matches', () => {
    const req = { headers: { cookie: 'sid=abc123' } } as any;

    expect(validateCookie(req, { cookieName: 'sid', cookieValue: 'abc123' })).toBe(true);
  });

  it('returns false when cookie name differs', () => {
    const req = { headers: { cookie: 'other=abc123' } } as any;

    expect(validateCookie(req, { cookieName: 'sid', cookieValue: 'abc123' })).toBe(false);
  });

  it('returns false when cookie value differs', () => {
    const req = { headers: { cookie: 'sid=other' } } as any;

    expect(validateCookie(req, { cookieName: 'sid', cookieValue: 'abc123' })).toBe(false);
  });

  it('returns false when no cookie header', () => {
    const req = { headers: {} } as any;

    expect(validateCookie(req, { cookieName: 'sid', cookieValue: 'abc123' })).toBe(false);
  });
});

describe('sendProtocolLines', () => {
  it('sets text/plain and joins lines with newline', () => {
    const res = mockRes();

    sendProtocolLines(res, ['success', 'a', 'b']);
    expect(res.getHeaders()['Content-Type']).toBe('text/plain; charset=utf-8');
    expect(res.getStatusCode()).toBe(200);
    expect(res.getBody()).toBe('success\na\nb');
  });
});

describe('sendCheckAuthSuccess', () => {
  it('sends success, cookie name, cookie value', () => {
    const res = mockRes();

    sendCheckAuthSuccess(res, 'sid', 'val123');
    expect(res.getBody()).toBe('success\nsid\nval123');
  });
});

describe('sendFailure', () => {
  it('sends failure line and message', () => {
    const res = mockRes();

    sendFailure(res, 'Something went wrong');
    expect(res.getBody()).toBe('failure\nSomething went wrong');
  });
});

describe('sendInitSuccess', () => {
  it('sends file_limit and zip=yes', () => {
    const res = mockRes();

    sendInitSuccess(res, 1000, true);
    expect(res.getBody()).toBe('file_limit=1000\nzip=yes');
  });

  it('sends zip=no when zip is false', () => {
    const res = mockRes();

    sendInitSuccess(res, 500, false);
    expect(res.getBody()).toBe('file_limit=500\nzip=no');
  });
});

describe('sendSuccess', () => {
  it('sends success only when no extra lines', () => {
    const res = mockRes();

    sendSuccess(res);
    expect(res.getBody()).toBe('success');
  });

  it('sends success and extra lines', () => {
    const res = mockRes();

    sendSuccess(res, ['line2', 'line3']);
    expect(res.getBody()).toBe('success\nline2\nline3');
  });
});

describe('sendProgress', () => {
  it('sends progress and message', () => {
    const res = mockRes();

    sendProgress(res, '50%');
    expect(res.getBody()).toBe('progress\n50%');
  });
});

describe('sendXml', () => {
  it('sets application/xml and sends body', () => {
    const res = mockRes();

    sendXml(res, '<root/>');
    expect(res.getHeaders()['Content-Type']).toBe('application/xml; charset=utf-8');
    expect(res.getStatusCode()).toBe(200);
    expect(res.getBody()).toBe('<root/>');
  });
});
