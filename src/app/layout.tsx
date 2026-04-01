import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { ThemeProvider } from "@/components/mova/theme-provider";
import { TrackingProvider } from "@/components/mova/tracking-provider";
import "./globals.css";
import { Toaster } from "@/components/ui/sonner";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "MOVA — Super-App Mobilité Africaine | Conakry, Guinée",
  description:
    "MOVA est la super-app de mobilité et services à la demande pour Conakry et l'Afrique de l'Ouest. VTC, moto-taxi, livraison, covoiturage, transport entreprise. Cash, mobile money, carte.",
  keywords: [
    "MOVA", "Conakry", "Guinée", "Afrique", "mobilité", "VTC", "moto-taxi",
    "livraison", "covoiturage", "transport entreprise", "mobile money", "super-app",
  ],
  authors: [{ name: "MOVA Technologies" }],
  openGraph: {
    title: "MOVA — L'Afrique, en mouvement",
    description: "La super-app de mobilité et services à la demande pour l'Afrique. VTC, livraison, covoiturage, enterprise.",
    type: "website",
  },
  other: {
    "mobile-web-app-capable": "yes",
    "apple-mobile-web-app-status-bar-style": "black-translucent",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <TrackingProvider>
            {children}
          </TrackingProvider>
        </ThemeProvider>
        <Toaster position="top-right" richColors />
      </body>
    </html>
  );
}
