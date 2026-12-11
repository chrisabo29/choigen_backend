const { Router } = require('express');
const ProductSpecController = require('../controllers/productSpec.controller');
const validate = require('../middlewares/validate.middleware');
const { idParams } = require('../validations/product.validation');

const router = Router({ mergeParams: true });
const validateId = validate({ params: idParams });

router.get('/', validateId, ProductSpecController.get);
module.exports = router;
