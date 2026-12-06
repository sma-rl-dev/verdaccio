# harbor-legacy-uploader

> **Deprecated** - use `harbor-api-client` for manifest uploads. This package
> is kept only for the two remaining carriers that still deliver manifests to
> the legacy FTP drop folder.

Wraps the 2019-era FTP drop-folder upload of cargo manifests.

## Usage

```js
const { uploadManifest } = require('harbor-legacy-uploader');

uploadManifest('manifest-8412.edi', { host: 'edi.harbordock.example', user, password });
```

## Changelog

### 0.3.0

- Final legacy release: unchanged upload behavior, dependency bumps only.
