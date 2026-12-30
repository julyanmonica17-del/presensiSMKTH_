
const namaWali = document.getElementById('namaWali');
const namaWaliWelcome = document.getElementById('namaWaliWelcome');
const namaKelas = document.getElementById('namaKelas');
const namaKelasSidebar = document.getElementById('namaKelasSidebar');

const dashboardSection = document.getElementById('dashboardSection');
const reportSection = document.getElementById('reportSection');

const dashboardMenu = document.getElementById('dashboardMenu');
const reportMenu = document.getElementById('reportMenu');
const pageTitle = document.getElementById('pageTitle');

const attendanceTable = document.getElementById('attendanceTable');

const tanggalMulai = document.getElementById('tanggalMulai');
const tanggalSelesai = document.getElementById('tanggalSelesai');

const filterButton = document.getElementById('filterButton');
const resetButton = document.getElementById('resetButton');
const logoutButton = document.getElementById('logoutButton');

// ==========================================
// FORMAT TANGGAL
// ==========================================

function formatTanggal(tanggal) {
    if (!tanggal) return '-';

    const bagian = String(tanggal).split('T')[0].split('-');

    if (bagian.length !== 3) return tanggal;

    return `${bagian[2]}/${bagian[1]}/${bagian[0]}`;
}

// ==========================================
// DASHBOARD
// ==========================================

async function loadDashboard() {
    try {
        const response = await fetch('/api/wali-kelas/dashboard');
        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengambil dashboard.');
        }

        namaWali.textContent = result.nama;
        namaWaliWelcome.textContent = result.nama;
        namaKelas.textContent = result.namaKelas;
        namaKelasSidebar.textContent = result.namaKelas;

        document.getElementById('totalSiswa').textContent = result.totalSiswa;
        document.getElementById('totalHadir').textContent = result.hadir;
        document.getElementById('totalSakit').textContent = result.sakit;
        document.getElementById('totalIzin').textContent = result.izin;
        document.getElementById('totalAlpa').textContent = result.alpa;

        document.getElementById('reportClassName').textContent =
            `Kelas: ${result.namaKelas}`;

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
}

// ==========================================
// REKAP PRESENSI
// ==========================================

async function loadAttendanceReport() {
    try {
        attendanceTable.innerHTML = `
            <tr><td colspan="6">Memuat data...</td></tr>
        `;

        const params = new URLSearchParams();

        if (tanggalMulai.value) {
            params.append('tanggal_mulai', tanggalMulai.value);
        }

        if (tanggalSelesai.value) {
            params.append('tanggal_selesai', tanggalSelesai.value);
        }

        const response = await fetch(
            `/api/wali-kelas/attendance-report?${params.toString()}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengambil rekap presensi.');
        }

        document.getElementById('rekapTotal').textContent =
            result.summary.total;

        document.getElementById('rekapHadir').textContent =
            result.summary.hadir;

        document.getElementById('rekapSakit').textContent =
            result.summary.sakit;

        document.getElementById('rekapIzin').textContent =
            result.summary.izin;

        document.getElementById('rekapAlpa').textContent =
            result.summary.alpa;

        if (result.records.length === 0) {
            attendanceTable.innerHTML = `
                <tr><td colspan="6">Belum ada data presensi.</td></tr>
            `;
            return;
        }

        attendanceTable.innerHTML = result.records.map((item, index) => `
            <tr>
                <td>${index + 1}</td>
                <td>${formatTanggal(item.tanggal)}</td>
                <td>${item.nis || '-'}</td>
                <td>${item.nama_siswa}</td>
                <td>${item.status}</td>
                <td>${item.keterangan || '-'}</td>
            </tr>
        `).join('');

    } catch (error) {
        console.error(error);

        attendanceTable.innerHTML = `
            <tr><td colspan="6">${error.message}</td></tr>
        `;
    }
}

// ==========================================
// NAVIGASI
// ==========================================

dashboardMenu.addEventListener('click', function(event) {
    event.preventDefault();

    dashboardSection.style.display = 'block';
    reportSection.style.display = 'none';

    dashboardMenu.classList.add('active');
    reportMenu.classList.remove('active');

    pageTitle.textContent = 'Dashboard Wali Kelas';
});

reportMenu.addEventListener('click', function(event) {
    event.preventDefault();

    dashboardSection.style.display = 'none';
    reportSection.style.display = 'block';

    reportMenu.classList.add('active');
    dashboardMenu.classList.remove('active');

    pageTitle.textContent = 'Rekap Presensi Siswa';

    loadAttendanceReport();
});

// ==========================================
// FILTER DAN RESET
// ==========================================

filterButton.addEventListener('click', function() {
    if (
        tanggalMulai.value &&
        tanggalSelesai.value &&
        tanggalMulai.value > tanggalSelesai.value
    ) {
        alert('Tanggal mulai tidak boleh melebihi tanggal selesai.');
        return;
    }

    loadAttendanceReport();
});

resetButton.addEventListener('click', function() {
    tanggalMulai.value = '';
    tanggalSelesai.value = '';

    loadAttendanceReport();
});

// ==========================================
// LOGOUT
// ==========================================

logoutButton.addEventListener('click', async function() {
    const yakin = confirm('Apakah kamu yakin ingin keluar?');

    if (!yakin) return;

    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });

        if (!response.ok) {
            throw new Error('Gagal logout.');
        }

        window.location.href = '/';

    } catch (error) {
        console.error(error);
        alert(error.message);
    }
});

// ==========================================
// JALANKAN HALAMAN
// ==========================================

loadDashboard();
