const redis = require('../config/redis');
const { OTP_SECONDS, OTP_RESEND_SECONDS, OTP_ATTEMPTS } = require('../config/auth');
const { digest } = require('../utils/auth-crypto');
const { generateOtp } = require('../utils/otp.util');
const HttpError = require('../utils/http-error');

const ISSUE_OTP = `
    if not redis.call('SET', KEYS[2], '1', 'EX', ARGV[4], 'NX') then return 0 end
    redis.call('HSET', KEYS[1], 'digest', ARGV[1], 'data', ARGV[2], 'remaining', ARGV[3], 'binding', ARGV[6])
    redis.call('EXPIRE', KEYS[1], ARGV[5])
    return 1
`;

const VERIFY_OTP = `
    local expected = redis.call('HGET', KEYS[1], 'digest')
    if not expected then return false end
    if redis.call('HGET', KEYS[1], 'binding') ~= ARGV[2] then return false end
    if expected ~= ARGV[1] then
        if redis.call('HINCRBY', KEYS[1], 'remaining', -1) <= 0 then
            redis.call('DEL', KEYS[1])
        end
        return false
    end
    local data = redis.call('HGET', KEYS[1], 'data')
    redis.call('DEL', KEYS[1])
    return data
`;

const CANCEL_OTP = `
    if redis.call('HGET', KEYS[1], 'digest') == ARGV[1] then
        if redis.call('HGET', KEYS[1], 'binding') == ARGV[2] then
            redis.call('DEL', KEYS[1], KEYS[2])
        end
    end
    return 1
`;

function challenge(purpose, target, otp, registrationToken) {
    const id = digest('otp-target', purpose, target);
    const key = `choigen:auth:otp:{${id}}`;
    return {
        keys: [key, `${key}:cooldown`],
        hash: digest('otp-code', purpose, target, otp),
        binding: registrationToken ? digest('otp-binding', registrationToken) : ''
    };
}

class OtpService {
    static async issue(purpose, target, data, registrationToken) {
        const otp = generateOtp();
        const { keys, hash, binding } = challenge(purpose, target, otp, registrationToken);
        const result = await redis.eval(ISSUE_OTP, {
            keys,
            arguments: [
                hash, JSON.stringify(data), String(OTP_ATTEMPTS),
                String(OTP_RESEND_SECONDS), String(OTP_SECONDS), binding
            ]
        });
        return result === 1 ? otp : null;
    }

    static async verify(purpose, target, otp, registrationToken) {
        const { keys, hash, binding } = challenge(purpose, target, otp, registrationToken);
        const data = await redis.eval(VERIFY_OTP, { keys: keys.slice(0, 1), arguments: [hash, binding] });
        if (!data) throw new HttpError(400, 'Mã OTP không hợp lệ hoặc đã hết hạn');
        return JSON.parse(data);
    }

    static async cancel(purpose, target, otp, registrationToken) {
        const { keys, hash, binding } = challenge(purpose, target, otp, registrationToken);
        await redis.eval(CANCEL_OTP, { keys, arguments: [hash, binding] });
    }
}

module.exports = OtpService;
