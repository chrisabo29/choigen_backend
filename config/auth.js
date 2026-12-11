const ACCESS_SECONDS = 15 * 60;
const REFRESH_SECONDS = 7 * 24 * 60 * 60;
const OTP_SECONDS = 5 * 60;
const OTP_RESEND_SECONDS = 60;
const OTP_ATTEMPTS = 5;
const ISSUER = 'choigen-api';
const AUDIENCE = 'choigen-web';

function assertAuthConfig(env = process.env) {
    const { JWT_ACCESS_SECRET, AUTH_HMAC_SECRET, FRONTEND_ORIGIN, NODE_ENV } = env;
    if (Buffer.byteLength(JWT_ACCESS_SECRET || '') < 32 ||
        Buffer.byteLength(AUTH_HMAC_SECRET || '') < 32 ||
        JWT_ACCESS_SECRET === AUTH_HMAC_SECRET) {
        throw new Error('Configure two distinct auth secrets of at least 32 bytes');
    }
    if (FRONTEND_ORIGIN) {
        const origin = URL.canParse(FRONTEND_ORIGIN) ? new URL(FRONTEND_ORIGIN) : null;
        if (!origin || origin.origin !== FRONTEND_ORIGIN || !['http:', 'https:'].includes(origin.protocol)) {
            throw new Error('FRONTEND_ORIGIN must be an exact HTTP or HTTPS origin without a trailing slash');
        }
        if (NODE_ENV === 'production' && origin.protocol !== 'https:') {
            throw new Error('FRONTEND_ORIGIN must use HTTPS in production');
        }
    }
}

module.exports = {
    ACCESS_SECONDS, REFRESH_SECONDS, OTP_SECONDS, OTP_RESEND_SECONDS, OTP_ATTEMPTS,
    ISSUER, AUDIENCE, assertAuthConfig
};
