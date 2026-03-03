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
    // Save or parse import.xml / offers.xml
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
    // Receive file from 1C (e.g. order status updates)
    console.log('Sale file:', filename, content.length);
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

### Parsing catalog and offers

To parse files received from 1C, use the built-in parsers:

```javascript
import { parseCatalog, parseOffers } from '1c-exchange';

// In onCatalogFile after receiving content:
const catalog = parseCatalog(content);  // import.xml
const offers = parseOffers(content);    // offers.xml
```

## API

- **createExchangeHandler(options)** — returns a handler `(req, res) => Promise<void>` for the exchange route.
- **ExchangeOptions** — configuration type: `auth`, `file_limit`, `zip`, `onCatalogFile`, `onImport`, `getOrders`, `onSaleFile`, and optionally `cookieAuth`, `onSuccess`.
- **parseCatalog(xml)**, **parseOffers(xml)** — parse catalog/offers XML into typed structures.
- **buildOrdersXml(orders[, options])** — build orders XML from an array of objects (used internally when `getOrders()` returns an array).
- Types: **CommerceMLOrder**, **OrderItem**, **OrderContragent**, **OrderAddress**, etc. are exported from the package.

## Requirements

- Node.js >= 18
- ESM (`"type": "module"`)

## License

MIT
