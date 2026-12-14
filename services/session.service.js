const jwt = require('jsonwebtoken');
const redis = require('../config/redis');
const UserModel = require('../models/user.model');
const { ACCESS_SECONDS, REFRESH_SECONDS, ISSUER, AUDIENCE } = require('../config/auth');
const { credentialVersion, digest, opaqueToken } = require('../utils/auth-crypto');
const HttpError = require('../utils/http-error');

const ROTATE_OR_DELETE = `
    if redis.call('GET', KEYS[1]) ~= ARGV[1] then return 0 end
    if ARGV[2] == '' then return redis.call('DEL', KEYS[1]) end
    local ttl = redis.call('PTTL', KEYS[1])
    if ttl <= 0 then return 0 end
    redis.call('SET', KEYS[1], ARGV[2], 'PX', ttl)
    return ttl
`;
const TOKEN_PATTERN = /^([A-Za-z0-9_-]{43})\.([A-Za-z0-9_-]{43})$/;
const SESSION_ID_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function sessionKey(id) {
    return `choigen:auth:session:${id}`;
}

function refreshDigest(token) {
    return digest('refresh-token', token);
}

function accessToken(userId, sessionId) {
    return jwt.sign({ sid: sessionId }, process.env.JWT_ACCESS_SECRET, {
        algorithm: 'HS256',
        subject: String(userId),
        issuer: ISSUER,
        audience: AUDIENCE,
        jwtid: opaqueToken(),
        expiresIn: ACCESS_SECONDS
    });
}

async function readSession(token) {
    const match = TOKEN_PATTERN.exec(token || '');
    if (!match) return null;
    const id = match[1];
    const key = sessionKey(id);
    const raw = await redis.get(key);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (data.digest !== refreshDigest(token)) return null;
    return { id, key, raw, data };
}

class SessionService {
    static async create(user, rememberMe = false) {
        const id = opaqueToken();
        const refreshToken = `${id}.${opaqueToken()}`;
        const data = {
            userId: String(user.id),
            version: credentialVersion(user),
            digest: refreshDigest(refreshToken),
            rememberMe
        };
        const token = accessToken(user.id, id);
        await redis.set(sessionKey(id), JSON.stringify(data), { expiration: { type: 'EX', value: REFRESH_SECONDS } });
        return { accessToken: token, refreshToken, refreshMaxAge: rememberMe ? REFRESH_SECONDS * 1000 : undefined };
    }

    static async rotate(refreshToken) {
        const session = await readSession(refreshToken);
        const expired = new HttpError(401, 'Phiên làm việc không hợp lệ hoặc đã hết hạn');
        if (!session) throw expired;

        const { id, key, raw, data } = session;
        const user = await UserModel.findByIdWithPassword(data.userId);
        if (!user || credentialVersion(user) !== data.version) {
            await redis.eval(ROTATE_OR_DELETE, { keys: [key], arguments: [raw, ''] });
            throw expired;
        }

        const rotated = `${id}.${opaqueToken()}`;
        const token = accessToken(user.id, id);
        const next = JSON.stringify({ ...data, digest: refreshDigest(rotated) });
        const remainingMs = await redis.eval(ROTATE_OR_DELETE, { keys: [key], arguments: [raw, next] });
        if (!remainingMs) throw expired;
        // Sessions created before rememberMe was added already use persistent cookies.
        const refreshMaxAge = data.rememberMe === false ? undefined : remainingMs;
        return { accessToken: token, refreshToken: rotated, refreshMaxAge };
    }

    static async isActive(id) {
        return typeof id === 'string' && SESSION_ID_PATTERN.test(id) && Boolean(await redis.exists(sessionKey(id)));
    }

    static async revoke(refreshToken) {
        const session = await readSession(refreshToken);
        if (!session) return;
        // Rotation keeps the same session ID. A verified logout revokes the entire session.
        await redis.del(session.key);
    }
}

module.exports = SessionService;
