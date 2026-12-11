const db = require('../config/database');
const User = require('../entities/user.entity');

const { PUBLIC_COLUMNS, toPublicUser } = require('./user-public-fields');

class UserModel {
    static async create({ full_name, email, passwordHash }) {
        const [result] = await db.execute(
            'INSERT INTO users (full_name, email, password) VALUES (?, ?, ?)',
            [full_name, email, passwordHash]
        );
        return UserModel.findById(result.insertId);
    }

    static async findById(id) {
        const [rows] = await db.execute(
            `SELECT ${PUBLIC_COLUMNS} FROM users WHERE id = ?`,
            [id]
        );
        return toPublicUser(rows[0]);
    }

    static async findByEmail(email) {
        const [rows] = await db.execute(
            `SELECT ${PUBLIC_COLUMNS} FROM users WHERE email = ?`,
            [email]
        );
        return toPublicUser(rows[0]);
    }

    static async findByEmailWithPassword(email) {
        const [rows] = await db.execute(
            `SELECT ${PUBLIC_COLUMNS}, password FROM users WHERE email = ?`,
            [email]
        );
        return rows[0] ? new User(rows[0]) : null;
    }

    static async findByIdWithPassword(id) {
        const [rows] = await db.execute(
            `SELECT ${PUBLIC_COLUMNS}, password FROM users WHERE id = ?`,
            [id]
        );
        return rows[0] ? new User(rows[0]) : null;
    }

    static async update(id, { full_name }) {
        if (full_name === undefined) throw new TypeError('No profile fields to update');
        const [result] = await db.execute(
            'UPDATE users SET full_name = ? WHERE id = ?',
            [full_name, id]
        );
        return result.affectedRows;
    }

    static async updatePasswordIfCurrent(id, email, currentHash, newHash) {
        const [result] = await db.execute(
            `UPDATE users SET password = ?
             WHERE id = ? AND CAST(email AS BINARY) = ? AND CAST(password AS BINARY) = ?`,
            [newHash, id, email, currentHash]
        );
        return result.affectedRows;
    }
}

module.exports = UserModel;
