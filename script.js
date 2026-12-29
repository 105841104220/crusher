// ================================================================
// SCRIPT UTAMA ABSENSI — sumber data karyawan disimpan per kelompok shift.
// Semua variabel dan fungsi di bagian ini menggunakan bahasa Indonesia
// pada komentar agar alur pengolahan data lebih mudah dipahami.
// ================================================================

// DATA AWAL SHIFT A
// Menyimpan daftar karyawan beserta ID dan jabatan untuk Shift A.
const initialGroupsA = [
    {
        name: "Wakil Foreman General Worker", employees: [
            ["8230315016", "Julkifli Ratumasa", "Wakil Foreman General Worker"]
        ]
    },
    {
        name: "Operator DT 10 Bola", employees: [
            ["8221029055", "Jacky Christan Mamahani", "Operator DT 10 Bola 后八轮 司机"]
        ]
    },
    {
        name: "Operator loader 铲车司机", employees: [
            ["8230828020", "La Ode Gito", "Operator loader 铲车司机"],
            ["8241111108", "Renaldo  Josep Paron", "Operator loader 铲车司机"],
            ["8240227009", "La Ode Nurdan", "Operator loader 铲车司机"],
            ["8241116015", "Popi Sutrisno", "Operator loader 铲车司机"],
            ["8230428060", "Chardavan Ngetje", "Operator loader 铲车司机"],
            ["8220220021", "Kamarudin", "Operator loader 铲车司机"]
        ]
    },
    {
        name: "Operator Forklift 叉车司机", employees: [
            ["8221202009", "Hani Makawimbang", "Operator Forklift 叉车司机"],
        ]
    },
    {
        name: "Welder 焊工", employees: [
            ["8250728070", "Willy Gideon Leleury", "Welder 焊工"],
            ["8250809113", "Aldi Arianto Pianaung", "Welder 焊工"],
            ["8250809117", "Yogi Bunahiri", "Welder 焊工"],
            ["8251127044", "Galang Riski Soulisa", "Welder 焊工"],
            ["8221116024", "Mursal Yusup", "Welder 焊工"],
            ["8250721049", "Muh. Irvan Arfandy H", "Welder 焊工"],
            ["8241119163", "Nasrul Aris", "Welder 焊工"]
        ]
    },
    {
        name: "General Worker 普工", employees: [
            ["8250726058", "Bil Husni Ahmad Djokja", "General Worker 普工"],
            ["8251006065", "Gifari Selang", "General Worker 普工"],
            ["8260107020", "Sahrul", "General Worker 普工"],
            ["8260107017", "Muhidin", "General Worker 普工"],
            ["8250714073", "Sabarudin", "General Worker 普工"],
            ["8240705179", "Aron Stepen Meutte", "General Worker 普工"],
            ["8260914053", "Handri Saomole", "General Worker 普工"],
            ["8250729043", "Kiong Jefitro Tjuana", "General Worker 普工"],
        ]
    }
];

