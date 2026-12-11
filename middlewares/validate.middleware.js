const HttpError = require('../utils/http-error');

function validate(schemas) {
    return (req, res, next) => {
        req.validated = {};
        for (const [part, schema] of Object.entries(schemas)) {
            const { value, error } = schema.validate(req[part] ?? {}, { abortEarly: false });
            if (error) {
                const errors = error.details.map(detail => ({
                    field: [part, ...detail.path].join('.'),
                    message: detail.message
                }));
                return next(new HttpError(400, 'Dữ liệu đầu vào không hợp lệ', errors));
            }
            req.validated[part] = value;
        }
        return next();
    };
}

module.exports = validate;
