import { prisma } from "@/lib/db";
import { lerVariante, mesDe } from "./meta";
import { recalcularBoxes } from "./boxes";
import { buscarLinksPendentes, buscarPedidosBox } from "./shopify";
import {
  buscarAssinaturas,
  buscarCobrancas,
  buscarEmail,
  mercadoPagoConfigurado,
  statusAssinatura,
  statusCobranca,
} from "./mercadopago";

// Seal manda um link de pagamento a cada 30 dias. Sem pedido pago ha mais
// que isso (com folga), a assinatura do Shopify aparece como pausada --
// a Lari pode travar o status na ficha se souber melhor.
const DIAS_ATIVA_SHOPIFY = 45;
// Link do Seal enviado e nao pago ha ate tantos dias: a assinatura segue
// viva (o Seal continua cobrando), so com pagamento pendente.
const DIAS_LINK_PENDENTE = 75;
const MESES_HISTORICO = 13;

export interface ResultadoSync {
  shopify: { assinantes: number; cobrancas: number; erro?: string };
  mercadoPago: { assinantes: number; cobrancas: number; erro?: string; desligado?: boolean };
}

async function sincronizarShopify() {
  const desde = new Date();
  desde.setMonth(desde.getMonth() - MESES_HISTORICO);
  const desdeLinks = new Date(Date.now() - DIAS_LINK_PENDENTE * 24 * 60 * 60 * 1000);
  const [pedidos, links] = await Promise.all([buscarPedidosBox(desde), buscarLinksPendentes(desdeLinks)]);

  const porCliente = new Map<string, typeof pedidos>();
  for (const p of pedidos) {
    if (!p.clienteId) continue;
    porCliente.set(p.clienteId, [...(porCliente.get(p.clienteId) ?? []), p]);
  }
  const linksPorCliente = new Map<string, typeof links>();
  for (const l of links) {
    if (!l.clienteId) continue;
    linksPorCliente.set(l.clienteId, [...(linksPorCliente.get(l.clienteId) ?? []), l]);
  }

  let cobrancas = 0;
  const limiteAtiva = Date.now() - DIAS_ATIVA_SHOPIFY * 24 * 60 * 60 * 1000;

  for (const [clienteId, lista] of porCliente) {
    lista.sort((a, b) => b.criadoEm.getTime() - a.criadoEm.getTime());
    const maisRecente = lista[0];
    const primeiro = lista[lista.length - 1];
    const linksDela = linksPorCliente.get(clienteId) ?? [];
    const pagoRecente =
      lista.some((p) => p.pago && p.criadoEm.getTime() >= limiteAtiva) ||
      linksDela.some((l) => l.criadoEm.getTime() >= limiteAtiva);
    const sealId = lista.find((p) => p.sealId)?.sealId ?? null;
    const { tamanho, formato } = lerVariante(maisRecente.variante);

    const existente = await prisma.ubAssinante.findUnique({
      where: { origem_externoId: { origem: "shopify", externoId: clienteId } },
    });
    const assinante = existente
      ? await prisma.ubAssinante.update({
          where: { id: existente.id },
          data: {
            sealId: sealId ?? existente.sealId,
            valor: maisRecente.valor || existente.valor,
            tamanho: existente.tamanho ?? tamanho,
            formato: existente.formato ?? formato,
            desde: existente.desde && existente.desde < primeiro.criadoEm ? existente.desde : primeiro.criadoEm,
            ...(existente.statusTravado ? {} : { status: pagoRecente ? "ativa" : "pausada" }),
            sincronizadoEm: new Date(),
          },
        })
      : await prisma.ubAssinante.create({
          data: {
            origem: "shopify",
            externoId: clienteId,
            sealId,
            // O token nao le o nome: fica assim ate importar o CSV do segmento.
            nome: `Cliente Shopify ${clienteId.slice(-5)}`,
            plano: "Unica Box",
            valor: maisRecente.valor,
            tamanho,
            formato,
            desde: primeiro.criadoEm,
            status: pagoRecente ? "ativa" : "pausada",
            sincronizadoEm: new Date(),
          },
        });

    for (const p of lista) {
      const status = p.pago ? "paga" : p.estornado ? "estornada" : "pendente";
      const dados = {
        assinanteId: assinante.id,
        data: p.criadoEm,
        mes: mesDe(p.criadoEm),
        valor: p.valor,
        status,
        pedido: p.nome,
      } as const;
      await prisma.ubCobranca.upsert({
        where: { origem_externoId: { origem: "shopify", externoId: p.pedidoId } },
        create: { origem: "shopify", externoId: p.pedidoId, ...dados },
        update: dados,
      });
      cobrancas += 1;
    }

    // Link enviado e nao pago num mes que ainda nao tem pagamento: pendente.
    const mesesPagos = new Set(lista.filter((p) => p.pago).map((p) => mesDe(p.criadoEm)));
    for (const l of linksDela) {
      const mes = mesDe(l.criadoEm);
      if (mesesPagos.has(mes)) continue;
      const dados = {
        assinanteId: assinante.id,
        data: l.criadoEm,
        mes,
        valor: l.valor,
        status: "pendente",
        pedido: `${l.nome} (link enviado)`,
      } as const;
      await prisma.ubCobranca.upsert({
        where: { origem_externoId: { origem: "shopify", externoId: l.rascunhoId } },
        create: { origem: "shopify", externoId: l.rascunhoId, ...dados },
        update: dados,
      });
      cobrancas += 1;
    }
  }

  // Link que foi pago (virou pedido) ou ficou velho sai da lista de pendentes.
  await prisma.ubCobranca.deleteMany({
    where: {
      origem: "shopify",
      status: "pendente",
      externoId: { startsWith: "gid://shopify/DraftOrder/", notIn: links.map((l) => l.rascunhoId) },
    },
  });
  return { assinantes: porCliente.size, cobrancas };
}

