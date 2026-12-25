import "./globals.css";
import { Geist } from "next/font/google";

const geist = Geist({ subsets: ["latin"], variable: "--font-geist" });
export const metadata = { title: { default: "Notif Live", template: "%s · Notif Live" }, robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={geist.variable} suppressHydrationWarning>
      <body className="font-sans">
        <script dangerouslySetInnerHTML={{ __html: "try{const t=localStorage.getItem('tema');if(t)document.documentElement.dataset.theme=t}catch(e){}" }} />
        {children}
      </body>
    </html>
  );
}
