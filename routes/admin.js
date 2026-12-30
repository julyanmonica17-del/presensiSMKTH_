
const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../config/database');
const { verifyToken, authorizeRole } = require('../middleware/auth');

const router = express.Router();

// Semua API di file ini hanya untuk Admin
router.use(verifyToken, authorizeRole('Admin'));


// ==========================================
// BAGIAN A: MANAJEMEN DATA KELAS
// ==========================================

// 1. Mengambil daftar kelas
router.get('/classes', async (req, res) => {
    try {
        const [classes] = await db.query(
            `SELECT id_kelas, nama_kelas, tingkat, jurusan, tahun_ajaran
             FROM kelas
             ORDER BY nama_kelas`
        );

        res.json(classes);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengambil data kelas.'
        });
    }
});

// 2. Menambahkan kelas baru
router.post('/classes', async (req, res) => {
    try {
        const {
            nama_kelas,
            tingkat,
            jurusan,
            tahun_ajaran
        } = req.body;

        if (!nama_kelas || !tingkat || !jurusan || !tahun_ajaran) {
            return res.status(400).json({
                message: 'Semua data kelas wajib diisi!'
            });
        }

        if (!['X', 'XI', 'XII'].includes(tingkat)) {
            return res.status(400).json({
                message: 'Tingkat kelas tidak valid.'
            });
        }

        const nama = nama_kelas.trim();
        const jur = jurusan.trim();
        const tahun = tahun_ajaran.trim();

        if (!nama || !jur || !tahun) {
            return res.status(400).json({
                message: 'Data kelas tidak boleh hanya berisi spasi.'
            });
        }

        const [existing] = await db.query(
            'SELECT id_kelas FROM kelas WHERE nama_kelas = ?',
            [nama]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'Nama kelas sudah terdaftar.'
            });
        }

        await db.query(
            `INSERT INTO kelas
            (nama_kelas, tingkat, jurusan, tahun_ajaran)
            VALUES (?, ?, ?, ?)`,
            [nama, tingkat, jur, tahun]
        );

        res.status(201).json({
            message: 'Data kelas berhasil ditambahkan!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal menambahkan data kelas.'
        });
    }
});

// 3. Mengedit data kelas
router.put('/classes/:id', async (req, res) => {
    try {
        const idKelas = Number(req.params.id);

        const {
            nama_kelas,
            tingkat,
            jurusan,
            tahun_ajaran
        } = req.body;

        if (!Number.isInteger(idKelas) || idKelas <= 0) {
            return res.status(400).json({
                message: 'ID kelas tidak valid.'
            });
        }

        if (!nama_kelas || !tingkat || !jurusan || !tahun_ajaran) {
            return res.status(400).json({
                message: 'Semua data kelas wajib diisi!'
            });
        }

        if (!['X', 'XI', 'XII'].includes(tingkat)) {
            return res.status(400).json({
                message: 'Tingkat kelas tidak valid.'
            });
        }

        const nama = nama_kelas.trim();
        const jur = jurusan.trim();
        const tahun = tahun_ajaran.trim();

        if (!nama || !jur || !tahun) {
            return res.status(400).json({
                message: 'Data kelas tidak boleh hanya berisi spasi.'
            });
        }

        const [kelas] = await db.query(
            'SELECT id_kelas FROM kelas WHERE id_kelas = ?',
            [idKelas]
        );

        if (kelas.length === 0) {
            return res.status(404).json({
                message: 'Data kelas tidak ditemukan.'
            });
        }

        const [existing] = await db.query(
            `SELECT id_kelas FROM kelas
             WHERE nama_kelas = ? AND id_kelas != ?`,
            [nama, idKelas]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'Nama kelas sudah digunakan kelas lain.'
            });
        }

        await db.query(
            `UPDATE kelas
             SET nama_kelas = ?,
                 tingkat = ?,
                 jurusan = ?,
                 tahun_ajaran = ?
             WHERE id_kelas = ?`,
            [nama, tingkat, jur, tahun, idKelas]
        );

        res.json({
            message: 'Data kelas berhasil diperbarui!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal memperbarui data kelas.'
        });
    }
});

