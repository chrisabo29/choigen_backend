const Joi = require('joi');
const { idParams } = require('./product.validation');

const productId = Joi.alternatives().try(
    Joi.number().strict().integer().min(1).max(Number.MAX_SAFE_INTEGER),
    idParams.extract('id').optional()
);

const selection = Joi.object({
    productIds: Joi.array().items(productId).min(2).max(4)
        .unique((left, right) => String(left) === String(right))
        .required()
        .messages({
            'array.min': 'Cần chọn ít nhất 2 sản phẩm để so sánh',
            'array.max': 'Chỉ có thể so sánh tối đa 4 sản phẩm',
            'array.unique': 'Danh sách sản phẩm có ID trùng lặp',
            'any.required': 'Cần cung cấp danh sách productIds'
        })
});

module.exports = { selection };
