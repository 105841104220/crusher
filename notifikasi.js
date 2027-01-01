
function tampilkanNotifikasi(pesan, jenis = "info") {
    const warna = {
        sukses: "border-emerald-200 bg-emerald-50 text-emerald-800",
        error: "border-rose-200 bg-rose-50 text-rose-800",
        peringatan: "border-amber-200 bg-amber-50 text-amber-800",
        info: "border-sky-200 bg-sky-50 text-sky-800"
    };

    let wadah = document.getElementById("wadahNotifikasi");

    if (!wadah) {
        wadah = document.createElement("div");
        wadah.id = "wadahNotifikasi";
        wadah.className = "fixed right-4 top-4 z-[9999] flex w-[calc(100%-2rem)] max-w-sm flex-col gap-3";
        document.body.appendChild(wadah);
    }

    const notifikasi = document.createElement("div");
    notifikasi.className = `rounded-xl border px-4 py-3 text-sm font-semibold shadow-lg ${warna[jenis] || warna.info}`;
    notifikasi.textContent = pesan;

    wadah.appendChild(notifikasi);

    setTimeout(() => {
        notifikasi.remove();

        if (wadah.children.length === 0) {
            wadah.remove();
        }
    }, 4000);
}
