import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Escritorio } from "@/components/escritorio/Escritorio";
import { montarMesas } from "@/lib/escritorio/agentes";
import { createClient } from "@/lib/supabase/server";
import { carregarTarefas } from "@/lib/tarefas/carregar";

export const metadata: Metadata = { title: "Escritório · Mundo da Unica" };
export const dynamic = "force-dynamic";

// A plaquinha de recesso da sala de producao sai sozinha neste dia.
const VOLTA_DA_PRODUCAO = "2027-01-04";

export default async function EscritorioPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { tarefas, hoje, comErro } = await carregarTarefas();
  const atualizado = new Intl.DateTimeFormat("pt-BR", {
    timeZone: "America/Sao_Paulo",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date());

  return (
    <div className="mx-auto w-full max-w-5xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
      <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">Escritório Unica</h1>
      <p className="mt-1 mb-6 text-sm text-muted">
        Quem tem coisa pra hoje vai pra mesa; quem precisa do seu OK levanta a plaquinha. Toque em alguém pra abrir a ficha. Vem do módulo{" "}
        <Link href="/tarefas" className="underline hover:text-ink">
          Tarefas
        </Link>{" "}
        · atualizado às {atualizado}
      </p>
      {comErro.length > 0 && (
        <p role="alert" className="mb-4 rounded-xl bg-alerta-soft px-4 py-2 text-sm text-alerta">
          Não deu pra carregar: {comErro.join(", ")}. O resto está aqui.
        </p>
      )}
      <Escritorio {...montarMesas(tarefas, hoje)} emRecesso={hoje < VOLTA_DA_PRODUCAO} />
    </div>
  );
}
