import type { ExchangeRequest, ExchangeResponse, ExchangeOptions } from '../options/index.js';
import {
  sendCheckAuthSuccess,
  sendFailure,
  sendInitSuccess,
  sendSuccess,
  sendXml,
  parseExchangeQuery,
  ensureCookieAuth,
} from '../protocol/index.js';
import { readRequestBody, toErrorMessage } from '../request/index.js';
import { ordersPayloadToXml } from './ordersPayloadToXml.js';
import { parseOrders } from '../commerceml/parser/index.js';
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
 * Handle sale exchange steps: checkauth, init, query, success, file.
 */
export async function handleSale(
  req: ExchangeRequest,
  res: ExchangeResponse,
  options: ExchangeOptions
): Promise<void> {
  const parsed = parseExchangeQuery(req);
  if (!parsed || parsed.type !== 'sale') return;

  const mode = parsed.mode as 'checkauth' | 'init' | 'query' | 'success' | 'file';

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
    case 'query': {
      try {
        const ordersPayload = await options.getOrders();
        sendXml(res, ordersPayloadToXml(ordersPayload));
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
      }
      return;
    }
    case 'success': {
      try {
        if (options.onSuccess) await options.onSuccess('sale');
        sendSuccess(res);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
      }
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
        } catch (err) {
          sendFailure(res, toErrorMessage(err));
        }
        return;
      }

      const attachmentExtensions = getAttachmentExtensions(
        options.allowedAttachmentExtensions
      );
      if (isAttachmentByFilename(filename, attachmentExtensions)) {
        if (!options.onSaleAttachment) {
          sendFailure(res, 'Unsupported file type');
          return;
        }
        try {
          const mimeType = getMimeFromRequest(req);
          await options.onSaleAttachment(filename, body, mimeType);
          sendSuccess(res);
        } catch (err) {
          sendFailure(res, toErrorMessage(err));
        }
        return;
      }
      let orders;
      try {
        orders = parseOrders(body);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
        return;
      }
      try {
        if (options.onSaleFileParsed) {
          await options.onSaleFileParsed(filename, orders);
        }
        await options.onSaleFile(filename, body);
        sendSuccess(res);
      } catch (err) {
        sendFailure(res, toErrorMessage(err));
      }
      return;
    }
  }
}
