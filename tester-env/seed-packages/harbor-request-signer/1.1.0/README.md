# harbor-request-signer

Signs HTTP requests for Harbor Dock API authentication. The signature covers
the method, the path, the canonically-sorted query and the body, and is sent
as an `Authorization: Harbor-HMAC` header so terminals can verify
berth-planner traffic.

## Usage

```js
const { signRequest } = require('harbor-request-signer');

signRequest(init, url, { keyId: 'berth-planner', secret: process.env.HARBOR_API_SECRET });
```

## Changelog

### 1.1.0

- The query string is now canonicalized (sorted, encoded) before signing, so
  callers can rely on the query order.

### 1.0.0

- Initial release: HMAC-SHA256 over method, path and body.
