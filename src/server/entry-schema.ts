import { z } from "zod";
import { jakartaDate } from "@/core/dates";
import { CATEGORIES, MAX_ENTRY_IDR } from "@/core/quick-entry";
import { MAX_ENTRY_ITEMS, MAX_ENTRY_TEXT, type EntryInput, type RecurringInput } from "@/entry";

export const recurringSchema = z.object({
  type: z.enum(["income", "expense"]),
  amountIdr: z.int().min(1).max(MAX_ENTRY_IDR),
  category: z.enum(CATEGORIES),
  note: z.string().trim().max(MAX_ENTRY_TEXT),
}) satisfies z.ZodType<RecurringInput>;

export const entrySchema = recurringSchema.extend({
  date: z.iso.date().refine((date) => date <= jakartaDate(new Date())),
}) satisfies z.ZodType<EntryInput>;

export const entryListSchema = z.object({ items: z.array(entrySchema).min(1).max(MAX_ENTRY_ITEMS) });
export const monthSchema = z.string().regex(/^20\d{2}-(0[1-9]|1[0-2])$/);
