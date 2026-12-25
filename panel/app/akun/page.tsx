import { redirect } from "next/navigation";
import { semuaAkun } from "../../lib/akun";
import { sudahMasuk } from "../../lib/auth";
import { Tambah } from "../form";
import Nav from "../nav";
import Tabel from "./tabel";

export const metadata = { title: "Akun" };
export const dynamic = "force-dynamic";

export default async function HalamanAkun() {
  if (!(await sudahMasuk())) redirect("/");
  const akun = await semuaAkun();
  const ringkasan = `${akun.length} akun, ${akun.filter((a) => a.aktif && a.sedang_live).length} live, ${akun.filter((a) => a.favorit).length} favorit`;
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl space-y-4 p-4">
        <Tambah ringkasan={ringkasan} />
        <Tabel akun={akun} />
      </main>
    </>
  );
}
