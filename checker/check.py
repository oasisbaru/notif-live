"""Tes 5 akun: cek status live + nama tampilan, kirim hasil ke Telegram.
Log sengaja hanya memakai nomor urut karena repo publik."""
import asyncio
import logging
import os
import re
import sys

import httpx
from TikTokLive import TikTokLiveClient
from TikTokLive.client.web.routes.fetch_room_id_api import FetchRoomIdAPIRoute

logging.disable(logging.CRITICAL)  # log library bisa memuat username

JEDA = 3
MAKS_AKUN = 5


def baca_akun(teks):
    hasil = []
    for baris in re.split(r"[\s,]+", teks):
        nama = re.sub(r"^.*tiktok\.com/", "", baris).lstrip("@").split("/")[0].split("?")[0]
        if nama and nama not in hasil:
            hasil.append(nama)
    return hasil


def baca_status(data):
    """Return (status, nama_tampil). Status: live / offline / tidak diketahui."""
    isi = data.get("data") or {}
    nama = (isi.get("user") or {}).get("nickname")
    kode = (isi.get("liveRoom") or {}).get("status")
    status = {2: "live", 4: "offline"}.get(kode, "tidak diketahui")
    return status, nama


def label(username, nama):
    return f"{nama} (@{username})" if nama else f"@{username}"


async def kirim(http, teks):
    token = os.environ["TELEGRAM_BOT_TOKEN"]
    try:
        r = await http.post(
            f"https://api.telegram.org/bot{token}/sendMessage",
            json={"chat_id": os.environ["TELEGRAM_CHAT_ID"], "text": teks},
        )
    except httpx.HTTPError as e:
        sys.exit(f"Gagal menghubungi Telegram: {type(e).__name__}")  # tanpa URL, ada token
    if r.status_code != 200:
        sys.exit(f"Telegram menolak: {r.status_code} {r.json().get('description')}")


async def main():
    akun = baca_akun(os.environ.get("TEST_ACCOUNTS", ""))[:MAKS_AKUN]
    if not akun:
        sys.exit("TEST_ACCOUNTS kosong")

    ringkasan, gagal = [], 0
    async with httpx.AsyncClient(timeout=30) as http:
        for no, username in enumerate(akun, 1):
            nama, catatan = None, ""
            try:
                client = TikTokLiveClient(unique_id=username)
                data = await asyncio.wait_for(
                    FetchRoomIdAPIRoute.fetch_user_room_data(web=client.web, unique_id=username),
                    timeout=30,
                )
                status, nama = baca_status(data)
                if status == "tidak diketahui":
                    kode = ((data.get("data") or {}).get("liveRoom") or {}).get("status")
                    catatan = f" (kode status: {kode})"
            except Exception as e:  # jangan cetak isi error, bisa memuat username
                status, catatan = "gagal", f" ({type(e).__name__})"

            if status in ("gagal", "tidak diketahui"):
                gagal += 1
            print(f"akun #{no}: {status}{catatan}, nama tampilan: {'ada' if nama else 'tidak ada'}", flush=True)
            ringkasan.append(f"{no}. {label(username, nama)}: {status}{catatan}")

            if status == "live":
                await kirim(http, f"🔴 {label(username, nama)} sedang live\nhttps://www.tiktok.com/@{username}/live")
            if no < len(akun):
                await asyncio.sleep(JEDA)

        await kirim(http, "Hasil tes:\n" + "\n".join(ringkasan))

    if gagal == len(akun):
        sys.exit("Semua akun gagal dibaca")


if __name__ == "__main__":
    asyncio.run(main())
