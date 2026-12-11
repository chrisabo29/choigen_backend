const { Router } = require('express');
const ProductRatingController = require('../controllers/productRating.controller');
const validate = require('../middlewares/validate.middleware');
const { idParams } = require('../validations/product.validation');

const router = Router({ mergeParams: true });
const validateId = validate({ params: idParams });

router.get('/', validateId, ProductRatingController.get);
router.get('/summary', validateId, ProductRatingController.getSummary);
module.exports = router;
