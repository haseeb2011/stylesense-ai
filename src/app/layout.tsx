import type { Metadata } from "next";
import { Cormorant_Garamond, Plus_Jakarta_Sans } from "next/font/google";
import { AuthProvider } from "@/lib/client/auth-context";
import "./globals.css";

const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const plusJakarta = Plus_Jakarta_Sans({
  variable: "--font-plus-jakarta",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "StyleSense AI — Personal Fashion, Hairstyle & Skincare Atelier",
  description:
    "Upload your photograph to explore tailored fashion combinations, realistic custom clothing & hairstyle try-ons, cosmetic skincare guidance, and complete makeovers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${cormorant.variable} ${plusJakarta.variable} h-full`}
    >
      <body className="min-h-full flex flex-col bg-[#FAF7F2] text-[#1F1D1B]">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
