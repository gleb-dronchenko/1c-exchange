import { el } from './el.js';

describe('el', () => {
  it('wraps content in tag', () => {
    expect(el('Name', 'value')).toBe('<Name>value</Name>');
  });

  it('escapes content', () => {
    expect(el('x', 'a & b')).toBe('<x>a &amp; b</x>');
    expect(el('x', '<tag>')).toBe('<x>&lt;tag&gt;</x>');
  });

  it('returns empty string for undefined or null content', () => {
    expect(el('x', undefined)).toBe('');
    expect(el('x', null)).toBe('');
  });

  it('converts number to string', () => {
    expect(el('Count', 42)).toBe('<Count>42</Count>');
  });

  it('adds attributes when attrs provided', () => {
    expect(el('Unit', 'kg', { Код: '166' })).toBe('<Unit Код="166">kg</Unit>');
  });

  it('escapes attribute values', () => {
    expect(el('x', 'v', { a: '1&2' })).toBe('<x a="1&amp;2">v</x>');
  });
});
