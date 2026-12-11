const { createHmac, randomBytes } = require('node:crypto');

function digest(purpose, ...values) {
    return createHmac('sha256', process.env.AUTH_HMAC_SECRET)
        .update(JSON.stringify([purpose, ...values]))
        .digest('hex');
}

function credentialVersion(user) {
    return digest('credentials', String(user.id), user.email, user.password);
}

function opaqueToken() {
    return randomBytes(32).toString('base64url');
}

module.exports = { digest, credentialVersion, opaqueToken };
