import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

export interface IErrorMessageResolver {
  resolve(code: ErrorCodes): string | undefined;
}
