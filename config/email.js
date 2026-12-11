const nodemailer = require('nodemailer');
const HttpError = require('../utils/http-error');

function createEmailTransport() {
    const { EMAIL_HOST, EMAIL_PORT = '587', EMAIL_USER, EMAIL_PASSWORD, EMAIL_FROM } = process.env;
    const port = Number(EMAIL_PORT);
    if (!EMAIL_HOST?.trim() || !EMAIL_USER?.trim() || !EMAIL_PASSWORD || !EMAIL_FROM?.trim() ||
        !/^\d+$/.test(EMAIL_PORT) || !Number.isInteger(port) || port < 1 || port > 65535) {
        throw new HttpError(503, 'Cấu hình SMTP chưa đầy đủ hoặc không hợp lệ');
    }

    const secure = port === 465;
    return nodemailer.createTransport({
        host: EMAIL_HOST.trim(),
        port,
        secure,
        requireTLS: !secure,
        auth: { user: EMAIL_USER.trim(), pass: EMAIL_PASSWORD },
        dnsTimeout: 5000,
        connectionTimeout: 8000,
        greetingTimeout: 5000,
        socketTimeout: 10000
    }, { from: EMAIL_FROM.trim() });
}

module.exports = createEmailTransport;
