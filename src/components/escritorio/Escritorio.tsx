"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { AGENTES, GERENTE, type Estado, type Mesa } from "@/lib/escritorio/agentes";
import { avatarSvg, type Cara } from "./avatar";
import css from "./escritorio.module.css";
import { Sala } from "./Sala";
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
  const [aberto, setAberto] = useState<number | null>(null); // -1 = gerente
  const painel = useRef<HTMLDialogElement>(null);
  const ficha =
    aberto === null
      ? null
      : aberto < 0
        ? { ...GERENTE, mesa: gerente, vazio: undefined }
        : { ...AGENTES[aberto], mesa: equipe[aberto] };

  useEffect(() => {
    if (aberto !== null && !painel.current?.open) painel.current?.showModal();
  }, [aberto]);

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

      <Sala gerente={gerente} equipe={equipe} aoAbrir={setAberto} />

      <dialog
        ref={painel}
        className={css.painel}
        aria-labelledby="painel-nome"
        onClose={() => setAberto(null)}
        onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      >
        {ficha && (
          <div className="p-5 text-center">
            <form method="dialog" className="text-right">
              <button className="rounded-full bg-accent-soft px-3 py-1 text-xs font-semibold text-ink">Fechar</button>
            </form>
            <Avatar nome={ficha.nome} estado={ficha.mesa.estado} className="mx-auto w-44" />
            <h3 id="painel-nome" className="mt-2 font-serif text-2xl font-semibold text-ink">
              {ficha.nome}
            </h3>
            <p className="text-xs font-semibold uppercase tracking-wide text-muted">{ficha.papel}</p>
            <p className="mt-1 mb-3 text-sm text-ink">{ficha.bio}</p>
            <Selo estado={ficha.mesa.estado} />
            <Bilhete mesa={ficha.mesa} vazio={ficha.vazio} />
          </div>
        )}
      </dialog>

      <SalaProducao emRecesso={emRecesso} />
    </section>
  );
}
