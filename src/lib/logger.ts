export interface LogPayload {
  event: string;
  userId?: string;
  duration_ms?: number;
  metadata?: Record<string, unknown>;
  error?: string;
}

export const logger = {
  info(payload: LogPayload): void {
    console.info(
      JSON.stringify({
        level: "info",
        service: "nsc-apex",
        timestamp: new Date().toISOString(),
        ...payload,
      })
    );
  },
  error(payload: LogPayload): void {
    console.error(
      JSON.stringify({
        level: "error",
        service: "nsc-apex",
        timestamp: new Date().toISOString(),
        ...payload,
      })
    );
  },
};
