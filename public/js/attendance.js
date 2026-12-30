
const attendanceTable = document.getElementById('attendanceTable');
const tanggalInput = document.getElementById('tanggal');
const filterButton = document.getElementById('filterButton');

const tanggalPresensi = document.getElementById('tanggalInput');
const kelasInput = document.getElementById('kelasInput');
const inputAttendanceTable = document.getElementById('inputAttendanceTable');

const loadStudentsButton = document.getElementById('loadStudentsButton');
const saveAttendanceButton = document.getElementById('saveAttendanceButton');
const inputMessage = document.getElementById('inputMessage');

// Mengatur tanggal hari ini
function getToday() {
    const today = new Date();

    return new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split('T')[0];
}

tanggalInput.value = getToday();
tanggalPresensi.value = getToday();

// Mengambil daftar kelas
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

        filterKelas.innerHTML = '<option value="">Semua Kelas</option>';
        kelasInput.innerHTML = '<option value="">Pilih Kelas</option>';

        classes.forEach(kelas => {
            const optionFilter = document.createElement('option');
            optionFilter.value = kelas.id_kelas;
            optionFilter.textContent = kelas.nama_kelas;
            filterKelas.appendChild(optionFilter);

            const optionInput = document.createElement('option');
            optionInput.value = kelas.id_kelas;
            optionInput.textContent = kelas.nama_kelas;
            kelasInput.appendChild(optionInput);
        });

    } catch (error) {
        console.error(error);
        alert('Gagal memuat daftar kelas.');
    }
}

// Mengambil data riwayat presensi
async function loadAttendance() {
    try {
        attendanceTable.innerHTML = `
            <tr>
                <td colspan="8">Memuat data presensi...</td>
            </tr>
        `;

        const params = new URLSearchParams();

        if (tanggalInput.value) {
            params.append('tanggal', tanggalInput.value);
        }

        if (filterKelas.value) {
            params.append('id_kelas', filterKelas.value);
        }

        const response = await fetch(
            `/api/admin/attendance?${params.toString()}`
        );

        if (response.status === 401 || response.status === 403) {
            window.location.href = '/';
            return;
        }

        const attendances = await response.json();

        if (!response.ok) {
            throw new Error(
                attendances.message || 'Gagal mengambil data presensi.'
            );
        }

        attendanceTable.innerHTML = '';

        if (attendances.length === 0) {
            attendanceTable.innerHTML = `
                <tr>
                    <td colspan="8">Belum ada data presensi.</td>
                </tr>
            `;
            return;
        }

        attendances.forEach((presensi, index) => {
            const row = document.createElement('tr');

            const values = [
                index + 1,
                presensi.tanggal,
                presensi.nis,
                presensi.nama_siswa,
                presensi.nama_kelas,
                presensi.status,
                presensi.keterangan || '-',
                presensi.dicatat_oleh || '-'
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });

            attendanceTable.appendChild(row);
        });

    } catch (error) {
        console.error(error);

        attendanceTable.innerHTML = `
            <tr>
                <td colspan="8">Gagal memuat data presensi.</td>
            </tr>
        `;
    }
}

