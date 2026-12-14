const ProductModel = require('../models/product.model');
const BrandModel = require('../models/brand.model');
const HttpError = require('../utils/http-error');
const { getSearchLink, parseProductLink } = require('../utils/shopee-product-link');

async function resolveSearch(keyword) {
    const link = getSearchLink(keyword);
    if (link) {
        let matches = await ProductModel.findExactProductUrlMatches(keyword);
        if (!matches.length) {
            const linked = await ProductModel.findLinkedProducts();
            matches = linked.filter(({ product_url }) => {
                const saved = parseProductLink(product_url);
                return saved && (saved.key === link.key || (link.itemKey && saved.itemKey === link.itemKey));
            });
        }
        if (!matches.length) {
            if (!link.short && !link.itemKey) {
                throw new HttpError(400, 'Hãy sử dụng link dẫn thẳng đến một sản phẩm Shopee.');
            }
            throw new HttpError(404, 'Sản phẩm Shopee này chưa được hỗ trợ trên CHOIGEN.');
        }
        if (matches.some(product => product.product_group !== matches[0].product_group)) {
            throw new HttpError(422, 'Dữ liệu danh mục chưa xác định được một nhóm cho sản phẩm Shopee này.');
        }
        return { type: 'shopee', productGroup: matches[0].product_group, matchedProductId: matches[0].id };
    }

    if (keyword.length > 255) throw new HttpError(400, 'Từ khóa tìm kiếm tối đa 255 ký tự.');
    const exactGroup = await ProductModel.findExactGroup(keyword);
    if (exactGroup !== null) return { type: 'group', productGroup: exactGroup, matchedProductId: null };

    const productGroup = await ProductModel.findBestSearchGroup(keyword);
    return { type: 'keyword', productGroup, matchedProductId: null };
}

function productPage(items, total, page, size) {
    return { items, pagination: { page, size, total, totalPages: Math.ceil(total / size) } };
}

class ProductService {
    static async findById(id) {
        const product = await ProductModel.findById(id);
        if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm');
        return product;
    }

    static async findPage(
        { keyword, productGroup, brandId, sortBy, order, page, size, minPrice, maxPrice, minRating }
    ) {
        const { items, total } = await ProductModel.findPage({
            search: keyword,
            product_group: productGroup,
            brand_id: brandId,
            sortBy,
            sortOrder: order,
            page,
            size,
            minPrice,
            maxPrice,
            minRating
        });
        return productPage(items, total, page, size);
    }

    static async search({ keyword, brandId, sortBy, order, page, size, minPrice, maxPrice, minRating }) {
        const search = await resolveSearch(keyword);
        if (search.productGroup === null) return { ...productPage([], 0, page, size), search };

        const { items, total } = await ProductModel.findPage({
            exactGroup: search.productGroup,
            relevanceKeyword: !sortBy && search.type === 'keyword' ? keyword : undefined,
            firstProductId: search.type === 'shopee' ? search.matchedProductId : undefined,
            brand_id: brandId,
            sortBy,
            sortOrder: order,
            page,
            size,
            minPrice,
            maxPrice,
            minRating
        });
        return { ...productPage(items, total, page, size), search };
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

    static async findRelated(id, { page, size }) {
        const product = await ProductService.findById(id);
        const { items, total } = await ProductModel.findPage({
            exactGroup: product.product_group,
            excludeId: product.id,
            preferredBrandId: product.brand_id,
            sortBy: 'sold',
            ratingTieBreak: true,
            page,
            size
        });
        return productPage(items, total, page, size);
    }

    static async findDetails(id) {
        const product = await ProductModel.findByIdWithDetails(id);
        if (!product) throw new HttpError(404, 'Không tìm thấy sản phẩm');
        return product;
    }
}

module.exports = ProductService;
