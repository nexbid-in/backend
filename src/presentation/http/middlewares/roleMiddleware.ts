import { Request, Response, NextFunction } from "express";
import { AppError } from "../../../shared/errors/AppError";
import { ErrorCodes } from "../../../shared/errors/ErrorCodes";

/**
 * Role-Based Access Control (RBAC) middleware guard.
 *
 * Enforces that `req.user.role` matches at least one of the specified roles;
 * throws `AppError(ErrorCodes.FORBIDDEN)` if unauthenticated or unauthorized.
 */
export const requireRole = (allowedRoles: string[]) => {
  return (req: Request, _res: Response, next: NextFunction) => {
    const user = req.user; 

    if (!user || !allowedRoles.includes(user.role)) {
      throw new AppError(ErrorCodes.FORBIDDEN);
    }

    next();
  };
};