// DATA SHIFT B
const initialGroupsB = [
    {
        name: "Wakil Foreman General Worker", employees: [
            ["8210715001", "Bahtiar Umasangaji", "Wakil Foreman General Worker"]
        ]
    },
    {
        name: "Operator DT 10 Bola", employees: [
            ["8210702015", "Gugus Awal Yulisyanto", "Operator DT 10 Bola 后八轮 司机"]
        ]
    },
    {
        name: "Operator loader 铲车司机", employees: [
            ["8230828013", "Victor Marios Kailem", "Operator loader 铲车司机"],
            // ["8250711084", "Muh Alam Adnan", "Operator loader 铲车司机"],
            ["8240922067", "Dolfi Labudo", "Operator loader 铲车司机"],
            ["8221202011", "Richy Aldinal Karaeng", "Operator loader 铲车司机"],
            ["8251017104", "Sendi Uwen", "Operator loader 铲车司机"],
            ["8250711082", "Aswan", "Operator loader 铲车司机"],
            ["8241111097", "Efrein Selong", "Operator loader 铲车司机"]
        ]
    },
    {
        name: "Operator Forklift 叉车司机", employees: [
            ["8210709008", "Andriawan Diga", "Operator Forklift 叉车司机"]
        ]
    },
    {
        name: "Welder 焊工", employees: [
            ["8230511025", "Christian Teng", "Welder 焊工"],
            ["8250729041", "Andri Rahmat Moha", "Welder 焊工"],
            ["8250728069", "Rizky Wahyu Ramadhan", "Welder 焊工"],
            ["8250728068", "Nobertus Ricard Patty", "Welder 焊工"],
            ["8250721052", "Rahmat Maulana", "Welder 焊工"],
            ["8241106133", "M. Malik Maulana", "Welder 焊工"]
        ]
    },
    {
        name: "General Worker 普工", employees: [
            ["8240706050", "Idris huath", "General Worker 普工"],
            ["8250721042", "Junior Rivaldo Yunga", "General Worker 普工"],
            ["8250726057", "Aji Anasir Kurnia Wahyudi", "General Worker 普工"],
            ["8230701103", "Rizki Musa", "General Worker 普工"],
            ["8250327026", "Ruhut Adario Sudianto Pasaribu", "General Worker 普工"],
            ["8260108087", "Ahmad Rusli", "General Worker 普工"],
            ["8260108089", "Muhamad Edwin Din", "General Worker 普工"],
            ["8260915070", "Ramdun", "General Worker 普工"]
        ]
    }
];

// DATA SHIFT C
const initialGroupsC = [
    /*
    { name: "Wakil Foreman General Worker", employees: [
        ["8210715001", "Bahtiar Umasangaji", "Wakil Foreman General Worker"]
    ] },
     */
    {
        name: "Operator DT 10 Bola", employees: [
            ["8230726031", "Rizal K. Akuba", "Operator DT 10 Bola 后八轮 司机"]
        ]
    },
    {
        name: "Operator loader 铲车司机", employees: [
            ["8250711083", "Kadir Yehelissa", "Operator loader 铲车司机"],
            ["8230705032", "Abdul Haer Wali", "Operator loader 铲车司机"],
            ["8230522003", "Ade Hasim", "Operator loader 铲车司机"],
            ["8230723043", "Suyanto Ubwarin", "Operator loader 铲车司机"],
            ["8240609020", "Yuyun Naipon", "Operator loader 铲车司机"],
            ["8230115011", "Muthalib Umasugi", "Operator loader 铲车司机"],
            ["8230115018", "La Hadiana", "Operator loader 铲车司机"]
        ]
    },
    {
        name: "Operator Forklift 叉车司机", employees: [
            ["8230420027", "Azwan", "Operator Forklift 叉车司机"]
        ]
    },
    {
        name: "Welder 焊工", employees: [
            ["8250721045", "Farhan", "Welder 焊工"],
            ["8250809116", "Raisya Aswad", "Welder 焊工"],
            ["8251127045", "Isra", "Welder 焊工"],
            ["8240228077", "Fajrin Dwi", "Welder 焊工"],
            ["8260317018", "Fajri Ramadhan Abdul Kadir Bangi", "Welder 焊工"],
            ["8250322008", "Jufar", "Welder 焊工"],
            ["8251103085", "Muh. Zubair", "Welder 焊工"],
            ["8250728071", "Yoel Gaspar Latupeirissa", "Welder 焊工"]
        ]
    },
    {
        name: "General Worker 普工", employees: [
            ["8250726060", "La Daswan", "General Worker 普工"],
            ["8250726062", "Sukemi Said", "General Worker 普工"],
            ["8240706051", "Kamarudin", "General Worker 普工"],
            ["8241021030", "Chairil Farhan Bakri", "General Worker 普工"],
            ["8240708154", "Rahmat Bunelo", "General Worker 普工"],
            ["8231007078", "Fauzi Makatita", "General Worker 普工"],
            ["8260915062", "Ajrin Lumbessy", "General Worker 普工"],
            ["8260915063", "Alfikar Yanto", "General Worker 普工"]
        ]
    }
];

