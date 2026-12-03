import { Response } from "express";
import { env } from "../../../infrastructure/config/env";

const IS_PROD = env.NODE_ENV === "production";

/**
 * Sets hardened authentication cookies (`accessToken`, `refreshToken`, and client `has_session`).
 *
 * Enforces `httpOnly: true` (mitigating XSS extraction) and `sameSite: "strict"` (mitigating CSRF),
 * toggling `secure: true` in production environments.
 */
export const setAuthCookies = (res: Response, accessToken: string, refreshToken?: string) => {
  res.cookie("accessToken", accessToken, {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "strict",
    maxAge: 15 * 60 * 1000,
  });

  if (refreshToken) {
    res.cookie("refreshToken", refreshToken, {
      httpOnly: true,
      secure: IS_PROD,
      sameSite: "strict",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  res.cookie("has_session", "true", {
    httpOnly: false,
    secure: IS_PROD,
    sameSite: "strict",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

/**
 * Clears authentication and session cookies on logout or account termination.
 */
export const clearAuthCookies = (res: Response) => {
  res.clearCookie("accessToken", {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "strict",
  });
  res.clearCookie("refreshToken", {
    httpOnly: true,
    secure: IS_PROD,
    sameSite: "strict",
  });
  res.clearCookie("has_session", {
    httpOnly: false,
    secure: IS_PROD,
    sameSite: "strict",
  });
};
