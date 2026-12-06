# @harbordock/port-telemetry

Metrics SDK for quay-side equipment at Harbor Dock terminals. Counts berth
moves, crane lifts and gate transactions, and observes crane cycle times so
the terminal dashboard can chart utilization and dwell per berth and shift.

## Usage

```js
const { Registry } = require('@harbordock/port-telemetry');

const telemetry = new Registry('HD-ANT-1');
telemetry.counter('crane_moves', { crane: 'GHC-04' }).inc();
telemetry.histogram('crane_cycle_seconds', { crane: 'GHC-04' }).observe(48.2);
```

## Changelog

### 1.5.0

- Adds `registry.histogram(name, labels)` with `.observe(seconds)`.
- Snapshots now include histogram aggregates (count, sum, buckets).

### 1.4.0

- Labeled counters via `registry.counter(name, labels)` with `.inc(step)`.
- `snapshot()` for scraping all metrics of one terminal.
