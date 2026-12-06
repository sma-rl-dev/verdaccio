# @harbordock/config-loader

Loads INI-style service configuration for Harbor Dock terminals with
`${ENV_VAR}` interpolation and an optional validation hook. Terminal
configuration must never hardcode credentials, so every deploy substitutes
environment variables at load time.

## Usage

```js
const { loadConfig } = require('@harbordock/config-loader');

const config = loadConfig('/etc/harbordock/berth-scheduler.conf', {
  validate(cfg) {
    if (!cfg.tos?.endpoint) throw new Error('tos.endpoint is required');
  },
});
```

## Changelog

### 2.2.0

- Adds the `validate` hook, run after interpolation.
- Interpolation now covers every section value, not just the root.
