// Somente valores públicos: URL do projeto e chave "publishable" (protegida pelo RLS).
// A chave service_role nunca deve ser usada em código que roda no navegador.
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
export const SUPABASE_PUBLISHABLE_KEY = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

if (!SUPABASE_URL || !SUPABASE_PUBLISHABLE_KEY) {
  throw new Error(
    "Configure NEXT_PUBLIC_SUPABASE_URL e NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: em .env.local no computador (veja .env.example) " +
      "ou em Settings > Environment Variables na Vercel (depois refaça o deploy).",
  );
}
