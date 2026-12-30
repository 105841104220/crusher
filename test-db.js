
const prisma = require("./config/database");

async function testDatabase() {
    try {
        await prisma.$connect();

        console.log("BERHASIL TERHUBUNG KE DATABASE SQLITE!");

        const jumlahKaryawan = await prisma.employee.count();

        console.log("Jumlah karyawan:", jumlahKaryawan);

    } catch (error) {
        console.error("Koneksi database gagal:", error);
    } finally {
        await prisma.$disconnect();
    }
}

testDatabase();
