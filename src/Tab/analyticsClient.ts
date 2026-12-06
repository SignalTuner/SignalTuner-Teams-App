// Count explicit installer-link actions; SDK/navigation success is not a completed installation.
export function trackDownload(apiBaseUrl: string, token: string, source: "teams" | "zoom", platform: string) {
  if (!apiBaseUrl || !["Windows", "macOS"].includes(platform)) return;
  try {
    const eventId = crypto.randomUUID();
    void Promise.resolve(fetch(`${apiBaseUrl.replace(/\/+$/, "")}/api/analytics/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify({ eventId, kind: "download", source, platform: platform.toLowerCase() }),
      keepalive: true, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
    })).catch(() => undefined);
  } catch { /* Tracking must not interrupt the installer link or app host. */ }
}

