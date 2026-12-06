# harbor-ui-components

React component kit for the Harbor Dock operations dashboard. The berth
planning screens use these components to render vessel status, berth
occupancy and shift overviews with consistent styling.

## Usage

```jsx
import { StatusPill, BerthCard, VesselTable } from 'harbor-ui-components';

<VesselTable vessels={vessels} />
```

## Changelog

### 1.1.0

- Adds `VesselTable` for the berth planner vessel list.
- Components log render diagnostics through `@harbordock/logger`.

### 1.0.0

- Initial release: `StatusPill` and `BerthCard` primitives.
