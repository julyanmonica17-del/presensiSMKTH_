
const express = require('express');
const db = require('../config/database');
const { verifyToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// ==========================================
// HAK AKSES WALI KELAS
// ==========================================

router.use(verifyToken, authorizeRole('Wali Kelas'));

router.use((req, res, next) => {
    if (!req.user.id_kelas) {
        return res.status(403).json({
            message: 'Akun Wali Kelas belum terhubung dengan kelas.'
        });
    }

    next();
});

// ==========================================
// DASHBOARD WALI KELAS
// ==========================================

router.get('/dashboard', async (req, res) => {
    try {
        const idKelas = req.user.id_kelas;

        const [kelas] = await db.query(
            'SELECT nama_kelas FROM kelas WHERE id_kelas = ?',
            [idKelas]
        );

        if (kelas.length === 0) {
            return res.status(404).json({
                message: 'Kelas tidak ditemukan.'
            });
        }

        const [siswa] = await db.query(
            `SELECT COUNT(*) AS total
             FROM siswa
             WHERE id_kelas = ?
             AND status_siswa = 'aktif'`,
            [idKelas]
        );

        const [presensi] = await db.query(
            `SELECT
                COUNT(*) AS total,
                SUM(status = 'Hadir') AS hadir,
                SUM(status = 'Sakit') AS sakit,
                SUM(status = 'Izin') AS izin,
                SUM(status = 'Alpa') AS alpa
             FROM presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             WHERE s.id_kelas = ?
             AND p.tanggal = CURDATE()`,
            [idKelas]
        );

        res.json({
            nama: req.user.nama_lengkap,
            namaKelas: kelas[0].nama_kelas,
            totalSiswa: siswa[0].total,
            totalPresensi: presensi[0].total || 0,
            hadir: Number(presensi[0].hadir) || 0,
            sakit: Number(presensi[0].sakit) || 0,
            izin: Number(presensi[0].izin) || 0,
            alpa: Number(presensi[0].alpa) || 0
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengambil dashboard Wali Kelas.'
        });
    }
});

// ==========================================
// REKAP PRESENSI KELAS
// ==========================================

router.get('/attendance-report', async (req, res) => {
    try {
        const idKelas = req.user.id_kelas;
        const { tanggal_mulai, tanggal_selesai } = req.query;

        if (
            tanggal_mulai &&
            tanggal_selesai &&
            tanggal_mulai > tanggal_selesai
        ) {
            return res.status(400).json({
                message: 'Tanggal mulai tidak boleh melebihi tanggal selesai.'
            });
        }

        let kondisi = 'WHERE s.id_kelas = ?';
        const values = [idKelas];

        if (tanggal_mulai) {
            kondisi += ' AND p.tanggal >= ?';
            values.push(tanggal_mulai);
        }

        if (tanggal_selesai) {
            kondisi += ' AND p.tanggal <= ?';
            values.push(tanggal_selesai);
        }

        const [rekap] = await db.query(
            `SELECT
                COUNT(*) AS total,
                SUM(p.status = 'Hadir') AS hadir,
                SUM(p.status = 'Sakit') AS sakit,
                SUM(p.status = 'Izin') AS izin,
                SUM(p.status = 'Alpa') AS alpa
             FROM presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             ${kondisi}`,
            values
        );

        const [records] = await db.query(
            `SELECT
                p.id_presensi,
                p.tanggal,
                s.nis,
                s.nama_siswa,
                p.status,
                p.keterangan
             FROM presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             ${kondisi}
             ORDER BY p.tanggal DESC, s.nama_siswa ASC`,
            values
        );

        res.json({
            summary: {
                total: rekap[0].total || 0,
                hadir: Number(rekap[0].hadir) || 0,
                sakit: Number(rekap[0].sakit) || 0,
                izin: Number(rekap[0].izin) || 0,
                alpa: Number(rekap[0].alpa) || 0
            },
            records
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengambil rekap presensi.'
        });
    }
});

module.exports = router;
