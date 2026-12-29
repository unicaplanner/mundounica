import { createHash, timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { paraTexto } from "@/lib/financeiro/valores";

// Avisos da conversa de anuncios (Claude Code, no computador da Lari) pro
// Escritorio. Quem chama nao tem login, entao o proxy deixa passar e a
// protecao e a senha no cabecalho x-token. Aqui fica so a impressao digital
// (SHA-256) dela; a senha em si mora em "MKT IA UP/escritorio/.senha".
// So le e grava tarefas cujo id comeca com "ads-".
const SENHA_SHA256 = "14639700143f2217673c0f3c5e13d64a75c0e45d2f18aa9f3267bfb2d6de2cdb";

const PREFIXO = "ads-";
const ESTADOS = ["a_fazer", "trabalhando", "precisa_ok", "concluido"] as const;
type Estado = (typeof ESTADOS)[number];

function autorizado(req: Request) {
  const hash = createHash("sha256").update(req.headers.get("x-token") ?? "").digest();
  return timingSafeEqual(hash, Buffer.from(SENHA_SHA256, "hex"));
}

const negado = () => NextResponse.json({ erro: "Senha inválida." }, { status: 401 });
const invalido = (erro: string) => NextResponse.json({ erro }, { status: 400 });

export async function GET(req: Request) {
  if (!autorizado(req)) return negado();
  const linhas = await prisma.tarefa.findMany({ where: { id: { startsWith: PREFIXO }, status: { not: "concluido" } } });
  return NextResponse.json({
    tarefas: linhas.map((t) => ({
      chave: t.id.slice(PREFIXO.length),
      titulo: t.titulo,
      estado: t.tags.includes("aprovacao") ? "precisa_ok" : t.status === "em_andamento" ? "trabalhando" : "a_fazer",
      prazo: t.prazo?.toISOString().slice(0, 10) ?? null,
    })),
  });
}

export async function POST(req: Request) {
  if (!autorizado(req)) return negado();

  let body: { tarefas?: unknown };
  try {
    body = await req.json();
  } catch {
    return invalido("Corpo inválido.");
  }
  if (!Array.isArray(body?.tarefas) || body.tarefas.length === 0 || body.tarefas.length > 30) {
    return invalido("Mande de 1 a 30 tarefas.");
  }

  // Confere tudo antes de gravar qualquer coisa.
  const gravar = [];
  for (const item of body.tarefas as Record<string, unknown>[]) {
    const chave = String(item?.chave ?? "");
    const titulo = paraTexto(item?.titulo, 200);
    const estado = String(item?.estado ?? "a_fazer") as Estado;
    const prazo = item?.prazo ? String(item.prazo) : null;
    if (!/^[a-z0-9-]{1,60}$/.test(chave)) return invalido("Chave inválida (use letras minúsculas, números e hífen).");
    if (!titulo) return invalido(`Falta o título de ${chave}.`);
    if (!ESTADOS.includes(estado)) return invalido(`Estado inválido em ${chave}.`);
    const data = prazo ? new Date(`${prazo}T00:00:00Z`) : null;
    if (data && (!/^\d{4}-\d{2}-\d{2}$/.test(prazo!) || Number.isNaN(data.getTime()))) {
      return invalido(`Prazo inválido em ${chave}.`);
    }
    const dados = {
      titulo,
      descricao: paraTexto(item.descricao, 2000),
      categoria: "anuncios",
      tags: estado === "precisa_ok" ? ["aprovacao"] : [],
      status: estado === "concluido" ? ("concluido" as const) : estado === "trabalhando" ? ("em_andamento" as const) : ("a_fazer" as const),
      prazo: data,
      concluidaEm: estado === "concluido" ? new Date() : null,
    };
    const id = PREFIXO + chave;
    gravar.push(prisma.tarefa.upsert({ where: { id }, create: { id, ...dados }, update: dados }));
  }
  await prisma.$transaction(gravar);
  return NextResponse.json({ ok: true, gravadas: gravar.length });
}
