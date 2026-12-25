import { sudahMasuk } from "../lib/auth";
import { semuaAkun, type Akun } from "../lib/akun";
import { db } from "../lib/server";
import { ubahAkun } from "./aksi";
import { Masuk, Tambah } from "./form";

export const dynamic = "force-dynamic";

const FILTER = { semua: "Semua", live: "Live", jeda: "Dijeda", gagal: "Gagal" };
const cocok: Record<string, (a: Akun) => boolean> = {
  live: (a) => a.aktif && a.sedang_live,
  jeda: (a) => !a.aktif,
  gagal: (a) => a.gagal_beruntun > 0,
};
const wib = (t: string) => new Date(t).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });
function lama(mulai: string) {
  const m = Math.max(0, Math.floor((Date.now() - Date.parse(mulai)) / 60000));
  return m < 60 ? `${m} menit` : `${Math.floor(m / 60)} jam ${m % 60} menit`;
}

export default async function Home({ searchParams }: { searchParams: Promise<{ q?: string; f?: string; h?: string }> }) {
  if (!(await sudahMasuk())) return <Masuk />;
  const { q = "", f = "semua", h = "1" } = await searchParams;
  const [akun, terbuka, terakhir] = await Promise.all([
    semuaAkun(),
    db().from("riwayat_live").select("akun_id, mulai").is("selesai", null),
    db().from("putaran").select("mulai").order("mulai", { ascending: false }).limit(1),
  ]);
  const mulai = new Map((terbuka.data ?? []).map((r) => [r.akun_id, r.mulai]));
  const live = akun.filter(cocok.live);
  const cari = q.trim().replace(/^@/, "").toLowerCase();
  const daftar = akun.filter((a) => (cocok[f]?.(a) ?? true) && `${a.username} ${a.nama_tampil ?? ""}`.toLowerCase().includes(cari));
  const jumlahHal = Math.max(1, Math.ceil(daftar.length / 50));
  const hal = Math.min(jumlahHal, Math.max(1, Number(h) || 1));
  const url = (ubah: object) => "?" + new URLSearchParams({ q, f, h: "1", ...ubah });

  return (
    <main className="space-y-6 pb-10">
      <header>
        <h1 className="text-3xl font-semibold">{live.length} sedang live</h1>
        <p className="text-muted">
          dari {akun.length} akun, {akun.filter(cocok.gagal).length} gagal dicek.
          {" "}Putaran terakhir: {terakhir.data?.[0] ? wib(terakhir.data[0].mulai) + " WIB" : "belum ada"}.
        </p>
        <a href={url({})} className="kecil mt-2">Muat ulang</a>
      </header>

      <section className="grid gap-3 sm:grid-cols-2">
        {live.map((a) => (
          <article key={a.id} className="kartu space-y-2">
            <span className="rounded-full bg-[#9E4F37] px-2 py-0.5 text-xs text-[#FFF6E5]">Live</span>
            <h2 className="break-words font-semibold">{a.nama_tampil ?? a.username}</h2>
            <p className="text-sm text-muted">@{a.username}{mulai.has(a.id) && `, sekitar ${lama(mulai.get(a.id))}`}</p>
            <a className="tombol" href={`https://www.tiktok.com/@${a.username}/live`} target="_blank" rel="noreferrer">Tonton</a>
          </article>
        ))}
      </section>

      <Tambah />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Daftar akun</h2>
        <form className="flex gap-2">
          <input type="hidden" name="f" value={f} />
          <input key={q} name="q" defaultValue={q} placeholder="Cari nama atau username" aria-label="Cari" className="isian" />
          <button className="tombol">Cari</button>
        </form>
        <nav className="flex flex-wrap gap-2">
          {Object.entries(FILTER).map(([k, v]) => (
            <a key={k} href={url({ f: k })} className={`kecil ${f === k ? "bg-line text-[#2F2A27]" : ""}`}>{v}</a>
          ))}
        </nav>
        {!daftar.length && <p className="text-muted">{akun.length ? "Tidak ada akun yang cocok." : "Belum ada akun. Buka Tambah akun di atas."}</p>}
        <ul className="space-y-2">
          {daftar.slice((hal - 1) * 50, hal * 50).map((a) => (
            <li key={a.id} className="kartu flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="break-words font-medium">{a.nama_tampil ?? a.username}</p>
                <p className="text-sm text-muted">
                  @{a.username}{!a.aktif ? ", dijeda" : a.sedang_live ? ", live" : ""}{a.gagal_beruntun > 0 && `, gagal ${a.gagal_beruntun}x`}
                </p>
              </div>
              <form action={ubahAkun} className="flex items-start gap-2">
                <input type="hidden" name="id" value={a.id} />
                <button className="kecil" name="aksi" value={a.aktif ? "jeda" : "aktifkan"}>{a.aktif ? "Jeda" : "Aktifkan"}</button>
                <button className="kecil" name="aksi" value="atas">Ke atas</button>
                <details>
                  <summary className="kecil list-none">Hapus</summary>
                  <button className="kecil mt-1 bg-[#9E4F37] text-[#FFF6E5]" name="aksi" value="hapus">Ya, hapus</button>
                </details>
              </form>
            </li>
          ))}
        </ul>
        {jumlahHal > 1 && (
          <p className="flex items-center gap-3">
            {hal > 1 && <a className="kecil" href={url({ h: hal - 1 })}>Sebelumnya</a>}
            Halaman {hal} dari {jumlahHal}
            {hal < jumlahHal && <a className="kecil" href={url({ h: hal + 1 })}>Berikutnya</a>}
          </p>
        )}
      </section>
    </main>
  );
}
