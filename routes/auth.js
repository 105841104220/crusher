
const express = require("express");
const bcrypt = require("bcryptjs");
const prisma = require("../config/database");

const router = express.Router();

// LOGIN ADMIN
router.post("/login", async (req, res) => {
    try {
        const { username, password } = req.body;

        if (
            typeof username !== "string" ||
            typeof password !== "string" ||
            !username.trim() ||
            !password
        ) {
            return res.status(400).json({
                success: false,
                message: "Username dan password wajib diisi."
            });
        }

        const admin = await prisma.admin.findUnique({
            where: {
                username: username.trim()
            }
        });

        if (!admin) {
            return res.status(401).json({
                success: false,
                message: "Username atau password salah."
            });
        }

        const passwordValid = await bcrypt.compare(
            password,
            admin.password
        );

        if (!passwordValid) {
            return res.status(401).json({
                success: false,
                message: "Username atau password salah."
            });
        }

        // Buat sesi baru setelah login berhasil
        req.session.regenerate((err) => {
            if (err) {
                console.error("Gagal membuat sesi:", err);

                return res.status(500).json({
                    success: false,
                    message: "Gagal membuat sesi login."
                });
            }

            req.session.admin = {
                id: admin.id,
                username: admin.username
            };

            req.session.save((saveError) => {
                if (saveError) {
                    console.error("Gagal menyimpan sesi:", saveError);

                    return res.status(500).json({
                        success: false,
                        message: "Gagal menyimpan sesi login."
                    });
                }

                return res.json({
                    success: true,
                    message: "Login berhasil.",
                    admin: {
                        username: admin.username
                    }
                });
            });
        });

    } catch (error) {
        console.error("Login error:", error);

        res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server."
        });
    }
});

// CEK STATUS LOGIN
router.get("/me", (req, res) => {
    if (!req.session?.admin) {
        return res.status(401).json({
            success: false,
            message: "Belum login."
        });
    }

    res.json({
        success: true,
        admin: req.session.admin
    });
});


// SIMPAN EMAIL PEMULIHAN ADMIN
router.post("/set-recovery-email", async (req, res) => {
    try {
        if (!req.session?.admin) {
            return res.status(401).json({
                success: false,
                message: "Silakan login sebagai Admin."
            });
        }

        const { email } = req.body;

        if (
            typeof email !== "string" ||
            !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
        ) {
            return res.status(400).json({
                success: false,
                message: "Format email tidak valid."
            });
        }

        const updatedAdmin = await prisma.admin.update({
            where: {
                id: req.session.admin.id
            },
            data: {
                email: email.trim().toLowerCase()
            },
            select: {
                id: true,
                username: true,
                email: true
            }
        });

        return res.json({
            success: true,
            message: "Email pemulihan berhasil disimpan.",
            admin: updatedAdmin
        });

    } catch (error) {
        console.error("Set recovery email error:", error);

        if (error.code === "P2002") {
            return res.status(409).json({
                success: false,
                message: "Email tersebut sudah digunakan akun Admin lain."
            });
        }

        return res.status(500).json({
            success: false,
            message: "Gagal menyimpan email pemulihan."
        });
    }
});


// LOGOUT ADMIN
router.post("/logout", (req, res) => {
    if (!req.session) {
        return res.json({
            success: true,
            message: "Logout berhasil."
        });
    }

    req.session.destroy((err) => {
        if (err) {
            console.error("Logout error:", err);

            return res.status(500).json({
                success: false,
                message: "Gagal logout."
            });
        }

        res.clearCookie("crusher.sid");

        res.json({
            success: true,
            message: "Logout berhasil."
        });
    });
});

module.exports = router;
