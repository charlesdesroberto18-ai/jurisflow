import type { NextConfig } from "next";

// Cabeçalhos de segurança aplicados a todas as respostas.
const securityHeaders = [
  // Impede que o sistema seja exibido dentro de outro site (clickjacking).
  { key: "X-Frame-Options", value: "DENY" },
  // O navegador não tenta "adivinhar" o tipo de arquivo.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Links externos não recebem o endereço completo das páginas internas.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Recursos do dispositivo que o sistema não usa ficam desligados.
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
  // Em produção (HTTPS), o navegador passa a exigir HTTPS neste domínio.
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
];

const nextConfig: NextConfig = {
  // Há um package-lock.json na pasta do usuário; fixa a raiz no projeto.
  turbopack: { root: __dirname },
  poweredByHeader: false,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
