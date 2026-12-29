import Link from "next/link";
import type { MktConteudo } from "@prisma/client";
import { AcoesConteudo, CopiarTexto, LinkCanva } from "@/components/marketing/Acoes";
import { FerramentasConteudo } from "@/components/marketing/FerramentasConteudo";
import { CANAIS, STATUS } from "@/lib/marketing/rotulos";
import { dataCurta, dataLonga } from "@/lib/marketing/datas";
import { diaDosPrazos, preencher, type CampanhaDados } from "@/lib/marketing/campanhas";

// Tudo sobre um conteudo: usado na ficha (pagina inteira) e no post-it
// ampliado do calendario. Sem hooks, entao serve nos dois lados.

export type ConteudoCompleto = MktConteudo & {
  lote: { numero: number; pastaDriveUrl: string | null };
  origem?: { id: string; titulo: string; formato: string } | null;
  tarefas?: { id: string; titulo: string }[];
  campanhaInfo?: CampanhaDados | null;
  prazoFilaDias?: number | null;
};

type Cena = { cena?: string; fala?: string; tela?: string; imagem?: string };

function Bloco({ titulo, children, acao }: { titulo: string; children: React.ReactNode; acao?: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-2 rounded-2xl border border-border bg-card p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold tracking-wide text-muted uppercase">{titulo}</h3>
        {acao}
      </div>
      {children}
    </section>
  );
}

const linhas = (t: string) => t.split("\n").map((l) => l.trim()).filter(Boolean);

