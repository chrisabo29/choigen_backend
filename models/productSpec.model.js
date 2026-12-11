const db = require('../config/database');
const ProductSpec = require('../entities/productSpec.entity');

class ProductSpecModel {
    static async findByProductId(productId) {
        const [rows] = await db.execute(
            `SELECT id, product_id, specifications, created_at, updated_at
             FROM product_specs WHERE product_id = ?`,
            [productId]
        );
        return rows[0] ? new ProductSpec(rows[0]) : null;
    }
}

module.exports = ProductSpecModel;
