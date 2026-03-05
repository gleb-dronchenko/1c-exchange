import {
  getAttachmentExtensions,
  getMimeFromRequest,
  isAttachmentByFilename,
} from '../attachments/index.js';
import { parseCatalog, parseOffers } from '../commerceml/parser/index.js';
import type { ExchangeOptions, ExchangeRequest, ExchangeResponse } from '../options/index.js';
import { getImportProgressMessage } from '../options/index.js';
import {
  ensureCookieAuth,
  parseExchangeQuery,
  sendCheckAuthSuccess,
  sendFailure,
  sendInitSuccess,
  sendProgress,
  sendSuccess,
} from '../protocol/index.js';
import { readRequestBody, toErrorMessage } from '../request/index.js';
import { isXmlEntryPath, isZipBuffer, unpackZipToEntries } from '../zip/index.js';

async function handleCatalogCheckAuth(
  req: ExchangeRequest,
  res: ExchangeResponse,
  options: ExchangeOptions
): Promise<void> {
  const authResult = await options.auth(req);

  if (!authResult) {
    sendFailure(res, 'Authentication failed');

    return;
  }
  sendCheckAuthSuccess(res, authResult.cookieName, authResult.cookieValue);
}

function handleCatalogInit(res: ExchangeResponse, options: ExchangeOptions): void {
  sendInitSuccess(res, options.file_limit, options.zip);
}

async function handleCatalogFileAsZip(
  res: ExchangeResponse,
  options: ExchangeOptions,
  body: Buffer
): Promise<void> {
  const entries = await unpackZipToEntries(body, options.file_limit);
  const xmlEntries = entries.filter((e) => isXmlEntryPath(e.path));
  const otherEntries = entries.filter((e) => !isXmlEntryPath(e.path));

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
}

async function handleCatalogFileAsAttachment(
  req: ExchangeRequest,
  res: ExchangeResponse,
  options: ExchangeOptions,
  filename: string,
  body: Buffer
): Promise<void> {
  if (!options.onCatalogAttachment) {
    sendFailure(res, 'Unsupported file type');

    return;
  }
  const mimeType = getMimeFromRequest(req);

  await options.onCatalogAttachment(filename, body, mimeType);
  sendSuccess(res);
}

async function handleCatalogFileAsXml(
  res: ExchangeResponse,
  options: ExchangeOptions,
  filename: string,
  body: Buffer
): Promise<void> {
  const catalog = parseCatalog(body);
  const offers = parseOffers(body);

  if (options.onCatalogParsed) {
    await options.onCatalogParsed(filename, catalog, offers);
  }
  await options.onCatalogFile(filename, body);
  sendSuccess(res);
}

async function handleCatalogFile(
  req: ExchangeRequest,
  res: ExchangeResponse,
  options: ExchangeOptions,
  filename: string
): Promise<void> {
  let body: Buffer;

  try {
    body = await readRequestBody(req, options.file_limit);
  } catch (err) {
    sendFailure(res, toErrorMessage(err));

    return;
  }

  const isZip = options.zip && (filename.toLowerCase().endsWith('.zip') || isZipBuffer(body));

  if (isZip) {
    try {
      await handleCatalogFileAsZip(res, options, body);
    } catch (err) {
      sendFailure(res, toErrorMessage(err));
    }

    return;
  }

  const attachmentExtensions = getAttachmentExtensions(options.allowedAttachmentExtensions);

  if (isAttachmentByFilename(filename, attachmentExtensions)) {
    try {
      await handleCatalogFileAsAttachment(req, res, options, filename, body);
    } catch (err) {
      sendFailure(res, toErrorMessage(err));
    }

    return;
  }

  try {
    await handleCatalogFileAsXml(res, options, filename, body);
  } catch (err) {
    sendFailure(res, toErrorMessage(err));
  }
}

async function handleCatalogImport(
  req: ExchangeRequest,
  res: ExchangeResponse,
  options: ExchangeOptions,
  filename: string
): Promise<void> {
  const result = await options.onImport(filename);
  const progressMsg = getImportProgressMessage(result);

  if (progressMsg !== null) {
    sendProgress(res, progressMsg);
  } else {
    sendSuccess(res);
  }
}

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

  const mode = parsed.mode;

  if (mode !== 'checkauth') {
    if (!(await ensureCookieAuth(req, res, options.cookieAuth))) return;
  }

  switch (mode) {
    case 'checkauth':
      await handleCatalogCheckAuth(req, res, options);

      return;
    case 'init':
      handleCatalogInit(res, options);

      return;
    case 'file': {
      const filename = parsed.filename;

      if (!filename) {
        sendFailure(res, 'Missing filename');

        return;
      }
      await handleCatalogFile(req, res, options, filename);

      return;
    }
    case 'import': {
      const filename = parsed.filename;

      if (!filename) {
        sendFailure(res, 'Missing filename');

        return;
      }
      try {
        await handleCatalogImport(req, res, options, filename);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
      }

      return;
    }
  }
}
