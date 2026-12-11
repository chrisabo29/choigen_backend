const { Router } = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const { decision } = require('../validations/comparisonHistory.validation');
const ComparisonHistoryController = require('../controllers/comparisonHistory.controller');

const router = Router();

router.post('/', authenticate, validate({ body: decision }), ComparisonHistoryController.create);

module.exports = router;
