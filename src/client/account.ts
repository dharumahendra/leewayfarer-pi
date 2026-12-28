import type { Account } from "@/server/accounts";
import { callApi, signOut } from "./session";

export const fetchAccount = () => callApi<Account>("GET", "/api/me");

export async function deleteAccount(): Promise<void> {
  await callApi<void>("DELETE", "/api/me", { confirm: true });
  signOut();
}
