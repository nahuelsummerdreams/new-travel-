"use client";

import Link from "next/link";
import { useActionState, useRef } from "react";
import { useFormStatus } from "react-dom";

export type FormState = { error?: string; ok?: string; link?: { href: string; label: string } } | null;

export function SubmitButton({ children, className = "btn", pendingLabel = "Guardando…" }: { children: React.ReactNode; className?: string; pendingLabel?: string }) {
  const { pending } = useFormStatus();
  return <button className={className} disabled={pending}>{pending ? pendingLabel : children}</button>;
}

export function ActionForm({ action, children, className }: {
  action: (state: FormState, data: FormData) => Promise<FormState>;
  children: React.ReactNode;
  className?: string;
}) {
  // React 19 vacía el formulario al terminar la acción: si hubo error, se conserva lo escrito.
  const failed = useRef(false);
  const [state, formAction] = useActionState(async (prev: FormState, data: FormData) => {
    const result = await action(prev, data);
    failed.current = !!result?.error;
    return result;
  }, null);
  return (
    <form action={formAction} onReset={(e) => failed.current && e.preventDefault()} className={className}>
      {children}
      {state?.error && <p role="alert" className="col-span-full rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}{state.link && <> <Link className="font-semibold underline" href={state.link.href}>{state.link.label}</Link></>}</p>}
      {state?.ok && <p role="status" className="col-span-full rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{state.ok}</p>}
    </form>
  );
}
