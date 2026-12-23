import type { Metadata } from "next";
import { Geist, Geist_Mono, Newsreader } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Newsreader dipakai khusus untuk teks bacaan chat (sapaan dan jawaban Brexa)
// agar terasa seperti catatan kuliah, sementara kontrol UI tetap memakai Geist.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: "BrekVerse AI",
  description: "Beyond AI. Into Intelligent Action.",
};

const THEME_SCRIPT = `(function(){
  try {
    var raw=localStorage.getItem('brekverse-preferences');
    var data=raw?JSON.parse(raw):{};
    var theme=data.theme||'system';
    var dark=theme==='dark'||(theme==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);
    var root=document.documentElement;
    root.lang=data.language==='en'?'en':'id';
    root.classList.toggle('dark',dark);
    root.classList.toggle('reduce-motion',data.reduceMotion===true);
    root.dataset.theme=theme;
    root.dataset.highContrast=String(data.highContrast===true);
    root.dataset.underlineLinks=String(data.underlineLinks===true);
    root.style.colorScheme=dark?'dark':'light';

    var updateFavicon=function(){
      var href=root.classList.contains('dark')
        ?'/logo-icon/brexa-white.png'
        :'/logo-icon/brexa-black.png';
      var icons=document.querySelectorAll('link[rel~="icon"]');
      if(!icons.length){
        var icon=document.createElement('link');
        icon.rel='icon';
        icon.type='image/png';
        icon.sizes='512x512';
        icon.href=href;
        document.head.appendChild(icon);
        return;
      }
      icons.forEach(function(icon){
        if(icon.getAttribute('href')!==href)icon.setAttribute('href',href);
        if(icon.type!=='image/png')icon.type='image/png';
        if(icon.getAttribute('sizes')!=='512x512')icon.setAttribute('sizes','512x512');
      });
    };
    var headObserver=new MutationObserver(updateFavicon);
    headObserver.observe(document.head,{childList:true,subtree:true,attributes:true,attributeFilter:['href','rel','type','sizes']});
    var themeObserver=new MutationObserver(updateFavicon);
    themeObserver.observe(root,{attributes:true,attributeFilter:['class']});
    window.addEventListener('brekverse-preferences-change',updateFavicon);
    updateFavicon();
  } catch(error) {}
})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="id"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} ${newsreader.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
