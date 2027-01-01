const API_CUTI = "/api/cuti";
const API_KARYAWAN = "/api/karyawan";

let semuaCuti = [];
let semuaKaryawan = [];
let karyawanPerKelompok = {};

const el = id => document.getElementById(id);

// ========================================
// KALENDER MODERN - FLATPICKR
// ========================================

const kalenderCuti = {};

function inisialisasiKalender() {
    const daftarTanggal = [
        "tanggalJatuhTempo",
        "tanggalMulai",
        "tanggalSelesai",
        "tanggalMasukKerja"
    ];

    daftarTanggal.forEach(id => {
        const input = el(id);

        if (!input || kalenderCuti[id]) return;

        kalenderCuti[id] = flatpickr(input, {
            locale: "id",
            dateFormat: "Y-m-d",
            altInput: true,
            altFormat: "d/m/Y",
            allowInput: true,
            disableMobile: true,
            monthSelectorType: "dropdown",
            animate: true,
            clickOpens: true,
            position: "auto"
        });
    });
}
function formatTanggal(tanggal) {
    if (!tanggal) return "-";

    const d = new Date(tanggal + "T00:00:00");

    if (Number.isNaN(d.getTime())) return tanggal;

    return d.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}

function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

async function ambilKaryawan() {
    const response = await fetch(API_KARYAWAN);

    if (!response.ok) {
        throw new Error("Gagal mengambil data karyawan.");
    }

    const hasil = await response.json();
    const kelompok = hasil.data || {};

    // Simpan data berdasarkan kelompok
    karyawanPerKelompok = {
        "SHIFT A": kelompok.shiftA || [],
        "SHIFT B": kelompok.shiftB || [],
        "SHIFT C": kelompok.shiftC || [],
        "NONSHIFT SIANG": kelompok.nonShiftSiang || [],
        "NONSHIFT MALAM": kelompok.nonShiftMalam || []
    };

    // Gabungkan seluruh karyawan untuk kebutuhan fungsi lainnya
    semuaKaryawan = Object.values(karyawanPerKelompok)
        .flatMap(grup => grup)
        .flatMap(grup => grup.employees || [])
        .map(item => ({
            id: item[0],
            nama: item[1],
            jabatan: item[2]
        }));

    semuaKaryawan.sort((a, b) =>
        a.nama.localeCompare(b.nama)
    );

    // Reset dropdown kelompok dan karyawan
    el("kelompokKaryawan").value = "";

    el("employeeId").innerHTML =
        '<option value="">Pilih kelompok terlebih dahulu</option>';

    el("employeeId").disabled = true;
}

async function ambilCuti() {
    const response = await fetch(API_CUTI);

    if (!response.ok) throw new Error("Gagal mengambil data cuti.");

    const hasil = await response.json();

    semuaCuti = hasil.data || [];

    renderCuti();
}

