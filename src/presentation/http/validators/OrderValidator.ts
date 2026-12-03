import { z } from "zod";
import { OrderSide, OrderType, ProductType, OrderStatus } from "../../../domain/entities/trading/Order";

/**
 * Request validation schemas for trading orders, portfolio positions, and tradebook queries.
 */
export const placeOrderSchema = z
  .object({
    symbol: z.string().trim().min(1, "Stock symbol is required"),
    side: z.nativeEnum(OrderSide, { message: "Side must be BUY or SELL" }),
    orderType: z.nativeEnum(OrderType, { message: "Invalid order type" }),
    productType: z.nativeEnum(ProductType, { message: "Product must be CNC or MIS" }),
    quantity: z.coerce.number().int().positive("Quantity must be a positive integer"),
    price: z.coerce.number().positive("Price must be greater than zero").optional().nullable(),
    triggerPrice: z.coerce.number().positive("Trigger price must be greater than zero").optional().nullable(),
    isAmo: z.boolean().optional().default(false),
  })
  .refine(
    (data) => {
      if (data.orderType === OrderType.LIMIT) {
        return typeof data.price === "number" && data.price > 0;
      }
      return true;
    },
    { message: "Limit orders require a valid price greater than 0", path: ["price"] }
  );

export const getOrdersQuerySchema = z.object({
  status: z.nativeEnum(OrderStatus).optional(),
  scope: z.enum(["TODAY", "ALL"]).default("TODAY"),
});

export const cancelOrderParamsSchema = z.object({
  id: z.string().trim().min(1, "Invalid order ID format"),
});

export const getPositionsQuerySchema = z.object({
  filter: z.enum(["OPEN", "ALL", "CLOSED"]).default("ALL"),
});

export const squareOffParamsSchema = z.object({
  id: z.string().uuid("Invalid position ID format"),
});

export const getPnlQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  symbol: z.string().trim().min(1).optional(),
  pnlType: z.enum(["COMBINED", "REALIZED", "UNREALIZED"]).default("COMBINED"),
  segment: z
    .enum(["ALL", "CNC", "MIS", "COMBINED", "DELIVERY", "INTRADAY"])
    .default("ALL")
    .transform((val) => {
      const upper = val.toUpperCase();
      if (upper === "COMBINED") return "ALL";
      if (upper === "DELIVERY") return "CNC";
      if (upper === "INTRADAY") return "MIS";
      return upper as "ALL" | "CNC" | "MIS";
    }),
});

export const getTradebookQuerySchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  symbol: z.string().trim().min(1).optional(),
  segment: z
    .enum(["ALL", "CNC", "MIS", "COMBINED", "DELIVERY", "INTRADAY"])
    .default("ALL")
    .transform((val) => {
      const upper = val.toUpperCase();
      if (upper === "COMBINED") return "ALL";
      if (upper === "DELIVERY") return "CNC";
      if (upper === "INTRADAY") return "MIS";
      return upper as "ALL" | "CNC" | "MIS";
    }),
  side: z.enum(["ALL", "BUY", "SELL"]).default("ALL"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});
