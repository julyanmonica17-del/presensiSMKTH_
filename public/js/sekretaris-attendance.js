
const attendanceTable = document.getElementById('attendanceTable');
const inputAttendanceTable = document.getElementById('inputAttendanceTable');

const tanggalInput = document.getElementById('tanggalInput');
const tanggalFilter = document.getElementById('tanggalFilter');

const loadStudentsButton = document.getElementById('loadStudentsButton');
const saveAttendanceButton = document.getElementById('saveAttendanceButton');

const inputMessage = document.getElementById('inputMessage');

let dashboardData = null;

// ==========================================
// TANGGAL HARI INI
// ==========================================

function getToday() {
    const today = new Date();

    return new Date(
        today.getTime() - today.getTimezoneOffset() * 60000
    ).toISOString().split('T')[0];
}

tanggalInput.value = getToday();

// ==========================================
// FUNGSI API
// ==========================================

async function apiFetch(url, options = {}) {
    const response = await fetch(url, options);

    if (response.status === 401 || response.status === 403) {
        window.location.href = '/';
        throw new Error('Sesi tidak valid atau kamu tidak memiliki akses.');
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'Terjadi kesalahan.');
    }

    return result;
}

// ==========================================
// DASHBOARD SEKRETARIS
// ==========================================

async function loadDashboardInfo() {
    dashboardData = await apiFetch('/api/sekretaris/dashboard');

    document.getElementById('userName').textContent =
        dashboardData.nama;

    document.getElementById('className').textContent =
        dashboardData.nama_kelas;

    document.getElementById('kelasInput').value =
        dashboardData.nama_kelas;
}

// ==========================================
// MENAMPILKAN DAFTAR SISWA
// ==========================================

async function loadStudents() {
    if (!tanggalInput.value) {
        alert('Pilih tanggal presensi terlebih dahulu.');
        return;
    }

    loadStudentsButton.disabled = true;
    loadStudentsButton.textContent = 'Memuat...';
    saveAttendanceButton.disabled = true;

    try {
        const students = await apiFetch('/api/sekretaris/students');

        inputAttendanceTable.innerHTML = '';

        if (students.length === 0) {
            inputAttendanceTable.innerHTML =
                '<tr><td colspan="5">Belum ada siswa aktif.</td></tr>';
            return;
        }

        students.forEach((student, index) => {
            const row = document.createElement('tr');

            const number = document.createElement('td');
            number.textContent = index + 1;

            const nis = document.createElement('td');
            nis.textContent = student.nis;

            const name = document.createElement('td');
            name.textContent = student.nama_siswa;

            const statusCell = document.createElement('td');
            const status = document.createElement('select');

            status.className = 'status-presensi';
            status.dataset.idSiswa = student.id_siswa;

            ['Hadir', 'Sakit', 'Izin', 'Alpa'].forEach(value => {
                const option = document.createElement('option');
                option.value = value;
                option.textContent = value;
                status.appendChild(option);
            });

            statusCell.appendChild(status);

            const noteCell = document.createElement('td');
            const note = document.createElement('input');

            note.type = 'text';
            note.className = 'keterangan-presensi';
            note.placeholder = 'Keterangan opsional';

            noteCell.appendChild(note);

            row.append(number, nis, name, statusCell, noteCell);
            inputAttendanceTable.appendChild(row);
        });

        inputMessage.style.color = 'green';
        inputMessage.textContent =
            `${students.length} siswa berhasil dimuat.`;

        saveAttendanceButton.disabled = false;

    } catch (error) {
        inputMessage.style.color = 'red';
        inputMessage.textContent = error.message;

    } finally {
        loadStudentsButton.disabled = false;
        loadStudentsButton.textContent = 'Tampilkan Siswa';
    }
}

// ==========================================
// SIMPAN PRESENSI
// ==========================================

async function saveAttendance() {
    const statusElements =
        document.querySelectorAll('.status-presensi');

    const noteElements =
        document.querySelectorAll('.keterangan-presensi');

    if (!statusElements.length) {
        alert('Tampilkan daftar siswa terlebih dahulu.');
        return;
    }

    const dataPresensi = Array.from(statusElements).map((element, index) => ({
        id_siswa: Number(element.dataset.idSiswa),
        status: element.value,
        keterangan: noteElements[index].value.trim()
    }));

    if (!confirm(
        `Simpan presensi ${dataPresensi.length} siswa pada ${tanggalInput.value}?`
    )) {
        return;
    }

    saveAttendanceButton.disabled = true;
    saveAttendanceButton.textContent = 'Menyimpan...';

    try {
        const result = await apiFetch('/api/sekretaris/attendance', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                tanggal: tanggalInput.value,
                data_presensi: dataPresensi
            })
        });

        alert(result.message);

        tanggalFilter.value = tanggalInput.value;

        await loadAttendance();

    } catch (error) {
        alert(error.message);

    } finally {
        saveAttendanceButton.disabled = false;
        saveAttendanceButton.textContent = 'Simpan Presensi';
    }
}

