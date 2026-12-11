const ProductModel = require('../models/product.model');
const ProductRatingModel = require('../models/productRating.model');
const ProductRating = require('../entities/productRating.entity');
const HttpError = require('../utils/http-error');

function summary({ average_rating, total_reviews, five_star, four_star, three_star, two_star, one_star }) {
    return {
        average_rating: Number(average_rating),
        total_reviews,
        five_star,
        four_star,
        three_star,
        two_star,
        one_star
    };
}

class ProductRatingService {
    static async findRating(productId) {
        const rating = await ProductRatingModel.findByProductId(productId);
        if (rating) return rating;

        const product = await ProductModel.findById(productId);
        if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm');
        return new ProductRating({ product_id: product.id });
    }

    static async get(productId) {
        const rating = await ProductRatingService.findRating(productId);
        return {
            id: rating.id,
            product_id: rating.product_id,
            ...summary(rating),
            updated_at: rating.updated_at
        };
    }

    static async getSummary(productId) {
        return summary(await ProductRatingService.findRating(productId));
    }
}

module.exports = ProductRatingService;
