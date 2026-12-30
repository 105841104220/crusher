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
    return attendance[remarkKey(employeeKey, date)]
        || attendance[key(employeeKey, date)]
        || attendance[remarkKey(String(employee[0]), date)]
        || attendance[key(String(employee[0]), date)]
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

        // Bersihkan data database pada rentang tanggal yang sedang ditampilkan
        // agar perubahan atau penghapusan di database ikut tercermin.
        const tanggalAktif = new Set(dates.map(dateKey));

        Object.keys(attendance).forEach(k => {
            const bagian = k.split("|");

            if (bagian.length === 3 && tanggalAktif.has(bagian[1])) {
                const employeeId = bagian[0];

                const ditemukan =
                    groups.some(g => g.employees.some(e => String(e[0]) === employeeId)) ||
                    nonShiftGroupsSiang.some(g => g.employees.some(e => String(e[0]) === employeeId)) ||
                    nonShiftGroupsMalam.some(g => g.employees.some(e => String(e[0]) === employeeId));

                if (ditemukan) delete attendance[k];
            }
        });

        // Cocokkan ID database dengan roster aktif.
        hasil.data.forEach(item => {
            const employeeId = String(item.employeeId);
            const tanggal = item.tanggal;
            const status = item.status;

            // SHIFT: tampilan lama memakai indeks group-employee.
            groups.forEach((group, gi) => {
                group.employees.forEach((employee, ei) => {
                    if (String(employee[0]) === employeeId) {
                        const employeeKey = `${gi}-${ei}`;
                        attendance[remarkKey(employeeKey, new Date(tanggal + "T12:00:00Z"))] = status;
                    }
                });
            });

            // NONSHIFT SIANG
            nonShiftGroupsSiang.forEach(group => {
                group.employees.forEach(employee => {
                    if (String(employee[0]) === employeeId) {
                        const employeeKey = `NONSHIFT_NONSHIFT SIANG_${employee[0]}`;
                        attendance[`${employeeKey}|${tanggal}|KETERANGAN`] = status;
                    }
                });
            });

            // NONSHIFT MALAM
            nonShiftGroupsMalam.forEach(group => {
                group.employees.forEach(employee => {
                    if (String(employee[0]) === employeeId) {
                        const employeeKey = `NONSHIFT_NONSHIFT MALAM_${employee[0]}`;
                        attendance[`${employeeKey}|${tanggal}|KETERANGAN`] = status;
                    }
                });
            });
        });

        save();
        console.log("ABSENSI BERHASIL DIMUAT DARI SQLITE:", hasil.total);

    } catch (error) {
        console.error("GAGAL MEMUAT ABSENSI SQLITE:", error);
    }
}
// ================================================================
// MENYIMPAN ABSENSI KE DATABASE SQLITE
// ================================================================
async function saveAttendanceToDatabase() {
    const button = $("saveAttendance");

    try {
        button.disabled = true;
        button.textContent = "⏳ MENYIMPAN...";

        const dates = dateList();
        const data = [];

        // Mengambil data Shift yang sedang ditampilkan.
        visibleGroups().forEach(group => {
            group.employees.forEach(employee => {
                const employeeIndex = groups[group.gi].employees.indexOf(employee);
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
        const periodLabel = isNight ? "NONSHIFT MALAM" : "NONSHIFT SIANG";
        const roster = isNight ? nonShiftGroupsMalam : nonShiftGroupsSiang;

        roster.forEach(group => {
            group.employees.forEach(employee => {
                const employeeKey = `NONSHIFT_${periodLabel}_${employee[0]}`;

                dates.forEach(date => {
                    const entryKey = `${employeeKey}|${dateKey(date)}|KETERANGAN`;

                    data.push({
                        employeeId: String(employee[0]),
                        tanggal: dateKey(date),
                        status: attendance[entryKey] || ""
                    });
                });
            });
        });

        const response = await fetch("/api/absensi/simpan", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ data })
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            throw new Error(hasil.message || "Gagal menyimpan absensi.");
        }

        alert(
            "ABSENSI BERHASIL DISIMPAN!\n\n" +
            `Data tersimpan/diperbarui: ${hasil.tersimpan}\n` +
            `Data kosong dihapus: ${hasil.dihapus}`
        );

        await loadAttendanceFromDatabase();
        render();

    } catch (error) {
        console.error("GAGAL SIMPAN ABSENSI:", error);
        alert("Gagal menyimpan absensi: " + error.message);

    } finally {
        button.disabled = false;
        button.textContent = "💾 Simpan Absensi";
    }
}

// Hubungkan fungsi dengan tombol HTML.
$("saveAttendance").addEventListener("click", saveAttendanceToDatabase);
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
    document.querySelectorAll("#nonShiftTbody .remark-select")
        .forEach(select => countRemark(select.value));

    $("hadirCount").textContent = counts.HADIR;
    $("terlambatCount").textContent = counts.TERLAMBAT;
    $("izinCount").textContent = counts.IZIN;
    $("sakitCount").textContent = counts.SAKIT;
    $("cutiCount").textContent = counts.CUTI;
    $("cutiTahunanCount").textContent = counts.CUTI_TAHUNAN;
    $("mangkirCount").textContent = counts.MANGKIR;
    $("setengahHariCount").textContent = counts.SETENGAH_HARI;
    $("liburCount").textContent = counts.LIBUR;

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
        if (normalized === "MASUK_SETENGAH_HARI") normalized = "SETENGAH_HARI";
        return normalized;
    };

    const addEntry = (employee, group, date, remark) => {
        const normalized = normalizeRemark(remark);
        if (normalized && normalized !== "HADIR") {
            entries.push({ employee, group, date, remark: normalized });
        }
    };

    // Gabungkan karyawan Shift yang sedang dipilih dengan periode Nonshift yang sedang dipilih.
    visibleGroups().forEach(group => {
        group.employees.forEach(employee => {
            const employeeIndex = groups[group.gi].employees.indexOf(employee);
            const employeeKey = `${group.gi}-${employeeIndex}`;
            dates.forEach(date => {
                const remark = shiftRemark(employeeKey, employee, date);
                addEntry(employee, group.name, date, remark);
            });
        });
    });

    const selectedNonShift = $("nonShiftPeriod")?.value === "MALAM"
        ? { label: "NONSHIFT MALAM", roster: nonShiftGroupsMalam }
        : { label: "NONSHIFT SIANG", roster: nonShiftGroupsSiang };
    selectedNonShift.roster.forEach(group => group.employees.forEach(employee => {
        const employeeKey = `NONSHIFT_${selectedNonShift.label}_${employee[0]}`;
        dates.forEach(date => {
            const dayKey = dateKey(date);
            const remark = attendance[`${employeeKey}|${dayKey}|KETERANGAN`]
                || attendance[`${employeeKey}|${dayKey}|SHIFT`]
                || attendance[`NONSHIFT_${selectedNonShift.label}_${employee[0]}|${dayKey}|KETERANGAN`]
                || "";
            addEntry(employee, group.name, date, remark);
        });
    }));

    $("absentEmployeeList").innerHTML = entries.length
        ? entries.map(({ employee, group, date, remark }, index) => `<tr class="hover:bg-rose-50/50"><td class="px-4 py-2.5">${index + 1}</td><td class="px-4 py-2.5">${esc(employee[0])}</td><td class="px-4 py-2.5 font-bold">${esc(employee[1])}</td><td class="px-4 py-2.5">${esc(group)}</td><td class="px-4 py-2.5 font-bold text-rose-700">${esc(remarkLabels[remark] || remark)}</td><td class="px-4 py-2.5">${date.toLocaleDateString("id-ID")}</td></tr>`).join("")
        : '<tr><td colspan="6" class="px-4 py-4 text-center text-sm text-slate-500">Tidak ada karyawan tidak hadir pada periode ini.</td></tr>';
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
                const k = remarkKey(empid, d);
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

$("addEmployee").onclick = async () => {
    // Pilih penempatan karyawan
    const placement = (
        prompt(
            "Tambahkan ke: Shift A, B, C, Nonshift Siang, atau Nonshift Malam? (A/B/C/SIANG/MALAM)",
            currentShiftLetter()
        ) || ""
    ).trim().toUpperCase();

    if (!["A", "B", "C", "SIANG", "MALAM"].includes(placement)) {
        alert("Pilihan tidak valid. Masukkan A, B, C, SIANG, atau MALAM.");
        return;
    }

    // Input data karyawan
    const name = prompt("Nama karyawan:");
    if (name === null || !name.trim()) return;

    const id = prompt("ID karyawan:");
    if (id === null || !id.trim()) return;

    const job = prompt("Jabatan:");
    if (job === null || !job.trim()) return;

    // Konversi penempatan ke kelompok database
    const kelompokMap = {
        A: "SHIFT A",
        B: "SHIFT B",
        C: "SHIFT C",
        SIANG: "NONSHIFT SIANG",
        MALAM: "NONSHIFT MALAM"
    };

    const dataKaryawan = {
        id: id.trim(),
        nama: name.trim(),
        jabatan: job.trim(),
        kelompok: kelompokMap[placement]
    };

    try {
        const response = await fetch("/api/karyawan", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(dataKaryawan)
        });

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            alert(hasil.message || "Gagal menambahkan karyawan.");
            return;
        }

        // Ambil ulang data terbaru dari SQLite
        await loadKaryawanFromDatabase();

        render();

        alert("Karyawan berhasil ditambahkan ke database SQLite!");

    } catch (error) {
        console.error("Gagal menambahkan karyawan:", error);
        alert("Tidak dapat terhubung ke server.");
    }
};

