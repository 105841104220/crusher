
const express = require("express");
const path = require("path");

const app = express();
const PORT = 3001;

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Membaca file HTML, CSS, dan JS
app.use(express.static(__dirname));

// Route API Karyawan
const karyawanRoutes = require("./routes/karyawan");
app.use("/api/karyawan", karyawanRoutes);

// Menampilkan halaman utama
app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

// Menjalankan server
app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});
