const Joi = require('joi');
const { selection } = require('./comparison.validation');
const { userId } = require('./account.validation');

const id = userId.extract('id');

module.exports = {
    decision: selection.keys({
        recommendation: Joi.string().max(65_535, 'utf8').allow('', null).default(null)
    }),
    historyQuery: Joi.object({
        page: Joi.number().integer().min(0).max(1_000_000).default(0),
        size: Joi.number().integer().min(1).max(100).default(8)
    }),
    historyParams: Joi.object({ historyId: id })
};
