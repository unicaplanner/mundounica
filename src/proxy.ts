import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ehAdmin } from "@/lib/admin";

const PUBLIC_PATHS = ["/login"];

// Chamadas de fora (sem login), protegidas por token na propria rota:
// o Apps Script do Google Forms de permuta.
// e os avisos da conversa de anuncios pro Escritorio.
const WEBHOOK_PATHS = ["/api/parcerias/formulario", "/api/escritorio/ads"];

export async function proxy(request: NextRequest) {
  if (WEBHOOK_PATHS.includes(request.nextUrl.pathname)) {
    return NextResponse.next();
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // getUser() revalida o token com o servidor da Supabase (nao confia so no
  // cookie local) -- e o jeito recomendado de checar sessao no proxy.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Conta de assinante do portal conta como "nao logada" aqui.
  const admin = ehAdmin(user);

  const { pathname } = request.nextUrl;
  const isPublicPath = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!admin && !isPublicPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (admin && isPublicPath) {
    const url = request.nextUrl.clone();
    url.pathname = "/";
    return NextResponse.redirect(url);
  }

  return supabaseResponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)"],
};
