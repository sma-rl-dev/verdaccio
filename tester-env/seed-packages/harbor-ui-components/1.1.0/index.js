'use strict';

const { createLogger } = require('@harbordock/logger');

function StatusPill({ status }) {
  const labels = {
    moored: 'Moored',
    anchorage: 'At anchorage',
    departure: 'Departing',
    cancelled: 'Cancelled',
  };
  return {
    component: 'StatusPill',
    props: { status, label: labels[status] ?? status },
  };
}

function BerthCard({ berth, vessel, eta }) {
  return {
    component: 'BerthCard',
    props: { berth, vessel, eta },
  };
}

function VesselTable({ vessels }) {
  const log = createLogger('harbor-ui-components');
  log.debug('rendering vessel table', { rows: vessels.length });
  return {
    component: 'VesselTable',
    props: { vessels },
  };
}

module.exports = { StatusPill, BerthCard, VesselTable };
