-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Leave" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "employeeId" TEXT NOT NULL,
    "jenisCuti" TEXT NOT NULL,
    "jenisTransaksi" TEXT NOT NULL DEFAULT 'CUTI',
    "tanggalJatuhTempo" TEXT,
    "tanggalMulai" TEXT,
    "tanggalSelesai" TEXT,
    "tanggalMasukKerja" TEXT,
    "keterangan" TEXT,
    "diajukan" BOOLEAN NOT NULL DEFAULT false,
    "status" TEXT NOT NULL DEFAULT 'PENDING',
    "cutiAsalId" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Leave_cutiAsalId_fkey" FOREIGN KEY ("cutiAsalId") REFERENCES "Leave" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Leave_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "Employee" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Leave" ("createdAt", "cutiAsalId", "diajukan", "employeeId", "id", "jenisCuti", "jenisTransaksi", "keterangan", "status", "tanggalJatuhTempo", "tanggalMasukKerja", "tanggalMulai", "tanggalSelesai") SELECT "createdAt", "cutiAsalId", "diajukan", "employeeId", "id", "jenisCuti", "jenisTransaksi", "keterangan", "status", "tanggalJatuhTempo", "tanggalMasukKerja", "tanggalMulai", "tanggalSelesai" FROM "Leave";
DROP TABLE "Leave";
ALTER TABLE "new_Leave" RENAME TO "Leave";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
