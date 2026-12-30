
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

module.exports = router;