// 4. Menghapus data kelas
router.delete('/classes/:id', async (req, res) => {
    try {
        const idKelas = Number(req.params.id);

        if (!Number.isInteger(idKelas) || idKelas <= 0) {
            return res.status(400).json({
                message: 'ID kelas tidak valid.'
            });
        }

        const [kelas] = await db.query(
            'SELECT id_kelas FROM kelas WHERE id_kelas = ?',
            [idKelas]
        );

        if (kelas.length === 0) {
            return res.status(404).json({
                message: 'Data kelas tidak ditemukan.'
            });
        }

        const [users] = await db.query(
            'SELECT COUNT(*) AS total FROM users WHERE id_kelas = ?',
            [idKelas]
        );

        const [siswa] = await db.query(
            'SELECT COUNT(*) AS total FROM siswa WHERE id_kelas = ?',
            [idKelas]
        );

        if (Number(users[0].total) > 0 || Number(siswa[0].total) > 0) {
            return res.status(409).json({
                message: 'Kelas tidak dapat dihapus karena masih digunakan oleh akun pengguna atau data siswa.'
            });
        }

        await db.query(
            'DELETE FROM kelas WHERE id_kelas = ?',
            [idKelas]
        );

        res.json({
            message: 'Data kelas berhasil dihapus!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal menghapus data kelas.'
        });
    }
});


// ==========================================
// BAGIAN B: MANAJEMEN AKUN PENGGUNA
// ==========================================

// 5. Mengambil daftar akun pengguna
router.get('/users', async (req, res) => {
    try {
        const [users] = await db.query(
            `SELECT
                u.id_user,
                u.nama_lengkap,
                u.username,
                r.nama_role,
                k.nama_kelas,
                u.status_akun
             FROM users u
             JOIN roles r ON u.id_role = r.id_role
             LEFT JOIN kelas k ON u.id_kelas = k.id_kelas
             ORDER BY u.id_user ASC`
        );

        res.json(users);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengambil daftar akun.'
        });
    }
});

// 6. Membuat akun pengguna baru
router.post('/users', async (req, res) => {
    try {
        const {
            nama_lengkap,
            username,
            password,
            nama_role,
            id_kelas
        } = req.body;

        if (!nama_lengkap || !username || !password || !nama_role) {
            return res.status(400).json({
                message: 'Semua data wajib diisi!'
            });
        }

        if (typeof password !== 'string' || password.length < 8) {
            return res.status(400).json({
                message: 'Password minimal 8 karakter.'
            });
        }

        if (![
            'Sekretaris Kelas',
            'Guru Piket',
            'Wali Kelas',
            'Kepala Sekolah'
        ].includes(nama_role)) {
            return res.status(400).json({
                message: 'Role pengguna tidak valid.'
            });
        }

        const perluKelas = [
            'Sekretaris Kelas',
            'Wali Kelas'
        ].includes(nama_role);

        if (perluKelas && !id_kelas) {
            return res.status(400).json({
                message: 'Silakan pilih kelas untuk pengguna ini.'
            });
        }

        if (!perluKelas && id_kelas) {
            return res.status(400).json({
                message: 'Role ini tidak memerlukan pilihan kelas.'
            });
        }

        const [existing] = await db.query(
            'SELECT id_user FROM users WHERE username = ?',
            [username.trim()]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'Username sudah digunakan.'
            });
        }

        const [roles] = await db.query(
            'SELECT id_role FROM roles WHERE nama_role = ?',
            [nama_role]
        );

        if (roles.length === 0) {
            return res.status(400).json({
                message: 'Role tidak ditemukan.'
            });
        }

        if (perluKelas) {
            const [classes] = await db.query(
                'SELECT id_kelas FROM kelas WHERE id_kelas = ?',
                [id_kelas]
            );

            if (classes.length === 0) {
                return res.status(400).json({
                    message: 'Kelas yang dipilih tidak ditemukan.'
                });
            }
        }

        const passwordHash = await bcrypt.hash(password, 12);

        await db.query(
            `INSERT INTO users
            (nama_lengkap, username, password_hash, id_role, id_kelas)
            VALUES (?, ?, ?, ?, ?)`,
            [
                nama_lengkap.trim(),
                username.trim(),
                passwordHash,
                roles[0].id_role,
                perluKelas ? id_kelas : null
            ]
        );

        res.status(201).json({
            message: 'Akun pengguna berhasil dibuat!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal membuat akun pengguna.'
        });
    }
});

