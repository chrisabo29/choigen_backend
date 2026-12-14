const jwt = require('jsonwebtoken');
const UserModel = require('../models/user.model');
const SessionService = require('../services/session.service');
const { ISSUER, AUDIENCE } = require('../config/auth');
const HttpError = require('../utils/http-error');

async function authenticate(req, res, next) {
    const header = req.get('authorization');
    const token = /^Bearer ([^\s]+)$/i.exec(header || '')?.[1];
    if (!token) throw new HttpError(401, 'Bạn cần đăng nhập');

    let payload;
    try {
        payload = jwt.verify(token, process.env.JWT_ACCESS_SECRET, {
            algorithms: ['HS256'],
            issuer: ISSUER,
            audience: AUDIENCE
        });
    } catch {
        throw new HttpError(401, 'Access token không hợp lệ hoặc đã hết hạn');
    }
    if (typeof payload.sub !== 'string' || !/^[1-9]\d{0,18}$/.test(payload.sub)) {
        throw new HttpError(401, 'Access token không hợp lệ');
    }
    // Access tokens already issued before the session claim was introduced expire after 15 minutes.
    if (payload.sid !== undefined && !await SessionService.isActive(payload.sid)) {
        throw new HttpError(401, 'Phiên làm việc không hợp lệ hoặc đã hết hạn');
    }

    const user = await UserModel.findById(payload.sub);
    if (!user) throw new HttpError(401, 'Tài khoản không còn khả dụng');
    req.user = user;
    return next();
}

function verifyOrigin(req, res, next) {
    const origin = req.get('origin');
    const serverOrigin = `${req.protocol}://${req.get('host')}`;
    if (origin && origin !== serverOrigin && origin !== process.env.FRONTEND_ORIGIN) {
        return next(new HttpError(403, 'Nguồn gửi yêu cầu không được phép'));
    }
    return next();
}

module.exports = { authenticate, verifyOrigin };
