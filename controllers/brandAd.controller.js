const BrandAdService = require('../services/brandAd.service');
const { success } = require('../utils/response');

class BrandAdController {
    static async list(req, res) {
        const data = await BrandAdService.findActive(req.validated.query);
        return success(res, 200, 'Lấy danh sách quảng cáo thành công', data);
    }

    static async listForPage(req, res) {
        const data = await BrandAdService.findActiveForPage(req.validated.query.placement);
        return success(res, 200, 'Lấy danh sách quảng cáo thành công', data);
    }
}

module.exports = BrandAdController;
