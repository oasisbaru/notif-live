"use client";
import { useTransition } from "react";
import { ubahJumlahJob } from "./aksi";

export default function PilihJob({ jumlah }: { jumlah: number }) {
  const [tunggu, mulai] = useTransition();
  return (
    <section className="kartu flex flex-wrap items-center justify-between gap-3">
      <div>
        <h2 className="font-semibold">Jumlah job pengecek</h2>
        <p className="text-sm text-muted">Berlaku mulai run berikutnya.</p>
      </div>
      <div className="flex gap-2" role="group" aria-label="Jumlah job">
        {[1, 2, 3].map((n) => (
          <button key={n} disabled={tunggu} aria-pressed={n === jumlah} onClick={() => mulai(() => ubahJumlahJob(n))}
            className={`kecil w-12 ${n === jumlah ? "bg-coral text-[#2D3142]" : ""}`}>{n}</button>
        ))}
      </div>
    </section>
  );
}
