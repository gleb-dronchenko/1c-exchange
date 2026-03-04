import type { ExchangeRequest, ExchangeResponse, ExchangeOptions } from '../options/index.js';
import {
  sendCheckAuthSuccess,
  sendFailure,
  sendInitSuccess,
  sendSuccess,
  sendProgress,
  parseExchangeQuery,
  ensureCookieAuth,
} from '../protocol/index.js';
import { readRequestBody, toErrorMessage } from '../request/index.js';
import { getImportProgressMessage } from '../options/index.js';
import { parseCatalog, parseOffers } from '../commerceml/parser/index.js';
import {
  getAttachmentExtensions,
  isAttachmentByFilename,
  getMimeFromRequest,
} from '../attachments/index.js';
import {
  isZipBuffer,
  unpackZipToEntries,
  isXmlEntryPath,
} from '../zip/index.js';

/**
 * Handle catalog exchange steps: checkauth, init, file, import.
 */
export async function handleCatalog(
  req: ExchangeRequest,
  res: ExchangeResponse,
  options: ExchangeOptions
): Promise<void> {
  const parsed = parseExchangeQuery(req);
  if (!parsed || parsed.type !== 'catalog') return;

  const mode = parsed.mode as 'checkauth' | 'init' | 'file' | 'import';

  if (mode !== 'checkauth') {
    if (!(await ensureCookieAuth(req, res, options.cookieAuth))) return;
  }

  switch (mode) {
    case 'checkauth': {
      const authResult = await options.auth(req);
      if (!authResult) {
        sendFailure(res, 'Authentication failed');
        return;
      }
      sendCheckAuthSuccess(res, authResult.cookieName, authResult.cookieValue);
      return;
    }
    case 'init': {
      sendInitSuccess(res, options.file_limit, options.zip);
      return;
    }
    case 'file': {
      const filename = parsed.filename;
      if (!filename) {
        sendFailure(res, 'Missing filename');
        return;
      }
      let body: Buffer;
      try {
        body = await readRequestBody(req, options.file_limit);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
        return;
      }

      const isZip =
        options.zip &&
        (filename.toLowerCase().endsWith('.zip') || isZipBuffer(body));
      if (isZip) {
        let entries: Array<{ path: string; content: Buffer }>;
        try {
          entries = await unpackZipToEntries(body, options.file_limit);
        } catch (err) {
          sendFailure(res, toErrorMessage(err));
          return;
        }
        const xmlEntries = entries.filter((e) => isXmlEntryPath(e.path));
        const otherEntries = entries.filter((e) => !isXmlEntryPath(e.path));
        try {
          for (const { path: entryPath, content } of xmlEntries) {
            const catalog = parseCatalog(content);
            const offers = parseOffers(content);
            if (options.onCatalogParsed) {
              await options.onCatalogParsed(entryPath, catalog, offers);
            }
            await options.onCatalogFile(entryPath, content);
          }
          for (const { path: pathInArchive, content } of otherEntries) {
            if (options.onCatalogArchiveEntry) {
              await options.onCatalogArchiveEntry(pathInArchive, content);
            }
          }
          sendSuccess(res);
        } catch (err) {
          sendFailure(res, toErrorMessage(err));
        }
        return;
      }

      const attachmentExtensions = getAttachmentExtensions(
        options.allowedAttachmentExtensions
      );
      if (isAttachmentByFilename(filename, attachmentExtensions)) {
        if (!options.onCatalogAttachment) {
          sendFailure(res, 'Unsupported file type');
          return;
        }
        try {
          const mimeType = getMimeFromRequest(req);
          await options.onCatalogAttachment(filename, body, mimeType);
          sendSuccess(res);
        } catch (err) {
          sendFailure(res, toErrorMessage(err));
        }
        return;
      }
      let catalog;
      let offers;
      try {
        catalog = parseCatalog(body);
        offers = parseOffers(body);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
        return;
      }
      try {
        if (options.onCatalogParsed) {
          await options.onCatalogParsed(filename, catalog, offers);
        }
        await options.onCatalogFile(filename, body);
        sendSuccess(res);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
      }
      return;
    }
    case 'import': {
      const filename = parsed.filename;
      if (!filename) {
        sendFailure(res, 'Missing filename');
        return;
      }
      try {
        const result = await options.onImport(filename);
        const progressMsg = getImportProgressMessage(result);
        if (progressMsg !== null) {
          sendProgress(res, progressMsg);
        } else {
          sendSuccess(res);
        }
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
      }
      return;
    }
  }
}
