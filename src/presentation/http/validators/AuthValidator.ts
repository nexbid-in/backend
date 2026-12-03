import { z } from "zod";
import { RegisterUserDTO, ResendOtpDTO, VerifyEmailDTO } from "../../../application/dto/auth/RegisterDTO";
import { LoginUserDTO } from "../../../application/dto/auth/LoginDTO";
import { ForgotPasswordDTO } from "../../../application/dto/auth/ForgotPasswordDTO";
import { ResetPasswordDTO } from "../../../application/dto/auth/ResetPasswordDTO";
import { RefreshTokenDTO } from "../../../application/dto/auth/RefreshTokenDTO";
import { GetCurrentUserRequestDTO } from "../../../application/dto/auth/GetCurrentUserDTO";
import { GoogleAuthDTO } from "../../../application/interface/use-cases/auth/IGoogleAuthUseCase";

/**
 * Request validation schemas for user authentication, registration, password policies, and OTP sessions.
 */
const emailSchema = z.string().email("Please enter a valid email address");

const passwordSchema = z.string()
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[a-z]/, "Password must contain at least one lowercase letter")
    .regex(/[0-9]/, "Password must contain at least one number")
    .regex(/[^A-Za-z0-9]/, "Password must contain at least one special symbol")
    .min(8, "Password must be at least 8 characters")
    .max(20, "Password must not exceed 20 characters");



export const registerUserSchema: z.ZodType<RegisterUserDTO> = z.object({
    firstName: z.string().regex(/^[a-zA-Z]+$/, "Only letters allowed").min(3, "Min 3 characters").max(20, "Max 20 characters"),
    lastName: z.string().regex(/^[a-zA-Z]+$/, "Only letters allowed").min(1, "Min 1 character").max(20, "Max 20 characters"),
    email: emailSchema,
    password: passwordSchema,
});

export const verifyEmailSchema: z.ZodType<VerifyEmailDTO> = z.object({
    email: emailSchema,
    otp: z.string().length(6, "OTP must be exactly 6 digits").regex(/^\d+$/, "OTP must contain only numbers")
});

export const resendOtpSchema: z.ZodType<ResendOtpDTO> = z.object({
    email: emailSchema,
});

export const forgotPasswordSchema: z.ZodType<ForgotPasswordDTO> = z.object({
    email: emailSchema,
});

export const resetPasswordSchema: z.ZodType<ResetPasswordDTO> = z.object({
    email: emailSchema,
    otp: z.string().length(6, "OTP must be exactly 6 digits").regex(/^\d+$/, "OTP must contain only numbers"),
    password: passwordSchema,
});

export const loginUserSchema: z.ZodType<LoginUserDTO> = z.object({
    email: emailSchema,
    password: passwordSchema,
    portal: z.enum(["USER", "ADMIN"]).optional(),
});

export const refreshTokenSchema: z.ZodType<RefreshTokenDTO> = z.object({
    refreshToken: z.string().min(1, "Refresh token cannot be empty")
});

export const getCurrentUserSchema: z.ZodType<GetCurrentUserRequestDTO> = z.object({
    userId: z.string().uuid("Invalid user ID format").or(z.string().min(1, "User ID is required"))
});

export const googleAuthSchema: z.ZodType<GoogleAuthDTO> = z.object({
  credential: z.string().min(1, "Google credential token is required"),
});
