"use client";
import { Download } from "lucide-react";
import { useState } from "react";
import { unduh } from "../unduh";
import { wib } from "../waktu";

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
  const durasi = (m: number) => (m < 60 ? `${m} menit` : `${Math.floor(m / 60)} jam ${m % 60} menit`);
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
      <input value={cari} onChange={(e) => { setCari(e.target.value); setBatas(50); }} placeholder="Cari akun" aria-label="Cari akun" className="isian" />
      <div className="flex flex-wrap items-center gap-2">
        {pilihan("Rentang", rentang, (v) => { setRentang(v); setHari(""); }, [["1", "Hari ini"], ["7", "7 hari"], ["14", "14 hari"]])}
        <input type="date" aria-label="Tanggal tertentu" value={hari} onChange={(e) => { setHari(e.target.value); setBatas(50); }} className="kecil bg-card" />
        {pilihan("Status", status, setStatus, [["semua", "Semua status"], ["live", "Masih live"], ["selesai", "Selesai"]])}
        {pilihan("Urutan", urut, setUrut, [["terbaru", "Terbaru"], ["terlama", "Terlama"], ["durasi", "Durasi terpanjang"], ["nama", "Nama"]])}
        <button className="tombol" onClick={csv} disabled={!daftar.length}><Download size={16} />Unduh CSV</button>
      </div>
      <p className="text-sm text-muted">{daftar.length} live. Waktu dan durasi adalah perkiraan (WIB).</p>
      <ul className="space-y-2">
        {daftar.slice(0, batas).map((b) => (
          <li key={b.id} className="kartu grid gap-1 transition-colors hover:border-coral md:grid-cols-4 md:items-center">
            <button className="break-all text-left font-medium" title="Lihat riwayat akun ini" onClick={() => { setCari("@" + b.akun.username); setBatas(50); }}>
              {nama(b)}<span className="block text-sm text-muted">@{b.akun.username}</span>
            </button>
            <p className="text-sm">Mulai {wib(b.mulai)}</p>
            <p className="text-sm">{b.selesai ? `Selesai ${wib(b.selesai)}` : <span className="rounded-full bg-coral px-2 py-0.5 text-[#2D3142]">Masih live</span>}</p>
            <p className="text-sm md:text-right">{durasi(menit(b))}</p>
          </li>
        ))}
      </ul>
      {!daftar.length && <p className="text-muted">Tidak ada riwayat untuk filter ini.</p>}
      {daftar.length > batas && <button className="kecil" onClick={() => setBatas(batas + 50)}>Tampilkan lagi</button>}
    </section>
  );
}
