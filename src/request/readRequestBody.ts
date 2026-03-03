import type { ExchangeRequest } from '../options/index.js';

/**
 * Read the full request body from a readable stream into a single Buffer.
 * Handles both Buffer and string chunks.
 */
export async function readRequestBody(req: ExchangeRequest): Promise<Buffer> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk, 'utf-8') : chunk);
  }
  return Buffer.concat(chunks);
}
