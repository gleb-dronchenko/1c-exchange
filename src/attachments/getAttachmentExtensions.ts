import { ATTACHMENT_EXTENSIONS } from './ATTACHMENT_EXTENSIONS.js';

/**
 * Returns the set of extensions to treat as attachments, merging the built-in list
 * with any additional extensions from options.
 */
export function getAttachmentExtensions(additional?: string[]): Set<string> {
  if (!additional?.length) return ATTACHMENT_EXTENSIONS;

  return new Set([...ATTACHMENT_EXTENSIONS, ...additional.map((e) => e.toLowerCase())]);
}
