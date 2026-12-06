import { networkStatusText } from "./bandwidthPresentation";
import { CompactSignalScoreDisplay, getSignalStatusLabel } from "./ConnectivityPresentation";

export default function ConnectivitySummary({ name, score, overallStatus, workspaceStatus, networkStatus, deviceStatus, hasData, meetingFallback = false, networkLoading = false }: {
  name: string; score: number | null; overallStatus: string | null; workspaceStatus: string | null;
  networkStatus: string | null; deviceStatus: string | null; hasData: boolean; meetingFallback?: boolean; networkLoading?: boolean;
}) {
  return <dl className="participantMetrics" aria-label={`Signal status for ${name}`}>
    <div><dt>Signal Score</dt><dd><CompactSignalScoreDisplay score={score} overallStatus={overallStatus} hasData={hasData} /></dd></div>
    {[["Workspace", workspaceStatus], ["Network", networkStatus], ["Device", deviceStatus]].map(([label, status]) => {
      const offline = overallStatus?.toLowerCase() === "offline";
      const waiting = label === "Network" && !offline && networkStatusText(status, networkLoading) === "Loading";
      const text = waiting ? "Loading" : getSignalStatusLabel(hasData || meetingFallback ? status : null, label !== "Network" && meetingFallback && hasData ? score : null);
      return <div key={label}><dt>{label}</dt><dd className={`telemetryStatusLabel telemetryStatus-${text === "Loading" ? "unknown" : text.toLowerCase()}`}>{text}</dd></div>;
    })}
  </dl>;
}
