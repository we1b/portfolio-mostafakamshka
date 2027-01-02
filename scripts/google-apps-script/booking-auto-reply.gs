/**
 * ============================================================================
 * MUSTAFA KAMSHKA STUDIO — BOOKING AUTO-REPLY (GOOGLE APPS SCRIPT + ZEPTOMAIL)
 * ============================================================================
 * Zero Netlify / Zero VPS / Free Google Apps Script Web App.
 * Reads your live per-service templates directly from GitHub CMS data
 * (content/cms-data.json) and sends branded HTML replies officially from:
 *   portfolio@mostafakamshka.online
 *
 * ONE-TIME SETUP IN GOOGLE APPS SCRIPT (script.google.com):
 * 1. Create a new project -> paste this file into Code.gs -> Save.
 * 2. Project Settings -> Script Properties -> add:
 *      ZEPTOMAIL_API_KEY   = Zoho-enczapikey <your ZeptoMail Send Mail Token>
 *      ZEPTOMAIL_API_URL   = https://api.zeptomail.com/v1.1/email
 *      CMS_DATA_URL        = https://raw.githubusercontent.com/we1b/portfolio-mostafakamshka/main/content/cms-data.json
 *      SITE_URL            = https://portfolio.mostafakamshka.online
 * 3. Deploy -> New deployment -> Type: Web app
 *      Execute as: Me
 *      Who has access: Anyone
 * 4. Copy the Web App URL (https://script.google.com/macros/s/.../exec)
 *    and paste it into /admin -> Auto-Reply Templates -> Auto-Reply Endpoint URL,
 *    enable the toggle, and Save & Publish.
 * ============================================================================
 */

var DEFAULT_CMS_URL =
  "https://raw.githubusercontent.com/we1b/portfolio-mostafakamshka/main/content/cms-data.json";
var DEFAULT_SITE_URL = "https://portfolio.mostafakamshka.online";
var DEFAULT_ZEPTO_URL = "https://api.zeptomail.com/v1.1/email";
var STUDIO_FROM_EMAIL = "portfolio@mostafakamshka.online";
var STUDIO_FROM_NAME = "Mustafa Kamshka Studio";

