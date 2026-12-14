const { Router } = require('express');
const ProductController = require('../controllers/product.controller');
const productSpecRoutes = require('./productSpec.routes');
const productRatingRoutes = require('./productRating.routes');
const validate = require('../middlewares/validate.middleware');
const schemas = require('../validations/product.validation');

const router = Router();

router.get('/', validate({ query: schemas.productsQuery }), ProductController.list);
router.get('/search', validate({ query: schemas.searchQuery }), ProductController.search);
router.get('/top-selling-categories', ProductController.listTopSellingCategories);
router.get('/top-selling-categories/:categoryName', validate({ params: schemas.categoryParams }), ProductController.getTopSellingProduct);
router.get('/brands/:brandId', validate({
    params: schemas.brandParams,
    query: schemas.brandProductsQuery
}), ProductController.listByBrand);
router.use('/:id/specifications', productSpecRoutes);
router.use('/:id/ratings', productRatingRoutes);
router.get('/:id/related', validate({ params: schemas.idParams, query: schemas.relatedQuery }), ProductController.listRelated);
router.get('/:id', validate({ params: schemas.idParams }), ProductController.get);
module.exports = router;
