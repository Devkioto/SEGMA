const LOG_LEVELS = { debug: 0, info: 1, warn: 2, error: 3 };
const currentLevel = LOG_LEVELS[import.meta.env.VITE_LOG_LEVEL] ?? 1;

function fmt(level, msg, ctx) {
  const ts = new Date().toISOString().slice(11, 23);
  return `[${ts}] [${level}] ${msg}`;
}

export const logger = {
  debug: (msg, ctx) => { if (currentLevel <= 0) console.debug(fmt('DBG', msg), ctx); },
  info: (msg, ctx) => { if (currentLevel <= 1) console.info(fmt('INFO', msg), ctx); },
  warn: (msg, ctx) => { if (currentLevel <= 2) console.warn(fmt('WARN', msg), ctx); },
  error: (msg, ctx) => { if (currentLevel <= 3) console.error(fmt('ERR', msg), ctx); },
};
