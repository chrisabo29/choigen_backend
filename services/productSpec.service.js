const ProductSpecModel = require('../models/productSpec.model');
const HttpError = require('../utils/http-error');

class ProductSpecService {
    static async findByProductId(productId) {
        const spec = await ProductSpecModel.findByProductId(productId);
        if (!spec) throw new HttpError(404, 'Không tìm thấy thông số của sản phẩm');
        return spec;
    }
}

module.exports = ProductSpecService;
