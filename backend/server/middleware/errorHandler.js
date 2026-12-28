function errorHandler(err, _req, res, _next) {
  if (!err.status) console.error(err);
  if (!res.headersSent) {
    const payload = { error: err.status ? err.message : "Server error" };
    if (typeof err.retryAfter === "number") {
      res.set("Retry-After", String(err.retryAfter));
      payload.retryAfter = err.retryAfter;
    }
    res.status(err.status || 500).json(payload);
  }
}

module.exports = { errorHandler };
