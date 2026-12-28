/** Las reglas de negocio de la base usan RAISE EXCEPTION (P0001) con mensajes pensados para el usuario. */
export function dbMessage(error: { code?: string; message: string }, fallback: string) {
  if (error.code === "P0001") return error.message;
  if (error.code === "23503") return "No se puede eliminar: tiene información asociada. Archivalo o cancelalo.";
  return fallback;
}
