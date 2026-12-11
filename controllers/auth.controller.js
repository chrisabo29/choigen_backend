const AuthService = require('../services/auth.service');
const SessionService = require('../services/session.service');
const { success } = require('../utils/response');
const { ACCESS_SECONDS } = require('../config/auth');
const { readRefreshCookie, setRefreshCookie, clearRefreshCookie } = require('../utils/refresh-cookie');

class AuthController {
    static async register(req, res) {
        const data = await AuthService.register(req.validated.body);
        return success(res, 200, 'Đã gửi mã xác thực email', data);
    }

    static async verifyEmail(req, res) {
        const user = await AuthService.verifyEmail(req.validated.body);
        return success(res, 201, 'Đăng ký tài khoản thành công', user);
    }

    static async login(req, res) {
        const { user, accessToken, refreshToken, refreshMaxAge } = await AuthService.login(req.validated.body);
        setRefreshCookie(res, refreshToken, refreshMaxAge);
        return success(res, 200, 'Đăng nhập thành công', { user, accessToken, expiresIn: ACCESS_SECONDS });
    }

    static me(req, res) {
        return success(res, 200, 'Lấy thông tin tài khoản thành công', req.user);
    }

    static async refresh(req, res) {
        const { accessToken, refreshToken, refreshMaxAge } = await SessionService.rotate(readRefreshCookie(req));
        setRefreshCookie(res, refreshToken, refreshMaxAge);
        return success(res, 200, 'Làm mới phiên thành công', { accessToken, expiresIn: ACCESS_SECONDS });
    }

    static async logout(req, res) {
        await SessionService.revoke(readRefreshCookie(req));
        clearRefreshCookie(res);
        return success(res, 200, 'Đăng xuất thành công');
    }

    static async forgotPassword(req, res) {
        await AuthService.forgotPassword(req.validated.body);
        return success(res, 200, 'Nếu email có tài khoản, mã đặt lại mật khẩu sẽ được gửi');
    }

    static async verifyResetOtp(req, res) {
        const data = await AuthService.verifyResetOtp(req.validated.body);
        return success(res, 200, 'Xác thực OTP thành công', data);
    }

    static async resetPassword(req, res) {
        await AuthService.resetPassword(req.validated.body);
        clearRefreshCookie(res);
        return success(res, 200, 'Đặt lại mật khẩu thành công');
    }
}

module.exports = AuthController;
