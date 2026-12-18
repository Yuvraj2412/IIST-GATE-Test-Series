import nodemailer from "nodemailer";

function buildTransports() {
  const transports = [];
  const customFrom = (process.env.MAIL_FROM || "").trim();

  if (process.env.MAIL_HOST && process.env.MAIL_USER && process.env.MAIL_PASS) {
    const port = Number(process.env.MAIL_PORT || 465);
    transports.push({
      name: "primary-smtp",
      from: customFrom || process.env.MAIL_USER.trim(),
      transport: nodemailer.createTransport({
        host: process.env.MAIL_HOST.trim(),
        port,
        secure: port === 465,
        auth: {
          user: process.env.MAIL_USER.trim(),
          pass: process.env.MAIL_PASS.trim(),
        },
        connectionTimeout: 10000,
      }),
    });
  }

  if (process.env.SMTP_EMAIL && process.env.SMTP_PASSWORD) {
    transports.push({
      name: "gmail-smtp",
      from: customFrom || process.env.SMTP_EMAIL.trim(),
      transport: nodemailer.createTransport({
        service: "gmail",
        auth: {
          user: process.env.SMTP_EMAIL.trim(),
          pass: process.env.SMTP_PASSWORD.trim(),
        },
        connectionTimeout: 10000,
      }),
    });
  }

  return transports;
}

export function getSupportEmail() {
  return (
    process.env.CONTACT_EMAIL ||
    process.env.MAIL_FROM ||
    process.env.MAIL_USER ||
    process.env.SMTP_EMAIL ||
    "dhanak2k25@gmail.com"
  ).trim();
}

export async function sendMail({
  to,
  name = "IGTS Dhanak 2027",
  subject,
  body,
  replyTo,
}) {
  const transports = buildTransports();

  if (transports.length === 0) {
    throw new Error("No SMTP email transport is configured.");
  }

  const fromDisplayName = (process.env.MAIL_FROM_NAME || "IGTS · Dhanak 2027").trim();

  let lastError = null;
  for (const entry of transports) {
    try {
      await entry.transport.verify();
      const sendResult = await entry.transport.sendMail({
        from: `"${fromDisplayName}" <${entry.from}>`,
        to,
        ...(replyTo ? { replyTo } : {}),
        subject,
        html: body,
      });
      console.log(`Email sent via ${entry.name}:`, sendResult.messageId);
      return sendResult;
    } catch (error) {
      lastError = error;
      console.warn(`Email attempt via ${entry.name} failed:`, error.message);
    }
  }

  throw lastError || new Error("Failed to send email via configured transports.");
}
