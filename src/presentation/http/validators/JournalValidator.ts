import { z } from "zod";
import { JournalMood } from "../../../domain/entities/journal/JournalNote";
import { JournalTagCategory } from "../../../domain/entities/journal/JournalTag";

const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .refine((val) => {
    const [y, m, d] = val.split("-").map(Number);
    const parsed = new Date(Date.UTC(y, m - 1, d));
    return (
      parsed.getUTCFullYear() === y &&
      parsed.getUTCMonth() === m - 1 &&
      parsed.getUTCDate() === d
    );
  }, "Invalid calendar date");

export const journalCalendarQuerySchema = z.object({
  from: dateStringSchema.optional(),
  to: dateStringSchema.optional(),
});

export const journalDayParamsSchema = z.object({
  date: dateStringSchema,
});

export const journalNoteParamsSchema = z.object({
  id: z.string().uuid("Invalid note ID format"),
});

export const createJournalNoteSchema = z.object({
  tradeDate: dateStringSchema,
  title: z
    .string()
    .trim()
    .min(1, "Title is required")
    .max(150, "Title cannot exceed 150 characters"),
  content: z
    .string()
    .trim()
    .min(1, "Content is required")
    .max(5000, "Content cannot exceed 5000 characters"),
  mood: z.nativeEnum(JournalMood).nullable().optional(),
  rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
  tradeIds: z.array(z.string().uuid("Invalid trade ID")).max(50).optional(),
  tagIds: z.array(z.string().uuid("Invalid tag ID")).max(20).optional(),
});

export const updateJournalNoteSchema = z
  .object({
    tradeDate: dateStringSchema.optional(),
    title: z
      .string()
      .trim()
      .min(1, "Title cannot be empty")
      .max(150, "Title cannot exceed 150 characters")
      .optional(),
    content: z
      .string()
      .trim()
      .min(1, "Content cannot be empty")
      .max(5000, "Content cannot exceed 5000 characters")
      .optional(),
    mood: z.nativeEnum(JournalMood).nullable().optional(),
    rating: z.coerce.number().int().min(1).max(5).nullable().optional(),
    tradeIds: z.array(z.string().uuid("Invalid trade ID")).max(50).optional(),
    tagIds: z.array(z.string().uuid("Invalid tag ID")).max(20).optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field must be provided for update",
  });

export const createJournalTagSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Tag name is required")
    .max(40, "Tag name cannot exceed 40 characters"),
  category: z.nativeEnum(JournalTagCategory).default(JournalTagCategory.GENERAL),
  color: z
    .string()
    .trim()
    .regex(/^#[0-9A-Fa-f]{6}$/, "Color must be a valid 6-digit hex code")
    .default("#10B981"),
});

export const journalTagParamsSchema = z.object({
  id: z.string().uuid("Invalid tag ID format"),
});
