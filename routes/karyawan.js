
const express = require("express");
const router = express.Router();
const prisma = require("../config/database");

// Mengelompokkan data karyawan berdasarkan jabatan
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

// GET semua data karyawan
router.get("/", async (req, res) => {
    try {
        const data = await prisma.employee.findMany({
            orderBy: [
                { nama: "asc" }
            ]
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

module.exports = router;
