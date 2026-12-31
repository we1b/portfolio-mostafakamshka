import type { CmsInteractionConfig } from "@/types/cms";

export interface SharedItemStats {
  views: number;
  likes: number;
}

const VISITOR_FP_KEY = "mk_visitor_fp_v1";

export function getOrCreateVisitorFp(): string {
  if (typeof window === "undefined") return "ssr";
  try {
    const existing = window.localStorage.getItem(VISITOR_FP_KEY);
    if (existing) return existing;
    const fp = `v-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
    window.localStorage.setItem(VISITOR_FP_KEY, fp);
    return fp;
  } catch {
    return "anon";
  }
}

function sanitizeId(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 80);
}

function parseFirestoreInt(field?: { integerValue?: string; doubleValue?: number }): number {
  if (!field) return 0;
  if (typeof field.integerValue === "string") return Math.max(0, Number(field.integerValue) || 0);
  if (typeof field.doubleValue === "number") return Math.max(0, Math.floor(field.doubleValue));
  return 0;
}

export function isFirebaseConfigured(cfg?: CmsInteractionConfig): boolean {
  return Boolean(
    cfg?.enabled &&
      cfg.firebaseProjectId?.trim() &&
      cfg.firebaseApiKey?.trim()
  );
}

export async function fetchSharedStatsBatch(
  ids: string[],
  cfg?: CmsInteractionConfig
): Promise<Record<string, SharedItemStats>> {
  if (!cfg?.enabled || ids.length === 0) return {};

  // 1. Firebase Firestore REST API (Spark free plan, atomic counts)
  if (isFirebaseConfigured(cfg)) {
    const projectId = cfg.firebaseProjectId!.trim();
    const apiKey = cfg.firebaseApiKey!.trim();
    const results: Record<string, SharedItemStats> = {};

    await Promise.all(
      ids.map(async (rawId) => {
        const docId = sanitizeId(rawId);
        try {
          const url = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
            projectId
          )}/databases/(default)/documents/interactions/${encodeURIComponent(
            docId
          )}?key=${encodeURIComponent(apiKey)}`;
          const res = await fetch(url);
          if (!res.ok) return;
          const doc = (await res.json()) as {
            fields?: {
              views?: { integerValue?: string };
              likes?: { integerValue?: string };
            };
          };
          results[rawId] = {
            views: parseFirestoreInt(doc.fields?.views),
            likes: parseFirestoreInt(doc.fields?.likes),
          };
        } catch {
          // Ignore individual doc miss
        }
      })
    );
    return results;
  }

  // 2. Fallback: Google Apps Script /exec endpoint
  const endpoint = cfg.endpointUrl?.trim();
  if (!endpoint) return {};
  try {
    const res = await fetch(
      `${endpoint}?ids=${encodeURIComponent(ids.map(sanitizeId).join(","))}`
    );
    const data = (await res.json()) as {
      ok?: boolean;
      stats?: Record<string, SharedItemStats>;
    };
    if (!data?.ok || !data.stats) return {};
    const mapped: Record<string, SharedItemStats> = {};
    for (const rawId of ids) {
      const s = data.stats[sanitizeId(rawId)];
      if (s) {
        mapped[rawId] = {
          views: Math.max(0, Number(s.views) || 0),
          likes: Math.max(0, Number(s.likes) || 0),
        };
      }
    }
    return mapped;
  } catch {
    return {};
  }
}

export async function recordSharedInteraction(
  rawId: string,
  action: "view" | "like" | "unlike",
  cfg?: CmsInteractionConfig
): Promise<SharedItemStats | null> {
  if (!cfg?.enabled) return null;
  const docId = sanitizeId(rawId);

  // 1. Firebase Firestore REST API atomic increment (:commit)
  if (isFirebaseConfigured(cfg)) {
    const projectId = cfg.firebaseProjectId!.trim();
    const apiKey = cfg.firebaseApiKey!.trim();
    const fieldPath = action === "view" ? "views" : "likes";
    const delta = action === "unlike" ? "-1" : "1";

    try {
      const commitUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
        projectId
      )}/databases/(default)/documents:commit?key=${encodeURIComponent(apiKey)}`;

      const commitRes = await fetch(commitUrl, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          writes: [
            {
              transform: {
                document: `projects/${projectId}/databases/(default)/documents/interactions/${docId}`,
                fieldTransforms: [
                  {
                    fieldPath,
                    increment: { integerValue: delta },
                  },
                ],
              },
            },
          ],
        }),
      });

      if (!commitRes.ok) return null;

      // Read back authoritative shared counts
      const batch = await fetchSharedStatsBatch([rawId], cfg);
      return batch[rawId] || null;
    } catch {
      return null;
    }
  }

  // 2. Fallback: Google Apps Script /exec endpoint
  const endpoint = cfg.endpointUrl?.trim();
  if (!endpoint) return null;
  try {
    const isAppsScript = endpoint.includes("script.google.com");
    const res = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": isAppsScript
          ? "text/plain;charset=utf-8"
          : "application/json",
      },
      body: JSON.stringify({
        id: docId,
        action,
        fingerprint: getOrCreateVisitorFp(),
        botProtection: cfg.botProtectionEnabled !== false,
        cooldownSeconds: Math.max(2, cfg.cooldownSeconds || 10),
        hp: "",
      }),
    });
    const data = (await res.json()) as {
      ok?: boolean;
      stats?: SharedItemStats;
    };
    if (data?.ok && data.stats) {
      return {
        views: Math.max(0, Number(data.stats.views) || 0),
        likes: Math.max(0, Number(data.stats.likes) || 0),
      };
    }
  } catch {
    // Non-blocking
  }
  return null;
}
