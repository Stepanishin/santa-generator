import type { Metadata } from "next";
import { Fraunces, Inter } from "next/font/google";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { LangProvider } from "@/components/LangProvider";
import { getLang } from "@/lib/lang-server";

const fraunces = Fraunces({ subsets: ["latin"], variable: "--font-fraunces" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

export const metadata: Metadata = {
  title: "Nice List from Santa: a personal video message from Santa",
  description:
    "Create a personalized video where Santa says their name and talks about their year. Pick Santa, the voice and the message. Ready in minutes.",
  openGraph: {
    title: "A personal video message from Santa",
    description: "Santa says their name and remembers what made this year special.",
  },
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const lang = await getLang();
  return (
    <html lang={lang} className={`${fraunces.variable} ${inter.variable}`}>
      <body className="min-h-dvh antialiased">
        <LangProvider initial={lang}>
          <Header />
          {children}
          <Footer />
        </LangProvider>
      </body>
    </html>
  );
}
