import type { ExchangeRequest } from '../options/index.js';
import type { CatalogMode, SaleMode, ParsedExchangeQuery } from './types.js';

/**
 * Parse exchange URL query string into type, mode, and optional filename.
 * URL format: /path?type=catalog|sale&mode=...&filename=...
 */
export function parseExchangeQuery(req: ExchangeRequest): ParsedExchangeQuery | null {
  const url = req.url ?? '';
  const qStart = url.indexOf('?');
  if (qStart === -1) return null;
  const search = url.slice(qStart + 1);
  const params = new URLSearchParams(search);
  const type = params.get('type');
  const mode = params.get('mode');
  const filename = params.get('filename') ?? undefined;
  if (type !== 'catalog' && type !== 'sale') return null;
  if (!mode) return null;
  if (type === 'catalog') {
    const catalogModes: CatalogMode[] = ['checkauth', 'init', 'file', 'import'];
    if (!catalogModes.includes(mode as CatalogMode)) return null;
  } else {
    const saleModes: SaleMode[] = ['checkauth', 'init', 'query', 'success', 'file'];
    if (!saleModes.includes(mode as SaleMode)) return null;
  }
  return { type, mode: mode as CatalogMode | SaleMode, filename };
}
