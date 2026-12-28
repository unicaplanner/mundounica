import { prisma } from "@/lib/db";
import { custoDaEdicao } from "./consultas";

// Unica Box paga FORA do Shopify (Mercado Pago e pix) por mes, pro Financeiro.
// As do Seal ja sao pedidos do Shopify e entram nas vendas normais: aqui
// ficam de fora pra nao contar duas vezes.
export type BoxForaDoShopify = { receita: number; caixas: number; custo: number };

export async function boxForaDoShopifyPorMes(): Promise<Map<string, BoxForaDoShopify>> {
  const [cobrancas, edicoes] = await Promise.all([
    prisma.ubCobranca.groupBy({
      by: ["mes"],
      where: { status: "paga", origem: { in: ["mercadopago", "manual"] } },
      _sum: { valor: true },
      _count: { _all: true },
    }),
    prisma.ubEdicao.findMany({ select: { mes: true, itens: { select: { custoUnitario: true, porCaixa: true } } } }),
  ]);
  const porCaixa = new Map(edicoes.map((e) => [e.mes, custoDaEdicao(e.itens, 1).porCaixa]));
  return new Map(
    cobrancas.map((c) => {
      const caixas = c._count._all;
      return [c.mes, { receita: Number(c._sum.valor ?? 0), caixas, custo: (porCaixa.get(c.mes) ?? 0) * caixas }];
    }),
  );
}
