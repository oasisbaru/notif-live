import { db, diizinkan } from "../../../../lib/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  if (!diizinkan(req)) return Response.json({ error: "ditolak" }, { status: 401 });

  const { data, error } = await db().from("pengaturan").select("jumlah_job").single();
  if (error) {
    console.error(error.code, error.message);
    return Response.json({ error: "database" }, { status: 500 });
  }
  return Response.json(data);
}
