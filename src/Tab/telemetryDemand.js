import { useEffect, useState } from "react";
import { HubConnectionBuilder, HubConnectionState, HttpTransportType, LogLevel } from "@microsoft/signalr";

const managers = new Map();
let hostVisible = true;
let subscriptionSequence = 0;
export function setTelemetryHostVisible(visible) {
  hostVisible = visible;
  return Promise.all([...managers.values()].map(manager => manager.refresh())).then(() => undefined);
}
export function meetingTargets(users, id) {
  const teams = String(id).startsWith("teams-");
  return users.filter(userId => Number.isInteger(userId) && userId > 0).map(userId => ({ userId,
    scope: teams ? "teams" : "meeting", scopeId: teams ? String(id).slice(6) : String(id) }));
}
function createManager(base, token, key) {
  // Long polling keeps the existing bearer token in an Authorization header and
  // works through the Zoom development /api proxy without exposing tokens in URLs.
  const connection = new HubConnectionBuilder().withUrl(`${base.replace(/\/+$/, "")}/api/telemetry/hub`, {
    accessTokenFactory: () => token, transport: HttpTransportType.LongPolling,
  }).configureLogging(LogLevel.None).withAutomaticReconnect().build();
  const subscriptions = new Map();
  const listeners = new Map();
  let chain = Promise.resolve(), stopped = false, pageVisible = true;
  const visible = () => !document.hidden && hostVisible && pageVisible;
  const send = id => {
    chain = chain.catch(() => {}).then(async () => {
      if (stopped) return;
      if (connection.state === HubConnectionState.Disconnected) await connection.start();
      const targets = visible() ? subscriptions.get(id) || [] : [];
      if (!stopped && connection.state === HubConnectionState.Connected) {
        await connection.invoke("SetTelemetrySubscriptions", id, targets);
        listeners.get(id)?.(visible() && targets.length > 0 && subscriptions.get(id) === targets);
      }
    }).catch(() => {
      listeners.get(id)?.(false);
      // Authorization/outages fail closed; the server expires abandoned leases.
    });
    return chain;
  };
  const clearPending = () => listeners.forEach(listener => listener(false));
  const refresh = () => {
    if (!visible()) clearPending();
    return Promise.all([...subscriptions.keys()].map(send));
  };
  const hide = () => { pageVisible = false; refresh(); };
  const show = () => { pageVisible = true; refresh(); };
  connection.onreconnected(refresh);
  connection.onreconnecting(clearPending);
  connection.onclose(clearPending);
  connection.on("ReceiveMessage", data => {
    if (data?.type === "Reload") window.location.reload();
    else if (data?.type === "Update") window.alert(data.content);
  });
  const heartbeat = setInterval(refresh, 20000);
  document.addEventListener("visibilitychange", refresh);
  window.addEventListener("telemetryhostvisibility", refresh);
  window.addEventListener("pagehide", hide);
  window.addEventListener("pageshow", show);
  return {
    refresh,
    add(id, targets, listener) { subscriptions.set(id, targets); listeners.set(id, listener); void send(id); },
    remove(id) {
      listeners.delete(id);
      subscriptions.delete(id);
      const release = send(id);
      if (subscriptions.size) return;
      managers.delete(key);
      clearInterval(heartbeat);
      document.removeEventListener("visibilitychange", refresh);
      window.removeEventListener("telemetryhostvisibility", refresh);
      window.removeEventListener("pagehide", hide);
      window.removeEventListener("pageshow", show);
      // Do not wait for a disconnected server before closing a component's socket.
      const stop = () => { if (!stopped) { stopped = true; void connection.stop(); } };
      const timeout = setTimeout(stop, 1000);
      void release.finally(() => { clearTimeout(timeout); stop(); });
    },
  };
}
export function useTelemetryDemand(base, token, targets, enabled = true, keepConnection = false) {
  const serialized = JSON.stringify([...targets].sort((a, b) => a.userId - b.userId));
  const [pending, setPending] = useState(null);
  useEffect(() => {
    if (!enabled || !token || (serialized === "[]" && !keepConnection)) return undefined;
    const key = `${base}\n${token}`;
    let manager = managers.get(key);
    if (!manager) { manager = createManager(base, token, key); managers.set(key, manager); }
    const values = JSON.parse(serialized), ids = [];
    const batches = new Map();
    const lifecycle = { mounted: true };
    const publish = () => {
      if (lifecycle.mounted) setPending({ base, token, serialized, users: [...batches.values()].flatMap(batch => batch.pending) });
    };
    publish();
    // Bound each invocation while supporting larger visible team rosters.
    for (let offset = 0; offset < Math.max(1, values.length); offset += 100) {
      // This is a connection-bound component ID, not a credential.
      const id = (++subscriptionSequence).toString(16).padStart(32, "0");
      const targets = values.slice(offset, offset + 100);
      const batch = { active: false, pending: [], timer: null };
      batches.set(id, batch);
      ids.push(id); manager.add(id, targets, accepted => {
        if (!lifecycle.mounted || batch.active === accepted) return;
        batch.active = accepted;
        clearTimeout(batch.timer);
        batch.pending = accepted ? targets.map(target => target.userId) : [];
        // A successful request starts a bounded wait; heartbeat acknowledgements
        // do not leave an unresponsive desktop showing Loading indefinitely.
        if (accepted) batch.timer = setTimeout(() => { batch.pending = []; publish(); }, 90000);
        publish();
      });
    }
    return () => {
      lifecycle.mounted = false;
      batches.forEach(batch => clearTimeout(batch.timer));
      ids.forEach(id => manager.remove(id));
    };
  }, [base, token, serialized, enabled, keepConnection]);
  return enabled && pending?.base === base && pending?.token === token && pending?.serialized === serialized ? pending.users : [];
}
