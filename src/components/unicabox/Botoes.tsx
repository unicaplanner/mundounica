"use client";

import { useActionState, useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { importarCsv, sincronizar, type Retorno } from "@/app/unicabox/actions";
import type { ResultadoSync } from "@/lib/unicabox/sync";

export const botao =
  "inline-flex items-center justify-center rounded-full bg-ink px-4 py-1.5 text-xs font-semibold text-background hover:bg-ink/85 disabled:opacity-50";
export const botaoLeve =
  "inline-flex items-center justify-center rounded-full bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-ink/80 hover:bg-border disabled:opacity-50";
export const campo =
  "w-full rounded-lg border border-border bg-card px-2.5 py-1.5 text-sm text-ink focus:border-accent-ink focus:outline-none";

// Botao de enviar com "Salvando..." enquanto o servidor grava.
export function Enviar({ children = "Salvar", leve = false }: { children?: React.ReactNode; leve?: boolean }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" disabled={pending} className={leve ? botaoLeve : botao}>
      {pending ? "Salvando…" : children}
    </button>
  );
}

// Excluir pede confirmacao antes de enviar o formulario.
export function Excluir({ pergunta, children = "Excluir" }: { pergunta: string; children?: React.ReactNode }) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      onClick={(e) => {
        if (!confirm(pergunta)) e.preventDefault();
      }}
      className="text-xs font-semibold text-alerta hover:underline disabled:opacity-50"
    >
      {children}
    </button>
  );
}

function resumo(r: ResultadoSync): { ok: boolean; texto: string } {
  const partes: string[] = [];
  let ok = true;
  if (r.shopify.erro) {
    ok = false;
    partes.push(`Shopify: erro (${r.shopify.erro.slice(0, 140)})`);
  } else partes.push(`Shopify: ${r.shopify.assinantes} assinantes, ${r.shopify.cobrancas} pedidos`);
  if (r.mercadoPago.desligado) partes.push("Mercado Pago: falta a chave MP_ACCESS_TOKEN");
  else if (r.mercadoPago.erro) {
    ok = false;
    partes.push(`Mercado Pago: erro (${r.mercadoPago.erro.slice(0, 140)})`);
  } else partes.push(`Mercado Pago: ${r.mercadoPago.assinantes} assinaturas, ${r.mercadoPago.cobrancas} cobranças`);
  return { ok, texto: partes.join(" · ") };
}

export function SincronizarBotao() {
  const [pendente, iniciar] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; texto: string } | null>(null);
  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        disabled={pendente}
        className={botao}
        onClick={() =>
          iniciar(async () => {
            setMsg(null);
            try {
              setMsg(resumo(await sincronizar()));
            } catch (e) {
              setMsg({ ok: false, texto: e instanceof Error ? e.message : "Não deu pra sincronizar." });
            }
          })
        }
      >
        {pendente ? "Buscando no Shopify e no Mercado Pago…" : "Sincronizar agora"}
      </button>
      {msg && <span className={`text-xs ${msg.ok ? "text-ok" : "text-alerta"}`}>{msg.texto}</span>}
    </div>
  );
}

export function ImportarCsv() {
  const [estado, acao] = useActionState<Retorno, FormData>(importarCsv, null);
  return (
    <form action={acao} className="flex flex-wrap items-center gap-2">
      <input type="file" name="arquivo" accept=".csv,text/csv" className="max-w-full text-xs text-muted file:mr-2 file:rounded-full file:border-0 file:bg-accent-soft file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-ink" />
      <Enviar leve>Importar CSV</Enviar>
      {estado && <span className={`text-xs ${estado.ok ? "text-ok" : "text-alerta"}`}>{estado.mensagem}</span>}
    </form>
  );
}
