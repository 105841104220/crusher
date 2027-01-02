function $(id) {
    return document.getElementById(id);
}
async function exportKeteranganPNG(button) {
    const source = button?.closest('.keteranganKehadiran');

    if (!source) {
        alert('Bagian Keterangan Kehadiran tidak ditemukan!');
        return;
    }

    const exporter = window.html2canvas;
    if (typeof exporter !== 'function') {
        alert('Library html2canvas belum dimuat. Muat ulang halaman atau periksa koneksi internet.');
        return;
    }

    const originalText = button.textContent;
    let clone = null;

    try {
        button.disabled = true;
        button.textContent = 'MEMPROSES...';

        if (document.fonts?.ready) await document.fonts.ready;
        await new Promise(resolve => setTimeout(resolve, 150));

        // Kloning area yang diekspor agar tabel tidak terpotong oleh overflow layar/scroll container.
        clone = source.cloneNode(true);
        clone.removeAttribute('id');
        clone.style.position = 'fixed';
        clone.style.left = '-100000px';
        clone.style.top = '0';
        clone.style.width = Math.max(1100, Math.ceil(source.scrollWidth || source.offsetWidth)) + 'px';
        clone.style.maxWidth = 'none';
        clone.style.height = 'auto';
        clone.style.maxHeight = 'none';
        clone.style.overflow = 'visible';
        clone.style.backgroundColor = '#ffffff';
        clone.style.zIndex = '-1';
        clone.querySelectorAll('#exportPngBottom, button').forEach(element => element.remove());
        // html2canvas can create a zero-sized intermediate canvas for CSS gradients.
        // Remove background images from the export clone before rendering it.
        clone.style.backgroundImage = 'none';
        clone.querySelectorAll('*').forEach(element => {
            element.style.backgroundImage = 'none';
        });
        clone.querySelectorAll('h1').forEach(heading => {
            heading.style.background = 'none';
            heading.style.backgroundClip = 'initial';
            heading.style.webkitBackgroundClip = 'initial';
            heading.style.color = '#0f172a';
            heading.style.webkitTextFillColor = '#0f172a';
        });
        document.body.appendChild(clone);

        const exportWidth = Math.ceil(Math.max(clone.scrollWidth, clone.offsetWidth));
        const exportHeight = Math.ceil(Math.max(clone.scrollHeight, clone.offsetHeight));

        const scale = Math.min(
            2,
            16000 / Math.max(exportWidth, exportHeight),
            Math.sqrt(16000000 / (exportWidth * exportHeight))
        );

        const canvas = await exporter(clone, {
            scale: Math.max(1, scale),
            backgroundColor: '#ffffff',
            useCORS: true,
            allowTaint: false,
            logging: false,
            scrollX: 0,
            scrollY: 0,
            width: exportWidth,
            height: exportHeight,
            windowWidth: Math.max(document.documentElement.clientWidth, exportWidth),
            windowHeight: Math.max(document.documentElement.clientHeight, exportHeight)
        });

        let blob = await new Promise(resolve => {
            try { canvas.toBlob(resolve, 'image/png'); }
            catch (_) { resolve(null); }
        });

        if (!blob) {
            const dataUrl = canvas.toDataURL('image/png');
            const response = await fetch(dataUrl);
            blob = await response.blob();
        }
        if (!blob || !blob.size) throw new Error('PNG tidak dapat dibuat dari canvas.');

        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        const exportDate = new Date();
        const localDate = exportDate.getFullYear() + '-' + String(exportDate.getMonth() + 1).padStart(2, '0') + '-' + String(exportDate.getDate()).padStart(2, '0');
        link.download = 'CRUSHER LIPE-' + localDate + '.png';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(url), 10000);

    } catch (error) {
        console.error('EXPORT PNG ERROR:', error);
        alert('Gagal export PNG: ' + (error?.message || 'terjadi kesalahan browser') + '.');
    } finally {
        clone?.remove();
        button.disabled = false;
        button.textContent = originalText;
    }
}


// ================================================================
// DATA KARYAWAN DARI DATABASE SQLITE MELALUI EXPRESS API
// ================================================================

function loadJSON(storageKey, fallback) {
    try {
        return JSON.parse(localStorage.getItem(storageKey)) || fallback;
    } catch (_) {
        return fallback;
    }
}

// Data karyawan akan diambil dari database.
let groups = [];
let nonShiftGroupsSiang = [];
let nonShiftGroupsMalam = [];

// Data absensi lama tetap dipertahankan.
let attendance = loadJSON("absensi-data-v1", {});

if (!attendance || typeof attendance !== "object" || Array.isArray(attendance)) {
    attendance = {};
}

// Mengelompokkan data karyawan berdasarkan jabatan.
function kelompokkanKaryawan(daftar) {
    const hasil = [];

    daftar.forEach(employee => {
        const namaKelompok = employee.jabatan || "Karyawan Baru";

        let group = hasil.find(item => item.name === namaKelompok);

        if (!group) {
            group = {
                name: namaKelompok,
                employees: []
            };
            hasil.push(group);
        }

        if (employee.jenisKerja === "SHIFT") {
            group.employees.push([
                employee.id,
                employee.nama,
                employee.jabatan,
                employee.shift || "A"
            ]);
        } else {
            group.employees.push([
                employee.id,
                employee.nama,
                employee.jabatan
            ]);
        }
    });

    return hasil;
}

// Mengambil data karyawan dari API.


async function loadKaryawanFromDatabase() {
    try {
        const response = await fetch("/api/karyawan");

        if (!response.ok) {
            throw new Error(`HTTP Error: ${response.status}`);
        }

        const hasil = await response.json();

        if (!hasil.success || !hasil.data) {
            throw new Error("Data API tidak valid.");
        }

        const data = hasil.data;

        // Mengubah kelompok API menjadi format
        // yang digunakan oleh script absensi lama.
        function konversiKelompok(daftarKelompok, kodeShift = null) {
            return (daftarKelompok || []).map(kelompok => ({
                name: kelompok.name,
                employees: (kelompok.employees || []).map(karyawan => {
                    const dataKaryawan = [...karyawan];

                    if (kodeShift) {
                        dataKaryawan.push(kodeShift);
                    }

                    return dataKaryawan;
                })
            }));
        }

        // DATA SHIFT
        groups = [
            ...konversiKelompok(data.shiftA, "A"),
            ...konversiKelompok(data.shiftB, "B"),
            ...konversiKelompok(data.shiftC, "C")
        ];

        // DATA NONSHIFT
        nonShiftGroupsSiang = konversiKelompok(
            data.nonShiftSiang
        );

        nonShiftGroupsMalam = konversiKelompok(
            data.nonShiftMalam
        );

        // Hitung jumlah seluruh karyawan di dalam kelompok
        const hitungKaryawan = daftar =>
            (daftar || []).reduce(
                (total, kelompok) =>
                    total + (kelompok.employees || []).length,
                0
            );

        const total =
            hitungKaryawan(data.shiftA) +
            hitungKaryawan(data.shiftB) +
            hitungKaryawan(data.shiftC) +
            hitungKaryawan(data.nonShiftSiang) +
            hitungKaryawan(data.nonShiftMalam);

        console.log("TOTAL KARYAWAN:", total);
        console.log("DATA SHIFT:", groups);
        console.log("DATA NONSHIFT SIANG:", nonShiftGroupsSiang);
        console.log("DATA NONSHIFT MALAM:", nonShiftGroupsMalam);

        initializeCurrentStartDate();

        // Muat absensi dari database SQLite
        await loadAttendanceFromDatabase();

        // Tampilkan data karyawan dan absensi
        render();

    } catch (error) {
        console.error("GAGAL MEMUAT DATA:", error);
        alert("Gagal memuat data karyawan: " + error.message);
    }
}

