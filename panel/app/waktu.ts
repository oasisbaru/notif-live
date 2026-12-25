export const wib = (t: string) =>
  new Date(t).toLocaleString("id-ID", { timeZone: "Asia/Jakarta", dateStyle: "medium", timeStyle: "short" });

export const durasi = (menit: number) =>
  menit < 60 ? `${menit} menit` : `${Math.floor(menit / 60)} jam ${menit % 60} menit`;

export const selisih = (mulai: string, sampai: number) =>
  Math.max(0, Math.round((sampai - Date.parse(mulai)) / 60000));
