import { env } from '../config/env.js';

export function isBrevoConfigured() {
  return Boolean(
    env.BREVO_API_KEY &&
      !env.BREVO_API_KEY.startsWith('your-') &&
      env.BREVO_SENDER_EMAIL &&
      !env.BREVO_SENDER_EMAIL.startsWith('you@')
  );
}

/**
 * Sends transactional email via Brevo HTTP API (free tier: 300 emails/day).
 * Supports PDF/file attachments encoded as Base64.
 */
export async function sendEmail({ to, subject, text, html, attachments = [] }) {
  if (!isBrevoConfigured()) {
    return { sent: false, mode: 'preview' };
  }

  const body = {
    sender: {
      name: env.BREVO_SENDER_NAME || 'TagTrack',
      email: env.BREVO_SENDER_EMAIL,
    },
    to: [{ email: to }],
    subject,
    textContent: text,
    ...(html ? { htmlContent: html } : {}),
    ...(attachments.length > 0
      ? {
          attachment: attachments.map((a) => ({
            name: a.filename,
            content: Buffer.isBuffer(a.content) ? a.content.toString('base64') : a.content,
          })),
        }
      : {}),
  };

  const res = await fetch('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': env.BREVO_API_KEY,
      accept: 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Brevo email failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  const data = await res.json().catch(() => ({}));
  return { sent: true, mode: 'brevo', messageId: data.messageId || '' };
}

/**
 * Sends an SMS OTP via Brevo Transactional SMS API (requires Brevo SMS credits).
 */
export async function sendSms({ recipient, content }) {
  if (!env.BREVO_API_KEY || env.BREVO_API_KEY.startsWith('your-')) {
    return { sent: false, mode: 'preview' };
  }

  const res = await fetch('https://api.brevo.com/v3/transactionalSMS/sms', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': env.BREVO_API_KEY,
      accept: 'application/json',
    },
    body: JSON.stringify({
      sender: (env.BREVO_SMS_SENDER || 'TagTrack').slice(0, 11),
      recipient,
      content,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Brevo SMS failed (${res.status}): ${errText.slice(0, 200)}`);
  }

  return { sent: true, mode: 'brevo_sms' };
}
