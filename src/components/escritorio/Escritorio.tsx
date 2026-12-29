"use client";

import { Press_Start_2P } from "next/font/google";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef } from "react";
import { AGENTES, type Estado, type Mesa } from "@/lib/escritorio/agentes";
import css from "./escritorio.module.css";

const pixel = Press_Start_2P({ weight: "400", subsets: ["latin"] });

const W = 320;
const H = 208;
const VELOCIDADE = 40; // pixels do desenho por segundo
const ATUALIZAR_MS = 90_000;

const COLX = [24, 120, 216];
const ROWY = [44, 112];
const HOMEX = [70, 108, 146, 184, 222, 260];

type Ponto = { x: number; y: number };

// Posicoes fixas de cada agente: mesa, cadeira, lugar no sofa e o caminho.
const LUGARES = AGENTES.map((_, i) => {
  const col = i % 3;
  const row = i < 3 ? 0 : 1;
  const mesa = { x: COLX[col], y: ROWY[row] };
  const cadeira = { x: mesa.x + 36, y: row === 0 ? 63 : 131 };
  const casa = { x: HOMEX[i], y: 162 + (i % 2) * 6 };
  const corredor = [104, 104, 200][col];
  const ida: Ponto[] =
    row === 1
      ? [{ x: cadeira.x, y: casa.y }, cadeira]
      : [{ x: corredor, y: casa.y }, { x: corredor, y: 94 }, { x: cadeira.x, y: 94 }, cadeira];
  return { mesa, cadeira, casa, ida };
});

type Boneco = { x: number; y: number; naMesa: boolean; caminho: Ponto[]; estado: Estado };

const PILL: Record<Estado, { texto: string; classe: string }> = {
  waiting: { texto: "Precisa do seu OK", classe: "bg-atencao-soft text-atencao" },
  working: { texto: "Na mesa", classe: "bg-ok-soft text-ok" },
  idle: { texto: "No sofá", classe: "bg-accent-soft text-muted" },
};

function desenharFundo() {
  const fundo = document.createElement("canvas");
  fundo.width = W;
  fundo.height = H;
  const g = fundo.getContext("2d")!;
  const r = (c: string, x: number, y: number, w: number, h: number) => {
    g.fillStyle = c;
    g.fillRect(x, y, w, h);
  };
  for (let y = 32; y < H; y += 16)
    for (let x = 0; x < W; x += 16) r(((x + y) / 16) % 2 ? "#2f2948" : "#2a2540", x, y, 16, 16);
  r("#3a3254", 0, 0, W, 32);
  r("#2a2340", 0, 28, W, 4);
  r("#4a4068", 0, 27, W, 1);
  for (const x of [40, 136, 232]) {
    r("#cfc4e8", x - 1, 5, 34, 18);
    r("#7fb0e6", x, 6, 32, 16);
    r("#a9d0f5", x, 6, 32, 5);
    r("#cfc4e8", x + 15, 6, 2, 16);
    r("#fff", x + 4, 8, 6, 2);
    r("#fff", x + 20, 12, 7, 2);
  }
  r("#5a5070", 296, 12, 16, 18);
  r("#3b3352", 298, 14, 12, 8);
  r("#ff8fb8", 302, 25, 4, 3);
  r("#e8e1f5", 299, 28, 10, 2);
  // tapete
  r("#473a68", 52, 152, 216, 56);
  r("#5a4a80", 52, 152, 216, 2);
  r("#5a4a80", 52, 206, 216, 2);
  r("#5a4a80", 52, 152, 2, 56);
  r("#5a4a80", 266, 152, 2, 56);
  // plantas
  for (const x of [4, 302]) {
    const y = 158;
    r("#3c9a5f", x, y, 14, 12);
    r("#58c07f", x + 2, y + 1, 4, 3);
    r("#58c07f", x + 8, y + 5, 4, 3);
    r("#2d7a49", x + 5, y + 8, 4, 4);
    r("#b0674a", x + 2, y + 12, 10, 8);
    r("#8a4d37", x + 2, y + 18, 10, 2);
  }
  // sofa
  r("#9b3f69", 92, 184, 6, 20);
  r("#9b3f69", 222, 184, 6, 20);
  r("#b3507c", 98, 182, 124, 8);
  r("#c8628f", 98, 190, 124, 14);
  r("#b3507c", 160, 190, 1, 14);
  r("#d77ba3", 100, 192, 58, 2);
  r("#d77ba3", 163, 192, 57, 2);
  // mesas
  LUGARES.forEach(({ mesa: { x, y } }, i) => {
    r("#6e452d", x, y, 64, 24);
    r("#8a5a3c", x, y, 64, 22);
    r("#a3704c", x, y, 64, 2);
    r("#6e452d", x + 2, y + 24, 4, 3);
    r("#6e452d", x + 58, y + 24, 4, 3);
    r("#cfc7e0", x + 36, y + 15, 18, 3);
    r("#f1ecf7", x + 57, y + 14, 4, 4);
    r("#8a4d37", x + 58, y + 15, 2, 2);
    r(AGENTES[i].cor, x + 3, y + 15, 30, 2);
  });
  return fundo;
}