// Empat kolom karyawan: [ID, NAMA, JABATAN, SHIFT].
// Karyawan lama yang belum memiliki kolom shift otomatis dianggap Shift A.
function currentShiftLetter() {
    const shiftSelect = $("shift");
    if (shiftSelect) {
        const value = String(shiftSelect.value || "").toUpperCase();
        const selectedText = String(shiftSelect.options[shiftSelect.selectedIndex]?.text || "").toUpperCase();

        // Dropdown dapat menyimpan format lama ("SHIFT A组") maupun format baru ("A").
        const match = (value.match(/SHIFT\s*([ABC])/i) || selectedText.match(/SHIFT\s*([ABC])/i)
            || value.match(/([ABC])/i) || selectedText.match(/([ABC])/i));
        if (match) return match[1].toUpperCase();
    }
    return "A";
}
function employeeShift(employee) {
    const shift = String(employee[3] || "A").trim().toUpperCase();
    return ["A", "B", "C"].includes(shift) ? shift : "A";
}
function visibleGroups() {
    const selectedShift = currentShiftLetter();
    return groups
        .map((group, gi) => ({
            gi,
            name: group.name,
            employees: group.employees.filter(employee => employeeShift(employee) === selectedShift)
        }))
        .filter(group => group.employees.length > 0);
}
function getSelectedShiftEmployeeCount() {
    return visibleGroups().reduce((count, group) => count + group.employees.length, 0);
}
const remarks = [["HADIR", "Hadir / 出勤"], ["TERLAMBAT", "Terlambat / 迟到"], ["IZIN", "Izin / 请假"], ["SAKIT", "Sakit / 病假"], ["CUTI", "Cuti / 休假"], ["CUTI_TAHUNAN", "Cuti Tahunan / 年假"], ["MANGKIR", "Mangkir / 旷工"], ["SETENGAH_HARI", "Setengah Hari / 出勤半天"], ["LIBUR", "Libur / 休息"]];
const save = () => {
    localStorage.setItem("absensi-roster-v1", JSON.stringify(groups));
    localStorage.setItem("absensi-data-v1", JSON.stringify(attendance));
    localStorage.setItem("absensi-nonshift-siang-v1", JSON.stringify(nonShiftGroupsSiang));
    localStorage.setItem("absensi-nonshift-malam-v1", JSON.stringify(nonShiftGroupsMalam));
};
function dateList() {
    const value = $("startDate").value;
    let start = value
        ? new Date(value + "T12:00:00Z")
        : new Date(Date.UTC(
            new Date().getUTCFullYear(),
            new Date().getUTCMonth(),
            new Date().getUTCDate()
        ));
    if (Number.isNaN(start.getTime())) {
        start = new Date(Date.UTC(
            new Date().getUTCFullYear(),
            new Date().getUTCMonth(),
            new Date().getUTCDate()
        ));
    }
    const n = Math.max(1, +$("days").value || 1);
    return Array.from({ length: n }, (_, i) => new Date(start.getTime() + i * 86400000));
}
function dateKey(d) {
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    const day = String(d.getUTCDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
}
function localDateKey(date = new Date()) {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
}

function initializeCurrentStartDate() {
    const input = $("startDate");
    try {
        const savedView = JSON.parse(localStorage.getItem("absensi-view-v1") || "null");
        if (savedView) {
            if (["SHIFT", "NONSHIFT_SIANG", "NONSHIFT_MALAM"].includes(savedView.attendanceType)) {
                $("attendanceType").value = savedView.attendanceType;
            }
            if (["SHIFT A组", "SHIFT B组", "SHIFT C组"].includes(savedView.shift)) {
                $("shift").value = savedView.shift;
            }
            if (["SIANG", "MALAM"].includes(savedView.nonShiftPeriod)) {
                $("nonShiftPeriod").value = savedView.nonShiftPeriod;
            }
            if (["1", "7", "8", "14", "30"].includes(String(savedView.days))) {
                $("days").value = String(savedView.days);
            }
        }
    } catch (_) { }

    // Tanggal awal selalu mengikuti tanggal perangkat secara otomatis.
    let automaticDate = localDateKey();
    input.value = automaticDate;

    const syncAutomaticDate = () => {
        const today = localDateKey();
        if (input.value !== today) {
            automaticDate = today;
            input.value = today;
            render();
        }
    };

    input.addEventListener("change", () => {
        automaticDate = input.value;
        render();
    });

    const updateAtMidnight = () => {
        const current = new Date();
        const nextMidnight = new Date(
            current.getFullYear(),
            current.getMonth(),
            current.getDate() + 1,
            0, 0, 0, 0
        );
        setTimeout(() => {
            syncAutomaticDate();
            updateAtMidnight();
        }, Math.max(1000, nextMidnight.getTime() - current.getTime()));
    };

    document.addEventListener("visibilitychange", () => {
        if (!document.hidden) syncAutomaticDate();
    });
    window.addEventListener("focus", syncAutomaticDate);
    updateAtMidnight();
}
function key(emp, d) { return [emp, dateKey(d), "SHIFT"].join("|"); }
function remarkKey(emp, d) { return [emp, dateKey(d), "KETERANGAN"].join("|"); }
function shiftRemark(employeeKey, employee, date) {
    const employeeId = String(employee[0]);

    return attendance[remarkKey(employeeId, date)]
        || attendance[key(employeeId, date)]
        || attendance[remarkKey(employeeKey, date)]
        || attendance[key(employeeKey, date)]
        || "";
}
// ================================================================
// MEMUAT DATA ABSENSI DARI DATABASE SQLITE
// ================================================================

async function loadAttendanceFromDatabase() {
    try {
        const dates = dateList();

        if (!dates.length) return;

        const mulai = dateKey(dates[0]);
        const selesai = dateKey(dates[dates.length - 1]);

        const response = await fetch(
            `/api/absensi?mulai=${encodeURIComponent(mulai)}&selesai=${encodeURIComponent(selesai)}`
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            throw new Error(hasil.message || "Gagal mengambil absensi.");
        }

        // Bersihkan data absensi sementara untuk tanggal aktif.
        const tanggalAktif = new Set(dates.map(dateKey));

        Object.keys(attendance).forEach(key => {
            const bagian = key.split("|");

            if (bagian.length !== 3) return;

            const tanggal = bagian[1];

            if (!tanggalAktif.has(tanggal)) return;

            delete attendance[key];
        });

        // Muat ulang data dari SQLite.
        hasil.data.forEach(item => {
            const employeeId = String(item.employeeId);
            const tanggal = item.tanggal;
            const status = item.status;

            // SHIFT A, B, dan C
            const employeeShiftExists = groups.some(group =>
                group.employees.some(employee =>
                    String(employee[0]) === employeeId
                )
            );

            if (employeeShiftExists) {
                const tanggalAbsensi = new Date(tanggal + "T12:00:00Z");

                attendance[
                    remarkKey(employeeId, tanggalAbsensi)
                ] = status;
            }

            // NONSHIFT SIANG
            nonShiftGroupsSiang.forEach(group => {
                group.employees.forEach(employee => {
                    if (String(employee[0]) === employeeId) {
                        const employeeKey =
                            `NONSHIFT_NONSHIFT SIANG_${employee[0]}`;

                        attendance[
                            `${employeeKey}|${tanggal}|KETERANGAN`
                        ] = status;
                    }
                });
            });

            // NONSHIFT MALAM
            nonShiftGroupsMalam.forEach(group => {
                group.employees.forEach(employee => {
                    if (String(employee[0]) === employeeId) {
                        const employeeKey =
                            `NONSHIFT_NONSHIFT MALAM_${employee[0]}`;

                        attendance[
                            `${employeeKey}|${tanggal}|KETERANGAN`
                        ] = status;
                    }
                });
            });
        });

        console.log(
            "ABSENSI BERHASIL DIMUAT DARI SQLITE:",
            hasil.total
        );

    } catch (error) {
        console.error("GAGAL MEMUAT ABSENSI SQLITE:", error);
        throw error;
    }
}

// ================================================================
// MENYIMPAN ABSENSI KE DATABASE SQLITE
// ================================================================


// ================================================================
// SIMPAN ABSENSI DENGAN MODAL KONFIRMASI
// ================================================================

const modalSimpanAbsensi = $("modalSimpanAbsensi");
const tombolKonfirmasiSimpan = $("konfirmasiSimpanAbsensi");
const tombolBatalSimpan = $("batalSimpanAbsensi");
const pesanSimpanAbsensi = $("pesanSimpanAbsensi");

let dataPendingSimpanAbsensi = null;


// ------------------------------------------------
// FORMAT TANGGAL
// ------------------------------------------------

function formatTanggalSimpanAbsensi(tanggal) {
    return tanggal.toLocaleDateString("id-ID", {
        day: "2-digit",
        month: "short",
        year: "numeric"
    });
}


// ------------------------------------------------
// MEMBUAT DATA ABSENSI
// ------------------------------------------------

function buatDataSimpanAbsensi() {
    const dates = dateList();
    const data = [];

    // Mengambil data Shift yang sedang ditampilkan.
    visibleGroups().forEach(group => {
        group.employees.forEach(employee => {
            const employeeIndex =
                groups[group.gi].employees.indexOf(employee);

            const employeeKey = `${group.gi}-${employeeIndex}`;

            dates.forEach((date, dateIndex) => {
                if (defaultShift(dateIndex) === "OFF") return;

                data.push({
                    employeeId: String(employee[0]),
                    tanggal: dateKey(date),
                    status: shiftRemark(employeeKey, employee, date)
                });
            });
        });
    });

    // Mengambil data Nonshift yang sedang ditampilkan.
    const isNight = $("nonShiftPeriod").value === "MALAM";

    const periodLabel = isNight
        ? "NONSHIFT MALAM"
        : "NONSHIFT SIANG";

    const roster = isNight
        ? nonShiftGroupsMalam
        : nonShiftGroupsSiang;

    roster.forEach(group => {
        group.employees.forEach(employee => {
            const employeeKey =
                `NONSHIFT_${periodLabel}_${employee[0]}`;

            dates.forEach(date => {
                const entryKey =
                    `${employeeKey}|${dateKey(date)}|KETERANGAN`;

                data.push({
                    employeeId: String(employee[0]),
                    tanggal: dateKey(date),
                    status: attendance[entryKey] || ""
                });
            });
        });
    });

    return {
        dates,
        data
    };
}


// ------------------------------------------------
// MENAMPILKAN PESAN
// ------------------------------------------------

function tampilkanPesanSimpanAbsensi(pesan, tipe = "error") {
    pesanSimpanAbsensi.textContent = pesan;

    pesanSimpanAbsensi.className =
        "rounded-xl px-4 py-3 text-sm font-semibold";

    if (tipe === "success") {
        pesanSimpanAbsensi.classList.add(
            "border",
            "border-emerald-200",
            "bg-emerald-50",
            "text-emerald-700"
        );
    } else {
        pesanSimpanAbsensi.classList.add(
            "border",
            "border-red-200",
            "bg-red-50",
            "text-red-700"
        );
    }
}


// ------------------------------------------------
// MEMBUKA MODAL KONFIRMASI
// ------------------------------------------------

async function bukaModalSimpanAbsensi() {
    const hasil = buatDataSimpanAbsensi();

    const dates = hasil.dates;
    const data = hasil.data;

    if (!dates.length) {
        tampilkanPesanSimpanAbsensi(
            "Tidak ada tanggal absensi yang dapat disimpan."
        );
        return;
    }

    dataPendingSimpanAbsensi = data;

    const dataTerisi = data.filter(
        item => String(item.status || "").trim() !== ""
    ).length;

    const dataKosong = data.length - dataTerisi;

    $("periodeSimpanAbsensi").textContent =
        `${formatTanggalSimpanAbsensi(dates[0])} - ${formatTanggalSimpanAbsensi(dates[dates.length - 1])}`;

    $("jumlahDataSimpan").textContent = data.length;
    $("jumlahDataTerisi").textContent = dataTerisi;
    $("jumlahDataKosong").textContent = dataKosong;

    pesanSimpanAbsensi.className = "hidden";
    pesanSimpanAbsensi.textContent = "";

    tombolKonfirmasiSimpan.disabled = false;
    tombolKonfirmasiSimpan.textContent = "Ya, Simpan Absensi";

    tombolBatalSimpan.disabled = false;

    modalSimpanAbsensi.classList.remove("hidden");
    modalSimpanAbsensi.classList.add("flex");
}


// ------------------------------------------------
// MENUTUP MODAL
// ------------------------------------------------

function tutupModalSimpanAbsensi() {
    modalSimpanAbsensi.classList.add("hidden");
    modalSimpanAbsensi.classList.remove("flex");

    dataPendingSimpanAbsensi = null;
}

tombolBatalSimpan.onclick = () => {
    if (tombolKonfirmasiSimpan.disabled) return;

    tutupModalSimpanAbsensi();
};


// ------------------------------------------------
// PROSES SIMPAN KE DATABASE SQLITE
// ------------------------------------------------

async function saveAttendanceToDatabase() {
    if (!dataPendingSimpanAbsensi) {
        tampilkanPesanSimpanAbsensi(
            "Data absensi tidak tersedia. Silakan buka ulang modal."
        );
        return;
    }

    const button = $("saveAttendance");

    try {
        button.disabled = true;
        button.textContent = "⏳ MENYIMPAN...";

        tombolKonfirmasiSimpan.disabled = true;
        tombolBatalSimpan.disabled = true;

        tombolKonfirmasiSimpan.textContent = "Menyimpan...";

        const data = dataPendingSimpanAbsensi;

        const response = await fetch("/api/absensi/simpan", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ data })
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            throw new Error(
                hasil.message || "Gagal menyimpan absensi."
            );
        }

        // Muat ulang data dari SQLite.
        await loadAttendanceFromDatabase();

        render();

        // Tampilkan hasil penyimpanan.
        tampilkanPesanSimpanAbsensi(
            `ABSENSI BERHASIL DISIMPAN! Data tersimpan/diperbarui: ${hasil.tersimpan}. Data kosong dihapus: ${hasil.dihapus}.`,
            "success"
        );

        tombolKonfirmasiSimpan.textContent = "Selesai";

        // Tombol selesai menutup modal.
        tombolKonfirmasiSimpan.disabled = false;

        tombolKonfirmasiSimpan.onclick = () => {
            tombolKonfirmasiSimpan.onclick = simpanAbsensiDariModal;
            tutupModalSimpanAbsensi();
        };

    } catch (error) {
        console.error("GAGAL SIMPAN ABSENSI:", error);

        tampilkanPesanSimpanAbsensi(
            "Gagal menyimpan absensi: " + error.message
        );

        tombolKonfirmasiSimpan.disabled = false;
        tombolKonfirmasiSimpan.textContent = "Coba Simpan Lagi";

        tombolBatalSimpan.disabled = false;

    } finally {
        button.disabled = false;
        button.textContent = "💾 Simpan Absensi";
    }
}


// ------------------------------------------------
// HUBUNGKAN TOMBOL MODAL
// ------------------------------------------------

function simpanAbsensiDariModal() {
    saveAttendanceToDatabase();
}

tombolKonfirmasiSimpan.onclick = simpanAbsensiDariModal;

$("saveAttendance").addEventListener(
    "click",
    bukaModalSimpanAbsensi
);


// Klik area luar modal untuk membatalkan.
modalSimpanAbsensi.addEventListener("click", event => {
    if (
        event.target === modalSimpanAbsensi &&
        !tombolKonfirmasiSimpan.disabled
    ) {
        tutupModalSimpanAbsensi();
    }
});

function defaultShift(dateIndex) {
    const attendanceType = $("attendanceType")?.value || "SHIFT";
    if (attendanceType === "NONSHIFT_SIANG") return "PAGI";
    if (attendanceType === "NONSHIFT_MALAM") return "MALAM";
    if (+$("days").value <= 1) return "";
    return ["PAGI", "MALAM", "OFF"][dateIndex % 3];
}
function countEmployees(roster) {
    return roster.reduce((count, group) => count + group.employees.length, 0);
}

function getTotalEmployeeCount() {
    // Jumlahkan hanya Shift yang sedang ditampilkan dengan Nonshift periode yang sedang dipilih.
    const shiftCount = getSelectedShiftEmployeeCount();
    const isNightNonShift = $("nonShiftPeriod").value === "MALAM";
    const displayedNonShiftGroups = isNightNonShift
        ? nonShiftGroupsMalam
        : nonShiftGroupsSiang;
    const nonShiftCount = countEmployees(displayedNonShiftGroups);

    return shiftCount + nonShiftCount;
}

