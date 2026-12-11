const BrandModel = require('../models/brand.model');
const ProductModel = require('../models/product.model');
const HttpError = require('../utils/http-error');

const { brandInfo } = require('../utils/catalog-response');

function paginated(items, total, { page, size }) {
    return { items, pagination: { page, size, total, totalPages: Math.ceil(total / size) } };
}

class BrandService {
    static async findPage(query) {
        const { items, total } = await BrandModel.findPage(query);
        return paginated(items.map(brandInfo), total, query);
    }

    static async findAdvertised(query) {
        return BrandService.findPage({ ...query, is_advertiser: true });
    }

    static async findById(id) {
        const brand = await BrandModel.findById(id);
        if (!brand) throw new HttpError(404, 'Không tìm thấy thương hiệu');
        return brandInfo(brand);
    }

    static async findProducts(id, { page, size }) {
        await BrandService.findById(id);
        const [items, total] = await Promise.all([
            ProductModel.findAll({ brand_id: id, page, size }),
            ProductModel.countByBrandId(id)
        ]);
        return paginated(items, total, { page, size });
    }
}

module.exports = BrandService;
