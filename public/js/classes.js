
const classForm = document.getElementById('classForm');
const classTable = document.getElementById('classTable');
const message = document.getElementById('message');
const saveButton = document.getElementById('saveButton');

// Mengambil dan menampilkan data kelas
async function loadClasses() {
    try {
        const response = await fetch('/api/admin/classes');

        if (response.status === 401 || response.status === 403) {
            window.location.href = '/';
            return;
        }

        const classes = await response.json();

        if (!response.ok) {
            throw new Error(classes.message || 'Gagal mengambil data kelas.');
        }

        classTable.innerHTML = '';

        if (classes.length === 0) {
            classTable.innerHTML = `
                <tr>
                    <td colspan="6">Belum ada data kelas.</td>
                </tr>
            `;
            return;
        }

        classes.forEach((kelas, index) => {
            const row = document.createElement('tr');

            const values = [
                index + 1,
                kelas.nama_kelas,
                kelas.tingkat,
                kelas.jurusan,
                kelas.tahun_ajaran
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });

            const actionCell = document.createElement('td');

            const editButton = document.createElement('button');
            editButton.textContent = 'Edit';
            editButton.className = 'action-button edit-button';
            editButton.addEventListener('click', () => editClass(kelas));

            const deleteButton = document.createElement('button');
            deleteButton.textContent = 'Hapus';
            deleteButton.className = 'action-button delete-button';
            deleteButton.addEventListener('click', () => deleteClass(kelas.id_kelas));

            actionCell.append(editButton, deleteButton);
            row.appendChild(actionCell);

            classTable.appendChild(row);
        });

    } catch (error) {
        console.error(error);
        classTable.innerHTML = `
            <tr>
                <td colspan="6">Gagal memuat data kelas.</td>
            </tr>
        `;
    }
}

// Menambahkan data kelas
classForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const dataKelas = {
        nama_kelas: document.getElementById('namaKelas').value.trim(),
        tingkat: document.getElementById('tingkat').value,
        jurusan: document.getElementById('jurusan').value.trim(),
        tahun_ajaran: document.getElementById('tahunAjaran').value.trim()
    };

    saveButton.disabled = true;
    saveButton.textContent = 'Menyimpan...';
    message.textContent = '';

    try {
        const response = await fetch('/api/admin/classes', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dataKelas)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal menyimpan kelas.');
        }

        message.style.color = 'green';
        message.textContent = result.message;

        classForm.reset();
        await loadClasses();

    } catch (error) {
        message.style.color = 'red';
        message.textContent = error.message;
    } finally {
        saveButton.disabled = false;
        saveButton.textContent = 'Simpan Kelas';
    }
});

// Mengedit data kelas
async function editClass(kelas) {
    const nama = prompt('Nama kelas:', kelas.nama_kelas);
    if (nama === null) return;

    const tingkat = prompt('Tingkat (X, XI, XII):', kelas.tingkat);
    if (tingkat === null) return;

    const jurusan = prompt('Jurusan:', kelas.jurusan);
    if (jurusan === null) return;

    const tahun = prompt('Tahun ajaran:', kelas.tahun_ajaran);
    if (tahun === null) return;

    try {
        const response = await fetch(`/api/admin/classes/${kelas.id_kelas}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nama_kelas: nama.trim(),
                tingkat: tingkat.trim(),
                jurusan: jurusan.trim(),
                tahun_ajaran: tahun.trim()
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengubah data kelas.');
        }

        alert(result.message);
        loadClasses();

    } catch (error) {
        alert(error.message);
    }
}

// Menghapus data kelas
async function deleteClass(id) {
    const yakin = confirm('Apakah kamu yakin ingin menghapus kelas ini?');

    if (!yakin) return;

    try {
        const response = await fetch(`/api/admin/classes/${id}`, {
            method: 'DELETE'
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal menghapus kelas.');
        }

        alert(result.message);
        loadClasses();

    } catch (error) {
        alert(error.message);
    }
}

// Logout
document.getElementById('logoutButton').addEventListener('click', async () => {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });

        if (response.ok) {
            window.location.href = '/';
        } else {
            alert('Logout gagal.');
        }
    } catch (error) {
        alert('Tidak dapat terhubung ke server.');
    }
});

// Jalankan saat halaman dibuka
loadClasses();
