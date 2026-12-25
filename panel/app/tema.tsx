"use client";
import { SunMoon } from "lucide-react";

export default function Tema() {
  function ganti() {
    const el = document.documentElement;
    el.dataset.theme = el.dataset.theme === "light" ? "dark" : "light";
    try { localStorage.setItem("tema", el.dataset.theme); } catch {}
  }
  return <button className="kecil text-white" onClick={ganti} aria-label="Ganti tema" title="Ganti tema"><SunMoon size={18} /></button>;
}
