import type { ImportResult } from './types.js';

/**
 * Return progress message if result is ImportResult with progress, otherwise null.
 */
export function getImportProgressMessage(result: ImportResult | void): string | null {
  if (result && typeof result === 'object' && result.progress !== undefined) {
    return result.progress;
  }

  return null;
}
