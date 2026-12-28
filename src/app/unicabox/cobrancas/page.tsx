import Link from "next/link";
import { assinantesDoMes, receitaDoMes, COR_SITUACAO, ROTULO_SITUACAO } from "@/lib/unicabox/consultas";
import { ETAPAS_ENVIO, ORIGENS, STATUS_COBRANCA, dataCurta, mesAtual, mesValido, reais, rotulo } from "@/lib/unicabox/meta";
import { registrarPagamento } from "../actions";
import { Enviar } from "@/components/unicabox/Botoes";
import { Bloco, COR_ORIGEM, Etiqueta, Numero, SeletorMes } from "@/components/unicabox/Pecas";

export const dynamic = "force-dynamic";

export default async function CobrancasPage({ searchParams }: PageProps<"/unicabox/cobrancas">) {
  const sp = await searchParams;
  const mes = mesValido(sp.mes as string) ? (sp.mes as string) : mesAtual();
  const [lista, receita] = await Promise.all([assinantesDoMes(mes), receitaDoMes(mes)]);

  const conta = (s: string) => lista.filter((a) => a.situacao === s).length;

  return (
    <div className="flex flex-col gap-6">
      <SeletorMes mes={mes} base="/unicabox/cobrancas" />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Numero rotulo="Pagas" valor={conta("paga")} detalhe={reais(receita)} />
        <Numero rotulo="Pendentes" valor={conta("pendente")} detalhe="ativas sem pagamento pra esta box" />
        <Numero rotulo="Falharam" valor={conta("falhou")} detalhe="cartão recusado / nova tentativa" />
        <Numero rotulo="Estornadas" valor={conta("estornada")} />
      </div>

      <Bloco titulo="Assinantes do mês">
        <p className="mb-3 text-xs text-muted">
          Cada pagamento conta pra box que ele cobre, não pro mês em que caiu: quem paga adiantado (marcado na ficha) paga em
          novembro a box de dezembro, e uma segunda cobrança no mesmo mês vai pra box seguinte. Dá pra fixar a box de um
          pagamento na ficha da assinante. Shopify (Seal): link a cada 30 dias, só conta quando o pedido aparece pago. Mercado
          Pago: cobrança automática. Pix: registre aqui.
        </p>
        <ul className="divide-y divide-border-soft text-sm">
          {lista.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <span className="flex flex-wrap items-center gap-2">
                <Link href={`/unicabox/assinantes/${a.id}`} className="font-semibold text-ink hover:underline">
                  {a.nome}
                </Link>
                <Etiqueta cor={COR_ORIGEM[a.origem]}>{rotulo(ORIGENS, a.origem)}</Etiqueta>
                {a.cobrancas.map((c) => (
                  <span key={c.id} className="text-xs text-muted">
                    pago {dataCurta(c.data)} · {c.pedido} · {reais(c.valor)} ({rotulo(STATUS_COBRANCA, c.status).toLowerCase()})
                  </span>
                ))}
                {a.situacao !== "paga" && a.proximaCobranca && <span className="text-xs text-muted">próxima {dataCurta(a.proximaCobranca)}</span>}
              </span>
              <span className="flex items-center gap-2">
                {a.situacao !== "paga" && a.origem === "manual" && (
                  <form action={registrarPagamento.bind(null, a.id)}>
                    <input type="hidden" name="box" value={mes} />
                    <Enviar leve>Marcar pago (pix)</Enviar>
                  </form>
                )}
                {a.envios[0] ? (
                  <>
                    <span className="text-xs text-muted">envio: {rotulo(ETAPAS_ENVIO, a.envios[0].etapa).toLowerCase()}</span>
                    <Etiqueta cor={a.envios[0].notaFiscal ? "bg-ok-soft text-ok" : "bg-accent-soft text-muted"}>
                      {a.envios[0].notaFiscal ? `NF${a.envios[0].notaNumero ? ` ${a.envios[0].notaNumero}` : " emitida"}` : "sem NF"}
                    </Etiqueta>
                  </>
                ) : (
                  <span className="text-xs text-muted">fora da lista de envio</span>
                )}
                <Etiqueta cor={COR_SITUACAO[a.situacao]}>{ROTULO_SITUACAO[a.situacao]}</Etiqueta>
              </span>
            </li>
          ))}
          {lista.length === 0 && <li className="py-2 text-muted">Nenhuma assinante ativa nem cobrança neste mês.</li>}
        </ul>
      </Bloco>
    </div>
  );
}
