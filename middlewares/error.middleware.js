const HttpError = require('../utils/http-error');

function notFound(req, res, next) {
    next(new HttpError(404, 'Không tìm thấy API'));
}

function errorHandler(error, req, res, next) {
    if (res.headersSent) return next(error);

    let status = 500;
    let message = 'Có lỗi xảy ra';
    let errors = null;
    if (error instanceof HttpError) {
        ({ status, message, errors } = error);
    } else if (error.type === 'entity.parse.failed' || error.type === 'entity.too.large') {
        status = 400;
        message = 'Nội dung yêu cầu không hợp lệ';
    } else if (error.code === 'ER_DUP_ENTRY') {
        status = 409;
        message = 'Dữ liệu đã tồn tại';
    } else {
        console.error('Request failed', error.code || error.name);
    }
    return res.status(status).json({ success: false, message, errors });
}

module.exports = { notFound, errorHandler };
