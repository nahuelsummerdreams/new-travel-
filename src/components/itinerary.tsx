import { deleteActivity, saveActivity } from "@/app/panel/salidas/itinerary-actions";
import { Area, Field } from "@/components/fields";
import { ActionForm, SubmitButton } from "@/components/form";
import { formatDate } from "@/lib/format";

export type Activity = {
  id: string; activity_date: string; activity_time: string | null; title: string;
  location: string | null; description: string | null; notes: string | null;
};

function ActivityForm({ trip, value: a }: { trip: { id: string; departure_date: string; return_date: string }; value?: Activity }) {
  return (
    <ActionForm action={saveActivity} className="mt-3 grid gap-3 sm:grid-cols-2">
      <input type="hidden" name="trip_id" value={trip.id} />
      {a && <input type="hidden" name="id" value={a.id} />}
      <Field unique name="activity_date" label="Fecha" type="date" value={a?.activity_date ?? trip.departure_date} min={trip.departure_date} max={trip.return_date} required />
      <Field unique name="activity_time" label="Horario" type="time" value={a?.activity_time?.slice(0, 5)} />
      <Field unique name="title" label="Actividad" value={a?.title} required />
      <Field unique name="location" label="Ubicación" value={a?.location} />
      <Area name="description" label="Descripción" value={a?.description} rows={2} />
      <Area name="notes" label="Notas del equipo" value={a?.notes} rows={1} />
      <div className="col-span-full"><SubmitButton className={a ? "btn-ghost" : "btn"}>{a ? "Guardar actividad" : "Agregar actividad"}</SubmitButton></div>
    </ActionForm>
  );
}

export function Itinerary({ trip, items, isAdmin }: {
  trip: { id: string; departure_date: string; return_date: string }; items: Activity[]; isAdmin: boolean;
}) {
  return (
    <section className="card" aria-label="Cronograma">
      <h2 className="font-semibold">Cronograma</h2>
      {items.length === 0 ? <p className="mt-2 text-sm text-slate-500">Todavía no hay actividades.</p> : (
        <ol className="mt-3 space-y-4 border-l-2 border-brand-100 pl-4">
          {items.map((a) => {
            const outside = a.activity_date < trip.departure_date || a.activity_date > trip.return_date;
            return (
              <li key={a.id} className="text-sm">
                <p className="text-xs font-semibold tracking-wider text-accent-ink uppercase">{formatDate(a.activity_date)}{a.activity_time ? ` · ${a.activity_time.slice(0, 5)}` : ""}</p>
                <p className="font-medium">{a.title}{a.location ? <span className="font-normal text-slate-500"> — {a.location}</span> : null}</p>
                {a.description && <p className="whitespace-pre-line text-slate-600">{a.description}</p>}
                {a.notes && <p className="text-slate-500 italic">{a.notes}</p>}
                {outside && <p className="text-xs font-semibold text-red-700">Quedó fuera de las fechas del viaje.</p>}
                {isAdmin && (
                  <details className="mt-1">
                    <summary className="cursor-pointer text-xs text-brand-600">Editar</summary>
                    <ActivityForm trip={trip} value={a} />
                    <ActionForm action={deleteActivity} className="mt-2"><input type="hidden" name="id" value={a.id} />
                      <SubmitButton className="btn-ghost !text-red-700">Quitar actividad</SubmitButton></ActionForm>
                  </details>
                )}
              </li>
            );
          })}
        </ol>
      )}
      {isAdmin && (
        <details className="mt-4" data-add>
          <summary className="btn-ghost cursor-pointer list-none">Agregar actividad</summary>
          <ActivityForm trip={trip} />
        </details>
      )}
    </section>
  );
}