function updateHadirJabatanPerHari(dates) {
    const hasil = [];
    const semuaJabatan = new Set();

    dates.forEach(date => {
        const hitungan = {};

        // Menghitung karyawan Shift A, B, dan C
        groups.forEach((group, gi) => {
            group.employees.forEach((employee, ei) => {
                const employeeKey = `${gi}-${ei}`;
                const status = shiftRemark(employeeKey, employee, date);

                if (String(status).trim().toUpperCase() !== "HADIR") {
                    return;
                }

                const jabatan = String(employee[2] || "Tidak diketahui").trim();

                hitungan[jabatan] = (hitungan[jabatan] || 0) + 1;
                semuaJabatan.add(jabatan);
            });
        });

        // Menghitung karyawan Nonshift Siang dan Malam
        const periodeNonShift = [
            {
                label: "NONSHIFT SIANG",
                groups: nonShiftGroupsSiang
            },
            {
                label: "NONSHIFT MALAM",
                groups: nonShiftGroupsMalam
            }
        ];

        periodeNonShift.forEach(period => {
            period.groups.forEach(group => {
                group.employees.forEach(employee => {
                    const entryKey =
                        `NONSHIFT_${period.label}_${employee[0]}|${dateKey(date)}|KETERANGAN`;

                    const status = attendance[entryKey] || "";

                    if (String(status).trim().toUpperCase() !== "HADIR") {
                        return;
                    }

                    const jabatan = String(employee[2] || "Tidak diketahui").trim();

                    hitungan[jabatan] = (hitungan[jabatan] || 0) + 1;
                    semuaJabatan.add(jabatan);
                });
            });
        });

        hasil.push({
            tanggal: date,
            hitungan,
            total: Object.values(hitungan).reduce((total, jumlah) => total + jumlah, 0)
        });
    });

    // Urutkan nama jabatan
    const daftarJabatan = [...semuaJabatan].sort((a, b) =>
        a.localeCompare(b, "id")
    );

    // Buat kartu rekap setiap tanggal
    // Buat kartu rekap setiap tanggal
    $("rekapHadirJabatanBody").innerHTML = hasil.map(item => `
    <div class="w-full">

        <!-- Header tanggal -->
        <div class="mb-3 flex items-center justify-between">
            <h4 class="font-bold text-slate-700">
                ${item.tanggal.toLocaleDateString("id-ID", {
        weekday: "long",
        day: "2-digit",
        month: "long",
        year: "numeric"
    })}
            </h4>

            <span class="rounded-lg bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-700">
                Total: ${item.total} orang
            </span>
        </div>

        <!-- Kartu setiap jabatan -->
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">

            ${daftarJabatan.map((jabatan, index) => `
                <div class="relative min-w-0 rounded-xl border border-emerald-100 bg-gradient-to-br from-white to-emerald-50 p-4 shadow-sm">

                    <div class="absolute -right-3 -top-3 h-14 w-14 rounded-full bg-emerald-100 opacity-50"></div>

                    <p class="relative whitespace-normal break-words text-xs font-semibold leading-relaxed text-slate-600"
                    style="min-height: 32px; overflow: visible;">
                        ${esc(jabatan)}
                    </p>

                    <p class="relative mt-2 text-3xl font-bold text-emerald-700">
                        ${item.hitungan[jabatan] || 0}
                    </p>

                    <p class="relative mt-1 text-xs text-slate-500">
                        Karyawan Hadir
                    </p>

                </div>
            `).join("")}

        </div>
    </div>
`).join("");
}

function updateRemarkStats(dates) {
    const counts = {
        HADIR: 0, TERLAMBAT: 0, IZIN: 0, SAKIT: 0,
        CUTI: 0, CUTI_TAHUNAN: 0, MANGKIR: 0, SETENGAH_HARI: 0, LIBUR: 0
    };

    const countRemark = value => {
        let normalized = String(value || "")
            .trim()
            .toUpperCase()
            .replace(/\s+/g, "_");

        // Dukungan nilai lama/label yang berbeda tetapi maknanya sama.
        if (normalized === "MASUK_SETENGAH_HARI") normalized = "SETENGAH_HARI";

        if (Object.prototype.hasOwnProperty.call(counts, normalized)) {
            counts[normalized]++;
        }
    };

    const totalEmployees = getTotalEmployeeCount();

    if ($("totalEmployeeCount")) {
        $("totalEmployeeCount").textContent = totalEmployees;
    }

    $("totalCount").textContent = totalEmployees;

    // Hitung berdasarkan tabel yang benar-benar sedang aktif. Untuk tabel
    // Shift, baca data status dari roster agar keterangan HADIR tetap
    // terhitung meskipun tabel baru selesai dirender atau tersimpan lama.
    // Hitung status pada kedua tabel yang sedang ditampilkan, bukan hanya
    // tabel sesuai pilihan jenis absensi.
    visibleGroups().forEach(group => {
        group.employees.forEach(employee => {
            const employeeIndex = groups[group.gi].employees.indexOf(employee);
            const employeeKey = `${group.gi}-${employeeIndex}`;

            dates.forEach((date, dateIndex) => {
                if (defaultShift(dateIndex) === "OFF") return;

                countRemark(shiftRemark(employeeKey, employee, date));
            });
        });
    });

    document.querySelectorAll("#nonShiftTbody .remark-select").forEach(select => {
        countRemark(select.value);
    });

    $("hadirCount").textContent = counts.HADIR;
    $("terlambatCount").textContent = counts.TERLAMBAT;
    $("izinCount").textContent = counts.IZIN;
    $("sakitCount").textContent = counts.SAKIT;
    $("cutiCount").textContent = counts.CUTI;
    $("cutiTahunanCount").textContent = counts.CUTI_TAHUNAN;
    $("mangkirCount").textContent = counts.MANGKIR;
    $("setengahHariCount").textContent = counts.SETENGAH_HARI;
    $("liburCount").textContent = counts.LIBUR;

    // Perbarui rekap kehadiran berdasarkan jabatan per tanggal
    updateHadirJabatanPerHari(dates);
    bindRemarkCards(dates);
}
function bindRemarkCards(dates) {
    const cards = [
        ["hadirCount", "HADIR"], ["terlambatCount", "TERLAMBAT"],
        ["izinCount", "IZIN"], ["sakitCount", "SAKIT"],
        ["cutiCount", "CUTI"], ["cutiTahunanCount", "CUTI_TAHUNAN"],
        ["mangkirCount", "MANGKIR"], ["setengahHariCount", "SETENGAH_HARI"], ["liburCount", "LIBUR"]
    ];
    cards.forEach(([cardId, remark]) => {
        const card = $(cardId)?.closest(".group");
        if (card) {
            card.style.cursor = "pointer";
            card.onclick = () => {
                document.querySelectorAll(".remark-select").forEach(select => {
                    select.classList.remove("ring-4", "ring-amber-300");
                    if (select.value === remark) {
                        select.classList.add("ring-4", "ring-amber-300");
                        select.scrollIntoView({ behavior: "smooth", block: "center", inline: "center" });
                    }
                });
            };
        }
    });
}
function renderNonShiftAttendance(dates) {
    const isNight = $("nonShiftPeriod").value === "MALAM";
    const period = isNight
        ? { label: "NONSHIFT MALAM", groups: nonShiftGroupsMalam }
        : { label: "NONSHIFT SIANG", groups: nonShiftGroupsSiang };
    $("nonShiftTitle").textContent = `ABSENSI KARYAWAN ${period.label}`;
    $("nonShiftThead").innerHTML = '<tr class="bg-slate-100"><th class="border border-slate-300 px-2 py-2" rowspan="2">NO</th><th class="border border-slate-300 px-2 py-2" rowspan="2">ID</th><th class="border border-slate-300 px-2 py-2" rowspan="2">NAMA</th><th class="border border-slate-300 px-2 py-2" rowspan="2">JABATAN</th>'
        + dates.map(d => `<th class="border border-slate-300 bg-amber-50 px-2 py-2">${d.getDate()} ${d.toLocaleDateString("id-ID", { month: "short" }).toUpperCase()}</th>`).join("")
        + '</tr><tr>' + dates.map(() => '<th class="border border-slate-300 bg-slate-50 px-1 py-1 text-[10px] font-bold text-slate-500">KETERANGAN</th>').join("") + '</tr>';

    let body = "", number = 0;
    period.groups.forEach(group => {
        body += `<tr class="bg-sky-50"><td class="border border-slate-300 px-3 py-2 text-left font-black text-sky-950" colspan="${4 + dates.length}">${esc(period.label)} · ${esc(group.name)}</td></tr>`;
        group.employees.forEach(employee => {
            const employeeKey = `NONSHIFT_${period.label}_${employee[0]}`;
            body += `<tr class="hover:bg-slate-50"><td class="border border-slate-300 px-2 py-1.5 text-slate-500">${++number}</td><td class="border border-slate-300 px-2 py-1">${esc(employee[0])}</td><td class="border border-slate-300 px-2 py-1 text-left font-bold">${esc(employee[1])}</td><td class="border border-slate-300 px-2 py-1 text-left">${esc(employee[2])}</td>`;
            dates.forEach(date => {
                const entryKey = `${employeeKey}|${dateKey(date)}|KETERANGAN`;
                const remark = attendance[entryKey] || "";
                body += `<td class="border border-slate-300 px-1 py-1"><select class="remark-select w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-[11px] font-bold text-slate-700" data-nonshift-att="${esc(entryKey)}" aria-label="Keterangan ${esc(employee[1])} ${date.toLocaleDateString("id-ID")}"><option value="">Pilih</option>${remarks.map(([value, label]) => `<option value="${value}" ${remark === value ? "selected" : ""}>${label}</option>`).join("")}</select></td>`;
            });
            body += "</tr>";
        });
    });
    $("nonShiftTbody").innerHTML = body;
    $("nonShiftTbody").querySelectorAll("[data-nonshift-att]").forEach(el => el.addEventListener("change", () => {
        if (el.value) attendance[el.dataset.nonshiftAtt] = el.value;
        else delete attendance[el.dataset.nonshiftAtt];
        save();
        updateRemarkStats(dateList());
        renderAbsentEmployees(dateList());
    }));
}

function renderAbsentEmployees(dates) {
    const remarkLabels = Object.fromEntries(remarks);
    const entries = [];

    const normalizeRemark = value => {
        let normalized = String(value || "")
            .trim()
            .toUpperCase()
            .replace(/\s+/g, "_");

        if (normalized === "MASUK_SETENGAH_HARI") {
            normalized = "SETENGAH_HARI";
        }

        return normalized;
    };

    const addEntry = (employee, group, date, remark) => {
        const normalized = normalizeRemark(remark);

        if (normalized && normalized !== "HADIR") {
            entries.push({
                employee,
                group,
                date,
                remark: normalized
            });
        }
    };

    // DATA KARYAWAN SHIFT
    visibleGroups().forEach(group => {
        group.employees.forEach(employee => {
            const employeeIndex =
                groups[group.gi].employees.indexOf(employee);

            const employeeKey = `${group.gi}-${employeeIndex}`;

            dates.forEach((date, dateIndex) => {
                const scheduledShift = defaultShift(dateIndex);

                // Jadwal OFF otomatis masuk kategori LIBUR
                if (scheduledShift === "OFF") {
                    addEntry(employee, group.name, date, "OFF");
                } else {
                    const remark = shiftRemark(
                        employeeKey,
                        employee,
                        date
                    );

                    addEntry(employee, group.name, date, remark);
                }
            });
        });
    });

    // DATA KARYAWAN NONSHIFT
    const selectedNonShift =
        $("nonShiftPeriod")?.value === "MALAM"
            ? {
                label: "NONSHIFT MALAM",
                roster: nonShiftGroupsMalam
            }
            : {
                label: "NONSHIFT SIANG",
                roster: nonShiftGroupsSiang
            };

    selectedNonShift.roster.forEach(group => {
        group.employees.forEach(employee => {
            const employeeKey =
                `NONSHIFT_${selectedNonShift.label}_${employee[0]}`;

            dates.forEach(date => {
                const dayKey = dateKey(date);

                const remark =
                    attendance[`${employeeKey}|${dayKey}|KETERANGAN`]
                    || attendance[`${employeeKey}|${dayKey}|SHIFT`]
                    || "";

                addEntry(employee, group.name, date, remark);
            });
        });
    });

    // PEMISAHAN STATUS
    const cutiLiburStatuses = [
        "CUTI",
        "OFF",
        "LIBUR"
    ];

    const cutiLiburEntries = entries.filter(item =>
        cutiLiburStatuses.includes(item.remark)
    );

    const absentEntries = entries.filter(item =>
        !cutiLiburStatuses.includes(item.remark)
    );

    // TABEL KARYAWAN TIDAK HADIR
    $("absentEmployeeList").innerHTML = absentEntries.length
        ? absentEntries.map(({ employee, group, date, remark }, index) => `
            <tr class="hover:bg-rose-50/50">
                <td class="px-4 py-2.5">${index + 1}</td>
                <td class="px-4 py-2.5">${esc(employee[0])}</td>
                <td class="px-4 py-2.5 font-bold">${esc(employee[1])}</td>
                <td class="px-4 py-2.5">${esc(group)}</td>
                <td class="px-4 py-2.5 font-bold text-rose-700">
                    ${esc(remarkLabels[remark] || remark)}
                </td>
                <td class="px-4 py-2.5">
                    ${date.toLocaleDateString("id-ID")}
                </td>
            </tr>
        `).join("")
        : `
            <tr>
                <td colspan="6" class="px-4 py-4 text-center text-sm text-slate-500">
                    Tidak ada karyawan tidak hadir pada periode ini.
                </td>
            </tr>
        `;

    // TABEL KARYAWAN CUTI DAN LIBUR
    const cutiLiburBody = $("cutiLiburEmployeeList");

    if (cutiLiburBody) {
        cutiLiburBody.innerHTML = cutiLiburEntries.length
            ? cutiLiburEntries.map(({ employee, group, date, remark }, index) => {
                const isOff = remark === "OFF" || remark === "LIBUR";

                return `
                    <tr class="hover:bg-sky-50/50">
                        <td class="px-4 py-2.5">${index + 1}</td>
                        <td class="px-4 py-2.5">${esc(employee[0])}</td>
                        <td class="px-4 py-2.5 font-bold">${esc(employee[1])}</td>
                        <td class="px-4 py-2.5">${esc(group)}</td>
                        <td class="px-4 py-2.5 font-bold ${isOff ? "text-indigo-700" : "text-sky-700"}">
                            ${isOff ? "LIBUR (OFF) 休息" : esc(remarkLabels[remark] || remark)}
                        </td>
                        <td class="px-4 py-2.5">
                            ${date.toLocaleDateString("id-ID")}
                        </td>
                    </tr>
                `;
            }).join("")
            : `
                <tr>
                    <td colspan="6" class="px-4 py-4 text-center text-sm text-slate-500">
                        Tidak ada karyawan cuti atau libur pada periode ini.
                    </td>
                </tr>
            `;
    }
}

