export type ExchangeType = 'catalog' | 'sale';
export type CatalogMode = 'checkauth' | 'init' | 'file' | 'import';
export type SaleMode = 'checkauth' | 'init' | 'query' | 'success' | 'file';

export interface ParsedExchangeQuery {
  type: ExchangeType;
  mode: CatalogMode | SaleMode;
  filename?: string;
}

export const PROTOCOL_LINE_SEP = '\n';
