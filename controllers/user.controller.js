const UserService = require('../services/user.service');
const AuthService = require('../services/auth.service');
const { clearRefreshCookie } = require('../utils/refresh-cookie');
const { success } = require('../utils/response');

class UserController {
    static async updateMe(req, res) {
        const user = await UserService.updateProfile(req.user.id, req.validated.body);
        return success(res, 200, 'Cập nhật hồ sơ thành công', user);
    }

    static async changePassword(req, res) {
        await AuthService.changePassword(req.user.id, req.validated.body);
        clearRefreshCookie(res);
        return success(res, 200, 'Đổi mật khẩu thành công');
    }
}

module.exports = UserController;
