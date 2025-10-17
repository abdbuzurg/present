
export const metadata: Metadata = {
  title: "Тихий отзвук",
  description: "Неназванное чувство, сказанное мягко",
};

import { Metadata } from "next";
import "./globals.css";
import { Playfair_Display, Inter } from "next/font/google";

const playfair = Playfair_Display({
  subsets: ["latin", "cyrillic"],
  variable: "--font-playfair",
});
const inter = Inter({ subsets: ["latin", "cyrillic"], variable: "--font-inter" });

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru" className={`${playfair.variable} ${inter.variable}`}>
      <body className="font-sans text-slate-100 bg-slate-950 antialiased">
        {children}
      </body>
    </html>
  );
}

