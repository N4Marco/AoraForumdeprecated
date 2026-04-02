const formatTime = () => {
  const now = new Date()
  const hh = String(now.getHours()).padStart(2, '0')
  const mm = String(now.getMinutes()).padStart(2, '0')
  const ss = String(now.getSeconds()).padStart(2, '0')
  const ms = String(now.getMilliseconds()).padStart(3, '0')
  return `${hh}:${mm}:${ss}.${ms}`
}

const LEVEL_METHODS = {
  LOG: 'log',
  INFO: 'info',
  WARN: 'warn',
  ERROR: 'error',
  DEBUG: 'log'
}

const emit = (level, location, fn, ...args) => {
  try {
    const prefix = `[${formatTime()}][${location}][${fn}]:`
    const method = LEVEL_METHODS[level] ?? 'log'
    // eslint-disable-next-line no-console
    console[method](prefix, ...args)
  } catch (_) {
    // no-op: logging should never break app flow
  }
}

export const createLogger = (location) => ({
  log:   (fn, ...args) => emit('LOG',   location, fn, ...args),
  info:  (fn, ...args) => emit('INFO',  location, fn, ...args),
  warn:  (fn, ...args) => emit('WARN',  location, fn, ...args),
  error: (fn, ...args) => emit('ERROR', location, fn, ...args),
  debug: (fn, ...args) => emit('DEBUG', location, fn, ...args)
})
