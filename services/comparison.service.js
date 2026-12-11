const { findSelectedProducts, comparisonProducts } = require('./comparison-products.service');

class ComparisonService {
    static async validateSelection(productIds) {
        const products = await findSelectedProducts(productIds);
        return { valid: true, productIds: products.map(product => product.id) };
    }

    static async compare(productIds) {
        const products = await findSelectedProducts(productIds);
        return { products: await comparisonProducts(products) };
    }
}

module.exports = ComparisonService;
