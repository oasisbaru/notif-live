"use client";
import { History, House, LogOut, Users } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { keluar } from "./aksi";
import Tema from "./tema";

export default function Nav() {
  const path = usePathname();
  const router = useRouter();
  // muat ulang tiap 1 menit, ditahan saat sedang mengisi atau mencentang
  useEffect(() => {
    const t = setInterval(() => {
      const sibuk = document.hidden || document.activeElement?.matches("input,textarea,select") ||
        document.querySelector("input[type=checkbox]:checked,dialog[open]");
      if (!sibuk) router.refresh();
    }, 60000);
    return () => clearInterval(t);
  }, [router]);
  // halaman detail /akun/... tetap menandai menu Akun
  const aktif = (href: string) => path === href || (href !== "/" && path.startsWith(`${href}/`));
  return (
    <nav className="bg-nav text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
        <Link href="/" className="flex items-center gap-2 sm:mr-3">
          <Image src="/logo.svg" alt="" width={44} height={44} className="rounded-full ring-1 ring-white/30" />
          <span className="text-lg font-semibold">Notif Live</span>
        </Link>
        {/* di HP menu turun jadi satu baris penuh */}
        <div className="order-last grid w-full grid-cols-3 gap-1 sm:order-none sm:flex sm:w-auto">
        {([["/", "Beranda", House], ["/akun", "Akun", Users], ["/riwayat", "Riwayat", History]] as const).map(([href, nama, Ikon]) => (
          <Link key={href} href={href} aria-current={aktif(href) ? "page" : undefined}
            className={`flex items-center justify-center gap-1.5 rounded-lg px-3 py-1.5 transition ${aktif(href) ? "bg-coral text-[#2D3142]" : "hover:bg-white/10"}`}><Ikon size={16} />{nama}</Link>
        ))}
        </div>
        <div className="ml-auto flex gap-2">
          <Tema />
          <form action={keluar}><button className="kecil"><LogOut size={16} />Keluar</button></form>
        </div>
      </div>
    </nav>
  );
}