// ==========================================
// RIWAYAT PRESENSI
// ==========================================

async function loadAttendance() {
    attendanceTable.innerHTML =
        '<tr><td colspan="8">Memuat data...</td></tr>';

    try {
        const params = new URLSearchParams();

        if (tanggalFilter.value) {
            params.append('tanggal', tanggalFilter.value);
        }

        const rows = await apiFetch(
            `/api/sekretaris/attendance?${params.toString()}`
        );

        attendanceTable.innerHTML = '';

        if (!rows.length) {
            attendanceTable.innerHTML =
                '<tr><td colspan="8">Belum ada riwayat presensi.</td></tr>';
            return;
        }

        rows.forEach((item, index) => {
            const row = document.createElement('tr');

            const values = [
                index + 1,
                item.tanggal,
                item.nis,
                item.nama_siswa,
                item.status,
                item.keterangan || '-',
                item.dicatat_oleh || '-'
            ];

            values.forEach(value => {
                const cell = document.createElement('td');
                cell.textContent = value;
                row.appendChild(cell);
            });

            // Tombol Edit
            const actionCell = document.createElement('td');

            const editButton = document.createElement('button');
            editButton.textContent = 'Edit';
            editButton.className = 'edit-attendance-button';
            editButton.dataset.id = item.id_presensi;

            actionCell.appendChild(editButton);
            row.appendChild(actionCell);

            attendanceTable.appendChild(row);
        });

    } catch (error) {
        attendanceTable.innerHTML =
            '<tr><td colspan="8">Gagal memuat: ' +
            error.message +
            '</td></tr>';
    }
}

// ==========================================
// EDIT PRESENSI
// ==========================================

async function editAttendance(id) {
    try {
        const status = prompt(
            'Masukkan status baru:\nHadir / Sakit / Izin / Alpa'
        );

        if (status === null) return;

        const statusValid = ['Hadir', 'Sakit', 'Izin', 'Alpa'];
        const statusBaru = status.trim();

        if (!statusValid.includes(statusBaru)) {
            alert('Status tidak valid. Gunakan Hadir, Sakit, Izin, atau Alpa.');
            return;
        }

        const keterangan = prompt(
            'Masukkan keterangan baru (kosongkan jika tidak ada):'
        );

        if (keterangan === null) return;

        if (!confirm('Simpan perubahan presensi ini?')) return;

        const result = await apiFetch(
            `/api/sekretaris/attendance/${id}`,
            {
                method: 'PUT',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    status: statusBaru,
                    keterangan: keterangan.trim()
                })
            }
        );

        alert(result.message);

        await loadAttendance();

    } catch (error) {
        alert(error.message);
    }
}

// ==========================================
// EVENT TOMBOL EDIT
// ==========================================

attendanceTable.addEventListener('click', event => {
    const button = event.target.closest('.edit-attendance-button');

    if (!button) return;

    editAttendance(button.dataset.id);
});

// ==========================================
// EVENT TOMBOL HALAMAN
// ==========================================

loadStudentsButton.addEventListener('click', loadStudents);

saveAttendanceButton.addEventListener('click', saveAttendance);

document.getElementById('filterButton').addEventListener(
    'click',
    loadAttendance
);

document.getElementById('resetFilterButton').addEventListener(
    'click',
    () => {
        tanggalFilter.value = '';
        loadAttendance();
    }
);

tanggalInput.addEventListener('change', () => {
    inputAttendanceTable.innerHTML =
        '<tr><td colspan="5">Klik Tampilkan Siswa untuk memuat ulang.</td></tr>';

    saveAttendanceButton.disabled = true;
});

// ==========================================
// LOGOUT
// ==========================================

document.getElementById('logoutButton').addEventListener('click', async () => {
    try {
        await fetch('/api/auth/logout', {
            method: 'POST'
        });

        window.location.href = '/';

    } catch (error) {
        alert('Gagal logout.');
    }
});

// ==========================================
// MENJALANKAN HALAMAN
// ==========================================

async function initializePage() {
    try {
        await loadDashboardInfo();
        await loadStudents();
        await loadAttendance();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

initializePage();
