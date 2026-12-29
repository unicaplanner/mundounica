"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { AGENTES, type Estado, type Mesa } from "@/lib/escritorio/agentes";
import { avatarSvg, type Cara } from "./avatar";
import css from "./escritorio.module.css";
import { SalaProducao } from "./SalaProducao";

const ATUALIZAR_MS = 90_000;

const ESTADOS: Record<Estado, { cara: Cara; texto: string; classe: string }> = {
  waiting: { cara: "ok", texto: "Precisa do seu OK", classe: "bg-atencao-soft text-atencao" },
  working: { cara: "feliz", texto: "Trabalhando", classe: "bg-ok-soft text-ok" },
  idle: { cara: "sono", texto: "Descansando", classe: "bg-accent-soft text-muted" },
};

function Avatar({ nome, estado, className }: { nome: string; estado: Estado; className: string }) {
  return (
    <div className={`${css.avatar} ${className}`} dangerouslySetInnerHTML={{ __html: avatarSvg(nome, ESTADOS[estado].cara) }} />
  );
}

function Selo({ estado }: { estado: Estado }) {
  return (
    <span className={`inline-block rounded-full px-3 py-1 text-xs font-semibold ${ESTADOS[estado].classe}`}>
      {ESTADOS[estado].texto}
    </span>
  );
}

function Bilhete({ mesa, vazio }: { mesa: Mesa; vazio?: string }) {
  if (mesa.itens.length === 0) return <p className="mt-3 text-xs text-muted">{vazio ?? "Tudo em dia."}</p>;
  return (
    <div className="mt-3 border-t border-dashed border-border pt-2 text-left">
      <ul className="space-y-1">
        {mesa.itens.map((t) => (
          <li key={t.id} className="text-xs">
            <Link
              href={t.href}
              target={t.externo ? "_blank" : undefined}
              className="flex items-baseline justify-between gap-2 text-ink hover:underline"
            >
              <span className="truncate" title={t.titulo}>
                {t.titulo}
              </span>
              {t.prazo && <span className="shrink-0 text-muted">{t.prazo}</span>}
            </Link>
          </li>
        ))}
      </ul>
      {mesa.total > mesa.itens.length && (
        <Link href="/tarefas" className="mt-1 inline-block text-xs text-muted underline hover:text-ink">
          + {mesa.total - mesa.itens.length} em Tarefas
        </Link>
      )}
    </div>
  );
}

export function Escritorio({ gerente, equipe, emRecesso }: { gerente: Mesa; equipe: Mesa[]; emRecesso: boolean }) {
  const router = useRouter();

  useEffect(() => {
    const atualizar = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(atualizar, ATUALIZAR_MS);
    document.addEventListener("visibilitychange", atualizar);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", atualizar);
    };
  }, [router]);

  return (
    <section aria-label="A equipe de hoje" className={css.pagina}>
      <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className={`${css.titulo} font-serif text-2xl font-semibold text-ink`}>a equipe de hoje</h2>
        <p className="rounded-full bg-atencao-soft px-4 py-2 text-sm font-semibold text-atencao">
          {gerente.ok} esperando seu OK ♡
        </p>
      </div>

      <article className={`${css.cartao} mb-8 flex flex-col items-center gap-4 p-5 text-center sm:flex-row sm:text-left`}>
        <span className={css.fita} style={{ background: "#6f6259" }} />
        <Avatar nome="Dona do Marketing" estado={gerente.estado} className="w-36 shrink-0" />
        <div className="min-w-0 flex-1 self-stretch">
          <h3 className="font-serif text-xl font-semibold text-ink">Dona do Marketing</h3>
          <p className="mb-2 text-xs text-muted">
            Gerente · {gerente.total} pendências abertas, {gerente.hoje} pra hoje
          </p>
          <Selo estado={gerente.estado} />
          <Bilhete mesa={gerente} />
        </div>
      </article>

      <ul className="grid gap-x-5 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
        {AGENTES.map((a, i) => (
          <li key={a.nome} className={`${css.cartao} ${css.adesivo} min-w-0 p-4 text-center`}>
            <span className={css.fita} style={{ background: a.fita }} />
            <Avatar nome={a.nome} estado={equipe[i].estado} className="mx-auto w-32" />
            <h3 className="mt-1 font-serif text-lg font-semibold text-ink">{a.nome}</h3>
            <p className="mb-2 text-xs text-muted">{a.papel}</p>
            <Selo estado={equipe[i].estado} />
            <Bilhete mesa={equipe[i]} vazio={a.vazio} />
          </li>
        ))}
      </ul>

      <SalaProducao emRecesso={emRecesso} />
    </section>
  );
}
