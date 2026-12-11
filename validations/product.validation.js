const Joi = require('joi');

const id = Joi.string().pattern(/^[1-9][0-9]{0,18}$/).custom((value, helpers) => {
    return BigInt(value) <= 9223372036854775807n ? value : helpers.error('any.invalid');
});
const productGroup = Joi.string().trim().min(1).max(100);
const keyword = Joi.string().trim().min(1).max(255);
const listOptions = {
    page: Joi.number().integer().min(0).max(1_000_000).default(0),
    size: Joi.number().integer().min(1).max(100).default(8),
    sortBy: Joi.string().valid('name', 'price', 'created_at', 'rating', 'sold').default('created_at'),
    order: Joi.string().lowercase().valid('asc', 'desc').default('desc')
};
const productsQuery = Joi.object({
    ...listOptions, keyword, productGroup, brandId: id
}).rename('limit', 'size');

module.exports = {
    idParams: Joi.object({ id: id.required() }),
    brandParams: Joi.object({ brandId: id.required() }),
    categoryParams: Joi.object({ categoryName: productGroup.required() }),
    productsQuery,
    searchQuery: Joi.object({ ...listOptions, keyword: keyword.required(), brandId: id }).rename('limit', 'size'),
    brandProductsQuery: Joi.object({ ...listOptions, keyword, productGroup }).rename('limit', 'size')
};
