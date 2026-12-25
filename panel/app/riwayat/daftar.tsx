"use client";
import { Download, Eye } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { unduh } from "../unduh";
import { durasi, wib } from "../waktu";

export type Baris = { id: number; mulai: string; selesai: string | null; akun: { username: string; nama_tampil: string | null } };

const tanggal = (t: string | number) => new Date(t).toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
// nama dari TikTok bisa diawali tanda rumus, jadi diberi petik supaya tidak dijalankan Excel
const sel = (v: string | number) => `"${String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;

export default function Daftar({ data, kini }: { data: Baris[]; kini: number }) {
  const [rentang, setRentang] = useState("14");
  const [hari, setHari] = useState("");
  const [cari, setCari] = useState("");
  const [status, setStatus] = useState("semua");
  const [urut, setUrut] = useState("terbaru");
  const [batas, setBatas] = useState(50);

  const menit = (b: Baris) => Math.max(0, Math.round(((b.selesai ? Date.parse(b.selesai) : kini) - Date.parse(b.mulai)) / 60000));
  const nama = (b: Baris) => b.akun.nama_tampil ?? b.akun.username;
  const q = cari.trim().replace(/^@/, "").toLowerCase();
  const sejak = tanggal(kini - (Number(rentang) - 1) * 864e5);

  const daftar = data
    .filter((b) => (hari ? tanggal(b.mulai) === hari : !b.selesai || tanggal(b.mulai) >= sejak))
    .filter((b) => status === "semua" || (status === "live") === !b.selesai)
    .filter((b) => `@${b.akun.username} ${b.akun.nama_tampil ?? ""}`.toLowerCase().includes(q))
    .sort((a, b) =>
      urut === "durasi" ? menit(b) - menit(a)
        : urut === "nama" ? nama(a).localeCompare(nama(b))
          : (urut === "terlama" ? 1 : -1) * (Date.parse(a.mulai) - Date.parse(b.mulai)));

  const total = daftar.reduce((n, b) => n + menit(b), 0);
  // judul hari hanya dipakai kalau urut waktu, supaya urutan lain tidak terpecah
  const perHari = urut === "terbaru" || urut === "terlama";
  const kelompok: [string, Baris[]][] = [];
  for (const b of daftar.slice(0, batas)) {
    const kunci = perHari ? tanggal(b.mulai) : "";
    if (kelompok.at(-1)?.[0] !== kunci) kelompok.push([kunci, []]);
    kelompok.at(-1)![1].push(b);
  }
  const judulHari = (k: string) =>
    k === tanggal(kini) ? "Hari ini"
      : k === tanggal(kini - 864e5) ? "Kemarin"
        : new Date(`${k}T12:00:00+07:00`).toLocaleDateString("id-ID", { timeZone: "Asia/Jakarta", weekday: "long", day: "numeric", month: "long" });
  const jam = (t: string) => new Date(t).toLocaleTimeString("id-ID", { timeZone: "Asia/Jakarta", hour: "2-digit", minute: "2-digit" });
  const waktu = (b: Baris) => {
    if (!perHari) return b.selesai ? `${wib(b.mulai)} - ${wib(b.selesai)}` : wib(b.mulai);
    if (!b.selesai) return jam(b.mulai);
    return `${jam(b.mulai)} - ${tanggal(b.selesai) === tanggal(b.mulai) ? jam(b.selesai) : wib(b.selesai)}`;
  };

  function csv() {
    const baris = daftar.map((b) =>
      [b.akun.username, b.akun.nama_tampil ?? "", wib(b.mulai), b.selesai ? wib(b.selesai) : "", menit(b), b.selesai ? "selesai" : "live"].map(sel).join(","));
    unduh("riwayat-live.csv", "\uFEFF" + ["username,nama,mulai_wib,selesai_wib,durasi_menit,status", ...baris].join("\r\n"));
  }
  const pilihan = (label: string, nilai: string, set: (v: string) => void, isi: string[][]) => (
    <select aria-label={label} value={nilai} onChange={(e) => { set(e.target.value); setBatas(50); }} className="kecil bg-card">
      {isi.map(([v, t]) => <option key={v} value={v}>{t}</option>)}
    </select>
  );

  return (
    <section className="space-y-3">
      <header>
        <h1 className="text-2xl font-semibold">Riwayat</h1>
        <p className="text-sm text-muted">{daftar.length} live, total {durasi(total)}</p>
      </header>
      <input value={cari} onChange={(e) => { setCari(e.target.value); setBatas(50); }} placeholder="Cari akun" aria-label="Cari akun" className="isian" />
      <div className="flex flex-wrap items-center gap-2">
        {pilihan("Rentang", rentang, (v) => { setRentang(v); setHari(""); }, [["1", "Hari ini"], ["7", "7 hari"], ["14", "14 hari"]])}
        <input type="date" aria-label="Tanggal tertentu" value={hari} onChange={(e) => { setHari(e.target.value); setBatas(50); }} className="kecil bg-card" />
        {pilihan("Status", status, setStatus, [["semua", "Semua status"], ["live", "Masih live"], ["selesai", "Selesai"]])}
        {pilihan("Urutan", urut, setUrut, [["terbaru", "Terbaru"], ["terlama", "Terlama"], ["durasi", "Durasi terpanjang"], ["nama", "Nama"]])}
        <button className="tombol" onClick={csv} disabled={!daftar.length}><Download size={16} />Unduh CSV</button>
      </div>
      <p className="text-sm text-muted">14 hari terakhir. Waktu dan durasi adalah perkiraan (WIB).</p>
      {kelompok.map(([kunci, isi]) => (
        <div key={kunci} className="space-y-2">
          {kunci && <h2 className="pt-2 font-semibold">{judulHari(kunci)}</h2>}
          <ul className="space-y-2">
            {isi.map((b) => (
              <li key={b.id} className="kartu flex flex-wrap items-center gap-x-4 gap-y-3 transition-colors hover:border-coral">
                <Link className="min-w-0 flex-1 break-words font-medium hover:text-coral" title="Lihat detail akun ini" href={`/akun/${b.akun.username}`}>
                  {nama(b)}
                  {!b.selesai && <span className="ml-2 inline-block rounded-full bg-coral px-2 text-xs leading-5 text-[#2D3142]">Live</span>}
                  <span className="block text-sm font-normal text-muted">@{b.akun.username}</span>
                </Link>
                <div className="text-right text-sm">
                  <p>{waktu(b)}</p>
                  <p className="text-muted">{durasi(menit(b))}</p>
                </div>
                {/* lebar tetap, supaya kolom waktu sejajar di semua baris */}
                {b.selesai ? <span className="hidden w-28 sm:block" /> : (
                  <a className="tombol w-full sm:w-28" href={`https://www.tiktok.com/@${b.akun.username}/live`} target="_blank" rel="noreferrer">
                    <Eye size={16} />Tonton
                  </a>
                )}
              </li>
            ))}
          </ul>
        </div>
      ))}
      {!daftar.length && <p className="text-muted">Tidak ada riwayat untuk filter ini.</p>}
      {daftar.length > batas && <button className="kecil" onClick={() => setBatas(batas + 50)}>Tampilkan lagi</button>}
    </section>
  );
}
