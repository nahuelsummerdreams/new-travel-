import { ActionForm, SubmitButton, type FormState } from "@/components/form";

export function DeleteForm({ id, label, action }: { id: string; label: string; action: (s: FormState, d: FormData) => Promise<FormState> }) {
  return (
    <ActionForm action={action} className="flex flex-wrap items-center gap-3 border-t border-slate-200 pt-4">
      <input type="hidden" name="id" value={id} />
      <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" name="confirm" /> Confirmo que no se puede deshacer</label>
      <SubmitButton className="btn-ghost !text-red-700">{label}</SubmitButton>
    </ActionForm>
  );
}