export function Escritorio({ mesas }: { mesas: Mesa[] }) {
  const router = useRouter();
  const palco = useRef<HTMLDivElement>(null);
  const tela = useRef<HTMLCanvasElement>(null);
  const baloes = useRef<(HTMLDivElement | null)[]>([]);
  // O desenho le daqui; assim uma atualizacao nao manda ninguem de volta pro sofa.
  const dados = useRef(mesas);
  const bonecos = useRef<Boneco[]>(
    LUGARES.map((l) => ({ x: l.casa.x, y: l.casa.y, naMesa: false, caminho: [], estado: "idle" }))
  );

  useEffect(() => {
    dados.current = mesas;
  }, [mesas]);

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

  useEffect(() => {
    const ctx = tela.current!.getContext("2d")!;
    const area = palco.current!;
    const semMovimento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fundo = desenharFundo();
    const rect = (c: string, x: number, y: number, w: number, h: number) => {
      ctx.fillStyle = c;
      ctx.fillRect(Math.round(x), Math.round(y), w, h);
    };

    const escala = new ResizeObserver(() => area.style.setProperty("--s", (area.clientWidth / W).toFixed(3)));
    escala.observe(area);

    function mover(dt: number) {
      bonecos.current.forEach((b, i) => {
        const l = LUGARES[i];
        const estado = dados.current[i].estado;
        const querMesa = estado !== "idle";
        b.estado = estado;
        if (querMesa !== b.naMesa) {
          b.naMesa = querMesa;
          b.caminho = querMesa ? [...l.ida] : [...l.ida.slice(0, -1).reverse(), l.casa];
          if (semMovimento) {
            Object.assign(b, b.caminho[b.caminho.length - 1]);
            b.caminho = [];
          }
        }
        const alvo = b.caminho[0];
        if (!alvo) return;
        const dx = alvo.x - b.x;
        const dy = alvo.y - b.y;
        const d = Math.hypot(dx, dy);
        const passo = VELOCIDADE * dt;
        if (d <= passo) {
          b.x = alvo.x;
          b.y = alvo.y;
          b.caminho.shift();
        } else {
          b.x += (dx / d) * passo;
          b.y += (dy / d) * passo;
        }
      });
    }

    function monitor(i: number, t: number) {
      const b = bonecos.current[i];
      const { mesa } = LUGARES[i];
      const x = mesa.x + 38;
      const y = mesa.y + 3;
      const ligado = b.naMesa && !b.caminho.length;
      const espera = b.estado === "waiting";
      rect("#1b1826", x, y, 14, 10);
      rect(ligado ? (espera ? "#5a4a1f" : "#233a52") : "#262338", x + 1, y + 1, 12, 7);
      if (ligado) {
        const f = semMovimento ? 0 : Math.floor(t / 220);
        for (let k = 0; k < 3; k++) rect(espera ? "#ffc857" : AGENTES[i].cor, x + 2, y + 2 + k * 2, 4 + ((f + k * 3) % 6), 1);
      }
      rect("#1b1826", x + 5, y + 10, 4, 2);
    }

    // painel na parede: uma luz por agente com coisa pra fazer
    function painel(t: number) {
      rect("#cfc4e8", 84, 5, 46, 18);
      rect("#1b1826", 85, 6, 44, 16);
      rect("#2a3550", 86, 17, 42, 1);
      bonecos.current.forEach((b, i) => {
        const aceso = b.naMesa && (semMovimento || Math.floor(t / 300 + i) % 4 !== 0);
        rect(aceso ? AGENTES[i].cor : "#3a3452", 88 + i * 6, 12, 4, 4);
      });
    }

    function boneco(i: number, t: number) {
      const b = bonecos.current[i];
      const { cor, pele, cabelo } = AGENTES[i];
      const andando = b.caminho.length > 0;
      const sentado = b.naMesa && !andando;
      const balanco = !semMovimento && !b.naMesa && !andando ? Math.round(Math.sin(t / 520 + i * 1.7)) : 0;
      const x = Math.round(b.x);
      const y = Math.round(b.y) + balanco;
      rect("rgba(0,0,0,.25)", x, y + 11, 8, 2);
      if (sentado) rect("#3b3352", x - 1, y + 6, 10, 6);
      const passo = andando ? Math.floor(t / 140) % 2 : 0;
      rect("#2d2a3a", x + 1, y + 9, 2, 3 - (passo ? 1 : 0));
      rect("#2d2a3a", x + 5, y + 9, 2, 3 - (passo ? 0 : 1));
      rect(cor, x + 1, y + 5, 6, 5);
      rect(pele, x + 1, y, 6, 5);
      if (sentado) {
        rect(cabelo, x + 1, y, 6, 5);
        const tecla = !semMovimento && b.estado === "working" && Math.floor(t / 130) % 2 ? 1 : 0;
        rect(pele, x, y + 4 + tecla, 1, 2);
        rect(pele, x + 7, y + 5 - tecla, 1, 2);
      } else {
        rect(cabelo, x + 1, y, 6, 2);
        rect(cabelo, x + 1, y + 2, 1, 2);
        rect(cabelo, x + 6, y + 2, 1, 2);
        rect("#2a2236", x + 2, y + 3, 1, 1);
        rect("#2a2236", x + 5, y + 3, 1, 1);
        rect(pele, x, y + 6, 1, 3);
        rect(pele, x + 7, y + 6, 1, 3);
      }
    }

    function balao(i: number) {
      const el = baloes.current[i];
      if (!el) return;
      const b = bonecos.current[i];
      const texto = b.estado === "waiting" ? "Preciso do seu OK" : (dados.current[i].itens[0]?.titulo ?? "");
      el.className = b.naMesa ? `${css.bub} ${css.show} ${b.estado === "waiting" ? css.wait : ""}` : css.bub;
      if (el.textContent !== texto) el.textContent = texto;
      el.style.left = `${((b.x + 4) / W) * 100}%`;
      el.style.top = `${((b.y + 14) / H) * 100}%`;
    }

    let quadro = 0;
    let antes = performance.now();
    function desenhar(t: number) {
      mover(Math.min(0.05, Math.max(0, (t - antes) / 1000)));
      antes = t;
      ctx.drawImage(fundo, 0, 0);
      LUGARES.forEach((_, i) => monitor(i, t));
      painel(t);
      // quem esta mais embaixo e desenhado por cima
      bonecos.current
        .map((_, i) => i)
        .sort((a, b) => bonecos.current[a].y - bonecos.current[b].y)
        .forEach((i) => boneco(i, t));
      LUGARES.forEach((_, i) => balao(i));
      quadro = requestAnimationFrame(desenhar);
    }
    quadro = requestAnimationFrame(desenhar);
    return () => {
      cancelAnimationFrame(quadro);
      escala.disconnect();
    };
  }, []);

  const resumo = [
    { n: mesas.reduce((s, m) => s + m.total, 0), texto: "pendências abertas" },
    { n: mesas.reduce((s, m) => s + m.hoje, 0), texto: "pra hoje" },
    { n: mesas.reduce((s, m) => s + m.ok, 0), texto: "esperando seu OK" },
  ];

  return (
    <div className="space-y-4">
      <ul className="flex flex-wrap gap-3" aria-label="Resumo">
        {resumo.map((r) => (
          <li key={r.texto} className="min-w-32 rounded-2xl border border-border bg-card px-4 py-2">
            <span className="block text-xl font-semibold tabular-nums text-ink">{r.n}</span>
            <span className="text-xs text-muted">{r.texto}</span>
          </li>
        ))}
      </ul>

      <div className="grid items-start gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <section aria-label="Escritório virtual" className="rounded-2xl border border-border bg-[#221e2e] p-2.5">
          <div ref={palco} className={`${css.stage} ${pixel.className}`}>
            <canvas ref={tela} width={W} height={H} role="img" aria-label="Escritório em pixel art com seis agentes" />
            <div className={css.hubtag}>MUNDO DA UNICA</div>
            {AGENTES.map((a, i) => (
              <div
                key={a.nome}
                className={css.plate}
                style={{ left: `${((LUGARES[i].mesa.x + 3) / W) * 100}%`, top: `${((LUGARES[i].mesa.y + 4) / H) * 100}%` }}
              >
                {a.nome.toUpperCase()}
              </div>
            ))}
            {AGENTES.map((a, i) => (
              <div
                key={a.nome}
                ref={(el) => {
                  baloes.current[i] = el;
                }}
                className={css.bub}
                style={{ fontFamily: "var(--font-open-sans), sans-serif" }}
              />
            ))}
          </div>
        </section>

        <ul className="grid gap-2 sm:grid-cols-2 xl:grid-cols-1">
          {AGENTES.map((a, i) => {
            const m = mesas[i];
            return (
              <li key={a.nome} className="min-w-0 rounded-2xl border border-border bg-card px-3 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 shrink-0 rounded-sm" style={{ background: a.cor }} />
                  <span className="text-sm font-semibold text-ink">{a.nome}</span>
                  <span className="truncate text-xs text-muted">{a.papel}</span>
                  <span className={`ml-auto shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold ${PILL[m.estado].classe}`}>
                    {PILL[m.estado].texto}
                  </span>
                </div>
                {m.itens.length === 0 ? (
                  <p className="mt-1 text-xs text-muted">Sem pendências.</p>
                ) : (
                  <ul className="mt-1.5 space-y-1">
                    {m.itens.map((t) => (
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
                )}
                {m.total > m.itens.length && (
                  <Link href="/tarefas" className="mt-1 inline-block text-xs text-muted underline hover:text-ink">
                    + {m.total - m.itens.length} em Tarefas
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </div>
  );
}
