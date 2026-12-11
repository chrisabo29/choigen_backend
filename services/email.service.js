
const HttpError = require('../utils/http-error');
const createEmailTransport = require('../config/email');
const buildOtpEmail = require('../templates/otp-email');

function encodeMimeMessage({ from, to, subject, text, html, attachments = [] }) {
    const boundary = `CHOIGEN_${Date.now()}_${Math.random().toString(16).slice(2)}`;

    const encodedSubject = Buffer.from(subject, 'utf8').toString('base64');

    const parts = [
        `From: CHOIGEN <${from}>`,
        `To: ${to}`,
        `Subject: =?UTF-8?B?${encodedSubject}?=`,
        'MIME-Version: 1.0',
        `Content-Type: multipart/related; boundary="${boundary}"`,
        '',
        `--${boundary}`,
        'Content-Type: multipart/alternative; boundary="ALT_BOUNDARY"',
        '',
        '--ALT_BOUNDARY',
        'Content-Type: text/plain; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        Buffer.from(text, 'utf8').toString('base64'),
        '--ALT_BOUNDARY',
        'Content-Type: text/html; charset=UTF-8',
        'Content-Transfer-Encoding: base64',
        '',
        Buffer.from(html, 'utf8').toString('base64'),
        '--ALT_BOUNDARY--'
    ];

    for (const attachment of attachments) {
        const content = attachment.path
            ? require('node:fs').readFileSync(attachment.path)
            : attachment.content;

        if (!content) {
            throw new Error(`Không đọc được attachment: ${attachment.filename}`);
        }

        parts.push(
            `--${boundary}`,
            `Content-Type: ${attachment.contentType || 'application/octet-stream'}; name="${attachment.filename}"`,
            'Content-Transfer-Encoding: base64',
            `Content-Disposition: inline; filename="${attachment.filename}"`,
            `Content-ID: <${attachment.cid}>`,
            '',
            Buffer.from(content).toString('base64')
        );
    }

    parts.push(`--${boundary}--`);

    return Buffer.from(parts.join('\r\n'), 'utf8').toString('base64url');
}

class EmailService {
    static async sendOtp(purpose, email, otp) {
        try {
            const gmail = createEmailTransport();
            const emailContent = buildOtpEmail(purpose, otp);

            const raw = encodeMimeMessage({
                from: process.env.GMAIL_USER,
                to: email,
                ...emailContent
            });

            await gmail.users.messages.send({
                userId: 'me',
                requestBody: { raw }
            });
        } catch (error) {
            console.error(
                'Gmail API delivery failed:',
                error.response?.data || error.message
            );

            throw new HttpError(
                503,
                'Hiện không thể gửi email. Vui lòng thử lại sau'
            );
        }
    }
}

module.exports = EmailService;
