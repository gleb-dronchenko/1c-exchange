import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Buffer } from 'node:buffer';
import type {
  CommerceMLOrder,
  CommercialInfoCatalog,
  CommercialInfoOffers,
} from '../commerceml/types.js';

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
  /** Called after a catalog file is received and parsed (catalog and/or offers). */
  onCatalogParsed?: (
    filename: string,
    catalog: CommercialInfoCatalog | null,
    offers: CommercialInfoOffers | null
  ) => Promise<void>;
  /** Called after a sale file (e.g. orders.xml) is received and parsed. */
  onSaleFileParsed?: (filename: string, orders: CommerceMLOrder[]) => Promise<void>;
  /** Optional: extra extensions treated as binary attachments (e.g. "zip"). Built-in list includes images and documents. */
  allowedAttachmentExtensions?: string[];
  /** Called when a catalog file is a binary attachment (image/document by extension), not XML. */
  onCatalogAttachment?: (
    filename: string,
    content: Buffer,
    mimeType?: string
  ) => Promise<void>;
  /** Called when a sale file is a binary attachment (image/document by extension), not XML. */
  onSaleAttachment?: (
    filename: string,
    content: Buffer,
    mimeType?: string
  ) => Promise<void>;
  /** Called for each non-XML file inside a catalog ZIP (path relative to archive root, e.g. import_files/xxx.jpg). */
  onCatalogArchiveEntry?: (pathInArchive: string, content: Buffer) => Promise<void>;
  /** Called for each non-XML file inside a sale ZIP (path relative to archive root). */
  onSaleArchiveEntry?: (pathInArchive: string, content: Buffer) => Promise<void>;
}
