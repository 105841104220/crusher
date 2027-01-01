
const express = require("express");
const prisma = require("../config/database");

const router = express.Router();

// =====================================================
// GET: TAMPILKAN SELURUH RIWAYAT CUTI
// =====================================================
router.get("/", async (req, res) => {
    try {
        const data = await prisma.leave.findMany({
            include: {
                employee: {
                    select: {
                        id: true,
                        nama: true,
                        jabatan: true
                    }
                },
                cutiAsal: {
                    select: {
                        id: true,
                        tanggalMulai: true,
                        tanggalSelesai: true
                    }
                },
                riwayatPembatalan: {
                    select: {
                        id: true,
                        tanggalMulai: true
                    }
                }
            },
            orderBy: [
                { createdAt: "desc" },
                { id: "desc" }
            ]
        });

        res.json({
            success: true,
            total: data.length,
            data
        });
    } catch (error) {
        console.error("Gagal mengambil riwayat cuti:", error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil riwayat cuti."
        });
    }
});

// =====================================================
// POST: TAMBAH TRANSAKSI CUTI
// =====================================================
router.post("/", async (req, res) => {
    try {
        const {
            employeeId,
            jenisCuti,
            tanggalJatuhTempo,
            tanggalMulai,
            tanggalSelesai,
            tanggalMasukKerja,
            keterangan,
            diajukan
        } = req.body;

        const keteranganIsi = String(keterangan || "").trim() !== "";

        if (!employeeId) {
            return res.status(400).json({
                success: false,
                message: "ID karyawan wajib dipilih."
            });
        }

        if (keteranganIsi) {
            if (!tanggalMulai || !tanggalSelesai || !tanggalMasukKerja) {
                return res.status(400).json({
                    success: false,
                    message: "Tanggal awal, tanggal selesai, dan tanggal masuk kerja wajib diisi jika keterangan diisi."
                });
            }

            if (tanggalMulai > tanggalSelesai) {
                return res.status(400).json({
                    success: false,
                    message: "Tanggal awal cuti tidak boleh melebihi tanggal selesai."
                });
            }
        }

        if (tanggalMulai > tanggalSelesai) {
            return res.status(400).json({
                success: false,
                message: "Tanggal awal cuti tidak boleh melebihi tanggal selesai."
            });
        }

        const employee = await prisma.employee.findUnique({
            where: { id: String(employeeId).trim() }
        });

        if (!employee) {
            return res.status(404).json({
                success: false,
                message: "Karyawan tidak ditemukan."
            });
        }

        const data = await prisma.leave.create({
            data: {
                employeeId: employee.id,
                jenisCuti: jenisCuti || "CUTI",
                jenisTransaksi: "CUTI",
                tanggalJatuhTempo: tanggalJatuhTempo || null,
                tanggalMulai: tanggalMulai || null,
                tanggalSelesai: tanggalSelesai || null,
                tanggalMasukKerja: tanggalMasukKerja || null,
                keterangan: keterangan || null,
                diajukan: diajukan === true,
                status: "PENDING"
            }
        });

        res.status(201).json({
            success: true,
            message: "Riwayat CUTI berhasil ditambahkan.",
            data
        });
    } catch (error) {
        console.error("Gagal menambahkan cuti:", error);

        res.status(500).json({
            success: false,
            message: "Gagal menambahkan data cuti."
        });
    }
});

// =====================================================
// POST: CATAT PEMBATALAN CUTI
// =====================================================
router.post("/batal", async (req, res) => {
    try {
        const {
            cutiAsalId,
            tanggalBatal,
            keterangan
        } = req.body;

        const id = Number(cutiAsalId);

        if (!Number.isInteger(id) || id <= 0 || !tanggalBatal) {
            return res.status(400).json({
                success: false,
                message: "Data cuti asal dan tanggal pembatalan wajib diisi."
            });
        }

        const cutiAsal = await prisma.leave.findUnique({
            where: { id }
        });

        if (!cutiAsal || cutiAsal.jenisTransaksi !== "CUTI") {
            return res.status(404).json({
                success: false,
                message: "Riwayat CUTI asal tidak ditemukan."
            });
        }

        const sudahDibatalkan = await prisma.leave.findFirst({
            where: {
                cutiAsalId: id,
                jenisTransaksi: "BATAL CUTI"
            }
        });

        if (sudahDibatalkan) {
            return res.status(409).json({
                success: false,
                message: "Cuti ini sudah pernah dibatalkan."
            });
        }

        const data = await prisma.leave.create({
            data: {
                employeeId: cutiAsal.employeeId,
                jenisCuti: cutiAsal.jenisCuti,
                jenisTransaksi: "BATAL CUTI",
                cutiAsalId: id,
                tanggalJatuhTempo: cutiAsal.tanggalJatuhTempo,

                // Tanggal pembatalan dicatat pada kedua kolom tanggal.
                tanggalMulai: tanggalBatal,
                tanggalSelesai: tanggalBatal,

                tanggalMasukKerja: null,
                keterangan: keterangan || "Cuti dibatalkan",
                diajukan: cutiAsal.diajukan,
                status: "DIBATALKAN"
            }
        });

        res.status(201).json({
            success: true,
            message: "Riwayat BATAL CUTI berhasil dicatat.",
            data
        });
    } catch (error) {
        console.error("Gagal mencatat pembatalan cuti:", error);

        res.status(500).json({
            success: false,
            message: "Gagal mencatat pembatalan cuti."
        });
    }
});

