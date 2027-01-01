
const express = require("express");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const prisma = require("../config/database");

const router = express.Router();

// KONFIGURASI OTP
const OTP_EXPIRY_MS = 5 * 60 * 1000;
const OTP_COOLDOWN_MS = 60 * 1000;
const RESET_SESSION_MS = 10 * 60 * 1000;
const MAX_OTP_ATTEMPTS = 5;

// TRANSPORTER GMAIL
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.GMAIL_USER,
        pass: process.env.GMAIL_APP_PASSWORD
    }
});

// HASH OTP
function hashOTP(otp) {
    const secret = process.env.OTP_SECRET || process.env.SESSION_SECRET;

    if (!secret) {
        throw new Error("OTP_SECRET atau SESSION_SECRET belum dikonfigurasi.");
    }

    return crypto
        .createHmac("sha256", secret)
        .update(otp)
        .digest("hex");
}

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
            where: { username: username.trim() }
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

        return res.status(500).json({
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
            where: { id: req.session.admin.id },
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

// 1. MEMINTA OTP PEMULIHAN PASSWORD
router.post("/forgot-password", async (req, res) => {
    try {
        const { username } = req.body;

        const genericResponse = {
            success: true,
            message: "Jika akun dan email pemulihan tersedia, kode OTP akan dikirim."
        };

        if (
            typeof username !== "string" ||
            !username.trim()
        ) {
            return res.status(400).json({
                success: false,
                message: "Username wajib diisi."
            });
        }

        if (
            !process.env.GMAIL_USER ||
            !process.env.GMAIL_APP_PASSWORD
        ) {
            console.error("Status konfigurasi Gmail:", {
                gmailUser: Boolean(process.env.GMAIL_USER),
                gmailAppPassword: Boolean(process.env.GMAIL_APP_PASSWORD),
                sessionSecret: Boolean(process.env.SESSION_SECRET)
            });
        }

        const admin = await prisma.admin.findUnique({
            where: {
                username: username.trim()
            }
        });

        // Jangan membocorkan keberadaan username atau email.
        if (!admin || !admin.email) {
            return res.json(genericResponse);
        }

        // Batasi permintaan OTP ulang.
        const lastRequest = await prisma.adminPasswordReset.findFirst({
            where: {
                adminId: admin.id
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        if (
            lastRequest &&
            Date.now() - lastRequest.createdAt.getTime() < OTP_COOLDOWN_MS
        ) {
            return res.json(genericResponse);
        }

        const otp = crypto.randomInt(100000, 1000000).toString();

        const reset = await prisma.adminPasswordReset.create({
            data: {
                adminId: admin.id,
                otpHash: hashOTP(otp),
                expiresAt: new Date(Date.now() + OTP_EXPIRY_MS),
                attempts: 0
            }
        });

        try {
            await transporter.sendMail({
                from: `"CRUSHER LIPE" <${process.env.GMAIL_USER}>`,
                to: admin.email,
                subject: "Kode OTP Pemulihan Password Admin",
                text: `Kode OTP pemulihan password CRUSHER LIPE Anda adalah ${otp}. Kode berlaku selama 5 menit. Jangan berikan kode ini kepada siapa pun.`,
                html: `
                    <div style="font-family:Arial,sans-serif;max-width:500px;margin:auto;padding:24px">
                        <h2>CRUSHER LIPE</h2>
                        <p>Anda meminta pemulihan password Admin.</p>
                        <div style="padding:20px;background:#f1f5f9;text-align:center;border-radius:12px">
                            <h1 style="letter-spacing:8px;color:#0369a1">${otp}</h1>
                        </div>
                        <p>Kode berlaku selama <b>5 menit</b>.</p>
                        <p>Jangan berikan kode OTP kepada siapa pun.</p>
                        <p style="color:#64748b;font-size:12px">Jika Anda tidak meminta pemulihan password, abaikan email ini.</p>
                    </div>
                `
            });

        } catch (mailError) {
            console.error("Gagal mengirim OTP:", mailError);

            await prisma.adminPasswordReset.update({
                where: { id: reset.id },
                data: { usedAt: new Date() }
            });

            return res.status(503).json({
                success: false,
                message: "Gagal mengirim OTP. Silakan coba kembali nanti."
            });
        }

        return res.json(genericResponse);

    } catch (error) {
        console.error("Forgot password error:", error);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server."
        });
    }
});

// 2. VERIFIKASI OTP
router.post("/verify-otp", async (req, res) => {
    try {
        const { username, otp } = req.body;

        if (
            typeof username !== "string" ||
            typeof otp !== "string" ||
            !username.trim() ||
            !/^\d{6}$/.test(otp)
        ) {
            return res.status(400).json({
                success: false,
                message: "Username atau OTP tidak valid."
            });
        }

        const admin = await prisma.admin.findUnique({
            where: {
                username: username.trim()
            }
        });

        if (!admin) {
            return res.status(400).json({
                success: false,
                message: "OTP tidak valid atau sudah kedaluwarsa."
            });
        }

        const reset = await prisma.adminPasswordReset.findFirst({
            where: {
                adminId: admin.id,
                usedAt: null,
                expiresAt: {
                    gt: new Date()
                }
            },
            orderBy: {
                createdAt: "desc"
            }
        });

        if (!reset || reset.attempts >= MAX_OTP_ATTEMPTS) {
            return res.status(400).json({
                success: false,
                message: "OTP tidak valid atau sudah kedaluwarsa."
            });
        }

        const suppliedHash = hashOTP(otp);

        const valid =
            suppliedHash.length === reset.otpHash.length &&
            crypto.timingSafeEqual(
                Buffer.from(suppliedHash, "hex"),
                Buffer.from(reset.otpHash, "hex")
            );

        if (!valid) {
            const nextAttempts = reset.attempts + 1;

            await prisma.adminPasswordReset.update({
                where: { id: reset.id },
                data: {
                    attempts: nextAttempts,
                    ...(nextAttempts >= MAX_OTP_ATTEMPTS
                        ? { usedAt: new Date() }
                        : {})
                }
            });

            return res.status(400).json({
                success: false,
                message: nextAttempts >= MAX_OTP_ATTEMPTS
                    ? "Batas percobaan OTP habis. Silakan minta OTP baru."
                    : `OTP salah. Sisa percobaan: ${MAX_OTP_ATTEMPTS - nextAttempts}.`
            });
        }

        // Tandai OTP sudah digunakan.
        const consumed = await prisma.adminPasswordReset.updateMany({
            where: {
                id: reset.id,
                usedAt: null,
                expiresAt: { gt: new Date() },
                attempts: { lt: MAX_OTP_ATTEMPTS }
            },
            data: {
                usedAt: new Date()
            }
        });

        if (consumed.count !== 1) {
            return res.status(400).json({
                success: false,
                message: "OTP tidak valid atau sudah digunakan."
            });
        }

        // Buat session khusus untuk proses reset password.
        req.session.regenerate((err) => {
            if (err) {
                console.error("Reset session error:", err);

                return res.status(500).json({
                    success: false,
                    message: "Gagal membuat sesi pemulihan."
                });
            }

            req.session.passwordReset = {
                adminId: admin.id,
                expiresAt: Date.now() + RESET_SESSION_MS
            };

            req.session.save((saveError) => {
                if (saveError) {
                    console.error("Save reset session error:", saveError);

                    return res.status(500).json({
                        success: false,
                        message: "Gagal menyimpan sesi pemulihan."
                    });
                }

                return res.json({
                    success: true,
                    message: "OTP berhasil diverifikasi. Silakan buat password baru."
                });
            });
        });

    } catch (error) {
        console.error("Verify OTP error:", error);

        return res.status(500).json({
            success: false,
            message: "Terjadi kesalahan pada server."
        });
    }
});

// 3. RESET PASSWORD ADMIN
router.post("/reset-password", async (req, res) => {
    try {
        const resetSession = req.session?.passwordReset;

        if (
            !resetSession ||
            !resetSession.adminId ||
            Date.now() > resetSession.expiresAt
        ) {
            return res.status(401).json({
                success: false,
                message: "Sesi pemulihan tidak valid. Silakan ulangi proses OTP."
            });
        }

        const { newPassword } = req.body;

        if (
            typeof newPassword !== "string" ||
            newPassword.length < 12 ||
            newPassword.length > 128
        ) {
            return res.status(400).json({
                success: false,
                message: "Password baru harus terdiri dari 12–128 karakter."
            });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 12);

        await prisma.admin.update({
            where: {
                id: resetSession.adminId
            },
            data: {
                password: hashedPassword
            }
        });

        // Hapus session pemulihan setelah berhasil.
        req.session.destroy((err) => {
            if (err) {
                console.error("Destroy reset session error:", err);
            }

            res.clearCookie("crusher.sid");

            return res.json({
                success: true,
                message: "Password berhasil diubah. Silakan login kembali."
            });
        });

    } catch (error) {
        console.error("Reset password error:", error);

        return res.status(500).json({
            success: false,
            message: "Gagal mengubah password."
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
