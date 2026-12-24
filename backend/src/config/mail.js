const nodemailer = require('nodemailer');
const env = require('./env');

let devTransporterPromise = null;

async function getDevTransporter() {
  if (!devTransporterPromise) {
    devTransporterPromise = (async () => {
      const testAccount = await nodemailer.createTestAccount();
      const transporter = nodemailer.createTransport({
        host: testAccount.smtp.host,
        port: testAccount.smtp.port,
        secure: testAccount.smtp.secure,
        auth: { user: testAccount.user, pass: testAccount.pass },
      });
      return transporter;
    })().catch((err) => {
      devTransporterPromise = null;
      throw err;
    });
  }
  return devTransporterPromise;
}

async function sendEmail({ to, subject, text, html }) {
  if (!env.BREVO_API_KEY) {
    if (env.NODE_ENV === 'production') {
      throw new Error('BREVO_API_KEY is not configured; cannot send email in production.');
    }

    const transporter = await getDevTransporter();
    const info = await transporter.sendMail({
      from: `Tech Archive <${env.EMAIL_FROM}>`,
      to,
      subject,
      text,
      html,
    });
    return { provider: 'ethereal', previewUrl: nodemailer.getTestMessageUrl(info) };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    let resp;
    try {
      resp = await fetch('https://api.brevo.com/v3/smtp/email', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'api-key': env.BREVO_API_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sender: { name: 'Tech Archive', email: env.EMAIL_FROM },
          to: [{ email: to }],
          subject,
          htmlContent: html,
          textContent: text,
        }),
      });
    } catch (err) {
      if (err?.name === 'AbortError') {
        throw new Error('Email delivery timed out. Please try again.');
      }
      throw new Error('Unable to reach the email service. Please try again.');
    }

    const raw = await resp.text();
    let data = null;
    try {
      data = raw ? JSON.parse(raw) : null;
    } catch {
      data = null;
    }

    if (!resp.ok) {
      const message = data?.message || data?.error || raw || `HTTP ${resp.status}`;
      throw new Error(`Email delivery failed: ${message}`);
    }

    return { provider: 'brevo', messageId: data?.messageId };
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = { sendEmail };
