import { Request, Response, NextFunction } from "express";
import { ZodError } from "zod";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";
import { HttpErrorMap } from "../constants/HttpErrorMap";
import { HttpStatus } from "../constants/HttpStatus";
import { logger } from "../../../infrastructure/logging/logger";
import { ApiResponse } from "../utils/ApiResponse";
import { ErrorMessages } from "../constants/ErrorMessages";
import { clearAuthCookies } from "../utils/cookieUtils";

/**
 * Global Express error handling middleware.
 *
 * Normalizes all thrown exceptions into standardized `ApiResponse.error` payloads:
 * - Syntax errors (e.g. malformed JSON bodies) -> 400 Bad Request
 * - Zod validation errors -> 400 Bad Request with field-level issue details
 * - Domain `AppError` -> mapped via `HttpErrorMap` to appropriate HTTP status; clears auth cookies on account block
 * - Uncaught exceptions -> logged via Pino logger and returned as 500 Internal Server Error
 */
export const errorHandler = (
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) => {
  if (err instanceof SyntaxError && "status" in err && err.status === 400 && "body" in err) {
    return ApiResponse.error(
      res,
      HttpStatus.BAD_REQUEST,
      ErrorCodes.INVALID_JSON,
      ErrorMessages.INVALID_JSON
    );
  }

  if (err instanceof ZodError) {
    const details = err.issues.map((issue) => ({
      path: issue.path.join("."),
      message: issue.message,
    }));
    return ApiResponse.error(res, HttpStatus.BAD_REQUEST, ErrorCodes.VALIDATION_FAILED, ErrorMessages.VALIDATION_FAILED, details);
  }

  if (err instanceof AppError) {
    if (err.code === ErrorCodes.ACCOUNT_BLOCKED) {
      clearAuthCookies(res);
    }

    const mapping = HttpErrorMap[err.code];
    const message = err.message && err.message.trim() !== "" ? err.message : mapping.message;
    return ApiResponse.error(res, mapping.status, err.code, message);
  }

  logger.error({ err }, "Unhandled error");

  return ApiResponse.error(res, HttpStatus.INTERNAL_SERVER_ERROR, ErrorCodes.INTERNAL_SERVER_ERROR, ErrorMessages.INTERNAL_SERVER_ERROR);
};