// DATA NONSHIFT SIANG
const initialGroupsNonShiftSiang = [
    {
        name: "Translator 翻译", employees: [
            ["6240530016", "Sudiman", "Translator 翻译"]
        ]
    },
    {
        name: "Wakil Foreman Welder", employees: [
            ["8230108027", "La Sadula", "Wakil Foreman Welder"]
        ]
    },
    {
        name: "Foreman Operator Mixer Truck", employees: [
            ["8190221001", "Barto Gorahe", "Foreman Operator Mixer Truck"],
            ["8220114037", "Heskiel Adinus", "Wakil Foreman Operator Mixer Truck"]
        ]
    },
    {
        name: "Operator DT 10 Bola", employees: [
            ["8220124042", "Doddy Novianto Watung", "Operator DT 10 Bola 后八轮 司机"]
        ]
    },
    {
        name: "Operator loader 铲车司机", employees: [
            ["8250711084", "Muh Alam Adnan", "Operator loader 铲车司机"],
            ["8230416015", "Riwancen Carolus Simbolon", "Operator loader 铲车司机"]
        ]
    },
    {
        name: "Operator Excavator", employees: [
            ["8230612008", "Muhlar", "Operator Excavator"],
            ["8231029042", "Nur Rahmad", "Operator Excavator"]
        ]
    },
    {
        name: "Welder 焊工", employees: [
            ["8250809114", "Edi Tomia", "Welder 焊工"],
            ["8250721051", "Mursil Ali", "Welder 焊工"],
            ["8241126098", "Mohammad Senol", "Welder 焊工"]
        ]
    },
    {
        name: "General Worker 普工", employees: [
            ["8251006068", "M. Syahdan", "General Worker 普工"]
        ]
    },
    {
        name: "Junior Safety Industri", employees: [
            ["8231001019", "Haryono Sangaji", "Junior Safety Industri"]
        ]
    }
];

// DATA NONSHIFT MALAM
const initialGroupsNonShiftMalam = [
    {
        name: "Wakil Foreman Translator 翻译副班长", employees: [
            ["6230701022", "Ngui Se Khim", "Wakil Foreman Translator 翻译副班长"]
        ]
    },
    /*
    { name: "Foreman Operator Mixer Truck", employees: [
        ["8190221001", "Barto Gorahe", "Foreman Operator Mixer Truck"],
        ["8220114037", "Heskiel Adinus", "Wakil Foreman Operator Mixer Truck"]
    ] },
     */
    {
        name: "Operator loader 铲车司机", employees: [
            ["8230828020", "La Ode Gito", "Operator loader 铲车司机"]
        ]
    },
    {
        name: "Junior Safety Industri", employees: [
            ["8240301002", "Rafdinal Kakiyay", "Junior Safety Industri"]
        ]
    }
];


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

// Gabungkan roster terbaru Shift A, B, dan C, dengan penanda shift pada setiap karyawan.
const initialGroups = initialGroupsA.map(group => ({
    name: group.name,
    employees: group.employees.map(employee => [...employee, "A"])
}));
initialGroupsB.forEach(group => {
    let target = initialGroups.find(existing => existing.name === group.name);
    if (!target) {
        target = { name: group.name, employees: [] };
        initialGroups.push(target);
    }
    target.employees.push(...group.employees.map(employee => [...employee, "B"]));
});
initialGroupsC.forEach(group => {
    let target = initialGroups.find(existing => existing.name === group.name);
    if (!target) {
        target = { name: group.name, employees: [] };
        initialGroups.push(target);
    }
    target.employees.push(...group.employees.map(employee => [...employee, "C"]));
});
const initialShiftById = new Map(
    initialGroups.flatMap(group => group.employees.map(employee => [String(employee[0]), employee[3]]))
);

function loadJSON(storageKey, fallback) {
    try { return JSON.parse(localStorage.getItem(storageKey)) || fallback; }
    catch (_) { return fallback; }
}
let nonShiftGroupsSiang = loadJSON("absensi-nonshift-siang-v1", initialGroupsNonShiftSiang);
let nonShiftGroupsMalam = loadJSON("absensi-nonshift-malam-v1", initialGroupsNonShiftMalam);
let storedGroups = loadJSON("absensi-roster-v1", null);
let attendance = loadJSON("absensi-data-v1", {});

