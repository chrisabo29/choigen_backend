const { Router } = require('express');
const ComparisonController = require('../controllers/comparison.controller');
const validate = require('../middlewares/validate.middleware');
const { selection } = require('../validations/comparison.validation');

const router = Router();
const validateSelection = validate({ body: selection });

router.post('/validate', validateSelection, ComparisonController.validateSelection);
router.post('/', validateSelection, ComparisonController.compare);

module.exports = router;
