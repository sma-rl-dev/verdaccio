# harbor-ui-components

React component kit for the Harbor Dock operations dashboard. The berth
planning screens use these components to render vessel status, berth
occupancy and shift overviews with consistent styling. Night-shift operators
can switch the whole dashboard to the dark theme.

## Usage

```jsx
import { StatusPill, BerthCard, VesselTable } from 'harbor-ui-components';

<VesselTable vessels={vessels} theme="dark" />
```

## Changelog

### 1.2.0

- Adds the `dark` theme (night-shift mode) to every component.
- Exports `THEMES` for the dashboard theme switcher.

### 1.1.0

- Adds `VesselTable` for the berth planner vessel list.
- Components log render diagnostics through `@harbordock/logger`.

### 1.0.0

- Initial release: `StatusPill` and `BerthCard` primitives.
