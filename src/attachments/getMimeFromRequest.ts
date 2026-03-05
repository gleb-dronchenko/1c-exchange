import type { ExchangeRequest } from '../options/index.js';

/**
 * Reads Content-Type from the request and returns the MIME type (without parameters).
 * For a single-file request (no multipart), 1C may send e.g. image/jpeg or application/pdf.
 */
export function getMimeFromRequest(req: ExchangeRequest): string | undefined {
  const raw = req.headers['content-type'];

  if (typeof raw !== 'string') return undefined;
  const main = raw.split(';')[0].trim();

  return main || undefined;
}
