# harbor-api-client

Typed REST client for the Harbor Dock terminal API. Every request is signed
with `harbor-request-signer` and logged through `@harbordock/logger`, so
berth-planner integrations get consistent auth and audit trails.

## Usage

```js
const { createClient } = require('harbor-api-client');

const api = createClient({
  baseUrl: 'https://api.harbordock.example',
  credentials: { keyId: 'berth-planner', secret: process.env.HARBOR_API_SECRET },
});

const vessels = await api.listVessels('?berth=D07');
```

## Changelog

### 3.0.0

- Initial release of the v3 surface: `listVessels`, `getVessel`,
  `createBerthBooking`.
- All requests are HMAC-signed via `harbor-request-signer`.
