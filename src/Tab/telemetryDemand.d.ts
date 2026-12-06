export type TelemetryTarget = { userId: number; scope: string; scopeId?: string };
export function useTelemetryDemand(base: string, token: string, targets: TelemetryTarget[], enabled?: boolean, keepConnection?: boolean): number[];
export function setTelemetryHostVisible(visible: boolean): Promise<void>;
export function meetingTargets(users: number[], id: string): TelemetryTarget[];
