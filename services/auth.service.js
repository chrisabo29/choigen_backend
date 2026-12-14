const bcrypt = require('bcrypt');
const UserModel = require('../models/user.model');
const redis = require('../config/redis');
const { OTP_SECONDS } = require('../config/auth');
const { credentialVersion, digest, opaqueToken } = require('../utils/auth-crypto');
const HttpError = require('../utils/http-error');
const EmailService = require('./email.service');
const OtpService = require('./otp.service');
const SessionService = require('./session.service');

const BCRYPT_ROUNDS = 12;
const dummyPasswordHash = bcrypt.hash(opaqueToken(), BCRYPT_ROUNDS);

function resetKey(token) {
    return `choigen:auth:reset:${digest('reset-token', token)}`;
}

class AuthService {
    static async register({ full_name, email, password }) {
        if (await UserModel.findByEmail(email)) {
            throw new HttpError(409, 'Email đã được sử dụng');
        }
        const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
        const registrationToken = opaqueToken();
        await AuthService.sendOtp('registration', email, email, { full_name, passwordHash }, registrationToken);
        return { registrationToken };
    }

    static async verifyEmail({ email, otp, registrationToken }) {
        const data = await OtpService.verify('registration', email, otp, registrationToken);
        return UserModel.create({ ...data, email });
    }

    static async login({ email, password, rememberMe }) {
        const user = await UserModel.findByEmailWithPassword(email);
        const matches = await bcrypt.compare(password, user?.password ?? await dummyPasswordHash);
        if (!user || !matches) throw new HttpError(401, 'Email hoặc mật khẩu không chính xác');

        const session = await SessionService.create(user, rememberMe);
        delete user.password;
        return { ...session, user };
    }

    static async forgotPassword({ email }) {
        const user = await UserModel.findByEmailWithPassword(email);
        const data = user ? { id: String(user.id), version: credentialVersion(user) } : {};
        const otp = await OtpService.issue('passwordReset', email, data);

        if (user && otp) {
            // Dùng địa chỉ đã lưu vì collation MySQL có thể coi hai email khác nhau là bằng nhau.
            // Việc gửi email diễn ra ngoài đường trả response để cả hai trường hợp có cùng phản hồi.
            setImmediate(() => {
                void EmailService.sendOtp('passwordReset', user.email, otp).catch(() => {
                    console.error('Password reset email delivery failed');
                });
            });
        }
    }

    static async verifyResetOtp({ email, otp }) {
        const data = await OtpService.verify('passwordReset', email, otp);
        if (!data.id) throw new HttpError(400, 'Mã OTP không hợp lệ hoặc đã hết hạn');

        const resetToken = opaqueToken();
        await redis.set(resetKey(resetToken), JSON.stringify(data), {
            expiration: { type: 'EX', value: OTP_SECONDS }
        });
        return { resetToken, expiresIn: OTP_SECONDS };
    }

    static async resetPassword({ resetToken, newPassword }) {
        const raw = await redis.getDel(resetKey(resetToken));
        const invalid = new HttpError(400, 'Mã đặt lại mật khẩu không hợp lệ hoặc đã hết hạn');
        if (!raw) throw invalid;

        const { id, version } = JSON.parse(raw);
        const user = await UserModel.findByIdWithPassword(id);
        if (!user || credentialVersion(user) !== version) throw invalid;
        const hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
        const updated = await UserModel.updatePasswordIfCurrent(id, user.email, user.password, hash);
        if (!updated) throw invalid;
    }

    static async checkPassword(id, password) {
        const user = await UserModel.findByIdWithPassword(id);
        if (!user || !await bcrypt.compare(password, user.password)) {
            throw new HttpError(401, 'Mật khẩu hiện tại không chính xác');
        }
        return user;
    }

    static async changePassword(id, { currentPassword, newPassword }) {
        const user = await AuthService.checkPassword(id, currentPassword);
        const hash = await bcrypt.hash(newPassword, BCRYPT_ROUNDS);
        const updated = await UserModel.updatePasswordIfCurrent(id, user.email, user.password, hash);
        if (!updated) throw new HttpError(409, 'Thông tin xác thực đã thay đổi. Vui lòng thử lại');
    }

    static async sendOtp(purpose, target, email, data, registrationToken) {
        const otp = await OtpService.issue(purpose, target, data, registrationToken);
        if (!otp) throw new HttpError(429, 'Vui lòng đợi 60 giây trước khi yêu cầu gửi lại mã');
        try {
            await EmailService.sendOtp(purpose, email, otp);
        } catch (error) {
            await OtpService.cancel(purpose, target, otp, registrationToken);
            throw error;
        }
    }
}

module.exports = AuthService;
