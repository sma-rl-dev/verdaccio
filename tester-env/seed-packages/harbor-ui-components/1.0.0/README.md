# harbor-ui-components

React component kit for the Harbor Dock operations dashboard. The berth
planning screens use these components to render vessel status, berth
occupancy and shift overviews with consistent styling.

## Usage

```jsx
import { StatusPill, BerthCard } from 'harbor-ui-components';

<BerthCard berth="D07" vessel="MV NORDWIND" eta="2026-11-18T06:30Z">
  <StatusPill status="moored" />
</BerthCard>
```

## Changelog

### 1.0.0

- Initial release: `StatusPill` and `BerthCard` primitives.
