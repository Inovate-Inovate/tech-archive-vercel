require('dotenv').config();

const env = {
  PORT: parseInt(process.env.PORT, 10) || 4000,
  DATABASE_URL: process.env.DATABASE_URL,
  JWT_SECRET: process.env.JWT_SECRET,
  BREVO_API_KEY: process.env.BREVO_API_KEY,
  EMAIL_FROM: process.env.EMAIL_FROM || 'no-reply@techarchive.local',
  NODE_ENV: process.env.NODE_ENV || 'development',
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY,
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET,
  CORS_ORIGIN: process.env.CORS_ORIGIN,
  // Set RESTRICT_EMAIL_DOMAIN=true to allow only @iitbhilai.ac.in emails.
  RESTRICT_EMAIL_DOMAIN: process.env.RESTRICT_EMAIL_DOMAIN === 'true',
};

const REQUIRED_ENV_VARS = [
  'DATABASE_URL',
  'JWT_SECRET',
  'CLOUDINARY_CLOUD_NAME',
  'CLOUDINARY_API_KEY',
  'CLOUDINARY_API_SECRET',
];

function validateEnv() {
  const missing = REQUIRED_ENV_VARS.filter((name) => {
    const value = env[name];
    return !value || !String(value).trim();
  });

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variable(s): ${missing.join(', ')}. ` +
        'Set them in backend/.env before starting the server.'
    );
  }

  try {
    const databaseUrl = new URL(env.DATABASE_URL);
    if (!['postgres:', 'postgresql:'].includes(databaseUrl.protocol)) {
      throw new Error('not postgres');
    }
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  if (env.NODE_ENV === 'production') {
    if (env.JWT_SECRET.length < 32) {
      throw new Error('JWT_SECRET must be at least 32 characters in production.');
    }
    if (!env.BREVO_API_KEY) {
      throw new Error('BREVO_API_KEY is required in production for OTP emails.');
    }
    if (!process.env.EMAIL_FROM || !process.env.EMAIL_FROM.trim()) {
      throw new Error('EMAIL_FROM is required in production and must be a verified Brevo sender.');
    }
  }
}

validateEnv();

module.exports = env;
