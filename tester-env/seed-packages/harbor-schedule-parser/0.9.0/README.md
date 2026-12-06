# harbor-schedule-parser

Parses the vessel schedule formats exchanged between Harbor Dock and
visiting carriers: berth-planner CSV exports and SMDG-style EDI interchanges.
QA uses this package to golden-test schedule ingestion against recorded
carrier samples.

> **Beta** - 0.x: the EDI reader only covers berthing schedules so far.

## Usage

```js
const { parseScheduleCsv } = require('harbor-schedule-parser');

const visits = parseScheduleCsv('berth,vessel,eta\nD07,MV NORDWIND,2026-11-18T06:30Z');
```

## Changelog

### 0.9.0

- Initial beta: `parseScheduleCsv` and `parseEdiInterchange` (berthing only).
