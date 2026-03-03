import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Buffer } from 'node:buffer';
import type { CommerceMLOrder } from '../commerceml/types.js';

export interface ExchangeRequest extends IncomingMessage {
  url?: string;
  method?: string;
  headers: IncomingMessage['headers'];
}

export interface ExchangeResponse extends ServerResponse {}

export interface AuthResult {
  cookieName: string;
  cookieValue: string;
}

export interface ImportResult {
  progress?: string;
}

export interface ExchangeOptions {
  auth: (req: ExchangeRequest) => Promise<AuthResult | null>;
  file_limit: number;
  zip: boolean;
  onCatalogFile: (filename: string, content: Buffer) => Promise<void>;
  onImport: (filename: string) => Promise<ImportResult | void>;
  getOrders: () => Promise<string | CommerceMLOrder[]>;
  onSaleFile: (filename: string, content: Buffer) => Promise<void>;
  cookieAuth?: (req: ExchangeRequest) => Promise<boolean>;
  onSuccess?: (type: 'sale') => Promise<void>;
}
