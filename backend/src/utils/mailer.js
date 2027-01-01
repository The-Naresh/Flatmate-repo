const crypto = require('crypto');

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

function parseFromAddress(fromRaw) {
  const match = String(fromRaw || '').match(/^\s*(?:"?([^"<]+?)"?\s*)?<([^>]+)>\s*$/);
  if (match) {
    return {
      name: (match[1] || 'SpaceMate').trim(),
      email: match[2].trim(),
    };
  }
  return {
    name: 'SpaceMate',
    email: String(fromRaw || '').trim(),
  };
}

function isTransientSmtpNetworkError(err) {
  const code = String(err?.code || '').toUpperCase();
  const msg = String(err?.message || '').toLowerCase();
  return (
    ['ETIMEDOUT', 'ECONNREFUSED', 'ENETUNREACH', 'EHOSTUNREACH', 'ECONNRESET', 'ESOCKET'].includes(code) ||
    msg.includes('timeout') ||
    msg.includes('timed out')
  );
}

async function sendViaSmtp({ host, port, user, pass, from, to, subject, html }) {
  const nodemailer = require('nodemailer');
  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    connectionTimeout: 8000,
    greetingTimeout: 8000,
    socketTimeout: 12000,
    auth: { user, pass },
  });
  await transporter.sendMail({ from, to, subject, html });
}

async function sendOtpEmail({ to, name, otp }) {
  const from =
    process.env.EMAIL_FROM ||
    (process.env.SMTP_USER ? `SpaceMate <${process.env.SMTP_USER}>` : 'SpaceMate <onboarding@resend.dev>');
  const subject = `${otp} is your SpaceMate verification code`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #0f172a;">
      <h2 style="margin: 0 0 12px; color: #0f766e;">Verify your SpaceMate email</h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
        Hi ${name || 'there'}, use the 6-digit code below to verify your email address. It expires in 10 minutes.
      </p>
      <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 12px; padding: 16px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0f766e;">
        ${otp}
      </div>
      <p style="margin: 16px 0 0; font-size: 12px; color: #64748b;">
        If you didn't create a SpaceMate account, you can safely ignore this email.
      </p>
    </div>
  `;

  if (process.env.BREVO_API_KEY) {
    const sender = parseFromAddress(from);
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': process.env.BREVO_API_KEY,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        sender,
        to: [{ email: to, name: name || to }],
        subject,
        htmlContent: html,
      }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Brevo API delivery failed (${res.status}): ${errText}`);
    }
    return { delivered: true, channel: 'brevo-api' };
  }

  if (process.env.RESEND_API_KEY) {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, html }),
    });
    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Resend delivery failed (${res.status}): ${errText}`);
    }
    return { delivered: true, channel: 'resend' };
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    const host = process.env.SMTP_HOST;
    const port = Number(process.env.SMTP_PORT || 587);
    const user = process.env.SMTP_USER;
    const pass = process.env.SMTP_PASS;
    try {
      await sendViaSmtp({ host, port, user, pass, from, to, subject, html });
      return { delivered: true, channel: 'smtp' };
    } catch (err) {
      // Cloud hosts like Render free tier block ports 25/465/587; Brevo also accepts SMTP on 2525.
      if (host.includes('brevo.com') && port !== 2525 && isTransientSmtpNetworkError(err)) {
        await sendViaSmtp({ host, port: 2525, user, pass, from, to, subject, html });
        return { delivered: true, channel: 'smtp-2525' };
      }
      throw err;
    }
  }

  if (process.env.NODE_ENV === 'production') {
    throw new Error('No email provider configured (set BREVO_API_KEY, RESEND_API_KEY, or SMTP_*).');
  }

  console.log(`[SpaceMate OTP] Verification code for ${to}: ${otp}`);
  return { delivered: false, channel: 'console' };
}

module.exports = { generateOtp, hashOtp, sendOtpEmail };
