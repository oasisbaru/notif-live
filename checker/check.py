"""Pengecek penuh: ambil daftar dari panel, cek status live, kirim notif, laporkan hasil.
Log sengaja tidak memuat username karena repo publik."""
import asyncio
import logging
import os
import sys
import unicodedata

import httpx
from TikTokLive import TikTokLiveClient
from TikTokLive.client.web.routes.fetch_room_id_api import FetchRoomIdAPIRoute

logging.disable(logging.CRITICAL)  # log library bisa memuat username

JEDA = 2.5
KELOMPOK = 20
BATAS_GAGAL = 10
ISTIRAHAT_GAGAL = 600
ISTIRAHAT_AKHIR = 300


def bersihkan_nama(nama):
    """Nama yang hanya berisi karakter tak terlihat dianggap kosong."""
    for c in nama or "":
        kategori = unicodedata.category(c)
        if kategori[0] not in "CZ" and kategori != "Mn" and c not in "\u115f\u1160\u2800\u3164\uffa0":
            return nama.strip()
    return None


def bagi(akun, ke, total):
    """Blok berurutan untuk job ke-n (mulai dari 1)."""
    return akun[len(akun) * (ke - 1) // total : len(akun) * ke // total]


async def cek(username):
    """Return (status, nama_tampil). Status: live / offline / gagal."""
    try:
        client = TikTokLiveClient(unique_id=username)
        data = await asyncio.wait_for(
            FetchRoomIdAPIRoute.fetch_user_room_data(web=client.web, unique_id=username),
            timeout=30,
        )
        isi = data.get("data") or {}
        kode = (isi.get("liveRoom") or {}).get("status")
        nama = bersihkan_nama((isi.get("user") or {}).get("nickname"))
        return {2: "live", 4: "offline"}.get(kode, "gagal"), nama
    except Exception:  # isi error tidak dicetak, bisa memuat username
        return "gagal", None


async def kirim(http, teks):
    """Return True kalau pesan diterima Telegram."""
    url = f"https://api.telegram.org/bot{os.environ['TELEGRAM_BOT_TOKEN']}/sendMessage"
    for _ in range(3):
        try:
            r = await http.post(url, json={"chat_id": os.environ["TELEGRAM_CHAT_ID"], "text": teks})
            if r.status_code == 200:
                return True
            print(f"Telegram menolak: {r.status_code}", flush=True)
            tunggu = r.json().get("parameters", {}).get("retry_after", 5) if r.status_code == 429 else 5
        except (httpx.HTTPError, ValueError) as e:
            print(f"Telegram gagal: {type(e).__name__}", flush=True)
            tunggu = 5
        await asyncio.sleep(tunggu)
    return False


async def panel(http, metode, jalur, **isi):
    """Panggil API panel, dicoba 3 kali. Return None kalau tetap gagal."""
    url = os.environ["PANEL_URL"].rstrip("/") + jalur
    for _ in range(3):
        try:
            r = await http.request(metode, url, headers={"x-checker-key": os.environ["CHECKER_KEY"]}, **isi)
            if r.status_code == 200:
                return r.json()
            print(f"Panel menjawab {r.status_code}", flush=True)
        except (httpx.HTTPError, ValueError) as e:
            print(f"Panel gagal: {type(e).__name__}", flush=True)
        await asyncio.sleep(5)
    return None


async def main():
    ke = int(os.environ.get("JOB_KE", 1))
    total = int(os.environ.get("JOB_TOTAL", 1))

    async with httpx.AsyncClient(timeout=30) as http:
        data = await panel(http, "GET", "/api/checker/accounts")
        if data is None:
            await kirim(http, f"⚠️ Job {ke}: daftar akun tidak bisa diambil dari panel.")
            sys.exit("Gagal mengambil daftar akun")
        akun = bagi(data["akun"], ke, total)
        print(f"job {ke}/{total}: {len(akun)} akun", flush=True)

        antre, putaran_id, laporan_gagal = [], None, False

        async def lapor(selesai=False):
            nonlocal putaran_id, laporan_gagal
            if not antre and not selesai:
                return
            balasan = await panel(
                http, "POST", "/api/checker/results",
                json={"job": ke, "putaran_id": putaran_id, "selesai": selesai, "hasil": antre},
            )
            if balasan is None:
                laporan_gagal = True
                if len(antre) < 180:  # simpan untuk dikirim lagi (batas API 200)
                    return
            else:
                putaran_id = balasan["putaran_id"]
            antre.clear()

        beruntun, sudah_istirahat, berhenti, jumlah_gagal = 0, False, False, 0
        for no, a in enumerate(akun, 1):
            username = a["username"]
            status, nama = await cek(username)
            hasil = {"id": a["id"], "status": status, "nama_tampil": nama}
            baru_live = status == "live" and not a["sedang_live"]

            if baru_live:
                tampil = nama or bersihkan_nama(a.get("nama_tampil"))
                siapa = f"{tampil} (@{username})" if tampil else f"@{username}"
                if await kirim(http, f"🔴 {siapa} sedang live\nhttps://www.tiktok.com/@{username}/live"):
                    antre.append(hasil)
                    await lapor()  # segera simpan supaya notif tidak dobel
                # kalau notif gagal, tidak dilaporkan: dicoba lagi di putaran berikutnya
            else:
                antre.append(hasil)

            if status == "gagal":
                jumlah_gagal += 1
                beruntun += 1
            else:
                beruntun, sudah_istirahat = 0, False

            if len(antre) >= KELOMPOK:
                await lapor()

            if beruntun >= BATAS_GAGAL:
                if sudah_istirahat:
                    berhenti = True
                    break
                print(f"{BATAS_GAGAL} gagal beruntun, istirahat", flush=True)
                await lapor()
                await asyncio.sleep(ISTIRAHAT_GAGAL)
                beruntun, sudah_istirahat = 0, True

            if no < len(akun):
                await asyncio.sleep(JEDA)

        await lapor(selesai=True)
        print(f"selesai, gagal: {jumlah_gagal}", flush=True)

        if berhenti:
            await kirim(http, f"⚠️ Job {ke} dihentikan: pengecekan terus gagal. Mungkin diblokir TikTok.")
            sys.exit("Putaran dihentikan")

    await asyncio.sleep(ISTIRAHAT_AKHIR)
    if laporan_gagal:
        sys.exit("Sebagian laporan ke panel gagal")


if __name__ == "__main__":
    asyncio.run(main())