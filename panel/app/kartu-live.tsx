import { Eye, Star } from "lucide-react";
import Link from "next/link";

// emoji gabungan tetap utuh sebagai satu huruf
export const huruf = (nama: string) =>
  [...new Intl.Segmenter().segment(nama)][0]?.segment.toUpperCase() ?? "?";

export default function KartuLive({ username, nama, lama, favorit }: { username: string; nama: string; lama?: string; favorit?: boolean }) {
  return (
    <article className="kartu flex flex-col overflow-hidden p-0">
      {/* dua tautan terpisah: area detail di atas, Tonton di bawah garis */}
      <Link href={`/akun/${username}`} className="flex flex-1 items-center gap-3 p-4 transition-colors hover:bg-line/30 focus-visible:-outline-offset-2">
        <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-line text-lg font-semibold text-ink ring-2 ring-coral">
          {huruf(nama)}
        </span>
        <span className="min-w-0 break-words">
          <span className="block font-semibold">
            {favorit && <Star size={14} aria-label="Favorit" className="mr-1 inline fill-coral text-coral" />}{nama}
          </span>
          <span className="block text-sm text-muted">@{username}</span>
          <span className="block text-sm">{lama ? `Live sekitar ${lama}` : "Sedang live"}</span>
        </span>
      </Link>
      <div className="border-t border-line p-3">
        <a className="tombol w-full" href={`https://www.tiktok.com/@${username}/live`} target="_blank" rel="noreferrer">
          <Eye size={16} />Tonton
        </a>
      </div>
    </article>
  );
}
