import type { Readable } from 'node:stream';

import yauzl, { type Entry, type ZipFile } from 'yauzl';

import { ZipUnpackError } from './ZipUnpackError.js';

function streamToBuffer(stream: Readable): Promise<Buffer> {
  const chunks: Buffer[] = [];

  return new Promise((resolve, reject) => {
    stream.on('data', (chunk: Buffer) => chunks.push(chunk));
    stream.on('end', () => resolve(Buffer.concat(chunks)));
    stream.on('error', reject);
  });
}

function normalizePath(raw: string): string {
  let path = raw.replace(/\\/g, '/');

  if (path.startsWith('/')) path = path.slice(1);

  return path;
}

/**
 * Unpacks a ZIP buffer into an array of { path, content }.
 * Skips directory entries. Paths are normalized (forward slashes, no leading slash).
 * Throws ZipUnpackError (or propagates yauzl errors) on invalid ZIP or when
 * total uncompressed size exceeds maxUnpackedBytes (zip-bomb protection).
 */
export function unpackZipToEntries(
  buffer: Buffer,
  maxUnpackedBytes: number
): Promise<Array<{ path: string; content: Buffer }>> {
  return new Promise((resolve, reject) => {
    const entries: Array<{ path: string; content: Buffer }> = [];
    let totalBytes = 0;

    yauzl.fromBuffer(
      buffer,
      { lazyEntries: true },
      (err: Error | null, zipfile?: ZipFile | null) => {
        if (err) {
          reject(new ZipUnpackError(err.message));

          return;
        }
        if (!zipfile) {
          reject(new ZipUnpackError('Failed to open ZIP'));

          return;
        }

        const processNext = () => {
          zipfile.readEntry();
        };

        zipfile.on('end', () => {
          zipfile.close();
          resolve(entries);
        });

        zipfile.on('entry', (entry: Entry) => {
          if (!entry) {
            processNext();

            return;
          }
          const path = normalizePath(entry.fileName);

          if (path.endsWith('/') || !path) {
            processNext();

            return;
          }
          if (totalBytes + entry.uncompressedSize > maxUnpackedBytes) {
            zipfile.close();
            reject(
              new ZipUnpackError(
                `Unpacked size exceeds limit: ${totalBytes + entry.uncompressedSize} > ${maxUnpackedBytes}`
              )
            );

            return;
          }

          zipfile.openReadStream(entry, (openErr: Error | null, readStream: Readable | null) => {
            if (openErr) {
              zipfile.close();
              reject(new ZipUnpackError(openErr.message));

              return;
            }
            if (!readStream) {
              processNext();

              return;
            }
            streamToBuffer(readStream)
              .then((content) => {
                totalBytes += content.length;
                if (totalBytes > maxUnpackedBytes) {
                  zipfile.close();
                  reject(
                    new ZipUnpackError(
                      `Unpacked size exceeds limit: ${totalBytes} > ${maxUnpackedBytes}`
                    )
                  );

                  return;
                }
                entries.push({ path, content });
                processNext();
              })
              .catch((e: unknown) => {
                zipfile.close();
                reject(new ZipUnpackError(e instanceof Error ? e.message : String(e)));
              });
          });
        });

        processNext();
      }
    );
  });
}
