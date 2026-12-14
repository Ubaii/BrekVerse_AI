import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "BrekVerse AI",
  description: "Beyond AI. Into Intelligent Action.",
};

const THEME_SCRIPT = `(function(){try{var raw=localStorage.getItem('brekverse-preferences');var data=raw?JSON.parse(raw):{};var theme=data.theme||'system';var dark=theme==='dark'||(theme==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);var root=document.documentElement;root.lang=data.language==='en'?'en':'id';root.classList.toggle('dark',dark);root.classList.toggle('reduce-motion',data.reduceMotion===true);root.dataset.theme=theme;root.dataset.highContrast=String(data.highContrast===true);root.dataset.underlineLinks=String(data.underlineLinks===true);root.style.colorScheme=dark?'dark':'light';}catch(error){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
