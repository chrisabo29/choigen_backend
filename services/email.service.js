const HttpError = require('../utils/http-error');
const createEmailTransport = require('../config/email');
const buildOtpEmail = require('../templates/otp-email');

class EmailService {
    static async sendOtp(purpose, email, otp) {
        const transport = createEmailTransport();
        try {
            await transport.sendMail({
                to: email,
                ...buildOtpEmail(purpose, otp)
            });
        } catch (error) {
            const code = typeof error.code === 'string' && /^[A-Z0-9_]+$/.test(error.code)
                ? error.code
                : 'UNKNOWN';
            console.error('SMTP delivery failed', code);
            throw new HttpError(503, 'Hiện không thể gửi email. Vui lòng thử lại sau');
        }
    }
}

module.exports = EmailService;
