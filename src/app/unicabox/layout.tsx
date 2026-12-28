import { UnicaBoxNav } from "@/components/unicabox/UnicaBoxNav";

// O Portal da assinante e outro app (Portal Unica Box); quando estiver no
// ar, a URL dele entra em NEXT_PUBLIC_UNICABOX_PORTAL_URL e o link aparece.
const PORTAL_URL = process.env.NEXT_PUBLIC_UNICABOX_PORTAL_URL || undefined;

export default function UnicaBoxLayout({ children }: LayoutProps<"/unicabox">) {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-4 py-10 sm:px-6 sm:py-12">
      <h1 className="font-serif text-3xl font-semibold text-ink sm:text-4xl">Unica Box</h1>
      <p className="mt-1 mb-6 text-sm text-muted">
        Assinantes do Shopify (Seal), do Mercado Pago e do pix num lugar só: edição do mês, envios, cobranças e margem.
      </p>
      <UnicaBoxNav portalUrl={PORTAL_URL} />
      {children}
    </div>
  );
}
