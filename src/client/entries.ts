import type { IsoMonth } from "@/core/dates";
import type { Entry, EntryInput, Recurring, RecurringInput } from "@/entry";
import { callApi } from "./session";

export interface Month {
  month: IsoMonth;
  entries: Entry[];
  recurring: Recurring[];
}

/** Without a month: the current one in Jakarta. */
export const fetchMonth = (month?: IsoMonth) =>
  callApi<Month>("GET", month ? `/api/entries?month=${month}` : "/api/entries");
export const addEntries = (items: EntryInput[]) => callApi<{ entries: Entry[] }>("POST", "/api/entries", { items });
export const changeEntry = (id: string, input: EntryInput) =>
  callApi<{ entry: Entry }>("PATCH", `/api/entries/${id}`, input);
export const deleteEntry = (id: string) => callApi<void>("DELETE", `/api/entries/${id}`);

export const addRecurring = (input: RecurringInput) =>
  callApi<{ recurring: Recurring }>("POST", "/api/recurring", input);
/** Counts from this month on. The item may come back with a new id. */
export const changeRecurring = (id: string, input: RecurringInput) =>
  callApi<{ recurring: Recurring }>("PATCH", `/api/recurring/${id}`, input);
export const deleteRecurring = (id: string) => callApi<void>("DELETE", `/api/recurring/${id}`);
