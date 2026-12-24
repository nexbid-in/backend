import { CookieOptions, Response } from "express";
import { env } from "../../../infrastructure/config/env";

const IS_PROD = env.NODE_ENV === "production";

const buildCookieOptions = (httpOnly: boolean): CookieOptions => ({
  httpOnly,
  secure: IS_PROD,
  sameSite: "strict",
  ...(env.COOKIE_DOMAIN ? { domain: env.COOKIE_DOMAIN } : {}),
});

/**
 * Sets hardened authentication cookies (`accessToken`, `refreshToken`, and client `has_session`).
 *
 * Enforces `httpOnly: true` (mitigating XSS extraction) and `sameSite: "strict"` (mitigating CSRF),
 * toggling `secure: true` in production environments and optional shared `COOKIE_DOMAIN` across subdomains.
 */
export const setAuthCookies = (res: Response, accessToken: string, refreshToken?: string) => {
  res.cookie("accessToken", accessToken, {
    ...buildCookieOptions(true),
    maxAge: 15 * 60 * 1000,
  });

  if (refreshToken) {
    res.cookie("refreshToken", refreshToken, {
      ...buildCookieOptions(true),
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });
  }

  res.cookie("has_session", "true", {
    ...buildCookieOptions(false),
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
};

/**
 * Clears authentication and session cookies on logout or account termination.
 */
export const clearAuthCookies = (res: Response) => {
  res.clearCookie("accessToken", buildCookieOptions(true));
  res.clearCookie("refreshToken", buildCookieOptions(true));
  res.clearCookie("has_session", buildCookieOptions(false));
};
