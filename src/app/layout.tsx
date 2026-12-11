import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const inter = localFont({
  src: [
    { path: "./fonts/InterVariable.ttf", style: "normal", weight: "100 900" },
    { path: "./fonts/InterVariable-Italic.ttf", style: "italic", weight: "100 900" },
  ],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "AF Soluções Imobiliárias — Encontre o lugar certo para viver",
    template: "%s · AF Soluções Imobiliárias",
  },
  description:
    "Portal de anúncios de imóveis que conecta corretores e quem procura um lar.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${inter.variable} h-full`}>
      <body className="flex min-h-full flex-col">{children}</body>
    </html>
  );
}