// 7. Mengaktifkan atau menonaktifkan akun
router.patch('/users/:id/status', async (req, res) => {
    try {
        const idUser = Number(req.params.id);

        if (!Number.isInteger(idUser) || idUser <= 0) {
            return res.status(400).json({
                message: 'ID akun tidak valid.'
            });
        }

        if (idUser === Number(req.user.id_user)) {
            return res.status(400).json({
                message: 'Kamu tidak dapat menonaktifkan akun sendiri.'
            });
        }

        const [users] = await db.query(
            `SELECT u.id_user, u.status_akun, r.nama_role
             FROM users u
             JOIN roles r ON u.id_role = r.id_role
             WHERE u.id_user = ?`,
            [idUser]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: 'Akun tidak ditemukan.'
            });
        }

        if (users[0].nama_role === 'Admin') {
            return res.status(403).json({
                message: 'Status akun Admin tidak dapat diubah melalui fitur ini.'
            });
        }

        const statusBaru =
            users[0].status_akun === 'aktif' ? 'nonaktif' : 'aktif';

        await db.query(
            'UPDATE users SET status_akun = ? WHERE id_user = ?',
            [statusBaru, idUser]
        );

        res.json({
            message: `Akun berhasil ${statusBaru === 'aktif' ? 'diaktifkan' : 'dinonaktifkan'}.`
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengubah status akun.'
        });
    }
});

// 8. RESET PASSWORD AKUN PENGGUNA
router.patch('/users/:id/password', async (req, res) => {
    try {
        const idUser = Number(req.params.id);
        const { password_baru } = req.body;

        if (!Number.isInteger(idUser) || idUser <= 0) {
            return res.status(400).json({
                message: 'ID akun tidak valid.'
            });
        }

        if (
            typeof password_baru !== 'string' ||
            password_baru.length < 8
        ) {
            return res.status(400).json({
                message: 'Password baru minimal 8 karakter.'
            });
        }

        const [users] = await db.query(
            `SELECT u.id_user, r.nama_role
             FROM users u
             JOIN roles r ON u.id_role = r.id_role
             WHERE u.id_user = ?`,
            [idUser]
        );

        if (users.length === 0) {
            return res.status(404).json({
                message: 'Akun pengguna tidak ditemukan.'
            });
        }

        if (users[0].nama_role === 'Admin') {
            return res.status(403).json({
                message: 'Password akun Admin tidak dapat diubah melalui fitur ini.'
            });
        }

        const passwordHash = await bcrypt.hash(password_baru, 12);

        await db.query(
            'UPDATE users SET password_hash = ? WHERE id_user = ?',
            [passwordHash, idUser]
        );

        res.json({
            message: 'Password akun berhasil diperbarui!'
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengubah password akun.'
        });
    }
});


// ==========================================
// BAGIAN C: MANAJEMEN DATA SISWA
// ==========================================

// 9. Mengambil daftar data siswa
router.get('/students', async (req, res) => {
    try {
        const [students] = await db.query(
            `SELECT
                s.id_siswa,
                s.nis,
                s.nisn,
                s.nama_siswa,
                s.jenis_kelamin,
                s.id_kelas,
                k.nama_kelas,
                s.status_siswa
             FROM siswa s
             JOIN kelas k ON s.id_kelas = k.id_kelas
             ORDER BY s.nama_siswa ASC`
        );

        res.json(students);

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengambil data siswa.'
        });
    }
});

// 10. Menambahkan siswa baru
router.post('/students', async (req, res) => {
    try {
        const {
            nis,
            nisn,
            nama_siswa,
            jenis_kelamin,
            id_kelas
        } = req.body;

        if (!nis || !nama_siswa || !jenis_kelamin || !id_kelas) {
            return res.status(400).json({
                message: 'NIS, nama, jenis kelamin, dan kelas wajib diisi!'
            });
        }

        const nisBaru = String(nis).trim();
        const nisnBaru = nisn ? String(nisn).trim() : null;
        const namaBaru = String(nama_siswa).trim();
        const kelasId = Number(id_kelas);

        if (!nisBaru || !namaBaru) {
            return res.status(400).json({
                message: 'NIS dan nama siswa tidak boleh kosong.'
            });
        }

        if (!['L', 'P'].includes(jenis_kelamin)) {
            return res.status(400).json({
                message: 'Jenis kelamin tidak valid.'
            });
        }

        if (!Number.isInteger(kelasId) || kelasId <= 0) {
            return res.status(400).json({
                message: 'ID kelas tidak valid.'
            });
        }

        const [kelas] = await db.query(
            'SELECT id_kelas FROM kelas WHERE id_kelas = ?',
            [kelasId]
        );

        if (kelas.length === 0) {
            return res.status(404).json({
                message: 'Kelas tidak ditemukan.'
            });
        }

        const [existing] = await db.query(
            `SELECT id_siswa FROM siswa
             WHERE nis = ? OR (? IS NOT NULL AND nisn = ?)`,
            [nisBaru, nisnBaru, nisnBaru]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'NIS atau NISN sudah terdaftar.'
            });
        }

        await db.query(
            `INSERT INTO siswa
            (nis, nisn, nama_siswa, jenis_kelamin, id_kelas)
            VALUES (?, ?, ?, ?, ?)`,
            [nisBaru, nisnBaru, namaBaru, jenis_kelamin, kelasId]
        );

        res.status(201).json({
            message: 'Data siswa berhasil ditambahkan!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal menambahkan data siswa.'
        });
    }
});

