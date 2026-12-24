const { Router } = require('express');
const rateLimit = require('express-rate-limit');
const authController = require('./auth.controller');
const { validate } = require('../../middleware/validate.middleware');
const {
  validateRegister,
  validateRequestOtp,
  validateVerifyOtp,
  validateSignin,
  validateSetPassword,
  validateResetPassword,
} = require('./auth.validation');
const { RATE_LIMITS } = require('../../utils/constants');
const { authenticate } = require('../../middleware/auth.middleware');

const router = Router();

const registerLimiter = rateLimit({
  windowMs: RATE_LIMITS.REGISTER.windowMs,
  max: RATE_LIMITS.REGISTER.max,
  message: { success: false, message: 'Too many registration attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const otpLimiter = rateLimit({
  windowMs: RATE_LIMITS.OTP.windowMs,
  max: RATE_LIMITS.OTP.max,
  message: { success: false, message: 'Too many OTP requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const verifyOtpLimiter = rateLimit({
  windowMs: RATE_LIMITS.VERIFY_OTP.windowMs,
  max: RATE_LIMITS.VERIFY_OTP.max,
  message: { success: false, message: 'Too many OTP verification attempts, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

const authLimiter = rateLimit({
  windowMs: RATE_LIMITS.AUTH.windowMs,
  max: RATE_LIMITS.AUTH.max,
  message: { success: false, message: 'Too many requests, please try again later' },
  standardHeaders: true,
  legacyHeaders: false,
});

router.post('/register', registerLimiter, validate(validateRegister), authController.register);
router.post('/request-otp', otpLimiter, validate(validateRequestOtp), authController.requestOtp);
router.post('/verify-otp', verifyOtpLimiter, validate(validateVerifyOtp), authController.verifyOtp);
router.post('/signin', authLimiter, validate(validateSignin), authController.signin);
router.post('/set-password', authLimiter, validate(validateSetPassword), authController.setPassword);
router.post('/reset-password', authLimiter, validate(validateResetPassword), authController.resetPassword);
router.get('/me', authenticate, authController.me);

module.exports = router;
