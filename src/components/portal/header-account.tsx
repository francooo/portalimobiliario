import Link from "next/link";
import { User } from "lucide-react";
import { homeForRole } from "@/auth";
import { Avatar } from "@/components/ui/misc";
import { getSessionUser } from "@/lib/session";

/** Slot "Entrar" / usuário logado do cabeçalho público. Lê sessão: usar em <Suspense>. */
export async function HeaderAccount() {
  const user = await getSessionUser();
  if (!user) {
    return (
      <Link href="/entrar" className="inline-flex items-center gap-2 text-sm font-semibold hover:text-amber-dark">
        <User className="size-5" strokeWidth={1.6} /> Entrar
      </Link>
    );
  }
  return (
    <Link href={homeForRole(user.role)} className="inline-flex items-center gap-2 text-sm font-semibold hover:text-amber-dark">
      <Avatar name={user.name ?? "Você"} src={user.image} size={34} />
      <span className="hidden xl:inline">{user.name?.split(" ")[0]}</span>
    </Link>
  );
}
