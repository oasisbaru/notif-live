"use client";
import { Plus, Search, Upload } from "lucide-react";
import { useActionState, useEffect, useState } from "react";
import { masuk, tambah } from "./aksi";

export function Masuk() {
  const [salah, aksi, tunggu] = useActionState(masuk, "");
  return (
    <form action={aksi} className="kartu mx-auto mt-24 max-w-sm space-y-3">
      <h1 className="text-2xl font-semibold">Notif Live</h1>
      <input type="password" name="password" placeholder="Password" aria-label="Password" required className="isian" />
      <button className="tombol w-full" disabled={tunggu}>{tunggu ? "Memeriksa…" : "Masuk"}</button>
      {salah && <p role="alert">{salah}</p>}
    </form>
  );
}

export function Tambah() {
  const [teks, setTeks] = useState("");
  const [posisi, setPosisi] = useState("akhir");
  const [r, aksi, tunggu] = useActionState(tambah, null);
  useEffect(() => { if (r?.pesan) setTeks(""); }, [r]);
  return (
    <details className="kartu">
      <summary className="cursor-pointer font-semibold hover:text-coral"><Plus size={16} className="mr-1 inline" />Tambah akun</summary>
      <form action={aksi} className="mt-3 space-y-3">
        <textarea name="teks" rows={5} value={teks} onChange={(e) => setTeks(e.target.value)} className="isian" placeholder="Satu per baris: nama, @nama, atau link profil" aria-label="Daftar akun" />
        <p className="flex items-center gap-1.5 text-sm"><Upload size={16} />Unggah .txt atau .csv</p>
        <input type="file" accept=".txt,.csv" className="block w-full text-sm" onChange={async (e) => {
          const f = e.target.files?.[0];
          if (f) { const isi = await f.text(); setTeks((t) => (t ? t + "\n" : "") + isi); }
          e.target.value = "";
        }} />
        <input type="hidden" name="posisi" value={posisi} />
        <label className="block">Masuk di{" "}
          <select value={posisi} onChange={(e) => setPosisi(e.target.value)} className="kecil bg-card">
            <option value="akhir">akhir antrian</option>
            <option value="awal">awal antrian</option>
          </select>
        </label>
        <div className="flex gap-2">
          <button className="kecil" name="langkah" value="periksa" disabled={tunggu}><Search size={16} />Periksa</button>
          {!!r?.baru.length && !r.pesan && <button className="tombol" name="langkah" value="simpan" disabled={tunggu}><Plus size={16} />Simpan</button>}
        </div>
        {r && (
          <div role="status" className="text-sm">
            <p>{r.gagal ?? r.pesan ?? `Baru ${r.baru.length}, sudah ada ${r.ada}, tidak valid ${r.salah.length}.`}</p>
            {!!r.salah.length && <p className="break-all text-muted">Tidak valid: {r.salah.slice(0, 20).join(", ")}</p>}
          </div>
        )}
      </form>
    </details>
  );
}
