"use client";
import { Plus, Search, X } from "lucide-react";
import { useActionState, useEffect, useRef, useState } from "react";
import { masuk, tambah } from "./aksi";
import Unggah from "./unggah";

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

export function Tambah({ ringkasan }: { ringkasan: string }) {
  const jendela = useRef<HTMLDialogElement>(null);
  const [teks, setTeks] = useState("");
  const [posisi, setPosisi] = useState("akhir");
  const [berkas, setBerkas] = useState<{ nama: string; baris: number }[]>([]);
  const [r, aksi, tunggu] = useActionState(tambah, null);
  useEffect(() => { if (r?.pesan) { setTeks(""); setBerkas([]); } }, [r]);
  return (
    <>
    <header className="flex items-start justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">Akun</h1>
        <p className="text-sm text-muted">{ringkasan}</p>
      </div>
      <button type="button" className="tombol shrink-0" onClick={() => jendela.current?.showModal()}><Plus size={16} />Tambah akun</button>
    </header>
    {/* klik di luar sengaja tidak menutup, supaya tempelan tidak hilang */}
    <dialog ref={jendela} aria-labelledby="judul-tambah"
      className="m-0 mt-auto max-h-[90dvh] w-full max-w-none overflow-y-auto rounded-t-2xl border border-line bg-card p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] text-ink backdrop:bg-black/60 sm:m-auto sm:max-w-lg sm:rounded-2xl">
      <div className="flex items-center justify-between">
        <h2 id="judul-tambah" className="text-lg font-semibold">Tambah akun</h2>
        <button type="button" aria-label="Tutup" className="kecil" onClick={() => jendela.current?.close()}><X size={16} /></button>
      </div>
      <form action={aksi} className="mt-3 space-y-3">
        <textarea name="teks" rows={5} value={teks} onChange={(e) => setTeks(e.target.value)} className="isian" placeholder="Satu per baris: nama, @nama, atau link profil" aria-label="Daftar akun" />
        <Unggah berkas={berkas}
          tambah={(isi, b) => { setTeks((t) => (t ? `${t}\n${isi}` : isi)); setBerkas((x) => [...x, b]); }}
          kosongkan={() => { setTeks(""); setBerkas([]); }} />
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
    </dialog>
    </>
  );
}
