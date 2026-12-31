require("dotenv").config();

const bcrypt = require("bcryptjs");
const prisma = require("../config/database");

async function main() {
    const username = process.env.ADMIN_USERNAME;
    const password = process.env.ADMIN_PASSWORD;

    // Jika variabel tidak tersedia, lewati proses pembuatan Admin.
    if (!username || !password) {
        console.log("Variabel Admin tidak tersedia. Proses dilewati.");
        return;
    }

    const existingAdmin = await prisma.admin.findUnique({
        where: { username }
    });

    if (existingAdmin) {
        console.log("Admin sudah tersedia. Tidak membuat akun duplikat.");
        return;
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.admin.create({
        data: {
            username,
            password: hashedPassword
        }
    });

    console.log("Akun Admin berhasil dibuat.");
}

main()
    .catch((error) => {
        console.error("Gagal membuat Admin:", error.message);
        process.exitCode = 1;
    })
    .finally(async () => {
        await prisma.$disconnect();
    });