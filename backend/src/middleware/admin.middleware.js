const ApiError = require('../utils/ApiError');
const { HTTP_STATUS } = require('../utils/constants');

// Must run after authenticate, which loads the current role from the database.
function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'ADMIN') {
    return next(new ApiError(HTTP_STATUS.FORBIDDEN, 'Admin access required'));
  }
  return next();
}

module.exports = { requireAdmin };
