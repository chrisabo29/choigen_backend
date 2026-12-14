const { findSelectedProducts, comparisonProducts } = require('./comparison-products.service');
const HttpError = require('../utils/http-error');

async function findComparableProducts(productIds) {
    const products = await findSelectedProducts(productIds);
    if (products.some(product => product.product_group !== products[0].product_group)) {
        throw new HttpError(400, 'Chỉ có thể so sánh sản phẩm cùng nhóm');
    }
    return products;
}

class ComparisonService {
    static async validateSelection(productIds) {
        const products = await findComparableProducts(productIds);
        return { valid: true, productIds: products.map(product => product.id) };
    }

    static async compare(productIds) {
        const products = await findComparableProducts(productIds);
        return { products: await comparisonProducts(products) };
    }
}

module.exports = ComparisonService;
