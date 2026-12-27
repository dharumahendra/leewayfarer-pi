import type { SavingInput, Trip, TripDetail, TripInput, TripSummary } from "@/trip";
import { callApi } from "./session";

export const saveTrip = (input: TripInput) => callApi<{ trip: Trip }>("POST", "/api/trips", input);
export const fetchTrips = () => callApi<{ trips: TripSummary[] }>("GET", "/api/trips");
export const fetchTrip = (id: string) => callApi<TripDetail>("GET", `/api/trips/${encodeURIComponent(id)}`);
export const changeTrip = (id: string, input: TripInput) => callApi<TripDetail>("PATCH", `/api/trips/${id}`, input);
export const deleteTrip = (id: string) => callApi<void>("DELETE", `/api/trips/${id}`);
export const refreshTripRate = (id: string) => callApi<TripDetail>("POST", `/api/trips/${id}/refresh-rate`);
export const addSaving = (tripId: string, input: SavingInput) =>
  callApi<TripDetail>("POST", `/api/trips/${tripId}/savings`, input);
export const changeSaving = (id: string, input: SavingInput) => callApi<TripDetail>("PATCH", `/api/savings/${id}`, input);
export const deleteSaving = (id: string) => callApi<TripDetail>("DELETE", `/api/savings/${id}`);
