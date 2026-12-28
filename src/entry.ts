// Income and expenses that the user wrote down. Shared by the screen and the server.
import type { IsoDate } from "@/core/dates";
import type { Category } from "@/core/quick-entry";

/** Characters in the quick entry field, and so also the longest note. */
export const MAX_ENTRY_TEXT = 300;
/** More than MAX_ENTRY_TEXT can hold ("1;1;1;…"). */
export const MAX_ENTRY_ITEMS = 150;

/** Counts every month without being written down again, such as a salary or rent. */
export interface RecurringInput {
  type: "income" | "expense";
  amountIdr: number;
  category: Category;
  note: string;
}

export interface Recurring extends RecurringInput {
  id: string;
}

export interface EntryInput extends RecurringInput {
  date: IsoDate;
}

export interface Entry extends EntryInput {
  id: string;
}
