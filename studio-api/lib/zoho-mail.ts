import nodemailer from "nodemailer";

export function isZohoConfigured(): boolean {
  return Boolean(
    process.env.ZOHO_EMAIL &&
      process.env.ZOHO_SMTP_HOST &&
      process.env.ZOHO_SMTP_PORT &&
      process.env.ZOHO_SMTP_USER &&
      process.env.ZOHO_SMTP_PASSWORD
  );
}

export async function sendStudioEmail(opts: {
  to: string;
  subject: string;
  html: string;
  replyTo?: string;
}): Promise<{ sent: boolean; reason?: string }> {
  if (!isZohoConfigured()) {
    return { sent: false, reason: "Zoho SMTP environment variables not set." };
  }

  const port = Number(process.env.ZOHO_SMTP_PORT || 465);
  const transporter = nodemailer.createTransport({
    host: process.env.ZOHO_SMTP_HOST || "smtp.zoho.com",
    port,
    secure: port === 465,
    auth: {
      user: process.env.ZOHO_SMTP_USER,
      pass: process.env.ZOHO_SMTP_PASSWORD,
    },
  });

  await transporter.sendMail({
    from: `"Mustafa Kamshka Studio" <${process.env.ZOHO_EMAIL}>`,
    to: opts.to,
    replyTo: opts.replyTo || process.env.ZOHO_EMAIL,
    subject: opts.subject,
    html: opts.html,
  });

  return { sent: true };
}