function renderCuti() {
    const cari = el("cariData").value.toLowerCase().trim();
    const transaksi = el("filterTransaksi").value;
    const diajukan = el("filterDiajukan").value;

    const data = semuaCuti.filter(item => {
        const nama = item.employee?.nama || "";
        const id = item.employee?.id || "";

        return (
            (!cari || nama.toLowerCase().includes(cari) || id.toLowerCase().includes(cari)) &&
            (!transaksi || item.jenisTransaksi === transaksi) &&
            (!diajukan || String(item.diajukan) === diajukan)
        );
    });

    el("totalRiwayat").textContent = semuaCuti.length;
    el("totalCuti").textContent =
        semuaCuti.filter(x => x.jenisTransaksi === "CUTI").length;
    el("totalBatal").textContent =
        semuaCuti.filter(x => x.jenisTransaksi === "BATAL CUTI").length;
    el("totalBelum").textContent =
        semuaCuti.filter(x => !x.diajukan).length;

    el("jumlahTampil").textContent = `${data.length} data ditampilkan`;

    if (!data.length) {
        el("daftarCuti").innerHTML = `
            <tr>
                <td colspan="11" class="px-4 py-10 text-center text-slate-400">
                    Tidak ada data riwayat cuti.
                </td>
            </tr>`;
        return;
    }

    el("daftarCuti").innerHTML = data.map((item, index) => {
        const batal = item.jenisTransaksi === "BATAL CUTI";

        const warna = batal
            ? "bg-rose-100 text-rose-700"
            : "bg-emerald-100 text-emerald-700";

        const labelAwal = batal ? "BATAL CUTI" : formatTanggal(item.tanggalMulai);
        const labelAkhir = batal ? "BATAL CUTI" : formatTanggal(item.tanggalSelesai);

        return `
            <tr class="transition hover:bg-slate-50">
                <td class="px-4 py-3 font-semibold">${index + 1}</td>
                <td class="px-4 py-3 font-bold">${escapeHTML(item.employee?.id)}</td>
                <td class="px-4 py-3 font-semibold">${escapeHTML(item.employee?.nama)}</td>
                <td class="px-4 py-3">${escapeHTML(item.employee?.jabatan)}</td>
                <td class="px-4 py-3 whitespace-nowrap">${formatTanggal(item.tanggalJatuhTempo)}</td>
                <td class="px-4 py-3 whitespace-nowrap">${labelAwal}</td>
                <td class="px-4 py-3 whitespace-nowrap">${labelAkhir}</td>
                <td class="px-4 py-3 whitespace-nowrap">${formatTanggal(item.tanggalMasukKerja)}</td>
                <td class="max-w-[220px] px-4 py-3">${escapeHTML(item.keterangan || "-")}</td>
                <td class="px-4 py-3">
                    <span class="rounded-full px-3 py-1 text-xs font-bold ${item.diajukan ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700"}">
                        ${item.diajukan ? "SUDAH" : "BELUM"}
                    </span>
                    <div class="mt-1">
                        <span class="rounded-full px-2 py-1 text-[10px] font-bold ${warna}">
                            ${escapeHTML(item.jenisTransaksi)}
                        </span>
                    </div>
                </td>
                <td class="px-4 py-3">
                    <div class="flex gap-2">
                        <button type="button" onclick="editCuti(${item.id})"
                            class="rounded-lg bg-amber-500 px-3 py-2 text-white hover:bg-amber-600"
                            title="Edit">
                            <i class="fa-solid fa-pen"></i>
                        </button>

                        ${!batal && !item.riwayatPembatalan?.length ? `
                            <button type="button" onclick="batalCuti(${item.id})"
                                class="rounded-lg bg-rose-600 px-3 py-2 text-white hover:bg-rose-700"
                                title="Batal Cuti">
                                <i class="fa-solid fa-ban"></i>
                            </button>
                        ` : ""}
                    </div>
                </td>
            </tr>
        `;
    }).join("");
}

function bukaModal() {
    el("modalCuti").classList.remove("hidden");
    el("modalCuti").classList.add("flex");
}

function tutupModal() {
    el("modalCuti").classList.add("hidden");
    el("modalCuti").classList.remove("flex");
    el("formCuti").reset();
    el("cutiId").value = "";
    el("cutiAsalId").value = "";
    aturJenisTransaksi();
}

function aturJenisTransaksi() {
    const batal = el("jenisTransaksi").value === "BATAL CUTI";

    el("pilihKaryawan").classList.toggle("hidden", batal);
    el("pilihCutiAsal").classList.toggle("hidden", !batal);
    el("fieldCuti").classList.toggle("hidden", batal);
    el("fieldDiajukan").classList.toggle("hidden", batal);

    el("employeeId").required = !batal;
    el("selectCutiAsal").required = batal;

    el("tanggalJatuhTempo").required = false;
    el("tanggalMulai").required = false;
    el("tanggalSelesai").required = false;
    el("tanggalMasukKerja").required = false;
}

