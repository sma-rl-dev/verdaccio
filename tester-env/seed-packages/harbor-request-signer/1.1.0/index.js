'use strict';

const crypto = require('crypto');

function canonicalQuery(url) {
  const params = [...url.searchParams.entries()].sort(([a], [b]) => a.localeCompare(b));
  return params.map(([key, value]) => `${key}=${value}`).join('&');
}

function signRequest(init, url, { keyId, secret }) {
  const parts = [
    init.method ?? 'GET',
    url.pathname,
    canonicalQuery(url),
    init.body ?? '',
  ];
  const signature = crypto
    .createHmac('sha256', secret)
    .update(parts.join('\n'))
    .digest('hex');
  init.headers ??= {};
  init.headers.Authorization = `Harbor-HMAC keyId="${keyId}" signature="${signature}"`;
  return init;
}

module.exports = { signRequest, canonicalQuery };
