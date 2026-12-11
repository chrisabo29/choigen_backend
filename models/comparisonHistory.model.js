const db = require('../config/database');
const ComparisonHistory = require('../entities/comparisionHistory.entity');
const Product = require('../entities/product.entity');

const COLUMNS = `id, user_id, product_rank_1, product_rank_2, product_rank_3, product_rank_4,
                 recommendation, created_at`;

class ComparisonHistoryModel {
    static async create({
        user_id, product_rank_1, product_rank_2 = null, product_rank_3 = null,
        product_rank_4 = null, recommendation = null
    }) {
        const [result] = await db.execute(
            `INSERT INTO comparison_history
                (user_id, product_rank_1, product_rank_2, product_rank_3, product_rank_4, recommendation)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [user_id, product_rank_1, product_rank_2, product_rank_3, product_rank_4, recommendation]
        );
        return ComparisonHistoryModel.findById(result.insertId);
    }

    static async findById(id) {
        const [rows] = await db.execute(
            `SELECT ${COLUMNS} FROM comparison_history WHERE id = ?`,
            [id]
        );
        return rows[0] ? new ComparisonHistory(rows[0]) : null;
    }

    static async findByUserId(userId, { page = 0, size = 10 } = {}) {
        const offset = page * size;
        if (!Number.isSafeInteger(page) || page < 0 ||
            !Number.isSafeInteger(size) || size < 1 || !Number.isSafeInteger(offset)) {
            throw new RangeError('Invalid page or size');
        }

        const [rows] = await db.execute(
            `SELECT ${COLUMNS} FROM comparison_history WHERE user_id = ?
             ORDER BY created_at DESC, id DESC LIMIT ? OFFSET ?`,
            [userId, size, offset]
        );
        return rows.map(row => new ComparisonHistory(row));
    }

    static async countByUserId(userId) {
        const [[row]] = await db.execute(
            'SELECT COUNT(*) AS total FROM comparison_history WHERE user_id = ?',
            [userId]
        );
        return Number(row.total);
    }

    static async findByIdWithProductsForUser(id, userId) {
        const [rows] = await db.execute(
            `SELECT h.id, h.user_id, h.product_rank_1, h.product_rank_2, h.product_rank_3,
                    h.product_rank_4, h.recommendation, h.created_at,
                    p.id AS product_id, p.product_group, p.name, p.brand_id, p.description,
                    p.price, p.sales_count, p.image_url, p.product_url, p.created_at AS product_created_at, p.updated_at
             FROM comparison_history AS h
             LEFT JOIN products AS p
                ON p.id IN (h.product_rank_1, h.product_rank_2, h.product_rank_3, h.product_rank_4)
             WHERE h.id = ? AND h.user_id = ?`,
            [id, userId]
        );
        if (rows.length === 0) return null;

        const products = new Map();
        for (const row of rows) {
            if (row.product_id !== null) {
                products.set(row.product_id, new Product({
                    ...row,
                    id: row.product_id,
                    created_at: row.product_created_at
                }));
            }
        }

        const history = new ComparisonHistory(rows[0]);
        history.product1 = products.get(history.product_rank_1) ?? null;
        history.product2 = products.get(history.product_rank_2) ?? null;
        history.product3 = products.get(history.product_rank_3) ?? null;
        history.product4 = products.get(history.product_rank_4) ?? null;
        return history;
    }

    static async deleteForUser(id, userId) {
        const [result] = await db.execute(
            'DELETE FROM comparison_history WHERE id = ? AND user_id = ?',
            [id, userId]
        );
        return result.affectedRows;
    }
}

module.exports = ComparisonHistoryModel;
