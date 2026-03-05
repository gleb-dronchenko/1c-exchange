import type { ExchangeRequest } from '../options/index.js';

export class BodyTooLargeError extends Error {
  constructor(
    public readonly length: number,
    public readonly limit: number
  ) {
    super(`Request body exceeds file_limit: ${length} > ${limit}`);
    this.name = 'BodyTooLargeError';
  }
}

/**
 * Read the full request body from a readable stream into a single Buffer.
 * Handles both Buffer and string chunks.
 * @param req - The exchange request
 * @param maxBytes - Optional max size in bytes; if body is larger, throws BodyTooLargeError
 */
export async function readRequestBody(req: ExchangeRequest, maxBytes?: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let total = 0;

  // Node.js IncomingMessage is async iterable (Node 18+) but @types/node does not declare it
  /* eslint-disable-next-line @typescript-eslint/consistent-type-assertions */
  for await (const chunk of req as AsyncIterable<Buffer | string>) {
    const buf = typeof chunk === 'string' ? Buffer.from(chunk, 'utf-8') : chunk;

    chunks.push(buf);
    total += buf.length;
    if (maxBytes !== undefined && total > maxBytes) {
      throw new BodyTooLargeError(total, maxBytes);
    }
  }

  return Buffer.concat(chunks);
}
