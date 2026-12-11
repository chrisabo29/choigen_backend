const ComparisonHistoryModel = require('../models/comparisonHistory.model');
const ComparisonService = require('./comparison.service');
const HttpError = require('../utils/http-error');

function historyInfo({
    id, user_id, product_rank_1, product_rank_2, product_rank_3,
    product_rank_4, recommendation, created_at
}) {
    return {
        id, user_id, product_rank_1, product_rank_2, product_rank_3,
        product_rank_4, recommendation, created_at
    };
}

class ComparisonHistoryService {
    static async create(userId, { productIds, recommendation }) {
        const selection = await ComparisonService.validateSelection(productIds);
        const [
            product_rank_1, product_rank_2, product_rank_3 = null, product_rank_4 = null
        ] = selection.productIds;

        try {
            const history = await ComparisonHistoryModel.create({
                user_id: userId,
                product_rank_1,
                product_rank_2,
                product_rank_3,
                product_rank_4,
                recommendation
            });
            if (!history) throw new HttpError(409, 'Kết quả so sánh vừa lưu không còn khả dụng');
            return historyInfo(history);
        } catch (error) {
            if (error.code === 'ER_NO_REFERENCED_ROW_2') {
                throw new HttpError(409, 'Tài khoản hoặc sản phẩm đã thay đổi. Vui lòng kiểm tra lại');
            }
            throw error;
        }
    }

    static async findPage(userId, { page, size }) {
        const [rows, total] = await Promise.all([
            ComparisonHistoryModel.findByUserId(userId, { page, size }),
            ComparisonHistoryModel.countByUserId(userId)
        ]);
        return {
            items: rows.map(historyInfo),
            pagination: { page, size, total, totalPages: Math.ceil(total / size) }
        };
    }

    static async findDetails(userId, historyId) {
        const history = await ComparisonHistoryModel.findByIdWithProductsForUser(historyId, userId);
        if (!history) throw new HttpError(404, 'Không tìm thấy lịch sử so sánh');

        const products = [];
        const ranked = [history.product1, history.product2, history.product3, history.product4];
        for (const [index, product] of ranked.entries()) {
            if (!product) continue;
            const { id, name, product_group, brand_id, description, price, sales_count, image_url, product_url } = product;
            products.push({ rank: index + 1, id, name, product_group, brand_id, description, price, sales_count, image_url, product_url });
        }
        return { ...historyInfo(history), products };
    }

    static async delete(userId, historyId) {
        if (!await ComparisonHistoryModel.deleteForUser(historyId, userId)) {
            throw new HttpError(404, 'Không tìm thấy lịch sử so sánh');
        }
    }
}

module.exports = ComparisonHistoryService;
