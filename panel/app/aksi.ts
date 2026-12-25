"use server";
import { revalidatePath } from "next/cache";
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

export async function ubahAkun(form: FormData) {
  await wajibMasuk();
  const id = Number(form.get("id"));
  const aksi = form.get("aksi");
  const tabel = () => db().from("akun");
  if (aksi === "hapus") cek(await tabel().delete().eq("id", id));
  if (aksi === "aktifkan") cek(await tabel().update({ aktif: true }).eq("id", id));
  if (aksi === "jeda") {
    // akun yang dijeda tidak dicek lagi, jadi live-nya ditutup sekarang
    cek(await tabel().update({ aktif: false, sedang_live: false }).eq("id", id));
    cek(await db().from("riwayat_live").update({ selesai: new Date().toISOString() }).eq("akun_id", id).is("selesai", null));
  }
  if (aksi === "atas") {
    const [pertama] = await semuaAkun();
    cek(await tabel().update({ urutan: pertama.urutan - 1 }).eq("id", id));
  }
  revalidatePath("/");
}

export type Ringkas = { baru: string[]; ada: number; salah: string[]; pesan?: string };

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
  cek(await db().from("akun").upsert(
    baru.map((username, i) => ({ username, urutan: mulai + i })),
    { onConflict: "username", ignoreDuplicates: true },
  ));
  revalidatePath("/");
  return { ...hasil, pesan: `${baru.length} akun disimpan.` };
}
