const validator = require('validator');
const env = require('../../config/env');

const ALLOWED_EMAIL_DOMAIN = 'iitbhilai.ac.in';
// Disabled for now so any email can register. Set RESTRICT_EMAIL_DOMAIN=true
// in backend/.env to restrict emails to @iitbhilai.ac.in again.
const RESTRICT_EMAIL_DOMAIN = env.RESTRICT_EMAIL_DOMAIN;

function validateEmail(email) {
  if (!email) return 'Email required';
  if (!validator.isEmail(email)) return 'Invalid email';
  if (
    RESTRICT_EMAIL_DOMAIN &&
    !email.toLowerCase().endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)
  ) {
    return `Email must be an @${ALLOWED_EMAIL_DOMAIN} address`;
  }
  return null;
}

function validateRegister(body) {
  const { email, username, instituteId, firstName, lastName } = body || {};
  if (!email || !username || !instituteId || !firstName || !lastName) return 'Missing fields';
  const emailErr = validateEmail(email);
  if (emailErr) return emailErr;
  if (typeof username !== 'string' || username.length < 3 || username.length > 30) {
    return 'Username must be 3-30 characters';
  }
  if (!/^[a-zA-Z0-9_]+$/.test(username)) {
    return 'Username can only contain letters, numbers, and underscores';
  }
  if (typeof firstName !== 'string' || firstName.trim().length === 0) return 'First name required';
  if (typeof lastName !== 'string' || lastName.trim().length === 0) return 'Last name required';
  return null;
}

function validateSetPassword(body) {
  const { email, password, verificationToken } = body || {};
  if (!email || !password) return 'Email and password required';
  if (typeof verificationToken !== 'string' || verificationToken.trim().length === 0) {
    return 'Email verification required';
  }
  const emailErr = validateEmail(email);
  if (emailErr) return emailErr;
  if (/\s/.test(password)) return 'Password must not contain spaces';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number';
  if (!/[!@#$%^&*(),.?":{}|<>_]/.test(password)) return 'Password must contain at least one special character';
  return null;
}

function validateRequestOtp(body) {
  return validateEmail(body?.email);
}

function validateVerifyOtp(body) {
  const { email, code } = body || {};
  if (!email || !code) return 'Email and code required';
  return validateEmail(email);
}

function validateSignin(body) {
  const { email, password } = body || {};
  if (!email || !password) return 'Email and password required';
  return validateEmail(email);
}

function validateResetPassword(body) {
  const { email, password, verificationToken } = body || {};
  if (!email || !password) return 'Email and password required';
  if (typeof verificationToken !== 'string' || verificationToken.trim().length === 0) {
    return 'Email verification required';
  }
  const emailErr = validateEmail(email);
  if (emailErr) return emailErr;
  if (/\s/.test(password)) return 'Password must not contain spaces';
  if (password.length < 8) return 'Password must be at least 8 characters';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one uppercase letter';
  if (!/[a-z]/.test(password)) return 'Password must contain at least one lowercase letter';
  if (!/[0-9]/.test(password)) return 'Password must contain at least one number';
  if (!/[!@#$%^&*(),.?":{}|<>_]/.test(password)) return 'Password must contain at least one special character';
  return null;
}

module.exports = {
  validateEmail,
  validateRegister,
  validateRequestOtp,
  validateVerifyOtp,
  validateSignin,
  validateSetPassword,
  validateResetPassword,
};
