const User = require('../entities/user.entity');

const PUBLIC_COLUMNS = 'id, full_name, email, role, created_at, updated_at';

function toPublicUser(row) {
    if (!row) return null;

    const user = new User(row);
    delete user.password;
    return user;
}

module.exports = { PUBLIC_COLUMNS, toPublicUser };