function render() {
    const attendanceType = $("attendanceType")?.value || "SHIFT";
    document.body.dataset.attendanceType = attendanceType;
    if (attendanceType === "NONSHIFT_SIANG") $("nonShiftPeriod").value = "SIANG";
    if (attendanceType === "NONSHIFT_MALAM") $("nonShiftPeriod").value = "MALAM";
    try {
        localStorage.setItem("absensi-view-v1", JSON.stringify({
            attendanceType,
            shift: $("shift").value,
            nonShiftPeriod: $("nonShiftPeriod").value,
            startDate: $("startDate").value,
            days: $("days").value
        }));
    } catch (_) { }
    $("totalCount").textContent = getTotalEmployeeCount();
    const typeLabel = attendanceType === "NONSHIFT_SIANG" ? " · NONSHIFT SIANG" : attendanceType === "NONSHIFT_MALAM" ? " · NONSHIFT MALAM" : "";
    $("tableTitle").textContent = $("shift").value + typeLabel;
    $("shiftHeader").textContent = $("shift").value + typeLabel;
    $("todayLabel").textContent = new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

    const dates = dateList();
    renderNonShiftAttendance(dates);
    renderAbsentEmployees(dates);
    const head = '<tr class="bg-slate-100"><th class="border border-slate-300 px-2 py-2 text-slate-700" rowspan="2">NO</th><th class="border border-slate-300 px-2 py-2 text-slate-700" rowspan="2">ID</th><th class="border border-slate-300 px-2 py-2 text-slate-700" rowspan="2">NAMA</th><th class="border border-slate-300 px-2 py-2 text-slate-700" rowspan="2">JABATAN</th><th class="border border-slate-300 px-2 py-2 text-slate-700" rowspan="2">SHIFT</th>'
        + dates.map((d, dateIndex) => {
            const shift = defaultShift(dateIndex);
            const shiftBadge = shift ? `<div class="mt-1 rounded-full ${shift === "PAGI" ? "bg-emerald-100 text-emerald-700" : shift === "MALAM" ? "bg-rose-100 text-rose-700" : "bg-slate-200 text-slate-600"} px-2 py-0.5 text-[10px] font-black">${shift}</div>` : "";
            return `<th class="border border-slate-300 bg-amber-50 px-2 py-2 text-slate-700"><div class="font-black">${d.getDate()} ${d.toLocaleDateString("id-ID", { month: "short" }).toUpperCase()}</div>${shiftBadge}</th>`;
        }).join("")
        + '</tr><tr>'
        + dates.map(() => '<th class="border border-slate-300 bg-slate-50 px-1 py-1 text-[10px] font-bold text-slate-500">KETERANGAN</th>').join("")
        + '</tr>';

    $("thead").innerHTML = head;
    let body = "", num = 0, total = 0, present = 0, leave = 0, unfilled = 0;

    visibleGroups().forEach(g => {
        const gi = g.gi;
        body += `<tr class="bg-sky-50"><td class="border border-slate-300 px-3 py-2 text-left font-black text-sky-950" colspan="${5 + dates.length}">${esc(g.name)}</td></tr>`;
        g.employees.forEach(e => {
            const ei = groups[gi].employees.indexOf(e);
            num++;
            total++;
            const empid = `${gi}-${ei}`;
            body += `<tr class="hover:bg-slate-50"><td class="border border-slate-300 px-2 py-1.5 text-slate-500">${num}</td><td class="border border-slate-300 px-1 py-1"><input class="w-full min-w-[78px] rounded-md border border-transparent px-2 py-1.5 text-center font-semibold outline-none focus:border-sky-400 focus:bg-white" aria-label="ID" type="text" value="${esc(e[0])}" data-edit="${empid}" data-col="0"></td><td class="border border-slate-300 px-2 py-1 text-left font-bold">${esc(e[1])}</td><td class="border border-slate-300 px-2 py-1 text-left">${esc(e[2])}</td><td class="border border-slate-300 px-1 py-1"><select class="w-full min-w-[72px] rounded-md border border-slate-300 bg-white px-2 py-1.5 font-bold outline-none focus:border-sky-400" aria-label="Shift ${esc(e[1])}" data-shift="${empid}"><option value="A" ${employeeShift(e) === "A" ? "selected" : ""}>A</option><option value="B" ${employeeShift(e) === "B" ? "selected" : ""}>B</option><option value="C" ${employeeShift(e) === "C" ? "selected" : ""}>C</option></select></td>`;

            dates.forEach((d, dateIndex) => {
                const shift = defaultShift(dateIndex);
                const k = remarkKey(String(e[0]), d);
                const remark = shiftRemark(empid, e, d) || "";
                if (shift === "PAGI") present++;
                else if (shift === "MALAM") leave++;
                else unfilled++;
                const dateLabel = `${esc(e[1])} ${d.toLocaleDateString("id-ID")}`;
                body += shift === "OFF"
                    ? `<td class="border border-slate-300 bg-slate-100 px-2 py-2 font-bold text-slate-400">—</td>`
                    : `<td class="border border-slate-300 px-1 py-1"><select class="remark-select w-full rounded-lg border border-slate-300 bg-white px-2 py-2 text-[11px] font-bold text-slate-700 outline-none transition focus:border-sky-400 focus:ring-2 focus:ring-sky-100" data-att="${esc(k)}" aria-label="Keterangan ${dateLabel}"><option value="">Pilih</option>${remarks.map(([val, label]) => `<option value="${val}" ${remark === val ? "selected" : ""}>${label}</option>`).join("")}</select></td>`;
            });

            body += "</tr>";
        });
    });

    $("tbody").innerHTML = body;
    $("total").textContent = getSelectedShiftEmployeeCount();
    $("totalShiftLabel").textContent = `Total karyawan Shift ${currentShiftLetter()}`;
    const isNightNonShift = $("nonShiftPeriod").value === "MALAM";
    const displayedNonShiftGroups = isNightNonShift ? nonShiftGroupsMalam : nonShiftGroupsSiang;
    const displayedNonShiftTotal = displayedNonShiftGroups
        .reduce((count, group) => count + group.employees.length, 0);
    $("totalNonShift").textContent = displayedNonShiftTotal;
    $("totalNonShiftLabel").textContent = isNightNonShift
        ? "Total karyawan nonshift malam"
        : "Total karyawan nonshift siang";
    $("totalAll").textContent = groups.reduce((count, group) => count + group.employees.length, 0)
        + [...nonShiftGroupsSiang, ...nonShiftGroupsMalam]
            .reduce((count, group) => count + group.employees.length, 0);
    if ($("present")) $("present").textContent = present;
    if ($("leave")) $("leave").textContent = leave;
    if ($("unfilled")) $("unfilled").textContent = unfilled;
    updateRemarkStats(dates);

    $("tbody").querySelectorAll("[data-att]").forEach(el => {
        el.addEventListener("change", () => {
            if (el.value) {
                attendance[el.dataset.att] = el.value;
            } else {
                delete attendance[el.dataset.att];
            }

            save();
            updateRemarkStats(dateList());
            renderAbsentEmployees(dateList());
        });
    });
    $("tbody").querySelectorAll("[data-edit]").forEach(el => el.addEventListener("change", () => {
        const [g, e] = el.dataset.edit.split("-");
        groups[+g].employees[+e][+el.dataset.col] = el.value;
        save();
    }));
    $("tbody").querySelectorAll("[data-shift]").forEach(el => el.addEventListener("change", () => {
        const [g, e] = el.dataset.shift.split("-");
        groups[+g].employees[+e][3] = el.value;
        save();
        render();
    }));
}
function updateStats() {
    const dates = dateList();
    const vals = [];
    visibleGroups().forEach(g => g.employees.forEach(() => {
        dates.forEach((d, dateIndex) => vals.push(defaultShift(dateIndex)));
    }));

    const totalShiftEmployees = groups.reduce((count, group) => count + group.employees.length, 0);
    const isNightNonShift = $("nonShiftPeriod").value === "MALAM";
    const displayedNonShiftGroups = isNightNonShift ? nonShiftGroupsMalam : nonShiftGroupsSiang;
    const displayedNonShiftEmployees = displayedNonShiftGroups
        .reduce((count, group) => count + group.employees.length, 0);
    const totalNonShiftEmployees = [...nonShiftGroupsSiang, ...nonShiftGroupsMalam]
        .reduce((count, group) => count + group.employees.length, 0);

    if ($("present")) $("present").textContent = vals.filter(x => x === "PAGI").length;
    if ($("leave")) $("leave").textContent = vals.filter(x => x === "MALAM").length;
    $("total").textContent = getSelectedShiftEmployeeCount();
    $("totalShiftLabel").textContent = `Total karyawan Shift ${currentShiftLetter()}`;
    $("totalNonShift").textContent = displayedNonShiftEmployees;
    $("totalNonShiftLabel").textContent = isNightNonShift
        ? "Total karyawan nonshift malam"
        : "Total karyawan nonshift siang";
    $("totalAll").textContent = totalShiftEmployees + totalNonShiftEmployees;
    if ($("unfilled")) $("unfilled").textContent = vals.filter(x => x === "OFF").length;
}
function esc(s) { return String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c])); }
$("refresh").onclick = render;
$("startDate").onchange = render; $("days").onchange = render; $("shift").onchange = render; $("attendanceType").onchange = render;
$("nonShiftPeriod").onchange = () => {
    $("attendanceType").value = $("nonShiftPeriod").value === "MALAM" ? "NONSHIFT_MALAM" : "NONSHIFT_SIANG";
    render();
};


// ================================================================
// TAMBAH KARYAWAN MENGGUNAKAN MODAL TAILWIND
// ================================================================

const modalTambah = $("modalTambahKaryawan");
const formTambah = $("formTambahKaryawan");
const pesanTambah = $("pesanTambahKaryawan");

const inputId = $("inputIdKaryawan");
const inputNama = $("inputNamaKaryawan");
const inputJabatan = $("inputJabatanKaryawan");
const inputKelompok = $("inputKelompokKaryawan");

const tombolSimpanTambah = $("simpanTambahKaryawan");

// Membuka modal tambah karyawan.
$("addEmployee").onclick = () => {
    formTambah.reset();

    pesanTambah.classList.add("hidden");
    pesanTambah.textContent = "";

    // Mengikuti kelompok shift yang sedang dipilih jika tersedia.
    const shiftSekarang = currentShiftLetter();

    if (["A", "B", "C"].includes(shiftSekarang)) {
        inputKelompok.value = shiftSekarang;
    } else {
        inputKelompok.value = "";
    }

    modalTambah.classList.remove("hidden");
    modalTambah.classList.add("flex");

    inputId.focus();
};

// Menutup modal.
function tutupModalTambahKaryawan() {
    modalTambah.classList.add("hidden");
    modalTambah.classList.remove("flex");
}

$("tutupModalTambah").onclick = tutupModalTambahKaryawan;
$("batalTambahKaryawan").onclick = tutupModalTambahKaryawan;