// Gabungkan roster lama dengan roster awal agar karyawan Shift B (dan C) yang belum
// pernah tersimpan di localStorage tetap tampil setelah berpindah shift.
function mergeRoster(stored) {
    const storedEmployees = new Map();
    if (Array.isArray(stored)) {
        stored.forEach(group => {
            if (!group || !Array.isArray(group.employees)) return;
            group.employees.forEach(employee => {
                if (employee) storedEmployees.set(String(employee[0]), employee);
            });
        });
    }

    const merged = initialGroups.map(group => ({
        name: group.name,
        employees: group.employees.map(initialEmployee => {
            const id = String(initialEmployee[0]);
            const saved = storedEmployees.get(id);
            if (!saved) return [...initialEmployee];

            const savedShift = String(saved[3] || "").trim().toUpperCase();
            const shift = ["A", "B", "C"].includes(savedShift)
                ? savedShift
                : (initialShiftById.get(id) || "A");
            return [saved[0] ?? initialEmployee[0], saved[1] ?? initialEmployee[1], saved[2] ?? initialEmployee[2], shift];
        })
    }));

    if (Array.isArray(stored)) {
        stored.forEach(group => {
            if (!group || !Array.isArray(group.employees)) return;
            group.employees.forEach(employee => {
                if (!employee || initialShiftById.has(String(employee[0]))) return;
                let target = merged.find(item => item.name.toLowerCase() === String(group.name || "").toLowerCase());
                if (!target) {
                    target = { name: group.name || "Karyawan Baru", employees: [] };
                    merged.push(target);
                }
                const shift = ["A", "B", "C"].includes(String(employee[3] || "").trim().toUpperCase())
                    ? String(employee[3]).trim().toUpperCase()
                    : "A";
                target.employees.push([employee[0], employee[1], employee[2] || "—", shift]);
            });
        });
    }
    return merged;
}

