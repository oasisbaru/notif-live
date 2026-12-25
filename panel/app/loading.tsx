import Nav from "./nav";

// langsung tampil saat pindah halaman, sementara server mengambil data
export default function Memuat() {
    return (
        <>
            <Nav />
            <main className="mx-auto max-w-5xl animate-pulse space-y-4 p-4 motion-reduce:animate-none" role="status" aria-label="Memuat">
                <div className="h-8 w-40 rounded-lg bg-card" />
                <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
                    {[1, 2, 3, 4].map((i) => <div key={i} className="kartu h-20" />)}
                </div>
                {[1, 2, 3].map((i) => <div key={i} className="kartu h-16" />)}
            </main>
        </>
    );
}