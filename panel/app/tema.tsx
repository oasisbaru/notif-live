"use client";
export default function Tema() {
  function ganti() {
    const el = document.documentElement;
    const gelap = el.dataset.theme ? el.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    el.dataset.theme = gelap ? "light" : "dark";
    try { localStorage.setItem("tema", el.dataset.theme); } catch {}
  }
  return <button className="kecil text-white" onClick={ganti}>Ganti tema</button>;
}
