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
  return (
    <>
      <Nav />
      <main className="mx-auto max-w-5xl space-y-4 p-4">
        <h1 className="text-2xl font-semibold">Akun</h1>
        <Tambah />
        <Tabel akun={await semuaAkun()} />
      </main>
    </>
  );
}