// 11. Mengedit data siswa
router.put('/students/:id', async (req, res) => {
    try {
        const idSiswa = Number(req.params.id);

        const {
            nis,
            nisn,
            nama_siswa,
            jenis_kelamin,
            id_kelas
        } = req.body;

        if (!Number.isInteger(idSiswa) || idSiswa <= 0) {
            return res.status(400).json({
                message: 'ID siswa tidak valid.'
            });
        }

        if (!nis || !nama_siswa || !jenis_kelamin || !id_kelas) {
            return res.status(400).json({
                message: 'Semua data wajib diisi kecuali NISN.'
            });
        }

        const nisBaru = String(nis).trim();
        const nisnBaru = nisn ? String(nisn).trim() : null;
        const namaBaru = String(nama_siswa).trim();
        const kelasId = Number(id_kelas);

        if (!nisBaru || !namaBaru) {
            return res.status(400).json({
                message: 'NIS dan nama siswa tidak boleh kosong.'
            });
        }

        if (!['L', 'P'].includes(jenis_kelamin)) {
            return res.status(400).json({
                message: 'Jenis kelamin tidak valid.'
            });
        }

        if (!Number.isInteger(kelasId) || kelasId <= 0) {
            return res.status(400).json({
                message: 'ID kelas tidak valid.'
            });
        }

        const [students] = await db.query(
            'SELECT id_siswa FROM siswa WHERE id_siswa = ?',
            [idSiswa]
        );

        if (students.length === 0) {
            return res.status(404).json({
                message: 'Data siswa tidak ditemukan.'
            });
        }

        const [kelas] = await db.query(
            'SELECT id_kelas FROM kelas WHERE id_kelas = ?',
            [kelasId]
        );

        if (kelas.length === 0) {
            return res.status(404).json({
                message: 'Kelas tidak ditemukan.'
            });
        }

        const [existing] = await db.query(
            `SELECT id_siswa FROM siswa
             WHERE (nis = ? OR (? IS NOT NULL AND nisn = ?))
             AND id_siswa != ?`,
            [nisBaru, nisnBaru, nisnBaru, idSiswa]
        );

        if (existing.length > 0) {
            return res.status(409).json({
                message: 'NIS atau NISN sudah digunakan siswa lain.'
            });
        }

        await db.query(
            `UPDATE siswa
             SET nis = ?,
                 nisn = ?,
                 nama_siswa = ?,
                 jenis_kelamin = ?,
                 id_kelas = ?
             WHERE id_siswa = ?`,
            [
                nisBaru,
                nisnBaru,
                namaBaru,
                jenis_kelamin,
                kelasId,
                idSiswa
            ]
        );

        res.json({
            message: 'Data siswa berhasil diperbarui!'
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal memperbarui data siswa.'
        });
    }
});

// 12. Mengaktifkan atau menonaktifkan siswa
router.patch('/students/:id/status', async (req, res) => {
    try {
        const idSiswa = Number(req.params.id);

        if (!Number.isInteger(idSiswa) || idSiswa <= 0) {
            return res.status(400).json({
                message: 'ID siswa tidak valid.'
            });
        }

        const [students] = await db.query(
            'SELECT id_siswa, status_siswa FROM siswa WHERE id_siswa = ?',
            [idSiswa]
        );

        if (students.length === 0) {
            return res.status(404).json({
                message: 'Data siswa tidak ditemukan.'
            });
        }

        const statusBaru =
            students[0].status_siswa === 'aktif'
                ? 'nonaktif'
                : 'aktif';

        await db.query(
            'UPDATE siswa SET status_siswa = ? WHERE id_siswa = ?',
            [statusBaru, idSiswa]
        );

        res.json({
            message: `Siswa berhasil ${statusBaru === 'aktif' ? 'diaktifkan' : 'dinonaktifkan'}.`
        });

    } catch (error) {
        console.error(error);
        res.status(500).json({
            message: 'Gagal mengubah status siswa.'
        });
    }
});


// ==========================================
// BAGIAN D: DATA PRESENSI
// ==========================================

