import { createClient } from "@supabase/supabase-js";
import { createHash, timingSafeEqual } from "node:crypto";

export function db() {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false },
  });
}

const hash = (s: string) => createHash("sha256").update(s).digest();

export function diizinkan(req: Request) {
  const kunci = process.env.CHECKER_KEY;
  const kiriman = req.headers.get("x-checker-key");
  return !!kunci && !!kiriman && timingSafeEqual(hash(kunci), hash(kiriman));
}
