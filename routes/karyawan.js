
const express = require("express");
const router = express.Router();
const prisma = require("../config/database");

// =====================================================
// KONFIGURASI KELOMPOK KARYAWAN
// =====================================================

const kelompokValid = [
    "SHIFT A",
    "SHIFT B",
    "SHIFT C",
    "NONSHIFT SIANG",
    "NONSHIFT MALAM"
];

function tentukanJenisKerja(kelompok) {
    return kelompok.startsWith("SHIFT") ? "SHIFT" : "NONSHIFT";
}

function tentukanShift(kelompok) {
    if (kelompok === "SHIFT A") return "A";
    if (kelompok === "SHIFT B") return "B";
    if (kelompok === "SHIFT C") return "C";
    return null;
}

// =====================================================
// MENGELOMPOKKAN DATA BERDASARKAN JABATAN
// =====================================================

function kelompokkanKaryawan(data, kelompok, jenisKerja) {
    const hasil = {};

    data
        .filter(k => k.kelompok === kelompok)
        .forEach(karyawan => {
            const jabatan = karyawan.jabatan || "Karyawan Baru";

            if (!hasil[jabatan]) {
                hasil[jabatan] = {
                    name: jabatan,
                    employees: []
                };
            }

            if (jenisKerja === "SHIFT") {
                hasil[jabatan].employees.push([
                    karyawan.id,
                    karyawan.nama,
                    karyawan.jabatan,
                    karyawan.shift
                ]);
            } else {
                hasil[jabatan].employees.push([
                    karyawan.id,
                    karyawan.nama,
                    karyawan.jabatan
                ]);
            }
        });

    return Object.values(hasil);
}

// =====================================================
// GET: MENAMPILKAN SEMUA KARYAWAN
// =====================================================

router.get("/", async (req, res) => {
    try {
        const data = await prisma.employee.findMany({
            where: {
                aktif: true
            },
            orderBy: {
                nama: "asc"
            }
        });

        const hasil = {
            shiftA: kelompokkanKaryawan(data, "SHIFT A", "SHIFT"),
            shiftB: kelompokkanKaryawan(data, "SHIFT B", "SHIFT"),
            shiftC: kelompokkanKaryawan(data, "SHIFT C", "SHIFT"),
            nonShiftSiang: kelompokkanKaryawan(data, "NONSHIFT SIANG", "NONSHIFT"),
            nonShiftMalam: kelompokkanKaryawan(data, "NONSHIFT MALAM", "NONSHIFT")
        };

        res.json({
            success: true,
            total: data.length,
            data: hasil
        });

    } catch (error) {
        console.error("Gagal mengambil data karyawan:", error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil data karyawan dari database."
        });
    }
});

// =====================================================
// POST: TAMBAH KARYAWAN
// =====================================================

router.post("/", async (req, res) => {
    try {
        const { id, nama, jabatan, kelompok } = req.body;

        if (!id || !nama || !jabatan || !kelompok) {
            return res.status(400).json({
                success: false,
                message: "ID, nama, jabatan, dan kelompok wajib diisi."
            });
        }

        const idBersih = String(id).trim();
        const namaBersih = String(nama).trim();
        const jabatanBersih = String(jabatan).trim();
        const kelompokBersih = String(kelompok).trim().toUpperCase();

        if (!idBersih || !namaBersih || !jabatanBersih) {
            return res.status(400).json({
                success: false,
                message: "Data karyawan tidak boleh kosong."
            });
        }

        if (!kelompokValid.includes(kelompokBersih)) {
            return res.status(400).json({
                success: false,
                message: "Kelompok karyawan tidak valid."
            });
        }

        const karyawan = await prisma.employee.create({
            data: {
                id: idBersih,
                nama: namaBersih,
                jabatan: jabatanBersih,
                kelompok: kelompokBersih,
                jenisKerja: tentukanJenisKerja(kelompokBersih),
                shift: tentukanShift(kelompokBersih)
            }
        });

        res.status(201).json({
            success: true,
            message: "Karyawan berhasil ditambahkan.",
            data: karyawan
        });

    } catch (error) {
        console.error("Gagal menambahkan karyawan:", error);

        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "ID karyawan sudah digunakan."
            });
        }

        res.status(500).json({
            success: false,
            message: "Gagal menambahkan karyawan."
        });
    }
});

