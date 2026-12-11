const { Router } = require('express');
const validate = require('../middlewares/validate.middleware');
const { selection } = require('../validations/comparison.validation');
const RecommendationController = require('../controllers/recommendation.controller');

const router = Router();
router.post('/', validate({ body: selection }), RecommendationController.recommend);

module.exports = router;
