const RecommendationService = require('../services/recommendation.service');
const { success } = require('../utils/response');

class RecommendationController {
    static async recommend(req, res) {
        const data = await RecommendationService.recommend(req.validated.body.productIds);
        return success(res, 200, 'Đã tính đề xuất sản phẩm', data);
    }
}

module.exports = RecommendationController;
