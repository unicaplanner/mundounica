"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AGENTES, GERENTE, type Mesa } from "@/lib/escritorio/agentes";
import { avatarSvg } from "./avatar";
import css from "./escritorio.module.css";

type Ponto = { x: number; y: number };

// A sala e desenhada em "unidades"; x vira % da largura e y % da altura.
// Posicao 0 e a gerente, depois a equipe na ordem de AGENTES.
type Planta = {
  largura: number;
  altura: number;
  boneco: number;
  mesa: number; // largura
  mesas: Ponto[];
  passeio: { x0: number; x1: number; y0: number; y1: number };
};

const DEITADA: Planta = {
  largura: 1000,
  altura: 970,
  boneco: 180,
  mesa: 195,
  mesas: [
    { x: 500, y: 280 },
    ...[140, 380, 620, 860].map((x) => ({ x, y: 500 })),
    ...[260, 500, 740].map((x) => ({ x, y: 720 })),
  ],
  passeio: { x0: 90, x1: 910, y0: 930, y1: 955 },
};

// celular: duas colunas
const EM_PE: Planta = {
  largura: 600,
  altura: 1680,
  boneco: 210,
  mesa: 250,
  mesas: [
    { x: 300, y: 330 },
    ...[590, 865, 1140].flatMap((y) => [{ x: 155, y }, { x: 445, y }]),
    { x: 300, y: 1415 },
  ],
  passeio: { x0: 90, x1: 510, y0: 1620, y1: 1665 },
};

const VELOCIDADE = 130; // unidades por segundo
const PASSEAR_MS = 3500;

const TELA_PEQUENA = "(max-width: 700px)";
const assinar = (avisar: () => void) => {
  const m = window.matchMedia(TELA_PEQUENA);
  m.addEventListener("change", avisar);
  return () => m.removeEventListener("change", avisar);
};

type Boneco = Ponto & { segundos: number; chegaEm: number };

const sorteio = (a: number, b: number) => a + Math.random() * (b - a);

// lugar de quem esta descansando: o tapete inteiro dividido so entre eles
const descanso = (p: Planta, lista: string[], i: number): Ponto => {
  const vez = lista.slice(0, i).filter((e) => e === "idle").length;
  const quantos = lista.filter((e) => e === "idle").length || 1;
  return {
    x: p.passeio.x0 + ((p.passeio.x1 - p.passeio.x0) * (vez + 0.5)) / quantos,
    y: vez % 2 ? p.passeio.y1 : p.passeio.y0,
  };
};

export function Sala({ gerente, equipe, aoAbrir }: { gerente: Mesa; equipe: Mesa[]; aoAbrir: (i: number) => void }) {
  const emPe = useSyncExternalStore(assinar, () => window.matchMedia(TELA_PEQUENA).matches, () => false);
  const planta = emPe ? EM_PE : DEITADA;
  const mesas = [gerente, ...equipe];
  const nomes = [GERENTE.nome, ...AGENTES.map((a) => a.nome)];
  const estados = mesas.map((m) => m.estado).join();

  const [bonecos, setBonecos] = useState<Boneco[] | null>(null);
  const [agora, setAgora] = useState(0);

  useEffect(() => {
    const parado = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lista = estados.split(",");

    const andar = (b: Boneco, alvo: Ponto): Boneco => {
      const segundos = parado ? 0 : Math.hypot(alvo.x - b.x, alvo.y - b.y) / VELOCIDADE;
      return segundos < 0.05 ? b : { ...alvo, segundos, chegaEm: Date.now() + segundos * 1000 };
    };

    // quem tem o que fazer vai pra mesa; quem descansa passeia pelo tapete
    const mover = (passear: boolean) =>
      setBonecos((antes) =>
        lista.map((estado, i) => {
          const b = antes?.[i] ?? { ...descanso(planta, lista, i), segundos: 0, chegaEm: 0 };
          if (estado !== "idle") return andar(b, planta.mesas[i]);
          const { x0, x1, y0, y1 } = planta.passeio;
          if (passear && !parado && Date.now() > b.chegaEm && Math.random() < 0.5)
            return andar(b, { x: descanso(planta, lista, i).x + sorteio(-15, 15), y: sorteio(y0, y1) });
          const noTapete = b.y >= y0 && Math.abs(b.x - descanso(planta, lista, i).x) <= 15 && b.x >= x0 - 30 && b.x <= x1 + 30;
          return noTapete ? b : andar(b, descanso(planta, lista, i));
        })
      );

    // primeiro aparecem no tapete, depois saem andando
    mover(false);
    const inicio = setTimeout(() => mover(false), 80);
    const passeio = setInterval(() => mover(true), PASSEAR_MS);
    const relogio = setInterval(() => setAgora(Date.now()), 250);
    return () => {
      clearTimeout(inicio);
      clearInterval(passeio);
      clearInterval(relogio);
    };
  }, [estados, planta]);

  const x = (v: number) => `${(v / planta.largura) * 100}%`;
  const y = (v: number) => `${(v / planta.altura) * 100}%`;

  return (
    <div className={css.sala} style={{
        aspectRatio: `${planta.largura} / ${planta.altura}`,
        // no computador a sala inteira cabe na altura da tela
        maxWidth: emPe ? undefined : `${(88 * planta.largura) / planta.altura}vh`,
        marginInline: "auto",
      }}>
      <div className={css.parede} style={{ height: y(150) }}>
        {[12, 50, 88].map((p) => (
          <span key={p} className={css.janela} style={{ left: `${p}%` }} />
        ))}
      </div>
      <div
        className={css.tapete}
        style={{ top: y(planta.passeio.y0 - 90), height: y(planta.passeio.y1 - planta.passeio.y0 + 105) }}
      />

      {planta.mesas.map((m, i) => (
        <button
          key={nomes[i]}
          type="button"
          tabIndex={-1}
          aria-hidden="true"
          onClick={() => aoAbrir(i - 1)}
          className={css.mesa}
          style={{ left: x(m.x), top: y(m.y - 26), width: x(planta.mesa), height: y(78), zIndex: Math.round(m.y) + 40 }}
        >
          <span className={css.tampo}>
            <span className={mesas[i].estado === "idle" ? css.caneca : css.notebook} />
          </span>
          <span className={css.nome}>{nomes[i]}</span>
        </button>
      ))}

      {bonecos?.map((b, i) => {
        const andando = agora < b.chegaEm;
        const estado = mesas[i].estado;
        const cara = andando || estado === "working" ? "feliz" : estado === "waiting" ? "ok" : "sono";
        return (
          <button
            key={nomes[i]}
            type="button"
            onClick={() => aoAbrir(i - 1)}
            aria-label={`${nomes[i]}: abrir ficha`}
            className={`${css.boneco} ${andando ? css.andando : ""}`}
            style={{
              left: x(b.x),
              top: y(b.y),
              width: x(planta.boneco),
              zIndex: Math.round(b.y),
              transitionDuration: `${b.segundos}s`,
            }}
          >
            <span className={css.corpo}>
              <span className={css.avatar} dangerouslySetInnerHTML={{ __html: avatarSvg(nomes[i], cara, true, false) }} />
              <span className={css.pes} />
            </span>
          </button>
        );
      })}
    </div>
  );
}
