-- Unica Box (11/12): assinantes (Shopify/Seal, Mercado Pago, pix), cobrancas,
-- edicoes com itens e custos, envios. So cria tabelas novas (prefixo Ub).
-- Rodar UMA vez em producao (?schema=financeiro):
--   npx prisma db execute --file prisma/sql/2026-12-11-unicabox.sql

-- CreateEnum
CREATE TYPE "UbOrigem" AS ENUM ('shopify', 'mercadopago', 'manual');

-- CreateEnum
CREATE TYPE "UbStatusAssinante" AS ENUM ('ativa', 'pausada', 'cancelada');

-- CreateEnum
CREATE TYPE "UbStatusCobranca" AS ENUM ('paga', 'pendente', 'falhou', 'estornada');

-- CreateEnum
CREATE TYPE "UbStatusEdicao" AS ENUM ('planejando', 'producao', 'montagem', 'enviada', 'encerrada');

-- CreateEnum
CREATE TYPE "UbEtapaItem" AS ENUM ('curadoria', 'orcamento', 'arte', 'impressao', 'pronto');

-- CreateEnum
CREATE TYPE "UbEtapaEnvio" AS ENUM ('aguardando', 'montada', 'despachada', 'entregue');

-- CreateTable
CREATE TABLE "UbAssinante" (
    "id" TEXT NOT NULL,
    "origem" "UbOrigem" NOT NULL,
    "externoId" TEXT,
    "sealId" TEXT,
    "nome" TEXT NOT NULL,
    "email" TEXT,
    "telefone" TEXT,
    "endereco" TEXT,
    "plano" TEXT,
    "valor" DECIMAL(10,2),
    "tamanho" TEXT,
    "formato" TEXT,
    "status" "UbStatusAssinante" NOT NULL DEFAULT 'ativa',
    "statusTravado" BOOLEAN NOT NULL DEFAULT false,
    "pagaAdiantado" BOOLEAN NOT NULL DEFAULT false,
    "desde" TIMESTAMP(3),
    "proximaCobranca" TIMESTAMP(3),
    "personalizacao" TEXT,
    "observacoes" TEXT,
    "sincronizadoEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UbAssinante_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UbCobranca" (
    "id" TEXT NOT NULL,
    "assinanteId" TEXT NOT NULL,
    "origem" "UbOrigem" NOT NULL,
    "externoId" TEXT,
    "data" TIMESTAMP(3) NOT NULL,
    "mes" TEXT NOT NULL,
    "valor" DECIMAL(10,2) NOT NULL,
    "status" "UbStatusCobranca" NOT NULL DEFAULT 'paga',
    "pedido" TEXT,
    "observacoes" TEXT,
    "box" TEXT,
    "boxTravada" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UbCobranca_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UbEdicao" (
    "id" TEXT NOT NULL,
    "mes" TEXT NOT NULL,
    "tema" TEXT NOT NULL,
    "descricao" TEXT,
    "status" "UbStatusEdicao" NOT NULL DEFAULT 'planejando',
    "dataEnvio" TIMESTAMP(3),
    "guiaUrl" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UbEdicao_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UbItem" (
    "id" TEXT NOT NULL,
    "edicaoId" TEXT NOT NULL,
    "nome" TEXT NOT NULL,
    "tipo" TEXT,
    "fornecedor" TEXT,
    "custoUnitario" DECIMAL(10,2),
    "porCaixa" INTEGER NOT NULL DEFAULT 1,
    "prazo" TIMESTAMP(3),
    "etapa" "UbEtapaItem" NOT NULL DEFAULT 'curadoria',
    "observacoes" TEXT,
    "posicao" INTEGER NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UbItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UbEnvio" (
    "id" TEXT NOT NULL,
    "edicaoId" TEXT NOT NULL,
    "assinanteId" TEXT NOT NULL,
    "etapa" "UbEtapaEnvio" NOT NULL DEFAULT 'aguardando',
    "rastreio" TEXT,
    "despachadoEm" TIMESTAMP(3),
    "entregueEm" TIMESTAMP(3),
    "notaFiscal" BOOLEAN NOT NULL DEFAULT false,
    "notaNumero" TEXT,
    "observacoes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "UbEnvio_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "UbAssinante_status_idx" ON "UbAssinante"("status");

-- CreateIndex
CREATE UNIQUE INDEX "UbAssinante_origem_externoId_key" ON "UbAssinante"("origem", "externoId");

-- CreateIndex
CREATE INDEX "UbCobranca_assinanteId_idx" ON "UbCobranca"("assinanteId");

-- CreateIndex
CREATE INDEX "UbCobranca_mes_idx" ON "UbCobranca"("mes");

-- CreateIndex
CREATE INDEX "UbCobranca_box_idx" ON "UbCobranca"("box");

-- CreateIndex
CREATE UNIQUE INDEX "UbCobranca_origem_externoId_key" ON "UbCobranca"("origem", "externoId");

-- CreateIndex
CREATE UNIQUE INDEX "UbEdicao_mes_key" ON "UbEdicao"("mes");

-- CreateIndex
CREATE INDEX "UbItem_edicaoId_idx" ON "UbItem"("edicaoId");

-- CreateIndex
CREATE INDEX "UbEnvio_assinanteId_idx" ON "UbEnvio"("assinanteId");

-- CreateIndex
CREATE UNIQUE INDEX "UbEnvio_edicaoId_assinanteId_key" ON "UbEnvio"("edicaoId", "assinanteId");

-- AddForeignKey
ALTER TABLE "UbCobranca" ADD CONSTRAINT "UbCobranca_assinanteId_fkey" FOREIGN KEY ("assinanteId") REFERENCES "UbAssinante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UbItem" ADD CONSTRAINT "UbItem_edicaoId_fkey" FOREIGN KEY ("edicaoId") REFERENCES "UbEdicao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UbEnvio" ADD CONSTRAINT "UbEnvio_edicaoId_fkey" FOREIGN KEY ("edicaoId") REFERENCES "UbEdicao"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UbEnvio" ADD CONSTRAINT "UbEnvio_assinanteId_fkey" FOREIGN KEY ("assinanteId") REFERENCES "UbAssinante"("id") ON DELETE CASCADE ON UPDATE CASCADE;

