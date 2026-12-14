const Joi = require('joi');

const id = Joi.string().pattern(/^[1-9][0-9]{0,18}$/).custom((value, helpers) => {
    return BigInt(value) <= 9223372036854775807n ? value : helpers.error('any.invalid');
});
const productGroup = Joi.string().trim().min(1).max(100);
const keyword = Joi.string().trim().min(1).max(255);
const price = Joi.number().min(0).max(9_999_999_999_999.99);
const priceAndRatingFilters = {
    minPrice: price.when('maxPrice', { is: Joi.exist(), then: Joi.number().max(Joi.ref('maxPrice')) }),
    maxPrice: price,
    minRating: Joi.number().min(0).max(5)
};
const pagination = {
    page: Joi.number().integer().min(0).max(1_000_000).default(0),
    size: Joi.number().integer().min(1).max(100).default(8)
};
const listOptions = {
    ...pagination,
    sortBy: Joi.string().valid('name', 'price', 'created_at', 'rating', 'sold'),
    order: Joi.string().lowercase().valid('asc', 'desc').default('desc')
};
const productsQuery = Joi.object({
    ...listOptions, ...priceAndRatingFilters, keyword, productGroup, brandId: id
}).rename('limit', 'size');

module.exports = {
    idParams: Joi.object({ id: id.required() }),
    brandParams: Joi.object({ brandId: id.required() }),
    categoryParams: Joi.object({ categoryName: productGroup.required() }),
    relatedQuery: Joi.object({ ...pagination, size: pagination.size.default(3) }),
    productsQuery,
    searchQuery: Joi.object({
        ...listOptions, ...priceAndRatingFilters, keyword: Joi.string().trim().min(1).max(2048).required(), brandId: id
    }).rename('limit', 'size'),
    brandProductsQuery: Joi.object({ ...listOptions, ...priceAndRatingFilters, keyword, productGroup }).rename('limit', 'size')
};
