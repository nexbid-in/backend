/**
 * Logging port for application-layer use cases and domain workflow telemetry.
 */
export interface ILogger {
  info(context: Record<string, unknown>, message: string): void;
  warn(context: Record<string, unknown>, message: string): void;
  error(context: Record<string, unknown>, message: string): void;
}
