/**
 * ============================================================================
 * MUSTAFA KAMSHKA STUDIO — REAL DESIGN INTERACTIONS (GOOGLE APPS SCRIPT)
 * ============================================================================
 * Stores real, shared cross-visitor Views & Likes across all visitors.
 * Zero fake numbers. Zero Netlify / Zero paid DB.
 *
 * ONE-TIME SETUP (script.google.com):
 * 1. Create a new project -> paste this file into Code.gs -> Save.
 * 2. Deploy -> New deployment -> Type: Web app
 *      Execute as: Me
 *      Who has access: Anyone
 * 3. Copy the /exec URL and paste it in:
 *      /admin -> Designs (Pinterest) -> Real Interaction Endpoint URL
 * ============================================================================
 */

function doGet(e) {
  try {
    var idsParam = (e && e.parameter && e.parameter.ids) || "";
    var ids = idsParam
      .split(",")
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean);

    var props = PropertiesService.getScriptProperties();
    var out = {};
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var raw = props.getProperty("stats_" + id);
      if (raw) {
        try {
          out[id] = JSON.parse(raw);
        } catch (_err) {
          out[id] = { views: 0, likes: 0 };
        }
      } else {
        out[id] = { views: 0, likes: 0 };
      }
    }
    return jsonOut({ ok: true, stats: out });
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  try {
    var raw = e && e.postData && e.postData.contents ? e.postData.contents : "";
    if (!raw) return jsonOut({ ok: false, error: "Empty body" });

    var body = JSON.parse(raw);

    // Bot honeypot check
    if (body.hp && String(body.hp).trim() !== "") {
      return jsonOut({ ok: true, ignored: true });
    }

    var id = String(body.id || "").trim();
    var action = String(body.action || "").trim(); // "like" | "unlike" | "view"
    var fp = String(body.fingerprint || "").trim().slice(0, 64);
    var botProtect = body.botProtection !== false;
    var cooldownSec = Math.max(2, Math.min(120, Number(body.cooldownSeconds) || 10));

    if (!id || !/^[a-zA-Z0-9_-]{2,80}$/.test(id)) {
      return jsonOut({ ok: false, error: "Invalid id" });
    }
    if (action !== "like" && action !== "unlike" && action !== "view") {
      return jsonOut({ ok: false, error: "Invalid action" });
    }

    var cache = CacheService.getScriptCache();
    if (botProtect && fp) {
      var burstKey = "burst_" + fp + "_" + id + "_" + action;
      if (cache.get(burstKey)) {
        var existing = readItemStats(id);
        return jsonOut({ ok: true, rateLimited: true, stats: existing });
      }
      cache.put(burstKey, "1", cooldownSec);
    }

    var lock = LockService.getScriptLock();
    lock.waitLock(5000);
    try {
      var stats = readItemStats(id);
      if (action === "view") {
        stats.views = (stats.views || 0) + 1;
      } else if (action === "like") {
        stats.likes = (stats.likes || 0) + 1;
      } else if (action === "unlike") {
        stats.likes = Math.max(0, (stats.likes || 0) - 1);
      }

      PropertiesService.getScriptProperties().setProperty(
        "stats_" + id,
        JSON.stringify(stats)
      );

      return jsonOut({ ok: true, stats: stats });
    } finally {
      lock.releaseLock();
    }
  } catch (err) {
    return jsonOut({ ok: false, error: String(err) });
  }
}

function readItemStats(id) {
  var raw = PropertiesService.getScriptProperties().getProperty("stats_" + id);
  if (!raw) return { views: 0, likes: 0 };
  try {
    var parsed = JSON.parse(raw);
    return {
      views: Math.max(0, Number(parsed.views) || 0),
      likes: Math.max(0, Number(parsed.likes) || 0),
    };
  } catch (_e) {
    return { views: 0, likes: 0 };
  }
}

function jsonOut(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(
    ContentService.MimeType.JSON
  );
}
