
const express = require('express');
const cookieParser = require('cookie-parser');
const db = require('./config/database');
const path = require('path');
require('dotenv').config();

// ==========================================
// IMPORT ROUTES
// ==========================================

const authRoutes = require('./routes/auth');
const adminRoutes = require('./routes/admin');
const sekretarisRoutes = require('./routes/sekretaris');
const guruPiketRoutes = require('./routes/guru-piket');
const kepalaSekolahRoutes = require('./routes/kepala-sekolah');
const waliKelasRoutes = require('./routes/wali-kelas');

// ==========================================
// IMPORT MIDDLEWARE
// ==========================================

const { verifyToken, authorizeRole } = require('./middleware/auth');

const app = express();

// ==========================================
// MIDDLEWARE UTAMA
// ==========================================

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

// ==========================================
// ROUTE API
// ==========================================

app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/sekretaris', sekretarisRoutes);
app.use('/api/guru-piket', guruPiketRoutes);
app.use('/api/kepala-sekolah', kepalaSekolahRoutes);
app.use('/api/wali-kelas', waliKelasRoutes);

// ==========================================
// HALAMAN LOGIN
// ==========================================

app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, 'views', 'login.html'));
});

// ==========================================
// TES KONEKSI DATABASE
// ==========================================

app.get('/api/health', async (req, res) => {
    try {
        const [rows] = await db.query(
            'SELECT COUNT(*) AS jumlah_role FROM roles'
        );

        res.json({
            status: 'Berhasil',
            database: 'Terhubung',
            jumlah_role: rows[0].jumlah_role
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            status: 'Gagal'
        });
    }
});

// ==========================================
// HALAMAN ADMIN
// ==========================================

app.get(
    '/admin/dashboard.html',
    verifyToken,
    authorizeRole('Admin'),
    (req, res) => {
        res.sendFile(path.join(__dirname, 'views', 'admin', 'dashboard.html'));
    }
);

app.get(
    '/admin/users.html',
    verifyToken,
    authorizeRole('Admin'),
    (req, res) => {
        res.sendFile(path.join(__dirname, 'views', 'admin', 'users.html'));
    }
);

app.get(
    '/admin/classes.html',
    verifyToken,
    authorizeRole('Admin'),
    (req, res) => {
        res.sendFile(path.join(__dirname, 'views', 'admin', 'classes.html'));
    }
);

app.get(
    '/admin/students.html',
    verifyToken,
    authorizeRole('Admin'),
    (req, res) => {
        res.sendFile(path.join(__dirname, 'views', 'admin', 'students.html'));
    }
);

app.get(
    '/admin/attendance.html',
    verifyToken,
    authorizeRole('Admin'),
    (req, res) => {
        res.sendFile(path.join(__dirname, 'views', 'admin', 'attendance.html'));
    }
);

app.get(
    '/admin/attendance-report.html',
    verifyToken,
    authorizeRole('Admin'),
    (req, res) => {
        res.sendFile(path.join(__dirname, 'views', 'admin', 'attendance-report.html'));
    }
);

// ==========================================
// HALAMAN SEKRETARIS KELAS
// ==========================================

app.get(
    '/sekretaris/attendance.html',
    verifyToken,
    authorizeRole('Sekretaris Kelas'),
    (req, res) => {
        res.sendFile(
            path.join(__dirname, 'views', 'sekretaris', 'attendance.html')
        );
    }
);

app.get(
    '/sekretaris/dashboard.html',
    verifyToken,
    authorizeRole('Sekretaris Kelas'),
    (req, res) => {
        res.sendFile(
            path.join(__dirname, 'views', 'sekretaris', 'dashboard.html')
        );
    }
);

// ==========================================
// HALAMAN GURU PIKET
// ==========================================

app.get(
    '/guru-piket/dashboard.html',
    verifyToken,
    authorizeRole('Guru Piket'),
    (req, res) => {
        res.sendFile(
            path.join(__dirname, 'views', 'guru-piket', 'dashboard.html')
        );
    }
);

// ==========================================
// HALAMAN KEPALA SEKOLAH
// ==========================================

app.get(
    '/kepala-sekolah/dashboard.html',
    verifyToken,
    authorizeRole('Kepala Sekolah'),
    (req, res) => {
        res.sendFile(
            path.join(__dirname, 'views', 'kepala-sekolah', 'dashboard.html')
        );
    }
);

// ==========================================
// HALAMAN WALI KELAS
// ==========================================

app.get(
    '/wali-kelas/dashboard.html',
    verifyToken,
    authorizeRole('Wali Kelas'),
    (req, res) => {
        res.sendFile(
            path.join(__dirname, 'views', 'wali-kelas', 'dashboard.html')
        );
    }
);

// ==========================================
// API RINGKASAN DASHBOARD ADMIN
// ==========================================

app.get(
    '/api/admin/summary',
    verifyToken,
    authorizeRole('Admin'),
    async (req, res) => {
        try {
            const [siswa] = await db.query(
                "SELECT COUNT(*) AS total FROM siswa WHERE status_siswa = 'aktif'"
            );

            const [kelas] = await db.query(
                'SELECT COUNT(*) AS total FROM kelas'
            );

            const [pengguna] = await db.query(
                "SELECT COUNT(*) AS total FROM users WHERE status_akun = 'aktif'"
            );

            const [presensi] = await db.query(
                'SELECT COUNT(*) AS total FROM presensi'
            );

            res.json({
                nama: req.user.nama_lengkap,
                totalSiswa: siswa[0].total,
                totalKelas: kelas[0].total,
                totalPengguna: pengguna[0].total,
                totalPresensi: presensi[0].total
            });

        } catch (error) {
            console.error(error);

            res.status(500).json({
                message: 'Gagal mengambil ringkasan data.'
            });
        }
    }
);

// ==========================================
// MENJALANKAN SERVER
// ==========================================

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`Server berjalan di http://localhost:${PORT}`);
});
