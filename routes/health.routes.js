const express = require('express');
const { success } = require('../utils/response');
const router = express.Router();

router.get('/', (req, res) => {
    return success(res, 200, 'CHOIGEN API is running');
});

module.exports = router;
