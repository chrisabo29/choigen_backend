const UserModel = require('../models/user.model');
const HttpError = require('../utils/http-error');

class UserService {
    static async findById(id) {
        const user = await UserModel.findById(id);
        if (!user) throw new HttpError(404, 'Không tìm thấy tài khoản');
        return user;
    }

    static async updateProfile(id, { full_name }) {
        await UserModel.update(id, { full_name });
        return UserService.findById(id);
    }
}

module.exports = UserService;
