"use client";
import { Star } from "lucide-react";
import { useTransition } from "react";
import { ubahFavorit } from "./aksi";

export default function Bintang({ id, favorit, nama }: { id: number; favorit: boolean; nama: string }) {
  const [tunggu, mulai] = useTransition();
  const label = favorit ? "Hapus dari favorit" : "Jadikan favorit";
  return (
    <button type="button" disabled={tunggu} aria-pressed={favorit} aria-label={`${label}: ${nama}`} title={label}
      onClick={() => mulai(() => ubahFavorit(id, !favorit))}
      className="shrink-0 cursor-pointer rounded-lg p-1.5 text-muted transition hover:text-coral disabled:opacity-50">
      <Star size={18} className={favorit ? "fill-coral text-coral" : ""} />
    </button>
  );
}