let groups = Array.isArray(storedGroups) ? mergeRoster(storedGroups) : initialGroups;
if (!attendance || typeof attendance !== "object" || Array.isArray(attendance)) attendance = {};
const $ = id => document.getElementById(id);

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
$("addEmployee").onclick = () => {
    const placement = (prompt("Tambahkan ke: Shift A, B, C, Nonshift Siang, atau Nonshift Malam? (A/B/C/SIANG/MALAM)", currentShiftLetter()) || "").trim().toUpperCase();
    if (!["A", "B", "C", "SIANG", "MALAM"].includes(placement)) {
        alert("Pilihan tidak valid. Masukkan A, B, C, SIANG, atau MALAM.");
        return;
    }
    const name = prompt("Nama karyawan:");
    if (!name) return;
    const id = prompt("ID karyawan:") || "";
    const job = prompt("Jabatan:") || "—";
    const groupName = prompt("Nama kelompok (contoh: HD):") || "Karyawan Baru";

    if (placement === "SIANG" || placement === "MALAM") {
        const roster = placement === "SIANG" ? nonShiftGroupsSiang : nonShiftGroupsMalam;
        let group = roster.find(item => item.name.toLowerCase() === groupName.toLowerCase());
        if (!group) {
            group = { name: groupName, employees: [] };
            roster.push(group);
        }
        group.employees.push([id, name, job]);
    } else {
        let group = groups.find(item => item.name.toLowerCase() === groupName.toLowerCase());
        if (!group) {
            group = { name: groupName, employees: [] };
            groups.push(group);
        }
        group.employees.push([id, name, job, placement]);
    }
    save();
    render();
};
$("editEmployee").onclick = () => {
    const id = prompt("Masukkan ID karyawan yang akan diedit:");
    if (id === null || !id.trim()) return;

    const matches = [];
    groups.forEach((g, gi) => g.employees.forEach((e, ei) => {
        if (String(e[0]).trim() === id.trim()) matches.push({ gi, ei, employee: e, group: g });
    }));
    if (!matches.length) { alert("ID karyawan tidak ditemukan."); return; }
    if (matches.length > 1) { alert("ID digunakan oleh lebih dari satu karyawan. Pastikan ID unik sebelum mengedit."); return; }

    const target = matches[0];
    const newName = prompt("Nama karyawan:", target.employee[1]);
    if (newName === null) return;
    const newId = prompt("ID karyawan:", target.employee[0]);
    if (newId === null) return;
    const newJob = prompt("Jabatan:", target.employee[2]);
    if (newJob === null) return;
    let newShift = (prompt("Shift karyawan (A, B, atau C):", employeeShift(target.employee)) || "A").toUpperCase().trim();
    if (!["A", "B", "C"].includes(newShift)) newShift = "A";
    const newGroupName = prompt("Nama kelompok:", target.group.name);
    if (newGroupName === null) return;

    if (!newName.trim()) { alert("Nama karyawan tidak boleh kosong."); return; }
    if (!newId.trim()) { alert("ID karyawan tidak boleh kosong."); return; }

    target.employee[0] = newId.trim();
    target.employee[1] = newName.trim();
    target.employee[2] = newJob.trim() || "—";
    target.employee[3] = newShift;

    const oldGroupName = target.group.name;
    const newGroupNameTrimmed = newGroupName.trim() || oldGroupName;
    if (newGroupNameTrimmed !== oldGroupName) {
        let targetGroup = groups.find(g => g.name.toLower?.() === newGroupNameTrimmed.toLower?.());
        if (!targetGroup) {
            targetGroup = { name: newGroupNameTrimmed, employees: [] };
            groups.push(targetGroup);
        }
        targetGroup.employees.push(target.employee);
        target.group.employees.splice(target.ei, 1);
        if (target.group.employees.length === 0) {
            groups.splice(target.gi, 1);
        }
    }

    save();
    render();
};
$("deleteEmployee").onclick = () => {
    const id = prompt("Masukkan ID karyawan yang akan dihapus:");
    if (id === null || !id.trim()) return;
    const normalizedId = id.trim();
    const matches = [];

    // Cari karyawan di roster Shift A/B/C.
    groups.forEach((g, gi) => g.employees.forEach((e, ei) => {
        if (String(e[0]).trim() === normalizedId) {
            matches.push({
                type: "SHIFT",
                gi,
                ei,
                label: `Shift ${employeeShift(e)} · ${e[1]} · Kelompok ${g.name}`
            });
        }
    }));

    // Cari karyawan di roster Nonshift Siang dan Malam.
    nonShiftGroupsSiang.forEach((g, gi) => g.employees.forEach((e, ei) => {
        if (String(e[0]).trim() === normalizedId) {
            matches.push({
                type: "NONSHIFT_SIANG",
                gi,
                ei,
                label: `Nonshift Siang · ${e[1]} · Kelompok ${g.name}`
            });
        }
    }));
    nonShiftGroupsMalam.forEach((g, gi) => g.employees.forEach((e, ei) => {
        if (String(e[0]).trim() === normalizedId) {
            matches.push({
                type: "NONSHIFT_MALAM",
                gi,
                ei,
                label: `Nonshift Malam · ${e[1]} · Kelompok ${g.name}`
            });
        }
    }));

    if (!matches.length) { alert("ID karyawan tidak ditemukan."); return; }

    let target = matches[0];
    if (matches.length > 1) {
        const options = matches
            .map((match, index) => `${index + 1}. ${match.label}`)
            .join("\n");
        const choice = prompt(
            `ID ${normalizedId} digunakan di beberapa lokasi.\nPilih karyawan yang akan dihapus:\n${options}\n\nMasukkan nomor pilihan:`
        );
        if (choice === null) return;
        const choiceIndex = Number(choice.trim()) - 1;
        if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= matches.length) {
            alert("Pilihan lokasi tidak valid.");
            return;
        }
        target = matches[choiceIndex];
    }

    if (!confirm(`Hapus karyawan ${target.label} dengan ID ${normalizedId} beserta catatan absensinya?`)) return;

    if (target.type === "NONSHIFT_SIANG" || target.type === "NONSHIFT_MALAM") {
        const isNight = target.type === "NONSHIFT_MALAM";
        const roster = isNight ? nonShiftGroupsMalam : nonShiftGroupsSiang;
        const periodLabel = isNight ? "NONSHIFT MALAM" : "NONSHIFT SIANG";

        roster[target.gi].employees.splice(target.ei, 1);
        if (roster[target.gi].employees.length === 0) roster.splice(target.gi, 1);

        const employeeKeyPrefix = `NONSHIFT_${periodLabel}_${normalizedId}|`;
        Object.keys(attendance).forEach(entryKey => {
            if (entryKey.startsWith(employeeKeyPrefix)) delete attendance[entryKey];
        });
    } else {
        const targetGroup = target.gi;
        const targetEmployee = target.ei;
        const oldAttendance = attendance;
        const nextGroups = [];
        const indexMap = {};
        let nextGroupIndex = 0;

        groups.forEach((g, gi) => {
            const removedFromGroup = gi === targetGroup;
            const remaining = g.employees.length - (removedFromGroup ? 1 : 0);
            if (remaining > 0) {
                g.employees.forEach((employee, ei) => {
                    if (removedFromGroup && ei === targetEmployee) return;
                    const nextEmployeeIndex = ei - (removedFromGroup && ei > targetEmployee ? 1 : 0);
                    indexMap[`${gi}-${ei}`] = `${nextGroupIndex}-${nextEmployeeIndex}`;
                });
                nextGroups.push({ ...g, employees: g.employees.filter((_, ei) => !(removedFromGroup && ei === targetEmployee)) });
                nextGroupIndex++;
            }
        });
        groups = nextGroups;
        attendance = {};
        Object.entries(oldAttendance).forEach(([entryKey, value]) => {
            const separator = entryKey.indexOf("|");
            if (separator < 0) return;
            const newEmployeeId = indexMap[entryKey.slice(0, separator)];
            if (newEmployeeId) attendance[`${newEmployeeId}${entryKey.slice(separator)}`] = value;
        });
    }

    save();
    render();
};
$("reset").onclick = () => { if (confirm("Hapus seluruh catatan absensi yang tersimpan?")) { attendance = {}; save(); render(); } };
$("exportExcel").onclick = () => {
    const dates = dateList();
    const isNonShift = $("attendanceType").value.startsWith("NONSHIFT");
    const rows = [["NO", "ID", "NAMA", "JABATAN", ...(isNonShift ? [] : ["SHIFT"]), ...dates.map(d => d.toLocaleDateString("id-ID") + " - KETERANGAN")]];
    let number = 0;
    const cell = value => `<td>${esc(value)}</td>`;
    let tableRows = "";

    if (isNonShift) {
        const periodLabel = $("nonShiftPeriod").value === "MALAM" ? "NONSHIFT MALAM" : "NONSHIFT SIANG";
        const roster = periodLabel === "NONSHIFT MALAM" ? nonShiftGroupsMalam : nonShiftGroupsSiang;
        roster.forEach(group => {
            tableRows += `<tr><th colspan="${4 + dates.length}">${esc(periodLabel)} · ${esc(group.name)}</th></tr>`;
            group.employees.forEach(employee => {
                const employeeKey = `NONSHIFT_${periodLabel}_${employee[0]}`;
                tableRows += `<tr>${[++number, employee[0], employee[1], employee[2], ...dates.map(date => attendance[`${employeeKey}|${dateKey(date)}|KETERANGAN`] || "")].map(cell).join("")}</tr>`;
            });
        });
    } else {
        visibleGroups().forEach(group => {
            tableRows += `<tr><th colspan="${5 + dates.length}">${esc(group.name)}</th></tr>`;
            group.employees.forEach(employee => {
                const employeeIndex = groups[group.gi].employees.indexOf(employee);
                const employeeId = `${group.gi}-${employeeIndex}`;
                tableRows += `<tr>${[++number, employee[0], employee[1], employee[2], employeeShift(employee), ...dates.map((date, dateIndex) => {
                    const shift = defaultShift(dateIndex);
                    return shift === "OFF" ? "OFF" : (attendance[remarkKey(employeeId, date)] || "");
                })].map(cell).join("")}</tr>`;
            });
        });
    }

    const html = `<html><head><meta charset="UTF-8"></head><body><table border="1"><thead><tr>${rows[0].map(cell).join("")}</tr></thead><tbody>${tableRows}</tbody></table></body></html>`;
    const blob = new Blob(["\ufeff", html], { type: "application/vnd.ms-excel;charset=utf-8" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `Absensi-${isNonShift ? $("nonShiftPeriod").value : currentShiftLetter()}-${dateKey(dates[0])}.xls`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(link.href), 0);
};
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
initializeCurrentStartDate();
render();