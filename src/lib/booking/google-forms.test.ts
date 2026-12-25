import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  buildGoogleFormBookingPayload,
  DEFAULT_GOOGLE_FORM_CONFIG,
  isGoogleFormBookingConfigured,
  isValidGoogleFormResponseUrl,
  normalizeGoogleEntryId,
  submitBookingToGoogleForm,
} from "./google-forms.ts";
import type { CmsGoogleFormConfig } from "../../types/cms.ts";

const SAMPLE_CONFIG: CmsGoogleFormConfig = {
  formResponseUrl:
    "https://docs.google.com/forms/d/e/1FAIpQLScTestFormId/formResponse",
  entryFullName: "entry.100001",
  entryWhatsapp: "100002", // verifies numeric ID normalization
  entryServiceType: "entry.100003",
  entryBudget: "entry.100004",
  entryDayAndTime: "entry.100005",
  entryDescription: "entry.100006",
  entryClientEmail: "entry.100007",
  entrySiteLanguage: "entry.100008",
};

describe("Google Forms Booking Integration Helpers", () => {
  it("normalizes entry IDs cleanly", () => {
    assert.equal(normalizeGoogleEntryId("entry.12345"), "entry.12345");
    assert.equal(normalizeGoogleEntryId(" 12345 "), "entry.12345");
    assert.equal(normalizeGoogleEntryId("   "), "");
  });

  it("validates formResponse URLs strictly", () => {
    assert.equal(
      isValidGoogleFormResponseUrl(
        "https://docs.google.com/forms/d/e/abc/formResponse"
      ),
      true
    );
    assert.equal(
      isValidGoogleFormResponseUrl("http://127.0.0.1:4199/forms/d/e/test/formResponse"),
      true
    );
    assert.equal(
      isValidGoogleFormResponseUrl("https://docs.google.com/forms/d/e/abc/viewform"),
      false
    );
    assert.equal(isValidGoogleFormResponseUrl("not-a-url"), false);
  });

  it("requires URL plus required field entry IDs", () => {
    assert.equal(isGoogleFormBookingConfigured(DEFAULT_GOOGLE_FORM_CONFIG), false);
    assert.equal(isGoogleFormBookingConfigured(SAMPLE_CONFIG), true);

    assert.equal(
      isGoogleFormBookingConfigured({
        ...SAMPLE_CONFIG,
        entryBudget: "",
      }),
      false
    );
  });

  it("builds FormData and submits via POST with mode no-cors", async () => {
    const sampleValues = {
      fullName: "Nour El-Din",
      whatsapp: "+20 1001234567",
      serviceType: "Brand Identity",
      budget: "$1,000 – $3,000",
      dayAndTime: "Sunday, 27 December 2026 (2026-12-27) - 7:00 PM (Africa/Cairo)",
      description: "Full brand launch",
      clientEmail: "nour@example.com",
      siteLanguage: "English (en)",
    };

    const { formData, mappedEntries } = buildGoogleFormBookingPayload(
      SAMPLE_CONFIG,
      sampleValues
    );
    assert.equal(mappedEntries.length, 8);
    assert.equal(formData.get("entry.100001"), "Nour El-Din");
    assert.equal(formData.get("entry.100002"), "+20 1001234567");
    assert.equal(formData.get("entry.100005"), sampleValues.dayAndTime);

    let capturedUrl = "";
    let capturedInit: RequestInit | undefined;
    const mockFetch: typeof fetch = async (input, init) => {
      capturedUrl = String(input);
      capturedInit = init;
      return new Response(null, { status: 200 });
    };

    await submitBookingToGoogleForm(SAMPLE_CONFIG, sampleValues, mockFetch);

    assert.equal(capturedUrl, SAMPLE_CONFIG.formResponseUrl);
    assert.equal(capturedInit?.method, "POST");
    assert.equal(capturedInit?.mode, "no-cors");
    assert.ok(capturedInit?.body instanceof FormData);
    assert.equal(
      (capturedInit?.body as FormData).get("entry.100008"),
      "English (en)"
    );
  });

  it("propagates network errors so caller can keep form data and display error", async () => {
    const failingFetch: typeof fetch = async () => {
      throw new TypeError("Failed to fetch");
    };

    await assert.rejects(
      () =>
        submitBookingToGoogleForm(
          SAMPLE_CONFIG,
          {
            fullName: "Test User",
            whatsapp: "+20 1001234567",
            serviceType: "Brand Identity",
            budget: "$1,000 – $3,000",
            dayAndTime: "2026-12-27 - 7:00 PM (Africa/Cairo)",
            description: "",
            clientEmail: "",
            siteLanguage: "English (en)",
          },
          failingFetch
        ),
      /Failed to fetch/
    );
  });
});
