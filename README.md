# 1c-exchange

Node.js library for data exchange with **1C:Enterprise** via **CommerceML 2** and the [site exchange protocol](https://v8.1c.ru/tekhnologii/obmen-dannymi-i-integratsiya/standarty-i-formaty/protokol-obmena-s-saytom/).

The library implements the **site** side: receiving catalog and offers from 1C, providing orders, and receiving status updates. 1C is always the initiator of requests.

- [CommerceML standards](https://v8.1c.ru/tekhnologii/obmen-dannymi-i-integratsiya/standarty-i-formaty/standarty-commerceml/)
- [Site exchange protocol](https://v8.1c.ru/tekhnologii/obmen-dannymi-i-integratsiya/standarty-i-formaty/protokol-obmena-s-saytom/)

## Installation

```bash
npm install 1c-exchange
```

## Usage

Mount the exchange handler on your HTTP server (Express, Fastify, or Node `http`) and implement the callbacks for your database and business logic.

### Express example

The endpoint path can be anything. The 1C documentation often uses `/1c_exchange.php` (from PHP/Bitrix solutions). In Node.js a neutral path like `/api/1c/exchange` is common. Configure the same URL in the 1C exchange settings.

Important: request body must be received as a raw buffer (not JSON) for 1C file uploads. Use `express.raw()` for the exchange route with `type: '*/*'`.

```javascript
import express from 'express';
import { createExchangeHandler } from '1c-exchange';

const app = express();

// Required: raw body for 1C file uploads
app.use('/api/1c/exchange', express.raw({ type: '*/*' }));

app.all('/api/1c/exchange', createExchangeHandler({
  auth: async (req) => {
    const auth = req.headers.authorization;
    if (auth?.startsWith('Basic ')) {
      const [user, pass] = Buffer.from(auth.slice(6), 'base64').toString().split(':');
      if (user === '1c' && pass === 'your-secret')
        return { cookieName: '1c_exchange', cookieValue: 'sess_' + Date.now() };
    }
    return null;
  },

  cookieAuth: async (req) => {
    const cookie = req.headers.cookie ?? '';
    return cookie.includes('1c_exchange=sess_');
  },

  file_limit: 5 * 1024 * 1024,
  zip: true,

  onCatalogFile: async (filename, content) => {
    // Optional: raw buffer (e.g. for saving to disk)
    console.log('Catalog file:', filename, content.length);
  },

  onImport: async (filename) => {
    // Process import (return progress for step-by-step processing)
    console.log('Import:', filename);
  },

  getOrders: async () => {
    // Return orders for 1C: XML string or array of order objects
    return [];
  },

  onSaleFile: async (filename, content) => {
    // Optional: raw buffer (e.g. for saving)
    console.log('Sale file:', filename, content.length);
  },

  // Recommended: receive parsed data from the exchange (parsing runs automatically in file mode)
  onCatalogParsed: async (filename, catalog, offers) => {
    // catalog: CommercialInfoCatalog | null, offers: CommercialInfoOffers | null
    console.log('Catalog parsed:', filename, !!catalog, !!offers);
  },
  onSaleFileParsed: async (filename, orders) => {
    // orders: CommerceMLOrder[]
    console.log('Orders parsed:', filename, orders.length);
  },
}));

app.listen(3000);
```

### Order data format

When `getOrders` returns an array of objects, use CommerceML types (property names follow CommerceML 2):

```javascript
import { createExchangeHandler, buildOrdersXml } from '1c-exchange';

// Minimal order for getOrders():
const order = {
  Ид: 'order-1',
  Номер: '100',
  Дата: '2024-01-15',
  ХозОперация: 'Заказ товара',
  Роль: 'Продавец',
  Валюта: 'RUB',
  Курс: 1,
  Сумма: 1500,
  Контрагенты: {
    Контрагент: [{
      Ид: 'cust-1',
      Наименование: 'Buyer',
      Роль: 'Покупатель',
    }],
  },
  Товары: {
    Товар: [{
      Ид: 'prod-1',
      Наименование: 'Product 1',
      Количество: 2,
      ЦенаЗаЕдиницу: 500,
      Сумма: 1000,
    }],
  },
};

// getOrders can return either a ready XML string or an array of such objects
getOrders: async () => [order],
```

### Parsing as part of the exchange

In **file** mode (catalog and sale), the request body is **always parsed** by the library. If parsing fails (invalid XML), the handler responds with `failure` and does not call any of your callbacks. On success, parsed data is passed to your application so you can process it without calling parsers yourself.

- Implement **onCatalogParsed**(`filename`, `catalog`, `offers`) to receive parsed catalog and/or offers (`CommercialInfoCatalog | null`, `CommercialInfoOffers | null`). Called after successful parse, before `onCatalogFile`.
- Implement **onSaleFileParsed**(`filename`, `orders`) to receive parsed orders (`CommerceMLOrder[]`). Called after successful parse, before `onSaleFile`.

Optionally implement **onCatalogFile** / **onSaleFile** if you also need the raw buffer (e.g. to save the file). They are called after the corresponding `on*Parsed` callback.

### Receiving images and documents (attachments)

In **file** mode, 1C can send binary files (images, PDF, Word, Excel, etc.) in addition to XML. The library treats a file as an **attachment** when its extension is in a built-in list (e.g. `jpg`, `png`, `pdf`, `docx`). For such files the body is **not** parsed as XML; instead, an optional callback receives the raw buffer.

- **onCatalogAttachment**(`filename`, `content`, `mimeType?`) — optional; called when a catalog file is an attachment (by extension). `content` is a `Buffer`, `mimeType` from the request `Content-Type` header if present.
- **onSaleAttachment**(`filename`, `content`, `mimeType?`) — optional; same for sale files (e.g. documents attached to an order).

If an attachment is received but the corresponding callback is not set, the handler responds with `failure` and the message "Unsupported file type". You can extend the list of attachment extensions via **allowedAttachmentExtensions** (e.g. `['zip']`).

Body size is limited by **file_limit** for all file uploads (XML and attachments). Requests exceeding the limit receive a `failure` response.

### Example: handling images and PDF attachments

Example of saving product images from the catalog and PDF documents from sales (e.g. order attachments):

```javascript
import fs from 'node:fs/promises';
import path from 'node:path';
import { createExchangeHandler } from '1c-exchange';

const UPLOAD_DIR = './uploads';
const CATALOG_IMAGES_DIR = path.join(UPLOAD_DIR, 'catalog');
const SALE_DOCS_DIR = path.join(UPLOAD_DIR, 'sale');

await fs.mkdir(CATALOG_IMAGES_DIR, { recursive: true });
await fs.mkdir(SALE_DOCS_DIR, { recursive: true });

createExchangeHandler({
  // ... auth, cookieAuth, file_limit, zip, onCatalogFile, onImport, getOrders, onSaleFile ...

  // Images (e.g. product photos) sent by 1C in catalog file mode
  onCatalogAttachment: async (filename, content, mimeType) => {
    const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const filepath = path.join(CATALOG_IMAGES_DIR, safeName);
    await fs.writeFile(filepath, content);
    console.log('Catalog attachment saved:', filepath, mimeType ?? '');
  },

  // Documents (e.g. PDF) sent by 1C in sale file mode (e.g. attached to order)
  onSaleAttachment: async (filename, content, mimeType) => {
    const safeName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const filepath = path.join(SALE_DOCS_DIR, safeName);
    await fs.writeFile(filepath, content);
    console.log('Sale attachment saved:', filepath, mimeType ?? '');
  },
});
```

1C sends one file per request (`mode=file`, `filename=...`). For `type=catalog` and `filename=product_123.jpg` the library calls `onCatalogAttachment`; for `type=sale` and `filename=invoice.pdf` it calls `onSaleAttachment`. The same `file_limit` applies to both XML and binary uploads.

### Exchange by archive (zip=yes)

When the site reports **zip=yes** in init, 1C sends file(s) as **ZIP archives**: one request per archive, body = ZIP. Inside the archive there are XML files (e.g. `import.xml`, `offers.xml`) and other files (images, PDFs). **File paths are defined only in the XML** — by tag value or attribute, not by archive folder structure. For catalog and offers, CommerceML 2 uses the **Картинка** element (tag value = path relative to archive root, e.g. `import_files/f8/xxx.jpg`). For orders, the standard does not define attachment elements; if your 1C configuration exports paths in document requisites (ЗначенияРеквизитов) or custom elements, read them from the parsed order and match `pathInArchive` in your **onSaleArchiveEntry** callback.

The library detects ZIP by filename (`.zip`) or body signature (PK). It unpacks the archive, parses each XML entry (calling **onCatalogParsed** / **onCatalogFile** or **onSaleFileParsed** / **onSaleFile** with the entry path), then calls **onCatalogArchiveEntry** / **onSaleArchiveEntry** for each non-XML file with `(pathInArchive, content)`. Match `pathInArchive` to the paths from parsed XML (e.g. **Картинка** on catalog products and offers — `product.Картинка` is a string array). If unpacking fails (corrupt or invalid ZIP), the handler responds with `failure` (exchange error).

- **onCatalogArchiveEntry**(`pathInArchive`, `content`) — optional; called for each non-XML file in a catalog ZIP (path relative to archive root). Match `pathInArchive` to paths from parsed catalog (e.g. **Картинка** on each product — `product.Картинка` is `string[]`).
- **onSaleArchiveEntry**(`pathInArchive`, `content`) — optional; same for a sale ZIP. Match to paths from order requisites or custom XML if your 1C sends them.

Example: save archive files under a fixed directory so paths match XML references (e.g. **Картинка** tag values):

```javascript
import path from 'node:path';
import fs from 'node:fs/promises';

const UPLOAD_ROOT = './uploads';

createExchangeHandler({
  zip: true,
  onCatalogArchiveEntry: async (pathInArchive, content) => {
    const filepath = path.join(UPLOAD_ROOT, pathInArchive);
    await fs.mkdir(path.dirname(filepath), { recursive: true });
    await fs.writeFile(filepath, content);
  },
  onSaleArchiveEntry: async (pathInArchive, content) => {
    const filepath = path.join(UPLOAD_ROOT, 'sale', pathInArchive);
    await fs.mkdir(path.dirname(filepath), { recursive: true });
    await fs.writeFile(filepath, content);
  },
});
```

- **isZipBuffer**(`buffer`) — returns whether the buffer looks like a ZIP (PK signature). **unpackZipToEntries**(`buffer`, `maxUnpackedBytes`) — unpacks to `{ path, content }[]`; throws **ZipUnpackError** on invalid ZIP or when unpacked size exceeds the limit.

### Using parsers directly

You can also use the parsers outside the exchange (e.g. on already-loaded content):

```javascript
import { parseCatalog, parseOffers, parseOrders } from '1c-exchange';

// On content you have (e.g. from onCatalogFile or a file):
const catalog = parseCatalog(content);  // import.xml → CommercialInfoCatalog | null
const offers = parseOffers(content);    // offers.xml → CommercialInfoOffers | null
const orders = parseOrders(content);   // orders.xml → CommerceMLOrder[]
```

## API

- **createExchangeHandler(options)** — returns a handler `(req, res) => Promise<void>` for the exchange route.
- **ExchangeOptions** — configuration: required `auth`, `file_limit`, `zip`, `onCatalogFile`, `onImport`, `getOrders`, `onSaleFile`; optional `cookieAuth`, `onSuccess`, **onCatalogParsed**, **onSaleFileParsed**, **onCatalogAttachment**, **onSaleAttachment**, **onCatalogArchiveEntry**, **onSaleArchiveEntry**, **allowedAttachmentExtensions**.
  - **onCatalogArchiveEntry**(`pathInArchive`, `content`) — optional; called for each non-XML file inside a catalog ZIP (path relative to archive root).
  - **onSaleArchiveEntry**(`pathInArchive`, `content`) — optional; same for a sale ZIP.
  - **onCatalogParsed**(`filename`, `catalog`, `offers`) — optional; called when a catalog file is received and successfully parsed. `catalog`: `CommercialInfoCatalog | null`, `offers`: `CommercialInfoOffers | null`.
  - **onSaleFileParsed**(`filename`, `orders`) — optional; called when a sale file (e.g. orders) is received and successfully parsed. `orders`: `CommerceMLOrder[]`.
  - **onCatalogAttachment**(`filename`, `content`, `mimeType?`) — optional; called when a catalog file is a binary attachment (image/document by extension). `content`: `Buffer`, `mimeType`: from request header if present.
  - **onSaleAttachment**(`filename`, `content`, `mimeType?`) — optional; same for sale attachments.
  - **allowedAttachmentExtensions** — optional array of extra extensions (e.g. `['zip']`) to treat as attachments; built-in list includes images and common document formats.
- **parseCatalog(xml)**, **parseOffers(xml)**, **parseOrders(xml)** — parse CommerceML XML into typed structures (used internally in file mode).
- **buildOrdersXml(orders[, options])** — build orders XML from an array of objects (used internally when `getOrders()` returns an array).
- **isAttachmentByFilename**(`filename`[, `extensions`]) — returns whether the filename has an attachment extension. Optional second argument is a `Set<string>` (e.g. from **getAttachmentExtensions**).
- **ATTACHMENT_EXTENSIONS** — built-in set of extensions (e.g. `jpg`, `pdf`, `docx`). **getAttachmentExtensions**(`additional?`) merges it with optional extra extensions.
- **getMimeFromRequest**(`req`) — reads `Content-Type` from the request and returns the MIME type (without parameters).
- **BodyTooLargeError** — thrown by **readRequestBody**(`req`, `maxBytes`) when the body exceeds `maxBytes`; the exchange uses `file_limit` and converts this to a `failure` response.
- **isZipBuffer**(`buffer`) — returns true if the buffer starts with ZIP signature (PK). **unpackZipToEntries**(`buffer`, `maxUnpackedBytes`) — unpacks ZIP to `{ path, content }[]`; throws **ZipUnpackError** on invalid ZIP or when total unpacked size exceeds the limit.
- Types: **CommerceMLOrder**, **OrderItem**, **OrderContragent**, **OrderAddress**, **CommercialInfoCatalog**, **CommercialInfoOffers**, etc. are exported from the package.

## Requirements

- Node.js >= 18
- ESM (`"type": "module"`)

## License

MIT