// Tutup modal jika area luar diklik.
modalTambah.addEventListener("click", (event) => {
    if (event.target === modalTambah) {
        tutupModalTambahKaryawan();
    }
});

// Menampilkan pesan di dalam modal.
function tampilkanPesanTambah(pesan, tipe = "error") {
    pesanTambah.textContent = pesan;

    pesanTambah.className = "rounded-xl px-4 py-3 text-sm font-medium";

    if (tipe === "success") {
        pesanTambah.classList.add(
            "bg-green-50",
            "text-green-700",
            "border",
            "border-green-200"
        );
    } else {
        pesanTambah.classList.add(
            "bg-red-50",
            "text-red-700",
            "border",
            "border-red-200"
        );
    }
}

// Proses penyimpanan karyawan.
formTambah.addEventListener("submit", async (event) => {
    event.preventDefault();

    const placement = inputKelompok.value;

    const kelompokMap = {
        A: "SHIFT A",
        B: "SHIFT B",
        C: "SHIFT C",
        SIANG: "NONSHIFT SIANG",
        MALAM: "NONSHIFT MALAM"
    };

    const dataKaryawan = {
        id: inputId.value.trim(),
        nama: inputNama.value.trim(),
        jabatan: inputJabatan.value.trim(),
        kelompok: kelompokMap[placement]
    };

    // Validasi input.
    if (
        !dataKaryawan.id ||
        !dataKaryawan.nama ||
        !dataKaryawan.jabatan ||
        !dataKaryawan.kelompok
    ) {
        tampilkanPesanTambah(
            "Semua kolom wajib diisi."
        );
        return;
    }

    try {
        tombolSimpanTambah.disabled = true;
        tombolSimpanTambah.textContent = "Menyimpan...";

        pesanTambah.classList.add("hidden");

        const response = await fetch("/api/karyawan", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dataKaryawan)
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            tampilkanPesanTambah(
                hasil.message || "Gagal menambahkan karyawan."
            );
            return;
        }

        // Muat ulang data karyawan dari SQLite.
        await loadKaryawanFromDatabase();

        render();

        // Tampilkan pesan berhasil.
        tampilkanPesanTambah(
            `Karyawan ${dataKaryawan.nama} berhasil ditambahkan!`,
            "success"
        );

        // Kosongkan form setelah berhasil.
        formTambah.reset();

    } catch (error) {
        console.error("Gagal menambahkan karyawan:", error);

        tampilkanPesanTambah(
            "Tidak dapat terhubung ke server. Silakan coba kembali."
        );

    } finally {
        tombolSimpanTambah.disabled = false;
        tombolSimpanTambah.textContent = "Simpan Karyawan";
    }
});

// ================================================================
// FITUR EDIT KARYAWAN MENGGUNAKAN MODAL
// ================================================================

const modalEditKaryawan = $("modalEditKaryawan");
const formEditKaryawan = $("formEditKaryawan");

const inputCariIdEdit = $("inputCariIdEdit");
const inputNamaEdit = $("inputNamaEdit");
const inputJabatanEdit = $("inputJabatanEdit");
const inputKelompokEdit = $("inputKelompokEdit");

const pesanEditKaryawan = $("pesanEditKaryawan");

const tombolCariEdit = $("cariKaryawanEdit");
const tombolSimpanEdit = $("simpanEditKaryawan");

let karyawanTargetEdit = null;


// Menampilkan pesan pada modal.
function tampilkanPesanEdit(pesan, tipe = "error") {
    pesanEditKaryawan.textContent = pesan;

    pesanEditKaryawan.className =
        "rounded-xl px-4 py-3 text-sm font-semibold";

    if (tipe === "success") {
        pesanEditKaryawan.classList.add(
            "bg-green-50",
            "text-green-700",
            "border",
            "border-green-200"
        );
    } else {
        pesanEditKaryawan.classList.add(
            "bg-red-50",
            "text-red-700",
            "border",
            "border-red-200"
        );
    }
}


// Menyembunyikan pesan.
function sembunyikanPesanEdit() {
    pesanEditKaryawan.textContent = "";
    pesanEditKaryawan.className = "hidden";
}


// Mengunci atau membuka input data.
function aturInputEdit(aktif) {
    inputNamaEdit.disabled = !aktif;
    inputJabatanEdit.disabled = !aktif;
    inputKelompokEdit.disabled = !aktif;
    tombolSimpanEdit.disabled = !aktif;
}


// Mengosongkan form.
function resetFormEditKaryawan() {
    formEditKaryawan.reset();

    karyawanTargetEdit = null;

    inputNamaEdit.value = "";
    inputJabatanEdit.value = "";
    inputKelompokEdit.value = "";

    aturInputEdit(false);
    sembunyikanPesanEdit();

    tombolCariEdit.disabled = false;
    tombolCariEdit.textContent = "Cari";
}


// Membuka modal edit.
$("editEmployee").onclick = () => {
    resetFormEditKaryawan();

    modalEditKaryawan.classList.remove("hidden");
    modalEditKaryawan.classList.add("flex");

    inputCariIdEdit.focus();
};


// Menutup modal edit.
function tutupModalEditKaryawan() {
    modalEditKaryawan.classList.add("hidden");
    modalEditKaryawan.classList.remove("flex");

    resetFormEditKaryawan();
}

$("tutupModalEdit").onclick = tutupModalEditKaryawan;

$("batalEditKaryawan").onclick = tutupModalEditKaryawan;


// Menutup modal jika area luar diklik.
modalEditKaryawan.addEventListener("click", (event) => {
    if (event.target === modalEditKaryawan) {
        tutupModalEditKaryawan();
    }
});


// ================================================================
// MENCARI KARYAWAN BERDASARKAN ID
// ================================================================

tombolCariEdit.onclick = () => {

    sembunyikanPesanEdit();

    const normalizedId = inputCariIdEdit.value.trim();

    if (!normalizedId) {
        tampilkanPesanEdit("Masukkan ID karyawan terlebih dahulu.");
        inputCariIdEdit.focus();
        return;
    }

    const matches = [];

    // Cari karyawan Shift A, B, dan C.
    groups.forEach(g => {
        g.employees.forEach(e => {
            if (String(e[0]).trim() === normalizedId) {
                matches.push({
                    employee: e,
                    placement: employeeShift(e)
                });
            }
        });
    });

    // Cari karyawan Nonshift Siang.
    nonShiftGroupsSiang.forEach(g => {
        g.employees.forEach(e => {
            if (String(e[0]).trim() === normalizedId) {
                matches.push({
                    employee: e,
                    placement: "SIANG"
                });
            }
        });
    });

    // Cari karyawan Nonshift Malam.
    nonShiftGroupsMalam.forEach(g => {
        g.employees.forEach(e => {
            if (String(e[0]).trim() === normalizedId) {
                matches.push({
                    employee: e,
                    placement: "MALAM"
                });
            }
        });
    });

    // ID tidak ditemukan.
    if (matches.length === 0) {
        tampilkanPesanEdit("ID karyawan tidak ditemukan.");
        aturInputEdit(false);
        karyawanTargetEdit = null;
        return;
    }

    // ID ditemukan lebih dari satu.
    if (matches.length > 1) {
        tampilkanPesanEdit(
            "ID ditemukan lebih dari satu kali. Periksa data karyawan terlebih dahulu."
        );

        aturInputEdit(false);
        karyawanTargetEdit = null;
        return;
    }

    // Ambil data karyawan.
    const target = matches[0];
    const employee = target.employee;

    karyawanTargetEdit = {
        id: normalizedId,
        employee: employee,
        placement: target.placement
    };

    // Tampilkan data pada form.
    inputNamaEdit.value = employee[1] || "";
    inputJabatanEdit.value = employee[2] || "";
    inputKelompokEdit.value = target.placement;

    aturInputEdit(true);

    tampilkanPesanEdit(
        "Data karyawan ditemukan. Silakan perbarui informasi.",
        "success"
    );
};


// ================================================================
// SIMPAN PERUBAHAN DATA KARYAWAN
// ================================================================

formEditKaryawan.onsubmit = async (event) => {
    event.preventDefault();

    sembunyikanPesanEdit();

    if (!karyawanTargetEdit) {
        tampilkanPesanEdit("Cari karyawan terlebih dahulu.");
        return;
    }

    const normalizedId = karyawanTargetEdit.id;

    const newName = inputNamaEdit.value.trim();
    const newJob = inputJabatanEdit.value.trim();
    const newPlacement = inputKelompokEdit.value;

    if (!newName || !newJob || !newPlacement) {
        tampilkanPesanEdit(
            "Nama, jabatan, dan penempatan wajib diisi."
        );
        return;
    }

    const kelompokMap = {
        A: "SHIFT A",
        B: "SHIFT B",
        C: "SHIFT C",
        SIANG: "NONSHIFT SIANG",
        MALAM: "NONSHIFT MALAM"
    };

    const dataUpdate = {
        nama: newName,
        jabatan: newJob,
        kelompok: kelompokMap[newPlacement]
    };

    try {
        tombolSimpanEdit.disabled = true;
        tombolSimpanEdit.textContent = "Menyimpan...";

        const response = await fetch(
            `/api/karyawan/${encodeURIComponent(normalizedId)}`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify(dataUpdate)
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            tampilkanPesanEdit(
                hasil.message || "Gagal memperbarui data karyawan."
            );
            return;
        }

        // Muat ulang data dari SQLite.
        await loadKaryawanFromDatabase();

        render();

        tampilkanPesanEdit(
            "Data karyawan berhasil diperbarui!",
            "success"
        );

        // Tutup modal setelah berhasil.
        setTimeout(() => {
            tutupModalEditKaryawan();
        }, 1200);

    } catch (error) {
        console.error("Gagal mengedit karyawan:", error);

        tampilkanPesanEdit(
            "Tidak dapat terhubung ke server."
        );

    } finally {
        tombolSimpanEdit.textContent = "Simpan Perubahan";

        if (karyawanTargetEdit) {
            tombolSimpanEdit.disabled = false;
        }
    }
};


// ================================================================
// FITUR NONAKTIFKAN KARYAWAN MENGGUNAKAN MODAL
// ================================================================

const modalHapusKaryawan = $("modalHapusKaryawan");
const inputCariIdHapus = $("inputCariIdHapus");
const detailKaryawanHapus = $("detailKaryawanHapus");
const pesanHapusKaryawan = $("pesanHapusKaryawan");

const tombolCariHapus = $("cariKaryawanHapus");
const tombolKonfirmasiHapus = $("konfirmasiHapusKaryawan");

let targetKaryawanHapus = null;


// Menampilkan pesan.
function tampilkanPesanHapus(pesan, tipe = "error") {
    pesanHapusKaryawan.textContent = pesan;

    pesanHapusKaryawan.className =
        "rounded-xl px-4 py-3 text-sm font-semibold";

    if (tipe === "success") {
        pesanHapusKaryawan.classList.add(
            "border", "border-green-200",
            "bg-green-50", "text-green-700"
        );
    } else {
        pesanHapusKaryawan.classList.add(
            "border", "border-red-200",
            "bg-red-50", "text-red-700"
        );
    }
}


// Menyembunyikan pesan.
function sembunyikanPesanHapus() {
    pesanHapusKaryawan.textContent = "";
    pesanHapusKaryawan.className = "hidden";
}


// Reset modal.
function resetModalHapusKaryawan() {
    inputCariIdHapus.value = "";

    detailKaryawanHapus.classList.add("hidden");

    targetKaryawanHapus = null;

    tombolKonfirmasiHapus.disabled = true;
    tombolKonfirmasiHapus.textContent = "Nonaktifkan";

    tombolCariHapus.disabled = false;
    tombolCariHapus.textContent = "Cari";

    sembunyikanPesanHapus();
}


// Buka modal.
$("deleteEmployee").onclick = () => {
    resetModalHapusKaryawan();

    modalHapusKaryawan.classList.remove("hidden");
    modalHapusKaryawan.classList.add("flex");

    inputCariIdHapus.focus();
};


// Tutup modal.
function tutupModalHapusKaryawan() {
    modalHapusKaryawan.classList.add("hidden");
    modalHapusKaryawan.classList.remove("flex");

    resetModalHapusKaryawan();
}

$("tutupModalHapus").onclick = tutupModalHapusKaryawan;

$("batalHapusKaryawan").onclick = tutupModalHapusKaryawan;


// Klik area luar modal.
modalHapusKaryawan.addEventListener("click", (event) => {
    if (event.target === modalHapusKaryawan) {
        tutupModalHapusKaryawan();
    }
});


