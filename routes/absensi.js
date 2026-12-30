
const express = require("express");
const router = express.Router();
const prisma = require("../config/database");

// =====================================================
// MENYIMPAN DATA ABSENSI KE DATABASE SQLITE
// =====================================================
router.post("/simpan", async (req, res) => {
    try {
        const { data } = req.body;

        if (!Array.isArray(data)) {
            return res.status(400).json({
                success: false,
                message: "Format data absensi tidak valid."
            });
        }

        const hasil = await prisma.$transaction(async (tx) => {
            let tersimpan = 0;
            let dihapus = 0;

            for (const item of data) {
                const { employeeId, tanggal, status } = item;

                if (!employeeId || !tanggal) {
                    continue;
                }

                // Jika status kosong, hapus absensi pada tanggal tersebut.
                if (!status || !String(status).trim()) {
                    const hasilHapus = await tx.attendance.deleteMany({
                        where: {
                            employeeId: String(employeeId),
                            tanggal: String(tanggal)
                        }
                    });

                    dihapus += hasilHapus.count;
                    continue;
                }

                // Simpan baru atau perbarui data absensi.
                await tx.attendance.upsert({
                    where: {
                        employeeId_tanggal: {
                            employeeId: String(employeeId),
                            tanggal: String(tanggal)
                        }
                    },
                    update: {
                        status: String(status)
                    },
                    create: {
                        employeeId: String(employeeId),
                        tanggal: String(tanggal),
                        status: String(status)
                    }
                });

                tersimpan++;
            }

            return { tersimpan, dihapus };
        });

        res.json({
            success: true,
            message: "Data absensi berhasil disimpan.",
            ...hasil
        });

    } catch (error) {
        console.error("Gagal menyimpan absensi:", error);

        res.status(500).json({
            success: false,
            message: "Gagal menyimpan data absensi.",
            error: error.message
        });
    }
});
// =====================================================
// MENGAMBIL DATA ABSENSI BERDASARKAN RENTANG TANGGAL
// =====================================================
router.get("/", async (req, res) => {
    try {
        const { mulai, selesai } = req.query;

        if (!mulai || !selesai) {
            return res.status(400).json({
                success: false,
                message: "Tanggal mulai dan selesai wajib diisi."
            });
        }

        const data = await prisma.attendance.findMany({
            where: {
                tanggal: {
                    gte: String(mulai),
                    lte: String(selesai)
                }
            },
            orderBy: [
                { tanggal: "asc" },
                { employeeId: "asc" }
            ]
        });

        res.json({
            success: true,
            total: data.length,
            data
        });

    } catch (error) {
        console.error("Gagal mengambil data absensi:", error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil data absensi."
        });
    }
});
// =====================================================
// MENGAMBIL RIWAYAT ABSENSI BERDASARKAN ID KARYAWAN
// =====================================================
router.get("/karyawan/:employeeId", async (req, res) => {
    try {
        const { employeeId } = req.params;

        const data = await prisma.attendance.findMany({
            where: {
                employeeId: String(employeeId)
            },
            orderBy: {
                tanggal: "desc"
            }
        });

        res.json({
            success: true,
            total: data.length,
            data
        });

    } catch (error) {
        console.error("Gagal mengambil riwayat absensi:", error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil riwayat absensi."
        });
    }
});
// ================================================================
// EXPORT DATA ABSENSI KE EXCEL
// Periode: tanggal 16 sampai tanggal 15 bulan berikutnya
// Contoh: 2026-12 = 16 November 2026 s.d. 15 Desember 2026
// ================================================================

const ExcelJS = require("exceljs");

