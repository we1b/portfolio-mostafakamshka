import { formatBookingTimeForEmail } from "./time.ts";
import type { EmailTemplateKey, Locale, MeetingType } from "./types.ts";

export interface RenderedEmail {
  templateKey: EmailTemplateKey;
  locale: Locale;
  subject: string;
  htmlBody: string;
  textBody: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function wrapLayout(locale: Locale, title: string, bodyHtml: string): string {
  const dir = locale === "ar" ? "rtl" : "ltr";
  const font =
    locale === "ar"
      ? "'Readex Pro', 'Noto Sans Arabic', Tahoma, Arial, sans-serif"
      : "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

  return `<!DOCTYPE html>
<html lang="${locale}" dir="${dir}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:24px;background:#181A21;color:#FFFFFF;font-family:${font};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;background:#18276B;border:1px solid rgba(255,255,255,0.14);border-radius:14px;overflow:hidden;">
    <tr>
      <td style="padding:24px 28px;border-bottom:1px solid rgba(255,255,255,0.14);">
        <div style="font-size:12px;letter-spacing:0.12em;text-transform:uppercase;color:#79ADFB;font-weight:700;">
          ${locale === "ar" ? "Ø§Ø³ØªÙˆØ¯ÙŠÙˆ Ù…ØµØ·ÙÙ‰ ÙƒÙ…Ø´ÙƒØ§Ø©" : "MUSTAFA KAMSHKA STUDIO"}
        </div>
        <h1 style="margin:8px 0 0;font-size:22px;line-height:1.35;color:#FFFFFF;">${escapeHtml(title)}</h1>
      </td>
    </tr>
    <tr>
      <td style="padding:24px 28px;font-size:15px;line-height:1.7;color:#FFFFFF;">
        ${bodyHtml}
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background:#181A21;font-size:12px;color:rgba(255,255,255,0.68);">
        ${
          locale === "ar"
            ? "Ù‡Ø°Ù‡ Ø±Ø³Ø§Ù„Ø© ØªÙ„Ù‚Ø§Ø¦ÙŠØ© Ù…Ù† Ø§Ø³ØªÙˆØ¯ÙŠÙˆ Ù…ØµØ·ÙÙ‰ ÙƒÙ…Ø´ÙƒØ§Ø© â€” Ø§Ù„ØªÙˆÙ‚ÙŠØª Ø§Ù„Ù…Ø¹Ø±ÙˆØ¶ Ø¨ØªÙˆÙ‚ÙŠØª Ø§Ù„Ù‚Ø§Ù‡Ø±Ø© (Africa/Cairo)."
            : "Automated notification from Mustafa Kamshka Studio â€” All meeting times are shown in Africa/Cairo time."
        }
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function meetingTypeLabel(type: MeetingType, locale: Locale): string {
  if (locale === "ar") {
    if (type === "GOOGLE_MEET") return "Ø§Ø¬ØªÙ…Ø§Ø¹ Google Meet";
    if (type === "PHONE_CALL") return "Ù…ÙƒØ§Ù„Ù…Ø© Ù‡Ø§ØªÙÙŠØ©";
    return "Ù„Ù‚Ø§Ø¡ Ø­Ø¶ÙˆØ±ÙŠ";
  }
  if (type === "GOOGLE_MEET") return "Google Meet";
  if (type === "PHONE_CALL") return "Phone Call";
  return "In-Person";
}

export function renderNewInquiryAdminEmail(opts: {
  inquiryId: string;
  fullName: string;
  email: string;
  companyOrBrand: string;
  preferredContact: string;
  services: string[];
  budgetRange: string;
  projectDescription: string;
  locale: Locale;
}): RenderedEmail {
  const subject = `[New Studio Inquiry] ${opts.fullName} â€” ${opts.services.join(", ")}`;
  const body = `
    <p><strong>Inquiry ID:</strong> ${escapeHtml(opts.inquiryId)}</p>
    <p><strong>Client:</strong> ${escapeHtml(opts.fullName)} (${escapeHtml(opts.email)})</p>
    <p><strong>Brand / Company:</strong> ${escapeHtml(opts.companyOrBrand || "â€”")}</p>
    <p><strong>Preferred Contact:</strong> ${escapeHtml(opts.preferredContact)}</p>
    <p><strong>Services:</strong> ${escapeHtml(opts.services.join(", "))}</p>
    <p><strong>Budget Range:</strong> ${escapeHtml(opts.budgetRange || "â€”")}</p>
    <p><strong>Project Brief:</strong><br/>${escapeHtml(opts.projectDescription).replace(/\n/g, "<br/>")}</p>
  `;
  const textBody = `New Studio Inquiry (${opts.inquiryId})\nClient: ${opts.fullName} <${opts.email}>\nBrand: ${opts.companyOrBrand}\nServices: ${opts.services.join(", ")}\nBudget: ${opts.budgetRange}\n\n${opts.projectDescription}`;
  return {
    templateKey: "NEW_INQUIRY_ADMIN",
    locale: "en",
    subject,
    htmlBody: wrapLayout("en", "New Project Inquiry Received", body),
    textBody,
  };
}

export function renderInquiryConfirmationEmail(opts: {
  fullName: string;
  services: string[];
  locale: Locale;
}): RenderedEmail {
  if (opts.locale === "ar") {
    const subject = "ØªÙ… Ø§Ø³ØªÙ„Ø§Ù… Ø·Ù„Ø¨ Ù…Ø´Ø±ÙˆØ¹Ùƒ â€” Ø§Ø³ØªÙˆØ¯ÙŠÙˆ Ù…ØµØ·ÙÙ‰ ÙƒÙ…Ø´ÙƒØ§Ø©";
    const body = `
      <p>Ø£Ù‡Ù„Ø§Ù‹ ${escapeHtml(opts.fullName)}ØŒ</p>
      <p>Ø´ÙƒØ±Ø§Ù‹ Ù„ØªÙˆØ§ØµÙ„Ùƒ Ù…Ø¹ Ø§Ø³ØªÙˆØ¯ÙŠÙˆ Ù…ØµØ·ÙÙ‰ ÙƒÙ…Ø´ÙƒØ§Ø©. ØªÙ… Ø§Ø³ØªÙ„Ø§Ù… ØªÙØ§ØµÙŠÙ„ Ù…Ø´Ø±ÙˆØ¹Ùƒ Ø¨Ù†Ø¬Ø§Ø­ (${escapeHtml(opts.services.join("ØŒ "))}).</p>
      <p>Ø³Ù†Ø±Ø§Ø¬Ø¹ Ø§Ù„Ø·Ù„Ø¨ ÙˆÙ†Ø±Ø¯ Ø¹Ù„ÙŠÙƒ Ø®Ù„Ø§Ù„ 24 Ø³Ø§Ø¹Ø© Ø¹Ù…Ù„ Ø¹Ø¨Ø± ÙˆØ³ÙŠÙ„Ø© Ø§Ù„ØªÙˆØ§ØµÙ„ Ø§Ù„Ù…ÙØ¶Ù„Ø© Ù„Ø¯ÙŠÙƒ.</p>
    `;
    const textBody = `Ø£Ù‡Ù„Ø§Ù‹ ${opts.fullName}ØŒ ØªÙ… Ø§Ø³ØªÙ„Ø§Ù… Ø·Ù„Ø¨ Ù…Ø´Ø±ÙˆØ¹Ùƒ Ø¨Ù†Ø¬Ø§Ø­ ÙˆØ³Ù†Ø±Ø¯ Ø¹Ù„ÙŠÙƒ Ø®Ù„Ø§Ù„ 24 Ø³Ø§Ø¹Ø© Ø¹Ù…Ù„.`;
    return {
      templateKey: "INQUIRY_CONFIRMATION",
      locale: "ar",
      subject,
      htmlBody: wrapLayout("ar", "ØªÙ… Ø§Ø³ØªÙ„Ø§Ù… Ø·Ù„Ø¨ Ù…Ø´Ø±ÙˆØ¹Ùƒ Ø¨Ù†Ø¬Ø§Ø­", body),
      textBody,
    };
  }

  const subject = "We received your project inquiry â€” Mustafa Kamshka Studio";
  const body = `
    <p>Hi ${escapeHtml(opts.fullName)},</p>
    <p>Thank you for reaching out to Mustafa Kamshka Studio. We have received your inquiry (${escapeHtml(opts.services.join(", "))}).</p>
    <p>We will review your brief and respond within 24 business hours.</p>
  `;
  const textBody = `Hi ${opts.fullName}, we received your project inquiry and will respond within 24 business hours.`;
  return {
    templateKey: "INQUIRY_CONFIRMATION",
    locale: "en",
    subject,
    htmlBody: wrapLayout("en", "Project Inquiry Confirmed", body),
    textBody,
  };
}

export function renderBookingConfirmationEmail(opts: {
  clientName: string;
  startAtUtc: string;
  meetingType: MeetingType;
  manageUrl: string;
  locale: Locale;
}): RenderedEmail {
  const formattedTime = formatBookingTimeForEmail(opts.startAtUtc, opts.locale);
  const typeText = meetingTypeLabel(opts.meetingType, opts.locale);

  if (opts.locale === "ar") {
    const subject = "ØªØ£ÙƒÙŠØ¯ Ø­Ø¬Ø² Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ â€” Ø§Ø³ØªÙˆØ¯ÙŠÙˆ Ù…ØµØ·ÙÙ‰ ÙƒÙ…Ø´ÙƒØ§Ø©";
    const body = `
      <p>Ø£Ù‡Ù„Ø§Ù‹ ${escapeHtml(opts.clientName)}ØŒ</p>
      <p>ØªÙ… ØªØ£ÙƒÙŠØ¯ Ù…ÙˆØ¹Ø¯ Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ Ù…Ø¹ Ø§Ø³ØªÙˆØ¯ÙŠÙˆ Ù…ØµØ·ÙÙ‰ ÙƒÙ…Ø´ÙƒØ§Ø©:</p>
      <p><strong>Ø§Ù„Ù…ÙˆØ¹Ø¯:</strong> ${escapeHtml(formattedTime)}<br/><strong>Ù†ÙˆØ¹ Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹:</strong> ${escapeHtml(typeText)}</p>
      <p style="margin-top:20px;">
        <a href="${escapeHtml(opts.manageUrl)}" style="display:inline-block;padding:12px 20px;background:#F77635;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:700;">
          Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ÙˆØ¹Ø¯ (Ø¥Ø¹Ø§Ø¯Ø© Ø¬Ø¯ÙˆÙ„Ø© Ø£Ùˆ Ø¥Ù„ØºØ§Ø¡)
        </a>
      </p>
    `;
    const textBody = `Ø£Ù‡Ù„Ø§Ù‹ ${opts.clientName}ØŒ ØªÙ… ØªØ£ÙƒÙŠØ¯ Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ ÙÙŠ ${formattedTime} (${typeText}). Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ÙˆØ¹Ø¯: ${opts.manageUrl}`;
    return {
      templateKey: "BOOKING_CONFIRMATION",
      locale: "ar",
      subject,
      htmlBody: wrapLayout("ar", "ØªÙ… ØªØ£ÙƒÙŠØ¯ Ù…ÙˆØ¹Ø¯ Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹", body),
      textBody,
    };
  }

  const subject = "Your meeting is confirmed â€” Mustafa Kamshka Studio";
  const body = `
    <p>Hi ${escapeHtml(opts.clientName)},</p>
    <p>Your consultation with Mustafa Kamshka Studio is confirmed:</p>
    <p><strong>Time:</strong> ${escapeHtml(formattedTime)}<br/><strong>Format:</strong> ${escapeHtml(typeText)}</p>
    <p style="margin-top:20px;">
      <a href="${escapeHtml(opts.manageUrl)}" style="display:inline-block;padding:12px 20px;background:#F77635;color:#FFFFFF;text-decoration:none;border-radius:8px;font-weight:700;">
        Reschedule or Cancel Booking
      </a>
    </p>
  `;
  const textBody = `Hi ${opts.clientName}, your meeting is confirmed for ${formattedTime} (${typeText}). Manage booking: ${opts.manageUrl}`;
  return {
    templateKey: "BOOKING_CONFIRMATION",
    locale: "en",
    subject,
    htmlBody: wrapLayout("en", "Meeting Confirmed", body),
    textBody,
  };
}

export function renderBookingRescheduledEmail(opts: {
  clientName: string;
  startAtUtc: string;
  meetingType: MeetingType;
  manageUrl: string;
  locale: Locale;
}): RenderedEmail {
  const formattedTime = formatBookingTimeForEmail(opts.startAtUtc, opts.locale);
  const typeText = meetingTypeLabel(opts.meetingType, opts.locale);

  if (opts.locale === "ar") {
    const subject = "ØªÙ… ØªØ¹Ø¯ÙŠÙ„ Ù…ÙˆØ¹Ø¯ Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ â€” Ø§Ø³ØªÙˆØ¯ÙŠÙˆ Ù…ØµØ·ÙÙ‰ ÙƒÙ…Ø´ÙƒØ§Ø©";
    const body = `
      <p>Ø£Ù‡Ù„Ø§Ù‹ ${escapeHtml(opts.clientName)}ØŒ</p>
      <p>ØªÙ… ØªØ­Ø¯ÙŠØ« Ù…ÙˆØ¹Ø¯ Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ Ø¨Ù†Ø¬Ø§Ø­ Ø¥Ù„Ù‰:</p>
      <p><strong>Ø§Ù„Ù…ÙˆØ¹Ø¯ Ø§Ù„Ø¬Ø¯ÙŠØ¯:</strong> ${escapeHtml(formattedTime)}<br/><strong>Ù†ÙˆØ¹ Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹:</strong> ${escapeHtml(typeText)}</p>
      <p><a href="${escapeHtml(opts.manageUrl)}" style="color:#79ADFB;">Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ÙˆØ¹Ø¯</a></p>
    `;
    const textBody = `ØªÙ… ØªØ¹Ø¯ÙŠÙ„ Ù…ÙˆØ¹Ø¯ Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ Ø¥Ù„Ù‰ ${formattedTime}. Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ù…ÙˆØ¹Ø¯: ${opts.manageUrl}`;
    return {
      templateKey: "BOOKING_RESCHEDULED",
      locale: "ar",
      subject,
      htmlBody: wrapLayout("ar", "ØªÙ… ØªØ¹Ø¯ÙŠÙ„ Ù…ÙˆØ¹Ø¯ Ø§Ù„Ø§Ø¬ØªÙ…Ø§Ø¹", body),
      textBody,
    };
  }

  const subject = "Your meeting has been rescheduled â€” Mustafa Kamshka Studio";
  const body = `
    <p>Hi ${escapeHtml(opts.clientName)},</p>
    <p>Your consultation has been rescheduled to:</p>
    <p><strong>New Time:</strong> ${escapeHtml(formattedTime)}<br/><strong>Format:</strong> ${escapeHtml(typeText)}</p>
    <p><a href="${escapeHtml(opts.manageUrl)}" style="color:#79ADFB;">Manage Booking</a></p>
  `;
  const textBody = `Your meeting has been rescheduled to ${formattedTime}. Manage booking: ${opts.manageUrl}`;
  return {
    templateKey: "BOOKING_RESCHEDULED",
    locale: "en",
    subject,
    htmlBody: wrapLayout("en", "Meeting Rescheduled", body),
    textBody,
  };
}

export function renderBookingCancelledEmail(opts: {
  clientName: string;
  startAtUtc: string;
  locale: Locale;
}): RenderedEmail {
  const formattedTime = formatBookingTimeForEmail(opts.startAtUtc, opts.locale);

  if (opts.locale === "ar") {
    const subject = "ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ù…ÙˆØ¹Ø¯ Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ â€” Ø§Ø³ØªÙˆØ¯ÙŠÙˆ Ù…ØµØ·ÙÙ‰ ÙƒÙ…Ø´ÙƒØ§Ø©";
    const body = `
      <p>Ø£Ù‡Ù„Ø§Ù‹ ${escapeHtml(opts.clientName)}ØŒ</p>
      <p>ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ù…ÙˆØ¹Ø¯ Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ Ø§Ù„Ø°ÙŠ ÙƒØ§Ù† Ù…Ù‚Ø±Ø±Ø§Ù‹ ÙÙŠ: <strong>${escapeHtml(formattedTime)}</strong>.</p>
      <p>ÙŠÙ…ÙƒÙ†Ùƒ Ø­Ø¬Ø² Ù…ÙˆØ¹Ø¯ Ø¬Ø¯ÙŠØ¯ ÙÙŠ Ø£ÙŠ ÙˆÙ‚Øª Ø¹Ø¨Ø± ØµÙØ­Ø© Ø¨Ø¯Ø¡ Ù…Ø´Ø±ÙˆØ¹.</p>
    `;
    const textBody = `ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ù…ÙˆØ¹Ø¯ Ø§Ø¬ØªÙ…Ø§Ø¹Ùƒ (${formattedTime}).`;
    return {
      templateKey: "BOOKING_CANCELLED",
      locale: "ar",
      subject,
      htmlBody: wrapLayout("ar", "ØªÙ… Ø¥Ù„ØºØ§Ø¡ Ø§Ù„Ù…ÙˆØ¹Ø¯", body),
      textBody,
    };
  }

  const subject = "Your meeting has been cancelled â€” Mustafa Kamshka Studio";
  const body = `
    <p>Hi ${escapeHtml(opts.clientName)},</p>
    <p>Your consultation scheduled for <strong>${escapeHtml(formattedTime)}</strong> has been cancelled.</p>
    <p>You can book a new time anytime from our Start a Project page.</p>
  `;
  const textBody = `Your meeting scheduled for ${formattedTime} has been cancelled.`;
  return {
    templateKey: "BOOKING_CANCELLED",
    locale: "en",
    subject,
    htmlBody: wrapLayout("en", "Meeting Cancelled", body),
    textBody,
  };
}
