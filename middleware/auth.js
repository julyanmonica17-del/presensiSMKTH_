
const jwt = require('jsonwebtoken');

// Memeriksa apakah pengguna sudah login
function verifyToken(req, res, next) {
    const token = req.cookies.token;

    if (!token) {
        return res.status(401).json({
            message: 'Silakan login terlebih dahulu!'
        });
    }

    try {
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET
        );

        req.user = decoded;
        next();

    } catch (error) {
        return res.status(401).json({
            message: 'Sesi login tidak valid atau sudah berakhir.'
        });
    }
}

// Memeriksa hak akses berdasarkan role
function authorizeRole(...roles) {
    return (req, res, next) => {
        if (!roles.includes(req.user.nama_role)) {
            return res.status(403).json({
                message: 'Kamu tidak memiliki hak akses!'
            });
        }

        next();
    };
}

module.exports = {
    verifyToken,
    authorizeRole
};
