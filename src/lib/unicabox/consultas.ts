import type { UbCobranca, UbItem, UbStatusCobranca } from "@prisma/client";
import { prisma } from "@/lib/db";

export type SituacaoMes = "paga" | "falhou" | "pendente" | "estornada";

// Situacao de cada assinante na box de um mes: paga se tem pagamento que cobre
// essa box (campo box, ver boxes.ts); senao falhou/estornada; senao pendente.
export function situacaoNoMes(cobrancas: Pick<UbCobranca, "box" | "mes" | "status">[], mes: string): SituacaoMes {
  const doMes = cobrancas.filter((c) => (c.box ?? c.mes) === mes).map((c) => c.status);
  if (doMes.includes("paga")) return "paga";
  if (doMes.includes("falhou")) return "falhou";
  if (doMes.includes("estornada")) return "estornada";
  return "pendente";
}

export const ROTULO_SITUACAO: Record<SituacaoMes, string> = {
  paga: "Paga",
  falhou: "Falhou",
  pendente: "Pendente",
  estornada: "Estornada",
};

export const COR_SITUACAO: Record<SituacaoMes | UbStatusCobranca, string> = {
  paga: "bg-ok-soft text-ok",
  falhou: "bg-alerta-soft text-alerta",
  pendente: "bg-atencao-soft text-atencao",
  estornada: "bg-accent-soft text-muted",
};

// Assinantes que contam na box do mes: ativas agora + quem tem pagamento
// (ou tentativa) que cobre essa box.
export async function assinantesDoMes(mes: string) {
  const lista = await prisma.ubAssinante.findMany({
    where: { OR: [{ status: "ativa" }, { cobrancas: { some: { box: mes } } }] },
    include: {
      cobrancas: { where: { box: mes }, orderBy: { data: "desc" } },
      envios: { where: { edicao: { mes } }, select: { etapa: true, notaFiscal: true, notaNumero: true } },
    },
    orderBy: { nome: "asc" },
  });
  return lista.map((a) => ({ ...a, situacao: situacaoNoMes(a.cobrancas, mes) }));
}

export function custoDaEdicao(itens: Pick<UbItem, "custoUnitario" | "porCaixa">[], caixas: number) {
  const porCaixa = itens.reduce((s, i) => s + Number(i.custoUnitario ?? 0) * i.porCaixa, 0);
  const semCusto = itens.filter((i) => i.custoUnitario === null).length;
  return { porCaixa, total: porCaixa * caixas, semCusto };
}

export async function receitaDoMes(mes: string): Promise<number> {
  const r = await prisma.ubCobranca.aggregate({ where: { box: mes, status: "paga" }, _sum: { valor: true } });
  return Number(r._sum.valor ?? 0);
}
