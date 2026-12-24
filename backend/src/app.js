const express = require('express');
const cors = require('cors');
const routes = require('./routes');
const { errorHandler } = require('./middleware/error.middleware');
const authRepository = require('./modules/auth/auth.repository');
const env = require('./config/env');
const ApiError = require('./utils/ApiError');
const { HTTP_STATUS } = require('./utils/constants');

const app = express();

// The API runs behind a reverse proxy in production; trust the first hop so
// rate limiters key on the real client IP instead of the proxy's.
app.set('trust proxy', 1);

const allowedOrigins = (env.CORS_ORIGIN || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const corsOptions = allowedOrigins.length > 0
  ? {
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        return callback(new ApiError(HTTP_STATUS.FORBIDDEN, 'Origin not allowed by CORS'));
      },
    }
  : {};

app.use(cors(corsOptions));
app.use(express.json({ limit: '10mb' }));
app.use('/uploads', express.static('uploads'));

// Periodic OTP cleanup every 5 minutes
setInterval(() => {
  authRepository.cleanExpiredOtps().catch((err) => {
    console.error('OTP cleanup failed:', err);
  });
}, 5 * 60 * 1000);
authRepository.cleanExpiredOtps().catch((err) => {
  console.error('OTP cleanup failed:', err);
});

// Health check
app.get('/', (req, res) => {
  res.json({ ok: true, msg: 'Tech Archive is running' });
});

// API routes
app.use('/api', routes);

// Global error handler
app.use(errorHandler);

module.exports = app;
