import type { Entry, EntryInput } from "@/entry";
import { callApi } from "./session";

/** The current month in Jakarta. */
export const fetchEntries = () => callApi<{ month: string; entries: Entry[] }>("GET", "/api/entries");
export const addEntries = (items: EntryInput[]) => callApi<{ entries: Entry[] }>("POST", "/api/entries", { items });
export const changeEntry = (id: string, input: EntryInput) =>
  callApi<{ entry: Entry }>("PATCH", `/api/entries/${id}`, input);
export const deleteEntry = (id: string) => callApi<void>("DELETE", `/api/entries/${id}`);
