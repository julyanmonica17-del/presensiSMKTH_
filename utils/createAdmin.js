
require('dotenv').config();

const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const db = require('../config/database');

async function createAdmin() {
    try {
        // Cari role Admin
        const [roles] = await db.query(
            'SELECT id_role FROM roles WHERE nama_role = ?',
            ['Admin']
        );

        if (roles.length === 0) {
            throw new Error('Role Admin tidak ditemukan!');
        }

        // Periksa apakah Admin sudah tersedia
        const [existing] = await db.query(
            'SELECT id_user FROM users WHERE username = ?',
            ['admin_tunas_harapan']
        );

        if (existing.length > 0) {
            console.log('Akun Admin sudah tersedia!');
            return;
        }

        // Membuat password acak
        const password = crypto.randomBytes(12).toString('base64url');

        // Hash password menggunakan bcrypt
        const passwordHash = await bcrypt.hash(password, 12);

        // Simpan akun Admin
        await db.query(
            `INSERT INTO users
            (nama_lengkap, username, password_hash, id_role)
            VALUES (?, ?, ?, ?)`,
            [
                'Admin SMK Tunas Harapan',
                'admin_tunas_harapan',
                passwordHash,
                roles[0].id_role
            ]
        );

        console.log('================================');
        console.log('AKUN ADMIN BERHASIL DIBUAT');
        console.log('Username : admin_tunas_harapan');
        console.log('Password : ' + password);
        console.log('================================');
        console.log('Simpan password ini dengan aman!');

    } catch (error) {
        console.error('Gagal membuat Admin:', error.message);
    } finally {
        await db.end();
    }
}

createAdmin();
