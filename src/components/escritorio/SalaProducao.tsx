import css from "./escritorio.module.css";

const CENTRAL_PRODUCAO_URL = process.env.NEXT_PUBLIC_CENTRAL_PRODUCAO_URL;

export function SalaProducao({ emRecesso }: { emRecesso: boolean }) {
  return (
    <article className={`${css.cartao} mt-10 p-4 text-center`}>
      <span className={css.fita} style={{ background: "#c7a77c" }} />
      <h3 className="font-serif text-xl font-semibold text-ink">Sala de produção</h3>
      <div className="relative mx-auto mt-3 max-w-2xl">
        <svg
          viewBox="0 0 640 260"
          className={`block w-full rounded-2xl ${emRecesso ? "opacity-70 saturate-50" : ""}`}
          role="img"
          aria-label="Sala de produção com impressora, planners empilhados e caixas"
        >
          <rect width="640" height="260" fill="#f3ece1" />
          <rect y="196" width="640" height="64" fill="#e6d8c5" />
          {/* prateleira com bobinas e folhas */}
          <rect x="36" y="62" width="170" height="8" rx="4" fill="#cda983" />
          {["#d9a9a0", "#a9b8c2", "#aebc9c", "#b5a7bd"].map((cor, i) => (
            <rect key={cor} x={48 + i * 38} y={28} width="28" height="34" rx="6" fill={cor} />
          ))}
          {/* janela */}
          <rect x="270" y="22" width="100" height="78" rx="40" fill="#fff" />
          <rect x="278" y="30" width="84" height="62" rx="31" fill="#d6e4e6" />
          <path d="M320 30V92" stroke="#fff" strokeWidth="5" />
          {/* bancada */}
          <rect x="40" y="156" width="560" height="14" rx="7" fill="#cda983" />
          <rect x="64" y="170" width="12" height="52" rx="5" fill="#b99470" />
          <rect x="564" y="170" width="12" height="52" rx="5" fill="#b99470" />
          {/* impressora */}
          <rect x="88" y="92" width="96" height="26" rx="4" fill="#fff" />
          <rect x="70" y="110" width="132" height="46" rx="12" fill="#d8d2c8" />
          <rect x="96" y="136" width="80" height="8" rx="4" fill="#8d8173" />
          {/* planners empilhados */}
          {["#d9a9a0", "#a9b8c2", "#e8ddc9", "#aebc9c"].map((cor, i) => (
            <rect key={cor} x={270 + (i % 2) * 6} y={142 - i * 14} width="90" height="14" rx="4" fill={cor} />
          ))}
          {/* caixas */}
          <rect x="452" y="104" width="68" height="52" rx="6" fill="#d8bd97" />
          <rect x="478" y="104" width="16" height="52" fill="#f2e4cc" />
          <rect x="522" y="122" width="52" height="34" rx="6" fill="#cfae86" />
          <rect x="542" y="122" width="12" height="34" fill="#f2e4cc" />
        </svg>
        {emRecesso && (
          <p className={css.placa}>
            <span className={css.fita} style={{ background: "#d9a9a0" }} />
            recesso ♡
          </p>
        )}
      </div>
      {CENTRAL_PRODUCAO_URL && (
        <a
          href={CENTRAL_PRODUCAO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-block text-xs text-muted underline hover:text-ink"
        >
          Abrir a Central de Produção ↗
        </a>
      )}
    </article>
  );
}
