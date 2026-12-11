import { NextResponse } from "next/server";
import { auth, homeForRole, type Role } from "@/auth";

/**
 * Checagem otimista de acesso por perfil. A autorização definitiva acontece
 * no servidor (src/lib/session.ts) em cada página e ação.
 */
const RULES: { prefix: string; roles: Role[] }[] = [
  { prefix: "/admin", roles: ["admin"] },
  { prefix: "/painel", roles: ["corretor", "admin"] },
  { prefix: "/minha-conta", roles: ["interessado", "corretor", "admin"] },
];

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const user = req.auth?.user;

  // Já logado tentando abrir o login: manda para a área do perfil
  if (user && (pathname === "/entrar" || pathname === "/cadastro")) {
    return NextResponse.redirect(new URL(homeForRole(user.role), req.url));
  }

  const rule = RULES.find((r) => pathname === r.prefix || pathname.startsWith(r.prefix + "/"));
  if (!rule) return;

  if (!user) {
    const url = new URL("/entrar", req.url);
    url.searchParams.set("next", pathname + search);
    return NextResponse.redirect(url);
  }
  if (!rule.roles.includes(user.role)) {
    return NextResponse.redirect(new URL(homeForRole(user.role), req.url));
  }
});

export const config = {
  matcher: ["/admin/:path*", "/painel/:path*", "/minha-conta/:path*", "/entrar", "/cadastro"],
};
