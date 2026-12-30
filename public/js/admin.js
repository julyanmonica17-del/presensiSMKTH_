
async function loadDashboard() {
    try {
        const response = await fetch('/api/admin/summary');

        if (response.status === 401 || response.status === 403) {
            window.location.href = '/';
            return;
        }

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        document.getElementById('adminName').textContent = result.nama;

        document.getElementById('totalSiswa').textContent =
            result.totalSiswa;

        document.getElementById('totalKelas').textContent =
            result.totalKelas;

        document.getElementById('totalPengguna').textContent =
            result.totalPengguna;

        document.getElementById('totalPresensi').textContent =
            result.totalPresensi;

    } catch (error) {
        console.error('Gagal memuat dashboard:', error);
        alert('Gagal memuat data dashboard.');
    }
}

// Proses logout
document.getElementById('logoutButton').addEventListener('click', async () => {
    try {
        const response = await fetch('/api/auth/logout', {
            method: 'POST'
        });

        if (response.ok) {
            window.location.href = '/';
        } else {
            alert('Logout gagal. Silakan coba lagi.');
        }

    } catch (error) {
        alert('Tidak dapat terhubung ke server.');
    }
});

loadDashboard();
