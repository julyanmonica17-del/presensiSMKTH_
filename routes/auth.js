const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/database');

const router = express.Router();

// ==========================================
// PROSES LOGIN
// ==========================================

router.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;

        if (!username || !password) {
            return res.status(400).json({
                message: 'Username dan password wajib diisi!'
            });
        }

        const [users] = await db.query(
            `SELECT
                users.*,
                roles.nama_role,
                kelas.nama_kelas
             FROM users
             JOIN roles ON users.id_role = roles.id_role
             LEFT JOIN kelas ON users.id_kelas = kelas.id_kelas
             WHERE users.username = ?
             LIMIT 1`,
            [username]
        );

        if (users.length === 0) {
            return res.status(401).json({
                message: 'Username atau password salah!'
            });
        }

        const user = users[0];

        if (user.status_akun !== 'aktif') {
            return res.status(403).json({
                message: 'Akun kamu sedang dinonaktifkan!'
            });
        }

        const passwordCocok = await bcrypt.compare(
            password,
            user.password_hash
        );

        if (!passwordCocok) {
            return res.status(401).json({
                message: 'Username atau password salah!'
            });
        }

        // TOKEN LOGIN
        const token = jwt.sign(
            {
                id_user: user.id_user,
                nama_lengkap: user.nama_lengkap,
                username: user.username,
                nama_role: user.nama_role,
                id_kelas: user.id_kelas
            },
            process.env.JWT_SECRET,
            { expiresIn: '8h' }
        );

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: 'lax',
            maxAge: 8 * 60 * 60 * 1000
        });

        res.json({
            message: 'Login berhasil!',
            nama: user.nama_lengkap,
            role: user.nama_role,
            id_kelas: user.id_kelas,
            nama_kelas: user.nama_kelas
        });

    } catch (error) {
        console.error(error);

        res.status(500).json({
            message: 'Terjadi kesalahan pada server.'
        });
    }
});

// ==========================================
// PROSES LOGOUT
// ==========================================

router.post('/logout', (req, res) => {
    res.clearCookie('token', {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax'
    });

    res.json({
        message: 'Berhasil logout!'
    });
});

module.exports = router;