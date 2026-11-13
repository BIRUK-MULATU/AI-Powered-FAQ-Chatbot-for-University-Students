import type { Metadata } from "next";
import { Inter, Geist_Mono } from "next/font/google";

import { Providers } from "@/components/shared/providers";

import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: "UniAssist AI — Addis Ababa University FAQ & Student Support",
    template: "%s | UniAssist AI",
  },
  description:
    "UniAssist AI answers Addis Ababa University student questions instantly using the university's own policies, FAQs, and documents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${inter.variable} ${geistMono.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
