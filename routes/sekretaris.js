
const express = require('express');
const db = require('../config/database');
const { verifyToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

router.use(verifyToken, authorizeRole('Sekretaris Kelas'));

// ==========================================
// DASHBOARD SEKRETARIS
// ==========================================

router.get('/dashboard', async (req, res) => {
    try {
        const idKelas = req.user.id_kelas;

        if (!idKelas) {
            return res.status(400).json({
                message: 'Akun belum terhubung dengan kelas.'
            });
        }

        const [kelas] = await db.query(
            'SELECT nama_kelas FROM kelas WHERE id_kelas = ?',
            [idKelas]
        );

        if (!kelas.length) {
            return res.status(404).json({
                message: 'Kelas tidak ditemukan.'
            });
        }

        const [siswa] = await db.query(
            `SELECT COUNT(*) AS total
             FROM siswa
             WHERE id_kelas = ? AND status_siswa = 'aktif'`,
            [idKelas]
        );

        const [presensi] = await db.query(
            `SELECT
                COUNT(CASE WHEN p.status = 'Hadir' THEN 1 END) AS hadir,
                COUNT(CASE WHEN p.status = 'Sakit' THEN 1 END) AS sakit,
                COUNT(CASE WHEN p.status = 'Izin' THEN 1 END) AS izin,
                COUNT(CASE WHEN p.status = 'Alpa' THEN 1 END) AS alpa
             FROM presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             WHERE s.id_kelas = ? AND p.tanggal = CURDATE()`,
            [idKelas]
        );

        res.json({
            nama: req.user.nama_lengkap,
            nama_kelas: kelas[0].nama_kelas,
            totalSiswa: Number(siswa[0].total),
            hadir: Number(presensi[0].hadir),
            sakit: Number(presensi[0].sakit),
            izin: Number(presensi[0].izin),
            alpa: Number(presensi[0].alpa)
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengambil dashboard.'
        });
    }
});

// ==========================================
// DAFTAR SISWA KELAS SEKRETARIS
// ==========================================

router.get('/students', async (req, res) => {
    try {
        const [students] = await db.query(
            `SELECT id_siswa, nis, nama_siswa, id_kelas
             FROM siswa
             WHERE id_kelas = ?
             AND status_siswa = 'aktif'
             ORDER BY nama_siswa ASC`,
            [req.user.id_kelas]
        );

        res.json(students);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengambil data siswa.'
        });
    }
});

// ==========================================
// RIWAYAT PRESENSI
// ==========================================

router.get('/attendance', async (req, res) => {
    try {
        const { tanggal } = req.query;

        if (tanggal && !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
            return res.status(400).json({
                message: 'Format tanggal tidak valid.'
            });
        }

        let kondisi = '';
        const values = [req.user.id_kelas];

        if (tanggal) {
            kondisi = ' AND p.tanggal = ? ';
            values.push(tanggal);
        }

        const [rows] = await db.query(
            `SELECT
                p.id_presensi,
                DATE_FORMAT(p.tanggal, '%Y-%m-%d') AS tanggal,
                s.nis,
                s.nama_siswa,
                p.status,
                p.keterangan,
                u.nama_lengkap AS dicatat_oleh
             FROM presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             JOIN users u ON p.dicatat_oleh = u.id_user
             WHERE s.id_kelas = ?
             ${kondisi}
             ORDER BY p.tanggal DESC, s.nama_siswa ASC`,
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

// ==========================================
// SIMPAN PRESENSI
// ==========================================

router.post('/attendance', async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { tanggal, data_presensi } = req.body;
        const idKelas = req.user.id_kelas;

        if (!idKelas) {
            return res.status(400).json({
                message: 'Akun belum terhubung dengan kelas.'
            });
        }

        if (!tanggal || !/^\d{4}-\d{2}-\d{2}$/.test(tanggal)) {
            return res.status(400).json({
                message: 'Tanggal presensi tidak valid.'
            });
        }

        if (!Array.isArray(data_presensi) || data_presensi.length === 0) {
            return res.status(400).json({
                message: 'Data presensi belum diisi.'
            });
        }

        const validStatuses = ['Hadir', 'Sakit', 'Izin', 'Alpa'];
        const studentIds = data_presensi.map(item => Number(item.id_siswa));

        if (
            studentIds.some(id => !Number.isInteger(id) || id <= 0) ||
            new Set(studentIds).size !== studentIds.length
        ) {
            return res.status(400).json({
                message: 'Daftar siswa tidak valid atau terdapat duplikasi.'
            });
        }

        for (const item of data_presensi) {
            if (!validStatuses.includes(item.status)) {
                return res.status(400).json({
                    message: 'Status presensi tidak valid.'
                });
            }
        }

        const placeholders = studentIds.map(() => '?').join(',');

        const [students] = await connection.query(
            `SELECT id_siswa
             FROM siswa
             WHERE id_kelas = ?
             AND status_siswa = 'aktif'
             AND id_siswa IN (${placeholders})`,
            [idKelas, ...studentIds]
        );

        if (students.length !== studentIds.length) {
            return res.status(403).json({
                message: 'Ada siswa yang bukan anggota kelas kamu.'
            });
        }

        await connection.beginTransaction();

        for (const item of data_presensi) {
            await connection.query(
                `INSERT INTO presensi
                    (id_siswa, tanggal, status, keterangan, dicatat_oleh)
                 VALUES (?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    status = VALUES(status),
                    keterangan = VALUES(keterangan),
                    dicatat_oleh = VALUES(dicatat_oleh)`,
                [
                    Number(item.id_siswa),
                    tanggal,
                    item.status,
                    item.keterangan || null,
                    req.user.id_user
                ]
            );
        }

        await connection.commit();

        res.json({
            message: 'Presensi kelas berhasil disimpan!',
            jumlah: data_presensi.length
        });

    } catch (error) {
        await connection.rollback();
        console.error(error);

        res.status(500).json({
            message: 'Gagal menyimpan presensi.'
        });

    } finally {
        connection.release();
    }
});


// ==========================================
// EDIT PRESENSI
// ==========================================

router.put('/attendance/:id', async (req, res) => {
    try {
        const idPresensi = Number(req.params.id);
        const { status, keterangan } = req.body;

        const validStatuses = ['Hadir', 'Sakit', 'Izin', 'Alpa'];

        if (!Number.isInteger(idPresensi) || idPresensi <= 0) {
            return res.status(400).json({
                message: 'ID presensi tidak valid.'
            });
        }

        if (!validStatuses.includes(status)) {
            return res.status(400).json({
                message: 'Status presensi tidak valid.'
            });
        }

        const [result] = await db.query(
            `UPDATE presensi p
             JOIN siswa s ON p.id_siswa = s.id_siswa
             SET p.status = ?, p.keterangan = ?
             WHERE p.id_presensi = ?
             AND s.id_kelas = ?`,
            [
                status,
                keterangan ? String(keterangan).trim() : null,
                idPresensi,
                req.user.id_kelas
            ]
        );

        if (result.affectedRows === 0) {
            return res.status(404).json({
                message: 'Data presensi tidak ditemukan atau bukan milik kelas kamu.'
            });
        }

        res.json({
            message: 'Presensi berhasil diperbarui!'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengubah data presensi.'
        });
    }
});
router.get('/test-edit', (req, res) => {
    res.json({
        message: 'Route Sekretaris berhasil terbaca!'
    });
});

module.exports = router;
