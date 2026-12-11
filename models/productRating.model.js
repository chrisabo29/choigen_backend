const db = require('../config/database');
const ProductRating = require('../entities/productRating.entity');

const COLUMNS = `id, product_id, average_rating, total_reviews, five_star, four_star,
                 three_star, two_star, one_star, updated_at`;

class ProductRatingModel {
    static async findByProductId(productId) {
        const [rows] = await db.execute(
            `SELECT ${COLUMNS} FROM product_ratings WHERE product_id = ?`,
            [productId]
        );
        return rows[0] ? new ProductRating(rows[0]) : null;
    }
}

module.exports = ProductRatingModel;
