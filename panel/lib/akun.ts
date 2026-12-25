import { db } from "./server";

export type Akun = {
  id: number; username: string; nama_tampil: string | null; urutan: number;
  aktif: boolean; sedang_live: boolean; gagal_beruntun: number; terakhir_live: string | null; favorit: boolean;
};

export async function semuaAkun() {
  const akun: Akun[] = [];
  for (let dari = 0; ; dari += 500) {
    const { data, error } = await db().from("akun")
      .select("id, username, nama_tampil, urutan, aktif, sedang_live, gagal_beruntun, terakhir_live, favorit")
      .order("urutan").order("id").range(dari, dari + 499);
    if (error) throw new Error(error.message);
    akun.push(...(data as Akun[]));
    if (data.length < 500) return akun;
  }
}

// Menerima nama, @nama, atau link profil
export function urai(teks: string) {
  const valid = new Set<string>(), salah: string[] = [];
  for (const kata of teks.split(/[\s,;"]+/).filter(Boolean)) {
    const link = kata.match(/tiktok\.com\/@([^/?#]+)/i);
    const u = (link ? link[1] : kata.replace(/^@/, "")).toLowerCase();
    if (u === "username") continue;
    if (/^[a-z0-9._]{2,24}$/.test(u) && (link || !kata.includes("/"))) valid.add(u);
    else salah.push(kata);
  }
  return { valid: [...valid], salah };
}
