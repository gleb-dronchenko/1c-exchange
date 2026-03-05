const ZIP_SIGNATURE = Buffer.from([0x50, 0x4b]); // PK

/**
 * Returns true if the buffer looks like a ZIP archive (starts with PK signature).
 */
export function isZipBuffer(buffer: Buffer): boolean {
  if (!buffer || buffer.length < 2) return false;

  return buffer[0] === ZIP_SIGNATURE[0] && buffer[1] === ZIP_SIGNATURE[1];
}
