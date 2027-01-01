// Leitura das assinaturas recorrentes do Mercado Pago (fora do checkout do
// Shopify). Mesma logica da Central de Producao (src/lib/mercadopago.ts la),
// so leitura. O Mercado Pago nao tem endereco nem itens: isso fica na ficha.
const API_BASE = "https://api.mercadopago.com";

export function mercadoPagoConfigurado(): boolean {
  return !!process.env.MP_ACCESS_TOKEN;
}

// O Mercado Pago recusa rajadas (429 "local_rate_limited"): as consultas vao
// com um intervalo e, quando ele recusa, espera e tenta de novo.
const INTERVALO_MS = 200;
const ESPERAS_429_MS = [1000, 2000, 4000, 8000];

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function mpGet<T>(path: string): Promise<T> {
  const token = process.env.MP_ACCESS_TOKEN;
  if (!token) throw new Error("MP_ACCESS_TOKEN nao configurado.");
  let res: Response;
  for (let tentativa = 0; ; tentativa += 1) {
    await esperar(INTERVALO_MS);
    res = await fetch(`${API_BASE}${path}`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });
    if (res.status !== 429 || tentativa >= ESPERAS_429_MS.length) break;
    await esperar(ESPERAS_429_MS[tentativa]);
  }
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Mercado Pago respondeu ${res.status} em ${path.split("?")[0]}: ${body.slice(0, 200)}`);
  }
  return (await res.json()) as T;
}

interface Paginado<T> {
  paging: { offset: number; limit: number; total: number };
  results: T[];
}

export interface MpAssinatura {
  id: string;
  status: string; // authorized, paused, cancelled
  reason: string; // nome do plano
  payer_id: number;
  payer_email?: string;
  payer_first_name?: string;
  payer_last_name?: string;
  date_created?: string;
  next_payment_date?: string;
  auto_recurring?: { transaction_amount?: number };
}

export interface MpCobranca {
  id: number;
  preapproval_id: string;
  status: string; // processed, scheduled, recycling, cancelled
  transaction_amount: number;
  debit_date?: string;
  date_created: string;
  payment?: { id: number; status: string };
}

// Todas as assinaturas, de qualquer status. Limite de 20 paginas pra nunca
// entrar em loop por engano.
export async function buscarAssinaturas(): Promise<MpAssinatura[]> {
  const todas: MpAssinatura[] = [];
  for (let pagina = 0; pagina < 20; pagina += 1) {
    const data = await mpGet<Paginado<MpAssinatura>>(`/preapproval/search?limit=50&offset=${todas.length}`);
    todas.push(...data.results);
    if (data.results.length === 0 || todas.length >= data.paging.total) break;
  }
  return todas;
}

// O e-mail so vem na consulta individual da assinatura.
export async function buscarEmail(id: string): Promise<string | null> {
  try {
    const sub = await mpGet<MpAssinatura>(`/preapproval/${encodeURIComponent(id)}`);
    return sub.payer_email || null;
  } catch {
    return null;
  }
}

// Essa rota nao aceita `limit` e devolve as 12 cobrancas mais recentes:
// sobra pra um ano de assinatura mensal.
export async function buscarCobrancas(preapprovalId: string): Promise<MpCobranca[]> {
  const data = await mpGet<Paginado<MpCobranca>>(
    `/authorized_payments/search?preapproval_id=${encodeURIComponent(preapprovalId)}`
  );
  return data.results;
}

export function statusCobranca(c: MpCobranca): "paga" | "falhou" | "estornada" | null {
  if (c.status === "processed" && c.payment?.status === "approved") return "paga";
  if (c.payment?.status === "refunded" || c.payment?.status === "charged_back") return "estornada";
  if (c.status === "recycling" || c.payment?.status === "rejected") return "falhou";
  return null; // agendada ou cancelada: nao vira cobranca na tela
}

export function statusAssinatura(s: string): "ativa" | "pausada" | "cancelada" {
  if (s === "authorized") return "ativa";
  if (s === "paused") return "pausada";
  return "cancelada";
}
