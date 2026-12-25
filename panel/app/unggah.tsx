"use client";
import { FileText, Upload } from "lucide-react";
import { useState } from "react";

type Berkas = { nama: string; baris: number };

export default function Unggah({ berkas, tambah, kosongkan }: {
  berkas: Berkas[]; tambah: (isi: string, b: Berkas) => void; kosongkan: () => void;
}) {
  const [diAtas, setDiAtas] = useState(false);
  const [salah, setSalah] = useState("");

  async function baca(daftar: FileList) {
    setSalah("");
    for (const f of Array.from(daftar)) {
      if (!/\.(txt|csv)$/i.test(f.name)) { setSalah(`${f.name} bukan file .txt atau .csv.`); continue; }
      const isi = (await f.text()).replace(/^\uFEFF/, "").trim();
      if (!isi) { setSalah(`${f.name} kosong.`); continue; }
      tambah(isi, { nama: f.name, baris: isi.split(/\r?\n/).filter((x) => x.trim()).length });
    }
  }

  return (
    <div className="space-y-2">
      <label
        onDragOver={(e) => { e.preventDefault(); setDiAtas(true); }}
        onDragLeave={() => setDiAtas(false)}
        onDrop={(e) => { e.preventDefault(); setDiAtas(false); baca(e.dataTransfer.files); }}
        className={`flex cursor-pointer flex-col items-center gap-1 rounded-xl border-2 border-dashed p-5 text-center transition hover:border-coral focus-within:border-coral ${diAtas ? "border-coral bg-line/30" : "border-line"}`}>
        <Upload size={22} className="text-coral" />
        <span className="font-medium">Pilih file atau tarik ke sini</span>
        <span className="text-sm text-muted">.txt atau .csv, boleh lebih dari satu</span>
        <input type="file" accept=".txt,.csv" multiple className="sr-only"
          onChange={async (e) => { const el = e.target; if (el.files) await baca(el.files); el.value = ""; }} />
      </label>
      {salah && <p role="alert" className="text-sm">{salah}</p>}
      {berkas.length > 0 && (
        <div className="space-y-1 text-sm">
          {berkas.map((b, i) => (
            <p key={i} className="flex items-center gap-1.5 break-words">
              <FileText size={16} className="shrink-0" />{b.nama}, {b.baris} baris masuk ke kotak di atas
            </p>
          ))}
          <button type="button" className="kecil" onClick={kosongkan}>Kosongkan</button>
        </div>
      )}
    </div>
  );
}
