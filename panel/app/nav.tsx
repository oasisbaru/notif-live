"use client";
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
        document.querySelector("input[type=checkbox]:checked");
      if (!sibuk) router.refresh();
    }, 60000);
    return () => clearInterval(t);
  }, [router]);
  return (
    <nav className="bg-nav text-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2 px-4 py-3">
        <Image src="https://thesvg.org/icons/nx/dark.svg" alt="" width={28} height={28} className="rounded bg-white p-0.5" />
        {[["/", "Beranda"], ["/akun", "Akun"]].map(([href, nama]) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className={`rounded-lg px-3 py-1.5 ${path === href ? "bg-coral text-[#2D3142]" : ""}`}>{nama}</Link>
        ))}
        <div className="ml-auto flex gap-2">
          <Tema />
          <form action={keluar}><button className="kecil">Keluar</button></form>
        </div>
      </div>
    </nav>
  );
}
