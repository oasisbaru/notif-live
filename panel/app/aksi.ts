"use server";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { buatSesi, sudahMasuk } from "../lib/auth";
import { semuaAkun, urai } from "../lib/akun";
import { db } from "../lib/server";

async function wajibMasuk() {
  if (!(await sudahMasuk())) redirect("/");
}
function cek({ error }: { error: { message: string } | null }) {
  if (error) throw new Error(error.message);
}

export async function masuk(_: string, form: FormData) {
  if (!(await buatSesi(String(form.get("password"))))) {
    await new Promise((r) => setTimeout(r, 1500)); // memperlambat tebak password
    return "Password salah.";
  }
  redirect("/");
}

export async function ubahAkun(aksi: "jeda" | "aktifkan" | "hapus" | "atas", ids: number[]) {
  await wajibMasuk();
  const tabel = () => db().from("akun");
  // dipecah per 100 supaya permintaan tidak terlalu panjang
  for (let i = 0; i < ids.length; i += 100) {
    const bagian = ids.slice(i, i + 100);
    if (aksi === "hapus") cek(await tabel().delete().in("id", bagian));
    if (aksi === "aktifkan") cek(await tabel().update({ aktif: true }).in("id", bagian));
    if (aksi === "jeda") {
      // akun yang dijeda tidak dicek lagi, jadi live-nya ditutup sekarang
      cek(await tabel().update({ aktif: false, sedang_live: false }).in("id", bagian));
      cek(await db().from("riwayat_live").update({ selesai: new Date().toISOString() }).in("akun_id", bagian).is("selesai", null));
    }
  }
  if (aksi === "atas") {
    const [pertama] = await semuaAkun();
    cek(await tabel().update({ urutan: pertama.urutan - 1 }).eq("id", ids[0]));
  }
  revalidatePath("/", "layout");
}

// favorit hanya untuk tampilan panel, pengecek tidak membacanya
export async function ubahFavorit(id: number, favorit: boolean) {
  await wajibMasuk();
  cek(await db().from("akun").update({ favorit }).eq("id", id));
  revalidatePath("/", "layout");
}

export async function ubahJumlahJob(jumlah: number) {
  await wajibMasuk();
  if (![1, 2, 3].includes(jumlah)) return;
  cek(await db().from("pengaturan").update({ jumlah_job: jumlah }).eq("id", 1));
  revalidatePath("/");
}

export async function keluar() {
  (await cookies()).delete("sesi");
  redirect("/");
}

export type Ringkas = { baru: string[]; ada: number; salah: string[]; pesan?: string; gagal?: string };

export async function tambah(_: Ringkas | null, form: FormData): Promise<Ringkas> {
  await wajibMasuk();
  const { valid, salah } = urai(String(form.get("teks")));
  const akun = await semuaAkun();
  const sudah = new Set(akun.map((a) => a.username.toLowerCase()));
  const baru = valid.filter((u) => !sudah.has(u));
  const hasil = { baru, salah, ada: valid.length - baru.length };
  if (form.get("langkah") !== "simpan" || !baru.length) return hasil;

  const urutan = akun.map((a) => a.urutan);
  const mulai = form.get("posisi") === "awal" ? Math.min(0, ...urutan) - baru.length : Math.max(0, ...urutan) + 1;
  const { error } = await db().from("akun").upsert(
    baru.map((username, i) => ({ username, urutan: mulai + i })),
    { onConflict: "username", ignoreDuplicates: true },
  );
  if (error) return { ...hasil, gagal: "Gagal menyimpan. Coba tekan Simpan lagi." };
  revalidatePath("/", "layout");
  return { ...hasil, pesan: `${baru.length} akun disimpan.` };
}
