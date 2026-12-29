export type BookingServiceId =
  | "consultation"
  | "course"
  | "brand-identity"
  | "social-media"
  | "logo-design"
  | "art-direction"
  | "web-design"
  | "other";

export interface ServiceEmailTemplate {
  serviceId: BookingServiceId;
  labelEn: string;
  labelAr: string;
  subjectEn: string;
  subjectAr: string;
  bodyEn: string;
  bodyAr: string;
  headerImageUrl: string;
  overlayOpacity: number; // 0.30 to 0.90
  enabled: boolean;
}

export interface AutoReplyConfig {
  enabled: boolean;
  endpointUrl: string;
  fromEmail: string;
  fromName: string;
  templates: ServiceEmailTemplate[];
}

export const STUDIO_FROM_EMAIL = "portfolio@mostafakamshka.online";
export const STUDIO_FROM_NAME = "Mustafa Kamshka Studio";

export const DEFAULT_SERVICE_EMAIL_TEMPLATES: ServiceEmailTemplate[] = [
  {
    serviceId: "consultation",
    labelEn: "Consultation",
    labelAr: "استشارة إبداعية",
    subjectEn: "We received your consultation request — Mustafa Kamshka Studio",
    subjectAr: "تم استلام طلب الاستشارة — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for booking a creative consultation with Mustafa Kamshka Studio.\n\nWe received your requested slot ({{dateTime}}) and will review your details and contact you soon to confirm.\n\nLooking forward to speaking with you.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك وحجز استشارة إبداعية مع استوديو مصطفى كمشكاة.\n\nتم استلام طلبك والموعد المقترح ({{dateTime}})، وسنراجع تفاصيلك ونتواصل معك قريباً لتأكيد الموعد.\n\nنسعد بالحديث معك قريباً.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  },
  {
    serviceId: "course",
    labelEn: "Course / Training",
    labelAr: "كورس / تدريب",
    subjectEn: "We received your training inquiry — Mustafa Kamshka Studio",
    subjectAr: "تم استلام طلب التدريب / الكورس — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for reaching out about our courses and training programs.\n\nWe received your request for {{dateTime}} and will contact you soon with next steps and confirmation.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك واهتمامك بالكورسات وبرامج التدريب في استوديو مصطفى كمشكاة.\n\nتم استلام طلبك والموعد المقترح ({{dateTime}})، وسنتواصل معك قريباً لتأكيد الموعد وتوضيح الخطوات القادمة.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  },
  {
    serviceId: "brand-identity",
    labelEn: "Brand Identity",
    labelAr: "هوية بصرية",
    subjectEn: "We received your brand identity request — Mustafa Kamshka Studio",
    subjectAr: "تم استلام طلب الهوية البصرية — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for contacting Mustafa Kamshka Studio about your brand identity project.\n\nWe received your requested call time ({{dateTime}}) and will reach out soon to confirm.\n\nGreat design starts with understanding.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك مع استوديو مصطفى كمشكاة بخصوص مشروع الهوية البصرية.\n\nتم استلام طلبك والموعد المقترح ({{dateTime}})، وسنتواصل معك قريباً لتأكيد الموعد.\n\nالتصميم العظيم يبدأ بالفهم.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  },
  {
    serviceId: "social-media",
    labelEn: "Social Media Design",
    labelAr: "تصاميم سوشيال ميديا",
    subjectEn: "We received your social media design request — Mustafa Kamshka Studio",
    subjectAr: "تم استلام طلب تصاميم السوشيال ميديا — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for contacting us regarding social media design.\n\nWe received your booking request ({{dateTime}}) and will contact you soon to confirm.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك معنا بخصوص تصاميم السوشيال ميديا.\n\nتم استلام طلب الحجز والموعد المقترح ({{dateTime}})، وسنتواصل معك قريباً لتأكيد الموعد.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  },
  {
    serviceId: "logo-design",
    labelEn: "Logo Design",
    labelAr: "تصميم شعار",
    subjectEn: "We received your logo design request — Mustafa Kamshka Studio",
    subjectAr: "تم استلام طلب تصميم الشعار — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for contacting Mustafa Kamshka Studio for your logo design project.\n\nWe received your requested time ({{dateTime}}) and will contact you soon to confirm.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك مع استوديو مصطفى كمشكاة بخصوص تصميم الشعار.\n\nتم استلام طلبك والموعد المقترح ({{dateTime}})، وسنتواصل معك قريباً لتأكيد الموعد.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  },
  {
    serviceId: "art-direction",
    labelEn: "Art Direction",
    labelAr: "إخراج فني",
    subjectEn: "We received your art direction request — Mustafa Kamshka Studio",
    subjectAr: "تم استلام طلب الإخراج الفني — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for reaching out about art direction with Mustafa Kamshka Studio.\n\nWe received your requested slot ({{dateTime}}) and will contact you soon to confirm.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك معنا بخصوص الإخراج الفني في استوديو مصطفى كمشكاة.\n\nتم استلام طلبك والموعد المقترح ({{dateTime}})، وسنتواصل معك قريباً لتأكيد الموعد.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  },
  {
    serviceId: "web-design",
    labelEn: "Website Design & Development",
    labelAr: "تصميم وتطوير موقع",
    subjectEn: "We received your website project request — Mustafa Kamshka Studio",
    subjectAr: "تم استلام طلب تصميم وتطوير الموقع — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for contacting Mustafa Kamshka Studio about your website design and development project.\n\nWe received your requested slot ({{dateTime}}) and will contact you soon to confirm.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك مع استوديو مصطفى كمشكاة بخصوص مشروع تصميم وتطوير الموقع.\n\nتم استلام طلبك والموعد المقترح ({{dateTime}})، وسنتواصل معك قريباً لتأكيد الموعد.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  },
  {
    serviceId: "other",
    labelEn: "Other",
    labelAr: "أخرى",
    subjectEn: "We received your message — Mustafa Kamshka Studio",
    subjectAr: "تم استلام رسالتك — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for contacting Mustafa Kamshka Studio.\n\nWe received your inquiry and requested slot ({{dateTime}}), and we will contact you soon to confirm.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك مع استوديو مصطفى كمشكاة.\n\nتم استلام رسالتك والموعد المقترح ({{dateTime}})، وسنتواصل معك قريباً لتأكيد الموعد.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  },
];

export const DEFAULT_AUTO_REPLY_CONFIG: AutoReplyConfig = {
  enabled: false,
  endpointUrl: "",
  fromEmail: STUDIO_FROM_EMAIL,
  fromName: STUDIO_FROM_NAME,
  templates: DEFAULT_SERVICE_EMAIL_TEMPLATES,
};

export interface EmailTemplateVariables {
  name: string;
  service: string;
  dateTime: string;
  budget: string;
  whatsapp: string;
}

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

export function substituteTemplateVars(
  template: string,
  vars: EmailTemplateVariables
): string {
  return template
    .replace(/\{\{\s*name\s*\}\}/g, vars.name)
    .replace(/\{\{\s*service\s*\}\}/g, vars.service)
    .replace(/\{\{\s*dateTime\s*\}\}/g, vars.dateTime)
    .replace(/\{\{\s*budget\s*\}\}/g, vars.budget)
    .replace(/\{\{\s*whatsapp\s*\}\}/g, vars.whatsapp);
}

export function resolveHeaderImageUrl(
  rawUrl: string | undefined,
  siteBaseUrl = "https://portfolio.mostafakamshka.online"
): string {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith("data:")) {
    return trimmed;
  }
  const cleanBase = siteBaseUrl.replace(/\/+$/, "");
  return `${cleanBase}${trimmed.startsWith("/") ? "" : "/"}${trimmed}`;
}

export function renderServiceAutoReplyEmail(opts: {
  template: ServiceEmailTemplate;
  locale: "en" | "ar";
  vars: EmailTemplateVariables;
  siteBaseUrl?: string;
}): { subject: string; htmlBody: string; textBody: string } {
  const isAr = opts.locale === "ar";
  const dir = isAr ? "rtl" : "ltr";
  const align = isAr ? "right" : "left";
  const font = isAr
    ? "'Readex Pro', 'Noto Sans Arabic', Tahoma, Arial, sans-serif"
    : "'Archivo', -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif";

  const rawSubject = isAr ? opts.template.subjectAr : opts.template.subjectEn;
  const rawBody = isAr ? opts.template.bodyAr : opts.template.bodyEn;
  const subject = substituteTemplateVars(rawSubject, opts.vars);
  const textBody = substituteTemplateVars(rawBody, opts.vars);

  const paragraphsHtml = escapeHtml(textBody)
    .split(/\n{2,}/)
    .map(
      (block) =>
        `<p style="margin:0 0 14px;font-size:15px;line-height:1.75;color:#FFFFFF;">${block.replace(
          /\n/g,
          "<br/>"
        )}</p>`
    )
    .join("");

  const headerImg = resolveHeaderImageUrl(
    opts.template.headerImageUrl,
    opts.siteBaseUrl
  );
  const opacity = Math.max(
    0.3,
    Math.min(0.9, Number(opts.template.overlayOpacity) || 0.65)
  );
  const overlayBg = `rgba(24, 26, 33, ${opacity.toFixed(2)})`;
  const overlayTop = `rgba(24, 39, 107, ${Math.min(0.92, opacity + 0.1).toFixed(2)})`;

  const cardBackgroundStyle = headerImg
    ? `background-color:#18276B;background-image:linear-gradient(180deg, ${overlayTop} 0%, ${overlayBg} 100%), url('${escapeHtml(
        headerImg
      )}');background-size:cover;background-position:center;`
    : "background:linear-gradient(145deg, #18276B 0%, #181A21 100%);";

  const htmlBody = `<!DOCTYPE html>
<html lang="${opts.locale}" dir="${dir}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${escapeHtml(subject)}</title>
</head>
<body style="margin:0;padding:24px 12px;background-color:#181A21;color:#FFFFFF;font-family:${font};">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;border-collapse:collapse;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.14);background-color:#18276B;">
    <tr>
      <td style="${cardBackgroundStyle}padding:32px 28px;text-align:${align};">
        <div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:rgba(24,26,33,0.65);border:1px solid rgba(121,173,251,0.45);font-size:11px;font-weight:700;letter-spacing:0.08em;color:#79ADFB;text-transform:uppercase;">
          ${isAr ? "استوديو مصطفى كمشكاة" : "MUSTAFA KAMSHKA STUDIO"}
        </div>
        <h1 style="margin:14px 0 6px;font-size:22px;line-height:1.35;color:#FFFFFF;font-weight:700;">
          ${escapeHtml(isAr ? opts.template.labelAr : opts.template.labelEn)}
        </h1>
        <div style="height:3px;width:44px;background-color:#F77635;border-radius:99px;margin:12px 0 24px;"></div>
        ${paragraphsHtml}
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:20px;border-collapse:collapse;background-color:rgba(24,26,33,0.68);border:1px solid rgba(255,255,255,0.14);border-radius:12px;">
          <tr>
            <td style="padding:14px 16px;font-size:13px;line-height:1.65;color:#FFFFFF;text-align:${align};">
              <div style="color:#79ADFB;font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:6px;">
                ${isAr ? "ملخص الطلب" : "Request Summary"}
              </div>
              <div><strong>${isAr ? "الخدمة:" : "Service:"}</strong> ${escapeHtml(opts.vars.service)}</div>
              <div><strong>${isAr ? "الموعد المقترح:" : "Requested Time:"}</strong> ${escapeHtml(opts.vars.dateTime)}</div>
              <div><strong>${isAr ? "الميزانية:" : "Budget:"}</strong> ${escapeHtml(opts.vars.budget)}</div>
            </td>
          </tr>
        </table>
      </td>
    </tr>
    <tr>
      <td style="padding:16px 28px;background-color:#181A21;font-size:12px;line-height:1.6;color:rgba(255,255,255,0.72);text-align:${align};border-top:1px solid rgba(255,255,255,0.12);">
        <div>${isAr ? "هذه رسالة رد تلقائي من" : "Automated confirmation from"} <strong style="color:#FFFFFF;">${STUDIO_FROM_EMAIL}</strong></div>
        <div style="margin-top:4px;color:#79ADFB;">${isAr ? "لا يُعد الموعد مؤكداً إلا بعد تواصل الاستوديو معك." : "Your appointment is confirmed only after the studio replies to confirm."}</div>
      </td>
    </tr>
  </table>
</body>
</html>`;

  return { subject, htmlBody, textBody };
}

export function findServiceTemplate(
  templates: ServiceEmailTemplate[] | undefined,
  serviceId: string
): ServiceEmailTemplate {
  const list =
    Array.isArray(templates) && templates.length > 0
      ? templates
      : DEFAULT_SERVICE_EMAIL_TEMPLATES;
  return (
    list.find((t) => t.serviceId === serviceId) ||
    list.find((t) => t.serviceId === "other") ||
    DEFAULT_SERVICE_EMAIL_TEMPLATES[DEFAULT_SERVICE_EMAIL_TEMPLATES.length - 1]
  );
}
