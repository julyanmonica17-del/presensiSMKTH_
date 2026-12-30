
const express = require('express');
const db = require('../config/database');
const { verifyToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Semua API hanya bisa diakses Kepala Sekolah
router.use(verifyToken, authorizeRole('Kepala Sekolah'));


// ==========================================
// 1. DASHBOARD KEPALA SEKOLAH
// ==========================================

router.get('/dashboard', async (req, res) => {
    try {
        const [siswa] = await db.query(
            "SELECT COUNT(*) AS total FROM siswa WHERE status_siswa = 'aktif'"
        );

        const [kelas] = await db.query(
            'SELECT COUNT(*) AS total FROM kelas'
        );

        const [presensi] = await db.query(
            `SELECT
                COUNT(*) AS total,
                COUNT(CASE WHEN status = 'Hadir' THEN 1 END) AS hadir,
                COUNT(CASE WHEN status = 'Sakit' THEN 1 END) AS sakit,
                COUNT(CASE WHEN status = 'Izin' THEN 1 END) AS izin,
                COUNT(CASE WHEN status = 'Alpa' THEN 1 END) AS alpa
             FROM presensi
             WHERE tanggal = CURDATE()`
        );

        res.json({
            nama: req.user.nama_lengkap,
            totalSiswa: Number(siswa[0].total),
            totalKelas: Number(kelas[0].total),
            totalPresensi: Number(presensi[0].total),
            hadir: Number(presensi[0].hadir),
            sakit: Number(presensi[0].sakit),
            izin: Number(presensi[0].izin),
            alpa: Number(presensi[0].alpa)
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengambil data dashboard Kepala Sekolah.'
        });
    }
});


// ==========================================
// 2. MENGAMBIL DAFTAR KELAS
// ==========================================

router.get('/classes', async (req, res) => {
    try {
        const [classes] = await db.query(
            `SELECT id_kelas, nama_kelas
             FROM kelas
             ORDER BY nama_kelas ASC`
        );

        res.json(classes);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengambil daftar kelas.'
        });
    }
});


// ==========================================
// 3. REKAP PRESENSI SELURUH SEKOLAH
// ==========================================

router.get('/attendance-report', async (req, res) => {
    try {
        const {
            tanggal_mulai,
            tanggal_selesai,
            id_kelas
        } = req.query;

        // Validasi tanggal
        function validasiTanggal(tanggal) {
            if (!tanggal) return true;

            if (!/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
                return false;
            }

            const date = new Date(`${tanggal}T00:00:00Z`);

            return (
                !Number.isNaN(date.getTime()) &&
                date.toISOString().slice(0, 10) === tanggal
            );
        }

        if (
            !validasiTanggal(tanggal_mulai) ||
            !validasiTanggal(tanggal_selesai)
        ) {
            return res.status(400).json({
                message: 'Format tanggal tidak valid.'
            });
        }

        if (
            tanggal_mulai &&
            tanggal_selesai &&
            tanggal_mulai > tanggal_selesai
        ) {
            return res.status(400).json({
                message: 'Tanggal mulai tidak boleh melebihi tanggal selesai.'
            });
        }

        // Validasi kelas
        let kelasId = null;

        if (id_kelas) {
            kelasId = Number(id_kelas);

            if (!Number.isInteger(kelasId) || kelasId <= 0) {
                return res.status(400).json({
                    message: 'ID kelas tidak valid.'
                });
            }
        }

        // Kondisi filter
        let kondisi = ' WHERE 1 = 1 ';
        const values = [];

        if (tanggal_mulai) {
            kondisi += ' AND p.tanggal >= ? ';
            values.push(tanggal_mulai);
        }

        if (tanggal_selesai) {
            kondisi += ' AND p.tanggal <= ? ';
            values.push(tanggal_selesai);
        }

        if (kelasId) {
            kondisi += ' AND s.id_kelas = ? ';
            values.push(kelasId);
        }

        // Ringkasan seluruh presensi
        const [summaryRows] = await db.query(
            `SELECT
                COUNT(CASE WHEN p.status = 'Hadir' THEN 1 END) AS hadir,
                COUNT(CASE WHEN p.status = 'Sakit' THEN 1 END) AS sakit,
                COUNT(CASE WHEN p.status = 'Izin' THEN 1 END) AS izin,
                COUNT(CASE WHEN p.status = 'Alpa' THEN 1 END) AS alpa,
                COUNT(*) AS total
             FROM presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             ${kondisi}`,
            values
        );

        const summary = summaryRows[0];

        const hadir = Number(summary.hadir);
        const sakit = Number(summary.sakit);
        const izin = Number(summary.izin);
        const alpa = Number(summary.alpa);
        const total = Number(summary.total);

        const persentase = total > 0
            ? Number(((hadir / total) * 100).toFixed(2))
            : 0;

        // Rekap berdasarkan kelas
        const [kelasRows] = await db.query(
            `SELECT
                k.id_kelas,
                k.nama_kelas,
                COUNT(CASE WHEN p.status = 'Hadir' THEN 1 END) AS hadir,
                COUNT(CASE WHEN p.status = 'Sakit' THEN 1 END) AS sakit,
                COUNT(CASE WHEN p.status = 'Izin' THEN 1 END) AS izin,
                COUNT(CASE WHEN p.status = 'Alpa' THEN 1 END) AS alpa,
                COUNT(*) AS total
             FROM presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             JOIN kelas k ON s.id_kelas = k.id_kelas
             ${kondisi}
             GROUP BY k.id_kelas, k.nama_kelas
             ORDER BY k.nama_kelas ASC`,
            values
        );

        res.json({
            summary: {
                hadir,
                sakit,
                izin,
                alpa,
                total,
                persentase
            },

            perKelas: kelasRows.map(item => ({
                nama_kelas: item.nama_kelas,
                hadir: Number(item.hadir),
                sakit: Number(item.sakit),
                izin: Number(item.izin),
                alpa: Number(item.alpa),
                total: Number(item.total)
            }))
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengambil rekap presensi.'
        });
    }
});


module.exports = router;
