import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Unbounded, Inter } from "next/font/google";
import "./globals.css";
import { AuthProvider } from "@/context/AuthContext";

const unbounded = Unbounded({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: ["400"],
  style: ["normal", "italic"],
});

const inter = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "FORMSTEAD — Indian Residential Concept & Feasibility Studio",
  description:
    "From raw Indian plot (sq.ft, sq.m, Guntha, Acres) to validated 2D plan, interactive 3D villa, MEP service map, 13-category ₹ BOQ, sustainability assessment, and PDF feasibility dossier.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${unbounded.variable} ${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#EFECE6] text-[#1C1B19] selection:bg-[#1B4332] selection:text-[#F4F1EB]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
