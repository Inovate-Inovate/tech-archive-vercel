function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildOtpEmail({ code, expiresInMinutes }) {
  const safeCode = escapeHtml(code);
  const safeMinutes = escapeHtml(expiresInMinutes);
  const subject = 'Your Tech Archive verification code';

  const text = [
    'Tech Archive · IIT Bhilai',
    '',
    'Verify your email',
    '',
    'Use the code below to verify your email on Tech Archive:',
    '',
    code,
    '',
    `This code expires in ${expiresInMinutes} minutes.`,
    "If you didn't request this code, you can safely ignore this email.",
    '',
    'This is an automated email. Please do not reply.',
  ].join('\n');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${subject}</title>
</head>
<body style="margin:0;padding:0;background-color:#f6f6f6;font-family:'Montserrat',Arial,Helvetica,sans-serif;color:#000000;">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;">
    Your Tech Archive verification code is ${safeCode}. It expires in ${safeMinutes} minutes.
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f6f6f6;">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #d9d9d9;border-radius:12px;overflow:hidden;">
          <tr>
            <td style="padding:28px 32px 20px 32px;border-bottom:1px solid #ededed;">
              <div style="font-size:22px;font-weight:700;letter-spacing:-0.5px;color:#000000;">Tech Archive</div>
              <div style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:#828282;margin-top:4px;">IIT Bhilai</div>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <h1 style="margin:0 0 12px 0;font-size:26px;line-height:1.25;color:#000000;font-weight:700;">Verify your email</h1>
              <p style="margin:0 0 24px 0;font-size:15px;line-height:1.6;color:#555555;">
                Use the code below to verify your email on Tech Archive.
              </p>
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px 0;">
                <tr>
                  <td align="center" style="padding:20px 16px;background-color:#f9f9f9;border:1px dashed #000000;border-radius:8px;font-size:34px;font-weight:700;letter-spacing:10px;color:#000000;font-family:Arial,Helvetica,sans-serif;">${safeCode}</td>
                </tr>
              </table>
              <p style="margin:0 0 8px 0;font-size:14px;line-height:1.6;color:#555555;">
                This code expires in <strong style="color:#000000;">${safeMinutes} minutes</strong>.
              </p>
              <p style="margin:0;font-size:14px;line-height:1.6;color:#828282;">
                If you didn't request this code, you can safely ignore this email.
              </p>
            </td>
          </tr>
          <tr>
            <td style="padding:18px 32px 24px 32px;border-top:1px solid #ededed;">
              <p style="margin:0;font-size:12px;line-height:1.5;color:#828282;">Tech Archive · IIT Bhilai</p>
              <p style="margin:4px 0 0 0;font-size:12px;line-height:1.5;color:#828282;">This is an automated email. Please do not reply.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, text, html };
}

module.exports = { buildOtpEmail };
