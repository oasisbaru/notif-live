import { db, diizinkan } from "../../../../lib/server";

type Hasil = { id: number; status: "live" | "offline" | "gagal"; nama_tampil?: string | null };

// Nama yang hanya berisi karakter tak terlihat dianggap kosong
function bersihkanNama(nama: unknown) {
  if (typeof nama !== "string") return null;
  const terlihat = nama.replace(/[\s\p{Cc}\p{Cf}\p{Mn}\u115F\u1160\u2800\u3164\uFFA0]/gu, "");
  return terlihat ? nama.trim() : null;
}

const bulat = (n: unknown) => Number.isSafeInteger(n) && (n as number) > 0;

export async function POST(req: Request) {
  if (!diizinkan(req)) return Response.json({ error: "ditolak" }, { status: 401 });

  const body = await req.json().catch(() => null);
  const hasil: Hasil[] = body?.hasil;
  const valid =
    bulat(body?.job) &&
    (body.putaran_id == null || bulat(body.putaran_id)) &&
    Array.isArray(hasil) &&
    hasil.length <= 200 &&
    hasil.every((h) => bulat(h?.id) && ["live", "offline", "gagal"].includes(h.status));
  if (!valid) return Response.json({ error: "format salah" }, { status: 400 });

  const { data, error } = await db().rpc("simpan_hasil", {
    p_job: body.job,
    p_putaran: body.putaran_id ?? null,
    p_selesai: body.selesai === true,
    p_hasil: hasil.map((h) => ({ id: h.id, status: h.status, nama_tampil: bersihkanNama(h.nama_tampil) })),
  });
  if (error) {
    console.error(error.code, error.message);
    return Response.json({ error: "database" }, { status: 500 });
  }
  return Response.json({ putaran_id: data });
}
