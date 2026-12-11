const { Router } = require('express');
const { authenticate } = require('../middlewares/auth.middleware');
const validate = require('../middlewares/validate.middleware');
const schemas = require('../validations/comparisonHistory.validation');
const controller = require('../controllers/comparisonHistory.controller');

const router = Router();
const ownHistory = validate({ params: schemas.historyParams });

router.get('/me/comparison-history', authenticate,
    validate({ query: schemas.historyQuery }), controller.listMine);
router.get('/me/comparison-history/:historyId', authenticate, ownHistory, controller.get);
router.delete('/me/comparison-history/:historyId', authenticate, ownHistory, controller.remove);

module.exports = router;
