import nodemailer from "nodemailer";

function getEmailConfig(appUrl: string) {
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT);
  const user = process.env.SMTP_USER;
  const password = process.env.APP_PASSWORD || process.env.SMTP_PASSWORD;
  const from = process.env.SMTP_FROM;

  if (!host || !Number.isInteger(port) || port < 1 || port > 65535 || !user || !password || !from) {
    throw new Error("SMTP_HOST, SMTP_PORT, SMTP_USER, APP_PASSWORD (or SMTP_PASSWORD), and SMTP_FROM must be configured.");
  }
  return { host, port, user, password, from, appUrl };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

export async function sendPasswordResetEmail(to: string, name: string, token: string, appUrl: string) {
  const config = getEmailConfig(appUrl);
  const resetUrl = new URL("/reset-password", config.appUrl);
  resetUrl.searchParams.set("token", token);
  const safeName = escapeHtml(name);
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.port === 465,
    auth: { user: config.user, pass: config.password },
  });

  await transporter.sendMail({
    from: config.from,
    to,
    subject: "Reset your AgriKnow password",
    text: `Hello ${name},\n\nUse this link to reset your AgriKnow password. It expires in one hour:\n${resetUrl.toString()}\n\nIf you did not request this, you can ignore this email.`,
    html: `<p>Hello ${safeName},</p><p>Use the link below to reset your AgriKnow password. It expires in one hour.</p><p><a href="${escapeHtml(resetUrl.toString())}">Reset your password</a></p><p>If you did not request this, you can ignore this email.</p>`,
  });
}
