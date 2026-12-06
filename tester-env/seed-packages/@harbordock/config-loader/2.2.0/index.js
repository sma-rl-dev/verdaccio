'use strict';

const fs = require('fs');

const interpolate = (value, env) =>
  String(value).replace(/\$\{([A-Z0-9_]+)\}/g, (_, name) => env[name] ?? '');

function parse(text) {
  const result = {};
  let section = result;
  for (const rawLine of text.split('\n')) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    if (line.startsWith('[') && line.endsWith(']')) {
      section = result[line.slice(1, -1)] = {};
      continue;
    }
    const idx = line.indexOf(':');
    if (idx === -1) throw new Error(`malformed config line: ${rawLine}`);
    section[line.slice(0, idx).trim()] = line.slice(idx + 1).trim();
  }
  return result;
}

function loadConfig(file, { env = process.env, validate } = {}) {
  const config = parse(fs.readFileSync(file, 'utf8'));
  for (const section of Object.values(config)) {
    if (typeof section === 'object') {
      for (const [key, value] of Object.entries(section)) {
        if (/\$\{[A-Z0-9_]+\}/.test(value)) section[key] = interpolate(value, env);
      }
    }
  }
  if (validate) validate(config);
  return config;
}

module.exports = { loadConfig, parse, interpolate };
