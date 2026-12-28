import { redirect } from "next/navigation";

// La web pública llega en la Fase 5; hasta entonces la raíz lleva al sistema interno.
export default function Home() {
  redirect("/panel");
}
