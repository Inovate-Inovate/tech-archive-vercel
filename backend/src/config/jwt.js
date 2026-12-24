const jwt = require('jsonwebtoken');
const env = require('./env');

const ACCESS_TOKEN_TYPE = 'access';
const VERIFICATION_TOKEN_TYPE = 'verify_email';
const VERIFICATION_TOKEN_EXPIRES_IN = '10m';

function signToken(payload, expiresIn = '7d') {
  return jwt.sign({ ...payload, type: ACCESS_TOKEN_TYPE }, env.JWT_SECRET, { expiresIn });
}

function verifyToken(token) {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  // Legacy access tokens issued before typed tokens have no `type` claim.
  // Verification tokens are always typed and must never pass as access tokens.
  if (decoded.type && decoded.type !== ACCESS_TOKEN_TYPE) {
    throw new Error('Invalid token type');
  }
  return decoded;
}

// Short-lived proof that the user has verified ownership of their email.
// This token can only be used to set or reset a password, never as an auth token.
function signVerificationToken({ userId, email }) {
  return jwt.sign(
    { userId, email, type: VERIFICATION_TOKEN_TYPE },
    env.JWT_SECRET,
    { expiresIn: VERIFICATION_TOKEN_EXPIRES_IN }
  );
}

function verifyVerificationToken(token) {
  const decoded = jwt.verify(token, env.JWT_SECRET);
  if (decoded.type !== VERIFICATION_TOKEN_TYPE) {
    throw new Error('Invalid token type');
  }
  return decoded;
}

module.exports = {
  signToken,
  verifyToken,
  signVerificationToken,
  verifyVerificationToken,
};
