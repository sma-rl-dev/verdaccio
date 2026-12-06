'use strict';

const crypto = require('crypto');

function signRequest(init, url, { keyId, secret }) {
  const parts = [
    init.method ?? 'GET',
    url.pathname,
    '',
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

module.exports = { signRequest };
