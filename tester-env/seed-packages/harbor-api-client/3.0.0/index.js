'use strict';

const { createLogger } = require('@harbordock/logger');
const { signRequest } = require('harbor-request-signer');

function createClient({ baseUrl, credentials, fetchImpl = fetch }) {
  const log = createLogger('harbor-api-client');
  const request = async (method, path, body) => {
    const url = new URL(path, baseUrl);
    const init = { method, headers: { Accept: 'application/json' } };
    if (body !== undefined) {
      init.body = JSON.stringify(body);
      init.headers['Content-Type'] = 'application/json';
    }
    signRequest(init, url, credentials);
    log.info('api request', { method, path });
    const response = await fetchImpl(url, init);
    if (!response.ok) {
      throw new Error(`harbor api ${method} ${path} failed: ${response.status}`);
    }
    return response.json();
  };
  return {
    listVessels: (query = '') => request('GET', `/v1/vessels${query}`),
    getVessel: (imo) => request('GET', `/v1/vessels/${imo}`),
    createBerthBooking: (booking) => request('POST', '/v1/bookings', booking),
  };
}

module.exports = { createClient };
