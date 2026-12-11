const Joi = require('joi');
const adPlacements = require('../config/ad-placements');

const id = Joi.string().pattern(/^[1-9][0-9]{0,18}$/).custom((value, helpers) => {
    return BigInt(value) <= 9223372036854775807n ? value : helpers.error('any.invalid');
});
const placement = Joi.string().valid('PRODUCT_LIST_SIDEBAR', 'PRODUCT_DETAIL_BOTTOM');
const listFields = {
    page: Joi.number().integer().min(0).max(1_000_000).default(0),
    size: Joi.number().integer().min(1).max(100).default(8),
    brandId: id,
    is_advertiser: Joi.boolean(),
    placement
};

module.exports = {
    publicQuery: Joi.object(listFields),
    pageQuery: Joi.object({ placement: Joi.string().valid(...Object.keys(adPlacements)).required() })
};