// =====================================================
// PUT: EDIT RIWAYAT CUTI
// =====================================================
router.put("/:id", async (req, res) => {
    try {
        const id = Number(req.params.id);

        if (!Number.isInteger(id) || id <= 0) {
            return res.status(400).json({
                success: false,
                message: "ID riwayat tidak valid."
            });
        }

        const riwayat = await prisma.leave.findUnique({
            where: { id }
        });

        if (!riwayat) {
            return res.status(404).json({
                success: false,
                message: "Riwayat cuti tidak ditemukan."
            });
        }

        const {
            jenisCuti,
            tanggalJatuhTempo,
            tanggalMulai,
            tanggalSelesai,
            tanggalMasukKerja,
            keterangan,
            diajukan
        } = req.body;

        if (
            riwayat.jenisTransaksi === "CUTI" &&
            tanggalMulai !== undefined &&
            tanggalSelesai !== undefined &&
            tanggalMulai > tanggalSelesai
        ) {
            return res.status(400).json({
                success: false,
                message: "Tanggal awal cuti tidak boleh melebihi tanggal selesai."
            });
        }

        const data = await prisma.leave.update({
            where: { id },
            data: {
                ...(jenisCuti !== undefined && { jenisCuti }),
                ...(tanggalJatuhTempo !== undefined && {
                    tanggalJatuhTempo: tanggalJatuhTempo || null
                }),
                ...(tanggalMulai !== undefined && { tanggalMulai }),
                ...(tanggalSelesai !== undefined && { tanggalSelesai }),
                ...(tanggalMasukKerja !== undefined && {
                    tanggalMasukKerja: tanggalMasukKerja || null
                }),
                ...(keterangan !== undefined && {
                    keterangan: keterangan || null
                }),
                ...(diajukan !== undefined && {
                    diajukan: diajukan === true
                })
            }
        });

        res.json({
            success: true,
            message: "Riwayat cuti berhasil diperbarui.",
            data
        });
    } catch (error) {
        console.error("Gagal mengedit riwayat cuti:", error);

        res.status(500).json({
            success: false,
            message: "Gagal memperbarui riwayat cuti."
        });
    }
});

// =====================================================
// DELETE: LINDUNGI RIWAYAT DARI PENGHAPUSAN PERMANEN
// =====================================================
router.delete("/:id", async (req, res) => {
    return res.status(409).json({
        success: false,
        message:
            "Riwayat cuti dan pembatalan tidak dapat dihapus permanen agar histori dan perhitungan jatuh tempo tetap terjaga."
    });
});

// ========================================
// SIMPAN SEMUA DATA CUTI SEKALIGUS
// ========================================
router.post("/simpan-massal", async (req, res) => {
    try {
        const { dataCuti } = req.body;

        if (!Array.isArray(dataCuti) || dataCuti.length === 0) {
            return res.status(400).json({
                success: false,
                message: "Belum ada data cuti untuk disimpan."
            });
        }

        for (let i = 0; i < dataCuti.length; i++) {
            const item = dataCuti[i];
            const keterangan = String(item.keterangan || "").trim();

            if (!item.employeeId) {
                return res.status(400).json({
                    success: false,
                    message: `ID karyawan pada data nomor ${i + 1} wajib diisi.`
                });
            }

            if (keterangan !== "") {
                if (
                    !item.tanggalMulai ||
                    !item.tanggalSelesai ||
                    !item.tanggalMasukKerja
                ) {
                    return res.status(400).json({
                        success: false,
                        message: `Tanggal awal, tanggal selesai, dan tanggal masuk kerja pada data nomor ${i + 1} wajib diisi karena keterangan telah diisi.`
                    });
                }

                if (item.tanggalMulai > item.tanggalSelesai) {
                    return res.status(400).json({
                        success: false,
                        message: `Tanggal cuti nomor ${i + 1} tidak valid.`
                    });
                }
            }
        }

        const employeeIds = [
            ...new Set(dataCuti.map(item => String(item.employeeId).trim()))
        ];

        const karyawan = await prisma.employee.findMany({
            where: {
                id: { in: employeeIds }
            },
            select: {
                id: true
            }
        });

        const idValid = new Set(karyawan.map(item => item.id));
        const tidakDitemukan = employeeIds.filter(id => !idValid.has(id));

        if (tidakDitemukan.length > 0) {
            return res.status(404).json({
                success: false,
                message: `Karyawan tidak ditemukan: ${tidakDitemukan.join(", ")}`
            });
        }

        const hasil = await prisma.$transaction(
            dataCuti.map(item =>
                prisma.leave.create({
                    data: {
                        employee: {
                            connect: {
                                id: String(item.employeeId).trim()
                            }
                        },
                        jenisCuti: item.jenisCuti || "CUTI",
                        jenisTransaksi: "CUTI",
                        tanggalJatuhTempo: item.tanggalJatuhTempo || null,
                        tanggalMulai: item.tanggalMulai || null,
                        tanggalSelesai: item.tanggalSelesai || null,
                        tanggalMasukKerja: item.tanggalMasukKerja || null,
                        keterangan: item.keterangan || null,
                        diajukan: item.diajukan === true,
                        status: "PENDING"
                    }
                })
            )
        );

        return res.status(201).json({
            success: true,
            message: `${hasil.length} data cuti berhasil disimpan.`,
            total: hasil.length,
            data: hasil
        });

    } catch (error) {
        console.error("Gagal menyimpan data cuti massal:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal menyimpan seluruh data cuti."
        });
    }
});

module.exports = router;
