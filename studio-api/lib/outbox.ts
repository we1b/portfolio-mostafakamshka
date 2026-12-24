import type { RenderedEmail } from "./email-templates.ts";
import type { EmailOutboxRecord } from "./types.ts";
import type { StudioRepository } from "./db.ts";
import { sendViaZeptoMail, type ZeptoMailSendInput } from "./zeptomail.ts";

export type EmailTransportFn = (
  input: ZeptoMailSendInput
) => Promise<{ sent: boolean; providerMessageId?: string; error?: string }>;

/**
 * Records an email in `email_outbox` first, then attempts delivery via ZeptoMail.
 * Any failure is stored in `email_outbox` with `status = 'FAILED'` and `next_retry_at`
 * so it can be retried without losing notifications.
 */
export async function queueAndSendEmail(
  repo: StudioRepository,
  opts: {
    rendered: RenderedEmail;
    recipientEmail: string;
    recipientName?: string;
    replyToEmail?: string;
    payload?: Record<string, unknown>;
    relatedInquiryId?: string | null;
    relatedBookingId?: string | null;
  },
  transport: EmailTransportFn = sendViaZeptoMail
): Promise<EmailOutboxRecord> {
  const outboxItem = await repo.createOutboxEmail({
    templateKey: opts.rendered.templateKey,
    locale: opts.rendered.locale,
    recipientEmail: opts.recipientEmail,
    recipientName: opts.recipientName || "",
    subject: opts.rendered.subject,
    htmlBody: opts.rendered.htmlBody,
    textBody: opts.rendered.textBody,
    payload: opts.payload || {},
    relatedInquiryId: opts.relatedInquiryId ?? null,
    relatedBookingId: opts.relatedBookingId ?? null,
  });

  const result = await transport({
    toEmail: opts.recipientEmail,
    toName: opts.recipientName,
    subject: opts.rendered.subject,
    htmlBody: opts.rendered.htmlBody,
    textBody: opts.rendered.textBody,
    replyToEmail: opts.replyToEmail,
  });

  if (result.sent) {
    return repo.markOutboxSent(outboxItem.id, result.providerMessageId ?? null);
  }

  const nextRetryAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();
  return repo.markOutboxFailed(
    outboxItem.id,
    result.error || "Unknown ZeptoMail error",
    nextRetryAt
  );
}

export async function retryDueOutboxEmails(
  repo: StudioRepository,
  transport: EmailTransportFn = sendViaZeptoMail
): Promise<{ processed: number; sent: number; failed: number }> {
  const due = await repo.listDueOutboxEmails(25);
  let sent = 0;
  let failed = 0;

  for (const item of due) {
    const res = await transport({
      toEmail: item.recipientEmail,
      toName: item.recipientName,
      subject: item.subject,
      htmlBody: item.htmlBody,
      textBody: item.textBody,
    });

    if (res.sent) {
      await repo.markOutboxSent(item.id, res.providerMessageId ?? null);
      sent += 1;
    } else {
      const backoffMinutes = Math.min(60, 5 * Math.pow(2, item.attempts));
      const nextRetryAt = new Date(
        Date.now() + backoffMinutes * 60 * 1000
      ).toISOString();
      await repo.markOutboxFailed(
        item.id,
        res.error || "Unknown ZeptoMail error",
        nextRetryAt
      );
      failed += 1;
    }
  }

  return { processed: due.length, sent, failed };
}
