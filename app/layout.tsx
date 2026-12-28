import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "KidsTime",
  description: "Gestion des mineurs en audiovisuel",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: `try{window.sessionStorage}catch(e){try{var m={};Object.defineProperty(window,'sessionStorage',{configurable:true,value:{getItem:function(k){return k in m?m[k]:null},setItem:function(k,v){m[k]=String(v)},removeItem:function(k){delete m[k]},clear:function(){m={}},key:function(i){return Object.keys(m)[i]||null},get length(){return Object.keys(m).length}}})}catch(f){}}` }} />
        <script dangerouslySetInnerHTML={{ __html: `try{if(localStorage.getItem('kt_theme')==='day')document.documentElement.dataset.theme='day'}catch(e){}` }} />
        <link href="https://fonts.googleapis.com/css2?family=DM+Mono:wght@300;400;500&family=Syne:wght@700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        {children}
        <script dangerouslySetInnerHTML={{ __html: `if('serviceWorker' in navigator){window.addEventListener('load',()=>navigator.serviceWorker.register('/sw.js'));navigator.serviceWorker.addEventListener('controllerchange',()=>window.location.reload())}` }} />
      </body>
    </html>
  );
}
