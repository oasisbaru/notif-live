export function unduh(nama: string, isi: string) {
  const url = URL.createObjectURL(new Blob([isi], { type: "text/plain;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: nama }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
