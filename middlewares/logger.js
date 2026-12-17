export function createLogger(log = (line) => console.log(line)) {
  return function requestLogger(req, res, next) {
    const startedAt = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(
        (Number(process.hrtime.bigint() - startedAt) / 1_000_000).toFixed(2),
      );
      log(`${new Date().toISOString()} ${req.method} ${req.originalUrl} ${res.statusCode} ${durationMs}ms`);
    });
    next();
  };
}
