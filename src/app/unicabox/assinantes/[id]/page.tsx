import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/db";
import {
  ETAPAS_ENVIO,
  FORMATOS,
  ORIGENS,
  STATUS_ASSINANTE,
  STATUS_COBRANCA,
  TAMANHOS,
  dataCurta,
  mesPorExtenso,
  reais,
  rotulo,
} from "@/lib/unicabox/meta";
import { COR_SITUACAO } from "@/lib/unicabox/consultas";
import { escolherBox, excluirAssinanteManual, excluirCobrancaManual, registrarPagamento, salvarAssinante } from "../../actions";
import { Enviar, Excluir, campo } from "@/components/unicabox/Botoes";
import { Bloco, COR_ORIGEM, Etiqueta } from "@/components/unicabox/Pecas";

export const dynamic = "force-dynamic";

function Campo({ rotulo, children, largo }: { rotulo: string; children: React.ReactNode; largo?: boolean }) {
  return (
    <label className={`flex flex-col gap-1 text-xs text-muted ${largo ? "sm:col-span-2" : ""}`}>
      {rotulo}
      {children}
    </label>
  );
}

export default async function AssinantePage({ params }: PageProps<"/unicabox/assinantes/[id]">) {
  const { id } = await params;
  const a = await prisma.ubAssinante.findUnique({
    where: { id },
    include: {
      cobrancas: { orderBy: { data: "desc" } },
      envios: { include: { edicao: true }, orderBy: { edicao: { mes: "desc" } } },
    },
  });
  if (!a) notFound();

  const shopifyUrl =
    a.origem === "shopify" && a.externoId && process.env.SHOPIFY_STORE_DOMAIN
      ? `https://${process.env.SHOPIFY_STORE_DOMAIN.replace(/^["']|["']$/g, "")}/admin/customers/${a.externoId}`
      : null;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-2">
        <Link href="/unicabox/assinantes" className="text-xs font-semibold text-muted hover:underline">
          ← Assinantes
        </Link>
        <h2 className="ml-2 font-serif text-2xl font-semibold text-ink">{a.nome}</h2>
        <Etiqueta cor={COR_ORIGEM[a.origem]}>{rotulo(ORIGENS, a.origem)}</Etiqueta>
        {a.sealId && <Etiqueta>Seal #{a.sealId}</Etiqueta>}
        {shopifyUrl && (
          <a href={shopifyUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-ink underline">
            Abrir no Shopify ↗
          </a>
        )}
      </div>

      <Bloco titulo="Ficha">
        <form action={salvarAssinante.bind(null, a.id)} className="grid gap-3 sm:grid-cols-2">
          <Campo rotulo="Nome">
            <input name="nome" defaultValue={a.nome} className={campo} />
          </Campo>
          <Campo rotulo="Status">
            <select name="status" defaultValue={a.status} className={campo}>
              {STATUS_ASSINANTE.map((s) => (
                <option key={s.valor} value={s.valor}>
                  {s.rotulo}
                </option>
              ))}
            </select>
            {a.statusTravado && a.origem !== "manual" && (
              <span className="flex items-center gap-2 text-[11px] text-atencao">
                Status definido por você (o sync não mexe).
                <label className="flex items-center gap-1 text-muted">
                  <input type="checkbox" name="destravar" /> voltar a seguir o {a.origem === "shopify" ? "Shopify" : "Mercado Pago"}
                </label>
              </span>
            )}
            <label className="flex items-center gap-1 text-[11px] text-muted">
              <input type="checkbox" name="pagaAdiantado" defaultChecked={a.pagaAdiantado} /> paga adiantado (o pagamento é da box do mês seguinte)
            </label>
          </Campo>
          <Campo rotulo="E-mail">
            <input name="email" type="email" defaultValue={a.email ?? ""} className={campo} />
          </Campo>
          <Campo rotulo="Telefone / WhatsApp">
            <input name="telefone" defaultValue={a.telefone ?? ""} className={campo} />
          </Campo>
          <Campo rotulo="Endereço de envio" largo>
            <textarea name="endereco" rows={2} defaultValue={a.endereco ?? ""} className={campo} />
          </Campo>
          <Campo rotulo="Plano">
            <input name="plano" defaultValue={a.plano ?? ""} className={campo} />
          </Campo>
          <Campo rotulo="Valor mensal">
            <input name="valor" defaultValue={a.valor ? Number(a.valor).toFixed(2).replace(".", ",") : ""} className={campo} />
          </Campo>
          <Campo rotulo="Tamanho">
            <select name="tamanho" defaultValue={a.tamanho ?? ""} className={campo}>
              <option value="">—</option>
              {TAMANHOS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Formato">
            <select name="formato" defaultValue={a.formato ?? ""} className={campo}>
              <option value="">—</option>
              {FORMATOS.map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </Campo>
          <Campo rotulo="Personalização (escolhas dela)" largo>
            <textarea name="personalizacao" rows={2} defaultValue={a.personalizacao ?? ""} className={campo} placeholder="ex.: visão semanal vertical, cores frias" />
          </Campo>
          <Campo rotulo="Observações" largo>
            <textarea name="observacoes" rows={2} defaultValue={a.observacoes ?? ""} className={campo} />
          </Campo>
          <div className="flex flex-wrap items-center justify-between gap-2 sm:col-span-2">
            <span className="text-[11px] text-muted">
              Assinante desde {dataCurta(a.desde)}
              {a.proximaCobranca && ` · próxima cobrança ${dataCurta(a.proximaCobranca)}`}
              {a.sincronizadoEm && ` · sincronizada em ${dataCurta(a.sincronizadoEm)}`}
            </span>
            <Enviar />
          </div>
        </form>
        {a.origem === "manual" && (
          <form action={excluirAssinanteManual.bind(null, a.id)} className="mt-3 text-right">
            <Excluir pergunta={`Excluir ${a.nome} e todo o histórico dela? Não dá pra desfazer.`}>Excluir assinante</Excluir>
          </form>
        )}
      </Bloco>

      <Bloco titulo="Cobranças">
        <ul className="divide-y divide-border-soft text-sm">
          {a.cobrancas.map((c) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <span>
                <span className="text-muted">
                  pago {dataCurta(c.data)} · {rotulo(ORIGENS, c.origem)} {c.pedido ?? ""} · {reais(c.valor)}
                </span>{" "}
                → <b className="text-ink">box {c.box ? mesPorExtenso(c.box) : "—"}</b>
                {c.boxTravada && <span className="ml-1 text-[11px] text-atencao">(escolhida por você)</span>}
                {c.observacoes && <span className="ml-2 text-xs text-muted">({c.observacoes})</span>}
              </span>
              <span className="flex items-center gap-3">
                <Etiqueta cor={COR_SITUACAO[c.status]}>{rotulo(STATUS_COBRANCA, c.status)}</Etiqueta>
                <form action={escolherBox.bind(null, c.id)} className="flex items-center gap-1">
                  <input
                    name="box"
                    type="month"
                    defaultValue={c.boxTravada ? (c.box ?? "") : ""}
                    className={`${campo} w-36 py-1 text-xs`}
                    aria-label="Box que este pagamento cobre"
                    title="Escolher a box deste pagamento (vazio = automático)"
                  />
                  <Enviar leve>{c.boxTravada ? "trocar" : "fixar box"}</Enviar>
                </form>
                {c.origem === "manual" && (
                  <form action={excluirCobrancaManual.bind(null, c.id)}>
                    <Excluir pergunta="Apagar este pagamento?">apagar</Excluir>
                  </form>
                )}
              </span>
            </li>
          ))}
          {a.cobrancas.length === 0 && <li className="py-2 text-muted">Nenhuma cobrança registrada.</li>}
        </ul>
        <form action={registrarPagamento.bind(null, a.id)} className="mt-4 flex flex-wrap items-end gap-2 border-t border-border pt-4 text-sm">
          <Campo rotulo="Box que cobre (vazio = automático)">
            <input name="box" type="month" className={campo} />
          </Campo>
          <Campo rotulo="Pago em">
            <input name="data" type="date" className={campo} />
          </Campo>
          <Campo rotulo="Valor">
            <input name="valor" placeholder={a.valor ? Number(a.valor).toFixed(2).replace(".", ",") : "109,90"} className={`${campo} w-28`} />
          </Campo>
          <Campo rotulo="Observação">
            <input name="observacoes" placeholder="pix, comprovante…" className={campo} />
          </Campo>
          <Enviar leve>Registrar pagamento (pix)</Enviar>
        </form>
      </Bloco>

      <Bloco titulo="Envios">
        <ul className="divide-y divide-border-soft text-sm">
          {a.envios.map((e) => (
            <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
              <Link href={`/unicabox/edicoes/${e.edicaoId}`} className="text-ink hover:underline">
                <b>{mesPorExtenso(e.edicao.mes)}</b> · {e.edicao.tema}
              </Link>
              <span className="text-xs text-muted">
                {rotulo(ETAPAS_ENVIO, e.etapa)}
                {e.rastreio && ` · ${e.rastreio}`}
                {e.despachadoEm && ` · despachada ${dataCurta(e.despachadoEm)}`}
              </span>
            </li>
          ))}
          {a.envios.length === 0 && <li className="py-2 text-muted">Ainda não entrou em nenhuma lista de envio.</li>}
        </ul>
      </Bloco>
    </div>
  );
}
