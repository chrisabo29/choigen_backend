function success(res, status, message, data = {}) {
    return res.status(status).json({ success: true, message, data });
}

module.exports = { success };
