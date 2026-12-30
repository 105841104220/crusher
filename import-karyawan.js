
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const prisma = require("./config/database");

async function importKaryawan() {
    try {
        // Baca data awal dari script.js
        const scriptPath = path.join(__dirname, "script.js");
        const source = fs.readFileSync(scriptPath, "utf8");

        // Ambil hanya bagian deklarasi data karyawan.
        // Bagian fungsi absensi dan DOM tidak dijalankan.
        const batas = source.indexOf("async function exportKeteranganPNG");

        if (batas === -1) {
            throw new Error(
                "Bagian data karyawan tidak ditemukan di script.js."
            );
        }

        const dataSource = source.substring(0, batas);

        const data = vm.runInNewContext(`
            ${dataSource}

            ({
                initialGroupsA,
                initialGroupsB,
                initialGroupsC,
                initialGroupsNonShiftSiang,
                initialGroupsNonShiftMalam
            });
        `, {});

        const daftarKaryawan = [];

        // Masukkan data Shift A, B, dan C
        const dataShift = [
            { kelompok: "SHIFT A", shift: "A", groups: data.initialGroupsA },
            { kelompok: "SHIFT B", shift: "B", groups: data.initialGroupsB },
            { kelompok: "SHIFT C", shift: "C", groups: data.initialGroupsC }
        ];

        for (const bagian of dataShift) {
            for (const group of bagian.groups) {
                for (const employee of group.employees) {
                    daftarKaryawan.push({
                        id: String(employee[0]).trim(),
                        nama: String(employee[1]).trim(),
                        jabatan: String(employee[2]).trim(),
                        kelompok: bagian.kelompok,
                        jenisKerja: "SHIFT",
                        shift: bagian.shift
                    });
                }
            }
        }

        // Masukkan data Nonshift Siang
        for (const group of data.initialGroupsNonShiftSiang) {
            for (const employee of group.employees) {
                daftarKaryawan.push({
                    id: String(employee[0]).trim(),
                    nama: String(employee[1]).trim(),
                    jabatan: String(employee[2]).trim(),
                    kelompok: "NONSHIFT SIANG",
                    jenisKerja: "NONSHIFT",
                    shift: null
                });
            }
        }

        // Masukkan data Nonshift Malam
        for (const group of data.initialGroupsNonShiftMalam) {
            for (const employee of group.employees) {
                daftarKaryawan.push({
                    id: String(employee[0]).trim(),
                    nama: String(employee[1]).trim(),
                    jabatan: String(employee[2]).trim(),
                    kelompok: "NONSHIFT MALAM",
                    jenisKerja: "NONSHIFT",
                    shift: null
                });
            }
        }

        // Validasi ID dan data wajib
        const idTerdaftar = new Set();

        for (const employee of daftarKaryawan) {
            if (!employee.id || !employee.nama) {
                throw new Error(
                    `ID atau nama karyawan kosong: ${JSON.stringify(employee)}`
                );
            }

            if (idTerdaftar.has(employee.id)) {
                throw new Error(
                    `ID duplikat ditemukan di script.js: ${employee.id}`
                );
            }

            idTerdaftar.add(employee.id);
        }

        console.log("-----------------------------------");
        console.log("IMPORT DATA KARYAWAN");
        console.log("-----------------------------------");
        console.log("Total data sumber:", daftarKaryawan.length);

        let berhasil = 0;
        let dilewati = 0;

        for (const employee of daftarKaryawan) {
            // Jangan menimpa data yang sudah ada di database.
            const existing = await prisma.employee.findUnique({
                where: { id: employee.id }
            });

            if (existing) {
                dilewati++;
                console.log(`DILEWATI: ${employee.id} - ${employee.nama}`);
                continue;
            }

            await prisma.employee.create({
                data: employee
            });

            berhasil++;
            console.log(`BERHASIL: ${employee.id} - ${employee.nama}`);
        }

        console.log("-----------------------------------");
        console.log("IMPORT SELESAI");
        console.log("Total data sumber :", daftarKaryawan.length);
        console.log("Berhasil ditambah :", berhasil);
        console.log("Sudah ada/dilewati:", dilewati);
        console.log("-----------------------------------");

    } catch (error) {
        console.error("IMPORT GAGAL:", error.message);
    } finally {
        await prisma.$disconnect();
    }
}

importKaryawan();
