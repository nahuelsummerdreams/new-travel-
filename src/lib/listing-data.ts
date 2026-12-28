import "server-only";
import { todayInArgentina } from "@/lib/format";
import { buildRows, type Source } from "@/lib/listing";
import { createClient } from "@/lib/supabase/server";

export async function loadListing(tripId: string, withMoney: boolean) {
  const supabase = await createClient();
  const [trip, people, rooms, assignments, balances] = await Promise.all([
    supabase.from("trips").select("id, organization_id, name, hotel, departure_date, return_date").eq("id", tripId).maybeSingle(),
    supabase.from("reservation_passengers")
      .select("passengers(id, last_name, first_name, dni, birth_date, phone, passenger_documents(doc_type, status, expires_on, created_at)), reservations!inner(id, status, holder_passenger_id, trip_id)")
      .eq("reservations.trip_id", tripId).neq("reservations.status", "cancelled").returns<Source[]>(),
    supabase.from("rooms").select("id, room_number").eq("trip_id", tripId),
    supabase.from("room_assignments").select("room_id, passenger_id").eq("trip_id", tripId),
    withMoney ? supabase.from("reservation_balances").select("reservation_id, total_price, paid, balance, currency").eq("trip_id", tripId) : null,
  ]);
  if (trip.error || people.error || rooms.error || assignments.error || balances?.error) throw new Error("No se pudo armar el listado.");
  if (!trip.data) return null;
  const numbers = new Map(rooms.data.map((r) => [r.id, r.room_number as string]));
  const roomByPassenger = new Map(assignments.data.map((a) => [a.passenger_id as string, numbers.get(a.room_id)!]));
  const money = balances ? new Map(balances.data.map((b) => [b.reservation_id as string, b])) : undefined;
  return { trip: trip.data, rows: buildRows(people.data, trip.data.hotel, roomByPassenger, todayInArgentina(), money) };
}
