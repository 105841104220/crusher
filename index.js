
const express = require("express");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Membaca file HTML, CSS, dan JS
app.use(express.static(__dirname));

// Route API Karyawan
const karyawanRoutes = require("./routes/karyawan");
app.use("/api/karyawan", karyawanRoutes);

// Route API Absensi
const absensiRoutes = require("./routes/absensi");
app.use("/api/absensi", absensiRoutes);


// Menampilkan halaman utama
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// Menjalankan server
app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server berjalan di port ${PORT}`);
});
