import { db, diizinkan } from "../../../../lib/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!diizinkan(req)) return Response.json({ error: "ditolak" }, { status: 401 });

  const supabase = db();
  const akun: unknown[] = [];
  // Supabase membatasi jumlah baris per permintaan, jadi diambil per 500
  for (let dari = 0; ; dari += 500) {
    const { data, error } = await supabase
      .from("akun")
      .select("id, username, nama_tampil, sedang_live, gagal_beruntun, nama_diperbarui")
      .eq("aktif", true)
      .order("urutan")
      .order("id")
      .range(dari, dari + 499);
    if (error) {
      console.error(error.code, error.message);
      return Response.json({ error: "database" }, { status: 500 });
    }
    akun.push(...data);
    if (data.length < 500) break;
  }
  return Response.json({ akun });
}
