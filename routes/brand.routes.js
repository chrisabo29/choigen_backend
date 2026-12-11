const { Router } = require('express');
const BrandController = require('../controllers/brand.controller');
const validate = require('../middlewares/validate.middleware');
const schemas = require('../validations/brand.validation');

const router = Router();

router.get('/', validate({ query: schemas.brandsQuery }), BrandController.list);
router.get('/advertised', validate({ query: schemas.advertisedQuery }), BrandController.listAdvertised);
router.get('/:id', validate({ params: schemas.idParams }), BrandController.get);
router.get('/:id/products', validate({ params: schemas.idParams, query: schemas.productsQuery }), BrandController.listProducts);
module.exports = router;
