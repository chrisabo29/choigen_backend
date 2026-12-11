
const { google } = require('googleapis');
const HttpError = require('../utils/http-error');

let gmailClient = null;

function createEmailTransport() {
    if (gmailClient) return gmailClient;

    const {
        GMAIL_USER,
        GMAIL_CLIENT_ID,
        GMAIL_CLIENT_SECRET,
        GMAIL_REFRESH_TOKEN
    } = process.env;

    if (
        !GMAIL_USER?.trim() ||
        !GMAIL_CLIENT_ID?.trim() ||
        !GMAIL_CLIENT_SECRET?.trim() ||
        !GMAIL_REFRESH_TOKEN?.trim()
    ) {
        throw new HttpError(
            503,
            'Cấu hình Gmail API chưa đầy đủ'
        );
    }

    const oauth2Client = new google.auth.OAuth2(
        GMAIL_CLIENT_ID.trim(),
        GMAIL_CLIENT_SECRET.trim()
    );

    oauth2Client.setCredentials({
        refresh_token: GMAIL_REFRESH_TOKEN.trim()
    });

    gmailClient = google.gmail({
        version: 'v1',
        auth: oauth2Client
    });

    return gmailClient;
}

module.exports = createEmailTransport;
