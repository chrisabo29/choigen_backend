const ProductModel = require('../models/product.model');
const BrandModel = require('../models/brand.model');
const HttpError = require('../utils/http-error');

class ProductService {
    static async findById(id) {
        const product = await ProductModel.findById(id);
        if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm');
        return product;
    }

    static async findPage(
        { keyword, productGroup, brandId, sortBy, order, page, size },
        { groupSearch = false } = {}
    ) {
        const { items, total } = await ProductModel.findPage({
            search: keyword,
            product_group: productGroup,
            groupSearch,
            brand_id: brandId,
            sortBy,
            sortOrder: order,
            page,
            size
        });
        return { items, pagination: { page, size, total, totalPages: Math.ceil(total / size) } };
    }

    static search(query) {
        return ProductService.findPage(query, { groupSearch: true });
    }

    static async findTopSellingCategories() {
        return { items: await ProductModel.findTopSellingCategories() };
    }

    static async findTopSellingProduct(categoryName) {
        const [product] = await ProductModel.findAll({ product_group: categoryName, sortBy: 'sold', size: 1 });
        if (!product) throw new HttpError(404, 'Không tìm thấy nhóm sản phẩm');
        return product;
    }

    static async findByBrand(brandId, query) {
        if (!await BrandModel.findById(brandId)) throw new HttpError(404, 'Không tìm thấy thương hiệu');
        return ProductService.findPage({ ...query, brandId });
    }

    static async findDetails(id) {
        const product = await ProductModel.findByIdWithDetails(id);
        if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm');
        return product;
    }
}

module.exports = ProductService;
