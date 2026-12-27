// One income or expense that the user wrote down. Shared by the screen and the server.
import type { IsoDate } from "@/core/dates";
import type { Category } from "@/core/quick-entry";

/** Characters in the quick entry field, and so also the longest note. */
export const MAX_ENTRY_TEXT = 300;
/** More than MAX_ENTRY_TEXT can hold ("1;1;1;…"). */
export const MAX_ENTRY_ITEMS = 150;

export interface EntryInput {
  type: "income" | "expense";
  amountIdr: number;
  category: Category;
  note: string;
  date: IsoDate;
}

export interface Entry extends EntryInput {
  id: string;
}
