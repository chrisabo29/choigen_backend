const Joi = require('joi');

const id = Joi.string().pattern(/^[1-9][0-9]{0,18}$/).custom((value, helpers) => {
    return BigInt(value) <= 9223372036854775807n ? value : helpers.error('any.invalid');
});
const pagination = {
    page: Joi.number().integer().min(0).max(1_000_000).default(0),
    size: Joi.number().integer().min(1).max(100).default(8)
};
const brandFilters = {
    ...pagination,
    search: Joi.string().trim().min(1).max(100),
    status: Joi.boolean()
};

module.exports = {
    idParams: Joi.object({ id: id.required() }),
    brandsQuery: Joi.object({ ...brandFilters, is_advertiser: Joi.boolean() }),
    advertisedQuery: Joi.object(brandFilters),
    productsQuery: Joi.object(pagination)
};
