import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

/**
 * Port for resolving human-readable error descriptions for domain ErrorCodes
 * when persisting rejected orders or system audit events.
 */
export interface IErrorMessageResolver {
  resolve(code: ErrorCodes): string | undefined;
}
