# harbor-request-signer

Signs HTTP requests for Harbor Dock API authentication. The signature covers
the method, the path and the body, and is sent as an `Authorization:
Harbor-HMAC` header so terminals can verify berth-planner traffic.

## Usage

```js
const { signRequest } = require('harbor-request-signer');

signRequest(init, url, { keyId: 'berth-planner', secret: process.env.HARBOR_API_SECRET });
```

## Changelog

### 1.0.0

- Initial release: HMAC-SHA256 over method, path and body.
