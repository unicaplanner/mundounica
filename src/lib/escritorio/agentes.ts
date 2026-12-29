// Escritorio da Unica: cada agente cuida das tarefas de uma ou mais
// categorias do modulo Tarefas. Sem Prisma: usado no servidor e na tela.
import { aberta, diasEntre, textoPrazo, type TarefaUnificada } from "@/lib/tarefas/meta";

type Agente = { nome: string; papel: string; categorias: string[]; fita: string; vazio?: string };

export const AGENTES: Agente[] = [
  { nome: "Luna", papel: "Atendimento", categorias: ["atendimento"], fita: "#d9a9a0" },
  { nome: "Correio", papel: "E-mails e administrativo", categorias: ["administrativo", "geral"], fita: "#a9b8c2" },
  { nome: "Frete", papel: "Produção e envios", categorias: ["producao"], fita: "#c7a77c" },
  {
    nome: "ADSon",
    papel: "Anúncios",
    categorias: [],
    fita: "#8fa3bd",
    vazio: "Ainda não há tarefas de anúncios no Mundo da Unica.",
  },
  { nome: "Marcia Contente", papel: "Conteúdo de marketing", categorias: ["marketing"], fita: "#b5a7bd" },
  { nome: "Estrela", papel: "Financeiro", categorias: ["financeiro"], fita: "#aebc9c" },
  { nome: "Criadoras", papel: "Parcerias", categorias: ["parcerias"], fita: "#9fbcb5" },
];

// waiting = precisa do OK da Lari; working = tem coisa pra hoje; idle = descansando.
export type Estado = "waiting" | "working" | "idle";

export type ItemMesa = { id: string; titulo: string; href: string; externo: boolean; prazo: string | null };

export type Mesa = { estado: Estado; total: number; hoje: number; ok: number; itens: ItemMesa[] };

const MAX_ITENS = 3;

// Aprovacao entra na fila de "OK" quando o prazo esta a 3 dias ou menos.
const pedeOk = (t: TarefaUnificada, hoje: string) =>
  t.tags.includes("aprovacao") && (!t.prazo || diasEntre(hoje, t.prazo) <= 3);

const praHoje = (t: TarefaUnificada, hoje: string) =>
  !t.tags.includes("aguardando") &&
  (t.status === "em_andamento" || (!!t.prazo && t.prazo <= hoje) || t.tags.includes("urgente") || t.tags.includes("prioridade"));

function montarMesa(minhas: TarefaUnificada[], hoje: string): Mesa {
  const ok = minhas.filter((t) => pedeOk(t, hoje));
  const doDia = minhas.filter((t) => !pedeOk(t, hoje) && praHoje(t, hoje));
  const resto = minhas.filter((t) => !ok.includes(t) && !doDia.includes(t));
  return {
    estado: ok.length ? "waiting" : doDia.length ? "working" : "idle",
    total: minhas.length,
    hoje: doDia.length,
    ok: ok.length,
    itens: [...ok, ...doDia, ...resto].slice(0, MAX_ITENS).map((t) => ({
      id: t.id,
      titulo: t.titulo,
      href: t.link?.href ?? "/tarefas",
      externo: t.link?.externo ?? false,
      prazo: t.prazo ? textoPrazo(t.prazo, hoje) : null,
    })),
  };
}

// Recebe as tarefas ja ordenadas (carregarTarefas). A gerente ve tudo; cada
// agente ve as categorias dele.
export function montarMesas(tarefas: TarefaUnificada[], hoje: string): { gerente: Mesa; equipe: Mesa[] } {
  const abertas = tarefas.filter(aberta);
  const conhecidas = new Set(AGENTES.flatMap((a) => a.categorias));
  return {
    gerente: montarMesa(abertas, hoje),
    equipe: AGENTES.map((a) =>
      montarMesa(
        // categoria nova (ainda sem agente) cai na mesa do geral
        abertas.filter(
          (t) => a.categorias.includes(t.categoria) || (a.categorias.includes("geral") && !conhecidas.has(t.categoria))
        ),
        hoje
      )
    ),
  };
}
