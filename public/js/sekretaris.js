const logoutButton = document.getElementById('logoutButton');

async function loadDashboard() {
    try {
        const response = await fetch('/api/sekretaris/dashboard');

        if (response.status === 401 || response.status === 403) {
            alert('Sesi tidak valid atau kamu tidak memiliki akses.');
            window.location.href = '/';
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message || 'Gagal mengambil data dashboard.');
        }

        document.getElementById('userName').textContent =
            result.nama || 'Sekretaris';

        document.getElementById('className').textContent =
            result.nama_kelas || 'Kelas belum terdaftar';

        document.getElementById('totalSiswa').textContent =
            result.totalSiswa ?? 0;

        document.getElementById('totalHadir').textContent =
            result.hadir ?? 0;

        document.getElementById('totalSakit').textContent =
            result.sakit ?? 0;

        document.getElementById('totalIzin').textContent =
            result.izin ?? 0;

        document.getElementById('totalAlpa').textContent =
            result.alpa ?? 0;

    } catch (error) {
        console.error('Dashboard Sekretaris:', error);
        alert(error.message);
    }
}

logoutButton.addEventListener('click', async () => {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });

        if (response.ok) {
            window.location.href = '/';
        } else {
            alert('Gagal logout. Silakan coba kembali.');
        }
    } catch (error) {
        alert('Tidak dapat terhubung ke server.');
    }
});

loadDashboard();