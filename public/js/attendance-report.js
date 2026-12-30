
const tanggalMulai = document.getElementById('tanggalMulai');
const tanggalSelesai = document.getElementById('tanggalSelesai');
const kelasSelect = document.getElementById('kelas');
const filterButton = document.getElementById('filterButton');
const printButton = document.getElementById('printButton');
const logoutButton = document.getElementById('logoutButton');

const totalHadir = document.getElementById('totalHadir');
const totalSakit = document.getElementById('totalSakit');
const totalIzin = document.getElementById('totalIzin');
const totalAlpa = document.getElementById('totalAlpa');
const attendancePercentage = document.getElementById('attendancePercentage');
const attendanceDescription = document.getElementById('attendanceDescription');
const reportTable = document.getElementById('reportTable');

// Mengambil daftar kelas
async function loadClasses() {
    try {
        const response = await fetch('/api/admin/classes');

        if (!response.ok) {
            throw new Error('Gagal mengambil data kelas.');
        }

        const classes = await response.json();

        kelasSelect.innerHTML = '<option value="">Semua Kelas</option>';

        classes.forEach(kelas => {
            const option = document.createElement('option');
            option.value = kelas.id_kelas;
            option.textContent = kelas.nama_kelas;
            kelasSelect.appendChild(option);
        });

    } catch (error) {
        alert(error.message);
    }
}

// Mengambil data rekap presensi
async function loadReport() {
    try {
        const params = new URLSearchParams();

        if (tanggalMulai.value) {
            params.append('tanggal_mulai', tanggalMulai.value);
        }

        if (tanggalSelesai.value) {
            params.append('tanggal_selesai', tanggalSelesai.value);
        }

        if (kelasSelect.value) {
            params.append('id_kelas', kelasSelect.value);
        }

        const response = await fetch(
            `/api/admin/attendance-report?${params.toString()}`
        );

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengambil rekap presensi.');
        }

        // Statistik keseluruhan
        totalHadir.textContent = result.summary.hadir;
        totalSakit.textContent = result.summary.sakit;
        totalIzin.textContent = result.summary.izin;
        totalAlpa.textContent = result.summary.alpa;

        attendancePercentage.textContent =
            result.summary.persentase + '%';

        attendanceDescription.textContent =
            'Persentase kehadiran dari seluruh catatan presensi';

        // Rekap berdasarkan kelas
        reportTable.innerHTML = '';

        if (result.perKelas.length === 0) {
            reportTable.innerHTML = `
                <tr>
                    <td colspan="7">Belum ada data presensi.</td>
                </tr>
            `;
            return;
        }

        result.perKelas.forEach((kelas, index) => {
            const row = document.createElement('tr');

            const values = [
                index + 1,
                kelas.nama_kelas,
                kelas.hadir,
                kelas.sakit,
                kelas.izin,
                kelas.alpa,
                kelas.total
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
        alert(error.message);
    }
}

// Tombol filter
filterButton.addEventListener('click', () => {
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

// Tombol cetak
printButton.addEventListener('click', () => {
    window.print();
});

// Logout
logoutButton.addEventListener('click', async () => {
    try {
        await fetch('/api/auth/logout', {
            method: 'POST'
        });

        window.location.href = '/';
    } catch (error) {
        alert('Gagal logout.');
    }
});

// Jalankan halaman
async function initializePage() {
    await loadClasses();
    await loadReport();
}

initializePage();
