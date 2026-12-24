const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const authRepository = require('./auth.repository');
const {
  signToken,
  signVerificationToken,
  verifyVerificationToken,
} = require('../../config/jwt');
const { sendEmail } = require('../../config/mail');
const { buildOtpEmail } = require('../../templates/otpEmail');
const { OTP_CONFIG } = require('../../utils/constants');
const ApiError = require('../../utils/ApiError');
const { HTTP_STATUS } = require('../../utils/constants');
const env = require('../../config/env');

async function requestOtp(email) {
  await authRepository.invalidateOtps(email);
  const code = crypto.randomInt(100000, 1000000).toString();
  const expiresAt = new Date(Date.now() + OTP_CONFIG.EXPIRY_MINUTES * 60 * 1000);
  const user = await authRepository.findUserByEmail(email);
  if (!user) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'No account found with this email.');
  }
  await authRepository.createOtp({ email, code, expiresAt, userId: user.id });

  if (env.NODE_ENV === 'development') {
    console.log(`\n[DEV] OTP for ${email}: ${code}\n`);
  }

  const { subject, text, html } = buildOtpEmail({
    code,
    expiresInMinutes: OTP_CONFIG.EXPIRY_MINUTES,
  });
  const result = await sendEmail({ to: email, subject, text, html });

  return { ...(env.NODE_ENV === 'development' && { devCode: code }), previewUrl: result?.previewUrl };
}

async function verifyOtp(email, code) {
  const lastOtp = await authRepository.findLatestOtpByEmail(email);
  if (!lastOtp) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No OTP was requested for this email. Please request a new code.');
  }

  if (lastOtp.used) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'This OTP has already been used. Please request a new code.');
  }

  if (lastOtp.expiresAt <= new Date()) {
    await authRepository.markOtpUsed(lastOtp.id);
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'OTP has expired. Please request a new code.');
  }

  if (lastOtp.code !== code) {
    const updatedOtp = await authRepository.incrementOtpAttempts(lastOtp.id);
    if (updatedOtp.attempts >= OTP_CONFIG.MAX_ATTEMPTS) {
      await authRepository.markOtpUsed(lastOtp.id);
      throw new ApiError(
        HTTP_STATUS.BAD_REQUEST,
        'Too many incorrect OTP attempts. Please request a new code.'
      );
    }
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Incorrect OTP code.');
  }

  await authRepository.markOtpUsed(lastOtp.id);

  const user = await authRepository.findUserByEmail(email);
  if (!user) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No account found with this email.');
  }

  await authRepository.markEmailVerified(user.id);

  // Only return a short-lived verification token. It proves email ownership for
  // set/reset password and cannot be used to authenticate API requests.
  const verificationToken = signVerificationToken({ userId: user.id, email: user.email });
  return { verified: true, email: user.email, verificationToken };
}

function verifyEmailVerificationToken(token, email) {
  let decoded;
  try {
    decoded = verifyVerificationToken(token);
  } catch {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Email verification expired or invalid. Please verify your email again.'
    );
  }

  if (decoded.email !== email) {
    throw new ApiError(
      HTTP_STATUS.UNAUTHORIZED,
      'Email verification does not match this account. Please verify your email again.'
    );
  }

  return decoded;
}

async function register(body) {
  const { email, username, instituteId, firstName, lastName } = body;

  const existing = await authRepository.findUserByEmailOrUsername(email, username, instituteId);
  if (existing) {
    throw new ApiError(HTTP_STATUS.CONFLICT, 'User already exists');
  }

  const displayname = `${firstName.trim()} ${lastName.trim()}`;
  const user = await authRepository.createUser({ email, username, instituteId, displayname });

  let otpResult;
  try {
    otpResult = await requestOtp(email);
  } catch (err) {
    // Do not leave a half-registered account behind if the OTP email fails.
    try {
      await authRepository.deleteUserWithOtps(user.id, email);
    } catch (cleanupErr) {
      console.error('Failed to roll back user after OTP email failure:', cleanupErr);
    }
    throw err;
  }

  return {
    id: user.id,
    email: user.email,
    username: user.username,
    message: 'OTP sent to your email',
    ...(env.NODE_ENV === 'development' && { devCode: otpResult.devCode }),
  };
}

async function setPassword(email, password, verificationToken) {
  const verified = verifyEmailVerificationToken(verificationToken, email);

  const user = await authRepository.findUserByEmail(email);
  if (!user || user.id !== verified.userId) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'No account found with this email.');
  }
  if (!user.emailVerified) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Email not verified. Please verify your OTP first.');
  }
  if (user.password) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Password already set. Use forgot password to reset.');
  }

  const hashed = await bcrypt.hash(password, 10);
  const updatedUser = await authRepository.updateUserPassword(user.id, hashed);

  const payload = {
    id: updatedUser.id,
    email: updatedUser.email,
    username: updatedUser.username,
    tokenVersion: updatedUser.tokenVersion,
  };
  return {
    token: signToken(payload),
    user: {
      id: updatedUser.id,
      email: updatedUser.email,
      username: updatedUser.username,
      role: updatedUser.role,
    },
  };
}

async function signin(email, password) {
  const INVALID_CREDENTIALS = 'Invalid email or password.';
  const user = await authRepository.findUserByEmail(email);
  if (!user) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, INVALID_CREDENTIALS);
  }

  if (!user.emailVerified) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Email not verified. Please verify your OTP first.');
  }

  if (!user.password) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'Password not set. Please set your password first.');
  }

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) {
    throw new ApiError(HTTP_STATUS.UNAUTHORIZED, INVALID_CREDENTIALS);
  }

  const payload = { id: user.id, email: user.email, username: user.username, tokenVersion: user.tokenVersion };
  const token = signToken(payload);
  return {
    token,
    user: { id: user.id, email: user.email, username: user.username, role: user.role },
  };
}

async function resetPassword(email, password, verificationToken) {
  const verified = verifyEmailVerificationToken(verificationToken, email);

  const user = await authRepository.findUserByEmail(email);
  if (!user || user.id !== verified.userId) {
    throw new ApiError(HTTP_STATUS.NOT_FOUND, 'No account found with this email.');
  }
  if (!user.password) {
    throw new ApiError(HTTP_STATUS.BAD_REQUEST, 'No password set. Please register first.');
  }

  const hashed = await bcrypt.hash(password, 10);
  const { prisma } = require('../../config/prisma');
  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashed,
      tokenVersion: { increment: 1 },
    },
  });

  return { message: 'Password reset successfully' };
}

module.exports = { requestOtp, verifyOtp, register, signin, setPassword, resetPassword };
