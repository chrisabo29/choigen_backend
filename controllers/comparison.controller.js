const ComparisonService = require('../services/comparison.service');
const { success } = require('../utils/response');

class ComparisonController {
    static async validateSelection(req, res) {
        const data = await ComparisonService.validateSelection(req.validated.body.productIds);
        return success(res, 200, 'Danh sách sản phẩm hợp lệ', data);
    }

    static async compare(req, res) {
        const data = await ComparisonService.compare(req.validated.body.productIds);
        return success(res, 200, 'Lấy dữ liệu so sánh thành công', data);
    }
}

module.exports = ComparisonController;
