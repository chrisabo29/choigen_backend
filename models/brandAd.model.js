const db = require('../config/database');
const BrandAd = require('../entities/brandAd.entity');

const COLUMNS = 'id, brand_id, image_url, placement, display_order, status, created_at, updated_at';
const AD_COLUMNS = COLUMNS.split(', ').map(column => `a.${column}`).join(', ');
const JOINED_COLUMNS = `${AD_COLUMNS}, b.name AS brand_name, b.is_advertiser, b.shopee_url`;
const JOIN_BRANDS = 'FROM brand_ads AS a INNER JOIN brands AS b ON b.id = a.brand_id';
const DISPLAY_ORDER = 'ORDER BY a.display_order ASC, a.id ASC';

function toAd({ brand_name, is_advertiser, shopee_url, ...ad }) {
    return new BrandAd({
        ...ad,
        brand: { id: ad.brand_id, name: brand_name, is_advertiser, shopee_url }
    });
}

class BrandAdModel {
    static async findPage({ page, size, placement, brandId, status, is_advertiser }) {
        const filters = {
            'a.placement': placement,
            'a.brand_id': brandId,
            'a.status': status,
            'b.is_advertiser': is_advertiser
        };
        const entries = Object.entries(filters).filter(([, value]) => value !== undefined);
        const where = entries.length ? `WHERE ${entries.map(([column]) => `${column} = ?`).join(' AND ')}` : '';
        const params = entries.map(([, value]) => value);
        const [[counts], [rows]] = await Promise.all([
            db.execute(`SELECT COUNT(*) AS total ${JOIN_BRANDS} ${where}`, params),
            db.execute(
                `SELECT ${JOINED_COLUMNS} ${JOIN_BRANDS} ${where}
                 ${DISPLAY_ORDER} LIMIT ? OFFSET ?`,
                [...params, size, page * size]
            )
        ]);
        return { items: rows.map(toAd), total: Number(counts[0].total) };
    }

    static async findActiveForPage(placement, legacyPlacement) {
        const [rows] = await db.execute(
            `SELECT ${JOINED_COLUMNS} ${JOIN_BRANDS}
             WHERE a.status = TRUE AND a.placement IN (?, ?)
             ${DISPLAY_ORDER}`,
            [placement, legacyPlacement]
        );
        return rows.map(toAd);
    }
}

module.exports = BrandAdModel;
