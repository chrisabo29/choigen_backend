const redis = require('../config/redis');
const { digest } = require('../utils/auth-crypto');
const HttpError = require('../utils/http-error');

const COUNT_REQUEST = `
    local count = redis.call('INCR', KEYS[1])
    if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]) end
    return count
`;

function rateLimit(scope, max, seconds, identity = req => req.ip) {
    return async (req, res, next) => {
        const key = `choigen:auth:limit:${scope}:${digest('rate-limit', identity(req))}`;
        const count = await redis.eval(COUNT_REQUEST, { keys: [key], arguments: [String(seconds)] });
        if (count > max) {
            const remaining = await redis.ttl(key);
            res.set('Retry-After', String(Math.max(1, remaining)));
            throw new HttpError(429, 'Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau');
        }
        return next();
    };
}

module.exports = rateLimit;