function isiPilihanCutiAsal() {
    const pilihan = semuaCuti.filter(item =>
        item.jenisTransaksi === "CUTI" &&
        !item.riwayatPembatalan?.length
    );

    el("selectCutiAsal").innerHTML =
        '<option value="">Pilih cuti yang akan dibatalkan</option>' +
        pilihan.map(item =>
            `<option value="${item.id}">
                ${escapeHTML(item.employee?.nama)} - ${formatTanggal(item.tanggalMulai)} s/d ${formatTanggal(item.tanggalSelesai)}
            </option>`
        ).join("");
}

function tambahCuti() {
    el("formCuti").reset();
    el("cutiId").value = "";
    el("judulModal").textContent = "Tambah Riwayat Cuti";
    el("jenisTransaksi").value = "CUTI";

    aturJenisTransaksi();
    bukaModal();
}

function editCuti(id) {
    const item = semuaCuti.find(x => x.id === id);
    if (!item) return;

    if (item.jenisTransaksi === "BATAL CUTI") {
        alert("Riwayat BATAL CUTI tidak dapat diedit melalui form CUTI.");
        return;
    }

    el("formCuti").reset();

    el("cutiId").value = item.id;
    el("judulModal").textContent = "Edit Riwayat Cuti";
    el("jenisTransaksi").value = "CUTI";

    // Cari kelompok berdasarkan ID karyawan
    const kelompok = Object.entries(karyawanPerKelompok).find(
        ([namaKelompok, daftarGrup]) =>
            daftarGrup.some(grup =>
                (grup.employees || []).some(
                    karyawan => String(karyawan[0]) === String(item.employeeId)
                )
            )
    );

    // Pilih kelompok karyawan
    if (kelompok) {
        el("kelompokKaryawan").value = kelompok[0];

        // Muat daftar karyawan dalam kelompok tersebut
        isiPilihanKaryawan();

        // Pilih karyawan yang sedang diedit
        pencarianKaryawan.setValue(String(item.employeeId), true);
    }

    el("jenisCuti").value = item.jenisCuti || "CUTI";
    el("tanggalJatuhTempo").value = item.tanggalJatuhTempo || "";
    el("tanggalMulai").value = item.tanggalMulai || "";
    el("tanggalSelesai").value = item.tanggalSelesai || "";
    el("tanggalMasukKerja").value = item.tanggalMasukKerja || "";
    el("keterangan").value = item.keterangan || "";
    el("diajukan").value = String(item.diajukan);

    aturJenisTransaksi();
    bukaModal();
}

function batalCuti(id) {
    el("formCuti").reset();
    el("cutiId").value = "";
    el("cutiAsalId").value = id;
    el("judulModal").textContent = "Catat Pembatalan Cuti";
    el("jenisTransaksi").value = "BATAL CUTI";

    aturJenisTransaksi();
    bukaModal();
}

el("formCuti").addEventListener("submit", async event => {
    event.preventDefault();

    const id = el("cutiId").value;
    const transaksi = el("jenisTransaksi").value;

    let url = API_CUTI;
    let method = "POST";
    let payload;

    if (transaksi === "BATAL CUTI") {
        payload = {
            cutiAsalId: Number(el("cutiAsalId").value),
            tanggalBatal: prompt("Masukkan tanggal pembatalan (YYYY-MM-DD):"),
            keterangan: el("keterangan").value
        };

        if (!payload.tanggalBatal) return;

        url += "/batal";
    } else {
        payload = {
            employeeId: el("employeeId").value,
            jenisCuti: el("jenisCuti").value || "CUTI",
            tanggalJatuhTempo: el("tanggalJatuhTempo").value || null,
            tanggalMulai: el("tanggalMulai").value,
            tanggalSelesai: el("tanggalSelesai").value,
            tanggalMasukKerja: el("tanggalMasukKerja").value || null,
            keterangan: el("keterangan").value,
            diajukan: el("diajukan").value === "true"
        };

        if (id) {
            url += `/${id}`;
            method = "PUT";
        }
    }

    try {
        el("btnSimpan").disabled = true;

        const response = await fetch(url, {
            method,
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(payload)
        });

        const hasil = await response.json();

        if (!response.ok) {
            throw new Error(hasil.message || "Gagal menyimpan data.");
        }

        alert(hasil.message || "Data berhasil disimpan.");

        tutupModal();
        await ambilCuti();

    } catch (error) {
        alert(error.message);
    } finally {
        el("btnSimpan").disabled = false;
    }
});

