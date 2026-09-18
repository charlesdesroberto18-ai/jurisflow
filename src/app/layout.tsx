import type { Metadata, Viewport } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans } from "next/font/google";
import "./globals.css";

const plexSans = IBM_Plex_Sans({
  variable: "--font-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: {
    default: "JurisFlow",
    template: "%s · JurisFlow",
  },
  description: "Gestão de clientes, processos, prazos e financeiro para escritórios de advocacia.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = {
  themeColor: "#1f4d43",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${plexSans.variable} ${plexMono.variable} h-full antialiased`}>
      <body className="min-h-full bg-canvas text-[15px] leading-6 text-ink">{children}</body>
    </html>
  );
}
