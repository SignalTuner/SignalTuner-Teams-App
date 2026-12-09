import { useEffect, useRef, type ReactNode } from "react";
import "./RemoteAnalysisButton.css";
import "./MeetingAnalysisButton.css";
import { AnalysisOverviewIcons } from "./DesktopSetupIcons";
import "./SelfAnalysisDesktopSetup.css";

export default function AnalysisConfirmationDialog({ open, name, credits, loadingCredits = false, busy, error, onClose, children, selfAnalysis = false }: {
  open: boolean; name: string; credits: number | null; loadingCredits?: boolean;
  busy: boolean; error: string; onClose: () => void; children: ReactNode; selfAnalysis?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (open && !dialog.current?.open) dialog.current?.showModal(); }, [open]);
  if (!open) return null;
  return <dialog ref={dialog} className="remoteAnalysisDialog meetingAnalysisDialog" aria-label={`Analyze ${name}`}
    onCancel={event => { if (busy) event.preventDefault(); else onClose(); }} onClose={onClose}>
    <header><h2>Analyze {name}</h2><button type="button" disabled={busy} aria-label="Close analysis request" onClick={onClose}>×</button></header>
    <section className="analysisDescription" aria-label="About the analysis">
      {selfAnalysis && <AnalysisOverviewIcons />}
      <p>Connectivity Health Analysis runs for 5 minutes, starting when the user grants permission on the SignalTuner desktop client.</p>
      <p>Upon completion, a Connectivity Health Report will be emailed to you and the analyzed user.</p>
      <p>Use your monthly free analysis + report, or your active subscription. Each analyzed user uses one allowance. Unused free allowances do not carry over.</p>
      <p>Existing desktop permission and privacy controls apply.</p>
      <p className="meetingAnalysisAvailable" aria-live="polite" aria-atomic="true">Analysis + report access: <strong>{loadingCredits ? "Loading..." : credits === null ? "Unavailable" : credits > 0 ? "Available" : "Monthly allowance used; view plans"}</strong></p>
    </section>
    {error && <p role="alert" className="remoteAnalysisError">{error}</p>}
    {busy && <p role="status">Updating analysis...</p>}
    {children}
  </dialog>;
}
