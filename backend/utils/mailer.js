const nodemailer = require('nodemailer');

const isMailConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

const createTransport = () => {
  const port = Number(process.env.SMTP_PORT) || 465;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure: port === 465,
    requireTLS: port === 587,
    auth: {
      user: process.env.SMTP_USER,
      // Google shows app passwords in groups of four; the spaces are not part of them
      pass: process.env.SMTP_PASS.replace(/\s/g, '')
    },
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 15000
  });
};

const sendResetCode = (to, code, minutes) =>
  createTransport().sendMail({
    from: { name: 'Cottage Kitchen', address: process.env.SMTP_USER },
    to,
    subject: `${code} is your Cottage Kitchen code`,
    text: `Your one-time code is ${code}.\n\nIt works once and expires in ${minutes} minutes. Enter it to choose a new password.\n\nIf you did not ask for this, ignore this email. Your password has not changed.`,
    html: `
      <div style="background:#FDFBF7;padding:32px 16px;font-family:Georgia,serif;color:#4A3B32">
        <div style="max-width:440px;margin:0 auto;padding:32px;background:#F9F6F0;border:2px solid #E2EBE4;border-radius:24px;text-align:center">
          <h1 style="margin:0 0 12px;font-size:24px">Your one-time code</h1>
          <p style="margin:0 0 20px;color:#7E6C5F;font-size:15px">Enter this in Cottage Kitchen to choose a new password.</p>
          <p style="margin:0 0 20px;padding:16px;background:#FDFBF7;border:1px solid #E7DEC9;border-radius:14px;font-family:monospace;font-size:32px;font-weight:bold;letter-spacing:8px">${code}</p>
          <p style="margin:0;color:#7E6C5F;font-size:13px">It works once and expires in ${minutes} minutes. If you did not ask for this, ignore this email. Your password has not changed.</p>
        </div>
      </div>`
  });

module.exports = { isMailConfigured, sendResetCode };
