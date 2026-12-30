
const loginForm = document.getElementById('loginForm');
const message = document.getElementById('message');
const loginButton = document.getElementById('loginButton');

loginForm.addEventListener('submit', async function(event) {
    event.preventDefault();

    const username = document.getElementById('username').value;
    const password = document.getElementById('password').value;

    loginButton.disabled = true;
    loginButton.textContent = 'Memproses...';

    message.textContent = '';

    try {
        const response = await fetch('/api/auth/login', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                username: username,
                password: password
            })
        });

        const result = await response.json();

        if (!response.ok) {
            throw new Error(result.message);
        }

        message.style.color = 'green';
        message.textContent = 'Login berhasil! Mengalihkan halaman...';

        setTimeout(() => {
            switch (result.role) {
                case 'Admin':
                    window.location.href = '/admin/dashboard.html';
                    break;

                case 'Sekretaris Kelas':
                    window.location.href = '/sekretaris/dashboard.html';
                    break;

                case 'Guru Piket':
                    window.location.href = '/guru-piket/dashboard.html';
                    break;

                case 'Wali Kelas':
                    window.location.href = '/wali-kelas/dashboard.html';
                    break;

                case 'Kepala Sekolah':
                    window.location.href = '/kepala-sekolah/dashboard.html';
                    break;

                default:
                    message.style.color = 'red';
                    message.textContent = 'Role pengguna tidak dikenali.';
                    loginButton.disabled = false;
                    loginButton.textContent = 'Login';
            }
        }, 1000);

    } catch (error) {
        message.style.color = 'red';
        message.textContent = error.message;

        loginButton.disabled = false;
        loginButton.textContent = 'Login';
    }
});
