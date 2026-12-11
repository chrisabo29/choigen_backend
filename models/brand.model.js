const db = require('../config/database');
const Brand = require('../entities/brand.entity');

const COLUMNS = 'id, name, shopee_url, is_advertiser, status, created_at, updated_at';

function brandFilters({ search, status, is_advertiser }) {
    const conditions = [];
    const params = [];

    if (search) {
        conditions.push("name LIKE ? ESCAPE '!'");
        params.push(`%${search.replace(/[!%_]/g, '!$&')}%`);
    }
    if (status !== undefined) {
        conditions.push('status = ?');
        params.push(status);
    }
    if (is_advertiser !== undefined) {
        conditions.push('is_advertiser = ?');
        params.push(is_advertiser);
    }

    return { where: conditions.length ? `WHERE ${conditions.join(' AND ')}` : '', params };
}

class BrandModel {
    static async findById(id) {
        const [rows] = await db.execute(
            `SELECT ${COLUMNS} FROM brands WHERE id = ?`,
            [id]
        );
        return rows[0] ? new Brand(rows[0]) : null;
    }

    static async findPage({ page, size, ...filters }) {
        const { where, params } = brandFilters(filters);
        const [[counts], [rows]] = await Promise.all([
            db.execute(`SELECT COUNT(*) AS total FROM brands ${where}`, params),
            db.execute(
                `SELECT ${COLUMNS} FROM brands ${where}
                 ORDER BY name ASC, id ASC LIMIT ? OFFSET ?`,
                [...params, size, page * size]
            )
        ]);
        return { items: rows.map(row => new Brand(row)), total: Number(counts[0].total) };
    }
}

module.exports = BrandModel;
