export interface ZeptoMailSendInput {
  toEmail: string;
  toName?: string;
  subject: string;
  htmlBody: string;
  textBody?: string;
  replyToEmail?: string;
}

export interface ZeptoMailSendResult {
  sent: boolean;
  providerMessageId?: string;
  error?: string;
}

export function isZeptoMailConfigured(): boolean {
  return Boolean(
    process.env.ZEPTOMAIL_API_KEY && process.env.ZEPTOMAIL_FROM_EMAIL
  );
}

/**
 * Sends transactional email via Zoho ZeptoMail REST API (never normal Zoho mailbox SMTP).
 */
export async function sendViaZeptoMail(
  input: ZeptoMailSendInput
): Promise<ZeptoMailSendResult> {
  if (!isZeptoMailConfigured()) {
    return {
      sent: false,
      error: "ZeptoMail environment variables (ZEPTOMAIL_API_KEY, ZEPTOMAIL_FROM_EMAIL) are not configured.",
    };
  }

  const endpoint =
    process.env.ZEPTOMAIL_API_URL || "https://api.zeptomail.com/v1.1/email";
  const fromEmail = process.env.ZEPTOMAIL_FROM_EMAIL!;
  const fromName = process.env.ZEPTOMAIL_FROM_NAME || "Mustafa Kamshka Studio";

  const payload = {
    from: {
      address: fromEmail,
      name: fromName,
    },
    to: [
      {
        email_address: {
          address: input.toEmail,
          name: input.toName || input.toEmail,
        },
      },
    ],
    reply_to: input.replyToEmail
      ? [{ address: input.replyToEmail }]
      : undefined,
    subject: input.subject,
    htmlbody: input.htmlBody,
    textbody: input.textBody || undefined,
  };

  try {
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: `Zoho-enczapikey ${process.env.ZEPTOMAIL_API_KEY}`,
      },
      body: JSON.stringify(payload),
    });

    const data = (await res.json().catch(() => ({}))) as {
      request_id?: string;
      message?: string;
      error?: { message?: string };
    };

    if (!res.ok) {
      return {
        sent: false,
        error:
          data?.error?.message ||
          data?.message ||
          `ZeptoMail HTTP ${res.status}`,
      };
    }

    return {
      sent: true,
      providerMessageId: data?.request_id || undefined,
    };
  } catch (err) {
    return {
      sent: false,
      error: err instanceof Error ? err.message : "Network error calling ZeptoMail",
    };
  }
}
