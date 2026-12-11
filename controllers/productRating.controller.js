const ProductRatingService = require('../services/productRating.service');
const { success } = require('../utils/response');

class ProductRatingController {
    static async get(req, res) {
        const data = await ProductRatingService.get(req.validated.params.id);
        return success(res, 200, 'Lấy thông tin đánh giá sản phẩm thành công', data);
    }

    static async getSummary(req, res) {
        const data = await ProductRatingService.getSummary(req.validated.params.id);
        return success(res, 200, 'Lấy thống kê đánh giá theo số sao thành công', data);
    }
}

module.exports = ProductRatingController;