function doGet() {
  return jsonOut({
    ok: true,
    service: "mustafa-kamshka-booking-auto-reply",
    fromEmail: STUDIO_FROM_EMAIL,
  });
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw) {
      return jsonOut({ ok: false, error: "Empty request body" });
    }

    var payload = JSON.parse(raw);

    // Silent honeypot drop for bots
    if (payload.company_website && String(payload.company_website).trim() !== "") {
      return jsonOut({ ok: true, skipped: true });
    }

    var clientEmail = String(payload.clientEmail || "").trim();
    if (!clientEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail)) {
      return jsonOut({ ok: false, error: "Invalid clientEmail" });
    }

    var props = PropertiesService.getScriptProperties();
    var resendKey = String(props.getProperty("RESEND_API_KEY") || "").trim();
    var apiKey = String(props.getProperty("ZEPTOMAIL_API_KEY") || "").trim();
    if (!resendKey && !apiKey) {
      return jsonOut({
        ok: false,
        error: "Neither RESEND_API_KEY nor ZEPTOMAIL_API_KEY is configured",
      });
    }

    var apiUrl = String(props.getProperty("ZEPTOMAIL_API_URL") || DEFAULT_ZEPTO_URL).trim();
    var siteUrl = String(props.getProperty("SITE_URL") || DEFAULT_SITE_URL).trim();
    var cmsUrl = String(props.getProperty("CMS_DATA_URL") || DEFAULT_CMS_URL).trim();

    // Per-email burst protection (max 3 auto-replies per 10 min per recipient)
    var cache = CacheService.getScriptCache();
    var rlKey = "rl_" + clientEmail.toLowerCase();
    var hits = Number(cache.get(rlKey) || "0");
    if (hits >= 3) {
      return jsonOut({ ok: false, error: "Rate limit exceeded" });
    }
    cache.put(rlKey, String(hits + 1), 600);

    var config = loadAutoReplyConfig(cmsUrl, cache);
    if (config.enabled === false) {
      return jsonOut({ ok: true, skipped: true, reason: "disabled" });
    }

    var serviceId = String(payload.serviceId || "other").trim();
    var locale = payload.locale === "ar" ? "ar" : "en";
    var template = findServiceTemplate(config.templates || [], serviceId);
    if (!template || template.enabled === false) {
      return jsonOut({ ok: true, skipped: true, reason: "template_disabled" });
    }

    var fromEmail = String(config.fromEmail || STUDIO_FROM_EMAIL).trim() || STUDIO_FROM_EMAIL;
    var fromName = String(config.fromName || STUDIO_FROM_NAME).trim() || STUDIO_FROM_NAME;

    var vars = {
      name: String(payload.fullName || "").trim() || (locale === "ar" ? "عميلنا العزيز" : "there"),
      service:
        String(payload.serviceLabel || "").trim() ||
        (locale === "ar" ? template.labelAr : template.labelEn) ||
        serviceId,
      dateTime: String(payload.dayAndTime || "").trim(),
      budget: String(payload.budget || "").trim(),
    };

    var rendered = renderBrandedEmail(template, locale, vars, fromEmail, siteUrl);

    if (resendKey) {
      var resendResp = UrlFetchApp.fetch("https://api.resend.com/emails", {
        method: "post",
        contentType: "application/json",
        headers: {
          Accept: "application/json",
          Authorization: "Bearer " + resendKey,
        },
        payload: JSON.stringify({
          from: fromName + " <" + fromEmail + ">",
          to: [clientEmail],
          reply_to: fromEmail,
          subject: rendered.subject,
          html: rendered.htmlBody,
          text: rendered.textBody,
        }),
        muteHttpExceptions: true,
      });

      var resendCode = resendResp.getResponseCode();
      if (resendCode >= 200 && resendCode < 300) {
        return jsonOut({ ok: true, sent: true, provider: "resend", from: fromEmail, status: resendCode });
      }

      return jsonOut({
        ok: false,
        error: "Resend HTTP " + resendCode,
        detail: resendResp.getContentText().slice(0, 300),
      });
    }

    var authHeader =
      apiKey.indexOf("Zoho-enczapikey") === 0 ? apiKey : "Zoho-enczapikey " + apiKey;

    var zeptoPayload = {
      from: {
        address: fromEmail,
        name: fromName,
      },
      to: [
        {
          email_address: {
            address: clientEmail,
            name: vars.name,
          },
        },
      ],
      subject: rendered.subject,
      htmlbody: rendered.htmlBody,
      textbody: rendered.textBody,
    };

    var resp = UrlFetchApp.fetch(apiUrl, {
      method: "post",
      contentType: "application/json",
      headers: {
        Accept: "application/json",
        Authorization: authHeader,
      },
      payload: JSON.stringify(zeptoPayload),
      muteHttpExceptions: true,
    });

    var code = resp.getResponseCode();
    if (code >= 200 && code < 300) {
      return jsonOut({ ok: true, sent: true, provider: "zeptomail", from: fromEmail, status: code });
    }

    return jsonOut({
      ok: false,
      error: "ZeptoMail HTTP " + code,
      detail: resp.getContentText().slice(0, 300),
    });
  } catch (err) {
    return jsonOut({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

function loadAutoReplyConfig(cmsUrl, cache) {
  var cacheKey = "cms_auto_reply_cfg_v1";
  var cached = cache ? cache.get(cacheKey) : null;
  if (cached) {
    try {
      return JSON.parse(cached);
    } catch (_e) {
      // Ignore corrupt cache
    }
  }

  try {
    var resp = UrlFetchApp.fetch(cmsUrl, {
      method: "get",
      headers: { Accept: "application/json" },
      muteHttpExceptions: true,
    });
    if (resp.getResponseCode() >= 200 && resp.getResponseCode() < 300) {
      var data = JSON.parse(resp.getContentText());
      var cfg = data.autoReplyConfig || {};
      var result = {
        enabled: cfg.enabled !== false,
        fromEmail: cfg.fromEmail || STUDIO_FROM_EMAIL,
        fromName: cfg.fromName || STUDIO_FROM_NAME,
        templates: Array.isArray(cfg.templates) ? cfg.templates : [],
      };
      if (cache) {
        cache.put(cacheKey, JSON.stringify(result), 300);
      }
      return result;
    }
  } catch (_e) {
    // Fallback below
  }

  return {
    enabled: true,
    fromEmail: STUDIO_FROM_EMAIL,
    fromName: STUDIO_FROM_NAME,
    templates: [],
  };
}

function findServiceTemplate(templates, serviceId) {
  for (var i = 0; i < templates.length; i++) {
    if (templates[i].serviceId === serviceId) return templates[i];
  }
  for (var j = 0; j < templates.length; j++) {
    if (templates[j].serviceId === "other") return templates[j];
  }
  return {
    serviceId: "other",
    labelEn: "Project Inquiry",
    labelAr: "طلب مشروع جديد",
    subjectEn: "We received your inquiry — Mustafa Kamshka Studio",
    subjectAr: "تم استلام طلبك — استوديو مصطفى كمشكاة",
    bodyEn:
      "Hi {{name}},\n\nThank you for contacting Mustafa Kamshka Studio.\n\nWe received your request for {{service}} ({{dateTime}}) and will reach out soon to confirm.\n\nBest regards,\nMustafa Kamshka Studio",
    bodyAr:
      "أهلاً {{name}}،\n\nشكراً لتواصلك مع استوديو مصطفى كمشكاة.\n\nتم استلام طلبك بخصوص {{service}} والموعد المقترح ({{dateTime}})، وسنتواصل معك قريباً لتأكيد الموعد.\n\nتحياتنا،\nاستوديو مصطفى كمشكاة",
    headerImageUrl: "",
    overlayOpacity: 0.65,
    enabled: true,
  };
}

function interpolateText(str, vars) {
  return String(str || "")
    .replace(/\{\{name\}\}/g, vars.name)
    .replace(/\{\{service\}\}/g, vars.service)
    .replace(/\{\{dateTime\}\}/g, vars.dateTime)
    .replace(/\{\{budget\}\}/g, vars.budget);
}

function escapeHtml(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveImgUrl(raw, siteUrl) {
  var u = String(raw || "").trim();
  if (!u) return "";
  if (/^https?:\/\//i.test(u)) return u;
  var base = String(siteUrl || DEFAULT_SITE_URL).replace(/\/+$/, "");
  return base + (u.charAt(0) === "/" ? u : "/" + u);
}

function renderBrandedEmail(template, locale, vars, fromEmail, siteUrl) {
  var isAr = locale === "ar";
  var dir = isAr ? "rtl" : "ltr";
  var align = isAr ? "right" : "left";
  var font = isAr
    ? "'Readex Pro','Noto Sans Arabic',Tahoma,Arial,sans-serif"
    : "'Archivo',Arial,Helvetica,sans-serif";

  var subject = interpolateText(isAr ? template.subjectAr : template.subjectEn, vars);
  var textBody = interpolateText(isAr ? template.bodyAr : template.bodyEn, vars);

  var paragraphs = textBody
    .split(/\n{2,}/)
    .map(function (p) {
      return (
        '<p style="margin:0 0 14px;line-height:1.75;font-size:15px;color:#FFFFFF;">' +
        escapeHtml(p).replace(/\n/g, "<br/>") +
        "</p>"
      );
    })
    .join("");

  var headerImg = resolveImgUrl(template.headerImageUrl, siteUrl);
  var opacity = Math.max(0.3, Math.min(0.9, Number(template.overlayOpacity) || 0.65));
  var overlayBg = "rgba(24, 26, 33, " + opacity.toFixed(2) + ")";
  var overlayTop = "rgba(24, 39, 107, " + Math.min(0.92, opacity + 0.1).toFixed(2) + ")";

  var bgStyle = headerImg
    ? "background-color:#18276B;background-image:linear-gradient(180deg, " +
      overlayTop +
      " 0%, " +
      overlayBg +
      " 100%), url('" +
      escapeHtml(headerImg) +
      "');background-size:cover;background-position:center;"
    : "background:linear-gradient(145deg, #18276B 0%, #181A21 100%);";

  var htmlBody =
    '<!DOCTYPE html><html lang="' +
    locale +
    '" dir="' +
    dir +
    '"><head><meta charset="utf-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/><title>' +
    escapeHtml(subject) +
    '</title></head><body style="margin:0;padding:24px 12px;background-color:#181A21;color:#FFFFFF;font-family:' +
    font +
    ';"><table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:600px;margin:0 auto;border-collapse:collapse;border-radius:16px;overflow:hidden;border:1px solid rgba(255,255,255,0.14);background-color:#18276B;"><tr><td style="' +
    bgStyle +
    "padding:32px 28px;text-align:" +
    align +
    ';"><div style="display:inline-block;padding:4px 12px;border-radius:999px;background-color:rgba(24,26,33,0.65);border:1px solid rgba(121,173,251,0.45);font-size:11px;font-weight:700;letter-spacing:0.08em;color:#79ADFB;text-transform:uppercase;">' +
    (isAr ? "استوديو مصطفى كمشكاة" : "MUSTAFA KAMSHKA STUDIO") +
    '</div><h1 style="margin:14px 0 6px;font-size:22px;line-height:1.35;color:#FFFFFF;font-weight:700;">' +
    escapeHtml(isAr ? template.labelAr : template.labelEn) +
    '</h1><div style="height:3px;width:44px;background-color:#F77635;border-radius:99px;margin:12px 0 24px;"></div>' +
    paragraphs +
    '<table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="margin-top:20px;border-collapse:collapse;background-color:rgba(24,26,33,0.68);border:1px solid rgba(255,255,255,0.14);border-radius:12px;"><tr><td style="padding:14px 16px;font-size:13px;line-height:1.65;color:#FFFFFF;text-align:' +
    align +
    ';"><div style="color:#79ADFB;font-size:11px;font-weight:700;text-transform:uppercase;margin-bottom:6px;">' +
    (isAr ? "ملخص الطلب" : "Request Summary") +
    "</div><div><strong>" +
    (isAr ? "الخدمة:" : "Service:") +
    "</strong> " +
    escapeHtml(vars.service) +
    "</div><div><strong>" +
    (isAr ? "الموعد المقترح:" : "Requested Time:") +
    "</strong> " +
    escapeHtml(vars.dateTime) +
    "</div><div><strong>" +
    (isAr ? "الميزانية:" : "Budget:") +
    "</strong> " +
    escapeHtml(vars.budget) +
    '</div></td></tr></table></td></tr><tr><td style="padding:16px 28px;background-color:#181A21;font-size:12px;line-height:1.6;color:rgba(255,255,255,0.72);text-align:' +
    align +
    ';border-top:1px solid rgba(255,255,255,0.12);"><div>' +
    (isAr ? "هذه رسالة رد تلقائي من" : "Automated confirmation from") +
    ' <strong style="color:#FFFFFF;">' +
    escapeHtml(fromEmail) +
    '</strong></div><div style="margin-top:4px;color:#79ADFB;">' +
    (isAr
      ? "لا يُعد الموعد مؤكداً إلا بعد تواصل الاستوديو معك."
      : "Your appointment is confirmed only after the studio replies to confirm.") +
    "</div></td></tr></table></body></html>";

  return { subject: subject, htmlBody: htmlBody, textBody: textBody };
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