export function DetalhesConteudo({ c }: { c: ConteudoCompleto }) {
  const roteiro = Array.isArray(c.roteiro) ? (c.roteiro as Cena[]) : [];
  const textoRoteiro = roteiro
    .map((r, i) => [`${i + 1}. ${r.cena ?? ""}`, r.fala && `Fala: ${r.fala}`, r.tela && `Na tela: ${r.tela}`, r.imagem && `Imagem: ${r.imagem}`].filter(Boolean).join("\n"))
    .join("\n\n");
  // Marcadores ([QTD], [DESCONTO], [ULTIMO DIA]...) trocados pelos dados da campanha.
  const camp = c.campanhaInfo ?? null;
  const hoje = diaDosPrazos(c);
  const legenda = c.legenda ? preencher(c.legenda, camp, c.prazoFilaDias, hoje) : null;
  const cta = c.cta ? preencher(c.cta, camp, c.prazoFilaDias, hoje) : null;
  const faltando = [...new Set([...(legenda?.faltando ?? []), ...(cta?.faltando ?? [])])];
  const encerrado = !!legenda?.prazoEncerrado || !!cta?.prazoEncerrado;
  const vencidas = legenda?.regioesVencidas.length ? legenda.regioesVencidas : (cta?.regioesVencidas ?? []);
  const legendaCompleta = [legenda?.texto, c.hashtags].filter(Boolean).join("\n\n");
  const rotuloLegenda = c.canal === "email" ? "Texto do e-mail" : c.canal === "youtube" ? "Descrição do vídeo" : "Legenda";

  return (
    <div className="flex flex-col gap-4">
      <header className="flex flex-col gap-2">
        <span className="flex flex-wrap items-center gap-1.5 text-xs font-semibold">
          <span className={`rounded-full px-2 py-0.5 ${CANAIS[c.canal].chip}`}>{CANAIS[c.canal].rotulo}</span>
          <span className="text-muted">{c.formato}</span>
          {c.perfil && <span className="rounded-full bg-ink px-2 py-0.5 text-background">{c.perfil}</span>}
          {c.nivel === "extra" && <span className="rounded-full border border-dashed border-muted px-2 py-0.5 text-muted">extra</span>}
          <span className={`rounded-full px-2 py-0.5 ${STATUS[c.status].chip}`}>{STATUS[c.status].rotulo}</span>
        </span>
        <h2 className="font-serif text-2xl font-semibold text-ink">{c.titulo}</h2>
        <p className="text-sm text-muted first-letter:uppercase">
          {dataLonga(c.data)}
          {c.horario && ` · ${c.horario}`}
          {c.pilar && ` · ${c.pilar}`}
          {c.campanha && ` · ${c.campanha}`}
        </p>
      </header>

      <FerramentasConteudo c={c} />

      {c.arquivadoEm && (
        <p className="rounded-xl bg-alerta-soft p-3 text-sm text-alerta">Arquivado: saiu do calendário e das tarefas. Fica aqui só como histórico.</p>
      )}
      {c.status === "ideia" && (
        <p className="rounded-xl bg-accent-soft p-3 text-sm text-muted">Ainda a escrever. {c.observacao ?? ""}</p>
      )}

      <section className="flex flex-col gap-3 rounded-2xl border border-ink/20 bg-accent-soft p-4 sm:p-5">
        {c.status === "ajustar" && c.notaLari && (
          <p className="text-sm text-alerta">Você pediu: “{c.notaLari}”. Eu reescrevo e o roteiro volta pra sua aprovação.</p>
        )}
        {c.status === "publicado" && c.linkPublicado && (
          <a href={c.linkPublicado} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-ink underline">
            Ver o post publicado ↗
          </a>
        )}
        <AcoesConteudo id={c.id} status={c.status} />
      </section>

      {(camp || faltando.length > 0) && (
        <section className={`flex flex-col gap-2 rounded-2xl p-4 sm:p-5 ${encerrado ? "bg-alerta-soft" : faltando.length ? "bg-atencao-soft" : "bg-ok-soft"}`}>
          {camp ? (
            <p className="text-sm text-ink">
              Campanha:{" "}
              <Link href="/marketing/campanhas" className="font-semibold underline">
                {camp.nome}
              </Link>
              {camp.inicio && ` · ${dataCurta(camp.inicio)}${camp.fim ? ` a ${dataCurta(camp.fim)}` : ""}`}
            </p>
          ) : (
            <p className="text-sm text-ink">Este post não está ligado a nenhuma campanha (Editar › Campanha).</p>
          )}
          {encerrado ? (
            <p className="text-sm text-alerta">
              <strong>Não poste nem envie este texto como está:</strong> todos os prazos de pedido desta campanha já venceram. Reescreva sem a
              promessa de entrega ou{" "}
              <Link href="/marketing/campanhas" className="underline">
                atualize os prazos na campanha
              </Link>
              .
            </p>
          ) : (
            vencidas.length > 0 && (
              <p className="text-sm text-ink">
                Fora do texto porque o prazo já venceu: {vencidas.map((r) => `${r.regiao} (${dataCurta(r.ultimoDia)})`).join(", ")}.
              </p>
            )
          )}
          {faltando.length > 0 ? (
            <p className="text-sm text-atencao">
              Falta preencher antes de postar: <strong>{faltando.join(", ")}</strong>.{" "}
              {camp && (
                <Link href="/marketing/campanhas" className="underline">
                  Completar na campanha
                </Link>
              )}
            </p>
          ) : !encerrado && legenda?.usados.length ? (
            <p className="text-xs text-ok">A legenda já está com os dados da campanha.</p>
          ) : null}
        </section>
      )}

      <Bloco titulo="Arte no Canva">
        <LinkCanva id={c.id} url={c.linkCanva} />
      </Bloco>

      {c.origem && (
        <p className="text-sm text-muted">
          Reaproveita o vídeo de{" "}
          <Link href={`/marketing/conteudo/${c.origem.id}`} className="font-semibold text-ink underline">
            {c.origem.formato}: {c.origem.titulo}
          </Link>
          . Não precisa gravar de novo.
        </p>
      )}

      {(c.objetivo || c.gancho) && (
        <Bloco titulo="Ideia">
          {c.objetivo && <p className="text-sm text-ink">{c.objetivo}</p>}
          {c.gancho && (
            <p className="text-base font-semibold text-ink">
              <span className="mr-1 text-xs font-semibold text-muted uppercase">Gancho</span>“{c.gancho}”
            </p>
          )}
        </Bloco>
      )}

      {roteiro.length > 0 && (
        <Bloco titulo="Roteiro" acao={<CopiarTexto texto={textoRoteiro} rotulo="Copiar roteiro" />}>
          <ol className="flex flex-col gap-3">
            {roteiro.map((r, i) => (
              <li key={i} className="grid grid-cols-[1.75rem_1fr] gap-2 border-t border-border-soft pt-3 first:border-0 first:pt-0">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-accent-soft text-xs font-semibold text-ink">{i + 1}</span>
                <div className="flex flex-col gap-1 text-sm">
                  {r.cena && <p className="font-semibold text-ink">{r.cena}</p>}
                  {r.fala && (
                    <p className="text-ink">
                      <span className="text-xs font-semibold text-muted">Você fala: </span>
                      {r.fala}
                    </p>
                  )}
                  {r.tela && (
                    <p className="text-ink">
                      <span className="text-xs font-semibold text-muted">Texto na tela: </span>
                      {r.tela}
                    </p>
                  )}
                  {r.imagem && (
                    <p className="text-muted">
                      <span className="text-xs font-semibold">Imagem: </span>
                      {r.imagem}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        </Bloco>
      )}

      {c.legenda && (
        <Bloco titulo={rotuloLegenda} acao={<CopiarTexto texto={legendaCompleta} />}>
          <p className="text-sm whitespace-pre-line text-ink">{legenda?.texto}</p>
          {c.hashtags && <p className="text-sm text-muted">{c.hashtags}</p>}
        </Bloco>
      )}

      {c.cta && (
        <Bloco titulo="Chamada (CTA)">
          <p className="text-sm text-ink">{cta?.texto}</p>
        </Bloco>
      )}

      {c.producao && (
        <Bloco
          titulo="O que gravar / fotografar"
          acao={
            c.lote.pastaDriveUrl ? (
              <a href={c.lote.pastaDriveUrl} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-ink underline">
                Pasta do Drive ↗
              </a>
            ) : undefined
          }
        >
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm text-ink">
            {linhas(c.producao).map((l) => (
              <li key={l}>{l}</li>
            ))}
          </ul>
        </Bloco>
      )}

      {c.produtos && (
        <Bloco titulo="Produtos que aparecem">
          <p className="text-sm text-ink">{c.produtos}</p>
        </Bloco>
      )}

      {c.observacao && (
        <Bloco titulo="Observações">
          <p className="text-sm whitespace-pre-line text-ink">{c.observacao}</p>
        </Bloco>
      )}

      {!!c.tarefas?.length && (
        <Bloco titulo="Tarefas ligadas a este conteúdo">
          <ul className="flex list-disc flex-col gap-1 pl-5 text-sm">
            {c.tarefas.map((t) => (
              <li key={t.id}>
                <Link href="/tarefas?categoria=marketing&visao=lista" className="text-ink underline">
                  {t.titulo}
                </Link>
              </li>
            ))}
          </ul>
        </Bloco>
      )}
    </div>
  );
}
