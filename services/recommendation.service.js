const ProductModel = require('../models/product.model');
const HttpError = require('../utils/http-error');
const { findSelectedProducts, comparisonProducts } = require('./comparison-products.service');
const { rankProducts } = require('./scoring/engine');

class RecommendationService {
    static async recommend(productIds) {
        const products = await findSelectedProducts(productIds);
        const group = products[0].product_group;
        if (products.some(product => product.product_group !== group)) {
            throw new HttpError(400, 'Chỉ có thể xếp hạng sản phẩm cùng nhóm');
        }

        const reference = await ProductModel.findScoringGroup(group);
        const byId = new Map(reference.map(product => [String(product.id), product]));
        const selected = products.map(product => byId.get(String(product.id)));
        if (selected.includes(undefined)) throw new HttpError(409, 'Nhóm sản phẩm vừa thay đổi. Vui lòng thử lại');

        const ranking = rankProducts(selected, reference);
        if (!ranking.results.length) {
            throw new HttpError(422, 'Không đủ dữ liệu để xếp hạng', { excludedComponents: ranking.excludedComponents });
        }
        const leaders = ranking.results.filter(result => result.rank === 1);
        const names = leaders.map(result => byId.get(String(result.productId)).name);
        const recommendation = leaders.length === 1
            ? `Đề xuất ${names[0]}, sản phẩm có điểm tổng cao nhất. ${leaders[0].reasons.join(' ')}`
            : `${names.join(', ')} đồng hạng nhất theo điểm tổng.`;

        return {
            products: await comparisonProducts(selected),
            ranking: { productGroup: group, ...ranking },
            recommendedProductIds: leaders.map(result => result.productId),
            recommendation
        };
    }
}

module.exports = RecommendationService;
