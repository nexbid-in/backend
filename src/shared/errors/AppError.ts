import { ErrorCodes } from "./ErrorCodes";

/**
 * Base operational domain exception class for the application.
 *
 * Distinguishes handled business errors (`isOperational: true`) from unexpected system crashes.
 * Carries a strongly typed `ErrorCodes` identifier mapped to user-facing HTTP statuses by presentation middlewares.
 */
export class AppError extends Error {
  public readonly code: ErrorCodes;
  public readonly isOperational: boolean;

  constructor(
    _code: ErrorCodes,
    _message?: string
  ) {
    super(_message);
    this.code = _code;
    this.isOperational = true;

    Object.setPrototypeOf(this, new.target.prototype);
  }
}
