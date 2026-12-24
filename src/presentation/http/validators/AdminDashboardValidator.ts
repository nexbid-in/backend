import { z } from "zod";

/**
 * Request validation schema for the Admin Executive Dashboard overview endpoint.
 */
export const getAdminDashboardSchema = z.object({
  range: z.enum(["7d", "30d", "12m"]).default("30d"),
});
