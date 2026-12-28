import type {
  UbEtapaEnvio,
  UbEtapaItem,
  UbOrigem,
  UbStatusAssinante,
  UbStatusCobranca,
  UbStatusEdicao,
} from "@prisma/client";

export const ORIGENS: { valor: UbOrigem; rotulo: string }[] = [
  { valor: "shopify", rotulo: "Shopify (Seal)" },
  { valor: "mercadopago", rotulo: "Mercado Pago" },
  { valor: "manual", rotulo: "Pix / manual" },
];

export const STATUS_ASSINANTE: { valor: UbStatusAssinante; rotulo: string }[] = [
  { valor: "ativa", rotulo: "Ativa" },
  { valor: "pausada", rotulo: "Pausada" },
  { valor: "cancelada", rotulo: "Cancelada" },
];

export const STATUS_COBRANCA: { valor: UbStatusCobranca; rotulo: string }[] = [
  { valor: "paga", rotulo: "Paga" },
  { valor: "pendente", rotulo: "Pendente" },
  { valor: "falhou", rotulo: "Falhou" },
  { valor: "estornada", rotulo: "Estornada" },
];

export const STATUS_EDICAO: { valor: UbStatusEdicao; rotulo: string }[] = [
  { valor: "planejando", rotulo: "Planejando" },
  { valor: "producao", rotulo: "Em produção" },
  { valor: "montagem", rotulo: "Montagem" },
  { valor: "enviada", rotulo: "Enviada" },
  { valor: "encerrada", rotulo: "Encerrada" },
];

export const ETAPAS_ITEM: { valor: UbEtapaItem; rotulo: string }[] = [
  { valor: "curadoria", rotulo: "Curadoria" },
  { valor: "orcamento", rotulo: "Orçamento" },
  { valor: "arte", rotulo: "Arte" },
  { valor: "impressao", rotulo: "Impressão" },
  { valor: "pronto", rotulo: "Pronto" },
];

export const ETAPAS_ENVIO: { valor: UbEtapaEnvio; rotulo: string }[] = [
  { valor: "aguardando", rotulo: "Aguardando" },
  { valor: "montada", rotulo: "Montada" },
  { valor: "despachada", rotulo: "Despachada" },
  { valor: "entregue", rotulo: "Entregue" },
];

export const TIPOS_ITEM = ["Peça principal", "Bloco", "Acessório", "Guia", "Embalagem", "Brinde"];
export const TAMANHOS = ["A5", "Personal"];
export const FORMATOS = ["Argolado", "Disc"];

export function rotulo<T extends string>(lista: { valor: T; rotulo: string }[], valor: T): string {
  return lista.find((x) => x.valor === valor)?.rotulo ?? valor;
}

// Mes de referencia no fuso de Sao Paulo: uma cobranca das 22h do dia 30
// em UTC ja e dia 1 do mes seguinte -- aqui nunca.
export function mesDe(data: Date): string {
  const partes = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(data);
  const ano = partes.find((p) => p.type === "year")!.value;
  const mes = partes.find((p) => p.type === "month")!.value;
  return `${ano}-${mes}`;
}

export function mesAtual(): string {
  return mesDe(new Date());
}

export function mesValido(mes: string | undefined | null): mes is string {
  return !!mes && /^\d{4}-(0[1-9]|1[0-2])$/.test(mes);
}

export function mesPorExtenso(mes: string): string {
  const [ano, m] = mes.split("-").map(Number);
  const nome = new Date(Date.UTC(ano, m - 1, 15)).toLocaleDateString("pt-BR", { month: "long", timeZone: "UTC" });
  return `${nome.charAt(0).toUpperCase()}${nome.slice(1)}/${ano}`;
}

export function somarMes(mes: string, delta: number): string {
  const [ano, m] = mes.split("-").map(Number);
  const d = new Date(Date.UTC(ano, m - 1 + delta, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
}

export function reais(valor: number | string | { toString(): string } | null | undefined): string {
  if (valor === null || valor === undefined) return "—";
  const n = Number(valor.toString());
  if (Number.isNaN(n)) return "—";
  return n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export function dataCurta(data: Date | null | undefined): string {
  if (!data) return "—";
  return data.toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" });
}

// "A5 Argolado" -> { tamanho: "A5", formato: "Argolado" }
export function lerVariante(variante: string | null | undefined): { tamanho: string | null; formato: string | null } {
  const v = (variante ?? "").toLowerCase();
  const tamanho = v.includes("personal") ? "Personal" : v.includes("a5") ? "A5" : null;
  const formato = v.includes("disc") ? "Disc" : v.includes("argol") ? "Argolado" : null;
  return { tamanho, formato };
}
