// Summary labels never expose transfer values or freshness messaging.
export function networkStatusText(status, requested = false) {
  const unavailable = !status || ["unknown", "unavailable", "no data"].includes(String(status).trim().toLowerCase());
  return unavailable && requested ? "Loading" : status || "Unavailable";
}

export function bandwidthText(telemetry, direction, now = Date.now()) {
  const metadata = telemetry?.BandwidthMeasurements ?? telemetry?.bandwidthMeasurements;
  const sample = metadata?.[direction];
  const legacy = telemetry?.[direction === "download" ? "SignalDownloadSpeed" : "SignalUploadSpeed"];
  const value = sample?.valueMbps ?? legacy;
  const measured = sample?.measuredAtUtc ? new Date(sample.measuredAtUtc) : null;
  const time = measured && Number.isFinite(measured.getTime()) ? measured.toLocaleString() : null;
  const valid = typeof value === "number" && Number.isFinite(value) && value >= 0;
  if (sample?.state === "testing") return `Testing…${valid && time ? ` · Last: ${value} Mbps (${time})` : ""}`;
  if (!valid || sample?.state === "unavailable") return "Unavailable";
  if (!sample) return `${value} Mbps · Freshness unavailable`;
  if (sample.state !== "current" || !time || now - measured.getTime() > 90000)
    return `${value} Mbps · Stale${time ? ` · Last measured ${time}` : ""}`;
  return `${value} Mbps`;
}
