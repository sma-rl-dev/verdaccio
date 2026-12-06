'use strict';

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

module.exports = { StatusPill, BerthCard };
