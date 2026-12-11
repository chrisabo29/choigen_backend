const COOKIE_NAME = 'choigen_refresh';

function cookieOptions() {
    return { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/api/v1/auth' };
}

function readRefreshCookie(req) {
    for (const part of (req.get('cookie') || '').split(';')) {
        const cookie = part.trim();
        if (cookie.startsWith(`${COOKIE_NAME}=`)) return cookie.slice(COOKIE_NAME.length + 1);
    }
    return null;
}

function setRefreshCookie(res, value, maxAge) {
    res.cookie(COOKIE_NAME, value, { ...cookieOptions(), maxAge });
}

function clearRefreshCookie(res) {
    res.clearCookie(COOKIE_NAME, cookieOptions());
}

module.exports = { readRefreshCookie, setRefreshCookie, clearRefreshCookie };
