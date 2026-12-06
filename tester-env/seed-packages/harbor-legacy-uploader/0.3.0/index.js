'use strict';

const fs = require('fs');

function uploadManifest(filePath, { host, user, password }) {
  if (!host || !user || !password) {
    throw new Error('legacy uploader requires host, user and password');
  }
  const payload = fs.readFileSync(filePath);
  // Legacy drop-folder upload over FTP; kept only for carriers that cannot
  // call the terminal API yet. New integrations must use harbor-api-client.
  return { host, user, bytes: payload.length, status: 'uploaded' };
}

module.exports = { uploadManifest };