$("editEmployee").onclick = async () => {
    const id = prompt("Masukkan ID karyawan yang akan diedit:");
    if (id === null || !id.trim()) return;

    const normalizedId = id.trim();
    const matches = [];

    // Cari karyawan Shift A, B, dan C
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

    // Cari karyawan Nonshift Siang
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

    // Cari karyawan Nonshift Malam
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

    if (matches.length === 0) {
        alert("ID karyawan tidak ditemukan.");
        return;
    }

    if (matches.length > 1) {
        alert("ID ditemukan lebih dari satu kali. Periksa data karyawan terlebih dahulu.");
        return;
    }

    const target = matches[0];
    const employee = target.employee;

    // Input perubahan data
    const newName = prompt("Nama karyawan:", employee[1]);
    if (newName === null) return;

    const newJob = prompt("Jabatan:", employee[2]);
    if (newJob === null) return;

    const newPlacement = (
        prompt(
            "Penempatan (A/B/C/SIANG/MALAM):",
            target.placement
        ) || ""
    ).trim().toUpperCase();

    if (!["A", "B", "C", "SIANG", "MALAM"].includes(newPlacement)) {
        alert("Penempatan tidak valid.");
        return;
    }

    if (!newName.trim() || !newJob.trim()) {
        alert("Nama dan jabatan wajib diisi.");
        return;
    }

    // Konversi penempatan ke kelompok database
    const kelompokMap = {
        A: "SHIFT A",
        B: "SHIFT B",
        C: "SHIFT C",
        SIANG: "NONSHIFT SIANG",
        MALAM: "NONSHIFT MALAM"
    };

    const dataUpdate = {
        nama: newName.trim(),
        jabatan: newJob.trim(),
        kelompok: kelompokMap[newPlacement]
    };

    try {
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
            alert(hasil.message || "Gagal memperbarui data karyawan.");
            return;
        }

        // Muat ulang data dari SQLite
        await loadKaryawanFromDatabase();

        render();

        alert("Data karyawan berhasil diperbarui!");

    } catch (error) {
        console.error("Gagal mengedit karyawan:", error);
        alert("Tidak dapat terhubung ke server.");
    }
};

