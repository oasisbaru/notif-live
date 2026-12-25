import { sudahMasuk } from "../lib/auth";
import { semuaAkun } from "../lib/akun";
import { db } from "../lib/server";
import { Masuk } from "./form";
import { Eye } from "lucide-react";
import Nav from "./nav";
import { wib } from "./waktu";

export const metadata = { title: "Beranda" };
export const dynamic = "force-dynamic";

function lama(mulai: string) {
  const m = Math.max(0, Math.floor((Date.now() - Date.parse(mulai)) / 60000));
  return m < 60 ? `${m} menit` : `${Math.floor(m / 60)} jam ${m % 60} menit`;
}

export default async function Beranda() {
  if (!(await sudahMasuk())) return <Masuk />;
  const [akun, terbuka, terakhir] = await Promise.all([
    semuaAkun(),
    db().from("riwayat_live").select("akun_id, mulai").is("selesai", null),
    db().from("putaran").select("mulai").order("mulai", { ascending: false }).limit(1),
  ]);
  const mulai = new Map((terbuka.data ?? []).map((r) => [r.akun_id, r.mulai]));
  const live = akun.filter((a) => a.aktif && a.sedang_live);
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
          <article key={a.id} className="kartu space-y-2">
            <span className="rounded-full bg-coral px-2 py-0.5 text-xs text-[#2D3142]">Live</span>
            <h2 className="break-words font-semibold">{a.nama_tampil ?? a.username}</h2>
            <p className="text-sm text-muted">@{a.username}{mulai.has(a.id) && `, sekitar ${lama(mulai.get(a.id))}`}</p>
            <a className="tombol" href={`https://www.tiktok.com/@${a.username}/live`} target="_blank" rel="noreferrer"><Eye size={16} />Tonton</a>
          </article>
        ))}
      </section>

      </main>
    </>
  );
}
