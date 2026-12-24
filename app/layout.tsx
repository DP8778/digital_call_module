import type { Metadata } from "next";
import "./globals.css";
import { Geist, Poppins } from "next/font/google";
import { cn } from "@/lib/utils";
import { ThemeProvider } from "@/components/theme/ThemeProvider";
import { TypefaceProvider } from "@/components/theme/TypefaceProvider";

const geist = Geist({ subsets: ["latin", "latin-ext"], variable: "--font-geist-ui", display: "swap" });
const poppins = Poppins({ subsets: ["latin", "latin-ext"], weight: ["400", "500", "600", "700"], variable: "--font-poppins-ui", display: "swap" });

export const metadata: Metadata = {
  title: "Digital Call – interaktivní portfolio demo",
  description: "Syntetické demo pracovního modulu pro správu kontaktů a navazujících aktivit.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="cs" className={cn("font-sans", geist.variable, poppins.variable)} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `(function(){var d=window.matchMedia&&window.matchMedia('(prefers-color-scheme: dark)').matches;try{var s=localStorage.getItem('digital-call-theme');if(s==='dark'||s==='light')d=s==='dark'}catch(e){}document.documentElement.classList.toggle('dark',!!d);document.documentElement.style.colorScheme=d?'dark':'light'})();` }} />
        <script dangerouslySetInnerHTML={{ __html: `(function(){var f='geist';try{if(localStorage.getItem('digital-call-typeface')==='poppins')f='poppins'}catch(e){}document.documentElement.dataset.typeface=f})();` }} />
      </head>
      <body className="min-h-screen antialiased">
        <ThemeProvider><TypefaceProvider><div className="flex min-h-screen flex-col">{children}</div></TypefaceProvider></ThemeProvider>
      </body>
    </html>
  );
}
