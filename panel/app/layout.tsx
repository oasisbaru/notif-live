import "./globals.css";
import { Geist } from "next/font/google";
import Tema from "./tema";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
export const metadata = { title: "Notif Live", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={geist.variable} suppressHydrationWarning>
      <body className="mx-auto max-w-3xl p-4 font-sans">
        <script dangerouslySetInnerHTML={{ __html: "try{const t=localStorage.getItem('tema');if(t)document.documentElement.dataset.theme=t}catch(e){}" }} />
        <div className="flex justify-end"><Tema /></div>
        {children}
      </body>
    </html>
  );
}
