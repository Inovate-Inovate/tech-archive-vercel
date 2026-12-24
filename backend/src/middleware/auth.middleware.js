const { verifyToken } = require('../config/jwt');
const { prisma } = require('../config/prisma');
const ApiError = require('../utils/ApiError');
const { HTTP_STATUS } = require('../utils/constants');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Access denied. No token provided.');
    }

    const token = authHeader.split(' ')[1];
    const decoded = verifyToken(token);

    // Always resolve the current user from the DB instead of trusting stale
    // username/email claims in the token.
    const user = await prisma.user.findUnique({
      where: { id: decoded.id },
      select: { id: true, username: true, email: true, tokenVersion: true, role: true },
    });

    if (!user || user.tokenVersion !== decoded.tokenVersion) {
      throw new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Token revoked. Please log in again.');
    }

    req.user = user;
    next();
  } catch (err) {
    if (err instanceof ApiError) {
      return next(err);
    }
    next(new ApiError(HTTP_STATUS.UNAUTHORIZED, 'Invalid or expired token'));
  }
}

async function optionalAuthenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.split(' ')[1];
      const decoded = verifyToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        select: { id: true, username: true, email: true, tokenVersion: true, role: true },
      });
      if (user && user.tokenVersion === decoded.tokenVersion) {
        req.user = user;
      }
    }
  } catch (err) {
    // Ignore invalid tokens for optional authentication.
  }
  next();
}

module.exports = { authenticate, optionalAuthenticate };
