import { TriangleAlert } from "lucide-react";
import { sudahMasuk } from "../lib/auth";
import { semuaAkun } from "../lib/akun";
import { db } from "../lib/server";
import { Masuk } from "./form";
import KartuLive from "./kartu-live";
import PilihJob from "./job";
import Nav from "./nav";
import { durasi, selisih, wib } from "./waktu";

export const metadata = { title: "Beranda" };
export const dynamic = "force-dynamic";

export default async function Beranda() {
  if (!(await sudahMasuk())) return <Masuk />;
  const [akun, terbuka, terakhir, atur, dicek] = await Promise.all([
    semuaAkun(),
    db().from("riwayat_live").select("akun_id, mulai").is("selesai", null),
    db().from("putaran").select("mulai").order("mulai", { ascending: false }).limit(1),
    db().from("pengaturan").select("jumlah_job").single(),
    db().from("akun").select("terakhir_dicek").not("terakhir_dicek", "is", null).order("terakhir_dicek", { ascending: false }).limit(1),
  ]);
  const mulai = new Map((terbuka.data ?? []).map((r) => [r.akun_id, r.mulai]));
  const live = akun.filter((a) => a.aktif && a.sedang_live)
    .sort((a, b) => Number(b.favorit) - Number(a.favorit)); // favorit di depan
  // tanda hidup terbaru: awal putaran atau akun terakhir dicek
  const denyut = Math.max(0, ...[terakhir.data?.[0]?.mulai, dicek.data?.[0]?.terakhir_dicek].filter(Boolean).map((t) => Date.parse(t!)));
  const diam = denyut ? Math.floor((Date.now() - denyut) / 60000) : 0;
  const angka = [
    ["Jumlah akun", akun.length],
    ["Sedang live", live.length],
    ["Gagal dicek", akun.filter((a) => a.gagal_beruntun > 0).length],
    ["Putaran terakhir (WIB)", terakhir.data?.[0] ? wib(terakhir.data[0].mulai) : "Belum ada"],
  ];
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl space-y-6 p-4">
        {diam >= 60 && (
          <p role="alert" className="flex items-start gap-2 rounded-2xl bg-coral p-4 font-medium text-[#2D3142]">
            <TriangleAlert size={20} className="shrink-0" />
            Pengecek terakhir jalan {durasi(diam)} lalu. Cek cron-job.org dan tab Actions di GitHub.
          </p>
        )}
        <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
          {angka.map(([label, nilai]) => (
            <div key={label} className="kartu">
              <dt className="text-sm text-muted">{label}</dt>
              <dd className="text-xl font-semibold">{nilai}</dd>
            </div>
          ))}
        </dl>
        <h1 className="text-2xl font-semibold">Sedang live</h1>
        {!live.length && <p className="text-muted">Belum ada akun yang live.</p>}
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {live.map((a) => (
            <KartuLive key={a.id} username={a.username} nama={a.nama_tampil ?? a.username} favorit={a.favorit}
              lama={mulai.has(a.id) ? durasi(selisih(mulai.get(a.id), Date.now())) : undefined} />
          ))}
        </section>
        {atur.data && <PilihJob jumlah={atur.data.jumlah_job} />}
      </main>
    </>
  );
}
