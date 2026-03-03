import { toErrorMessage, readRequestBody } from './request/index.js';

describe('toErrorMessage', () => {
  it('returns message for Error', () => {
    expect(toErrorMessage(new Error('fail'))).toBe('fail');
  });

  it('returns string as-is', () => {
    expect(toErrorMessage('custom')).toBe('custom');
  });

  it('converts number to string', () => {
    expect(toErrorMessage(42)).toBe('42');
  });

  it('handles null and undefined', () => {
    expect(toErrorMessage(null)).toBe('null');
    expect(toErrorMessage(undefined)).toBe('undefined');
  });
});

describe('readRequestBody', () => {
  it('returns empty buffer for empty stream', async () => {
    const req = {
      [Symbol.asyncIterator]: async function* () {},
    } as any;
    const body = await readRequestBody(req);
    expect(Buffer.isBuffer(body)).toBe(true);
    expect(body.length).toBe(0);
  });

  it('concatenates buffer chunks', async () => {
    const req = {
      [Symbol.asyncIterator]: async function* () {
        yield Buffer.from('hello');
        yield Buffer.from(' ');
        yield Buffer.from('world');
      },
    } as any;
    const body = await readRequestBody(req);
    expect(body.toString()).toBe('hello world');
  });

  it('converts string chunks to utf-8 buffer', async () => {
    const req = {
      [Symbol.asyncIterator]: async function* () {
        yield 'hello';
      },
    } as any;
    const body = await readRequestBody(req);
    expect(body.toString('utf-8')).toBe('hello');
  });
});