let pencarianKaryawan = null;

function isiPilihanKaryawan() {
    const kelompokDipilih = el("kelompokKaryawan").value;
    const dropdownKaryawan = el("employeeId");

    // Hapus pilihan dan instance sebelumnya
    if (pencarianKaryawan) {
        pencarianKaryawan.destroy();
        pencarianKaryawan = null;
    }

    dropdownKaryawan.innerHTML = "";

    if (!kelompokDipilih) {
        dropdownKaryawan.innerHTML =
            '<option value="">Pilih kelompok terlebih dahulu</option>';

        dropdownKaryawan.disabled = true;
        return;
    }

    const daftarGrup = karyawanPerKelompok[kelompokDipilih] || [];

    const daftarKaryawan = daftarGrup
        .flatMap(grup => grup.employees || [])
        .map(item => ({
            id: String(item[0]),
            nama: item[1],
            jabatan: item[2]
        }));

    dropdownKaryawan.innerHTML =
        '<option value=""></option>' +
        daftarKaryawan.map(k => `
            <option value="${escapeHTML(k.id)}">
                ${escapeHTML(k.id)} - ${escapeHTML(k.nama)} (${escapeHTML(k.jabatan)})
            </option>
        `).join("");

    dropdownKaryawan.disabled = false;

    // Aktifkan pencarian di dalam dropdown
    pencarianKaryawan = new TomSelect("#employeeId", {
        create: false,
        maxOptions: null,
        searchField: ["text"],
        placeholder: "Cari ID atau nama karyawan...",
        allowEmptyOption: true,
        closeAfterSelect: true,
        render: {
            no_results: function () {
                return `
                    <div class="px-3 py-3 text-center text-sm text-slate-500">
                        Karyawan tidak ditemukan.
                    </div>
                `;
            }
        }
    });
}
el("kelompokKaryawan").addEventListener(
    "change",
    isiPilihanKaryawan
);
el("btnTambah").addEventListener("click", tambahCuti);
el("btnTutup").addEventListener("click", tutupModal);
el("btnBatal").addEventListener("click", tutupModal);
el("jenisTransaksi").addEventListener("change", aturJenisTransaksi);
el("cariData").addEventListener("input", renderCuti);
el("filterTransaksi").addEventListener("change", renderCuti);
el("filterDiajukan").addEventListener("change", renderCuti);

el("btnLogout").addEventListener("click", async () => {
    if (!confirm("Apakah Anda yakin ingin logout?")) return;

    try {
        const response = await fetch("/api/auth/logout", {
            method: "POST"
        });

        if (response.ok) {
            window.location.href = "/login";
        } else {
            alert("Logout gagal.");
        }
    } catch {
        alert("Tidak dapat menghubungi server.");
    }
});

async function init() {
    try {
        inisialisasiKalender();
        await ambilKaryawan();
        await ambilCuti();
        isiPilihanCutiAsal();

    } catch (error) {
        console.error(error);

        el("daftarCuti").innerHTML = `
            <tr>
                <td colspan="11" class="px-4 py-10 text-center text-rose-600">
                    Gagal memuat data. Silakan muat ulang halaman.
                </td>
            </tr>`;
    }
}

const originalAmbilCuti = ambilCuti;

async function refreshCuti() {
    await originalAmbilCuti();
    isiPilihanCutiAsal();
}

init();