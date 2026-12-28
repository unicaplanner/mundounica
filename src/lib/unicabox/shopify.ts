import { shopifyGraphQL } from "@/lib/financeiro/shopify";

// Pedidos com item "Unica Box" (renovacoes do Seal e primeiras compras pelo
// site). O token do Hub NAO le nome, e-mail nem endereco da cliente (dado
// pessoal bloqueado pelo plano da loja): so o id dela. Nome e endereco
// entram pela importacao do CSV do segmento "Assinantes Unica Box".

export interface PedidoBox {
  pedidoId: string; // gid do pedido
  nome: string; // "#1773"
  criadoEm: Date;
  pago: boolean;
  estornado: boolean;
  clienteId: string | null; // numerico
  sealId: string | null;
  variante: string | null;
  valor: number;
}

interface Resposta {
  orders: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: {
      id: string;
      name: string;
      createdAt: string;
      displayFinancialStatus: string | null;
      customer: { id: string } | null;
      lineItems: {
        nodes: {
          title: string;
          variantTitle: string | null;
          discountedTotalSet: { shopMoney: { amount: string } };
          customAttributes: { key: string; value: string | null }[];
        }[];
      };
    }[];
  };
}

const QUERY = /* GraphQL */ `
  query PedidosBox($cursor: String, $busca: String) {
    orders(first: 100, after: $cursor, sortKey: CREATED_AT, reverse: true, query: $busca) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        name
        createdAt
        displayFinancialStatus
        customer {
          id
        }
        lineItems(first: 30) {
          nodes {
            title
            variantTitle
            discountedTotalSet {
              shopMoney {
                amount
              }
            }
            customAttributes {
              key
              value
            }
          }
        }
      }
    }
  }
`;

function ehUnicaBox(titulo: string): boolean {
  return /unica\s?box/i.test(titulo.normalize("NFD").replace(/[̀-ͯ]/g, ""));
}

export async function buscarPedidosBox(desde: Date): Promise<PedidoBox[]> {
  const busca = `created_at:>=${desde.toISOString().slice(0, 10)}`;
  const pedidos: PedidoBox[] = [];
  let cursor: string | null = null;

  for (let pagina = 0; pagina < 50; pagina += 1) {
    const data: Resposta = await shopifyGraphQL<Resposta>(QUERY, { cursor, busca });
    for (const o of data.orders.nodes) {
      const itens = o.lineItems.nodes.filter((li) => ehUnicaBox(li.title));
      if (itens.length === 0) continue;
      const seal = itens
        .flatMap((li) => li.customAttributes)
        .find((a) => a.key === "_sealsubscription_id" && a.value)?.value;
      const status = o.displayFinancialStatus ?? "";
      pedidos.push({
        pedidoId: o.id,
        nome: o.name,
        criadoEm: new Date(o.createdAt),
        pago: ["PAID", "PARTIALLY_REFUNDED"].includes(status),
        estornado: ["REFUNDED", "VOIDED"].includes(status),
        clienteId: o.customer?.id.split("/").pop() ?? null,
        sealId: seal ?? null,
        variante: itens[0].variantTitle,
        valor: itens.reduce((s, li) => s + Number(li.discountedTotalSet.shopMoney.amount), 0),
      });
    }
    if (!data.orders.pageInfo.hasNextPage) break;
    cursor = data.orders.pageInfo.endCursor;
  }
  return pedidos;
}

// Links de pagamento do Seal ainda nao pagos: a cada 30 dias o Seal cria um
// pedido rascunho (draft order) e manda o link pra assinante. Enquanto ela
// nao paga, o rascunho fica "INVOICE_SENT"; quando paga, vira pedido.
export interface LinkPendente {
  rascunhoId: string; // gid do draft order
  nome: string; // "#D209"
  criadoEm: Date;
  clienteId: string | null;
  valor: number;
}

interface RespostaRascunhos {
  draftOrders: {
    pageInfo: { hasNextPage: boolean; endCursor: string | null };
    nodes: {
      id: string;
      name: string;
      createdAt: string;
      customer: { id: string } | null;
      lineItems: { nodes: { title: string; discountedTotalSet: { shopMoney: { amount: string } } }[] };
    }[];
  };
}

const QUERY_RASCUNHOS = /* GraphQL */ `
  query LinksBox($cursor: String, $busca: String) {
    draftOrders(first: 100, after: $cursor, sortKey: UPDATED_AT, reverse: true, query: $busca) {
      pageInfo {
        hasNextPage
        endCursor
      }
      nodes {
        id
        name
        createdAt
        customer {
          id
        }
        lineItems(first: 10) {
          nodes {
            title
            discountedTotalSet {
              shopMoney {
                amount
              }
            }
          }
        }
      }
    }
  }
`;

export async function buscarLinksPendentes(desde: Date): Promise<LinkPendente[]> {
  const busca = `status:invoice_sent created_at:>=${desde.toISOString().slice(0, 10)}`;
  const links: LinkPendente[] = [];
  let cursor: string | null = null;
  for (let pagina = 0; pagina < 20; pagina += 1) {
    const data: RespostaRascunhos = await shopifyGraphQL<RespostaRascunhos>(QUERY_RASCUNHOS, { cursor, busca });
    for (const d of data.draftOrders.nodes) {
      const itens = d.lineItems.nodes.filter((li) => ehUnicaBox(li.title));
      if (itens.length === 0) continue;
      links.push({
        rascunhoId: d.id,
        nome: d.name,
        criadoEm: new Date(d.createdAt),
        clienteId: d.customer?.id.split("/").pop() ?? null,
        valor: itens.reduce((s, li) => s + Number(li.discountedTotalSet.shopMoney.amount), 0),
      });
    }
    if (!data.draftOrders.pageInfo.hasNextPage) break;
    cursor = data.draftOrders.pageInfo.endCursor;
  }
  return links;
}
