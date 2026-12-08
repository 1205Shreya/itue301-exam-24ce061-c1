module.exports = function requestLogger(req, res, next) {
  const start = performance.now();
  res.on('finish', function () {
    console.log(`[${req.method}] [${req.path}] [${res.statusCode}] [${(performance.now() - start).toFixed(2)} ms]`);
  });
  next();
};
