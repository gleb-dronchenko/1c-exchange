import { ATTACHMENT_EXTENSIONS } from './ATTACHMENT_EXTENSIONS.js';

/**
 * Returns true if the filename has an extension that indicates a binary attachment
 * (image or document), so the body should not be parsed as XML.
 *
 * @param filename - Original filename from the exchange request (e.g. "image.jpg")
 * @param extensions - Optional set of extensions; if omitted, uses ATTACHMENT_EXTENSIONS
 */
export function isAttachmentByFilename(
  filename: string,
  extensions?: ReadonlySet<string>
): boolean {
  const ext = filename.split('.').pop()?.toLowerCase();

  if (!ext) return false;
  const set = extensions ?? ATTACHMENT_EXTENSIONS;

  return set.has(ext);
}
