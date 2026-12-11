const ProductSpecService = require('../services/productSpec.service');
const { success } = require('../utils/response');

class ProductSpecController {
    static async get(req, res) {
        const data = await ProductSpecService.findByProductId(req.validated.params.id);
        return success(res, 200, 'Lấy thông số sản phẩm thành công', data);
    }
}

module.exports = ProductSpecController;
