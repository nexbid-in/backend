import { z } from "zod";
import dotenv from "dotenv";

dotenv.config();

const envSchema = z.object({
    NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
    PORT: z.string().default("7000").transform(Number),

    CLIENT_URL: z.string().url("CLIENT_URL must be a valid URL"),
    COOKIE_DOMAIN: z
        .string()
        .optional()
        .transform((val) => (val && val.trim() !== "" ? val.trim() : undefined)),

    DATABASE_URL: z.string().url(),

    REDIS_HOST: z.string().default("localhost"),
    REDIS_PORT: z.string().default("6379").transform(Number),
    REDIS_USERNAME: z.string().default("default"),
    REDIS_PASSWORD: z.string().optional(),

    JWT_SECRET: z.string().min(32, "JWT_SECRET must be at least 32 characters"),
    JWT_EXPIRES_IN: z.string().default("15m"),

    JWT_REFRESH_SECRET: z.string().min(32, "JWT_REFRESH_SECRET must be at least 32 characters"),
    JWT_REFRESH_EXPIRES_IN: z.string().default("7d"),

    SMTP_HOST: z.string(),
    SMTP_PORT: z.string().transform(Number),
    SMTP_USER: z.string().email(),
    SMTP_PASS: z.string(),
    SMTP_FROM: z.string(),

    GOOGLE_CLIENT_ID: z.string().min(1, "GOOGLE_CLIENT_ID is required"),

    CLOUDINARY_CLOUD_NAME: z.string().min(1, "CLOUDINARY_CLOUD_NAME is required"),
    CLOUDINARY_API_KEY: z.string().min(1, "CLOUDINARY_API_KEY is required"),
    CLOUDINARY_API_SECRET: z.string().min(1, "CLOUDINARY_API_SECRET is required"),
    CLOUDINARY_BASE_URL: z.string().url("CLOUDINARY_BASE_URL must be a valid URL").default("https://res.cloudinary.com"),

    VIRTUAL_CURRENCY_RATE: z.string().default("10").transform(Number),
    SIGNUP_BONUS_AMOUNT: z.string().default("10000").transform(Number),

    RAZORPAY_KEY_ID: z.string().min(1, "RAZORPAY_KEY_ID is required"),
    RAZORPAY_KEY_SECRET: z.string().min(1, "RAZORPAY_KEY_SECRET is required"),

    ENFORCE_MARKET_HOURS: z
        .string()
        .default("false")
        .transform((val) => val === "true"),

    MARKET_DATA_PROVIDER: z.enum(["mock", "fyers"]).default("mock"),
    FYERS_APP_ID: z.string().optional(),
    FYERS_SECRET_KEY: z.string().optional(),
    FYERS_ACCESS_TOKEN: z.string().optional(),
    FYERS_USER_ID: z.string().optional(),
    FYERS_PIN: z.string().optional(),
    FYERS_TOTP_KEY: z.string().optional(),
    FYERS_REDIRECT_URI: z.string().default("https://trade.fyers.in/api-login/redirect-uri/index.html"),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
    console.error("❌ Invalid environment variables:", parsedEnv.error.format());
    process.exit(1);
}

export const env = parsedEnv.data;
