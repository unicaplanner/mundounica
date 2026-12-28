"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/unicabox", label: "Visão do mês" },
  { href: "/unicabox/assinantes", label: "Assinantes" },
  { href: "/unicabox/edicoes", label: "Edições e envios" },
  { href: "/unicabox/cobrancas", label: "Cobranças" },
];

export function UnicaBoxNav({ portalUrl }: { portalUrl?: string }) {
  const pathname = usePathname();
  return (
    <nav className="mb-8 flex flex-wrap gap-2 border-b border-border pb-4">
      {ABAS.map((aba) => {
        const ativa = aba.href === "/unicabox" ? pathname === "/unicabox" : pathname.startsWith(aba.href);
        return (
          <Link
            key={aba.href}
            href={aba.href}
            aria-current={ativa ? "page" : undefined}
            className={`inline-flex items-center rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              ativa ? "bg-ink text-background" : "bg-accent-soft text-ink/70 hover:bg-border"
            }`}
          >
            {aba.label}
          </Link>
        );
      })}
      {portalUrl && (
        <a
          href={portalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center rounded-full bg-accent-soft px-3.5 py-1.5 text-xs font-semibold text-ink/70 hover:bg-border"
        >
          Portal da assinante ↗
        </a>
      )}
    </nav>
  );
}
