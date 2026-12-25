import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

const sama = (a: string, b: string) =>
  timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

// Tanda tangan ikut berubah kalau password diganti
function tanda(habis: string) {
  const { SESSION_SECRET: s, PANEL_PASSWORD: p } = process.env;
  if (!s || !p) throw new Error("SESSION_SECRET atau PANEL_PASSWORD belum diisi");
  return createHmac("sha256", s).update(`${habis}.${p}`).digest("hex");
}

export async function sudahMasuk() {
  const [habis, t] = ((await cookies()).get("sesi")?.value ?? "").split(".");
  return !!t && Number(habis) > Date.now() && sama(t, tanda(habis));
}

export async function buatSesi(password: string) {
  if (!process.env.PANEL_PASSWORD || !sama(password, process.env.PANEL_PASSWORD)) return false;
  const habis = String(Date.now() + 30 * 864e5);
  (await cookies()).set("sesi", `${habis}.${tanda(habis)}`, {
    httpOnly: true, secure: true, sameSite: "lax", maxAge: 30 * 86400, path: "/",
  });
  return true;
}
