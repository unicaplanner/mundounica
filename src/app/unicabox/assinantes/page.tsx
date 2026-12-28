import Link from "next/link";
import type { Prisma, UbOrigem, UbStatusAssinante } from "@prisma/client";
import { prisma } from "@/lib/db";
import { ORIGENS, STATUS_ASSINANTE, TAMANHOS, FORMATOS, dataCurta, reais, rotulo } from "@/lib/unicabox/meta";
import { criarAssinante } from "../actions";
import { Enviar, ImportarCsv, campo } from "@/components/unicabox/Botoes";
import { Bloco, COR_ORIGEM, Etiqueta } from "@/components/unicabox/Pecas";

export const dynamic = "force-dynamic";

const COR_STATUS: Record<UbStatusAssinante, string> = {
  ativa: "bg-ok-soft text-ok",
  pausada: "bg-atencao-soft text-atencao",
  cancelada: "bg-accent-soft text-muted",
};

export default async function AssinantesPage({ searchParams }: PageProps<"/unicabox/assinantes">) {
  const sp = await searchParams;
  const status = STATUS_ASSINANTE.find((s) => s.valor === sp.status)?.valor;
  const origem = ORIGENS.find((o) => o.valor === sp.origem)?.valor;
  const filtroStatus: UbStatusAssinante | undefined = sp.status === "todas" ? undefined : (status ?? "ativa");

  const where: Prisma.UbAssinanteWhereInput = {
    ...(filtroStatus ? { status: filtroStatus } : {}),
    ...(origem ? { origem } : {}),
  };
  const [lista, contagem] = await Promise.all([
    prisma.ubAssinante.findMany({
      where,
      orderBy: [{ status: "asc" }, { nome: "asc" }],
      include: { cobrancas: { where: { status: "paga" }, orderBy: { data: "desc" }, take: 1 } },
    }),
    prisma.ubAssinante.groupBy({ by: ["status"], _count: true }),
  ]);

  const link = (s?: string, o?: UbOrigem) => {
    const q = new URLSearchParams();
    if (s) q.set("status", s);
    if (o) q.set("origem", o);
    const t = q.toString();
    return t ? `/unicabox/assinantes?${t}` : "/unicabox/assinantes";
  };
  const chip = (ativo: boolean) =>
    `rounded-full px-3 py-1 text-xs font-semibold ${ativo ? "bg-ink text-background" : "bg-accent-soft text-ink/70 hover:bg-border"}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2">
        {STATUS_ASSINANTE.map((s) => (
          <Link key={s.valor} href={link(s.valor, origem)} className={chip(filtroStatus === s.valor)}>
            {s.rotulo} ({contagem.find((c) => c.status === s.valor)?._count ?? 0})
          </Link>
        ))}
        <Link href={link("todas", origem)} className={chip(!filtroStatus)}>
          Todas
        </Link>
        <span className="mx-1 w-px bg-border" />
        {ORIGENS.map((o) => (
          <Link key={o.valor} href={link(filtroStatus ?? "todas", origem === o.valor ? undefined : o.valor)} className={chip(origem === o.valor)}>
            {o.rotulo}
          </Link>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border border-border bg-card">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="text-left text-xs text-muted">
            <tr className="border-b border-border">
              <th className="px-4 py-2.5 font-semibold">Assinante</th>
              <th className="px-3 py-2.5 font-semibold">Origem</th>
              <th className="px-3 py-2.5 font-semibold">Plano</th>
              <th className="px-3 py-2.5 font-semibold">Tamanho</th>
              <th className="px-3 py-2.5 font-semibold">Último pagamento</th>
              <th className="px-3 py-2.5 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border-soft">
            {lista.map((a) => (
              <tr key={a.id} className="hover:bg-accent-soft/50">
                <td className="px-4 py-2.5">
                  <Link href={`/unicabox/assinantes/${a.id}`} className="font-semibold text-ink hover:underline">
                    {a.nome}
                  </Link>
                  {!a.endereco && <span className="ml-2 text-[11px] text-alerta">sem endereço</span>}
                </td>
                <td className="px-3 py-2.5">
                  <Etiqueta cor={COR_ORIGEM[a.origem]}>{rotulo(ORIGENS, a.origem)}</Etiqueta>
                </td>
                <td className="px-3 py-2.5 text-ink/80">
                  {a.plano ?? "—"} <span className="text-muted">{reais(a.valor)}</span>
                </td>
                <td className="px-3 py-2.5 text-ink/80">{[a.tamanho, a.formato].filter(Boolean).join(" ") || "—"}</td>
                <td className="px-3 py-2.5 text-ink/80">{dataCurta(a.cobrancas[0]?.data)}</td>
                <td className="px-3 py-2.5">
                  <Etiqueta cor={COR_STATUS[a.status]}>{rotulo(STATUS_ASSINANTE, a.status)}</Etiqueta>
                </td>
              </tr>
            ))}
            {lista.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted">
                  Nenhuma assinante aqui. Clique em “Sincronizar agora” na Visão do mês.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Bloco titulo="Nomes e endereços do Shopify">
          <p className="mb-3 text-sm text-muted">
            O Hub não consegue ler nome, e-mail e endereço das clientes do Shopify sozinho (o plano da loja bloqueia). Para atualizar:
            no Shopify, vá em <b>Clientes</b>, abra o segmento <b>Assinantes Unica Box</b>, clique em <b>Exportar</b> (CSV) e envie o arquivo aqui.
          </p>
          <ImportarCsv />
        </Bloco>

        <Bloco titulo="Cadastrar assinante do pix">
          <form action={criarAssinante} className="grid grid-cols-2 gap-2 text-sm">
            <input name="nome" required placeholder="Nome" className={`${campo} col-span-2`} />
            <input name="email" type="email" placeholder="E-mail" className={campo} />
            <input name="telefone" placeholder="WhatsApp" className={campo} />
            <input name="endereco" placeholder="Endereço completo" className={`${campo} col-span-2`} />
            <input name="valor" placeholder="Valor mensal (ex.: 109,90)" className={campo} />
            <input name="desde" type="date" className={campo} aria-label="Assinante desde" />
            <select name="tamanho" className={campo} defaultValue="">
              <option value="">Tamanho</option>
              {TAMANHOS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <select name="formato" className={campo} defaultValue="">
              <option value="">Formato</option>
              {FORMATOS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
            <div className="col-span-2">
              <Enviar>Cadastrar</Enviar>
            </div>
          </form>
        </Bloco>
      </div>
    </div>
  );
}