async function sincronizarMercadoPago() {
  const assinaturas = await buscarAssinaturas();
  let cobrancas = 0;

  for (const sub of assinaturas) {
    const nome = [sub.payer_first_name, sub.payer_last_name].filter(Boolean).join(" ").trim() || `Assinante MP ${sub.payer_id}`;
    const valor = sub.auto_recurring?.transaction_amount ?? null;
    const status = statusAssinatura(sub.status);
    const proxima = sub.next_payment_date ? new Date(sub.next_payment_date) : null;

    const existente = await prisma.ubAssinante.findUnique({
      where: { origem_externoId: { origem: "mercadopago", externoId: sub.id } },
    });
    // So na primeira importacao: o Mercado Pago costuma devolver o e-mail vazio,
    // e perguntar de novo a cada vez dobra as consultas.
    const email = existente ? existente.email : await buscarEmail(sub.id);

    const assinante = existente
      ? await prisma.ubAssinante.update({
          where: { id: existente.id },
          data: {
            plano: sub.reason,
            valor: valor ?? existente.valor,
            email,
            proximaCobranca: status === "ativa" ? proxima : null,
            ...(existente.statusTravado ? {} : { status }),
            sincronizadoEm: new Date(),
          },
        })
      : await prisma.ubAssinante.create({
          data: {
            origem: "mercadopago",
            externoId: sub.id,
            nome,
            email,
            plano: sub.reason,
            valor,
            status,
            desde: sub.date_created ? new Date(sub.date_created) : null,
            proximaCobranca: status === "ativa" ? proxima : null,
            sincronizadoEm: new Date(),
          },
        });

    for (const c of await buscarCobrancas(sub.id)) {
      const st = statusCobranca(c);
      if (!st) continue;
      const data = new Date(c.debit_date ?? c.date_created);
      const dados = {
        assinanteId: assinante.id,
        data,
        mes: mesDe(data),
        valor: c.transaction_amount,
        status: st,
        pedido: `MP-${String(c.id).slice(-6)}`,
      } as const;
      await prisma.ubCobranca.upsert({
        where: { origem_externoId: { origem: "mercadopago", externoId: String(c.id) } },
        create: { origem: "mercadopago", externoId: String(c.id), ...dados },
        update: dados,
      });
      cobrancas += 1;
    }
  }
  return { assinantes: assinaturas.length, cobrancas };
}

function mensagem(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

// Uma fonte com problema nao derruba a outra.
export async function sincronizarUnicaBox(): Promise<ResultadoSync> {
  const resultado: ResultadoSync = {
    shopify: { assinantes: 0, cobrancas: 0 },
    mercadoPago: { assinantes: 0, cobrancas: 0 },
  };
  try {
    resultado.shopify = await sincronizarShopify();
  } catch (e) {
    resultado.shopify.erro = mensagem(e);
  }
  if (!mercadoPagoConfigurado()) {
    resultado.mercadoPago.desligado = true;
  } else {
    try {
      resultado.mercadoPago = await sincronizarMercadoPago();
    } catch (e) {
      resultado.mercadoPago.erro = mensagem(e);
    }
  }
  await recalcularBoxes();
  return resultado;
}
