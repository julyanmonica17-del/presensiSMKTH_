
const express = require('express');
const db = require('../config/database');
const { verifyToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Semua API hanya bisa diakses Guru Piket
router.use(verifyToken, authorizeRole('Guru Piket'));

// ==========================================
// DASHBOARD GURU PIKET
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
            message: 'Gagal mengambil dashboard Guru Piket.'
        });
    }
});

// ==========================================
// DAFTAR KELAS UNTUK FILTER
// ==========================================

router.get('/classes', async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT id_kelas, nama_kelas
             FROM kelas
             ORDER BY nama_kelas ASC`
        );

        res.json(rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengambil daftar kelas.'
        });
    }
});

// ==========================================
// MELIHAT RIWAYAT PRESENSI SEMUA KELAS
// ==========================================

router.get('/attendance', async (req, res) => {
    try {
        const { tanggal, id_kelas } = req.query;

        if (tanggal && !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
            return res.status(400).json({
                message: 'Format tanggal tidak valid.'
            });
        }

        let kondisi = '';
        const values = [];

        if (tanggal) {
            kondisi += ' AND p.tanggal = ?';
            values.push(tanggal);
        }

        if (id_kelas) {
            const classId = Number(id_kelas);

            if (!Number.isInteger(classId) || classId <= 0) {
                return res.status(400).json({
                    message: 'Kelas tidak valid.'
                });
            }

            kondisi += ' AND s.id_kelas = ?';
            values.push(classId);
        }

        const [rows] = await db.query(
            `SELECT
                p.id_presensi,
                DATE_FORMAT(p.tanggal, '%Y-%m-%d') AS tanggal,
                s.nis,
                s.nama_siswa,
                k.nama_kelas,
                p.status,
                p.keterangan,
                u.nama_lengkap AS dicatat_oleh
             FROM presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             JOIN kelas k ON s.id_kelas = k.id_kelas
             JOIN users u ON p.dicatat_oleh = u.id_user
             WHERE 1 = 1
             ${kondisi}
             ORDER BY
                p.tanggal DESC,
                k.nama_kelas ASC,
                s.nama_siswa ASC`,
            values
        );

        res.json(rows);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengambil riwayat presensi.'
        });
    }
});

module.exports = router;