// =====================================================
// PUT: EDIT KARYAWAN
// =====================================================

router.put("/:id", async (req, res) => {
    try {
        const id = req.params.id;
        const { nama, jabatan, kelompok } = req.body;

        if (!nama || !jabatan || !kelompok) {
            return res.status(400).json({
                success: false,
                message: "Nama, jabatan, dan kelompok wajib diisi."
            });
        }

        const namaBersih = String(nama).trim();
        const jabatanBersih = String(jabatan).trim();
        const kelompokBersih = String(kelompok).trim().toUpperCase();

        if (!namaBersih || !jabatanBersih) {
            return res.status(400).json({
                success: false,
                message: "Nama dan jabatan tidak boleh kosong."
            });
        }

        if (!kelompokValid.includes(kelompokBersih)) {
            return res.status(400).json({
                success: false,
                message: "Kelompok karyawan tidak valid."
            });
        }

        const karyawan = await prisma.employee.update({
            where: { id },
            data: {
                nama: namaBersih,
                jabatan: jabatanBersih,
                kelompok: kelompokBersih,
                jenisKerja: tentukanJenisKerja(kelompokBersih),
                shift: tentukanShift(kelompokBersih)
            }
        });

        res.json({
            success: true,
            message: "Data karyawan berhasil diperbarui.",
            data: karyawan
        });

    } catch (error) {
        console.error("Gagal mengedit karyawan:", error);

        if (error.code === "P2025") {
            return res.status(404).json({
                success: false,
                message: "Karyawan tidak ditemukan."
            });
        }

        res.status(500).json({
            success: false,
            message: "Gagal memperbarui data karyawan."
        });
    }
});

// =====================================================
// DELETE: HAPUS KARYAWAN
// =====================================================


// DELETE /:id
// Menonaktifkan karyawan tanpa menghapus riwayatnya.
router.delete("/:id", async (req, res) => {
    try {
        const id = req.params.id;

        const karyawan = await prisma.employee.update({
            where: { id },
            data: {
                aktif: false
            }
        });

        res.json({
            success: true,
            message: "Karyawan berhasil dinonaktifkan. Riwayat absensi tetap tersimpan.",
            data: karyawan
        });

    } catch (error) {
        console.error("Gagal menonaktifkan karyawan:", error);

        if (error.code === "P2025") {
            return res.status(404).json({
                success: false,
                message: "Karyawan tidak ditemukan."
            });
        }

        res.status(500).json({
            success: false,
            message: "Gagal menonaktifkan karyawan."
        });
    }
});

// ==================================================
// GET /arsip
// Menampilkan seluruh karyawan yang sudah nonaktif.
// ==================================================
router.get("/arsip", async (req, res) => {
    try {
        const data = await prisma.employee.findMany({
            where: {
                aktif: false
            },
            orderBy: {
                updatedAt: "desc"
            }
        });

        res.json({
            success: true,
            total: data.length,
            data: data
        });

    } catch (error) {
        console.error("Gagal mengambil arsip karyawan:", error);

        res.status(500).json({
            success: false,
            message: "Gagal mengambil arsip karyawan."
        });
    }
});


// ==================================================
// PUT /:id/aktif
// Mengaktifkan kembali karyawan dari arsip.
// ==================================================
router.put("/:id/aktif", async (req, res) => {
    try {
        const id = req.params.id;

        const karyawan = await prisma.employee.update({
            where: {
                id: id
            },
            data: {
                aktif: true
            }
        });

        res.json({
            success: true,
            message: "Karyawan berhasil diaktifkan kembali.",
            data: karyawan
        });

    } catch (error) {
        console.error("Gagal mengaktifkan karyawan:", error);

        if (error.code === "P2025") {
            return res.status(404).json({
                success: false,
                message: "Karyawan tidak ditemukan."
            });
        }

        res.status(500).json({
            success: false,
            message: "Gagal mengaktifkan karyawan."
        });
    }
});


module.exports = router;