$("deleteEmployee").onclick = async () => {
    const id = prompt("Masukkan ID karyawan yang akan dinonaktifkan:");
    if (id === null || !id.trim()) return;

    const normalizedId = id.trim();

    // Cari karyawan berdasarkan ID di seluruh kelompok.
    const semuaKaryawan = [];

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
        alert("Karyawan tidak ditemukan di daftar aktif.");
        return;
    }

    if (semuaKaryawan.length > 1) {
        alert("ID ditemukan lebih dari satu kali. Periksa data karyawan terlebih dahulu.");
        return;
    }

    const target = semuaKaryawan[0];
    const employee = target.employee;

    const konfirmasi = confirm(
        `Nonaktifkan karyawan berikut?\n\n` +
        `ID: ${employee[0]}\n` +
        `Nama: ${employee[1]}\n` +
        `Jabatan: ${employee[2]}\n` +
        `Penempatan: ${target.placement}\n\n` +
        `Riwayat absensi, jadwal, dan cuti akan tetap tersimpan.`
    );

    if (!konfirmasi) return;

    try {
        const response = await fetch(
            `/api/karyawan/${encodeURIComponent(normalizedId)}`,
            {
                method: "DELETE"
            }
        );

        const hasil = await response.json();

        if (!response.ok || !hasil.success) {
            alert(hasil.message || "Gagal menonaktifkan karyawan.");
            return;
        }

        // Ambil kembali daftar karyawan aktif dari database.
        await loadKaryawanFromDatabase();

        render();

        alert("Karyawan berhasil dinonaktifkan. Riwayat absensi tetap tersimpan.");

    } catch (error) {
        console.error("Gagal menonaktifkan karyawan:", error);
        alert("Tidak dapat terhubung ke server.");
    }
};


