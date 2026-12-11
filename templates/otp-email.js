const path = require('node:path');
const { OTP_SECONDS } = require('../config/auth');

const LOGO_CID = 'choigen-logo@choigen';
const LOGO_PATH = path.join(__dirname, '..', 'assets', 'choigen-email-logo.png');
const CONTENT = {
    registration: {
        subject: 'Xác thực email CHOIGEN',
        title: 'Xác thực địa chỉ email',
        instruction: 'Nhập mã bên dưới để xác thực email và hoàn tất đăng ký tài khoản CHOIGEN.'
    },
    passwordReset: {
        subject: 'Đặt lại mật khẩu CHOIGEN',
        title: 'Đặt lại mật khẩu',
        instruction: 'Nhập mã bên dưới để xác thực yêu cầu đặt lại mật khẩu cho tài khoản CHOIGEN.'
    }
};

function buildOtpEmail(purpose, otp) {
    const { subject, title, instruction } = CONTENT[purpose];
    const expiryDuration = `${OTP_SECONDS / 60} phút`;
    const expiry = `Mã có hiệu lực trong ${expiryDuration}.`;
    const notice = 'Nếu bạn không gửi yêu cầu này, hãy bỏ qua email. Đừng chia sẻ mã với bất kỳ ai.';

    return {
        subject,
        text: `${title}\n\n${instruction}\n\nMã OTP: ${otp}\n${expiry}\n\n${notice}`,
        html: `<!doctype html>
<html lang="vi">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="dark">
  <title>${title} | CHOIGEN</title>
</head>
<body style="margin:0;padding:0;background-color:#101428;color:#F5F7FF;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#101428">
    <tr>
      <td align="center" style="padding:28px 12px;">
        <!--[if mso]><table role="presentation" width="520" cellspacing="0" cellpadding="0" border="0"><tr><td><![endif]-->
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0"
          bgcolor="#101428" style="max-width:520px;border:1px solid #364056;">
          <tr>
            <td bgcolor="#000000" style="border-bottom:3px solid #00FFA0;">
              <img src="cid:${LOGO_CID}" width="520" alt="CHOIGEN"
                style="display:block;width:100%;max-width:520px;height:auto;border:0;color:#00FFA0;font-size:22px;font-weight:bold;">
            </td>
          </tr>
          <tr>
            <td align="center" bgcolor="#101428" style="padding:34px 24px 30px;color:#F5F7FF;">
              <h1 style="margin:0 0 12px;font-size:25px;line-height:1.3;">${title}</h1>
              <p style="margin:0 0 24px;color:#CFD5E9;font-size:16px;line-height:1.55;">${instruction}</p>
              <table role="presentation" align="center" cellspacing="0" cellpadding="0" border="0">
                <tr>
                  <td align="center" bgcolor="#00FFA0"
                    style="border-radius:8px;padding:14px 24px;color:#101428;font-family:Arial,Helvetica,sans-serif;">
                    <strong style="display:block;margin-top:4px;font-size:36px;line-height:1.2;font-weight:700;letter-spacing:4px;">${otp}</strong>
                  </td>
                </tr>
              </table>
              <p style="margin:16px 0 0;color:#F5F7FF;font-size:15px;line-height:1.5;">
                Mã có hiệu lực trong <strong style="color:#00FFA0;font-size:18px;font-weight:700;">${expiryDuration}</strong>.
              </p>
            </td>
          </tr>
          <tr>
            <td align="center" bgcolor="#101428"
              style="border-top:1px solid #364056;padding:18px 24px;color:#CFD5E9;font-size:13px;line-height:1.55;">${notice}</td>
          </tr>
        </table>
        <!--[if mso]></td></tr></table><![endif]-->
      </td>
    </tr>
  </table>
</body>
</html>`,
        attachments: [{
            filename: 'choigen-logo.png',
            path: LOGO_PATH,
            cid: LOGO_CID,
            contentType: 'image/png',
            contentDisposition: 'inline'
        }]
    };
}

module.exports = buildOtpEmail;
