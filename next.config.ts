import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Há um package-lock.json na pasta do usuário; fixa a raiz no projeto.
  turbopack: { root: __dirname },
  poweredByHeader: false,
};

export default nextConfig;
