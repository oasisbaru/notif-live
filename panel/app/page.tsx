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
  const [akun, terbuka, terakhir, atur] = await Promise.all([
    semuaAkun(),
    db().from("riwayat_live").select("akun_id, mulai").is("selesai", null),
    db().from("putaran").select("mulai").order("mulai", { ascending: false }).limit(1),
    db().from("pengaturan").select("jumlah_job").single(),
  ]);
  const mulai = new Map((terbuka.data ?? []).map((r) => [r.akun_id, r.mulai]));
  const live = akun.filter((a) => a.aktif && a.sedang_live)
    .sort((a, b) => Number(b.favorit) - Number(a.favorit)); // favorit di depan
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
