import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from "./env";

/** Rotas acessíveis sem sessão. Todo o resto exige login. */
const PUBLIC_PATHS = ["/login", "/cadastro", "/recuperar-senha", "/auth/confirm"];
/** Rotas de visitante: quem já está logado é enviado ao dashboard. */
const GUEST_ONLY_PATHS = ["/login", "/cadastro", "/recuperar-senha"];

const matches = (pathname: string, paths: string[]) =>
  paths.some((p) => pathname === p || pathname.startsWith(`${p}/`));

/**
 * Renova a sessão (cookies) a cada requisição e faz o redirecionamento otimista.
 * A autorização de verdade acontece no banco, via RLS, e no layout protegido.
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
        Object.entries(headers ?? {}).forEach(([key, value]) => response.headers.set(key, value));
      },
    },
  });

  // getClaims valida a assinatura do JWT; não confiar apenas no cookie.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string, params?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = params ? new URLSearchParams(params).toString() : "";
    const res = NextResponse.redirect(url);
    // Preserva cookies de sessão renovados neste ciclo.
    response.cookies.getAll().forEach((c) => res.cookies.set(c));
    return res;
  };

  if (!isLoggedIn && !matches(pathname, PUBLIC_PATHS)) {
    const next = pathname === "/" ? undefined : `${pathname}${search}`;
    return redirectTo("/login", next ? { next } : undefined);
  }

  if (isLoggedIn && matches(pathname, GUEST_ONLY_PATHS)) {
    return redirectTo("/dashboard");
  }

  return response;
}
