// O projeto Supabase e o mesmo do portal das assinantes, entao estar logado
// nao basta: so entra no hub quem esta em ADMIN_EMAILS (Vercel). Vazio =
// ninguem entra, pra uma configuracao esquecida nunca abrir os dados.
export function ehAdmin(user: { email?: string } | null | undefined) {
  const permitidos = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return !!user?.email && permitidos.includes(user.email.toLowerCase());
}