// ================================================================
// CARI KARYAWAN
// ================================================================

tombolCariHapus.onclick = () => {
    sembunyikanPesanHapus();

    const normalizedId = inputCariIdHapus.value.trim();

    if (!normalizedId) {
        tampilkanPesanHapus("Masukkan ID karyawan terlebih dahulu.");
        inputCariIdHapus.focus();
        return;
    }

    const semuaKaryawan = [];

    // Shift A, B, dan C.
    groups.forEach(g => {
        g.employees.forEach(e => {
            if (String(e[0]).trim() === normalizedId) {
                semuaKaryawan.push({
                    employee: e,
                    placement: `Shift ${employeeShift(e)}`
                });
            }
        });
    });

    // Nonshift Siang.
    nonShiftGroupsSiang.forEach(g => {
        g.employees.forEach(e => {
            if (String(e[0]).trim() === normalizedId) {
                semuaKaryawan.push({
                    employee: e,
                    placement: "Nonshift Siang"
                });
            }
        });
    });

    // Nonshift Malam.
    nonShiftGroupsMalam.forEach(g => {
        g.employees.forEach(e => {
            if (String(e[0]).trim() === normalizedId) {
                semuaKaryawan.push({
                    employee: e,
                    placement: "Nonshift Malam"
                });
            }
        });
    });

    if (semuaKaryawan.length === 0) {
        targetKaryawanHapus = null;
        tombolKonfirmasiHapus.disabled = true;

        tampilkanPesanHapus(
            "Karyawan tidak ditemukan di daftar aktif."
        );
        return;
    }

    if (semuaKaryawan.length > 1) {
        targetKaryawanHapus = null;
        tombolKonfirmasiHapus.disabled = true;

        tampilkanPesanHapus(
            "ID ditemukan lebih dari satu kali. Periksa data karyawan terlebih dahulu."
        );
        return;
    }

    const target = semuaKaryawan[0];
    const employee = target.employee;

    targetKaryawanHapus = {
        id: normalizedId,
        employee: employee
    };

    // Tampilkan detail karyawan.
    $("detailIdHapus").textContent = employee[0];
    $("detailNamaHapus").textContent = employee[1];
    $("detailJabatanHapus").textContent = employee[2];
    $("detailPenempatanHapus").textContent = target.placement;

    detailKaryawanHapus.classList.remove("hidden");

    tombolKonfirmasiHapus.disabled = false;

    tampilkanPesanHapus(
        "Karyawan ditemukan. Periksa data sebelum menonaktifkan.",
        "success"
    );
};

// ================================================================
// KONFIRMASI DAN NONAKTIFKAN KARYAWAN
// ================================================================

tombolKonfirmasiHapus.onclick = async () => {
    if (!targetKaryawanHapus) {
        tampilkanPesanHapus("Cari karyawan terlebih dahulu.");
        return;
    }

    const id = targetKaryawanHapus.id;

    try {
        tombolKonfirmasiHapus.disabled = true;
        tombolKonfirmasiHapus.textContent = "Memproses...";

        const response = await fetch(
            `/api/karyawan/${encodeURIComponent(id)}`,
            {
                method: "DELETE"
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            tampilkanPesanHapus(
                hasil.message || "Gagal menonaktifkan karyawan."
            );
            return;
        }

        // Muat ulang data karyawan aktif.
        await loadKaryawanFromDatabase();

        render();

        // Tampilkan hasil.
        detailKaryawanHapus.classList.add("hidden");

        targetKaryawanHapus = null;

        inputCariIdHapus.value = "";

        tampilkanPesanHapus(
            "Karyawan berhasil dinonaktifkan. Riwayat absensi tetap tersimpan.",
            "success"
        );

    } catch (error) {
        console.error("Gagal menonaktifkan karyawan:", error);

        tampilkanPesanHapus(
            "Tidak dapat terhubung ke server."
        );

    } finally {
        tombolKonfirmasiHapus.textContent = "Nonaktifkan";

        if (targetKaryawanHapus) {
            tombolKonfirmasiHapus.disabled = false;
        }
    }
};


// ================================================================
// FITUR ARSIP KARYAWAN DAN AKTIFKAN KEMBALI
// ================================================================

const modalArsipKaryawan = $("modalArsipKaryawan");
const daftarKaryawanArsip = $("daftarKaryawanArsip");
const detailArsipKaryawan = $("detailArsipKaryawan");
const pesanDetailArsip = $("pesanDetailArsip");
const pesanModalArsip = $("pesanModalArsip");

const daftarRiwayatArsip = $("daftarRiwayatArsip");
const tombolAktifkanArsip = $("aktifkanKaryawanArsip");

let dataKaryawanArsip = [];
let targetKaryawanArsip = null;


// ------------------------------------------------
// MENAMPILKAN PESAN
// ------------------------------------------------

function tampilkanPesanModalArsip(pesan, tipe = "error") {
    pesanModalArsip.textContent = pesan;

    pesanModalArsip.className =
        "mb-3 rounded-xl px-4 py-3 text-sm font-semibold";

    if (tipe === "success") {
        pesanModalArsip.classList.add(
            "border",
            "border-green-200",
            "bg-green-50",
            "text-green-700"
        );
    } else {
        pesanModalArsip.classList.add(
            "border",
            "border-red-200",
            "bg-red-50",
            "text-red-700"
        );
    }
}

function sembunyikanPesanModalArsip() {
    pesanModalArsip.textContent = "";
    pesanModalArsip.className = "hidden";
}


// ------------------------------------------------
// RESET DETAIL
// ------------------------------------------------

function resetDetailArsip() {
    targetKaryawanArsip = null;

    detailArsipKaryawan.classList.add("hidden");
    pesanDetailArsip.classList.remove("hidden");

    pesanDetailArsip.textContent =
        "Pilih karyawan dari daftar arsip untuk melihat detail dan riwayat absensinya.";

    daftarRiwayatArsip.replaceChildren();

    $("totalRiwayatArsip").textContent = "0 data";

    tombolAktifkanArsip.disabled = true;
    tombolAktifkanArsip.textContent = "Aktifkan Kembali";
}


// ------------------------------------------------
// MENAMPILKAN DAFTAR KARYAWAN ARSIP
// ------------------------------------------------

function renderDaftarKaryawanArsip() {
    daftarKaryawanArsip.replaceChildren();

    $("jumlahKaryawanArsip").textContent =
        `${dataKaryawanArsip.length} Karyawan`;

    if (dataKaryawanArsip.length === 0) {
        const pesan = document.createElement("p");

        pesan.className =
            "py-5 text-center text-sm text-slate-400";

        pesan.textContent = "Belum ada karyawan yang diarsipkan.";

        daftarKaryawanArsip.appendChild(pesan);
        return;
    }

    dataKaryawanArsip.forEach(karyawan => {
        const tombol = document.createElement("button");

        tombol.type = "button";

        tombol.className =
            "w-full rounded-xl border border-slate-200 bg-white p-3 text-left transition hover:border-amber-300 hover:bg-amber-50";

        const nama = document.createElement("div");
        nama.className = "text-sm font-bold text-slate-800";
        nama.textContent = karyawan.nama || "-";

        const informasi = document.createElement("div");
        informasi.className = "mt-1 text-xs text-slate-500";
        informasi.textContent =
            `ID: ${karyawan.id} | ${karyawan.jabatan || "-"}`;

        tombol.append(nama, informasi);

        tombol.addEventListener("click", () => {
            tampilkanDetailKaryawanArsip(karyawan);
        });

        daftarKaryawanArsip.appendChild(tombol);
    });
}


// ------------------------------------------------
// MEMBUKA MODAL DAN MENGAMBIL DATA ARSIP
// ------------------------------------------------

$("archiveEmployee").onclick = async () => {
    modalArsipKaryawan.classList.remove("hidden");
    modalArsipKaryawan.classList.add("flex");

    sembunyikanPesanModalArsip();
    resetDetailArsip();

    daftarKaryawanArsip.textContent = "Memuat data arsip...";

    try {
        const response = await fetch("/api/karyawan/arsip");
        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            throw new Error(
                hasil.message || "Gagal mengambil data karyawan arsip."
            );
        }

        dataKaryawanArsip = hasil.data || [];

        renderDaftarKaryawanArsip();

    } catch (error) {
        console.error("Gagal mengambil data arsip:", error);

        daftarKaryawanArsip.textContent =
            "Gagal memuat data arsip. Silakan coba kembali.";

        tampilkanPesanModalArsip(error.message);
    }
};


// ==========================================
// PINDAHKAN KARYAWAN
// ==========================================

const modalPindahkanKaryawan = $("modalPindahkanKaryawan");
const formPindahkanKaryawan = $("formPindahkanKaryawan");
const idPindahkanKaryawan = $("idPindahkanKaryawan");
const kelompokTujuanKaryawan = $("kelompokTujuanKaryawan");

const infoKaryawanPindahkan = $("infoKaryawanPindahkan");
const statusCariKaryawan = $("statusCariKaryawan");

let dataKaryawanPindahkan = null;
let timerCariKaryawan = null;

// ==========================================
// CARI DATA KARYAWAN BERDASARKAN ID
// ==========================================
async function cariKaryawanUntukDipindahkan() {
    const id = idPindahkanKaryawan.value.trim();

    dataKaryawanPindahkan = null;
    infoKaryawanPindahkan.classList.add("hidden");

    kelompokTujuanKaryawan.disabled = true;

    if (!id) {
        statusCariKaryawan.classList.add("hidden");
        return;
    }

    statusCariKaryawan.classList.remove("hidden");
    statusCariKaryawan.className =
        "text-xs font-semibold text-sky-600";
    statusCariKaryawan.textContent = "Mencari data karyawan...";

    try {
        const response = await fetch(
            `/api/karyawan/cari/${encodeURIComponent(id)}`
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            throw new Error(
                hasil.message || "Karyawan tidak ditemukan."
            );
        }

        dataKaryawanPindahkan = hasil.data;

        $("infoIdPindahkan").textContent = hasil.data.id;
        $("infoNamaPindahkan").textContent = hasil.data.nama;
        $("infoJabatanPindahkan").textContent = hasil.data.jabatan;
        $("infoKelompokPindahkan").textContent = hasil.data.kelompok;

        infoKaryawanPindahkan.classList.remove("hidden");

        statusCariKaryawan.className =
            "text-xs font-semibold text-emerald-600";
        statusCariKaryawan.textContent =
            "✓ Identitas karyawan berhasil ditemukan.";

        kelompokTujuanKaryawan.disabled = false;

        // Jangan izinkan kelompok yang sama dipilih.
        Array.from(kelompokTujuanKaryawan.options).forEach(option => {
            option.disabled =
                option.value === hasil.data.kelompok;
        });

    } catch (error) {
        dataKaryawanPindahkan = null;

        statusCariKaryawan.className =
            "text-xs font-semibold text-red-600";
        statusCariKaryawan.textContent =
            "✕ " + error.message;

        kelompokTujuanKaryawan.disabled = true;
    }
}

// Pencarian otomatis setelah ID berhenti diketik.
idPindahkanKaryawan.addEventListener("input", () => {
    clearTimeout(timerCariKaryawan);

    dataKaryawanPindahkan = null;
    infoKaryawanPindahkan.classList.add("hidden");
    kelompokTujuanKaryawan.disabled = true;

    timerCariKaryawan = setTimeout(() => {
        cariKaryawanUntukDipindahkan();
    }, 500);
});

function bukaModalPindahkanKaryawan() {
    formPindahkanKaryawan.reset();

    modalPindahkanKaryawan.classList.remove("hidden");
    modalPindahkanKaryawan.classList.add("flex");

    idPindahkanKaryawan.focus();
}

function tutupModalPindahkanKaryawan() {
    modalPindahkanKaryawan.classList.add("hidden");
    modalPindahkanKaryawan.classList.remove("flex");

    formPindahkanKaryawan.reset();
}

// Tombol buka modal
$("moveEmployee").addEventListener("click", bukaModalPindahkanKaryawan);

// Tombol tutup dan batal
$("tutupModalPindahkan").addEventListener(
    "click",
    tutupModalPindahkanKaryawan
);

$("batalPindahkanKaryawan").addEventListener(
    "click",
    tutupModalPindahkanKaryawan
);

