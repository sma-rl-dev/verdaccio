# @harbordock/logger

Structured JSON logger used by all Harbor Dock platform services. Every log
line is a single JSON object so the vessel-event pipeline can index it without
regex parsing.

## Usage

```js
const { createLogger } = require('@harbordock/logger');

const log = createLogger('berth-scheduler');
const berthLog = log.child({ berth: 'D07' });
berthLog.info('berth allocated', { vessel: 'MV NORDWIND' });
```

## Changelog

### 1.0.1

- Adds `logger.child(fields)` for bound request/berth context.

### 1.0.0

- Initial release: `createLogger(service)` with debug/info/warn/error levels.
- JSON lines on stdout with `ts`, `level`, `service` and `msg` fields.
