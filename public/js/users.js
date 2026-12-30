
const userForm = document.getElementById('userForm');
const userTable = document.getElementById('userTable');
const message = document.getElementById('message');
const roleSelect = document.getElementById('role');
const kelasSelect = document.getElementById('kelas');

// MEMUAT DATA KELAS
async function loadClasses() {
    const response = await fetch('/api/admin/classes');
    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'Gagal memuat kelas.');
    }

    kelasSelect.innerHTML = '<option value="">Pilih Kelas</option>';

    result.forEach(kelas => {
        const option = document.createElement('option');
        option.value = kelas.id_kelas;
        option.textContent = kelas.nama_kelas;
        kelasSelect.appendChild(option);
    });
}

// MEMUAT DATA AKUN
async function loadUsers() {
    try {
        const response = await fetch('/api/admin/users');
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengambil akun.');
        }

        userTable.innerHTML = '';

        if (result.length === 0) {
            userTable.innerHTML =
                '<tr><td colspan="7">Belum ada akun pengguna.</td></tr>';
            return;
        }

        result.forEach((user, index) => {
            const row = document.createElement('tr');

            const values = [
                index + 1,
                user.nama_lengkap,
                user.username,
                user.nama_role,
                user.nama_kelas || '-',
                user.status_akun
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement('td');

            // TOMBOL AKTIFKAN / NONAKTIFKAN
            const statusButton = document.createElement('button');

            statusButton.className = 'action-button status-button';
            statusButton.textContent =
                user.status_akun === 'aktif'
                    ? 'Nonaktifkan'
                    : 'Aktifkan';

            statusButton.addEventListener('click', () => {
                changeStatus(user.id_user, user.status_akun);
            });

            actionCell.appendChild(statusButton);

            // TOMBOL RESET PASSWORD
            const passwordButton = document.createElement('button');

            passwordButton.className = 'action-button';
            passwordButton.textContent = 'Reset Password';
            passwordButton.style.marginLeft = '5px';
            passwordButton.style.backgroundColor = '#285b7a';

            passwordButton.addEventListener('click', () => {
                resetPassword(user.id_user, user.nama_lengkap);
            });

            actionCell.appendChild(passwordButton);

            row.appendChild(actionCell);
            userTable.appendChild(row);
        });

    } catch (error) {
        userTable.innerHTML =
            '<tr><td colspan="7">Gagal memuat data akun.</td></tr>';

        console.error(error);
    }
}

// PENGATURAN PILIHAN KELAS
roleSelect.addEventListener('change', () => {
    const perluKelas = [
        'Sekretaris Kelas',
        'Wali Kelas'
    ].includes(roleSelect.value);

    kelasSelect.required = perluKelas;
});

// MEMBUAT AKUN BARU
userForm.addEventListener('submit', async event => {
    event.preventDefault();

    const saveButton = document.getElementById('saveButton');
    saveButton.disabled = true;

    try {
        const response = await fetch('/api/admin/users', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nama_lengkap: document.getElementById('nama').value,
                username: document.getElementById('username').value,
                password: document.getElementById('password').value,
                nama_role: roleSelect.value,
                id_kelas: kelasSelect.value || null
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        message.style.color = 'green';
        message.textContent = result.message;

        userForm.reset();
        kelasSelect.required = false;

        await loadUsers();

    } catch (error) {
        message.style.color = 'red';
        message.textContent = error.message;

    } finally {
        saveButton.disabled = false;
    }
});

// MENGAKTIFKAN / MENONAKTIFKAN AKUN
async function changeStatus(id, status) {
    const aksi = status === 'aktif'
        ? 'menonaktifkan'
        : 'mengaktifkan';

    if (!confirm(`Yakin ingin ${aksi} akun ini?`)) return;

    try {
        const response = await fetch(`/api/admin/users/${id}/status`, {
            method: 'PATCH'
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        await loadUsers();
        alert(result.message);

    } catch (error) {
        alert(error.message);
    }
}

// RESET PASSWORD AKUN
async function resetPassword(id, nama) {
    const passwordBaru = prompt(
        `Masukkan password baru untuk akun ${nama}:\n\nMinimal 8 karakter.`
    );

    if (passwordBaru === null) return;

    if (passwordBaru.length < 8) {
        alert('Password minimal 8 karakter!');
        return;
    }

    if (!confirm(`Yakin ingin mengganti password akun ${nama}?`)) {
        return;
    }

    try {
        const response = await fetch(
            `/api/admin/users/${id}/password`,
            {
                method: 'PATCH',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    password_baru: passwordBaru
                })
            }
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        alert(result.message);

    } catch (error) {
        alert(error.message);
    }
}

// LOGOUT
document.getElementById('logoutButton').addEventListener('click', async () => {
    const response = await fetch('/api/auth/logout', {
        method: 'POST'
    });

    if (response.ok) {
        window.location.href = '/';
    }
});

// INISIALISASI
async function initializePage() {
    try {
        await loadClasses();
        await loadUsers();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

initializePage();
