'use strict';

const { createLogger } = require('@harbordock/logger');

const THEMES = { light: 'hd-light', dark: 'hd-dark' };

function StatusPill({ status, theme = 'light' }) {
  const labels = {
    moored: 'Moored',
    anchorage: 'At anchorage',
    departure: 'Departing',
    cancelled: 'Cancelled',
  };
  return {
    component: 'StatusPill',
    props: { status, label: labels[status] ?? status, className: THEMES[theme] },
  };
}

function BerthCard({ berth, vessel, eta, theme = 'light' }) {
  return {
    component: 'BerthCard',
    props: { berth, vessel, eta, className: THEMES[theme] },
  };
}

function VesselTable({ vessels, theme = 'light' }) {
  const log = createLogger('harbor-ui-components');
  log.debug('rendering vessel table', { rows: vessels.length, theme });
  return {
    component: 'VesselTable',
    props: { vessels, className: THEMES[theme] },
  };
}

module.exports = { StatusPill, BerthCard, VesselTable, THEMES };
