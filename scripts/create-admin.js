require("dotenv").config();

const bcrypt = require("bcryptjs");
const prisma = require("../config/database");

async function main() {
    const username = process.env.ADMIN_USERNAME;
    const password = process.env.ADMIN_PASSWORD;

    if (!username || !password) {
        throw new Error("ADMIN_USERNAME dan ADMIN_PASSWORD wajib diisi.");
    }

    const existingAdmin = await prisma.admin.findUnique({
        where: { username }
    });

    if (existingAdmin) {
        console.log("Admin dengan username tersebut sudah ada.");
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
