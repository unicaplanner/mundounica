import Link from "next/link";
import { mesPorExtenso, somarMes } from "@/lib/unicabox/meta";

export function SeletorMes({ mes, base }: { mes: string; base: string }) {
  return (
    <div className="flex items-center gap-2">
      <Link href={`${base}?mes=${somarMes(mes, -1)}`} className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-ink/70 hover:bg-border" aria-label="Mês anterior">
        ←
      </Link>
      <span className="min-w-32 text-center font-serif text-lg font-semibold text-ink">{mesPorExtenso(mes)}</span>
      <Link href={`${base}?mes=${somarMes(mes, 1)}`} className="rounded-full bg-accent-soft px-2.5 py-1 text-xs font-semibold text-ink/70 hover:bg-border" aria-label="Próximo mês">
        →
      </Link>
    </div>
  );
}

export function Etiqueta({ children, cor = "bg-accent-soft text-ink/70" }: { children: React.ReactNode; cor?: string }) {
  return <span className={`inline-flex items-center whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${cor}`}>{children}</span>;
}

export function Bloco({ titulo, children, acao }: { titulo: string; children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-serif text-lg font-semibold text-ink">{titulo}</h2>
        {acao}
      </div>
      {children}
    </section>
  );
}

export function Numero({ rotulo, valor, detalhe }: { rotulo: string; valor: React.ReactNode; detalhe?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-border bg-card px-4 py-3">
      <p className="text-xs text-muted">{rotulo}</p>
      <p className="mt-0.5 font-serif text-2xl font-semibold text-ink">{valor}</p>
      {detalhe && <p className="mt-0.5 text-xs text-muted">{detalhe}</p>}
    </div>
  );
}

export const COR_ORIGEM: Record<string, string> = {
  shopify: "bg-ok-soft text-ok",
  mercadopago: "bg-azul-soft text-azul",
  manual: "bg-rosa-soft text-rosa",
};
