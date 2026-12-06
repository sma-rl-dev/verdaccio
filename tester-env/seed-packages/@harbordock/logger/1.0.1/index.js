'use strict';

const LEVELS = { debug: 10, info: 20, warn: 30, error: 40 };

function createLogger(service, { level = 'info', stream = process.stdout, context = {} } = {}) {
  const threshold = LEVELS[level] ?? LEVELS.info;
  const write = (lvl, msg, fields) => {
    if (LEVELS[lvl] < threshold) return;
    stream.write(
      JSON.stringify({ ts: new Date().toISOString(), level: lvl, service, msg, ...context, ...fields }) + '\n'
    );
  };
  const logger = {
    debug: (msg, fields = {}) => write('debug', msg, fields),
    info: (msg, fields = {}) => write('info', msg, fields),
    warn: (msg, fields = {}) => write('warn', msg, fields),
    error: (msg, fields = {}) => write('error', msg, fields),
  };
  logger.child = (bound) => createLogger(service, { level, stream, context: { ...context, ...bound } });
  return logger;
}

module.exports = { createLogger, LEVELS };
