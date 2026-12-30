import type { Metadata } from "next";
import Link from "next/link";
import { AlertList, Kpi, WeekChart } from "@/components/dashboard";
import { Greeting } from "@/components/greeting";
import { MonthSchedule } from "@/components/month-schedule";
import { GrowthChart } from "@/components/growth-chart";
import { actionLabel, tableLabel } from "@/lib/audit";
import { requireProfile } from "@/lib/auth";
import { effectiveTripStatus, type TripStatus } from "@/lib/catalog";
import { addDays, isIsoDate, label, shift } from "@/lib/calendar";
import { change, lastSevenDays } from "@/lib/dashboard";
import { formatDate, formatDateTime, formatMoney, todayInArgentina, type Currency } from "@/lib/format";
import type { Month } from "@/lib/growth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Dashboard" };

type Stats = {
  passengers: number; active_trips: number; reservations: number; confirmed_passengers: number;
  money: { currency: Currency; sold: string; collected: string; pending: string }[] | null;
};
type Cash = { currency: Currency; inflow: string; outflow: string }[];
type Activity = { id: string; action: keyof typeof actionLabel; table_name: string; user_id: string | null; created_at: string };
type Alert = { kind: string; title: string; detail: string; href: string };
type Trip = { id: string; name: string; departure_date: string; return_date: string; capacity: number; status: TripStatus; packages: { destinations: { name: string } } };

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ mes?: string }> }) {
  const profile = await requireProfile();
  const isAdmin = profile.role === "admin";
  const supabase = await createClient();
  const today = todayInArgentina();
  const monthStart = `${today.slice(0, 7)}-01`;
  const prevStart = shift("mes", monthStart, -1);
  const versus = label("mes", prevStart).split(" ")[0];
  const weekStart = addDays(today, -6);
  // El cronograma se puede mover de mes; los indicadores siguen siendo los del mes en curso.
  const { mes } = await searchParams;
  const shown = mes && isIsoDate(`${mes}-01`) ? `${mes}-01` : monthStart;
  const shownEnd = addDays(shift("mes", shown, 1), -1);

  const follow = await supabase.from("leads").select("name, interest").eq("status", "open").lte("follow_up_on", today).order("follow_up_on").limit(20);
  if (follow.error) throw new Error("No se pudo cargar el dashboard.");
  const [stats, trips, alerts, late, week, itinerary, activity, team, growth, cashNow, cashPrev] = await Promise.all([
    supabase.rpc("dashboard_stats"),
    // Incluye los grupos que están viajando: se filtra por regreso.
    supabase.from("trips").select("id, name, departure_date, return_date, capacity, status, packages!inner(destinations(name))")
      .lte("departure_date", shownEnd).gte("return_date", shown).neq("status", "cancelled").order("departure_date").limit(200).returns<Trip[]>(),
    supabase.rpc("alerts"),
    supabase.from("installment_status").select("reservation_id, reservation_number, due_date").eq("paid", false).lt("due_date", today).neq("reservation_status", "cancelled").limit(50),
    isAdmin ? supabase.from("payments").select("paid_on, amount").eq("currency", "ARS").is("voided_at", null).gte("paid_on", weekStart).limit(1000)
      : supabase.from("reservations").select("reserved_at").gte("reserved_at", `${weekStart}T00:00:00-03:00`).limit(1000),
    supabase.from("trip_itinerary").select("id, activity_date, activity_time, title, trips!inner(id, name, status)")
      .gte("activity_date", today).neq("trips.status", "cancelled").order("activity_date").order("activity_time", { nullsFirst: true }).limit(6)
      .returns<{ id: string; activity_date: string; activity_time: string | null; title: string; trips: { id: string; name: string } }[]>(),
    isAdmin ? supabase.from("users_activity").select("id, action, table_name, user_id, created_at").order("created_at", { ascending: false }).limit(6) : null,
    isAdmin ? supabase.from("profiles").select("id, full_name") : null,
    isAdmin ? supabase.rpc("growth_series") : null,
    isAdmin ? supabase.rpc("cash_totals", { p_from: monthStart, p_to: today }) : null,
    isAdmin ? supabase.rpc("cash_totals", { p_from: prevStart, p_to: addDays(monthStart, -1) }) : null,
  ]);
  if (stats.error || trips.error || alerts.error || late.error || week.error || itinerary.error || activity?.error || team?.error || growth?.error || cashNow?.error || cashPrev?.error) {
    throw new Error("No se pudo cargar el dashboard.");
  }

  const s = stats.data as Stats;
  const list = (trips.data ?? []).map((t) => ({ ...t, status: effectiveTripStatus(t, today) }));
  // Para recepción: salidas del mes a la vista que todavía no terminaron.
  const upcoming = list.filter((t) => t.return_date >= today);
  const seats = list.length ? await supabase.from("trip_occupancy").select("trip_id, occupied").in("trip_id", list.map((t) => t.id)) : null;
  if (seats?.error) throw new Error("No se pudieron leer los cupos.");
  const occupied = new Map(seats?.data?.map((o) => [o.trip_id, o.occupied]));
  const names = new Map(team?.data?.map((p) => [p.id, p.full_name]));
  const allAlerts: Alert[] = [
    ...follow.data.map((l) => ({ kind: "seguimiento", title: `Escribirle a ${l.name}`, detail: (l.interest as string | null) ?? "Interesado sin viaje anotado", href: "/panel/interesados" })),
    ...(late.data ?? []).map((c) => ({ kind: "cuota", title: `Cuota vencida: reserva N.º ${c.reservation_number}`, detail: `Venció ${formatDate(c.due_date)}`, href: `/panel/reservas/${c.reservation_id}` })),
    ...(alerts.data as Alert[]),
  ];

  const rows = (week.data ?? []) as { paid_on?: string; amount?: number; reserved_at?: string }[];
  const days = lastSevenDays(today, rows.map((r) => (isAdmin
    ? { date: r.paid_on!, value: Number(r.amount) }
    : { date: todayInArgentina(new Date(r.reserved_at!)), value: 1 })));

  let kpis: React.ReactNode;
  if (isAdmin) {
    const months = growth!.data as Month[];
    const now = months.at(-1)!, before = months.at(-2)!;
    const cash = (d: unknown, key: "inflow" | "outflow") => Number((d as Cash).find((c) => c.currency === "ARS")?.[key] ?? 0);
    const out = cash(cashNow!.data, "outflow"), outPrev = cash(cashPrev!.data, "outflow");
    const net = cash(cashNow!.data, "inflow") - out, netPrev = cash(cashPrev!.data, "inflow") - outPrev;
    kpis = (
      <>
        <Kpi label="Ventas del mes" value={formatMoney(now.sales_ars, "ARS")} delta={change(Number(now.sales_ars), Number(before.sales_ars))} versus={versus} href="/panel/reportes" />
        <Kpi label="Gastos del mes" value={formatMoney(out, "ARS")} delta={change(out, outPrev)} versus={versus} goodWhenDown href="/panel/caja" />
        <Kpi label="Resultado de caja" value={formatMoney(net, "ARS")} delta={change(net, netPrev)} versus={versus} href="/panel/caja" />
        <Kpi label="Reservas del mes" value={String(now.reservations)} delta={change(Number(now.reservations), Number(before.reservations))} versus={versus} href="/panel/reservas" />
      </>
    );
  } else {
    kpis = (
      <>
        <Kpi label="Pasajeros" value={String(s.passengers)} href="/panel/pasajeros" />
        <Kpi label="Reservas" value={String(s.reservations)} href="/panel/reservas" />
        <Kpi label="Salidas a la vista" value={String(upcoming.length)} href="/panel/salidas" />
        <Kpi label="Alertas" value={String(allAlerts.length)} href="/panel/alertas" />
      </>
    );
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Greeting name={profile.full_name.split(" ")[0]} initial={new Date().toISOString()} />
          <p className="text-sm text-slate-500">{isAdmin ? "Visión general" : `Tu operación de hoy, ${profile.full_name.split(" ")[0]}`} · {label("mes", today)}</p>
        </div>
        <div className="flex gap-2">
          <Link data-tour="nuevo" className="btn-ghost max-sm:hidden" href="/panel/pasajeros/nuevo">Nuevo pasajero</Link>
          <Link className="btn max-sm:hidden" href="/panel/reservas/nueva">Nueva reserva</Link>
        </div>
      </header>

      <section data-tour="indicadores" aria-label="Indicadores" className="grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-4">{kpis}</section>

      <div data-tour="cronograma" className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold">Cronograma de {label("mes", shown)}</h2>
          <nav aria-label="Mes del cronograma" className="flex items-center gap-1">
            <Link className="btn-ghost" href={`/panel?mes=${shift("mes", shown, -1).slice(0, 7)}`} scroll={false} aria-label="Mes anterior">←</Link>
            <Link className="btn-ghost" href={`/panel?mes=${shift("mes", shown, 1).slice(0, 7)}`} scroll={false} aria-label="Mes siguiente">→</Link>
            <Link className="ml-2 text-sm font-semibold text-brand-600 hover:underline" href={`/panel/cronograma?mes=${shown.slice(0, 7)}`}>Ver completo</Link>
          </nav>
        </div>
        <MonthSchedule start={shown} end={shownEnd} today={today} isAdmin={isAdmin}
          trips={list.map((t) => ({ ...t, label: t.packages.destinations.name, occupied: occupied.get(t.id) ?? 0 }))} />
      </div>

      {growth && <div data-tour="crecimiento"><GrowthChart series={growth.data as Month[]} /></div>}

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <WeekChart title={isAdmin ? "Cobros de los últimos 7 días" : "Reservas de los últimos 7 días"} days={days}
          format={(v) => (isAdmin ? formatMoney(v, "ARS") : `${v} reserva${v === 1 ? "" : "s"}`)} />
        <AlertList items={allAlerts} />
      </div>


      {!!itinerary.data?.length && (
        <section className="card" aria-label="Próximas actividades">
          <h2 className="font-semibold">Próximas actividades del cronograma</h2>
          <ul className="mt-2 divide-y divide-slate-100 text-sm">
            {itinerary.data.map((a) => (
              <li key={a.id} className="flex flex-wrap justify-between gap-2 py-2">
                <span><strong>{a.title}</strong> · <Link className="text-brand-600 hover:underline" href={`/panel/salidas/${a.trips.id}`}>{a.trips.name}</Link></span>
                <span className="text-slate-500">{formatDate(a.activity_date)}{a.activity_time ? ` · ${a.activity_time.slice(0, 5)}` : ""}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isAdmin && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="card" aria-label="Acumulado">
            <h2 className="font-semibold">Acumulado</h2>
            <dl className="mt-3 space-y-2 text-sm">
              {[["Pasajeros registrados", s.passengers], ["Viajes activos", s.active_trips], ["Reservas", s.reservations], ["Pasajeros confirmados", s.confirmed_passengers]].map(([k, v]) => (
                <div key={k} className="flex justify-between"><dt className="text-slate-500">{k}</dt><dd className="font-semibold tabular-nums">{v}</dd></div>
              ))}
              {s.money?.map((m) => ([["Vendido", m.sold], ["Cobrado", m.collected], ["Pendiente de cobro", m.pending]] as const).map(([k, v]) => (
                <div key={k + m.currency} className="flex justify-between"><dt className="text-slate-500">{k} ({m.currency})</dt><dd className="font-semibold tabular-nums">{formatMoney(v, m.currency)}</dd></div>
              )))}
            </dl>
          </section>
          <section className="card">
            <h2 className="font-semibold">Actividad reciente</h2>
            {!activity?.data?.length ? <p className="mt-2 text-sm text-slate-500">Sin movimientos todavía.</p> : (
              <ul className="mt-2 divide-y divide-slate-100 text-sm">
                {(activity.data as Activity[]).map((a) => (
                  <li key={a.id} className="flex justify-between gap-3 py-2">
                    <span>{actionLabel[a.action]} de {tableLabel[a.table_name]?.toLowerCase() ?? a.table_name}<span className="block text-slate-500">{(a.user_id && names.get(a.user_id)) || "Sistema"}</span></span>
                    <time className="shrink-0 text-slate-500" dateTime={a.created_at}>{formatDateTime(a.created_at)}</time>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </div>
  );
}
