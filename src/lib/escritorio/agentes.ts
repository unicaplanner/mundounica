// Escritorio da Unica: cada agente cuida das tarefas de uma ou mais
// categorias do modulo Tarefas. Sem Prisma: usado no servidor e na tela.
import { aberta, diasEntre, textoPrazo, type TarefaUnificada } from "@/lib/tarefas/meta";

type Agente = { nome: string; papel: string; categorias: string[]; cor: string; cabelo: string; pele: string };

export const AGENTES: Agente[] = [
  { nome: "Luna", papel: "Atendimento", categorias: ["atendimento"], cor: "#ff8fb8", cabelo: "#4a2a3a", pele: "#f2c9a5" },
  { nome: "Correio", papel: "Administrativo e geral", categorias: ["administrativo", "geral"], cor: "#8ec5ff", cabelo: "#2b3a55", pele: "#e8b894" },
  { nome: "Frete", papel: "Produção e envios", categorias: ["producao"], cor: "#ffb26b", cabelo: "#3b2a1a", pele: "#c98f66" },
  { nome: "Tráfego", papel: "Marketing e conteúdo", categorias: ["marketing"], cor: "#b79cff", cabelo: "#1f1a33", pele: "#f2c9a5" },
  { nome: "Estrela", papel: "Financeiro", categorias: ["financeiro"], cor: "#ffd86b", cabelo: "#6b4a1f", pele: "#d9a67e" },
  { nome: "Criadoras", papel: "Parcerias", categorias: ["parcerias"], cor: "#7de0d0", cabelo: "#233a38", pele: "#b97f58" },
];

// waiting = precisa do OK da Lari; working = tem coisa pra hoje; idle = sofa.
export type Estado = "waiting" | "working" | "idle";

export type ItemMesa = { id: string; titulo: string; href: string; externo: boolean; prazo: string | null; ok: boolean };

export type Mesa = { estado: Estado; total: number; hoje: number; ok: number; itens: ItemMesa[] };

const MAX_ITENS = 3;

// Aprovacao entra na fila de "OK" quando o prazo esta a 3 dias ou menos.
const pedeOk = (t: TarefaUnificada, hoje: string) =>
  t.tags.includes("aprovacao") && (!t.prazo || diasEntre(hoje, t.prazo) <= 3);

const praHoje = (t: TarefaUnificada, hoje: string) =>
  !t.tags.includes("aguardando") &&
  (t.status === "em_andamento" || (!!t.prazo && t.prazo <= hoje) || t.tags.includes("urgente") || t.tags.includes("prioridade"));

// Recebe as tarefas ja ordenadas (carregarTarefas) e devolve uma mesa por agente.
export function montarMesas(tarefas: TarefaUnificada[], hoje: string): Mesa[] {
  const conhecidas = new Set(AGENTES.flatMap((a) => a.categorias));
  return AGENTES.map((a) => {
    // categoria nova (ainda sem agente) cai na mesa do geral
    const minhas = tarefas.filter(
      (t) =>
        aberta(t) &&
        (a.categorias.includes(t.categoria) || (a.categorias.includes("geral") && !conhecidas.has(t.categoria)))
    );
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
        ok: ok.includes(t),
      })),
    };
  });
}
