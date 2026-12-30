import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";

const gsSource = fs.readFileSync(
  path.join(process.cwd(), "scripts", "google-apps-script", "booking-auto-reply.gs"),
  "utf8"
);

function createSandbox({ cmsTemplates = [], zeptoStatus = 200 } = {}) {
  const sentRequests = [];
  const cacheStore = new Map();

  const sandbox = {
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k) => {
          if (k === "ZEPTOMAIL_API_KEY") return "Zoho-enczapikey test-token-only";
          if (k === "ZEPTOMAIL_API_URL") return "https://api.zeptomail.com/v1.1/email";
          if (k === "SITE_URL") return "https://portfolio.mostafakamshka.online";
          return null;
        },
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k) => cacheStore.get(k) || null,
        put: (k, v) => cacheStore.set(k, v),
      }),
    },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (txt) => ({
        _txt: txt,
        setMimeType() {
          return { text: txt, json: JSON.parse(txt) };
        },
      }),
    },
    UrlFetchApp: {
      fetch: (url, opts) => {
        if (url.includes("raw.githubusercontent.com")) {
          return {
            getResponseCode: () => 200,
            getContentText: () =>
              JSON.stringify({
                autoReplyConfig: {
                  enabled: true,
                  fromEmail: "portfolio@mostafakamshka.online",
                  fromName: "Mustafa Kamshka Studio",
                  templates: cmsTemplates,
                },
              }),
          };
        }
        sentRequests.push({ url, opts, body: JSON.parse(opts.payload) });
        return {
          getResponseCode: () => zeptoStatus,
          getContentText: () => JSON.stringify({ message: "OK" }),
        };
      },
    },
  };

  vm.createContext(sandbox);
  vm.runInContext(gsSource, sandbox);
  return { sandbox, sentRequests };
}

test("drops bot honeypot silently without calling ZeptoMail", () => {
  const { sandbox, sentRequests } = createSandbox();
  const res = sandbox.doPost({
    postData: {
      contents: JSON.stringify({
        clientEmail: "bot@example.com",
        company_website: "https://spam.example",
      }),
    },
  });
  assert.equal(res.json.ok, true);
  assert.equal(res.json.skipped, true);
  assert.equal(sentRequests.length, 0);
});

test("sends Arabic branded reply from portfolio@mostafakamshka.online using dashboard template", () => {
  const { sandbox, sentRequests } = createSandbox({
    cmsTemplates: [
      {
        serviceId: "brand-identity",
        labelEn: "Brand Identity",
        labelAr: "هوية بصرية",
        subjectEn: "Hello {{name}}",
        subjectAr: "أهلاً {{name}} — {{service}}",
        bodyEn: "Hi {{name}}",
        bodyAr: "مرحباً {{name}}، تم استلام موعد {{dateTime}} بميزانية {{budget}}.",
        headerImageUrl: "/uploads/site/hero-editorial-1920w.webp",
        overlayOpacity: 0.7,
        enabled: true,
      },
    ],
  });

  const res = sandbox.doPost({
    postData: {
      contents: JSON.stringify({
        serviceId: "brand-identity",
        serviceLabel: "هوية بصرية",
        locale: "ar",
        fullName: "أحمد علي",
        clientEmail: "ahmed@example.com",
        dayAndTime: "2026-12-31 — 8:00 PM Africa/Cairo",
        budget: "15000 EGP",
      }),
    },
  });

  assert.equal(res.json.ok, true);
  assert.equal(res.json.sent, true);
  assert.equal(sentRequests.length, 1);

  const req = sentRequests[0].body;
  assert.equal(req.from.address, "portfolio@mostafakamshka.online");
  assert.equal(req.to[0].email_address.address, "ahmed@example.com");
  assert.equal(req.subject, "أهلاً أحمد علي — هوية بصرية");
  assert.ok(req.htmlbody.includes('dir="rtl"'));
  assert.ok(req.htmlbody.includes("15000 EGP"));
  assert.ok(req.htmlbody.includes("https://portfolio.mostafakamshka.online/uploads/site/hero-editorial-1920w.webp"));
});
