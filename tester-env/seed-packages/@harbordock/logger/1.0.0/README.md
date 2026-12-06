# @harbordock/logger

Structured JSON logger used by all Harbor Dock platform services. Every log
line is a single JSON object so the vessel-event pipeline can index it without
regex parsing.

## Usage

```js
const { createLogger } = require('@harbordock/logger');

const log = createLogger('berth-scheduler');
log.info('berth allocated', { berth: 'D07', vessel: 'MV NORDWIND' });
```

## Changelog

### 1.0.0

- Initial release: `createLogger(service)` with debug/info/warn/error levels.
- JSON lines on stdout with `ts`, `level`, `service` and `msg` fields.