// Menampilkan daftar siswa berdasarkan kelas
async function loadStudentsForAttendance() {
    const idKelas = kelasInput.value;
    const tanggal = tanggalPresensi.value;

    inputMessage.textContent = '';

    if (!tanggal || !idKelas) {
        inputMessage.style.color = 'red';
        inputMessage.textContent = 'Pilih tanggal dan kelas terlebih dahulu.';
        return;
    }

    loadStudentsButton.disabled = true;
    loadStudentsButton.textContent = 'Memuat...';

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

        const filteredStudents = students.filter(siswa =>
            Number(siswa.id_kelas) === Number(idKelas) &&
            siswa.status_siswa === 'aktif'
        );

        inputAttendanceTable.innerHTML = '';

        if (filteredStudents.length === 0) {
            inputAttendanceTable.innerHTML = `
                <tr>
                    <td colspan="5">Tidak ada siswa aktif di kelas ini.</td>
                </tr>
            `;

            saveAttendanceButton.disabled = true;
            return;
        }

        filteredStudents.forEach((siswa, index) => {
            const row = document.createElement('tr');

            const numberCell = document.createElement('td');
            numberCell.textContent = index + 1;

            const nisCell = document.createElement('td');
            nisCell.textContent = siswa.nis;

            const nameCell = document.createElement('td');
            nameCell.textContent = siswa.nama_siswa;

            const statusCell = document.createElement('td');

            const statusSelect = document.createElement('select');
            statusSelect.className = 'status-presensi';
            statusSelect.dataset.idSiswa = siswa.id_siswa;

            ['Hadir', 'Sakit', 'Izin', 'Alpa'].forEach(status => {
                const option = document.createElement('option');
                option.value = status;
                option.textContent = status;
                statusSelect.appendChild(option);
            });

            statusCell.appendChild(statusSelect);

            const descriptionCell = document.createElement('td');

            const descriptionInput = document.createElement('input');
            descriptionInput.type = 'text';
            descriptionInput.className = 'keterangan-presensi';
            descriptionInput.placeholder = 'Keterangan (opsional)';
            descriptionInput.dataset.idSiswa = siswa.id_siswa;

            descriptionCell.appendChild(descriptionInput);

            row.append(
                numberCell,
                nisCell,
                nameCell,
                statusCell,
                descriptionCell
            );

            inputAttendanceTable.appendChild(row);
        });

        saveAttendanceButton.disabled = false;

        inputMessage.style.color = 'green';
        inputMessage.textContent =
            `${filteredStudents.length} siswa berhasil ditampilkan.`;

    } catch (error) {
        console.error(error);

        inputMessage.style.color = 'red';
        inputMessage.textContent = error.message;

        saveAttendanceButton.disabled = true;

    } finally {
        loadStudentsButton.disabled = false;
        loadStudentsButton.textContent = 'Tampilkan Siswa';
    }
}

// Menyimpan data presensi
async function saveAttendance() {
    const tanggal = tanggalPresensi.value;
    const idKelas = kelasInput.value;

    const statusElements = document.querySelectorAll('.status-presensi');
    const keteranganElements = document.querySelectorAll('.keterangan-presensi');

    if (statusElements.length === 0) {
        alert('Tampilkan daftar siswa terlebih dahulu.');
        return;
    }

    const dataPresensi = Array.from(statusElements).map((element, index) => ({
        id_siswa: Number(element.dataset.idSiswa),
        status: element.value,
        keterangan: keteranganElements[index].value.trim()
    }));

    const yakin = confirm(
        `Simpan presensi untuk ${dataPresensi.length} siswa pada tanggal ${tanggal}?`
    );

    if (!yakin) return;

    saveAttendanceButton.disabled = true;
    saveAttendanceButton.textContent = 'Menyimpan...';

    try {
        const response = await fetch('/api/admin/attendance', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                tanggal,
                id_kelas: Number(idKelas),
                data_presensi: dataPresensi
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal menyimpan presensi.');
        }

        alert(result.message);

        tanggalInput.value = tanggal;
        filterKelas.value = idKelas;

        await loadAttendance();

    } catch (error) {
        console.error(error);
        alert(error.message);

    } finally {
        saveAttendanceButton.disabled = false;
        saveAttendanceButton.textContent = 'Simpan Presensi';
    }
}

// Tombol-tombol halaman
loadStudentsButton.addEventListener('click', loadStudentsForAttendance);

saveAttendanceButton.addEventListener('click', saveAttendance);

filterButton.addEventListener('click', loadAttendance);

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

// Menjalankan halaman
async function initializePage() {
    await loadClasses();
    await loadAttendance();
}

initializePage();
