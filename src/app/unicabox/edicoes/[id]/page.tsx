import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import { COR_SITUACAO, ROTULO_SITUACAO, custoDaEdicao, receitaDoMes, situacaoNoMes } from "@/lib/unicabox/consultas";
import { ETAPAS_ENVIO, ETAPAS_ITEM, ORIGENS, STATUS_EDICAO, TIPOS_ITEM, dataCurta, mesPorExtenso, reais, rotulo } from "@/lib/unicabox/meta";
import {
  adicionarEnvio,
  adicionarItem,
  excluirEdicao,
  excluirEnvio,
  excluirItem,
  gerarEnvios,
  salvarEdicao,
  salvarEnvio,
  salvarItem,
} from "../../actions";
import { Enviar, Excluir, campo } from "@/components/unicabox/Botoes";
import { Bloco, Etiqueta, Numero } from "@/components/unicabox/Pecas";

export const dynamic = "force-dynamic";

const dia = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : "");
const valorBr = (v: unknown) => (v === null || v === undefined ? "" : Number(v).toFixed(2).replace(".", ","));

export default async function EdicaoPage({ params }: PageProps<"/unicabox/edicoes/[id]">) {
  const { id } = await params;
  const edicao = await prisma.ubEdicao.findUnique({
    where: { id },
    include: {
      itens: { orderBy: { posicao: "asc" } },
      envios: {
        include: {
          assinante: {
            include: { cobrancas: { select: { mes: true, box: true, status: true, data: true, origem: true, pedido: true }, orderBy: { data: "asc" } } },
          },
        },
        orderBy: { assinante: { nome: "asc" } },
      },
    },
  });
  if (!edicao) notFound();

  const [receita, foraDaLista] = await Promise.all([
    receitaDoMes(edicao.mes),
    prisma.ubAssinante.findMany({
      where: { envios: { none: { edicaoId: id } }, status: { not: "cancelada" } },
      select: { id: true, nome: true },
      orderBy: { nome: "asc" },
    }),
  ]);
  const caixas = edicao.envios.length;
  const custo = custoDaEdicao(edicao.itens, caixas);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/unicabox/edicoes" className="text-xs font-semibold text-muted hover:underline">
          ← Edições
        </Link>
        <h2 className="ml-2 font-serif text-2xl font-semibold text-ink">{edicao.tema}</h2>
        <Etiqueta>{mesPorExtenso(edicao.mes)}</Etiqueta>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero rotulo="Caixas na lista" valor={caixas} detalhe={`${edicao.envios.filter((e) => e.etapa === "despachada" || e.etapa === "entregue").length} despachadas · ${edicao.envios.filter((e) => e.notaFiscal).length} com nota fiscal`} />
        <Numero rotulo="Custo por caixa" valor={reais(custo.porCaixa)} detalhe={custo.semCusto ? `${custo.semCusto} item(ns) sem custo` : "soma dos itens"} />
        <Numero rotulo="Custo total" valor={reais(custo.total)} detalhe={`receita do mês ${reais(receita)}`} />
        <Numero rotulo="Margem" valor={reais(receita - custo.total)} detalhe="sem frete e taxas" />
      </div>

      <Bloco titulo="Dados da edição">
        <form action={salvarEdicao.bind(null, edicao.id)} className="grid gap-3 text-xs text-muted sm:grid-cols-2">
          <label className="flex flex-col gap-1">
            Tema
            <input name="tema" defaultValue={edicao.tema} className={campo} />
          </label>
          <label className="flex flex-col gap-1">
            Status
            <select name="status" defaultValue={edicao.status} className={campo}>
              {STATUS_EDICAO.map((s) => (
                <option key={s.valor} value={s.valor}>
                  {s.rotulo}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            Envio previsto
            <input name="dataEnvio" type="date" defaultValue={dia(edicao.dataEnvio)} className={campo} />
          </label>
          <label className="flex flex-col gap-1">
            Link do guia (PDF)
            <input name="guiaUrl" type="url" defaultValue={edicao.guiaUrl ?? ""} placeholder="https://drive…" className={campo} />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            Descrição / curadoria
            <textarea name="descricao" rows={2} defaultValue={edicao.descricao ?? ""} className={campo} />
          </label>
          <label className="flex flex-col gap-1 sm:col-span-2">
            Observações
            <textarea name="observacoes" rows={2} defaultValue={edicao.observacoes ?? ""} className={campo} />
          </label>
          <div className="flex items-center justify-between sm:col-span-2">
            {edicao.guiaUrl ? (
              <a href={edicao.guiaUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-ink underline">
                Abrir guia ↗
              </a>
            ) : (
              <span />
            )}
            <Enviar />
          </div>
        </form>
      </Bloco>

      <Bloco titulo="O que vai na caixa">
        <div className="flex flex-col gap-2">
          {edicao.itens.map((i) => (
            <div key={i.id} className="rounded-xl border border-border-soft p-2">
              <form action={salvarItem.bind(null, i.id)} className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-12">
                <input name="nome" defaultValue={i.nome} className={`${campo} col-span-2 sm:col-span-3`} aria-label="Item" />
                <select name="tipo" defaultValue={i.tipo ?? ""} className={`${campo} sm:col-span-2`} aria-label="Tipo">
                  <option value="">Tipo</option>
                  {TIPOS_ITEM.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <input name="fornecedor" defaultValue={i.fornecedor ?? ""} placeholder="Fornecedor" className={`${campo} sm:col-span-2`} aria-label="Fornecedor" />
                <input name="custoUnitario" defaultValue={valorBr(i.custoUnitario)} placeholder="Custo un." className={`${campo} sm:col-span-1`} aria-label="Custo unitário" />
                <input name="porCaixa" type="number" min={1} defaultValue={i.porCaixa} className={`${campo} sm:col-span-1`} aria-label="Por caixa" title="Unidades por caixa" />
                <input name="prazo" type="date" defaultValue={dia(i.prazo)} className={`${campo} sm:col-span-1`} aria-label="Prazo" />
                <select name="etapa" defaultValue={i.etapa} className={`${campo} sm:col-span-2`} aria-label="Etapa">
                  {ETAPAS_ITEM.map((e) => (
                    <option key={e.valor} value={e.valor}>
                      {e.rotulo}
                    </option>
                  ))}
                </select>
                <input name="observacoes" defaultValue={i.observacoes ?? ""} placeholder="Observação" className={`${campo} col-span-2 sm:col-span-8`} aria-label="Observação" />
                <div className="col-span-2 flex items-center justify-end gap-3 sm:col-span-4">
                  <span className="text-muted">
                    comprar {i.porCaixa * Math.max(caixas, 1)} · {reais(Number(i.custoUnitario ?? 0) * i.porCaixa * caixas)}
                  </span>
                  <Enviar leve />
                </div>
              </form>
              <form action={excluirItem.bind(null, i.id)} className="mt-1 text-right">
                <Excluir pergunta={`Tirar "${i.nome}" da edição?`}>remover item</Excluir>
              </form>
            </div>
          ))}
          {edicao.itens.length === 0 && <p className="text-sm text-muted">Nenhum item ainda.</p>}
        </div>

        <form action={adicionarItem.bind(null, edicao.id)} className="mt-4 grid grid-cols-2 gap-2 border-t border-border pt-4 text-xs sm:grid-cols-12">
          <input name="nome" required placeholder="Novo item (ex.: bloco semanal)" className={`${campo} col-span-2 sm:col-span-4`} />
          <select name="tipo" defaultValue="" className={`${campo} sm:col-span-2`} aria-label="Tipo">
            <option value="">Tipo</option>
            {TIPOS_ITEM.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
          <input name="fornecedor" placeholder="Fornecedor" className={`${campo} sm:col-span-2`} />
          <input name="custoUnitario" placeholder="Custo un." className={`${campo} sm:col-span-1`} />
          <input name="porCaixa" type="number" min={1} defaultValue={1} className={`${campo} sm:col-span-1`} title="Unidades por caixa" aria-label="Por caixa" />
          <div className="col-span-2 sm:col-span-2">
            <Enviar leve>Adicionar</Enviar>
          </div>
        </form>
      </Bloco>

      <Bloco
        titulo="Envios"
        acao={
          <form action={gerarEnvios.bind(null, edicao.id)}>
            <Enviar leve>{caixas ? "Atualizar lista (ativas + quem pagou)" : "Montar lista (ativas + quem pagou)"}</Enviar>
          </form>
        }
      >
        <div className="flex flex-col divide-y divide-border-soft">
          {edicao.envios.map((e) => {
            const situacao = situacaoNoMes(e.assinante.cobrancas, edicao.mes);
            const pagamento = e.assinante.cobrancas.find((c) => c.box === edicao.mes && c.status === "paga");
            return (
              <div key={e.id} className="py-2.5">
                <div className="mb-1.5 flex flex-wrap items-center gap-2 text-sm">
                  <Link href={`/unicabox/assinantes/${e.assinanteId}`} className="font-semibold text-ink hover:underline">
                    {e.assinante.nome}
                  </Link>
                  <span className="text-xs text-muted">{[e.assinante.tamanho, e.assinante.formato].filter(Boolean).join(" ")}</span>
                  <Etiqueta cor={COR_SITUACAO[situacao]}>{ROTULO_SITUACAO[situacao]}</Etiqueta>
                  {pagamento && (
                    <span className="text-[11px] text-muted">
                      pago {dataCurta(pagamento.data)} · {rotulo(ORIGENS, pagamento.origem)}
                      {pagamento.pedido ? ` ${pagamento.pedido}` : ""}
                    </span>
                  )}
                  <Etiqueta cor={e.notaFiscal ? "bg-ok-soft text-ok" : "bg-atencao-soft text-atencao"}>
                    {e.notaFiscal ? `Nota emitida${e.notaNumero ? ` nº ${e.notaNumero}` : ""}` : "Sem nota fiscal"}
                  </Etiqueta>
                  {!e.assinante.endereco && <span className="text-[11px] text-alerta">sem endereço</span>}
                </div>
                {e.assinante.personalizacao && <p className="mb-1.5 text-xs text-muted">Personalização: {e.assinante.personalizacao}</p>}
                <form action={salvarEnvio.bind(null, e.id)} className="flex flex-wrap items-center gap-2 text-xs">
                  <select name="etapa" defaultValue={e.etapa} className={`${campo} w-36`} aria-label="Etapa do envio">
                    {ETAPAS_ENVIO.map((x) => (
                      <option key={x.valor} value={x.valor}>
                        {x.rotulo}
                      </option>
                    ))}
                  </select>
                  <input name="rastreio" defaultValue={e.rastreio ?? ""} placeholder="Código de rastreio" className={`${campo} w-48`} />
                  <label className="flex items-center gap-1 text-muted">
                    <input type="checkbox" name="notaFiscal" defaultChecked={e.notaFiscal} /> nota emitida
                  </label>
                  <input name="notaNumero" defaultValue={e.notaNumero ?? ""} placeholder="Nº da nota" className={`${campo} w-28`} />
                  <input name="observacoes" defaultValue={e.observacoes ?? ""} placeholder="Observação" className={`${campo} min-w-40 flex-1`} />
                  <Enviar leve />
                </form>
                <form action={excluirEnvio.bind(null, e.id)} className="mt-1 text-right">
                  <Excluir pergunta={`Tirar ${e.assinante.nome} da lista desta edição?`}>tirar da lista</Excluir>
                </form>
              </div>
            );
          })}
          {caixas === 0 && <p className="py-2 text-sm text-muted">Clique em “Montar lista” para trazer as assinantes ativas e quem pagou neste mês.</p>}
        </div>
        {foraDaLista.length > 0 && (
          <form action={adicionarEnvio.bind(null, edicao.id)} className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-4 text-xs">
            <select name="assinanteId" defaultValue="" className={`${campo} w-64`} aria-label="Assinante">
              <option value="">Adicionar outra assinante…</option>
              {foraDaLista.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.nome}
                </option>
              ))}
            </select>
            <Enviar leve>Adicionar</Enviar>
          </form>
        )}
      </Bloco>

      <form action={excluirEdicao.bind(null, edicao.id)} className="text-right">
        <Excluir pergunta={`Excluir a edição ${edicao.tema} com itens e lista de envios? Não dá pra desfazer.`}>Excluir edição</Excluir>
      </form>
    </div>
  );
}