// Proses pemindahan
formPindahkanKaryawan.addEventListener("submit", async event => {
    event.preventDefault();

    const button = formPindahkanKaryawan.querySelector(
        'button[type="submit"]'
    );

    const id = idPindahkanKaryawan.value.trim();
    const kelompok = kelompokTujuanKaryawan.value;

    if (
        !dataKaryawanPindahkan ||
        String(dataKaryawanPindahkan.id) !== id
    ) {
        alert("Silakan masukkan ID karyawan yang valid dan tunggu sampai data ditemukan.");
        return;
    }

    if (!kelompok) {
        alert("Silakan pilih kelompok tujuan.");
        return;
    }

    if (kelompok === dataKaryawanPindahkan.kelompok) {
        alert("Karyawan sudah berada di kelompok tersebut.");
        return;
    }

    if (!button) {
        console.error("Tombol submit pemindahan tidak ditemukan.");
        return;
    }

    try {
        button.disabled = true;
        button.textContent = "Memindahkan...";

        const response = await fetch(
            `/api/karyawan/${encodeURIComponent(id)}/pindahkan`,
            {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({ kelompok })
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            throw new Error(
                hasil.message || "Gagal memindahkan karyawan."
            );
        }

        alert(
            `Karyawan berhasil dipindahkan!\n\n` +
            `ID: ${hasil.data.id}\n` +
            `Nama: ${hasil.data.nama}\n` +
            `Kelompok baru: ${hasil.data.kelompok}\n\n` +
            `Riwayat absensi tetap tersimpan.`
        );

        tutupModalPindahkanKaryawan();

        await loadKaryawanFromDatabase();

    } catch (error) {
        console.error("GAGAL MEMINDAHKAN KARYAWAN:", error);
        alert("Gagal memindahkan karyawan: " + error.message);

    } finally {
        button.disabled = false;
        button.textContent = "🔄 Pindahkan";
    }
});

// ------------------------------------------------
// MENAMPILKAN DETAIL DAN RIWAYAT ABSENSI
// ------------------------------------------------

async function tampilkanDetailKaryawanArsip(karyawan) {
    targetKaryawanArsip = karyawan;

    sembunyikanPesanModalArsip();

    pesanDetailArsip.classList.add("hidden");
    detailArsipKaryawan.classList.remove("hidden");

    $("arsipDetailId").textContent = karyawan.id || "-";
    $("arsipDetailNama").textContent = karyawan.nama || "-";
    $("arsipDetailJabatan").textContent = karyawan.jabatan || "-";
    $("arsipDetailKelompok").textContent = karyawan.kelompok || "-";

    daftarRiwayatArsip.textContent = "Memuat riwayat absensi...";

    $("totalRiwayatArsip").textContent = "Memuat...";

    tombolAktifkanArsip.disabled = true;

    try {
        const response = await fetch(
            `/api/absensi/karyawan/${encodeURIComponent(karyawan.id)}`
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            throw new Error("Gagal mengambil riwayat absensi karyawan.");
        }

        // Pastikan pengguna masih memilih karyawan yang sama.
        if (
            !targetKaryawanArsip ||
            String(targetKaryawanArsip.id) !== String(karyawan.id)
        ) {
            return;
        }

        const riwayat = hasil.data || [];

        daftarRiwayatArsip.replaceChildren();

        $("totalRiwayatArsip").textContent =
            `${hasil.total ?? riwayat.length} data`;

        if (riwayat.length === 0) {
            const pesan = document.createElement("p");

            pesan.className =
                "py-4 text-center text-xs text-slate-400";

            pesan.textContent = "Belum ada riwayat absensi.";

            daftarRiwayatArsip.appendChild(pesan);
        } else {
            riwayat.forEach(item => {
                const baris = document.createElement("div");

                baris.className =
                    "flex items-center justify-between gap-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs";

                const tanggal = document.createElement("span");
                tanggal.className = "font-semibold text-slate-600";
                tanggal.textContent = item.tanggal || "-";

                const status = document.createElement("span");
                status.className =
                    "rounded-md bg-sky-50 px-2 py-1 font-bold text-sky-700";
                status.textContent = item.status || "-";

                baris.append(tanggal, status);

                daftarRiwayatArsip.appendChild(baris);
            });
        }

        tombolAktifkanArsip.disabled = false;

    } catch (error) {
        console.error("Gagal mengambil riwayat:", error);

        daftarRiwayatArsip.textContent =
            "Gagal mengambil riwayat absensi.";

        $("totalRiwayatArsip").textContent = "Gagal";

        tampilkanPesanModalArsip(error.message);
    }
}


// ------------------------------------------------
// AKTIFKAN KEMBALI KARYAWAN
// ------------------------------------------------

tombolAktifkanArsip.onclick = async () => {
    if (!targetKaryawanArsip) {
        tampilkanPesanModalArsip(
            "Pilih karyawan yang ingin diaktifkan kembali."
        );
        return;
    }

    const target = targetKaryawanArsip;

    try {
        tombolAktifkanArsip.disabled = true;
        tombolAktifkanArsip.textContent = "Memproses...";

        const response = await fetch(
            `/api/karyawan/${encodeURIComponent(target.id)}/aktif`,
            {
                method: "PUT"
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            throw new Error(
                hasil.message || "Gagal mengaktifkan karyawan."
            );
        }

        // Perbarui data karyawan aktif.
        await loadKaryawanFromDatabase();

        render();

        // Hapus karyawan dari daftar arsip yang sedang ditampilkan.
        dataKaryawanArsip = dataKaryawanArsip.filter(
            karyawan =>
                String(karyawan.id) !== String(target.id)
        );

        resetDetailArsip();
        renderDaftarKaryawanArsip();

        tampilkanPesanModalArsip(
            `Karyawan ${target.nama} berhasil diaktifkan kembali.`,
            "success"
        );

    } catch (error) {
        console.error("Gagal mengaktifkan karyawan:", error);

        tampilkanPesanModalArsip(error.message);

    } finally {
        tombolAktifkanArsip.textContent = "Aktifkan Kembali";

        if (targetKaryawanArsip) {
            tombolAktifkanArsip.disabled = false;
        }
    }
};


// ------------------------------------------------
// TUTUP MODAL
// ------------------------------------------------

function tutupModalArsipKaryawan() {
    modalArsipKaryawan.classList.add("hidden");
    modalArsipKaryawan.classList.remove("flex");

    resetDetailArsip();
    sembunyikanPesanModalArsip();
}

$("tutupModalArsip").onclick = tutupModalArsipKaryawan;
$("batalModalArsip").onclick = tutupModalArsipKaryawan;

modalArsipKaryawan.addEventListener("click", event => {
    if (event.target === modalArsipKaryawan) {
        tutupModalArsipKaryawan();
    }
});

// ================================================================
// EXPORT LAPORAN ABSENSI KE EXCEL
// Periode tanggal 16 sampai tanggal 15 bulan berikutnya
// ================================================================

function aturPeriodeExcelDefault() {
    const input = $("periodeExcel");

    if (!input) return;

    const sekarang = new Date();

    // Tanggal 16 ke atas berarti periode berakhir bulan depan.
    if (sekarang.getDate() >= 16) {
        sekarang.setMonth(sekarang.getMonth() + 1);
    }

    const tahun = sekarang.getFullYear();
    const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");

    input.value = `${tahun}-${bulan}`;
}

$("exportExcel").addEventListener("click", async () => {
    const tombol = $("exportExcel");
    const periode = $("periodeExcel").value;

    if (!periode) {
        alert("Silakan pilih periode laporan terlebih dahulu.");
        return;
    }

    try {
        tombol.disabled = true;
        tombol.textContent = "Memproses...";

        const response = await fetch(
            `/api/absensi/export-excel?periode=${encodeURIComponent(periode)}`
        );

        if (!response.ok) {
            let pesan = "Gagal mengekspor data absensi.";

            try {
                const hasil = await response.json();
                pesan = hasil.message || pesan;
            } catch (error) {
                // Gunakan pesan default jika respons bukan JSON.
            }

            throw new Error(pesan);
        }

        const file = await response.blob();

        const url = URL.createObjectURL(file);
        const link = document.createElement("a");

        link.href = url;
        link.download = `ABSENSI_CRUSHER_LIPE_${periode}.xlsx`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        URL.revokeObjectURL(url);

        alert("Data absensi berhasil diekspor ke Excel!");

    } catch (error) {
        console.error("Gagal export Excel:", error);
        alert(error.message || "Gagal mengunduh file Excel.");

    } finally {
        tombol.disabled = false;
        tombol.textContent = "Export Excel";
    }
});

// Atur periode awal saat website dibuka.
aturPeriodeExcelDefault();
$("exportPdf").onclick = () => {
    if (!window.jspdf?.jsPDF) {
        alert("Fitur export PDF tidak tersedia. Periksa koneksi internet lalu coba lagi.");
        return;
    }

    const dates = dateList();
    const doc = new window.jspdf.jsPDF({ orientation: "landscape", unit: "mm", format: "a4" });
    const title = "GABUNGAN SHIFT & NONSHIFT";
    const filename = `Absensi-GABUNGAN-${dateKey(dates[0])}`;

    doc.setFontSize(14);
    doc.text(`ABSENSI KARYAWAN - ${title}`, 14, 15);

    const head = [["NO", "ID", "NAMA", "JABATAN", "SHIFT", ...dates.map(d => d.toLocaleDateString("id-ID") + " - KETERANGAN")]];
    const body = [];
    let number = 0;

    visibleGroups().forEach(group => {
        body.push([{ content: `SHIFT ${currentShiftLetter()} · ${group.name}`, colSpan: 5 + dates.length, styles: { fontStyle: "bold", fillColor: [224, 242, 254] } }]);
        group.employees.forEach(employee => {
            const employeeIndex = groups[group.gi].employees.indexOf(employee);
            const employeeId = `${group.gi}-${employeeIndex}`;
            body.push([++number, employee[0], employee[1], employee[2], `SHIFT ${employeeShift(employee)}`, ...dates.map((date, dateIndex) => {
                const shift = defaultShift(dateIndex);
                return shift === "OFF" ? "OFF" : (attendance[remarkKey(employeeId, date)] || "");
            })]);
        });
    });

    const selectedPeriod = $("nonShiftPeriod").value === "MALAM"
        ? { periodLabel: "NONSHIFT MALAM", roster: nonShiftGroupsMalam }
        : { periodLabel: "NONSHIFT SIANG", roster: nonShiftGroupsSiang };
    const nonShiftRosters = [selectedPeriod];
    nonShiftRosters.forEach(({ periodLabel, roster }) => {
        roster.forEach(group => {
            body.push([{ content: `${periodLabel} · ${group.name}`, colSpan: 5 + dates.length, styles: { fontStyle: "bold", fillColor: [224, 242, 254] } }]);
            group.employees.forEach(employee => {
                const employeeKey = `NONSHIFT_${periodLabel}_${employee[0]}`;
                body.push([++number, employee[0], employee[1], employee[2], periodLabel, ...dates.map(date =>
                    attendance[`${employeeKey}|${dateKey(date)}|KETERANGAN`] || ""
                )]);
            });
        });
    });

    doc.autoTable({
        head,
        body,
        startY: 21,
        styles: { fontSize: 7, cellPadding: 1.5, overflow: "linebreak", valign: "middle" },
        headStyles: { fillColor: [15, 23, 42], textColor: [255, 255, 255] },
        alternateRowStyles: { fillColor: [248, 250, 252] },
        margin: { top: 18, right: 8, bottom: 12, left: 8 },
        tableWidth: "auto"
    });
    doc.save(`${filename}.pdf`);
};
$("exportPng").onclick = async () => {
    if (typeof window.html2canvas !== "function") {
        alert("Fitur export PNG tidak tersedia. Periksa koneksi internet lalu coba lagi.");
        return;
    }
    let exportContainer;
    try {
        const tableConfigs = [
            { id: "attendanceTable", title: `ABSENSI KARYAWAN · SHIFT ${currentShiftLetter()}` },
            { id: "nonShiftTable", title: $("nonShiftTitle")?.textContent || "ABSENSI KARYAWAN · NONSHIFT" }
        ];
        exportContainer = document.createElement("div");
        exportContainer.style.cssText = "position:fixed;top:0;left:0;z-index:2147483647;display:block;width:max-content;max-width:none;padding:24px;background:#fff;color:#0f172a;font-family:Arial,sans-serif;";

        tableConfigs.forEach(({ id, title }) => {
            const liveTable = $(id);
            if (!liveTable) throw new Error("Tabel absensi tidak ditemukan.");
            const section = document.createElement("section");
            section.style.cssText = "display:block;width:max-content;margin:0 0 28px;padding:0;background:#fff;";
            const heading = document.createElement("h2");
            heading.textContent = title;
            heading.style.cssText = "margin:0 0 12px;color:#0f172a;font-size:20px;font-weight:700;";
            const table = liveTable.cloneNode(true);
            table.removeAttribute("id");
            const tableWidth = Math.max(liveTable.scrollWidth, liveTable.offsetWidth);
            table.style.cssText += `;display:table;width:${tableWidth}px;min-width:0;max-width:none;table-layout:auto;`;

            const liveControls = Array.from(liveTable.querySelectorAll("input, select"));
            table.querySelectorAll("input, select").forEach((control, index) => {
                const liveControl = liveControls[index];
                const text = control.tagName === "SELECT"
                    ? (liveControl?.options[liveControl.selectedIndex]?.text || "Pilih")
                    : (liveControl?.value || control.value || "");
                const replacement = document.createElement("span");
                replacement.textContent = text;
                replacement.style.cssText = "display:block;min-width:70px;padding:5px 6px;color:#334155;background:#fff;font-size:11px;font-weight:700;text-align:center;white-space:normal;";
                control.replaceWith(replacement);
            });
            section.append(heading, table);
            exportContainer.appendChild(section);
        });
        document.body.appendChild(exportContainer);

        const exportWidth = Math.ceil(exportContainer.scrollWidth);
        const exportHeight = Math.ceil(exportContainer.scrollHeight);
        // Render at up to 2x while staying within practical browser canvas limits.
        const scale = Math.min(2, 16000 / Math.max(exportWidth, exportHeight), Math.sqrt(16000000 / (exportWidth * exportHeight)));
        const canvas = await window.html2canvas(exportContainer, {
            backgroundColor: "#ffffff",
            scale: Math.max(0.5, scale),
            useCORS: true,
            logging: false,
            scrollX: 0,
            scrollY: 0,
            width: exportWidth,
            height: exportHeight,
            windowWidth: Math.max(document.documentElement.clientWidth, exportWidth),
            windowHeight: Math.max(document.documentElement.clientHeight, exportHeight)
        });
        const blob = await new Promise(resolve => canvas.toBlob(resolve, "image/png"));
        if (!blob) throw new Error("PNG tidak dapat dibuat.");
        const link = document.createElement("a");
        const dates = dateList();
        link.download = `Absensi-Shift-${currentShiftLetter()}-Nonshift-${$("nonShiftPeriod").value}-${dateKey(dates[0])}.png`;
        link.href = URL.createObjectURL(blob);
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch (error) {
        alert("Gagal membuat gambar PNG. Silakan coba lagi.");
    } finally {
        exportContainer?.remove();
    }
};
$("export").onclick = () => {
    const dates = dateList();
    const rows = [["NO", "ID", "NAMA", "JABATAN", ...dates.map(d => d.toLocaleDateString("id-ID") + " - KETERANGAN")]];
    let i = 0;
    visibleGroups().forEach(g => {
        const gi = g.gi;
        g.employees.forEach(e => {
            const ei = groups[gi].employees.indexOf(e);
            i++;
            const empid = `${gi}-${ei}`;
            rows.push([i, e[0], e[1], e[2], ...dates.map((d, dateIndex) => {
                const shift = defaultShift(dateIndex);
                return shift === "OFF" ? "OFF" : (attendance[remarkKey(empid, d)] || "");
            })]);
        });
    });
    const csv = rows.map(r => r.map(v => '"' + String(v ?? "").replace(/"/g, '""') + '"').join(",")).join("\r\n");
    const blob = new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `Absensi-${currentShiftLetter()}-${dateKey(dates[0])}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 0);
};


// ================================================================
// RESET TAMPILAN ABSENSI
// ================================================================
function inisialisasiModalReset() {
    const tombolReset = $("reset");
    const modalReset = $("modalKonfirmasiReset");
    const tombolBatal = $("batalReset");
    const tombolLanjut = $("lanjutReset");

    // Pastikan semua elemen HTML ditemukan.
    if (!tombolReset || !modalReset || !tombolBatal || !tombolLanjut) {
        console.error("Elemen modal Reset tidak ditemukan!", {
            tombolReset,
            modalReset,
            tombolBatal,
            tombolLanjut
        });
        return;
    }

    // Buka modal.
    tombolReset.onclick = () => {
        modalReset.classList.remove("hidden");
        modalReset.classList.add("flex");
    };

    // Batalkan reset.
    tombolBatal.onclick = () => {
        modalReset.classList.add("hidden");
        modalReset.classList.remove("flex");
    };


    tombolLanjut.onclick = async () => {
        try {
            tombolLanjut.disabled = true;
            tombolLanjut.textContent = "Memproses...";

            // Kosongkan data kehadiran sementara.
            Object.keys(attendance).forEach(key => {
                delete attendance[key];
            });

            // Perbarui localStorage agar data sementara tidak muncul kembali.
            save();

            // Ambil ulang data absensi yang benar-benar tersimpan di SQLite.
            await loadAttendanceFromDatabase();

            // Perbarui tampilan.
            render();

            // Perbarui statistik kehadiran.
            updateStats();

            // Perbarui statistik keterangan.
            updateRemarkStats(dateList());

            // Perbarui daftar karyawan tidak hadir.
            renderAbsentEmployees(dateList());

            modalReset.classList.add("hidden");
            modalReset.classList.remove("flex");

        } catch (error) {
            console.error("Gagal melakukan reset:", error);
        } finally {
            tombolLanjut.disabled = false;
            tombolLanjut.textContent = "Sudah, Lanjutkan";
        }
    };

    // Tutup modal jika area luar diklik.
    modalReset.addEventListener("click", (event) => {
        if (event.target === modalReset) {
            modalReset.classList.add("hidden");
            modalReset.classList.remove("flex");
        }
    });
}

// ========================================
// LOGOUT ADMIN - MODERN CONFIRMATION
// ========================================
document.addEventListener("DOMContentLoaded", () => {
    const btnLogout = document.getElementById("btnLogout");

    if (!btnLogout) return;

    // Buat modal konfirmasi
    document.body.insertAdjacentHTML("beforeend", `
        <div id="logoutModal"
            class="fixed inset-0 z-[9999] hidden items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">

            <div class="w-full max-w-sm overflow-hidden rounded-3xl bg-white shadow-2xl">

                <div class="px-6 pt-7 text-center">

                    <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-red-50 text-red-600">
                        <i class="fa-solid fa-right-from-bracket text-2xl"></i>
                    </div>

                    <h2 class="text-xl font-black text-slate-800">
                        Konfirmasi Logout
                    </h2>

                    <p class="mt-2 text-sm leading-relaxed text-slate-500">
                        Apakah Anda yakin ingin keluar dari sistem
                        Absensi Karyawan CRUSHER LIPE?
                    </p>

                </div>

                <div class="flex gap-3 px-6 pb-6 pt-7">

                    <button type="button" id="batalLogout"
                        class="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-100">
                        Batal
                    </button>

                    <button type="button" id="konfirmasiLogout"
                        class="flex-1 rounded-xl bg-red-600 px-4 py-3 text-sm font-bold text-white shadow-lg shadow-red-200 transition hover:bg-red-700">
                        Ya, Logout
                    </button>

                </div>

            </div>
        </div>

        <div id="logoutToast"
            class="fixed right-5 top-5 z-[10000] hidden max-w-sm rounded-xl border border-red-200 bg-white px-5 py-4 shadow-xl">
            <p class="text-sm font-bold text-red-700" id="logoutToastMessage"></p>
        </div>
    `);

    const modal = document.getElementById("logoutModal");
    const batalLogout = document.getElementById("batalLogout");
    const konfirmasiLogout = document.getElementById("konfirmasiLogout");
    const toast = document.getElementById("logoutToast");
    const toastMessage = document.getElementById("logoutToastMessage");

    // Buka modal
    btnLogout.addEventListener("click", () => {
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    });

    // Tutup modal
    function tutupModal() {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
    }

    batalLogout.addEventListener("click", tutupModal);

    modal.addEventListener("click", (event) => {
        if (event.target === modal) {
            tutupModal();
        }
    });

    // Notifikasi error modern
    function tampilkanToast(pesan) {
        toastMessage.textContent = pesan;
        toast.classList.remove("hidden");

        setTimeout(() => {
            toast.classList.add("hidden");
        }, 3500);
    }

    // Proses logout
    konfirmasiLogout.addEventListener("click", async () => {
        konfirmasiLogout.disabled = true;
        konfirmasiLogout.textContent = "Memproses...";

        try {
            const response = await fetch("/api/auth/logout", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin"
            });

            const result = await response.json();

            if (!response.ok || !result.success) {
                throw new Error(result.message || "Logout gagal.");
            }

            window.location.replace("/login");

        } catch (error) {
            console.error("Logout error:", error);

            tutupModal();

            tampilkanToast(
                error.message || "Terjadi kesalahan saat logout."
            );

            konfirmasiLogout.disabled = false;
            konfirmasiLogout.textContent = "Ya, Logout";
        }
    });
});


// ========================================
// EMAIL PEMULIHAN ADMIN
// ========================================
document.addEventListener("DOMContentLoaded", () => {
    const btnRecoveryEmail = document.getElementById("btnRecoveryEmail");

    if (!btnRecoveryEmail) return;

    document.body.insertAdjacentHTML("beforeend", `
        <div id="recoveryEmailModal"
            class="fixed inset-0 z-[9999] hidden items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm">

            <div class="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl">

                <div class="border-b border-slate-100 px-6 py-6 text-center">
                    <div class="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                        <i class="fa-solid fa-envelope text-2xl"></i>
                    </div>

                    <h2 class="text-xl font-black text-slate-800">
                        Email Pemulihan Admin
                    </h2>

                    <p class="mt-2 text-sm text-slate-500">
                        Masukkan Gmail untuk menerima kode OTP ketika lupa password.
                    </p>
                </div>

                <form id="recoveryEmailForm" class="space-y-4 px-6 py-6">
                    <div>
                        <label for="recoveryEmailInput"
                            class="mb-2 block text-sm font-bold text-slate-700">
                            Alamat Gmail
                        </label>

                        <input type="email"
                            id="recoveryEmailInput"
                            value="syahdanadan24@gmail.com"
                            required
                            autocomplete="email"
                            class="w-full rounded-xl border border-slate-300 px-4 py-3 text-sm outline-none transition focus:border-emerald-500 focus:ring-2 focus:ring-emerald-100">
                    </div>

                    <p id="recoveryEmailMessage"
                        class="hidden rounded-xl px-4 py-3 text-sm font-medium"></p>

                    <div class="flex gap-3 pt-2">
                        <button type="button" id="batalRecoveryEmail"
                            class="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-bold text-slate-600 hover:bg-slate-100">
                            Batal
                        </button>

                        <button type="submit" id="simpanRecoveryEmail"
                            class="flex-1 rounded-xl bg-emerald-600 px-4 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-emerald-700">
                            Simpan Email
                        </button>
                    </div>
                </form>

            </div>
        </div>
    `);

    const modal = document.getElementById("recoveryEmailModal");
    const form = document.getElementById("recoveryEmailForm");
    const input = document.getElementById("recoveryEmailInput");
    const message = document.getElementById("recoveryEmailMessage");
    const btnSimpan = document.getElementById("simpanRecoveryEmail");

    btnRecoveryEmail.addEventListener("click", () => {
        modal.classList.remove("hidden");
        modal.classList.add("flex");
    });

    function tutupModal() {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
        message.classList.add("hidden");
    }

    document.getElementById("batalRecoveryEmail")
        .addEventListener("click", tutupModal);

    modal.addEventListener("click", event => {
        if (event.target === modal) tutupModal();
    });

    form.addEventListener("submit", async event => {
        event.preventDefault();

        btnSimpan.disabled = true;
        btnSimpan.textContent = "Menyimpan...";

        try {
            const response = await fetch("/api/auth/set-recovery-email", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                credentials: "same-origin",
                body: JSON.stringify({
                    email: input.value.trim()
                })
            });

            const result = await response.json();

            if (!response.ok) {
                throw new Error(result.message || "Gagal menyimpan email.");
            }

            message.textContent = result.message;
            message.className = "rounded-xl bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-700";

            setTimeout(tutupModal, 1500);

        } catch (error) {
            message.textContent = error.message;
            message.className = "rounded-xl bg-red-50 px-4 py-3 text-sm font-medium text-red-700";
        } finally {
            btnSimpan.disabled = false;
            btnSimpan.textContent = "Simpan Email";
        }
    });
});


// Jalankan setelah seluruh elemen HTML tersedia.
if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", inisialisasiModalReset);
} else {
    inisialisasiModalReset();
}
loadKaryawanFromDatabase();