router.get("/export-excel", async (req, res) => {
    try {
        const { periode } = req.query;

        // Validasi periode YYYY-MM
        if (!periode || !/^\d{4}-\d{2}$/.test(periode)) {
            return res.status(400).json({
                success: false,
                message: "Format periode harus YYYY-MM."
            });
        }

        const [tahun, bulan] = periode.split("-").map(Number);

        if (bulan < 1 || bulan > 12) {
            return res.status(400).json({
                success: false,
                message: "Bulan tidak valid."
            });
        }

        // Periode dimulai tanggal 16 bulan sebelumnya.
        const tanggalMulai = new Date(tahun, bulan - 2, 16);
        const tanggalSelesai = new Date(tahun, bulan - 1, 15);

        // Format tanggal menjadi YYYY-MM-DD.
        const formatTanggal = (tanggal) => {
            const tahun = tanggal.getFullYear();
            const bulan = String(tanggal.getMonth() + 1).padStart(2, "0");
            const hari = String(tanggal.getDate()).padStart(2, "0");

            return `${tahun}-${bulan}-${hari}`;
        };

        const mulai = formatTanggal(tanggalMulai);
        const selesai = formatTanggal(tanggalSelesai);

        // Ambil data absensi dan informasi karyawan dari SQLite.
        const dataAbsensi = await prisma.attendance.findMany({
            where: {
                tanggal: {
                    gte: mulai,
                    lte: selesai
                }
            },
            include: {
                employee: true
            },
            orderBy: [
                { tanggal: "asc" },
                { employeeId: "asc" }
            ]
        });
        console.log("PERIODE EXPORT:", mulai, "sampai", selesai);
        console.log("TOTAL DATA ABSENSI:", dataAbsensi.length);
        console.log("CONTOH DATA:", dataAbsensi[0]);
        // Buat workbook Excel.
        const workbook = new ExcelJS.Workbook();

        workbook.creator = "Absensi CRUSHER LIPE";
        workbook.subject = "Laporan Absensi Karyawan";
        workbook.created = new Date();

        // ========================================================
        // SHEET 1: DATA ABSENSI
        // ========================================================

        const sheetData = workbook.addWorksheet("DATA ABSENSI");

        sheetData.columns = [
            { header: "NO", key: "no", width: 8 },
            { header: "ID KARYAWAN", key: "id", width: 18 },
            { header: "NAMA KARYAWAN", key: "nama", width: 28 },
            { header: "JABATAN", key: "jabatan", width: 25 },
            { header: "KELOMPOK", key: "kelompok", width: 18 },
            { header: "TANGGAL", key: "tanggal", width: 16 },
            { header: "STATUS", key: "status", width: 20 }
        ];

        dataAbsensi.forEach((item, index) => {
            sheetData.addRow({
                no: index + 1,
                id: item.employeeId,
                nama: item.employee?.nama || "-",
                jabatan: item.employee?.jabatan || "-",
                kelompok: item.employee?.kelompok || "-",
                tanggal: item.tanggal,
                status: item.status
            });
        });

        sheetData.getRow(1).font = { bold: true };
        sheetData.getRow(1).alignment = { vertical: "middle" };
        sheetData.autoFilter = "A1:G1";
        sheetData.views = [{ state: "frozen", ySplit: 1 }];

        // ========================================================
        // SHEET 2: REKAP ABSENSI PER KARYAWAN
        // ========================================================

        const sheetRekap = workbook.addWorksheet("REKAP ABSENSI");

        const daftarStatus = [
            "HADIR",
            "TERLAMBAT",
            "IZIN",
            "SAKIT",
            "CUTI",
            "CUTI_TAHUNAN",
            "MANGKIR",
            "SETENGAH_HARI",
            "OFF"
        ];

        sheetRekap.columns = [
            { header: "NO", key: "no", width: 8 },
            { header: "ID KARYAWAN", key: "id", width: 18 },
            { header: "NAMA KARYAWAN", key: "nama", width: 28 },
            { header: "JABATAN", key: "jabatan", width: 25 },
            ...daftarStatus.map(status => ({
                header: status.replace(/_/g, " "),
                key: status,
                width: 16
            })),
            { header: "TOTAL CATATAN", key: "total", width: 18 }
        ];

        // Kelompokkan data berdasarkan ID karyawan.
        const rekap = new Map();

        dataAbsensi.forEach(item => {
            const id = item.employeeId;

            if (!rekap.has(id)) {
                rekap.set(id, {
                    id,
                    nama: item.employee?.nama || "-",
                    jabatan: item.employee?.jabatan || "-",
                    jumlah: Object.fromEntries(
                        daftarStatus.map(status => [status, 0])
                    ),
                    total: 0
                });
            }

            const karyawan = rekap.get(id);

            const status = String(item.status || "")
                .trim()
                .toUpperCase()
                .replace(/\s+/g, "_");

            if (Object.prototype.hasOwnProperty.call(karyawan.jumlah, status)) {
                karyawan.jumlah[status]++;
            }

            karyawan.total++;
        });

        const daftarRekap = [...rekap.values()].sort((a, b) =>
            a.nama.localeCompare(b.nama)
        );

        daftarRekap.forEach((item, index) => {
            sheetRekap.addRow({
                no: index + 1,
                id: item.id,
                nama: item.nama,
                jabatan: item.jabatan,
                ...item.jumlah,
                total: item.total
            });
        });

        sheetRekap.getRow(1).font = { bold: true };
        sheetRekap.getRow(1).alignment = {
            vertical: "middle",
            horizontal: "center",
            wrapText: true
        };

        sheetRekap.views = [{ state: "frozen", ySplit: 1 }];

        // Format judul dan header kedua sheet.
        [sheetData, sheetRekap].forEach(sheet => {
            sheet.getRow(1).height = 28;
            sheet.eachRow(row => {
                row.alignment = {
                    vertical: "middle",
                    wrapText: true
                };
            });
        });

        // Kirim file Excel ke browser.
        const buffer = await workbook.xlsx.writeBuffer();

        const namaFile = `ABSENSI_CRUSHER_LIPE_${mulai}_sampai_${selesai}.xlsx`;

        res.setHeader(
            "Content-Type",
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
        );

        res.setHeader(
            "Content-Disposition",
            `attachment; filename="${namaFile}"`
        );

        res.send(Buffer.from(buffer));

    } catch (error) {
        console.error("Gagal export Excel:", error);

        res.status(500).json({
            success: false,
            message: "Gagal membuat file Excel."
        });
    }
});
module.exports = router;
