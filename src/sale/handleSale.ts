import {
  getAttachmentExtensions,
  getMimeFromRequest,
  isAttachmentByFilename,
} from '../attachments/index.js';
import { parseOrders } from '../commerceml/parser/index.js';
import type { ExchangeOptions, ExchangeRequest, ExchangeResponse } from '../options/index.js';
import {
  ensureCookieAuth,
  parseExchangeQuery,
  sendCheckAuthSuccess,
  sendFailure,
  sendInitSuccess,
  sendSuccess,
  sendXml,
} from '../protocol/index.js';
import { readRequestBody, toErrorMessage } from '../request/index.js';
import { isXmlEntryPath, isZipBuffer, unpackZipToEntries } from '../zip/index.js';
import { ordersPayloadToXml } from './ordersPayloadToXml.js';

async function handleSaleCheckAuth(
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

function handleSaleInit(res: ExchangeResponse, options: ExchangeOptions): void {
  sendInitSuccess(res, options.file_limit, options.zip);
}

async function handleSaleQuery(res: ExchangeResponse, options: ExchangeOptions): Promise<void> {
  const ordersPayload = await options.getOrders();

  sendXml(res, ordersPayloadToXml(ordersPayload));
}

async function handleSaleSuccess(res: ExchangeResponse, options: ExchangeOptions): Promise<void> {
  if (options.onSuccess) await options.onSuccess('sale');
  sendSuccess(res);
}

async function handleSaleFileAsZip(
  res: ExchangeResponse,
  options: ExchangeOptions,
  body: Buffer
): Promise<void> {
  const entries = await unpackZipToEntries(body, options.file_limit);
  const xmlEntries = entries.filter((e) => isXmlEntryPath(e.path));
  const otherEntries = entries.filter((e) => !isXmlEntryPath(e.path));

  for (const { path: entryPath, content } of xmlEntries) {
    const orders = parseOrders(content);

    if (options.onSaleFileParsed) {
      await options.onSaleFileParsed(entryPath, orders);
    }
    await options.onSaleFile(entryPath, content);
  }
  for (const { path: pathInArchive, content } of otherEntries) {
    if (options.onSaleArchiveEntry) {
      await options.onSaleArchiveEntry(pathInArchive, content);
    }
  }
  sendSuccess(res);
}

async function handleSaleFileAsAttachment(
  req: ExchangeRequest,
  res: ExchangeResponse,
  options: ExchangeOptions,
  filename: string,
  body: Buffer
): Promise<void> {
  if (!options.onSaleAttachment) {
    sendFailure(res, 'Unsupported file type');

    return;
  }
  const mimeType = getMimeFromRequest(req);

  await options.onSaleAttachment(filename, body, mimeType);
  sendSuccess(res);
}

async function handleSaleFileAsXml(
  res: ExchangeResponse,
  options: ExchangeOptions,
  filename: string,
  body: Buffer
): Promise<void> {
  const orders = parseOrders(body);

  if (options.onSaleFileParsed) {
    await options.onSaleFileParsed(filename, orders);
  }
  await options.onSaleFile(filename, body);
  sendSuccess(res);
}

async function handleSaleFile(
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
      await handleSaleFileAsZip(res, options, body);
    } catch (err) {
      sendFailure(res, toErrorMessage(err));
    }

    return;
  }

  const attachmentExtensions = getAttachmentExtensions(options.allowedAttachmentExtensions);

  if (isAttachmentByFilename(filename, attachmentExtensions)) {
    try {
      await handleSaleFileAsAttachment(req, res, options, filename, body);
    } catch (err) {
      sendFailure(res, toErrorMessage(err));
    }

    return;
  }

  try {
    await handleSaleFileAsXml(res, options, filename, body);
  } catch (err) {
    sendFailure(res, toErrorMessage(err));
  }
}

/**
 * Handle sale exchange steps: checkauth, init, query, success, file.
 */
export async function handleSale(
  req: ExchangeRequest,
  res: ExchangeResponse,
  options: ExchangeOptions
): Promise<void> {
  const parsed = parseExchangeQuery(req);

  if (!parsed || parsed.type !== 'sale') return;

  const mode = parsed.mode;

  if (mode !== 'checkauth') {
    if (!(await ensureCookieAuth(req, res, options.cookieAuth))) return;
  }

  switch (mode) {
    case 'checkauth':
      await handleSaleCheckAuth(req, res, options);

      return;
    case 'init':
      handleSaleInit(res, options);

      return;
    case 'query':
      try {
        await handleSaleQuery(res, options);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
      }

      return;
    case 'success':
      try {
        await handleSaleSuccess(res, options);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
      }

      return;
    case 'file': {
      const filename = parsed.filename;

      if (!filename) {
        sendFailure(res, 'Missing filename');

        return;
      }
      await handleSaleFile(req, res, options, filename);

      return;
    }
  }
}
