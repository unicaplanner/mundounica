-- Tarefas (organizador): cria a tabela "Tarefa" e o tipo "TarefaStatus" no
-- schema financeiro (producao). Nao altera nem apaga dado nenhum.
--
-- Tudo aqui leva o nome do schema (financeiro."Tarefa"), entao funciona igual
-- no SQL Editor do Supabase e no `npx prisma db execute`. A primeira versao
-- deste arquivo nao levava, e no SQL Editor a tabela foi parar no schema
-- public, onde o site nao enxerga.
--
-- Pode rodar mais de uma vez: se a tabela ja estiver no financeiro, nao faz
-- nada; se tiver caido no public, move para o financeiro.
-- No SQL Editor, se aparecer o aviso de RLS, escolha "Run without RLS": o
-- proprio arquivo liga o RLS no fim.

-- Move o que tiver sido criado no public por engano.
DO $$
BEGIN
  IF to_regclass('public."Tarefa"') IS NOT NULL AND to_regclass('financeiro."Tarefa"') IS NULL THEN
    ALTER TABLE public."Tarefa" SET SCHEMA financeiro;
  END IF;
  IF EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'TarefaStatus' AND n.nspname = 'public')
     AND NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'TarefaStatus' AND n.nspname = 'financeiro') THEN
    ALTER TYPE public."TarefaStatus" SET SCHEMA financeiro;
  END IF;
END $$;

-- CreateEnum
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type t JOIN pg_namespace n ON n.oid = t.typnamespace WHERE t.typname = 'TarefaStatus' AND n.nspname = 'financeiro') THEN
    CREATE TYPE financeiro."TarefaStatus" AS ENUM ('a_fazer', 'em_andamento', 'concluido');
  END IF;
END $$;

-- CreateTable
CREATE TABLE IF NOT EXISTS financeiro."Tarefa" (
    "id" TEXT NOT NULL,
    "titulo" TEXT NOT NULL,
    "descricao" TEXT,
    "categoria" TEXT NOT NULL,
    "tags" TEXT[],
    "status" financeiro."TarefaStatus" NOT NULL DEFAULT 'a_fazer',
    "prazo" DATE,
    "link" TEXT,
    "checklist" JSONB,
    "concluidaEm" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Tarefa_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Tarefa_status_idx" ON financeiro."Tarefa"("status");

-- CreateIndex
CREATE INDEX IF NOT EXISTS "Tarefa_prazo_idx" ON financeiro."Tarefa"("prazo");

-- O site acessa pelo Prisma, que nao passa pelo RLS; ligar so fecha o acesso
-- pela API publica do Supabase.
ALTER TABLE financeiro."Tarefa" ENABLE ROW LEVEL SECURITY;

-- Conferencia: tem que voltar uma linha so, financeiro | Tarefa.
SELECT table_schema, table_name FROM information_schema.tables WHERE table_name = 'Tarefa';
