import Link from "next/link";
import { prisma } from "@/lib/db";
import { assinantesDoMes, custoDaEdicao, receitaDoMes, COR_SITUACAO, ROTULO_SITUACAO } from "@/lib/unicabox/consultas";
import { ETAPAS_ENVIO, ORIGENS, STATUS_EDICAO, dataCurta, mesAtual, mesPorExtenso, mesValido, reais, rotulo } from "@/lib/unicabox/meta";
import { SincronizarBotao } from "@/components/unicabox/Botoes";
import { Bloco, COR_ORIGEM, Etiqueta, Numero, SeletorMes } from "@/components/unicabox/Pecas";

export const dynamic = "force-dynamic";
// O sync (Shopify + Mercado Pago) leva perto de 1 minuto.
export const maxDuration = 120;

export default async function UnicaBoxPage({ searchParams }: PageProps<"/unicabox">) {
  const sp = await searchParams;
  const mes = mesValido(sp.mes as string) ? (sp.mes as string) : mesAtual();

  const [assinantes, ativasPorOrigem, edicao, receita, ultimoSync] = await Promise.all([
    assinantesDoMes(mes),
    prisma.ubAssinante.groupBy({ by: ["origem"], where: { status: "ativa" }, _count: true }),
    prisma.ubEdicao.findUnique({ where: { mes }, include: { itens: true, envios: true } }),
    receitaDoMes(mes),
    prisma.ubAssinante.aggregate({ _max: { sincronizadoEm: true } }),
  ]);

  const ativas = ativasPorOrigem.reduce((s, o) => s + o._count, 0);
  const pagas = assinantes.filter((a) => a.situacao === "paga").length;
  const pendentes = assinantes.filter((a) => a.situacao !== "paga");
  const caixas = edicao ? edicao.envios.length || pagas : pagas;
  const custo = edicao ? custoDaEdicao(edicao.itens, caixas) : null;
  const envios = edicao?.envios ?? [];
  const contaEtapa = (e: string) => envios.filter((x) => x.etapa === e).length;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SeletorMes mes={mes} base="/unicabox" />
        <div className="flex flex-col items-end gap-1">
          <SincronizarBotao />
          <span className="text-[11px] text-muted">
            Última sincronização: {ultimoSync._max.sincronizadoEm ? ultimoSync._max.sincronizadoEm.toLocaleString("pt-BR", { timeZone: "America/Sao_Paulo" }) : "nunca"}
          </span>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero
          rotulo="Assinantes ativas"
          valor={ativas}
          detalhe={ORIGENS.map((o) => `${ativasPorOrigem.find((x) => x.origem === o.valor)?._count ?? 0} ${o.rotulo.split(" ")[0]}`).join(" · ")}
        />
        <Numero rotulo={`Pagas pra box de ${mesPorExtenso(mes)}`} valor={`${pagas}/${assinantes.length}`} detalhe={reais(receita)} />
        <Numero
          rotulo="Custo da edição"
          valor={custo ? reais(custo.total) : "—"}
          detalhe={custo ? `${reais(custo.porCaixa)} por caixa × ${caixas}` : "sem edição cadastrada"}
        />
        <Numero
          rotulo="Margem do mês"
          valor={custo ? reais(receita - custo.total) : "—"}
          detalhe={custo?.semCusto ? `${custo.semCusto} item(ns) sem custo` : "receita − custo dos itens (sem frete e taxas)"}
        />
      </div>

      <Bloco
        titulo={edicao ? `Edição: ${edicao.tema}` : "Edição do mês"}
        acao={
          <Link href={edicao ? `/unicabox/edicoes/${edicao.id}` : `/unicabox/edicoes?novo=${mes}`} className="text-xs font-semibold text-ink underline">
            {edicao ? "Abrir edição" : "Cadastrar a edição deste mês"}
          </Link>
        }
      >
        {edicao ? (
          <div className="flex flex-col gap-3 text-sm">
            <div className="flex flex-wrap gap-2">
              <Etiqueta>{rotulo(STATUS_EDICAO, edicao.status)}</Etiqueta>
              <Etiqueta>Envio previsto: {dataCurta(edicao.dataEnvio)}</Etiqueta>
              <Etiqueta>
                Itens prontos: {edicao.itens.filter((i) => i.etapa === "pronto").length}/{edicao.itens.length}
              </Etiqueta>
            </div>
            {envios.length > 0 ? (
              <p className="text-muted">
                Envios: {ETAPAS_ENVIO.map((e) => `${contaEtapa(e.valor)} ${e.rotulo.toLowerCase()}`).join(" · ")}
              </p>
            ) : (
              <p className="text-muted">A lista de envios ainda não foi montada.</p>
            )}
          </div>
        ) : (
          <p className="text-sm text-muted">Nenhuma edição cadastrada para {mesPorExtenso(mes)}.</p>
        )}
      </Bloco>

      <Bloco
        titulo={`Sem pagamento pra box de ${mesPorExtenso(mes)}`}
        acao={<Link href={`/unicabox/cobrancas?mes=${mes}`} className="text-xs font-semibold text-ink underline">Ver todas as cobranças</Link>}
      >
        {pendentes.length === 0 ? (
          <p className="text-sm text-muted">Todas as assinantes do mês pagaram.</p>
        ) : (
          <ul className="divide-y divide-border-soft text-sm">
            {pendentes.map((a) => (
              <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <Link href={`/unicabox/assinantes/${a.id}`} className="font-semibold text-ink hover:underline">
                  {a.nome}
                </Link>
                <span className="flex flex-wrap items-center gap-2">
                  <Etiqueta cor={COR_ORIGEM[a.origem]}>{rotulo(ORIGENS, a.origem)}</Etiqueta>
                  {a.proximaCobranca && <span className="text-xs text-muted">próxima cobrança {dataCurta(a.proximaCobranca)}</span>}
                  <Etiqueta cor={COR_SITUACAO[a.situacao]}>{ROTULO_SITUACAO[a.situacao]}</Etiqueta>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Bloco>
    </div>
  );
}
