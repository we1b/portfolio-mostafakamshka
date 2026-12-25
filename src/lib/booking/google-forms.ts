import type { CmsGoogleFormConfig } from "@/types/cms";

export const DEFAULT_GOOGLE_FORM_CONFIG: CmsGoogleFormConfig = {
  formResponseUrl: "",
  entryFullName: "",
  entryWhatsapp: "",
  entryServiceType: "",
  entryBudget: "",
  entryDayAndTime: "",
  entryDescription: "",
  entryClientEmail: "",
  entrySiteLanguage: "",
};

export interface GoogleFormBookingValues {
  fullName: string;
  whatsapp: string;
  serviceType: string;
  budget: string;
  dayAndTime: string;
  description: string;
  clientEmail: string;
  siteLanguage: string;
}

/**
 * Normalizes a Google Forms field ID so both "123456" and "entry.123456" resolve to "entry.123456".
 */
export function normalizeGoogleEntryId(raw: string | undefined): string {
  const trimmed = (raw || "").trim();
  if (!trimmed) return "";
  return trimmed.startsWith("entry.") ? trimmed : `entry.${trimmed}`;
}

/**
 * Validates that a submission URL is an HTTP(S) URL whose path ends in "/formResponse".
 */
export function isValidGoogleFormResponseUrl(rawUrl: string | undefined): boolean {
  const trimmed = (rawUrl || "").trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
      return false;
    }
    return parsed.pathname.endsWith("/formResponse");
  } catch {
    return false;
  }
}

/**
 * Checks that the Google Form response URL and all required field Entry IDs are configured.
 */
export function isGoogleFormBookingConfigured(
  cfg?: Partial<CmsGoogleFormConfig>
): boolean {
  if (!cfg) return false;
  return (
    isValidGoogleFormResponseUrl(cfg.formResponseUrl) &&
    Boolean(normalizeGoogleEntryId(cfg.entryFullName)) &&
    Boolean(normalizeGoogleEntryId(cfg.entryWhatsapp)) &&
    Boolean(normalizeGoogleEntryId(cfg.entryServiceType)) &&
    Boolean(normalizeGoogleEntryId(cfg.entryBudget)) &&
    Boolean(normalizeGoogleEntryId(cfg.entryDayAndTime))
  );
}

/**
 * Builds a FormData payload mapping every studio booking field to its configured Google Form entry ID.
 */
export function buildGoogleFormBookingPayload(
  cfg: CmsGoogleFormConfig,
  values: GoogleFormBookingValues
): { formData: FormData; mappedEntries: Array<[string, string]> } {
  const formData = new FormData();
  const mappedEntries: Array<[string, string]> = [];

  const fieldPairs: Array<[string | undefined, string]> = [
    [cfg.entryFullName, values.fullName],
    [cfg.entryWhatsapp, values.whatsapp],
    [cfg.entryServiceType, values.serviceType],
    [cfg.entryBudget, values.budget],
    [cfg.entryDayAndTime, values.dayAndTime],
    [cfg.entryDescription, values.description],
    [cfg.entryClientEmail, values.clientEmail],
    [cfg.entrySiteLanguage, values.siteLanguage],
  ];

  for (const [rawEntryId, val] of fieldPairs) {
    const entryId = normalizeGoogleEntryId(rawEntryId);
    if (!entryId) continue;
    formData.append(entryId, val);
    mappedEntries.push([entryId, val]);
  }

  return { formData, mappedEntries };
}

/**
 * Submits booking values directly to Google Forms using fetch POST + FormData in no-cors mode.
 */
export async function submitBookingToGoogleForm(
  cfg: CmsGoogleFormConfig,
  values: GoogleFormBookingValues,
  fetchImpl: typeof fetch = fetch
): Promise<Array<[string, string]>> {
  const targetUrl = (cfg.formResponseUrl || "").trim();
  if (!isGoogleFormBookingConfigured(cfg)) {
    throw new Error("Google Form booking configuration is incomplete.");
  }

  const { formData, mappedEntries } = buildGoogleFormBookingPayload(cfg, values);

  await fetchImpl(targetUrl, {
    method: "POST",
    mode: "no-cors",
    body: formData,
  });

  return mappedEntries;
}
