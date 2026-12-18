const crypto = require('crypto');

function generateOtp() {
  return String(crypto.randomInt(100000, 1000000));
}

function hashOtp(otp) {
  return crypto.createHash('sha256').update(String(otp).trim()).digest('hex');
}

async function sendOtpEmail({ to, name, otp }) {
  const from = process.env.EMAIL_FROM || 'NestMate <onboarding@resend.dev>';
  const subject = `${otp} is your NestMate verification code`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; padding: 24px; color: #0f172a;">
      <h2 style="margin: 0 0 12px; color: #0f766e;">Verify your NestMate email</h2>
      <p style="margin: 0 0 16px; font-size: 14px; line-height: 1.6;">
        Hi ${name || 'there'}, use the 6-digit code below to verify your email address. It expires in 10 minutes.
      </p>
      <div style="background: #f0fdfa; border: 1px solid #99f6e4; border-radius: 12px; padding: 16px; text-align: center; font-size: 28px; font-weight: 700; letter-spacing: 6px; color: #0f766e;">
        ${otp}
      </div>
      <p style="margin: 16px 0 0; font-size: 12px; color: #64748b;">
        If you didn't create a NestMate account, you can safely ignore this email.
      </p>
    </div>
  `;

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
      throw new Error(`Email delivery failed (${res.status}): ${errText}`);
    }
    return { delivered: true, channel: 'resend' };
  }

  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) {
    let nodemailer;
    try {
      nodemailer = require('nodemailer');
    } catch {
      throw new Error('SMTP is configured, but nodemailer is not installed in backend.');
    }
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT) === 465,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
    });
    await transporter.sendMail({ from, to, subject, html });
    return { delivered: true, channel: 'smtp' };
  }

  console.log(`[NestMate OTP] Verification code for ${to}: ${otp}`);
  return { delivered: false, channel: 'console' };
}

module.exports = { generateOtp, hashOtp, sendOtpEmail };