$("archiveEmployee").onclick = async () => {
    try {
        // 1. Ambil daftar karyawan yang sudah diarsipkan.
        const responseArsip = await fetch("/api/karyawan/arsip");
        const hasilArsip = await responseArsip.json();

        if (!responseArsip.ok || !hasilArsip.success) {
            alert(hasilArsip.message || "Gagal mengambil data karyawan arsip.");
            return;
        }

        const daftarArsip = hasilArsip.data || [];

        if (daftarArsip.length === 0) {
            alert("Belum ada karyawan yang diarsipkan.");
            return;
        }

        // 2. Tampilkan daftar karyawan arsip.
        const daftarTampil = daftarArsip.map(karyawan =>
            `ID: ${karyawan.id} | Nama: ${karyawan.nama} | Jabatan: ${karyawan.jabatan}`
        ).join("\n");

        alert(
            "DAFTAR KARYAWAN ARSIP\n\n" +
            daftarTampil
        );

        // 3. Minta ID karyawan yang ingin diaktifkan kembali.
        const id = prompt("Masukkan ID karyawan yang ingin diaktifkan kembali:");

        if (id === null || id.trim() === "") {
            return;
        }

        // 4. Cari karyawan berdasarkan ID.
        const target = daftarArsip.find(
            karyawan =>
                String(karyawan.id).trim().toLowerCase() ===
                id.trim().toLowerCase()
        );

        if (!target) {
            alert("Karyawan dengan ID tersebut tidak ditemukan dalam arsip.");
            return;
        }

        // 5. Ambil riwayat absensi karyawan.
        const responseRiwayat = await fetch(
            `/api/absensi/karyawan/${encodeURIComponent(target.id)}`
        );

        const hasilRiwayat = await responseRiwayat.json();

        if (!responseRiwayat.ok || !hasilRiwayat.success) {
            alert("Gagal mengambil riwayat absensi karyawan.");
            return;
        }

        const daftarRiwayat = hasilRiwayat.data.length
            ? hasilRiwayat.data.map(item =>
                `${item.tanggal} : ${item.status}`
            ).join("\n")
            : "Belum ada riwayat absensi.";

        // 6. Tampilkan riwayat absensi.
        alert(
            `RIWAYAT ABSENSI KARYAWAN\n\n` +
            `ID: ${target.id}\n` +
            `Nama: ${target.nama}\n` +
            `Jabatan: ${target.jabatan}\n\n` +
            `TOTAL RIWAYAT: ${hasilRiwayat.total}\n\n` +
            daftarRiwayat
        );

        // 7. Konfirmasi pengaktifan kembali.
        if (!confirm(
            `Apakah karyawan ini ingin diaktifkan kembali?\n\n` +
            `ID: ${target.id}\n` +
            `Nama: ${target.nama}`
        )) {
            return;
        }

        // 8. Aktifkan kembali karyawan.
        const responseAktif = await fetch(
            `/api/karyawan/${encodeURIComponent(target.id)}/aktif`,
            { method: "PUT" }
        );

        const hasilAktif = await responseAktif.json();

        if (!responseAktif.ok || !hasilAktif.success) {
            alert(hasilAktif.message || "Gagal mengaktifkan karyawan.");
            return;
        }

        // 9. Muat ulang data karyawan dan tampilan.
        await loadKaryawanFromDatabase();

        alert("Karyawan berhasil diaktifkan kembali!");

    } catch (error) {
        console.error("Gagal memproses arsip:", error);
        alert("Tidak dapat terhubung ke server.");
    }
};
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
loadKaryawanFromDatabase();