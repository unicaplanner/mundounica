"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { UbEtapaEnvio, UbEtapaItem, UbStatusAssinante, UbStatusEdicao } from "@prisma/client";
import { prisma } from "@/lib/db";
import { getUsuario } from "@/lib/auth";
import { sincronizarUnicaBox, type ResultadoSync } from "@/lib/unicabox/sync";
import { recalcularBoxes } from "@/lib/unicabox/boxes";
import { importarClientes, lerClientesCsv } from "@/lib/unicabox/importar";
import { ETAPAS_ENVIO, ETAPAS_ITEM, STATUS_ASSINANTE, STATUS_EDICAO, mesDe, mesValido } from "@/lib/unicabox/meta";

// Cada acao confere o login de novo: o proxy ja barra, mas uma mudanca no
// matcher nao pode deixar a gravacao aberta.
async function exigirLogin() {
  if (!(await getUsuario())) throw new Error("Sua sessão expirou. Entre de novo.");
}

function atualizar() {
  revalidatePath("/unicabox", "layout");
}

const texto = (f: FormData, campo: string) => {
  const v = f.get(campo);
  return typeof v === "string" && v.trim() ? v.trim() : null;
};

function numero(f: FormData, campo: string): number | null {
  const v = texto(f, campo);
  if (!v) return null;
  const n = Number(v.replace(/\./g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

// Aceita "109,90" e "109.90".
function valorEmReais(f: FormData, campo: string): number | null {
  const v = texto(f, campo);
  if (!v) return null;
  const limpo = v.replace(/[^\d,.-]/g, "");
  const n = limpo.includes(",") ? Number(limpo.replace(/\./g, "").replace(",", ".")) : Number(limpo);
  return Number.isFinite(n) ? n : null;
}

function data(f: FormData, campo: string): Date | null {
  const v = texto(f, campo);
  return v ? new Date(`${v}T12:00:00-03:00`) : null;
}

function umDe<T extends string>(lista: { valor: T }[], v: string | null): T | undefined {
  return lista.find((x) => x.valor === v)?.valor;
}

export type Retorno = { ok: boolean; mensagem: string } | null;

// ---- Sincronizar e importar ------------------------------------------------

export async function sincronizar(): Promise<ResultadoSync> {
  await exigirLogin();
  const r = await sincronizarUnicaBox();
  atualizar();
  return r;
}

export async function importarCsv(_anterior: Retorno, f: FormData): Promise<Retorno> {
  await exigirLogin();
  const arquivo = f.get("arquivo");
  if (!(arquivo instanceof File) || arquivo.size === 0) return { ok: false, mensagem: "Escolha o arquivo .csv exportado do Shopify." };
  try {
    const clientes = lerClientesCsv(await arquivo.text());
    if (clientes.length === 0) return { ok: false, mensagem: "Não achei nenhuma cliente no arquivo." };
    const r = await importarClientes(clientes);
    atualizar();
    return { ok: true, mensagem: `${r.atualizadas} atualizadas e ${r.novas} novas.` };
  } catch (e) {
    return { ok: false, mensagem: e instanceof Error ? e.message : "Não deu pra ler o arquivo." };
  }
}

// ---- Assinantes --------------------------------------------------------------

export async function criarAssinante(f: FormData) {
  await exigirLogin();
  const nome = texto(f, "nome");
  if (!nome) throw new Error("Escreva o nome da assinante.");
  const a = await prisma.ubAssinante.create({
    data: {
      origem: "manual",
      nome,
      email: texto(f, "email"),
      telefone: texto(f, "telefone"),
      endereco: texto(f, "endereco"),
      plano: texto(f, "plano") ?? "Unica Box (pix)",
      valor: valorEmReais(f, "valor"),
      tamanho: texto(f, "tamanho"),
      formato: texto(f, "formato"),
      desde: data(f, "desde") ?? new Date(),
    },
  });
  atualizar();
  redirect(`/unicabox/assinantes/${a.id}`);
}

export async function salvarAssinante(id: string, f: FormData) {
  await exigirLogin();
  const atual = await prisma.ubAssinante.findUniqueOrThrow({ where: { id } });
  const status = umDe<UbStatusAssinante>(STATUS_ASSINANTE, texto(f, "status")) ?? atual.status;
  // Mudou o status a mao: trava, pro sync nao desfazer. "Destravar" devolve ao sync.
  const travado = f.get("destravar") ? false : atual.statusTravado || status !== atual.status;
  await prisma.ubAssinante.update({
    where: { id },
    data: {
      nome: texto(f, "nome") ?? atual.nome,
      email: texto(f, "email"),
      telefone: texto(f, "telefone"),
      endereco: texto(f, "endereco"),
      plano: texto(f, "plano"),
      valor: valorEmReais(f, "valor"),
      tamanho: texto(f, "tamanho"),
      formato: texto(f, "formato"),
      status,
      statusTravado: travado,
      pagaAdiantado: f.get("pagaAdiantado") === "on",
      personalizacao: texto(f, "personalizacao"),
      observacoes: texto(f, "observacoes"),
    },
  });
  await recalcularBoxes(id);
  atualizar();
}

export async function excluirAssinanteManual(id: string) {
  await exigirLogin();
  const a = await prisma.ubAssinante.findUniqueOrThrow({ where: { id } });
  if (a.origem !== "manual") throw new Error("Só dá pra excluir assinante cadastrada à mão.");
  await prisma.ubAssinante.delete({ where: { id } });
  atualizar();
  redirect("/unicabox/assinantes");
}

// ---- Cobrancas ----------------------------------------------------------------

// Pagamento por pix (ou qualquer um fora do Shopify/Mercado Pago).
export async function registrarPagamento(assinanteId: string, f: FormData) {
  await exigirLogin();
  const quando = data(f, "data") ?? new Date();
  const box = texto(f, "box");
  const a = await prisma.ubAssinante.findUniqueOrThrow({ where: { id: assinanteId } });
  await prisma.ubCobranca.create({
    data: {
      assinanteId,
      origem: "manual",
      data: quando,
      mes: mesDe(quando),
      box: mesValido(box) ? box : null,
      boxTravada: mesValido(box),
      valor: valorEmReais(f, "valor") ?? Number(a.valor ?? 0),
      status: "paga",
      pedido: texto(f, "pedido") ?? "pix",
      observacoes: texto(f, "observacoes"),
    },
  });
  await recalcularBoxes(assinanteId);
  atualizar();
}

// Escolher a mao qual box um pagamento cobre ("" = volta pro automatico).
// Os pagamentos seguintes da assinante andam a partir desse.
export async function escolherBox(id: string, f: FormData) {
  await exigirLogin();
  const box = texto(f, "box");
  const c = await prisma.ubCobranca.update({
    where: { id },
    data: mesValido(box) ? { box, boxTravada: true } : { boxTravada: false },
  });
  await recalcularBoxes(c.assinanteId);
  atualizar();
}

export async function excluirCobrancaManual(id: string) {
  await exigirLogin();
  const c = await prisma.ubCobranca.findUniqueOrThrow({ where: { id } });
  if (c.origem !== "manual") throw new Error("Cobrança do Shopify ou do Mercado Pago vem do sync e não pode ser apagada aqui.");
  await prisma.ubCobranca.delete({ where: { id } });
  await recalcularBoxes(c.assinanteId);
  atualizar();
}

// ---- Edicoes -----------------------------------------------------------------

export async function criarEdicao(f: FormData) {
  await exigirLogin();
  const mes = texto(f, "mes");
  const tema = texto(f, "tema");
  if (!mesValido(mes)) throw new Error("Escolha o mês da edição.");
  if (!tema) throw new Error("Escreva o tema da edição.");
  const existente = await prisma.ubEdicao.findUnique({ where: { mes } });
  const e = existente ?? (await prisma.ubEdicao.create({ data: { mes, tema } }));
  atualizar();
  redirect(`/unicabox/edicoes/${e.id}`);
}

export async function salvarEdicao(id: string, f: FormData) {
  await exigirLogin();
  const atual = await prisma.ubEdicao.findUniqueOrThrow({ where: { id } });
  await prisma.ubEdicao.update({
    where: { id },
    data: {
      tema: texto(f, "tema") ?? atual.tema,
      descricao: texto(f, "descricao"),
      status: umDe<UbStatusEdicao>(STATUS_EDICAO, texto(f, "status")) ?? atual.status,
      dataEnvio: data(f, "dataEnvio"),
      guiaUrl: texto(f, "guiaUrl"),
      observacoes: texto(f, "observacoes"),
    },
  });
  atualizar();
}

export async function excluirEdicao(id: string) {
  await exigirLogin();
  await prisma.ubEdicao.delete({ where: { id } });
  atualizar();
  redirect("/unicabox/edicoes");
}

function dadosItem(f: FormData) {
  return {
    nome: texto(f, "nome") ?? "Item",
    tipo: texto(f, "tipo"),
    fornecedor: texto(f, "fornecedor"),
    custoUnitario: valorEmReais(f, "custoUnitario"),
    porCaixa: Math.max(1, Math.round(numero(f, "porCaixa") ?? 1)),
    prazo: data(f, "prazo"),
    etapa: umDe<UbEtapaItem>(ETAPAS_ITEM, texto(f, "etapa")) ?? "curadoria",
    observacoes: texto(f, "observacoes"),
  };
}

export async function adicionarItem(edicaoId: string, f: FormData) {
  await exigirLogin();
  if (!texto(f, "nome")) throw new Error("Escreva o nome do item.");
  const ultimo = await prisma.ubItem.findFirst({ where: { edicaoId }, orderBy: { posicao: "desc" } });
  await prisma.ubItem.create({ data: { edicaoId, posicao: (ultimo?.posicao ?? 0) + 1, ...dadosItem(f) } });
  atualizar();
}

export async function salvarItem(id: string, f: FormData) {
  await exigirLogin();
  await prisma.ubItem.update({ where: { id }, data: dadosItem(f) });
  atualizar();
}

export async function excluirItem(id: string) {
  await exigirLogin();
  await prisma.ubItem.delete({ where: { id } });
  atualizar();
}

// ---- Envios ------------------------------------------------------------------

// Monta a lista da edicao: assinantes ativas + quem tem pagamento que cobre
// a box desse mes (mesmo se estiver pausada agora). Quem ja esta na lista nao duplica.
export async function gerarEnvios(edicaoId: string) {
  await exigirLogin();
  const edicao = await prisma.ubEdicao.findUniqueOrThrow({ where: { id: edicaoId } });
  const candidatas = await prisma.ubAssinante.findMany({
    where: { OR: [{ status: "ativa" }, { cobrancas: { some: { box: edicao.mes, status: "paga" } } }] },
    select: { id: true },
  });
  await prisma.ubEnvio.createMany({
    data: candidatas.map((a) => ({ edicaoId, assinanteId: a.id })),
    skipDuplicates: true,
  });
  atualizar();
}

export async function adicionarEnvio(edicaoId: string, f: FormData) {
  await exigirLogin();
  const assinanteId = texto(f, "assinanteId");
  if (!assinanteId) return;
  await prisma.ubEnvio.createMany({ data: [{ edicaoId, assinanteId }], skipDuplicates: true });
  atualizar();
}

export async function salvarEnvio(id: string, f: FormData) {
  await exigirLogin();
  const atual = await prisma.ubEnvio.findUniqueOrThrow({ where: { id } });
  const etapa = umDe<UbEtapaEnvio>(ETAPAS_ENVIO, texto(f, "etapa")) ?? atual.etapa;
  const ordem = ETAPAS_ENVIO.map((e) => e.valor);
  const passou = (e: UbEtapaEnvio) => ordem.indexOf(etapa) >= ordem.indexOf(e);
  await prisma.ubEnvio.update({
    where: { id },
    data: {
      etapa,
      rastreio: texto(f, "rastreio"),
      notaFiscal: f.get("notaFiscal") === "on" || Boolean(texto(f, "notaNumero")),
      notaNumero: texto(f, "notaNumero"),
      observacoes: texto(f, "observacoes"),
      despachadoEm: passou("despachada") ? (atual.despachadoEm ?? new Date()) : null,
      entregueEm: passou("entregue") ? (atual.entregueEm ?? new Date()) : null,
    },
  });
  atualizar();
}

export async function excluirEnvio(id: string) {
  await exigirLogin();
  await prisma.ubEnvio.delete({ where: { id } });
  atualizar();
}
