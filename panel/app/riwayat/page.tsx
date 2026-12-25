import { redirect } from "next/navigation";
import { sudahMasuk } from "../../lib/auth";
import { db } from "../../lib/server";
import Nav from "../nav";
import Daftar, { type Baris } from "./daftar";

export const metadata = { title: "Riwayat" };
export const dynamic = "force-dynamic";

export default async function Riwayat() {
  if (!(await sudahMasuk())) redirect("/");
  const kini = Date.now();
  const batas = new Date(kini - 14 * 864e5).toISOString();
  const data: Baris[] = [];
  for (let dari = 0; ; dari += 500) {
    const hasil = await db().from("riwayat_live")
      .select("id, mulai, selesai, akun(username, nama_tampil)")
      .or(`selesai.is.null,mulai.gte.${batas}`)
      .order("mulai", { ascending: false }).order("id").range(dari, dari + 499);
    if (hasil.error) throw new Error(hasil.error.message);
    data.push(...(hasil.data as unknown as Baris[]));
    if (hasil.data.length < 500) break;
  }
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl space-y-4 p-4">
        <h1 className="text-2xl font-semibold">Riwayat 14 hari</h1>
        <Daftar data={data} kini={kini} />
      </main>
    </>
  );
}
