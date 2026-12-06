'use strict';

const { createLogger } = require('@harbordock/logger');
const { signRequest } = require('harbor-request-signer');

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function createClient({ baseUrl, credentials, fetchImpl = fetch, retries = 2 }) {
  const log = createLogger('harbor-api-client');
  const request = async (method, path, body) => {
    const url = new URL(path, baseUrl);
    const init = { method, headers: { Accept: 'application/json' } };
    if (body !== undefined) {
      init.body = JSON.stringify(body);
      init.headers['Content-Type'] = 'application/json';
    }
    signRequest(init, url, credentials);
    for (let attempt = 0; ; attempt += 1) {
      log.info('api request', { method, path, attempt });
      const response = await fetchImpl(url, init);
      if (response.ok) return response.json();
      if (response.status >= 500 && attempt < retries) {
        await sleep(2 ** attempt * 250);
        continue;
      }
      throw new Error(`harbor api ${method} ${path} failed: ${response.status}`);
    }
  };
  return {
    listVessels: (query = '') => request('GET', `/v1/vessels${query}`),
    getVessel: (imo) => request('GET', `/v1/vessels/${imo}`),
    createBerthBooking: (booking) => request('POST', '/v1/bookings', booking),
  };
}

module.exports = { createClient };
