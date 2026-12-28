import { prisma } from "@/lib/db";

// Importa o CSV que o Shopify exporta de um segmento de clientes
// (Clientes > segmento "Assinantes Unica Box" > Exportar). E o unico jeito
// de trazer nome, e-mail, telefone e endereco: o token do Hub nao le dado
// pessoal da cliente. Casa pela coluna "Customer ID" com o id que o sync
// grava; quem ainda nao existe entra como assinante do Shopify.

export interface ClienteImportado {
  id: string;
  nome: string;
  email: string | null;
  telefone: string | null;
  endereco: string | null;
}

// CSV com aspas, virgula dentro de aspas e quebra de linha dentro de aspas.
export function lerCsv(texto: string): string[][] {
  const linhas: string[][] = [];
  let campo = "";
  let linha: string[] = [];
  let aspas = false;
  const t = texto.replace(/^﻿/, "");
  for (let i = 0; i < t.length; i += 1) {
    const c = t[i];
    if (aspas) {
      if (c === '"' && t[i + 1] === '"') {
        campo += '"';
        i += 1;
      } else if (c === '"') aspas = false;
      else campo += c;
    } else if (c === '"') aspas = true;
    else if (c === ",") {
      linha.push(campo);
      campo = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && t[i + 1] === "\n") i += 1;
      linha.push(campo);
      if (linha.some((x) => x.trim())) linhas.push(linha);
      linha = [];
      campo = "";
    } else campo += c;
  }
  linha.push(campo);
  if (linha.some((x) => x.trim())) linhas.push(linha);
  return linhas;
}

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").trim().toLowerCase();

export function lerClientesCsv(texto: string): ClienteImportado[] {
  const [cabecalho, ...linhas] = lerCsv(texto);
  if (!cabecalho) return [];
  const cab = cabecalho.map(norm);
  const col = (...nomes: string[]) => cab.findIndex((c) => nomes.includes(c));

  const iId = col("customer id", "id do cliente", "id");
  const iPrimeiro = col("first name", "nome");
  const iUltimo = col("last name", "sobrenome");
  const iEmail = col("email", "e-mail");
  const iTel = col("phone", "telefone", "default address phone");
  const iEnd1 = col("default address address1", "address1", "endereco 1", "endereco");
  const iEnd2 = col("default address address2", "address2", "endereco 2");
  const iCidade = col("default address city", "city", "cidade");
  const iUf = col("default address province code", "province code", "estado");
  const iCep = col("default address zip", "zip", "cep");
  if (iId < 0) throw new Error('O arquivo não tem a coluna "Customer ID". Exporte o segmento pelo Shopify sem mudar as colunas.');

  const v = (l: string[], i: number) => (i >= 0 ? (l[i] ?? "").trim() : "");
  return linhas
    .map((l) => {
      const id = v(l, iId).replace(/^'/, "").replace(/\D/g, "");
      const nome = [v(l, iPrimeiro), v(l, iUltimo)].filter(Boolean).join(" ");
      const cidadeUf = [v(l, iCidade), v(l, iUf)].filter(Boolean).join("/");
      const endereco = [v(l, iEnd1), v(l, iEnd2), cidadeUf, v(l, iCep).replace(/^'/, "")].filter(Boolean).join(" - ");
      return {
        id,
        nome: nome || v(l, iEmail) || `Cliente Shopify ${id.slice(-5)}`,
        email: v(l, iEmail) || null,
        telefone: v(l, iTel).replace(/^'/, "") || null,
        endereco: endereco || null,
      };
    })
    .filter((c) => c.id);
}

// Mesmo primeiro nome e o ultimo nome de uma aparece no nome da outra
// (sem acento e sem espaco): "Júlia Souza" casa com "Julia Ramos Lima
// Souza" e "Clara Dias Melo" com "Clara DiasMelo".
function mesmoNome(a: string, b: string): boolean {
  const pa = norm(a).split(/\s+/).filter(Boolean);
  const pb = norm(b).split(/\s+/).filter(Boolean);
  if (pa.length < 2 || pb.length < 2 || pa[0] !== pb[0]) return false;
  const juntoA = pa.join("");
  const juntoB = pb.join("");
  return juntoB.includes(pa[pa.length - 1]) || juntoA.includes(pb[pb.length - 1]);
}

export async function importarClientes(clientes: ClienteImportado[]) {
  let atualizadas = 0;
  let novas = 0;
  const outras = await prisma.ubAssinante.findMany({
    where: { origem: { not: "shopify" } },
    select: { id: true, nome: true, email: true, endereco: true, telefone: true },
  });

  for (const c of clientes) {
    // A mesma pessoa pode ter assinado pelo Shopify e depois pelo Mercado
    // Pago (ou pix): completa essas fichas tambem, sem trocar o nome delas.
    const mesmas = outras.filter(
      (o) => (c.email && o.email && norm(o.email) === norm(c.email)) || mesmoNome(o.nome, c.nome)
    );
    for (const m of mesmas) {
      await prisma.ubAssinante.update({
        where: { id: m.id },
        data: { email: m.email ?? c.email, telefone: m.telefone ?? c.telefone, endereco: c.endereco ?? m.endereco },
      });
    }

    const existente = await prisma.ubAssinante.findUnique({
      where: { origem_externoId: { origem: "shopify", externoId: c.id } },
    });
    if (existente) {
      await prisma.ubAssinante.update({
        where: { id: existente.id },
        data: { nome: c.nome, email: c.email, telefone: c.telefone, endereco: c.endereco ?? existente.endereco },
      });
      atualizadas += 1;
      continue;
    }

    // Cliente do segmento sem pedido da Box no Shopify: quase sempre paga
    // pelo Mercado Pago ou pix. Se ja completou a ficha de la, nao duplica.
    if (mesmas.length > 0) {
      atualizadas += 1;
      continue;
    }

    await prisma.ubAssinante.create({
      data: {
        origem: "shopify",
        externoId: c.id,
        plano: "Unica Box",
        nome: c.nome,
        email: c.email,
        telefone: c.telefone,
        endereco: c.endereco,
        status: "pausada",
        observacoes: "Veio do segmento Assinantes Unica Box, sem pedido da Box no Shopify. Confira como ela paga.",
      },
    });
    novas += 1;
  }
  return { atualizadas, novas };
}
