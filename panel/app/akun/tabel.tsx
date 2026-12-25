"use client";
import { ArrowUpToLine, Download, ExternalLink, Pause, Play, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState, useTransition } from "react";
import type { Akun } from "../../lib/akun";
import { ubahAkun } from "../aksi";
import Bintang from "../bintang";
import { unduh } from "../unduh";
import { wib } from "../waktu";

const nama = (a: Akun) => a.nama_tampil ?? a.username;
const status = (a: Akun) => (!a.aktif ? "Dijeda" : a.gagal_beruntun >= 5 ? "Perlu dicek" : a.sedang_live ? "Live" : a.gagal_beruntun ? "Gagal" : "Offline");
const KOLOM = {
  antrian: ["Antrian", (a: Akun, b: Akun) => a.urutan - b.urutan],
  nama: ["Nama", (a: Akun, b: Akun) => nama(a).localeCompare(nama(b))],
  status: ["Status", (a: Akun, b: Akun) => status(a).localeCompare(status(b))],
  live: ["Terakhir live", (a: Akun, b: Akun) => (a.terakhir_live ?? "").localeCompare(b.terakhir_live ?? "")],
} as const;
type Kunci = keyof typeof KOLOM;

export default function Tabel({ akun }: { akun: Akun[] }) {
  const [cari, setCari] = useState("");
  const [filter, setFilter] = useState("Semua");
  const [urut, setUrut] = useState<[Kunci, number]>(["antrian", 1]);
  const [format, setFormat] = useState("@");
  const [hal, setHal] = useState(1);
  const [pilih, setPilih] = useState<number[]>([]);
  const [tunggu, mulai] = useTransition();

  const q = cari.trim().replace(/^@/, "").toLowerCase();
  const daftar = akun
    .filter((a) => filter === "Semua" || (filter === "Favorit" ? a.favorit : filter === "Gagal" ? a.gagal_beruntun > 0 : status(a) === filter))
    .filter((a) => `${a.username} ${a.nama_tampil ?? ""}`.toLowerCase().includes(q))
    .sort((a, b) => KOLOM[urut[0]][1](a, b) * urut[1]);
  const jumlahHal = Math.max(1, Math.ceil(daftar.length / 50));
  const ini = Math.min(hal, jumlahHal);
  const baris = daftar.slice((ini - 1) * 50, ini * 50);
  const dipilih = pilih.filter((id) => baris.some((b) => b.id === id));
  const semua = baris.length > 0 && baris.every((a) => pilih.includes(a.id));

  // pilihan dikosongkan saat tampilan berubah, supaya yang tersembunyi tidak ikut terhapus
  const reset = () => { setHal(1); setPilih([]); };
  function jalankan(aksi: Parameters<typeof ubahAkun>[0], ids: number[]) {
    if (aksi === "hapus" && !confirm(`Hapus ${ids.length} akun beserta riwayatnya?`)) return;
    mulai(async () => { await ubahAkun(aksi, ids); setPilih([]); });
  }

  // yang dicentang saja, atau semua yang tampil sesuai cari, filter, dan urutan
  function txt() {
    const isi = (pilih.length ? daftar.filter((a) => pilih.includes(a.id)) : daftar).map((a) =>
      format === "link" ? `https://www.tiktok.com/@${a.username}` : (format === "@" ? "@" : "") + a.username);
    unduh("daftar-akun.txt", isi.join("\r\n"));
  }

  return (
    <section className={`space-y-3 ${pilih.length ? "pb-24" : ""}`}>
      <input value={cari} onChange={(e) => { setCari(e.target.value); reset(); }} placeholder="Cari nama atau username" aria-label="Cari" className="isian" />
      <div className="flex flex-wrap items-center gap-2">
        {["Semua", "Favorit", "Live", "Dijeda", "Gagal"].map((f) => (
          <button key={f} onClick={() => { setFilter(f); reset(); }} className={`kecil ${filter === f ? "bg-coral text-[#2D3142]" : ""}`}>{f}</button>
        ))}
        <label className="kecil md:hidden">
          <input type="checkbox" checked={semua} onChange={() => setPilih(semua ? [] : baris.map((a) => a.id))} /> Pilih semua
        </label>
      </div>
      <div className="flex flex-wrap gap-2">
        <select aria-label="Format TXT" value={format} onChange={(e) => setFormat(e.target.value)} className="kecil bg-card">
          <option value="@">@username</option>
          <option value="polos">username</option>
          <option value="link">link profil</option>
        </select>
        <button className="kecil" onClick={txt} disabled={!daftar.length}>
          <Download size={16} />Unduh TXT ({pilih.length || daftar.length})
        </button>
      </div>
      {dipilih.length > 0 && (
        <div className="kartu fixed inset-x-3 bottom-3 z-10 mx-auto flex max-w-xl flex-wrap items-center gap-2 shadow-lg">
          <span>{dipilih.length} dipilih</span>
          {(["jeda", "aktifkan", "hapus"] as const).map((x) => (
            <button key={x} disabled={tunggu} onClick={() => jalankan(x, dipilih)} className="kecil capitalize">{x === "jeda" ? <Pause size={16} /> : x === "aktifkan" ? <Play size={16} /> : <Trash2 size={16} />}{x}</button>
          ))}
        </div>
      )}
      <table className="block w-full md:table md:overflow-hidden md:rounded-2xl md:bg-card">
        <thead className="hidden bg-nav text-left text-white md:table-header-group">
          <tr>
            <th className="p-3"><input type="checkbox" aria-label="Pilih semua" checked={semua} onChange={() => setPilih(semua ? [] : baris.map((a) => a.id))} /></th>
            {(Object.keys(KOLOM) as Kunci[]).map((k) => (
              <th key={k} className="p-3" aria-sort={urut[0] !== k ? undefined : urut[1] > 0 ? "ascending" : "descending"}>
                <button onClick={() => { setUrut([k, urut[0] === k ? -urut[1] : 1]); reset(); }}>
                  {KOLOM[k][0]} {urut[0] === k ? (urut[1] > 0 ? "▲" : "▼") : ""}
                </button>
              </th>
            ))}
            <th className="p-3">Aksi</th>
          </tr>
        </thead>
        <tbody className="block md:table-row-group">
          {baris.map((a) => (
            <tr key={a.id} className="kartu mb-2 block transition-colors hover:bg-line/20 md:mb-0 md:table-row md:border-b md:border-line">
              <td className="inline-block pr-2 md:table-cell md:p-3">
                <input type="checkbox" aria-label={`Pilih ${a.username}`} checked={pilih.includes(a.id)}
                  onChange={() => setPilih(pilih.includes(a.id) ? pilih.filter((i) => i !== a.id) : [...pilih, a.id])} />
              </td>
              <td className="hidden p-3 md:table-cell">{akun.indexOf(a) + 1}</td>
              <td className="inline-block break-all align-top md:table-cell md:p-3 md:align-middle">
                <div className="flex items-start gap-1">
                <Bintang id={a.id} favorit={a.favorit} nama={nama(a)} />
                <Link href={`/akun/${a.username}`} className="block font-medium hover:text-coral">
                  {nama(a)}<span className="block text-sm font-normal text-muted">@{a.username}</span>
                </Link>
                </div>
              </td>
              <td className="block py-1 md:table-cell md:p-3">
                <span className={status(a) === "Live" ? "rounded-full bg-coral px-2 py-0.5 text-sm text-[#2D3142]" : ""}>{status(a)}</span>
              </td>
              <td className="block pb-2 text-sm md:table-cell md:p-3">
                <span className="md:hidden">Terakhir live: </span>{a.terakhir_live ? wib(a.terakhir_live) : "-"}
              </td>
              <td className="block md:table-cell md:whitespace-nowrap md:p-3">
                <div className="flex flex-wrap gap-1 md:flex-nowrap">
                  <a className="kecil" href={`https://www.tiktok.com/@${a.username}`} target="_blank" rel="noreferrer" title="Buka profil" aria-label="Buka profil">
                    <ExternalLink size={16} /><span className="md:hidden">Profil</span>
                  </a>
                  {([
                    a.aktif ? ["jeda", "Jeda", Pause] : ["aktifkan", "Aktifkan", Play],
                    ["atas", "Ke atas", ArrowUpToLine],
                    ["hapus", "Hapus", Trash2],
                  ] as [Parameters<typeof ubahAkun>[0], string, typeof Pause][]).map(([aksi, label, Ikon]) => (
                    <button key={aksi} disabled={tunggu} className="kecil" title={label} aria-label={label} onClick={() => jalankan(aksi, [a.id])}>
                      <Ikon size={16} /><span className="md:hidden">{label}</span>
                    </button>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {!daftar.length && <p className="text-muted">{akun.length ? "Tidak ada akun yang cocok." : "Belum ada akun. Buka Tambah akun di atas."}</p>}
      {jumlahHal > 1 && (
        <div className="flex items-center gap-3">
          <button className="kecil" disabled={ini === 1} onClick={() => { setHal(ini - 1); setPilih([]); }}>Sebelumnya</button>
          Halaman {ini} dari {jumlahHal}
          <button className="kecil" disabled={ini === jumlahHal} onClick={() => { setHal(ini + 1); setPilih([]); }}>Berikutnya</button>
        </div>
      )}
    </section>
  );
}
