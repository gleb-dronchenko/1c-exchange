/**
 * Built-in set of file extensions treated as binary attachments (images and documents).
 * Used when the exchange receives a file that should not be parsed as XML.
 */
export const ATTACHMENT_EXTENSIONS = new Set<string>([
  'jpg',
  'jpeg',
  'png',
  'gif',
  'webp',
  'bmp',
  'svg',
  'ico',
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'odt',
  'ods',
  'rtf',
  'txt',
]);
