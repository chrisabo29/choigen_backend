const BrandService = require('../services/brand.service');
const { success } = require('../utils/response');

class BrandController {
    static async list(req, res) {
        const data = await BrandService.findPage(req.validated.query);
        return success(res, 200, 'Lấy danh sách thương hiệu thành công', data);
    }

    static async listAdvertised(req, res) {
        const data = await BrandService.findAdvertised(req.validated.query);
        return success(res, 200, 'Lấy danh sách thương hiệu quảng cáo thành công', data);
    }

    static async get(req, res) {
        const data = await BrandService.findById(req.validated.params.id);
        return success(res, 200, 'Lấy thông tin thương hiệu thành công', data);
    }

    static async listProducts(req, res) {
        const data = await BrandService.findProducts(req.validated.params.id, req.validated.query);
        return success(res, 200, 'Lấy danh sách sản phẩm theo thương hiệu thành công', data);
    }
}

module.exports = BrandController;