// 13. Mengambil data presensi berdasarkan tanggal dan kelas
router.get('/attendance', async (req, res) => {
    try {
        const { tanggal, id_kelas } = req.query;

        let query = `
            SELECT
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
        `;

        const values = [];

        if (tanggal) {
            query += ' AND p.tanggal = ?';
            values.push(tanggal);
        }

        if (id_kelas) {
            const kelasId = Number(id_kelas);

            if (!Number.isInteger(kelasId) || kelasId <= 0) {
                return res.status(400).json({
                    message: 'ID kelas tidak valid.'
                });
            }

            query += ' AND s.id_kelas = ?';
            values.push(kelasId);
        }

        query += ' ORDER BY p.tanggal DESC, s.nama_siswa ASC';

        const [attendance] = await db.query(query, values);

        res.json(attendance);

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengambil data presensi.'
        });
    }
});


// ==========================================
// 14. MENYIMPAN DATA PRESENSI SISWA
// ==========================================

router.post('/attendance', async (req, res) => {
    const connection = await db.getConnection();

    try {
        const { tanggal, id_kelas, data_presensi } = req.body;

        const kelasId = Number(id_kelas);

        if (
            !tanggal ||
            !/^\d{4}-\d{2}-\d{2}$/.test(tanggal) ||
            !Number.isInteger(kelasId) ||
            kelasId <= 0 ||
            !Array.isArray(data_presensi) ||
            data_presensi.length === 0
        ) {
            return res.status(400).json({
                message: 'Data presensi tidak lengkap atau tidak valid.'
            });
        }

        const tanggalValid = new Date(`${tanggal}T00:00:00Z`);

        if (
            Number.isNaN(tanggalValid.getTime()) ||
            tanggalValid.toISOString().slice(0, 10) !== tanggal
        ) {
            return res.status(400).json({
                message: 'Tanggal presensi tidak valid.'
            });
        }

        const statusValid = ['Hadir', 'Sakit', 'Izin', 'Alpa'];

        const idSiswa = data_presensi.map(item => Number(item.id_siswa));

        if (
            idSiswa.some(id => !Number.isInteger(id) || id <= 0) ||
            new Set(idSiswa).size !== idSiswa.length ||
            data_presensi.some(item => !statusValid.includes(item.status))
        ) {
            return res.status(400).json({
                message: 'Data siswa atau status presensi tidak valid.'
            });
        }

        await connection.beginTransaction();

        const [students] = await connection.query(
            `SELECT id_siswa
             FROM siswa
             WHERE id_kelas = ?
             AND status_siswa = 'aktif'
             AND id_siswa IN (?)`,
            [kelasId, idSiswa]
        );

        if (students.length !== idSiswa.length) {
            await connection.rollback();

            return res.status(400).json({
                message: 'Ada siswa yang tidak aktif atau bukan anggota kelas tersebut.'
            });
        }

        for (const item of data_presensi) {
            await connection.query(
                `INSERT INTO presensi
                (id_siswa, tanggal, status, keterangan, dicatat_oleh)
                VALUES (?, ?, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    status = VALUES(status),
                    keterangan = VALUES(keterangan),
                    dicatat_oleh = VALUES(dicatat_oleh),
                    updated_at = CURRENT_TIMESTAMP`,
                [
                    Number(item.id_siswa),
                    tanggal,
                    item.status,
                    item.keterangan ? String(item.keterangan).trim() : null,
                    req.user.id_user
                ]
            );
        }

        await connection.commit();

        res.json({
            message: `Presensi ${data_presensi.length} siswa berhasil disimpan!`
        });

    } catch (error) {
        await connection.rollback();

        console.error(error);

        res.status(500).json({
            message: 'Gagal menyimpan data presensi.'
        });

    } finally {
        connection.release();
    }
});


// ==========================================
// 15. REKAP DATA PRESENSI
// ==========================================

router.get('/attendance-report', async (req, res) => {
    try {
        const { tanggal_mulai, tanggal_selesai, id_kelas } = req.query;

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

        // Kondisi filter SQL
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

        // Menghitung statistik seluruh presensi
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

        // Menghitung rekap berdasarkan kelas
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

        // Mengirim hasil ke frontend
        res.json({
            summary: {
                hadir,
                sakit,
                izin,
                alpa,
                total,
                persentase
            },

            perKelas: kelasRows.map(kelas => ({
                nama_kelas: kelas.nama_kelas,
                hadir: Number(kelas.hadir),
                sakit: Number(kelas.sakit),
                izin: Number(kelas.izin),
                alpa: Number(kelas.alpa),
                total: Number(kelas.total)
            }))
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Gagal mengambil rekap data presensi.'
        });
    }
});


module.exports = router;
