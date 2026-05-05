const { ApiError } = require('../utils/ApiError');

const errorMiddleware = (err, req, res, next) => {
  let { statusCode, message } = err;

  if (err.name === 'CastError' && err.kind === 'ObjectId') {
    statusCode = 400;
    message = 'Invalid ID format';
  } else if (!(err instanceof ApiError)) {
    statusCode = err.statusCode || 500;
    message = err.message || "Internal Server Error";
    console.error("UNHANDLED ERROR:", err);
    require('fs').appendFileSync('error.log', new Date().toISOString() + '\\n' + (err.stack || err) + '\\n\\n');
  } else {
    console.error("API ERROR:", err.message);
  }

  res.status(statusCode).json({
    success: false,
    message,
    errors: err.errors || [],
    stack: process.env.NODE_ENV === 'development' ? err.stack : undefined,
  });
};

module.exports = { errorMiddleware };
