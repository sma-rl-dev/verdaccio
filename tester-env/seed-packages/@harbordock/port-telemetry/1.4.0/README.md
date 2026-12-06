# @harbordock/port-telemetry

Metrics SDK for quay-side equipment at Harbor Dock terminals. Counts berth
moves, crane lifts and gate transactions so the terminal dashboard can chart
utilization per berth and per shift.

## Usage

```js
const { Registry } = require('@harbordock/port-telemetry');

const telemetry = new Registry('HD-ANT-1');
const moves = telemetry.counter('crane_moves', { crane: 'GHC-04' });
moves.inc();
```

## Changelog

### 1.4.0

- Labeled counters via `registry.counter(name, labels)` with `.inc(step)`.
- `snapshot()` for scraping all metrics of one terminal.
