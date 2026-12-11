const ProductModel = require('../models/product.model');
const ProductSpecModel = require('../models/productSpec.model');
const HttpError = require('../utils/http-error');

async function findSelectedProducts(productIds) {
    const products = await Promise.all(productIds.map(id => ProductModel.findById(id)));
    const missingProductIds = productIds.filter((id, index) => products[index] === null);
    if (missingProductIds.length) {
        throw new HttpError(404, 'Không tìm thấy một hoặc nhiều sản phẩm đã chọn', { missingProductIds });
    }
    return products;
}

async function comparisonProducts(products) {
    const specs = await Promise.all(products.map(product => ProductSpecModel.findByProductId(product.id)));
    return products.map((product, index) => ({
        id: product.id,
        name: product.name,
        product_group: product.product_group,
        brand_id: product.brand_id,
        description: product.description,
        price: product.price,
        sales_count: product.sales_count,
        image_url: product.image_url,
        product_url: product.product_url,
        specifications: specs[index]?.specifications ?? null
    }));
}

module.exports = { findSelectedProducts, comparisonProducts };
