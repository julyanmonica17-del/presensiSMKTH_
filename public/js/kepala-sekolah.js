
const tanggalMulai = document.getElementById('tanggalMulai');
const tanggalSelesai = document.getElementById('tanggalSelesai');
const kelasFilter = document.getElementById('kelasFilter');
const reportTable = document.getElementById('reportTable');


// ==========================================
// FUNGSI MENGAMBIL DATA API
// ==========================================

async function apiFetch(url) {
    const response = await fetch(url);

    if (response.status === 401 || response.status === 403) {
        window.location.href = '/';
        throw new Error('Sesi login tidak valid atau akses ditolak.');
    }

    const contentType = response.headers.get('content-type') || '';

    if (!contentType.includes('application/json')) {
        throw new Error('Respons server tidak sesuai.');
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

        if (sectionId === 'report') {
            loadReport();
        }
    });
});


// ==========================================
// DASHBOARD
// ==========================================

async function loadDashboard() {
    try {
        const result = await apiFetch('/api/kepala-sekolah/dashboard');

        document.getElementById('userName').textContent =
            result.nama || 'Kepala Sekolah';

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
    const classes = await apiFetch('/api/kepala-sekolah/classes');

    kelasFilter.innerHTML = '<option value="">Semua Kelas</option>';

    classes.forEach(item => {
        const option = document.createElement('option');

        option.value = item.id_kelas;
        option.textContent = item.nama_kelas;

        kelasFilter.appendChild(option);
    });
}


// ==========================================
// REKAP PRESENSI
// ==========================================

async function loadReport() {
    reportTable.innerHTML =
        '<tr><td colspan="7">Memuat data...</td></tr>';

    try {
        const params = new URLSearchParams();

        if (tanggalMulai.value) {
            params.append('tanggal_mulai', tanggalMulai.value);
        }

        if (tanggalSelesai.value) {
            params.append('tanggal_selesai', tanggalSelesai.value);
        }

        if (kelasFilter.value) {
            params.append('id_kelas', kelasFilter.value);
        }

        const result = await apiFetch(
            `/api/kepala-sekolah/attendance-report?${params.toString()}`
        );

        // RINGKASAN
        document.getElementById('reportTotal').textContent =
            result.summary.total;

        document.getElementById('reportHadir').textContent =
            result.summary.hadir;

        document.getElementById('reportSakit').textContent =
            result.summary.sakit;

        document.getElementById('reportIzin').textContent =
            result.summary.izin;

        document.getElementById('reportAlpa').textContent =
            result.summary.alpa;

        document.getElementById('reportPersentase').textContent =
            `${result.summary.persentase}%`;

        // TABEL PER KELAS
        reportTable.innerHTML = '';

        if (result.perKelas.length === 0) {
            reportTable.innerHTML =
                '<tr><td colspan="7">Belum ada data presensi.</td></tr>';

            return;
        }

        result.perKelas.forEach((item, index) => {
            const row = document.createElement('tr');

            const values = [
                index + 1,
                item.nama_kelas,
                item.hadir,
                item.sakit,
                item.izin,
                item.alpa,
                item.total
            ];

            values.forEach(value => {
                const cell = document.createElement('td');

                cell.textContent = value;
                row.appendChild(cell);
            });

            reportTable.appendChild(row);
        });

    } catch (error) {
        console.error(error);

        reportTable.innerHTML =
            `<tr><td colspan="7">${error.message}</td></tr>`;

        alert(error.message);
    }
}


// ==========================================
// FILTER
// ==========================================

document.getElementById('filterButton').addEventListener('click', () => {
    if (
        tanggalMulai.value &&
        tanggalSelesai.value &&
        tanggalMulai.value > tanggalSelesai.value
    ) {
        alert('Tanggal mulai tidak boleh melebihi tanggal selesai.');
        return;
    }

    loadReport();
});

document.getElementById('resetFilterButton').addEventListener('click', () => {
    tanggalMulai.value = '';
    tanggalSelesai.value = '';
    kelasFilter.value = '';

    loadReport();
});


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
    try {
        await loadClasses();
        await loadDashboard();
        await loadReport();

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

initializePage();
