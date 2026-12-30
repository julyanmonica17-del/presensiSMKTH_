
const studentForm = document.getElementById('studentForm');
const studentTable = document.getElementById('studentTable');
const message = document.getElementById('message');
const saveButton = document.getElementById('saveButton');
const classSelect = document.getElementById('kelas');

// Mengambil daftar kelas dari database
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

        classSelect.innerHTML = '<option value="">Pilih Kelas</option>';

        classes.forEach(kelas => {
            const option = document.createElement('option');
            option.value = kelas.id_kelas;
            option.textContent = kelas.nama_kelas;
            classSelect.appendChild(option);
        });

    } catch (error) {
        console.error(error);
        message.style.color = 'red';
        message.textContent = 'Gagal memuat daftar kelas.';
    }
}

// Mengambil dan menampilkan data siswa
async function loadStudents() {
    try {
        const response = await fetch('/api/admin/students');

        if (response.status === 401 || response.status === 403) {
            window.location.href = '/';
            return;
        }

        const students = await response.json();

        if (!response.ok) {
            throw new Error(students.message || 'Gagal mengambil data siswa.');
        }

        studentTable.innerHTML = '';

        if (students.length === 0) {
            studentTable.innerHTML = `
                <tr>
                    <td colspan="8">Belum ada data siswa.</td>
                </tr>
            `;
            return;
        }

        students.forEach((siswa, index) => {
            const row = document.createElement('tr');

            const values = [
                index + 1,
                siswa.nis,
                siswa.nisn || '-',
                siswa.nama_siswa,
                siswa.jenis_kelamin === 'L' ? 'Laki-laki' : 'Perempuan',
                siswa.nama_kelas
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });

            const statusCell = document.createElement('td');
            statusCell.textContent = siswa.status_siswa;
            statusCell.className =
                siswa.status_siswa === 'aktif'
                    ? 'status-aktif'
                    : 'status-nonaktif';

            row.appendChild(statusCell);

            const actionCell = document.createElement('td');

            const editButton = document.createElement('button');
            editButton.textContent = 'Edit';
            editButton.className = 'action-button edit-button';
            editButton.addEventListener('click', () => editStudent(siswa));

            const statusButton = document.createElement('button');
            statusButton.textContent =
                siswa.status_siswa === 'aktif'
                    ? 'Nonaktifkan'
                    : 'Aktifkan';

            statusButton.className = 'action-button status-button';
            statusButton.addEventListener('click', () => toggleStudentStatus(siswa.id_siswa));

            actionCell.append(editButton, statusButton);
            row.appendChild(actionCell);

            studentTable.appendChild(row);
        });

    } catch (error) {
        console.error(error);

        studentTable.innerHTML = `
            <tr>
                <td colspan="8">Gagal memuat data siswa.</td>
            </tr>
        `;
    }
}

// Menambahkan siswa baru
studentForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const dataSiswa = {
        nis: document.getElementById('nis').value.trim(),
        nisn: document.getElementById('nisn').value.trim(),
        nama_siswa: document.getElementById('namaSiswa').value.trim(),
        jenis_kelamin: document.getElementById('jenisKelamin').value,
        id_kelas: classSelect.value
    };

    saveButton.disabled = true;
    saveButton.textContent = 'Menyimpan...';
    message.textContent = '';

    try {
        const response = await fetch('/api/admin/students', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(dataSiswa)
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal menambahkan siswa.');
        }

        message.style.color = 'green';
        message.textContent = result.message;

        studentForm.reset();

        await loadStudents();

    } catch (error) {
        message.style.color = 'red';
        message.textContent = error.message;

    } finally {
        saveButton.disabled = false;
        saveButton.textContent = 'Simpan Siswa';
    }
});

// Mengedit data siswa
async function editStudent(siswa) {
    const nis = prompt('NIS:', siswa.nis);
    if (nis === null) return;

    const nisn = prompt('NISN (kosongkan jika tidak ada):', siswa.nisn || '');
    if (nisn === null) return;

    const nama = prompt('Nama siswa:', siswa.nama_siswa);
    if (nama === null) return;

    const jenisKelamin = prompt(
        'Jenis kelamin (L untuk laki-laki, P untuk perempuan):',
        siswa.jenis_kelamin
    );

    if (jenisKelamin === null) return;

    const kelas = prompt(
        'Masukkan ID kelas:',
        siswa.id_kelas
    );

    if (kelas === null) return;

    try {
        const response = await fetch(`/api/admin/students/${siswa.id_siswa}`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                nis: nis.trim(),
                nisn: nisn.trim(),
                nama_siswa: nama.trim(),
                jenis_kelamin: jenisKelamin.trim().toUpperCase(),
                id_kelas: kelas.trim()
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengedit data siswa.');
        }

        alert(result.message);
        loadStudents();

    } catch (error) {
        alert(error.message);
    }
}

// Mengaktifkan atau menonaktifkan siswa
async function toggleStudentStatus(id) {
    const yakin = confirm('Apakah kamu yakin ingin mengubah status siswa?');

    if (!yakin) return;

    try {
        const response = await fetch(`/api/admin/students/${id}/status`, {
            method: 'PATCH'
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengubah status siswa.');
        }

        alert(result.message);
        loadStudents();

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

// Menjalankan fungsi saat halaman dibuka
async function initializePage() {
    await loadClasses();
    await loadStudents();
}

initializePage();
