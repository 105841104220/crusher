
require("dotenv").config();
const express = require("express");
const path = require("path");
const session = require("express-session");
const SQLiteStore = require("connect-sqlite3")(session);

const app = express();
const PORT = process.env.PORT || 3001;

// Railway menggunakan reverse proxy
app.set("trust proxy", 1);

// Middleware dasar
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Lokasi penyimpanan sesi
const sessionDir =
    process.env.SESSION_STORE_DIR ||
    path.join(__dirname, "database");

// Konfigurasi session
app.use(session({
    name: "crusher.sid",

    store: new SQLiteStore({
        db: "sessions.sqlite",
        dir: sessionDir,
        table: "sessions"
    }),

    secret: process.env.SESSION_SECRET,

    resave: false,
    saveUninitialized: false,

    cookie: {
        httpOnly: true,
        secure: "auto",
        sameSite: "strict",
        maxAge: 8 * 60 * 60 * 1000
    }
}));

// Route autentikasi (tidak membutuhkan login)
const authRoutes = require("./routes/auth");
app.use("/api/auth", authRoutes);

// Halaman login bisa dibuka tanpa autentikasi
app.get("/login", (req, res) => {
    res.sendFile(path.join(__dirname, "login.html"));
});

// Middleware perlindungan halaman dan API
app.use((req, res, next) => {
    if (!req.session || !req.session.admin) {
        if (req.path.startsWith("/api/")) {
            return res.status(401).json({
                success: false,
                message: "Silakan login sebagai Admin."
            });
        }

        return res.redirect("/login");
    }

    next();
});

// API Karyawan
const karyawanRoutes = require("./routes/karyawan");
app.use("/api/karyawan", karyawanRoutes);

// API Absensi
const absensiRoutes = require("./routes/absensi");
app.use("/api/absensi", absensiRoutes);

// API Cuti
const cutiRoutes = require("./routes/cuti");
app.use("/api/cuti", cutiRoutes);

// File dan halaman aplikasi hanya bisa diakses setelah login
app.use(express.static(__dirname));

// Halaman utama
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// Menjalankan server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server berjalan di port ${PORT}`);
});
