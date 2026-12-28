import Link from "next/link";
import { prisma } from "@/lib/db";
import { custoDaEdicao } from "@/lib/unicabox/consultas";
import { STATUS_EDICAO, dataCurta, mesAtual, mesPorExtenso, mesValido, reais, rotulo } from "@/lib/unicabox/meta";
import { criarEdicao } from "../actions";
import { Enviar, campo } from "@/components/unicabox/Botoes";
import { Bloco, Etiqueta } from "@/components/unicabox/Pecas";

export const dynamic = "force-dynamic";

export default async function EdicoesPage({ searchParams }: PageProps<"/unicabox/edicoes">) {
  const sp = await searchParams;
  const novo = mesValido(sp.novo as string) ? (sp.novo as string) : mesAtual();
  const edicoes = await prisma.ubEdicao.findMany({
    orderBy: { mes: "desc" },
    include: { itens: true, envios: { select: { etapa: true } } },
  });

  return (
    <div className="flex flex-col gap-6">
      <Bloco titulo="Nova edição">
        <form action={criarEdicao} className="flex flex-wrap items-end gap-2 text-sm">
          <label className="flex flex-col gap-1 text-xs text-muted">
            Mês
            <input name="mes" type="month" required defaultValue={novo} className={campo} />
          </label>
          <label className="flex min-w-60 flex-1 flex-col gap-1 text-xs text-muted">
            Tema
            <input name="tema" required placeholder="ex.: box NATAL" className={campo} />
          </label>
          <Enviar>Criar edição</Enviar>
        </form>
      </Bloco>

      <div className="grid gap-3 sm:grid-cols-2">
        {edicoes.map((e) => {
          const caixas = e.envios.length;
          const custo = custoDaEdicao(e.itens, caixas);
          const despachadas = e.envios.filter((x) => x.etapa === "despachada" || x.etapa === "entregue").length;
          return (
            <Link key={e.id} href={`/unicabox/edicoes/${e.id}`} className="rounded-2xl border border-border bg-card p-4 hover:border-accent-ink">
              <p className="text-xs text-muted">{mesPorExtenso(e.mes)}</p>
              <p className="font-serif text-lg font-semibold text-ink">{e.tema}</p>
              <div className="mt-2 flex flex-wrap gap-2">
                <Etiqueta>{rotulo(STATUS_EDICAO, e.status)}</Etiqueta>
                <Etiqueta>{e.itens.length} itens</Etiqueta>
                <Etiqueta>
                  {despachadas}/{caixas} despachadas
                </Etiqueta>
                <Etiqueta>{reais(custo.porCaixa)} por caixa</Etiqueta>
                {e.dataEnvio && <Etiqueta>envio {dataCurta(e.dataEnvio)}</Etiqueta>}
              </div>
            </Link>
          );
        })}
        {edicoes.length === 0 && <p className="text-sm text-muted">Nenhuma edição cadastrada ainda.</p>}
      </div>
    </div>
  );
}
