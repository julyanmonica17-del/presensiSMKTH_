
const attendanceTable = document.getElementById('attendanceTable');
const tanggalFilter = document.getElementById('tanggalFilter');
const kelasFilter = document.getElementById('kelasFilter');

async function apiFetch(url, options = {}) {
    const response = await fetch(url, options);

    if (response.status === 401 || response.status === 403) {
        window.location.href = '/';
        throw new Error('Sesi login tidak valid atau akses ditolak.');
    }

    const contentType = response.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
        throw new Error(`Respons server tidak sesuai (${response.status}).`);
    }

    const result = await response.json();

    if (!response.ok) {
        throw new Error(result.message || 'Terjadi kesalahan.');
    }

    return result;
}

// ==========================================
// TANGGAL HARI INI
// ==========================================

document.getElementById('todayLabel').textContent =
    new Date().toLocaleDateString('id-ID', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric'
    });

// ==========================================
// NAVIGASI
// ==========================================

document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', event => {
        event.preventDefault();

        const sectionId = link.dataset.section;

        document.querySelectorAll('.page-section').forEach(section => {
            section.classList.add('hidden');
        });

        document.getElementById(sectionId).classList.remove('hidden');

        document.querySelectorAll('.nav-link').forEach(item => {
            item.classList.remove('active');
        });

        link.classList.add('active');

        if (sectionId === 'dashboard') {
            loadDashboard();
        }

        if (sectionId === 'history') {
            loadAttendance();
        }
    });
});

// ==========================================
// DASHBOARD
// ==========================================

async function loadDashboard() {
    try {
        const result = await apiFetch('/api/guru-piket/dashboard');

        document.getElementById('userName').textContent =
            result.nama || 'Guru Piket';

        document.getElementById('totalSiswa').textContent =
            result.totalSiswa ?? 0;

        document.getElementById('totalKelas').textContent =
            result.totalKelas ?? 0;

        document.getElementById('totalPresensi').textContent =
            result.totalPresensi ?? 0;

        document.getElementById('totalHadir').textContent =
            result.hadir ?? 0;

        document.getElementById('totalSakit').textContent =
            result.sakit ?? 0;

        document.getElementById('totalIzin').textContent =
            result.izin ?? 0;

        document.getElementById('totalAlpa').textContent =
            result.alpa ?? 0;

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

// ==========================================
// DAFTAR KELAS
// ==========================================

async function loadClasses() {
    try {
        const classes = await apiFetch('/api/guru-piket/classes');

        classes.forEach(item => {
            const option = document.createElement('option');

            option.value = item.id_kelas;
            option.textContent = item.nama_kelas;

            kelasFilter.appendChild(option);
        });

    } catch (error) {
        console.error(error);
        alert(error.message);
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

        if (kelasFilter.value) {
            params.append('id_kelas', kelasFilter.value);
        }

        const rows = await apiFetch(
            `/api/guru-piket/attendance?${params.toString()}`
        );

        attendanceTable.innerHTML = '';

        if (!rows.length) {
            attendanceTable.innerHTML =
                '<tr><td colspan="8">Belum ada data presensi.</td></tr>';
            return;
        }

        rows.forEach((item, index) => {
            const row = document.createElement('tr');

            const values = [
                index + 1,
                item.tanggal,
                item.nama_kelas,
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

            attendanceTable.appendChild(row);
        });

    } catch (error) {
        console.error(error);

        attendanceTable.innerHTML = '';

        const row = document.createElement('tr');
        const cell = document.createElement('td');

        cell.colSpan = 8;
        cell.textContent = error.message;

        row.appendChild(cell);
        attendanceTable.appendChild(row);
    }
}

// ==========================================
// FILTER
// ==========================================

document.getElementById('filterButton').addEventListener(
    'click',
    loadAttendance
);

document.getElementById('resetFilterButton').addEventListener(
    'click',
    () => {
        tanggalFilter.value = '';
        kelasFilter.value = '';

        loadAttendance();
    }
);

// ==========================================
// LOGOUT
// ==========================================

document.getElementById('logoutButton').addEventListener('click', async () => {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });

        if (response.ok) {
            window.location.href = '/';
        } else {
            alert('Gagal logout.');
        }

    } catch (error) {
        alert('Tidak dapat terhubung ke server.');
    }
});

// ==========================================
// INISIALISASI
// ==========================================

async function initializePage() {
    await loadClasses();
    await loadDashboard();
    await loadAttendance();
}

initializePage();
