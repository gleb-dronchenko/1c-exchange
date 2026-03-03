import { getImportProgressMessage } from './options/index.js';

describe('getImportProgressMessage', () => {
  it('returns progress string when result has progress', () => {
    expect(getImportProgressMessage({ progress: '50%' })).toBe('50%');
  });

  it('returns null when result is undefined', () => {
    expect(getImportProgressMessage(undefined)).toBeNull();
  });

  it('returns null when result is empty object', () => {
    expect(getImportProgressMessage({})).toBeNull();
  });

  it('returns empty string when progress is empty string', () => {
    expect(getImportProgressMessage({ progress: '' })).toBe('');
  });
});
