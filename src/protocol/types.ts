export type ExchangeType = 'catalog' | 'sale';
export type CatalogMode = 'checkauth' | 'init' | 'file' | 'import';
export type SaleMode = 'checkauth' | 'init' | 'query' | 'success' | 'file';

export type ParsedExchangeQuery =
  | { type: 'catalog'; mode: CatalogMode; filename?: string }
  | { type: 'sale'; mode: SaleMode; filename?: string };

export function isCatalogMode(mode: string): mode is CatalogMode {
  return ['checkauth', 'init', 'file', 'import'].includes(mode);
}

export function isSaleMode(mode: string): mode is SaleMode {
  return ['checkauth', 'init', 'query', 'success', 'file'].includes(mode);
}

export const PROTOCOL_LINE_SEP = '\n';
