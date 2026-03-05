/**
 * Returns true if the path (inside archive) should be treated as an XML exchange file.
 */
export function isXmlEntryPath(pathInArchive: string): boolean {
  const lower = pathInArchive.toLowerCase();

  return lower.endsWith('.xml');
}
