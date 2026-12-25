import { ArrowLeft, ExternalLink, Eye } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { sudahMasuk } from "../../../lib/auth";
import { db } from "../../../lib/server";
import Bintang from "../../bintang";
import { huruf } from "../../kartu-live";
import Nav from "../../nav";
import { durasi, selisih, wib } from "../../waktu";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: `@${(await params).username}` };
}

// Rentang 3 jam (WIB) yang paling sering jadi waktu mulai.
// Hanya ditampilkan kalau ada minimal 5 live dan setidaknya separuhnya masuk rentang itu.
function jamBiasa(mulai: string[]) {
  if (mulai.length < 5) return "Data belum cukup";
  const jam = mulai.map((t) => new Date(Date.parse(t) + 7 * 3600e3).getUTCHours());
  let awal = 0, banyak = 0;
  for (let j = 0; j < 24; j++) {
    const n = jam.filter((x) => (x - j + 24) % 24 < 3).length;
    // kalau seri, pilih rentang yang jam pertamanya memang terisi
    if (n > banyak || (n === banyak && !jam.includes(awal) && jam.includes(j))) [awal, banyak] = [j, n];
  }
  if (banyak * 2 < mulai.length) return "Tidak menentu";
  const tulis = (j: number) => `${String(j % 24).padStart(2, "0")}.00`;
  return `${tulis(awal)} sampai ${tulis(awal + 3)}`;
}

export default async function DetailAkun({ params }: Props) {
  if (!(await sudahMasuk())) redirect("/");
  const username = (await params).username.toLowerCase();

  const { data: akun, error } = await db().from("akun")
    .select("id, username, nama_tampil, aktif, sedang_live, gagal_beruntun, terakhir_dicek, favorit")
    .eq("username", username).maybeSingle();
  if (error) throw new Error(error.message);
  if (!akun) notFound();

  const kini = Date.now();
  const batas = new Date(kini - 14 * 864e5).toISOString();
  const riwayat = await db().from("riwayat_live")
    .select("id, mulai, selesai")
    .eq("akun_id", akun.id)
    .or(`selesai.is.null,mulai.gte.${batas}`)
    .order("mulai", { ascending: false });
  if (riwayat.error) throw new Error(riwayat.error.message);

  const live = riwayat.data.map((r) => ({ ...r, menit: selisih(r.mulai, r.selesai ? Date.parse(r.selesai) : kini) }));
  const total = live.reduce((n, r) => n + r.menit, 0);
  const sekarang = live.find((r) => !r.selesai);
  const sedangLive = akun.aktif && akun.sedang_live;
  const nama = akun.nama_tampil ?? akun.username;

  const status = !akun.aktif ? "Dijeda, tidak dicek"
    : sedangLive ? `Sedang live${sekarang ? `, sekitar ${durasi(sekarang.menit)}` : ""}`
    : akun.gagal_beruntun ? "Belum diketahui" : "Offline";
  const angka = [
    ["Jumlah live", live.length],
    ["Total durasi", live.length ? durasi(total) : "-"],
    ["Rata-rata durasi", live.length ? durasi(Math.round(total / live.length)) : "-"],
    ["Biasanya mulai (WIB)", jamBiasa(live.map((r) => r.mulai))],
  ];

  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl space-y-6 p-4">
        <Link href="/akun" className="inline-flex items-center gap-1.5 text-sm text-muted hover:text-coral">
          <ArrowLeft size={16} />Semua akun
        </Link>

        <header className="flex flex-wrap items-center gap-4">
          <span aria-hidden className={`grid size-16 shrink-0 place-items-center rounded-full bg-line text-2xl font-semibold ${sedangLive ? "ring-2 ring-coral" : ""}`}>
            {huruf(nama)}
          </span>
          <div className="min-w-0 flex-1 break-words">
            <div className="flex items-start gap-1">
              <h1 className="text-2xl font-semibold">{nama}</h1>
              <Bintang id={akun.id} favorit={akun.favorit} nama={nama} />
            </div>
            <p className="text-muted">@{akun.username}</p>
            <p className="mt-1">{status}</p>
            {akun.gagal_beruntun > 0 && (
              <p className="text-sm text-muted">{akun.gagal_beruntun} kali gagal dicek berturut-turut.</p>
            )}
            {akun.terakhir_dicek && <p className="text-sm text-muted">Terakhir dicek {wib(akun.terakhir_dicek)}</p>}
          </div>
          {sedangLive ? (
            <a className="tombol w-full sm:w-auto" href={`https://www.tiktok.com/@${akun.username}/live`} target="_blank" rel="noreferrer">
              <Eye size={16} />Tonton
            </a>
          ) : (
            <a className="kecil w-full sm:w-auto" href={`https://www.tiktok.com/@${akun.username}`} target="_blank" rel="noreferrer">
              <ExternalLink size={16} />Buka profil
            </a>
          )}
        </header>

        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {angka.map(([label, nilai]) => (
            <div key={label} className="kartu">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-xl font-semibold">{nilai}</dd>
            </div>
          ))}
        </dl>

        <section className="space-y-2">
          <h2 className="text-xl font-semibold">Live 14 hari terakhir</h2>
          <p className="text-sm text-muted">Waktu dan durasi adalah perkiraan (WIB).</p>
          {!live.length && <p className="text-muted">Belum ada live yang tercatat.</p>}
          <ul className="space-y-2">
            {live.map((r) => (
              <li key={r.id} className="kartu grid gap-1 md:grid-cols-3 md:items-center">
                <p className="text-sm">Mulai {wib(r.mulai)}</p>
                <p className="text-sm">{r.selesai ? `Selesai ${wib(r.selesai)}` : <span className="rounded-full bg-coral px-2 py-0.5 text-[#2D3142]">Masih live</span>}</p>
                <p className="text-sm md:text-right">{durasi(r.menit)}</p>
              </li>
            ))}
          </ul>
        </section>
      </main>
    </>
  );
}
